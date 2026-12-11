/**
 * Proyecto final · Equipo 7: sus recargas a celular y transferencias (especificaciones/recargas-celular.feature), POR LA
 * PANTALLA del Banco Demo. Cada narrador.paso es una línea del Gherkin, con el mismo texto: así el video, el reporte
 * técnico y el reporte para negocio dicen lo mismo que el .feature.
 *
 *   npm.cmd run proyecto:recargas     (pruebas + video + reporte para negocio en proyectos/recargas-celular/entrega/)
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
const CASOS = G.casos(path.join(__dirname, '..', 'especificaciones', 'recargas-celular.feature'));

test.describe('Recargas a celular y transferencias en el Banco Demo', () => {
  for (const caso of CASOS) {
    // «@CP-652 fila 2 · …»: el reporte encuentra cada fila por su número.
    test(caso.fila ? `@${caso.id} fila ${caso.fila} · ${caso.titulo}` : `@${caso.id} ${caso.titulo}`, async ({ narrador, mundo }) => {
      await narrador.titulo(caso.fila ? `${caso.id} · fila ${caso.fila}` : caso.id, caso.titulo);
      for (const linea of caso.pasos) await narrador.paso(linea, () => ejecutarLinea(mundo, linea));
    });
  }
});
