/**
 * LAS PRUEBAS DEL RETO, una por hito (RETO.md). Hoy están todas en PENDIENTE: `it.skip`.
 *
 * Cómo se trabaja cada hito:
 *   1. Cambia `it.skip(` por `it(` SOLO en la prueba del hito en el que vas.
 *   2. Córrela sola:  npm.cmd test -- --mochaOpts.grep "CP-411"
 *   3. Va a fallar con «TODO hito N: …». Ese mensaje te dice qué método falta y en qué archivo.
 *   4. Escribe ese método (src/paginas/...) y vuelve al paso 2 hasta ver el verde.
 *
 * Las pruebas de los hitos 2, 3, 4 (CP-413) y 6 ya están escritas: te dicen QUÉ se espera.
 * Las del CP-414, el CP-415 (hito 5) y los extras las escribes tú, con el Gherkin al lado.
 *
 * Reglas (las mismas de movil/): la prueba no tiene ni un selector (están en src/paginas/);
 * los datos salen de src/datos/; cada paso() tiene el texto EXACTO de la línea del Gherkin.
 * Antes de cada prueba la app se abre limpia en la pantalla de inicio (wdio.conf.ts → beforeTest).
 */
import * as fs from 'node:fs';
import { expect } from '@wdio/globals';
import { PaginaAlerta } from '../src/paginas/PaginaAlerta';
import { PaginaFormularios } from '../src/paginas/PaginaFormularios';
import { PaginaLogin } from '../src/paginas/PaginaLogin';
import { cuentas, registros } from '../src/datos/cuentas';
import { validacionesDelLogin } from '../src/datos/validaciones';
import { capturar, detenerVideo, iniciarVideo, paso } from '../src/soporte/evidencias';

const login = new PaginaLogin();
const alerta = new PaginaAlerta();
// Ya importados para los hitos que escribes tú: registros (CP-414), validacionesDelLogin (CP-415), formularios (extras).
const formularios = new PaginaFormularios();

describe('Hito 2 · Tu primer Page Object (PaginaLogin)', () => {
  it.skip('@CP-411 La pantalla de inicio de sesión muestra su formulario', async () => {
    await paso('Dado que la persona abre la pestaña «Login»', async () => {
      await login.abrir();
    });
    await paso('Entonces ve el título «Login / Sign up Form»', async () => {
      expect(await login.leerTitulo()).toBe('Login / Sign up Form');
    });
    await paso('Y ve el botón «LOGIN»', async () => {
      expect(await login.seVeElBotonEntrar()).toBe(true);
    });
  });
});

describe('Hito 3 · Un caso en verde (PaginaLogin + PaginaAlerta)', () => {
  it.skip('@CP-412 Una persona entra con un correo válido y una clave de 8 caracteres', async () => {
    await paso('Dado que la persona abre la pestaña «Login»', async () => {
      await login.abrir();
    });
    await paso(`Cuando entra con «${cuentas.valida.correo}» y la clave «${cuentas.valida.clave}»`, async () => {
      await login.entrarCon(cuentas.valida);
    });
    await paso('Entonces ve la alerta «Success» con el mensaje «You are logged in!»', async () => {
      expect(await alerta.leerTitulo()).toBe('Success');
      expect(await alerta.leerMensaje()).toBe('You are logged in!');
    });
    await paso('Y al tocar «OK» la alerta se cierra', async () => {
      await alerta.aceptar();
      expect(await alerta.estaAbierta()).toBe(false);
    });
  });
});

describe('Hito 4 · Un caso negativo', () => {
  it.skip('@CP-413 Un correo sin arroba no deja entrar', async () => {
    await paso('Dado que la persona abre la pestaña «Login»', async () => {
      await login.abrir();
    });
    await paso(`Cuando entra con «${cuentas.correoSinArroba.correo}» y la clave «${cuentas.correoSinArroba.clave}»`, async () => {
      await login.entrarCon(cuentas.correoSinArroba);
    });
    await paso('Entonces ve solo el mensaje «Please enter a valid email address»', async () => {
      // toEqual con la lista completa: si además apareciera otro mensaje, la prueba lo cazaría.
      expect(await login.leerMensajesDeValidacion()).toEqual(['Please enter a valid email address']);
    });
    await paso('Y no aparece ninguna alerta', async () => {
      expect(await alerta.estaAbierta()).toBe(false);
    });
  });

  // TÚ la escribes: un paso() por línea del @CP-414 (especificaciones/ingreso.feature),
  // con los datos de registros.clavesDistintas (src/datos/cuentas.ts).
  it.skip('@CP-414 Registrarse con dos claves distintas no crea la cuenta', async () => {
    throw new Error('TODO hito 4: escribe esta prueba (CP-414) con sus paso() y sus expect.');
  });
});

describe('Hito 5 · Un caso con datos de una tabla (@CP-415)', () => {
  // TÚ la escribes. Recorre validacionesDelLogin (src/datos/validaciones.ts) y crea UN it() POR FILA,
  // con el caso entre corchetes al final del título, así:
  //   '@CP-415 El login valida correo y clave antes de intentar entrar [clave de 7 caracteres]'
  // (los corchetes hacen que cada fila tenga su propia carpeta de evidencias).
  // Cuando lo tengas, borra esta prueba de relleno.
  it.skip('@CP-415 El login valida correo y clave antes de intentar entrar [una prueba por fila]', async () => {
    throw new Error('TODO hito 5: crea un it() por cada fila de validacionesDelLogin.');
  });
});

describe('Hito 6 · La evidencia (captura y video)', () => {
  it.skip('@HITO-6 La evidencia de la prueba queda guardada en disco', async () => {
    await paso('Dado que la prueba está grabando la pantalla desde que empezó', async () => {
      // wdio.conf.ts ya llamó a iniciarVideo() antes de esta prueba.
    });
    await paso('Cuando se toma una captura', async () => {
      const archivo = await capturar('captura-de-control');
      expect(fs.existsSync(archivo) && fs.statSync(archivo).size > 0).toBe(true);
    });
    await paso('Entonces al parar la grabación queda un video que no está vacío', async () => {
      const video = await detenerVideo();
      expect(video.endsWith('.mp4')).toBe(true);
      expect(fs.existsSync(video) && fs.statSync(video).size > 0).toBe(true);
      // Se vuelve a grabar para que wdio.conf.ts (afterTest) encuentre una grabación que parar.
      await iniciarVideo();
    });
  });
});

describe('Extra · Los controles de la pantalla de formularios (si te sobra tiempo)', () => {
  // TÚ las escribes, con especificaciones/formularios.feature y PaginaFormularios.
  it.skip('@CP-416 Lo que se escribe en el campo se repite debajo', async () => {
    throw new Error('TODO extra: escribe esta prueba (CP-416).');
  });

  it.skip('@CP-417 El interruptor cambia su leyenda al encenderse', async () => {
    throw new Error('TODO extra: escribe esta prueba (CP-417).');
  });

  it.skip('@CP-418 La lista desplegable muestra la opción elegida', async () => {
    throw new Error('TODO extra: escribe esta prueba (CP-418).');
  });
});
