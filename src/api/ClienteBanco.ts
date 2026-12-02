import { APIRequestContext } from '@playwright/test';
import { Recarga } from '../datos/fabricaDeRecargas';
import { Usuario } from '../datos/usuarios';

/** Lo que responde el servicio: el código HTTP (200, 401...) y el JSON. */
export interface Respuesta<T> {
  estado: number;
  datos: T;
}

/** Cuenta, como la entrega la versión 1 del servicio: GET /api/cuentas */
export interface Cuenta {
  numero: string;
  tipo: string;
  saldo: number;
}

/** Cuenta, como la entrega la versión 2 (la migración): GET /api/v2/cuentas */
export interface CuentaV2 {
  id: string;
  producto: string;
  saldoDisponible: number;
}

/** Lo que responde el banco al transferir. Si algo falla, solo viene "error". */
export interface Comprobante {
  comprobante?: number;
  monto?: number;
  gmf?: number;
  total?: number;
  saldo?: number;
  error?: string;
  /** Regla nueva (hora de corte): desde las 8:00 p. m. del reloj de pruebas la transferencia sale «programada». */
  programada?: boolean;
  mensaje?: string;
  /** Regla nueva (S9, firma con tarjeta): si el banco pide una coordenada, responde 202 con estos tres. */
  idFirma?: string;
  coordenada?: string;
  requiereFirma?: boolean;
}

/** Regla nueva · lo que responde el banco al inscribir un beneficiario (o «error»). */
export interface Beneficiario {
  cuenta?: string;
  habilitadaDesde?: string;
  mensaje?: string;
  error?: string;
}

/**
 * Lo que responde el banco al recargar (S5).
 * 201: recarga hecha · 202: pide código (viene idDesafio) · 400/401/504: viene "error".
 */
export interface ResultadoRecarga {
  comprobante?: number;
  operador?: string;
  numero?: string;
  monto?: number;
  saldo?: number;
  idDesafio?: string;
  requiereCodigo?: boolean;
  error?: string;
}

/**
 * CAPA DE API: habla con los servicios del banco, como lo harías en Postman.
 *
 * ENCAPSULAMIENTO: el token de la sesión es "private". Esta clase lo guarda al validar
 * el OTP y lo agrega sola a cada petición. Las pruebas nunca tienen que manejarlo.
 */
export class ClienteBanco {
  private token?: string;

  constructor(private readonly request: APIRequestContext) {}

  /** POST /api/login. Si los datos son correctos, el banco envía un código al buzón. */
  async login(usuario: string, clave: string): Promise<Respuesta<{ idDesafio?: string; error?: string }>> {
    const respuesta = await this.request.post('/api/login', { data: { usuario, clave } });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** Lee en el buzón de pruebas el último código enviado al usuario. */
  async leerCodigo(usuario: string): Promise<string> {
    const respuesta = await this.request.get('/api/buzon', { params: { usuario } });
    const [ultimo] = await respuesta.json();
    if (!ultimo) throw new Error(`El buzón de ${usuario} está vacío: ¿hiciste login antes?`);
    return ultimo.codigo;
  }

  /** POST /api/otp. Si el código es correcto, guarda el token para las siguientes peticiones. */
  async otp(idDesafio: string, codigo: string): Promise<Respuesta<{ token?: string; nombre?: string; error?: string }>> {
    const respuesta = await this.request.post('/api/otp', { data: { idDesafio, codigo } });
    const datos = await respuesta.json();
    if (respuesta.status() === 200) this.token = datos.token;
    return { estado: respuesta.status(), datos };
  }

  /** Login + código del buzón + OTP, en un solo paso. Devuelve el token y el nombre del cliente. */
  async iniciarSesion(usuario: Usuario): Promise<{ token: string; nombre: string }> {
    const login = await this.login(usuario.usuario, usuario.clave);
    if (login.estado !== 200 || !login.datos.idDesafio) {
      throw new Error(`No se pudo iniciar sesión como ${usuario.usuario}: ${login.estado} ${login.datos.error}`);
    }
    const codigo = await this.leerCodigo(usuario.usuario);
    const otp = await this.otp(login.datos.idDesafio, codigo);
    if (otp.estado !== 200 || !otp.datos.token) throw new Error(`El código OTP no fue aceptado: ${otp.datos.error}`);
    return { token: otp.datos.token, nombre: otp.datos.nombre ?? '' };
  }

  /** GET /api/cuentas (versión 1). */
  async cuentas(): Promise<Respuesta<Cuenta[]>> {
    const respuesta = await this.request.get('/api/cuentas', { headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** GET /api/v2/cuentas (versión 2, después de la migración). */
  async cuentasV2(): Promise<Respuesta<{ cuentas: CuentaV2[] }>> {
    const respuesta = await this.request.get('/api/v2/cuentas', { headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** POST /api/transferencias con el token de la sesión. */
  async transferir(origen: string, destino: string, monto: number): Promise<Respuesta<Comprobante>> {
    const respuesta = await this.request.post('/api/transferencias', {
      data: { origen, destino, monto },
      headers: this.encabezados(),
    });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** POST /api/recargas. Si el monto es alto, responde 202 y envía un código al buzón. */
  async recargar(recarga: Recarga): Promise<Respuesta<ResultadoRecarga>> {
    const respuesta = await this.request.post('/api/recargas', { data: recarga, headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** POST /api/recargas/confirmar con el código que llegó al buzón. */
  async confirmarRecarga(idDesafio: string, codigo: string): Promise<Respuesta<ResultadoRecarga>> {
    const respuesta = await this.request.post('/api/recargas/confirmar', { data: { idDesafio, codigo }, headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** Regla nueva · POST /api/beneficiarios: inscribe una cuenta. Se le puede transferir 30 minutos después (del reloj de pruebas). */
  async inscribirBeneficiario(cuenta: string): Promise<Respuesta<Beneficiario>> {
    const respuesta = await this.request.post('/api/beneficiarios', { data: { cuenta }, headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /**
   * Ambiente de pruebas · POST /api/pruebas/reloj: el reloj de ESTA sesión (arranca a las 10:00 a. m.).
   * { hora: '20:15' } pone la hora del día; { minutos: 30 } hace pasar el tiempo sin esperar de verdad.
   */
  async moverReloj(cambio: { hora?: string; minutos?: number }): Promise<Respuesta<{ hora?: string; error?: string }>> {
    const respuesta = await this.request.post('/api/pruebas/reloj', { data: cambio, headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** Regla nueva (S9) · ambiente de pruebas: esta sesión firma sus transferencias de más de $200.000 con tarjeta de coordenadas. */
  async activarFirma(): Promise<Respuesta<{ firma?: string; pideFirmaDesde?: number; error?: string }>> {
    const respuesta = await this.request.post('/api/pruebas/firma', { data: {}, headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** Regla nueva (S9) · ambiente de pruebas: la tarjeta de coordenadas de práctica ({ A1: '113', … }). */
  async tarjeta(): Promise<Respuesta<Record<string, string>>> {
    const respuesta = await this.request.get('/api/pruebas/tarjeta', { headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** Regla nueva (S9) · POST /api/transferencias/firmar: el valor de la coordenada que pidió el banco. */
  async firmar(idFirma: string, valor: string): Promise<Respuesta<Comprobante>> {
    const respuesta = await this.request.post('/api/transferencias/firmar', { data: { idFirma, valor }, headers: this.encabezados() });
    return { estado: respuesta.status(), datos: await respuesta.json() };
  }

  /** Saldo de la cuenta de Ahorros, de donde salen las recargas. */
  async saldoDeAhorros(): Promise<number> {
    const { datos } = await this.cuentas();
    return datos.find((c) => c.tipo === 'Ahorros')?.saldo ?? NaN;
  }

  /** Arma el encabezado Authorization con el token guardado. Solo lo usa esta clase. */
  private encabezados(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }
}
