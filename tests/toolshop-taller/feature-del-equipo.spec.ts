/**
 * TALLER (dic.) · LA EJECUCIÓN REAL del .feature de un equipo contra la Toolshop (practicesoftwaretesting.com).
 *
 * En el taller (laboratorio/taller.html) el pipeline de la ToolShop llega hasta «match de pasos».
 * Este spec es la etapa que falta: corre DE VERDAD cada caso con Playwright, con los pasos de
 * laboratorio/catalogo-toolshop.js y el adaptador src/sitios/toolshop/tiendaParaElTaller.ts.
 *   - Un test() por caso (cada fila de «Ejemplos» es un caso), con su @CP-xxx como etiqueta.
 *   - Un test.step por paso, con el texto del Gherkin: el reporte HTML se lee como el escenario.
 *   - Un paso que no está en el catálogo queda en rojo como «Paso no definido», con el paso más parecido.
 *
 * ¿De dónde sale el .feature?
 *   a) TALLER_FEATURE = ruta a un archivo (para probar en tu máquina), o
 *   b) TALLER_API + TALLER_TOKEN_CI: el último commit de la rama del equipo TALLER_EQUIPO (lo trae scripts/taller-real.js).
 *
 * Al terminar, junta los resultados (la misma forma que ejecutarCaso del taller) y:
 *   - los guarda en reportes/taller-real/<equipo>-<sha>.json, y
 *   - si hay servidor (TALLER_API y TALLER_TOKEN_CI), los envía con POST ${TALLER_API}/real.
 *
 * Correr en tu máquina (Windows, PowerShell):
 *   $env:TALLER_FEATURE = 'especificaciones/toolshop.feature'; npx.cmd playwright test --project=toolshop-taller
 * macOS / Linux:
 *   TALLER_FEATURE=especificaciones/toolshop.feature npx playwright test --project=toolshop-taller
 *
 * La Toolshop es un sitio compartido: de a una prueba (workers: 1), sin reintentos y con pocas peticiones.
 */
import { test } from '@playwright/test';
import { TiendaParaElTaller } from '../../src/sitios/toolshop/tiendaParaElTaller';
import { borrarCorrida, casoSinResultado, catalogo, enviarReporte, EQUIPO, guardar, leerCaso, leerFuente, limpiarMensaje } from './corrida';

// ── Declarar las pruebas ──
const fuente = leerFuente();
const CASOS = fuente.vacio ? [] : catalogo.casos(fuente.texto);
const YA_CORRIDO = process.env.TALLER_SALTAR_SI_YA === '1' && fuente.yaCorrido;
/** Los pasos que se empezaron en el caso actual (para el reporte, si el caso se queda sin tiempo). */
let pasosEmpezados: string[] = [];

if (fuente.vacio) {
  test(`${EQUIPO} · la rama todavía no tiene commits`, () => {
    borrarCorrida();
    test.skip(true, `La rama de «${EQUIPO}» no tiene commits: no hay nada que correr.`);
  });
} else if (YA_CORRIDO) {
  // El cron corre cada 30 minutos: si el último commit ya tiene ejecución real, no se repite (sitio compartido).
  test(`${EQUIPO} · el commit ${fuente.sha} ya tiene ejecución real`, () => {
    borrarCorrida();
    test.skip(true, `El commit ${fuente.sha} de «${EQUIPO}» ya tiene una ejecución real: no se repite. Para repetirla, dispara el workflow a mano.`);
  });
} else if (!CASOS.length) {
  test(`${EQUIPO} · ${fuente.archivo} no tiene escenarios`, () => {
    borrarCorrida();
    throw new Error(`${fuente.archivo} (commit ${fuente.sha}) no tiene ningún «Escenario» ni «Esquema del escenario».`);
  });
} else {
  test.describe(`${EQUIPO} · ${fuente.archivo} · ${fuente.sha}`, () => {
    CASOS.forEach((caso, i) => {
      const tag = caso.etiquetas.filter((t) => /^@[\w-]+$/.test(t));
      const detalle = { tag, annotation: { type: 'escenario', description: `${fuente.archivo}:${caso.linea}` } };

      test(caso.titulo, detalle, async ({ page }) => {
        if (caso.pendiente) {
          guardar(i, await catalogo.ejecutarCaso(caso, null));
          test.skip(true, `${caso.pendiente} (${fuente.archivo}, línea ${caso.linea})`);
        }
        pasosEmpezados = [];
        const resultado = await catalogo.ejecutarCaso(caso, new TiendaParaElTaller(page), {
          // Cada paso del Gherkin es un test.step con su mismo texto.
          envolver: (paso, correr) => { pasosEmpezados.push(paso.textoCompleto); return test.step(paso.textoCompleto, correr); },
          omitir: (paso) => test.step.skip(paso.textoCompleto, async () => {}),
        });
        guardar(i, resultado);
        const indefinidos = resultado.pasos.filter((p) => p.estado === 'no definido');
        if (indefinidos.length) test.info().annotations.push({ type: 'paso no definido', description: indefinidos.map((p) => p.texto).join(' | ') });
        if (resultado.estado === 'rojo') throw new Error(limpiarMensaje(resultado.mensaje));
      });
    });
  });

  // Si un caso se quedó sin tiempo, ejecutarCaso no alcanzó a devolver nada: se anota en rojo con lo que se sabe.
  test.afterEach(async ({}, info) => { // eslint-disable-line no-empty-pattern
    const i = CASOS.findIndex((c) => c.titulo === info.title);
    if (i < 0 || leerCaso(i)) return;
    const mensaje = limpiarMensaje(info.error?.message || `Se acabó el tiempo de la prueba (${Math.round(info.timeout / 1000)} s)`);
    guardar(i, casoSinResultado(CASOS[i], mensaje, pasosEmpezados));
  });

  // Al final: el reporte completo. Este hook corre en cada proceso de Playwright que termina;
  // solo el que encuentra TODOS los casos listos arma el reporte y lo envía (una sola vez).
  // Si alguno no alcanzó a dejar su resultado, lo completa al-terminar.ts (el globalTeardown de este proyecto).
  test.afterAll(async () => {
    await enviarReporte(CASOS, fuente);
  });
}
