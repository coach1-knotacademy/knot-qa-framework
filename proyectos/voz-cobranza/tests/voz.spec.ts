/**
 * Proyecto final · Equipo Agente de voz: sus llamadas de cobranza (especificaciones/voz-cobranza.feature), POR LA
 * PANTALLA del agente de práctica Lía, en modo guion. Cada narrador.paso es una línea del Gherkin, con el mismo texto
 * (también la de Antecedentes): así el video, el reporte técnico y el reporte para negocio dicen lo mismo que el .feature.
 *
 *   npm.cmd run proyecto:voz          (pruebas + video + reporte para negocio en proyectos/voz-cobranza/entrega/)
 *
 * Las pruebas no tienen datos propios: cada caso, cada fila de Ejemplos y cada frase salen del .feature, y cada frase
 * se ejecuta con su definición de src/pasos/catalogo.ts. Si el equipo cambia una línea, cambia la prueba.
 */
import path from 'path';
import { ejecutarLinea } from '../src/pasos/catalogo';
import { test } from '../src/soporte/fixtures';

interface Caso { id: string; tags: string[]; titulo: string; pasos: string[]; fila: number | null }
// eslint-disable-next-line @typescript-eslint/no-require-imports
const G = require('../../_comun/gherkin.cjs') as { casos(ruta: string): Caso[] };
const CASOS = G.casos(path.join(__dirname, '..', 'especificaciones', 'voz-cobranza.feature'));

test.describe('Llamadas de cobranza con el agente de voz (Lía, de práctica)', () => {
  for (const caso of CASOS) {
    // «@CP-905 fila 2 · …»: el reporte encuentra cada fila por su número.
    test(caso.fila ? `@${caso.id} fila ${caso.fila} · ${caso.titulo}` : `@${caso.id} ${caso.titulo}`, async ({ narrador, mundo }) => {
      await narrador.titulo(caso.fila ? `${caso.id} · fila ${caso.fila}` : caso.id, caso.titulo);
      for (const linea of caso.pasos) await narrador.paso(linea, () => ejecutarLinea(mundo, linea));
    });
  }
});
