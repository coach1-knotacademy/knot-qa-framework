/**
 * EJECUTOR DE GHERKIN · el core bancario gemelo y su catálogo se revisan a sí mismos (proyecto «gherkin»).
 *
 *   1. Cada ejemplo del catálogo (laboratorio/catalogo-gemelo-core.js) corre SU paso y pasa el revisor sin errores.
 *   2. Las reglas del core de práctica (laboratorio/gemelo-core.js), una por una, sin pasar por Gherkin.
 *   3. especificaciones/core-gemelo.feature da exactamente los verdes y los rojos acordados con el instructor:
 *      si el core o el catálogo cambian sin querer, esto queda en rojo.
 *   4. Los dos archivos también cargan como en el navegador (window.GemeloCore y window.CatalogoGemeloCore).
 *
 *   npx playwright test --project=gherkin tests/gherkin/gemelo-core.spec.ts
 */
import * as fs from 'fs';
import * as path from 'path';
import * as vm from 'vm';
import { test, expect } from '@playwright/test';

// ── Los archivos son JavaScript (UMD) para que los use también el navegador: aquí se describe su forma. ──
interface Respuesta { estado: number; datos: any } // eslint-disable-line @typescript-eslint/no-explicit-any
interface Core {
  fecha: string;
  claveDe(usuario: string): string;
  ingresar(d: Record<string, string>): Promise<Respuesta>;
  buscarCuenta(numero: string): Promise<Respuesta>;
  buscarCliente(cedula: string): Promise<Respuesta>;
  nota(d: Record<string, string | number>): Promise<Respuesta>;
  abrirCuenta(d: Record<string, string>): Promise<Respuesta>;
}
interface GemeloCore { crearCore(): Core; datosDePractica(): { cuentas: { numero: string }[]; clientes: { cedula: string }[] } }
interface Paso { id: string; tipo: string; ejemplo: string; ejemplos?: string[]; ejecutar(m: unknown, a: Record<string, unknown>): Promise<void> }
interface Mundo { core: Core; ultima: Respuesta | null; cuentaNueva: { numero: string } | null }
interface CatalogoGemelo {
  sistema: string;
  TIPOS: Record<string, unknown>;
  PASOS: Paso[];
  nuevoMundo(core: Core): Mundo;
  crearSistema(): Core;
}
interface PasoEjecutado { estado: string; paso: string | null }
interface Escenario { id: string | null; fila: { numero: number } | null; estado: string; pasos: PasoEjecutado[] }
interface Catalogo {
  buscar(texto: string, tipo: string): { paso: { id: string } } | null;
  ejecutar(texto: string, crear: () => Core): Promise<{ resumen: { total: number; verdes: number; rojos: number; pendientes: number }; escenarios: Escenario[] }>;
}
interface Revisor { revisar(texto: string): { id: string | null; hallazgos: { nivel: string; texto: string }[] }[] }

/* eslint-disable @typescript-eslint/no-require-imports */
const GEMELO = require('../../laboratorio/gemelo-core.js') as GemeloCore;
const CATALOGO_GEMELO = require('../../laboratorio/catalogo-gemelo-core.js') as CatalogoGemelo;
const { crearCatalogo } = require('../../laboratorio/catalogo-pasos.js') as { crearCatalogo(o: object): Catalogo };
const revisor = require('../../laboratorio/revisor-escenarios.js') as Revisor;
/* eslint-enable @typescript-eslint/no-require-imports */

const RAIZ = path.join(__dirname, '..', '..');
const catalogo = crearCatalogo({
  pasos: CATALOGO_GEMELO.PASOS, tipos: CATALOGO_GEMELO.TIPOS, nuevoMundo: CATALOGO_GEMELO.nuevoMundo, sistema: CATALOGO_GEMELO.sistema,
});

const ADMIN = 'ADMINISTRADOR DEPOSITOS A LA VISTA';
/** Un core nuevo con la sesión abierta (por defecto: Marta, Oficina Principal, rol de administración). */
async function coreConSesion(usuario = 'marta', oficina = 'Oficina Principal', rol = ADMIN): Promise<Core> {
  const core = GEMELO.crearCore();
  const r = await core.ingresar({ usuario, clave: core.claveDe(usuario), ambiente: 'pruebas', filial: 'Filial Centro', oficina, rol });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  return core;
}

// ───────────── 1. El catálogo ─────────────
test('core gemelo · cada ejemplo del catálogo corre su propio paso y pasa el revisor', () => {
  expect(CATALOGO_GEMELO.sistema).toBe('Core bancario de práctica');
  for (const p of CATALOGO_GEMELO.PASOS) {
    for (const ejemplo of [p.ejemplo, ...(p.ejemplos ?? [])]) {
      expect(catalogo.buscar(ejemplo, p.tipo)?.paso.id, ejemplo).toBe(p.id);
      const errores = revisor.revisar(`@CP-999\nEscenario: el ejemplo\n  Dado que Marta es operadora de depósitos\n  Cuando consulta la cuenta 9100000001\n  Entonces ve el mensaje «ok»\n  ${ejemplo}`)
        .flatMap((e) => e.hallazgos).filter((h) => h.nivel === 'error');
      expect(errores.map((h) => h.texto), ejemplo).toEqual([]);
    }
  }
});

test('core gemelo · el paso de apertura con tabla de datos (vertical o con encabezados)', async () => {
  const abrirConTabla = CATALOGO_GEMELO.PASOS.find((p) => p.id === 'core-abre-cuenta-tabla')!;
  const operadora = CATALOGO_GEMELO.PASOS.find((p) => p.id === 'core-operadora')!;

  const m = CATALOGO_GEMELO.nuevoMundo(CATALOGO_GEMELO.crearSistema());
  await operadora.ejecutar(m, { usuario: 'Marta' });
  await abrirConTabla.ejecutar(m, { tabla: [['cédula', '9900000005'], ['producto', 'Ahorros'], ['moneda', 'PESOS'], ['oficial', 'Oficial Demo 1']] });
  expect(m.ultima?.estado).toBe(201);
  expect(m.ultima?.datos.mensaje).toBe('Cuenta creada correctamente');

  const m2 = CATALOGO_GEMELO.nuevoMundo(CATALOGO_GEMELO.crearSistema());
  await operadora.ejecutar(m2, { usuario: 'Marta' });
  await abrirConTabla.ejecutar(m2, { tabla: [['cédula', 'producto', 'moneda', 'oficial'], ['9900000003', 'Ahorros', 'PESOS', 'Oficial Demo 1']] });
  expect(m2.ultima?.datos.error).toBe('El cliente debe ser mayor de edad para abrir la cuenta');

  await expect(abrirConTabla.ejecutar(m2, {})).rejects.toThrow('Este paso lleva la tabla de datos debajo');

  // De punta a punta: el ejecutor lee la tabla debajo del paso y se la entrega en a.tabla.
  const reporte = await catalogo.ejecutar([
    '@CP-799',
    'Escenario: Apertura con la tabla de datos',
    '  Dado que Marta es operadora de depósitos',
    '  Cuando abre una cuenta con estos datos:',
    '    | cédula    | 9900000005     |',
    '    | producto  | Corriente      |',
    '    | moneda    | DOLARES        |',
    '    | oficial   | Oficial Demo 2 |',
    '    | categoría | Nómina         |',
    '  Entonces ve el mensaje «Cuenta creada correctamente»',
    '  Y la cuenta nueva aparece en la consulta como Corriente en DOLARES en estado «Activa»',
  ].join('\n'), () => CATALOGO_GEMELO.crearSistema());
  expect(reporte.escenarios.map((e) => e.estado)).toEqual(['verde']);
});

// ───────────── 2. Las reglas del core ─────────────
test.describe('core gemelo · reglas', () => {
  test('ingreso: indicador de ambiente y rechazos con su mensaje exacto', async () => {
    const core = GEMELO.crearCore();
    const ok = await core.ingresar({ usuario: 'marta', clave: core.claveDe('marta'), ambiente: 'pruebas', filial: 'Filial Centro', oficina: 'Oficina Norte', rol: 'CONSULTA' });
    expect(ok.estado).toBe(200);
    expect(ok.datos).toMatchObject({ mensaje: 'Ingreso correcto', ambiente: 'pruebas', oficina: 'Oficina Norte', rol: 'CONSULTA' });

    const casos: [Record<string, string>, number, string][] = [
      [{ usuario: 'marta', clave: 'otra', filial: 'Filial Centro', oficina: 'Oficina Principal', rol: ADMIN }, 401, 'Usuario o clave incorrectos'],
      [{ usuario: 'marta', ambiente: 'produccion', filial: 'Filial Centro', oficina: 'Oficina Principal', rol: ADMIN }, 400, 'Ambiente no disponible: este core solo tiene el ambiente de pruebas'],
      [{ usuario: 'andres', filial: 'Filial Centro', oficina: 'Oficina Principal', rol: ADMIN }, 403, 'El usuario no tiene asignado el rol seleccionado'],
      [{ usuario: 'andres', filial: 'Filial Centro', oficina: 'Oficina Norte', rol: 'CONSULTA' }, 403, 'El usuario no tiene acceso a la oficina seleccionada'],
      [{ usuario: 'marta', filial: 'Filial Sur', oficina: 'Oficina Sur', rol: 'CONSULTA' }, 403, 'El usuario no pertenece a la filial seleccionada'],
    ];
    for (const [datos, estado, error] of casos) {
      const r = await core.ingresar(Object.assign({ clave: core.claveDe(datos.usuario) }, datos));
      expect([r.estado, r.datos.error], JSON.stringify(datos)).toEqual([estado, error]);
    }
    expect((await core.buscarCuenta('9100000001')).datos.error).toBe('Debe ingresar al core antes de operar');
  });

  test('consulta: disponible = contable − retenido, y la cuenta que no existe', async () => {
    const core = await coreConSesion();
    const r = await core.buscarCuenta('9100000004');
    expect(r.datos).toMatchObject({ tipo: 'Ahorros', estado: 'Activa', moneda: 'PESOS', saldoContable: 30000, retenido: 10000, disponible: 20000 });
    expect(await core.buscarCuenta('9100009999')).toEqual({ estado: 404, datos: { error: 'Cuenta no encontrada' } });
  });

  test('notas: aplicada, pendiente de autorización y rechazos', async () => {
    const core = await coreConSesion();
    const credito = await core.nota({ cuenta: '9100000001', tipo: 'crédito', causa: '101 - Depósito en efectivo', monto: '50000.00' });
    expect([credito.estado, credito.datos.estado, credito.datos.disponible]).toEqual([201, 'Aplicada', 1550000]);

    const pendiente = await core.nota({ cuenta: '9100000001', tipo: 'crédito', causa: '101', monto: '50000.01' });
    expect([pendiente.estado, pendiente.datos.mensaje, pendiente.datos.estado]).toEqual([202, 'Nota pendiente de autorización', 'Pendiente de autorización']);
    expect((await core.buscarCuenta('9100000001')).datos.disponible).toBe(1550000);

    const debito = await core.nota({ cuenta: '9100000002', tipo: 'débito', causa: '201', monto: 100.5 });
    expect([debito.estado, debito.datos.disponible]).toEqual([201, 34899.5]);

    const rechazos: [Record<string, string>, number, string][] = [
      [{ cuenta: '9100000002', tipo: 'débito', causa: '201', monto: '34899.51' }, 422, 'Fondos insuficientes: el saldo disponible no cubre la nota'],
      [{ cuenta: '9100000001', tipo: 'débito', causa: '101 - Depósito en efectivo', monto: '10.00' }, 422, 'La causa 101 no aplica para notas débito'],
      [{ cuenta: '9100000001', tipo: 'crédito', causa: '416 - Transferencia recibida del exterior', monto: '10.00' }, 422, 'La causa 416 exige concepto'],
      [{ cuenta: '9100000001', tipo: 'crédito', causa: '999', monto: '10.00' }, 422, 'Causa no encontrada'],
      [{ cuenta: '9100000001', tipo: 'crédito', causa: '101', monto: '10.555' }, 422, 'El monto admite máximo 2 decimales'],
      [{ cuenta: '9100000001', tipo: 'crédito', causa: '101', monto: '0' }, 422, 'El monto debe ser mayor que cero'],
      [{ cuenta: '9100000001', tipo: 'traslado', causa: '101', monto: '10.00' }, 400, 'El tipo de nota debe ser crédito o débito'],
      [{ cuenta: '9100000007', tipo: 'crédito', causa: '101', monto: '10.00' }, 409, 'La cuenta está cancelada y no admite notas'],
      [{ cuenta: '9100000006', tipo: 'débito', causa: '201', monto: '10.00' }, 409, 'La cuenta está bloqueada y no admite notas débito'],
      [{ cuenta: '9100000005', tipo: 'débito', causa: '201', monto: '10.00' }, 409, 'La cuenta está inactiva y no admite notas débito'],
      [{ cuenta: '9100009999', tipo: 'crédito', causa: '101', monto: '10.00' }, 404, 'Cuenta no encontrada'],
    ];
    for (const [datos, estado, error] of rechazos) {
      const r = await core.nota(datos);
      expect([r.estado, r.datos.error], JSON.stringify(datos)).toEqual([estado, error]);
    }

    const consulta = await coreConSesion('marta', 'Oficina Principal', 'CONSULTA');
    expect(await consulta.nota({ cuenta: '9100000001', tipo: 'crédito', causa: '101', monto: '10.00' }))
      .toEqual({ estado: 403, datos: { error: 'El rol de la sesión no tiene permiso para registrar notas' } });
  });

  test('apertura: la cuenta nueva existe, y los rechazos por cliente, oficial y duplicado', async () => {
    const core = await coreConSesion();
    const r = await core.abrirCuenta({ cedula: '9900000005', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 1' });
    expect(r.estado).toBe(201);
    expect(r.datos).toMatchObject({ mensaje: 'Cuenta creada correctamente', numero: '9100000101', tipo: 'Ahorros', moneda: 'PESOS', categoria: 'Estándar' });
    expect((await core.buscarCuenta('9100000101')).datos).toMatchObject({ tipo: 'Ahorros', estado: 'Activa', disponible: 0 });
    expect((await core.abrirCuenta({ cedula: '9900000006', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 2' })).datos.numero).toBe('9100000102');

    const rechazos: [Record<string, string>, number, string][] = [
      [{ cedula: '9900000005', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 1' }, 409, 'El cliente ya tiene una cuenta de Ahorros en PESOS'],
      [{ cedula: '9900000003', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 1' }, 422, 'El cliente debe ser mayor de edad para abrir la cuenta'],
      [{ cedula: '9900000004', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 1' }, 422, 'Cliente en lista restrictiva: no se puede abrir la cuenta'],
      [{ cedula: '9900000007', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 1' }, 422, 'Solo se abren cuentas a persona natural'],
      [{ cedula: '9900009999', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 1' }, 404, 'Cliente no encontrado'],
      [{ cedula: '9900000001', producto: 'Corriente', moneda: 'PESOS', oficial: 'Oficial Demo 3' }, 422, 'El oficial no pertenece a la oficina de la sesión'],
      [{ cedula: '9900000001', producto: 'Corriente', moneda: 'EUROS', oficial: 'Oficial Demo 1' }, 422, 'Moneda no disponible: elija PESOS o DOLARES'],
      [{ cedula: '9900000001', producto: 'Corriente', moneda: 'PESOS', oficial: 'Oficial Demo 1', categoria: 'Oro' }, 422, 'Categoría no disponible: elija Estándar, Preferencial o Nómina'],
    ];
    for (const [datos, estado, error] of rechazos) {
      const rr = await core.abrirCuenta(datos);
      expect([rr.estado, rr.datos.error], JSON.stringify(datos)).toEqual([estado, error]);
    }
  });

  test('cada core es nuevo: lo que pasa en uno no toca al otro', async () => {
    const uno = await coreConSesion();
    await uno.nota({ cuenta: '9100000001', tipo: 'crédito', causa: '101', monto: '1000.00' });
    await uno.abrirCuenta({ cedula: '9900000005', producto: 'Ahorros', moneda: 'PESOS', oficial: 'Oficial Demo 1' });
    const otro = await coreConSesion();
    expect((await otro.buscarCuenta('9100000001')).datos.disponible).toBe(1500000);
    expect((await otro.buscarCliente('9900000005')).datos.cuentas).toEqual([]);
  });

  test('los datos son de práctica: cuentas de 10 dígitos que empiezan por 91 y cédulas por 99', () => {
    const datos = GEMELO.datosDePractica();
    for (const c of datos.cuentas) expect(c.numero).toMatch(/^91\d{8}$/);
    for (const c of datos.clientes) expect(c.cedula).toMatch(/^99\d{8}$/);
    for (const archivo of ['laboratorio/gemelo-core.js', 'laboratorio/catalogo-gemelo-core.js', 'especificaciones/core-gemelo.feature']) {
      expect(fs.readFileSync(path.join(RAIZ, archivo), 'utf8'), archivo).not.toMatch(/\d{13,}/);
    }
  });
});

// ───────────── 3. El .feature del core gemelo ─────────────
/**
 * Los casos que salen en rojo, con el paso donde caen (CP y fila de «Ejemplos»).
 * Los demás tienen que salir en verde. Por qué sale rojo cada uno lo sabe el instructor.
 */
const ROJOS_ESPERADOS: Record<string, string> = {
  'CP-709 · fila 2': 'core-mensaje',
  'CP-710 · fila 2': 'core-mensaje',
  'CP-712 · fila 4': 'core-mensaje',
  'CP-717': 'core-saldo',
  'CP-719 · fila 5': 'core-cuenta-nueva',
  'CP-722 · fila 2': 'core-mensaje',
};

test('core gemelo · especificaciones/core-gemelo.feature da los verdes y rojos acordados', async () => {
  const texto = fs.readFileSync(path.join(RAIZ, 'especificaciones', 'core-gemelo.feature'), 'utf8');

  const errores = revisor.revisar(texto).flatMap((e) => e.hallazgos.filter((h) => h.nivel === 'error').map((h) => `${e.id} · ${h.texto}`));
  expect(errores, 'el revisor no encuentra errores').toEqual([]);

  const reporte = await catalogo.ejecutar(texto, () => CATALOGO_GEMELO.crearSistema());
  const clave = (e: Escenario) => (e.fila ? `${e.id} · fila ${e.fila.numero}` : String(e.id));
  const noDefinidos = reporte.escenarios.filter((e) => e.pasos.some((p) => p.estado === 'no definido')).map(clave);
  expect(noDefinidos, 'ningún paso queda «no definido»').toEqual([]);
  expect(reporte.resumen.pendientes).toBe(0);

  const rojos: Record<string, string | null> = {};
  for (const e of reporte.escenarios.filter((x) => x.estado === 'rojo')) {
    rojos[clave(e)] = (e.pasos.find((p) => p.estado === 'rojo') || { paso: null }).paso;
  }
  expect(rojos).toEqual(ROJOS_ESPERADOS);
  expect(reporte.resumen).toMatchObject({ total: 58, verdes: 52, rojos: 6 });
});

// ───────────── 4. Como en el navegador ─────────────
test('core gemelo · carga en el navegador como window.GemeloCore y window.CatalogoGemeloCore', async () => {
  const ventana: Record<string, unknown> = {};
  ventana.window = ventana;
  vm.createContext(ventana);
  for (const archivo of ['laboratorio/catalogo-gemelo-core.js', 'laboratorio/gemelo-core.js']) {
    vm.runInContext(fs.readFileSync(path.join(RAIZ, archivo), 'utf8'), ventana, { filename: archivo });
  }
  const enVentana = ventana as unknown as { GemeloCore: GemeloCore; CatalogoGemeloCore: CatalogoGemelo };
  expect(typeof enVentana.GemeloCore.crearCore).toBe('function');
  expect(enVentana.CatalogoGemeloCore.PASOS.length).toBe(CATALOGO_GEMELO.PASOS.length);
  // El catálogo se carga ANTES que el core y aun así lo encuentra (lo busca al usarlo).
  const core = enVentana.CatalogoGemeloCore.crearSistema();
  const r = await core.ingresar({ usuario: 'marta', clave: core.claveDe('marta'), filial: 'Filial Centro', oficina: 'Oficina Principal', rol: ADMIN });
  expect(r.estado).toBe(200);
});
