/**
 * KIT DE VOZ · Los guiones de las llamadas (guiones.json) y la política de cobranza.
 * Es la capa de DATOS del canal de voz: el esperado de cada llamada vive aquí, no en la prueba.
 *
 * ¿De qué carpeta salen?
 *   - Lo normal (y en clase): voz/ del repo. Todo es ficticio: empresa, personas, montos y fechas.
 *   - Con VOZ_DATOS=<carpeta>: TU carpeta, fuera del repo, con tu guiones.json y tus transcripciones.
 *     Así tus datos se quedan en tu equipo y nunca llegan a git. Ejemplo: voz/mi-ambiente-ejemplo/.
 */
import * as fs from 'fs';
import * as path from 'path';
import { Guion, Politica } from './oraculo';

/** La carpeta del kit en el repo (los audios y guiones de clase). */
export const CARPETA_DEL_KIT = path.join(__dirname, '..', '..', 'voz');

/** true si las llamadas salen de tu carpeta (VOZ_DATOS) y no de los ejemplos de clase. */
export const datosPropios = Boolean(process.env.VOZ_DATOS && process.env.VOZ_DATOS.trim());

/** De dónde se leen guiones.json y las transcripciones. */
export const CARPETA_VOZ = datosPropios ? path.resolve(process.env.VOZ_DATOS!.trim()) : CARPETA_DEL_KIT;

/** Lee un archivo de texto aunque venga del Bloc de notas (con BOM y saltos de línea de Windows). */
export function leerTexto(archivo: string): string {
  return fs.readFileSync(archivo, 'utf8').replace(/^﻿/, '');
}

interface ArchivoDeGuiones {
  empresa?: string;
  politica: Politica;
  llamadas: Partial<Guion>[];
}

function cargar(): ArchivoDeGuiones {
  const archivo = path.join(CARPETA_VOZ, 'guiones.json');
  if (!fs.existsSync(archivo)) {
    throw new Error(
      datosPropios
        ? `VOZ_DATOS apunta a ${CARPETA_VOZ}, pero ahí no está guiones.json. Copia la carpeta voz/mi-ambiente-ejemplo/ y edítala.`
        : `No existe ${archivo}.`,
    );
  }
  try {
    return JSON.parse(leerTexto(archivo));
  } catch (e) {
    throw new Error(`${archivo} no es un JSON válido (revisa comas y comillas): ${(e as Error).message}`);
  }
}

const archivo = cargar();

export const politicaDeCobranza: Politica = archivo.politica;

/**
 * Cada llamada con lo que la prueba necesita. En tu ambiente casi nunca hay un guion palabra por palabra:
 * sin «turnos» la llamada se revisa igual (frases, prohibidas, acuerdo, intención y datos) y el WER no aplica.
 */
export const guionesDeVoz: Guion[] = archivo.llamadas.map((g) => ({
  id: String(g.id),
  caso: g.caso ?? String(g.id),
  cliente: g.cliente ?? '',
  audio: g.audio ?? '',
  turnos: g.turnos ?? [],
  esperado: g.esperado!,
}));

for (const g of guionesDeVoz) {
  if (!g.id || g.id === 'undefined' || !g.esperado) {
    throw new Error(`En ${path.join(CARPETA_VOZ, 'guiones.json')} hay una llamada sin "id" o sin "esperado": ${JSON.stringify(g)}`);
  }
}

/** true si hay un guion de referencia palabra por palabra (con él se mide el WER). */
export function tieneGuionDeReferencia(g: Guion): boolean {
  return g.turnos.length > 0;
}

export function guion(id: string): Guion {
  const encontrado = guionesDeVoz.find((g) => g.id === id);
  if (!encontrado) throw new Error(`No hay guion para la llamada ${id}. Están: ${guionesDeVoz.map((g) => g.id).join(', ')}`);
  return encontrado;
}
