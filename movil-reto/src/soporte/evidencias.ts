/**
 * EVIDENCIA AUTOMÁTICA: un paso() por línea del Gherkin, una captura por paso, otra si algo falla,
 * y un video de cada prueba. Todo queda en movil-reto/evidencias/corrida-<fecha>/<CP>/.
 *
 * La mitad de abajo ya funciona (carpetas, bitácora de pasos, ganchos). Lo que falta es lo que
 * de verdad habla con el celular: guardar la captura y grabar el video. Eso es el HITO 6 (RETO.md).
 *
 * Mientras no lo escribas, las pruebas corren igual: cada paso dice «evidencia pendiente (hito 6)»
 * una vez y sigue. No se cae nada por la evidencia (en movil/ tampoco: la evidencia nunca tumba una prueba).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { driver } from '@wdio/globals';
import { entorno } from '../config/entorno';

// ═════════════════════════════════════════════════════════════════════════════════════════════
//  TU PARTE · HITO 6. Escribe estas tres funciones. Firma y contrato no se cambian.
// ═════════════════════════════════════════════════════════════════════════════════════════════

/**
 * Guarda una captura de la pantalla del celular como <carpeta de la prueba>/<nombre>.png
 * y devuelve la ruta completa del archivo.
 *  - La carpeta de la prueba ya existe: es carpetaDeLaPrueba().
 *  - El archivo debe quedar en disco y pesar más de 0 bytes.
 */
export async function capturar(nombre: string): Promise<string> {
  throw new Error(`TODO hito 6: capturar("${nombre}") todavía no guarda la imagen.`);
}

/**
 * Empieza a grabar la pantalla del celular. Lo llama wdio.conf.ts antes de cada prueba.
 *  - Que un video de 20 s no pese más de unos 2 MB (resolución a la mitad, poca tasa de bits).
 *  - Que no grabe más de 3 minutos.
 */
export async function iniciarVideo(): Promise<void> {
  throw new Error('TODO hito 6: iniciarVideo() todavía no graba.');
}

/**
 * Deja de grabar y guarda el video como <carpeta de la prueba>/video.mp4. Devuelve la ruta.
 *  - Lo que devuelve Appium al parar NO es un archivo: es el video en texto (base64).
 *  - El archivo debe quedar en disco y pesar más de 0 bytes.
 */
export async function detenerVideo(): Promise<string> {
  throw new Error('TODO hito 6: detenerVideo() todavía no guarda el video.');
}

// ═════════════════════════════════════════════════════════════════════════════════════════════
//  DE AQUÍ PARA ABAJO YA ESTÁ COMPLETO. No hace falta tocarlo.
// ═════════════════════════════════════════════════════════════════════════════════════════════

/** Una carpeta por corrida. La fecha se fija una vez (en wdio.conf.ts) para que todas las pruebas usen la misma. */
export function carpetaDeLaCorrida(): string {
  return path.join(entorno.carpetaEvidencias, process.env.KNOT_CORRIDA ?? 'corrida-sin-fecha');
}

function sinTildesNiEspacios(texto: string, largo: number): string {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, largo);
}

/**
 * "@CP-415 Escenario … [clave de 7]" → "CP-415-clave-de-7". El CP va adelante para encontrarlo rápido;
 * lo que va entre corchetes (la fila de una tabla) también, para que las filas no se pisen.
 */
function nombreDeCarpeta(titulo: string): string {
  const cp = titulo.match(/CP-\d+|HITO-\d+|HUMO/)?.[0];
  const fila = titulo.match(/\[([^\]]+)\]/)?.[1];
  if (cp) return fila ? `${cp}-${sinTildesNiEspacios(fila, 40)}` : cp;
  return sinTildesNiEspacios(titulo, 40);
}

// Estado de la prueba que está corriendo (Mocha corre una a la vez en este kit).
let carpetaActual = '';
let numeroDePaso = 0;
let bitacora: string[] = [];
let yaAvisePendiente = false;

/** La carpeta de la prueba que está corriendo (ya creada). */
export function carpetaDeLaPrueba(): string {
  return carpetaActual;
}

/**
 * Llama a una función de evidencia sin dejar que tumbe la prueba.
 * Si todavía es un TODO del hito 6, lo dice UNA vez por corrida y sigue.
 */
async function sinTumbarLaPrueba(accion: () => Promise<unknown>): Promise<void> {
  try {
    await accion();
  } catch (error) {
    const mensaje = (error as Error).message ?? String(error);
    if (mensaje.startsWith('TODO')) {
      if (!yaAvisePendiente) console.log('  (evidencia pendiente: hito 6 en src/soporte/evidencias.ts)');
      yaAvisePendiente = true;
    } else {
      bitacora.push(`  (no se pudo guardar evidencia: ${mensaje.split('\n')[0]})`);
    }
  }
}

export function empezarPrueba(titulo: string): void {
  carpetaActual = path.join(carpetaDeLaCorrida(), nombreDeCarpeta(titulo));
  fs.mkdirSync(carpetaActual, { recursive: true });
  numeroDePaso = 0;
  bitacora = [titulo];
}

/**
 * Un PASO del escenario (como test.step de Playwright): se escribe en la consola con el texto
 * del Gherkin, se ejecuta y deja su captura numerada: 01-dado-que-...png, 02-cuando-...png
 */
export async function paso(texto: string, accion: () => Promise<void>): Promise<void> {
  numeroDePaso++;
  const numero = String(numeroDePaso).padStart(2, '0');
  try {
    await accion();
    if (entorno.pasoLento) await driver.pause(entorno.pasoLento);
    bitacora.push(`  ✓ ${texto}`);
    console.log(`  ✓ ${texto}`);
  } catch (error) {
    bitacora.push(`  ✗ ${texto}`);
    console.log(`  ✗ ${texto}`);
    throw error;
  } finally {
    // Medio segundo para que termine la animación: es para que la FOTO salga bien,
    // no para sincronizar la prueba (eso lo hacen las esperas de PaginaBase y los expect).
    await driver.pause(500);
    await sinTumbarLaPrueba(() => capturar(`${numero}-${sinTildesNiEspacios(texto, 60)}`));
  }
}

/** Lo llama wdio.conf.ts antes de cada prueba. */
export async function empezarGrabacion(): Promise<void> {
  await sinTumbarLaPrueba(iniciarVideo);
}

/** Lo llama wdio.conf.ts después de cada prueba: captura si falló, video y la bitácora de pasos. */
export async function terminarPrueba(paso: boolean, error?: Error): Promise<void> {
  if (!paso) {
    await sinTumbarLaPrueba(() => capturar('FALLO'));
    bitacora.push(`  FALLÓ: ${error?.message.replace(/\s+/g, ' ').trim().slice(0, 300) ?? 'sin mensaje'}`);
  }
  // El grabador de Android solo guarda cuadros cuando la pantalla cambia: un segundo más para que
  // el video alcance a mostrar la última pantalla (el resultado) antes de cortarse.
  await driver.pause(1_000);
  await sinTumbarLaPrueba(detenerVideo);
  fs.writeFileSync(path.join(carpetaActual, 'pasos.txt'), bitacora.join('\n') + '\n', 'utf8');
}
