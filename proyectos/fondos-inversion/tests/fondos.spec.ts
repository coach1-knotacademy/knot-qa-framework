/**
 * Proyecto final · Equipo Fondos de inversión: sus casos (especificaciones/fondos.feature), POR LA PANTALLA.
 * Cada narrador.paso es una línea del Gherkin, con el mismo texto: así el video, el reporte técnico y el reporte
 * para negocio dicen lo mismo que el .feature. El reporte comprueba que ninguna línea quedó sin su paso.
 *
 *   npm.cmd run proyecto:fondos          (pruebas + video + reporte para negocio en proyectos/fondos-inversion/entrega/)
 *
 * El estado de cada escenario se prepara «por API» (FondosDemo.preparar) y la pantalla se usa para lo que se prueba.
 */
import path from 'path';
import { aNumero, clientes, type TipoFondo } from '../src/datos/clientes';
import { abrirSesion, prepararEscenario } from '../src/flujos/sesion';
import { entorno } from '../src/config/entorno';
import { test, expect } from '../src/soporte/fixtures';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const G = require('../../_comun/gherkin.cjs') as { casos(ruta: string): { id: string; tags: string[]; titulo: string; pasos: string[]; fila: number | null; datos: Record<string, string> | null }[] };
const FEATURE = path.join(__dirname, '..', 'especificaciones', 'fondos.feature');

test.describe('Aportes y retiros en fondos de inversión', () => {
  test('@CP-101 Un cliente sin fondo activo no puede abrir uno en línea: lo contacta un asesor', async ({ page, narrador, misFondos }) => {
    await narrador.titulo('CP-101', 'Un cliente sin fondo activo no puede abrir uno en línea: lo contacta un asesor');
    await narrador.paso('Dado que Laura tiene la sesión abierta y no cuenta con un fondo', async () => {
      await abrirSesion(page, 'laura', clientes.lauraSinFondo());
      await expect(misFondos.resumen).toHaveText('Todavía no tienes fondos.');
    });
    await narrador.paso('Cuando intenta abrir un fondo', () => misFondos.intentarAbrirFondo());
    await narrador.paso('Entonces ve el mensaje «Aún no cuentas con un Fondo, te contactaremos con un asesor»', async () => {
      await expect(misFondos.mensaje).toHaveText('Aún no cuentas con un Fondo, te contactaremos con un asesor');
    });
  });

  test('@CP-102 Un cliente en lista restrictiva no puede iniciar sesión', async ({ page, narrador, ingreso, misFondos }) => {
    await narrador.titulo('CP-102', 'Un cliente en lista restrictiva no puede iniciar sesión');
    await narrador.paso('Dado que Pedro está en una lista restrictiva', () => prepararEscenario(page, clientes.pedroEnListaRestrictiva()));
    await narrador.paso('Cuando intenta iniciar sesión con sus credenciales correctas', () => ingreso.ingresar('pedro', entorno.clave));
    await narrador.paso('Entonces ve el mensaje «No es posible iniciar sesión, por favor contactar con un asesor»', async () => {
      await expect(ingreso.mensaje).toHaveText('No es posible iniciar sesión, por favor contactar con un asesor');
      await expect(misFondos.saludo).not.toHaveText(/Hola/); // y no entró
    });
  });

  test('@CP-103 Abrir el fondo Crecer con menos del mínimo muestra una alerta y no abre el fondo', async ({ page, narrador, misFondos, abrirFondo }) => {
    await narrador.titulo('CP-103', 'Abrir el fondo Crecer con menos del mínimo muestra una alerta y no abre el fondo');
    await narrador.paso('Dado que Camila tiene la sesión abierta y ya cuenta con un fondo activo', async () => {
      await abrirSesion(page, 'camila', clientes.camilaConUnFondo());
      await expect(misFondos.resumen).toHaveText('Tienes 1 fondo activo.');
    });
    await narrador.paso('Cuando intenta abrir el fondo Crecer con $2.550.000', async () => {
      await misFondos.intentarAbrirFondo();
      await abrirFondo.abrir('Crecer', aNumero('$2.550.000'));
    });
    await narrador.paso('Entonces ve el mensaje «El monto mínimo para el fondo Crecer es de $5.000.000, por favor seleccione otro fondo o contacte un asesor, gracias»', async () => {
      await expect(abrirFondo.mensaje).toHaveText('El monto mínimo para el fondo Crecer es de $5.000.000, por favor seleccione otro fondo o contacte un asesor, gracias');
    });
    await narrador.paso('Y sigue con 1 fondo activo', async () => {
      await misFondos.volver();
      await expect(misFondos.resumen).toHaveText('Tienes 1 fondo activo.');
    });
  });

  test('@CP-104 Tras un mes, el fondo Digital rinde el 2% sobre el importe', async ({ page, narrador, misFondos, rendimientos, pruebas }) => {
    await narrador.titulo('CP-104', 'Tras un mes, el fondo Digital rinde el 2% sobre el importe');
    await narrador.paso('Dado que Laura tiene la sesión abierta y un fondo Digital con importe inicial de $2.500.000', () =>
      abrirSesion(page, 'laura', clientes.conFondoNuevo('laura', 'Digital', 2_500_000)));
    await narrador.paso('Cuando consulta los rendimientos de su fondo después de 1 mes', async () => {
      await pruebas.avanzarMeses(1);
      await misFondos.verRendimientos('Digital');
    });
    await narrador.paso('Entonces ve una tasa del 2% mensual y un rendimiento de $50.000', async () => {
      await expect(rendimientos.dato('Tasa')).toHaveText('2% mensual');
      await expect(rendimientos.dato('Rendimiento acumulado')).toHaveText('$50.000');
    });
    await narrador.paso('Y el saldo del fondo queda en $2.550.000', async () => {
      await expect(rendimientos.dato('Saldo del fondo')).toHaveText('$2.550.000');
    });
  });

  test('@CP-105 Tras 5 meses, el fondo Crecer rinde el 7% mensual compuesto', async ({ page, narrador, misFondos, rendimientos, pruebas }) => {
    await narrador.titulo('CP-105', 'Tras 5 meses, el fondo Crecer rinde el 7% mensual compuesto');
    await narrador.paso('Dado que Roberto tiene la sesión abierta y un fondo Crecer con importe inicial de $5.200.000', () =>
      abrirSesion(page, 'roberto', clientes.conFondoNuevo('roberto', 'Crecer', 5_200_000)));
    await narrador.paso('Cuando consulta los rendimientos de su fondo después de 5 meses', async () => {
      await pruebas.avanzarMeses(5);
      await misFondos.verRendimientos('Crecer');
    });
    await narrador.paso('Entonces ve una tasa del 7% mensual y un rendimiento acumulado de $2.093.269', async () => {
      await expect(rendimientos.dato('Tasa')).toHaveText('7% mensual');
      await expect(rendimientos.dato('Rendimiento acumulado')).toHaveText('$2.093.269');
    });
    await narrador.paso('Y el saldo del fondo queda en $7.293.269', async () => {
      await expect(rendimientos.dato('Saldo del fondo')).toHaveText('$7.293.269');
    });
  });

  test('@CP-106 @pregunta-negocio Simular un retiro antes de los 12 meses, con los datos tal como llegaron', {
    annotation: {
      type: 'pregunta-negocio',
      description: 'El $4.620.336 no sale de la tabla con los datos del escenario: falta el aporte mensual. Sin aportes, la regla da $6.563.942 (saldo − 10%). Para llegar a $4.620.336 en el fondo Crecer, el aporte mensual tendría que ser $3.887.212. ¿Cómo se calculó?',
    },
  }, async ({ page, narrador, misFondos, simulador }) => {
    await narrador.titulo('CP-106', 'Simular un retiro antes de los 12 meses, con los datos tal como llegaron');
    await narrador.paso('Dado que Roberto tiene la sesión abierta y un fondo Crecer con saldo de $7.293.269 y 5 meses de permanencia', () =>
      abrirSesion(page, 'roberto', clientes.conFondoParaRetiro('roberto', 'Crecer', 7_293_269, 5)));
    await narrador.paso('Cuando simula el retiro de su dinero', async () => {
      await misFondos.simularRetiro('Crecer');
      await simulador.simular();
    });
    await narrador.paso('Entonces el monto disponible a retirar es de $4.620.336', async () => {
      await expect(simulador.disponible).toHaveText('$4.620.336', { timeout: 2_000 });
    });
  });

  // El Esquema: las filas salen del .feature (si el equipo cambia una fila, cambia la prueba).
  for (const caso of G.casos(FEATURE).filter((c) => c.id === 'CP-106' && c.fila)) {
    const d = caso.datos as Record<string, string>;
    test(`@CP-106 fila ${caso.fila} · ${caso.titulo}`, async ({ page, narrador, misFondos, simulador }) => {
      const [dado, cuando, entonces, y] = caso.pasos;
      await narrador.titulo(`CP-106 · fila ${caso.fila}`, caso.titulo);
      await narrador.paso(dado, () =>
        abrirSesion(page, 'roberto', clientes.conFondoParaRetiro('roberto', d.fondo as TipoFondo, 7_293_269, Number(d.permanencia), 1_000_000)));
      await narrador.paso(cuando, async () => {
        await misFondos.simularRetiro(d.fondo);
        await simulador.simular();
      });
      await narrador.paso(entonces, async () => {
        await expect(simulador.retencion).toHaveText('$729.327');
        await expect(simulador.penalizacion).toHaveText(d.penalizacion);
      });
      await narrador.paso(y, async () => {
        await expect(simulador.disponible).toHaveText(d.disponible);
      });
    });
  }
});
