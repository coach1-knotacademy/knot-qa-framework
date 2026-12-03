/**
 * TALLER (dic.) · LO QUE COMPARTEN el spec de la ejecución real (feature-del-equipo.spec.ts)
 * y el cierre de la corrida (al-terminar.ts): de dónde sale el .feature, dónde se guarda cada caso
 * y cómo se arma y se envía el reporte al taller.
 *
 * ¿Por qué en disco y no en memoria? Cuando un caso queda en rojo, Playwright cambia de proceso (worker):
 * lo que estaba en memoria se pierde. Cada caso deja su resultado en un archivo de la carpeta de la corrida.
 */
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import type { TiendaParaElTaller } from '../../src/sitios/toolshop/tiendaParaElTaller';

// ── El catálogo es JavaScript (lo usa también el navegador): aquí se describe su forma. ──
export interface PasoDelCaso { palabra: string; tipo: string; texto: string; textoCompleto: string; linea: number }
export interface Caso { titulo: string; id: string | null; etiquetas: string[]; linea: number; fila?: unknown; pasos: PasoDelCaso[]; pendiente: string | null }
export interface PasoEjecutado { palabra?: string; texto: string; linea?: number; estado: string; mensaje?: string; esperado?: unknown; obtenido?: unknown; sugerencia?: string | null; ms?: number }
export interface ResultadoDelCaso { titulo: string; id: string | null; etiquetas: string[]; linea: number; fila?: unknown; estado: 'verde' | 'rojo' | 'pendiente'; mensaje: string; pasos: PasoEjecutado[] }
interface Resumen { total: number; ejecutados: number; verdes: number; rojos: number; pendientes: number; texto: string }
interface Opciones {
  envolver?: (paso: PasoDelCaso, correr: () => Promise<void>) => Promise<void>;
  omitir?: (paso: PasoDelCaso) => Promise<void>;
}
interface CatalogoDePasos {
  casos(texto: string): Caso[];
  ejecutarCaso(caso: Caso, tienda: TiendaParaElTaller | null, opciones?: Opciones): Promise<ResultadoDelCaso>;
  resumir(escenarios: ResultadoDelCaso[]): Resumen;
}
/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const Catalogos = require('../../laboratorio/catalogo-pasos.js') as any;
const ToolShop = require('../../laboratorio/catalogo-toolshop.js') as any;
/* eslint-enable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
export const catalogo = Catalogos.crearCatalogo({ pasos: ToolShop.PASOS, tipos: ToolShop.TIPOS, nuevoMundo: ToolShop.nuevoMundo, sistema: ToolShop.sistema }) as CatalogoDePasos;

// ── Dónde y para quién ──
const RAIZ = path.join(__dirname, '..', '..');
const SALIDA = path.join(RAIZ, 'reportes', 'taller-real');
export const EQUIPO = process.env.TALLER_EQUIPO || 'toolshop';
const API = (process.env.TALLER_API || '').replace(/\/+$/, '');
const TOKEN = process.env.TALLER_TOKEN_CI || '';
const CON_SERVIDOR = Boolean(API && TOKEN);
// La marca de esta corrida la pone playwright.config.ts y la heredan todos los procesos de Playwright.
export const CARPETA_CORRIDA = path.join(SALIDA, '.corridas', `${EQUIPO}-${process.env.TALLER_CORRIDA || 'manual'}`);
const FUENTE_GUARDADA = path.join(CARPETA_CORRIDA, 'fuente.json');

export interface Fuente { texto: string; archivo: string; sha: string; yaCorrido: boolean; vacio: boolean }

/** ¿Ya hay un .feature para esta corrida? (sin descargar nada) */
export const hayFuente = () => Boolean(process.env.TALLER_FEATURE) || fs.existsSync(FUENTE_GUARDADA);

/** El .feature que se va a correr: el archivo de TALLER_FEATURE o el último commit del equipo en el servidor. */
export function leerFuente(): Fuente {
  if (process.env.TALLER_FEATURE) {
    const ruta = path.resolve(RAIZ, process.env.TALLER_FEATURE);
    if (!fs.existsSync(ruta)) throw new Error(`TALLER_FEATURE: no existe «${ruta}»`);
    return { texto: fs.readFileSync(ruta, 'utf8'), archivo: path.basename(ruta), sha: process.env.TALLER_SHA || 'local', yaCorrido: false, vacio: false };
  }
  if (!CON_SERVIDOR) {
    throw new Error('¿Qué .feature corro? Pon TALLER_FEATURE con la ruta de un archivo, o TALLER_API y TALLER_TOKEN_CI para traer el último commit del equipo.');
  }
  // Si otro proceso de esta misma corrida ya lo trajo, se usa ese: así todos corren el MISMO commit
  // (aunque el equipo haga otro commit mientras tanto).
  if (fs.existsSync(FUENTE_GUARDADA)) return JSON.parse(fs.readFileSync(FUENTE_GUARDADA, 'utf8')) as Fuente;

  let salida: string;
  try {
    // Un proceso aparte, porque los test() se declaran sin await. La clave va en el ambiente, nunca en la línea de comandos.
    salida = execFileSync(process.execPath, [path.join(RAIZ, 'scripts', 'taller-real.js'), '--json', '--carpeta', CARPETA_CORRIDA], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    throw new Error(String((e as { stderr?: string }).stderr || (e as Error).message).trim());
  }
  const d = JSON.parse(salida.trim().split('\n').pop() || '{}');
  const fuente: Fuente = d.vacio
    ? { texto: '', archivo: '', sha: '', yaCorrido: false, vacio: true }
    : { texto: fs.readFileSync(d.ruta, 'utf8'), archivo: d.archivo, sha: d.sha, yaCorrido: Boolean(d.yaCorrido), vacio: false };
  fs.mkdirSync(CARPETA_CORRIDA, { recursive: true });
  fs.writeFileSync(FUENTE_GUARDADA, JSON.stringify(fuente));
  return fuente;
}

/** Cuando no se corre ningún caso, la carpeta de la corrida ya no sirve: se borra. */
export const borrarCorrida = () => fs.rmSync(CARPETA_CORRIDA, { recursive: true, force: true });

// ── El resultado de cada caso, en disco ──
const archivoDelCaso = (i: number) => path.join(CARPETA_CORRIDA, `caso-${String(i).padStart(3, '0')}.json`);
const sinColor = (t: unknown) => String(t).replace(/\u001b\[[0-9;]*m/g, '');
/** Un mensaje de Playwright, sin colores y sin el «Call log» (que es para depurar, no para el reporte del equipo). */
export const limpiarMensaje = (t: unknown) => sinColor(t).split('\nCall log:')[0].trim();

export function guardar(i: number, r: ResultadoDelCaso): void {
  const limpio: ResultadoDelCaso = {
    ...r,
    mensaje: limpiarMensaje(r.mensaje),
    pasos: r.pasos.map((p) => ({
      ...p,
      ...(p.mensaje !== undefined ? { mensaje: limpiarMensaje(p.mensaje) } : {}),
      ...(p.obtenido !== undefined ? { obtenido: sinColor(p.obtenido) } : {}),
    })),
  };
  fs.mkdirSync(CARPETA_CORRIDA, { recursive: true });
  fs.writeFileSync(archivoDelCaso(i), JSON.stringify(limpio));
}

export const leerCaso = (i: number): ResultadoDelCaso | null => (fs.existsSync(archivoDelCaso(i)) ? JSON.parse(fs.readFileSync(archivoDelCaso(i), 'utf8')) : null);

/** Un caso que no alcanzó a dejar su resultado (se acabó el tiempo o se cerró el proceso): queda en rojo. */
export function casoSinResultado(caso: Caso, mensaje: string, empezados: string[] = []): ResultadoDelCaso {
  return {
    titulo: caso.titulo, id: caso.id, etiquetas: caso.etiquetas, linea: caso.linea, fila: caso.fila ?? null, estado: 'rojo', mensaje,
    pasos: caso.pasos.map((p) => {
      const k = empezados.indexOf(p.textoCompleto);
      const estado = k < 0 ? 'omitido' : k === empezados.length - 1 ? 'rojo' : 'verde';
      return { palabra: p.palabra, texto: p.textoCompleto, linea: p.linea, estado, ...(estado === 'rojo' ? { mensaje } : {}) };
    }),
  };
}

/**
 * Arma el reporte (la forma del taller: fecha, resumen y escenarios), lo guarda en
 * reportes/taller-real/<equipo>-<sha>.json y, si hay servidor, lo envía con POST ${TALLER_API}/real.
 * Se envía UNA sola vez por corrida. Sin completarFaltantes, espera a que todos los casos tengan resultado.
 */
export async function enviarReporte(casos: Caso[], fuente: Fuente, { completarFaltantes = false } = {}): Promise<void> {
  const leidos = casos.map((c, i) => leerCaso(i) ?? (completarFaltantes ? casoSinResultado(c, 'La prueba se cortó antes de dejar su resultado (tiempo agotado o el proceso se cerró). Mira el trace en el reporte HTML.') : null));
  if (leidos.some((e) => !e)) return;
  const escenarios = leidos as ResultadoDelCaso[];
  const marca = path.join(CARPETA_CORRIDA, 'enviado');
  if (fs.existsSync(marca)) return;
  fs.mkdirSync(CARPETA_CORRIDA, { recursive: true });
  fs.writeFileSync(marca, new Date().toISOString());

  const reporte = { fecha: new Date().toISOString(), resumen: catalogo.resumir(escenarios), escenarios };
  const ms = escenarios.reduce((s, e) => s + e.pasos.reduce((t, p) => t + (p.ms || 0), 0), 0);
  const enlace = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : undefined;
  const cuerpo = { equipo: EQUIPO, sha: fuente.sha, reporte, ms, ...(enlace ? { enlace } : {}) };

  fs.mkdirSync(SALIDA, { recursive: true });
  const ruta = path.join(SALIDA, `${EQUIPO}-${fuente.sha}.json`);
  fs.writeFileSync(ruta, JSON.stringify(cuerpo, null, 2));
  console.log(`\nEjecución real · ${EQUIPO} · commit ${fuente.sha}: ${reporte.resumen.texto}\nReporte: ${path.relative(RAIZ, ruta)}`);

  if (CON_SERVIDOR) {
    // Si el servidor no responde, se registra y ya: el reporte HTML y el JSON quedan igual.
    try {
      const r = await fetch(`${API}/real`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(20_000),
      });
      const texto = await r.text();
      if (r.ok) console.log(`Enviado al taller (${r.status}): ${texto}`);
      else console.error(`El taller no recibió el reporte (${r.status}): ${texto}`);
    } catch (e) {
      console.error(`No se pudo enviar el reporte al taller: ${(e as Error).message}`);
    }
  }
  borrarCorrida();
}
