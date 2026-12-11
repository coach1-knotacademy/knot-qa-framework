/**
 * Proyecto final · Equipo Core bancario: sus casos (especificaciones/core-bancario.feature), POR LA PANTALLA del
 * core de práctica. Cada narrador.paso es una línea del Gherkin, con el mismo texto (también la de Antecedentes):
 * así el video, el reporte técnico y el reporte para negocio dicen lo mismo que el .feature.
 *
 *   npm.cmd run proyecto:core          (pruebas + video + reporte para negocio en proyectos/core-bancario/entrega/)
 *
 * Los datos (cuentas, saldos, causas, filial, oficina y rol) salen del .feature: si el equipo cambia una fila o una
 * línea, cambia la prueba. Las filas del bloque «Datos tal como llegaron» llevan @pregunta-negocio.
 */
import path from 'path';
import { comoLoMuestraElCore, ingresoDe, usuarioDe } from '../src/datos/core';
import { ingresarAlCore } from '../src/flujos/sesion';
import type { PaginaIngreso } from '../src/paginas/PaginaIngreso';
import { test, expect } from '../src/soporte/fixtures';

interface Caso { id: string; tags: string[]; bloque?: string; titulo: string; pasos: string[]; fila: number | null; datos: Record<string, string> | null }
// eslint-disable-next-line @typescript-eslint/no-require-imports
const G = require('../../_comun/gherkin.cjs') as { casos(ruta: string): Caso[] };
const CASOS = G.casos(path.join(__dirname, '..', 'especificaciones', 'core-bancario.feature'));
const filas = (id: string) => CASOS.filter((c) => c.id === id && c.fila);
const esPregunta = (c: Caso) => c.tags.includes('@pregunta-negocio');

const PREGUNTA: Record<string, (d: Record<string, string>) => string> = {
  'CP-752': (d) => `En el ambiente de pruebas la cuenta ${d.numero_cuenta} tiene otro saldo disponible (ver «Obtenido»). El caso no dice de dónde sale ${comoLoMuestraElCore(d.saldo_esperado)}: ¿de otro ambiente, de otra fecha o de un saldo que alguien debía preparar antes? Un saldo esperado tiene que salir de datos de prueba conocidos.`,
  'CP-753': (d) => `El caso supone un saldo inicial de ${comoLoMuestraElCore(d.saldo_inicial)} que la cuenta ${d.numero_cuenta} no tiene en el ambiente, y nombra la causa «${d.causa}», que el core no tiene con ese nombre (mismo código, otro nombre: ver la fila «Datos del core de práctica»).`,
};

test.describe('Autenticación en el core y consulta de cuentas y saldos disponibles', () => {
  /** La línea de Antecedentes: el core abre en el ambiente de pruebas y la persona del Gherkin es un usuario de práctica. */
  async function antecedente(linea: string, ingreso: PaginaIngreso) {
    const nombre = (linea.match(/que (\S+) tiene un usuario activo/) || [])[1] || '';
    expect(usuarioDe(nombre), `${nombre} en los usuarios de práctica`).toBeTruthy();
    await expect(ingreso.titulo).toBeVisible();
    await expect(ingreso.ambiente).toHaveText('pruebas');
  }

  const [cp751] = CASOS.filter((c) => c.id === 'CP-751');
  test(`@CP-751 ${cp751.titulo}`, async ({ page, narrador, ingreso }) => {
    const [dado, cuando, entonces] = cp751.pasos;
    await narrador.titulo('CP-751', cp751.titulo);
    await narrador.paso(dado, () => antecedente(dado, ingreso));
    await narrador.paso(cuando, () => ingresarAlCore(page, ingresoDe(cuando)));
    await narrador.paso(entonces, async () => {
      await narrador.resaltar(ingreso.perfilActivo);
      await expect(ingreso.perfilActivo).toHaveText(ingresoDe(cuando).rol);
    });
  });

  for (const caso of filas('CP-752')) {
    const d = caso.datos as Record<string, string>;
    const anotacion = esPregunta(caso) ? { annotation: { type: 'pregunta-negocio', description: PREGUNTA['CP-752'](d) } } : {};
    test(`@CP-752 fila ${caso.fila} · ${caso.titulo} · ${caso.bloque}`, anotacion, async ({ page, narrador, ingreso, consulta }) => {
      const [antes, dado, cuando, entonces] = caso.pasos;
      await narrador.titulo(`CP-752 · fila ${caso.fila}`, `${caso.titulo} · ${caso.bloque}`);
      await narrador.paso(antes, () => antecedente(antes, ingreso));
      await narrador.paso(dado, async () => {
        await ingresarAlCore(page, ingresoDe(dado));
        await expect(consulta.perfilActivo).toHaveText(ingresoDe(dado).rol);
      });
      await narrador.paso(cuando, async () => {
        await consulta.consultar(d.numero_cuenta);
        // «de tipo … en …» identifica la cuenta: si no es la de ese tipo y moneda, no es la cuenta del caso.
        await expect(consulta.campo('Tipo de cuenta')).toHaveText(d.tipo_cuenta);
        await expect(consulta.campo('Moneda')).toHaveText(d.moneda);
      });
      await narrador.paso(entonces, async () => {
        await expect(consulta.campo('Estado')).toHaveText(d.estado);
        await narrador.resaltar(consulta.campo('Saldo disponible'));
        await expect(consulta.campo('Saldo disponible')).toHaveText(comoLoMuestraElCore(d.saldo_esperado), { timeout: 2_000 });
      });
    });
  }

  for (const caso of filas('CP-753')) {
    const d = caso.datos as Record<string, string>;
    const anotacion = esPregunta(caso) ? { annotation: { type: 'pregunta-negocio', description: PREGUNTA['CP-753'](d) } } : {};
    test(`@CP-753 fila ${caso.fila} · ${caso.titulo} · ${caso.bloque}`, anotacion, async ({ page, narrador, ingreso, consulta, nota }) => {
      const [antes, dado, y, cuando, entonces] = caso.pasos;
      await narrador.titulo(`CP-753 · fila ${caso.fila}`, `${caso.titulo} · ${caso.bloque}`);
      await narrador.paso(antes, () => antecedente(antes, ingreso));
      await narrador.paso(dado, () => ingresarAlCore(page, ingresoDe(dado)));
      await narrador.paso(y, async () => {
        await consulta.consultar(d.numero_cuenta);
        // Un saldo inicial que no cuadra se anota pero NO detiene el caso: así, en una sola corrida, salen a la luz
        // todos los datos del caso que no coinciden con el ambiente (el saldo y, después, la causa).
        await narrador.resaltar(consulta.campo('Saldo disponible'));
        await expect.soft(consulta.campo('Saldo disponible')).toHaveText(comoLoMuestraElCore(d.saldo_inicial), { timeout: 2_000 });
      });
      await narrador.paso(cuando, () => nota.aplicar({ tipo: d.tipo_transaccion, causa: d.causa, monto: d.monto, concepto: d.concepto }));
      await narrador.paso(entonces, async () => {
        await expect(nota.mensaje).toHaveText('Nota registrada correctamente');
        await narrador.resaltar(nota.campo('Nuevo saldo disponible'));
        await expect(nota.campo('Nuevo saldo disponible')).toHaveText(comoLoMuestraElCore(d.saldo_final));
        // Y la consulta lo confirma: el saldo quedó guardado en la cuenta, no solo en el comprobante.
        await consulta.consultar(d.numero_cuenta);
        await narrador.resaltar(consulta.campo('Saldo disponible'));
        await expect(consulta.campo('Saldo disponible')).toHaveText(comoLoMuestraElCore(d.saldo_final));
      });
    });
  }
});
