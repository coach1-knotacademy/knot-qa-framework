/**
 * EJECUTOR DE GHERKIN · lado del instructor (Playwright en Node).
 *
 * Lee los .feature y corre cada escenario (y cada fila de «Ejemplos») con el MISMO catálogo de pasos
 * del ejecutor del navegador (laboratorio/catalogo-pasos.js), contra el Banco Demo local por API (ClienteBanco).
 *   - Un test() por escenario o fila, con título único y su @CP-xxx como etiqueta (-g "CP-104" o --grep @CP-104).
 *   - Un test.step por paso, con el texto del .feature: el reporte se lee como el escenario.
 *   - Un paso que no está en el catálogo queda en rojo como «Paso no definido», con el paso más parecido.
 *
 * Solo corre si se pide (no está en la corrida por defecto ni en la de CI):
 *   npm.cmd run gherkin                                    (los .feature de especificaciones/)
 *   $env:FEATURES = 'laboratorio/generar/s08_solucion/especificaciones'; npm.cmd run gherkin
 *   (FEATURES: uno o varios archivos o carpetas, separados por coma; la ruta es desde la raíz del repo)
 *
 * toolshop.feature, cobranza-voz.feature y core-gemelo.feature no entran por defecto: tienen sus propios ejecutores
 * (tests/toolshop/, tests/voz/ y tests/gherkin/gemelo-core.spec.ts) y sus pasos no son del Banco Demo.
 * Con FEATURES sí entran (y saldrían «no definidos»).
 */
import * as fs from 'fs';
import * as path from 'path';
import { test } from '@playwright/test';
import { ClienteBanco } from '../../src/api/ClienteBanco';
import { usuarios } from '../../src/datos/usuarios';

// ── El catálogo es JavaScript (UMD) para que lo use también el navegador: aquí se describe su forma. ──
interface Respuesta { estado: number; datos: any } // eslint-disable-line @typescript-eslint/no-explicit-any
interface Banco {
  claveDe(usuario: string): string;
  login(usuario: string, clave: string): Promise<Respuesta>;
  otp(idDesafio: string, codigo: string): Promise<Respuesta>;
  leerCodigo(usuario: string): Promise<string>;
  cuentas(): Promise<Respuesta>;
  transferir(origen: string, destino: string, monto: number): Promise<Respuesta>;
  recargar(recarga: { operador: string; numero: string; monto: number }): Promise<Respuesta>;
  confirmarRecarga(idDesafio: string, codigo: string): Promise<Respuesta>;
  inscribirBeneficiario(cuenta: string): Promise<Respuesta>;
  moverReloj(cambio: { hora?: string; minutos?: number }): Promise<Respuesta>;
  activarFirma(): Promise<Respuesta>;
  tarjeta(): Promise<Respuesta>;
  firmar(idFirma: string, valor: string): Promise<Respuesta>;
}
interface PasoDelCaso { palabra: string; tipo: string; texto: string; textoCompleto: string; linea: number }
interface Caso { titulo: string; id: string | null; etiquetas: string[]; linea: number; pasos: PasoDelCaso[]; pendiente: string | null }
interface PasoEjecutado { texto: string; estado: string; mensaje?: string; esperado?: string; obtenido?: string; sugerencia?: string | null }
interface ResultadoDelCaso { estado: 'verde' | 'rojo' | 'pendiente'; mensaje: string; pasos: PasoEjecutado[] }
interface Opciones {
  envolver?: (paso: PasoDelCaso, correr: () => Promise<void>) => Promise<void>;
  omitir?: (paso: PasoDelCaso) => Promise<void>;
}
interface CatalogoDePasos {
  casos(texto: string): Caso[];
  ejecutarCaso(caso: Caso, banco: Banco, opciones?: Opciones): Promise<ResultadoDelCaso>;
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const catalogo = require('../../laboratorio/catalogo-pasos.js') as CatalogoDePasos;

const RAIZ = path.join(__dirname, '..', '..');
const SIN_CATALOGO = ['toolshop.feature', 'cobranza-voz.feature', 'core-gemelo.feature'];

/** Los .feature que se corren: los de FEATURES, o los de especificaciones/ (con sus subcarpetas). */
function archivosPedidos(): string[] {
  const recorrer = (ruta: string, todos: boolean): string[] => {
    if (!fs.existsSync(ruta)) throw new Error(`FEATURES: no existe «${path.relative(RAIZ, ruta)}»`);
    if (fs.statSync(ruta).isFile()) return [ruta];
    return fs.readdirSync(ruta, { withFileTypes: true }).flatMap((e) => {
      const hijo = path.join(ruta, e.name);
      if (e.isDirectory()) return recorrer(hijo, todos);
      return e.name.endsWith('.feature') && (todos || !SIN_CATALOGO.includes(e.name)) ? [hijo] : [];
    });
  };
  const pedidos = (process.env.FEATURES || '').split(',').map((r) => r.trim()).filter(Boolean);
  if (pedidos.length) return pedidos.flatMap((r) => recorrer(path.resolve(RAIZ, r), true));
  return recorrer(path.join(RAIZ, 'especificaciones'), false);
}

/** La interfaz de banco del catálogo, sobre ClienteBanco (la capa de API de la S3). La clave sale del ambiente. */
function bancoDesde(cliente: ClienteBanco): Banco {
  const claves: Record<string, string> = { ana: usuarios.ana.clave, luis: usuarios.luis.clave, bloqueado: usuarios.bloqueado.clave };
  return {
    claveDe: (usuario) => claves[usuario.toLowerCase()] ?? usuarios.ana.clave,
    login: (usuario, clave) => cliente.login(usuario, clave),
    otp: (idDesafio, codigo) => cliente.otp(idDesafio, codigo),
    leerCodigo: (usuario) => cliente.leerCodigo(usuario),
    cuentas: () => cliente.cuentas(),
    transferir: (origen, destino, monto) => cliente.transferir(origen, destino, monto),
    recargar: (recarga) => cliente.recargar(recarga as Parameters<ClienteBanco['recargar']>[0]),
    confirmarRecarga: (idDesafio, codigo) => cliente.confirmarRecarga(idDesafio, codigo),
    inscribirBeneficiario: (cuenta) => cliente.inscribirBeneficiario(cuenta),
    moverReloj: (cambio) => cliente.moverReloj(cambio),
    activarFirma: () => cliente.activarFirma(),
    tarjeta: () => cliente.tarjeta(),
    firmar: (idFirma, valor) => cliente.firmar(idFirma, valor),
  };
}

for (const archivo of archivosPedidos()) {
  const nombre = path.relative(RAIZ, archivo).split(path.sep).join('/');
  // Un describe por archivo: dos archivos pueden tener el mismo escenario (el CP-104 de la S7 y el de la S8).
  test.describe(nombre, () => {
    for (const caso of catalogo.casos(fs.readFileSync(archivo, 'utf8'))) {
      const tag = caso.etiquetas.filter((t) => /^@[\w-]+$/.test(t));
      const detalle = { tag, annotation: { type: 'escenario', description: `${nombre}:${caso.linea}` } };
      if (caso.pendiente) {
        test(caso.titulo, detalle, () => { test.skip(true, `${caso.pendiente} (${nombre}, línea ${caso.linea})`); });
        continue;
      }
      test(caso.titulo, detalle, async ({ request }) => {
        const resultado = await catalogo.ejecutarCaso(caso, bancoDesde(new ClienteBanco(request)), {
          envolver: (paso, correr) => test.step(paso.textoCompleto, correr),
          omitir: (paso) => test.step.skip(paso.textoCompleto, async () => {}),
        });
        const indefinidos = resultado.pasos.filter((p) => p.estado === 'no definido');
        if (indefinidos.length) test.info().annotations.push({ type: 'paso no definido', description: indefinidos.map((p) => p.texto).join(' | ') });
        if (resultado.estado === 'rojo') throw new Error(resultado.mensaje);
      });
    }
  });
}

