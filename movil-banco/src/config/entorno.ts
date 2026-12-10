/**
 * CAPA DE CONFIGURACIÓN (la misma idea que en movil/ y en el framework de Playwright).
 * Aquí se decide UNA vez dónde está Appium, qué dispositivo se usa y qué app se instala.
 * Orden de prioridad: la terminal ($env:DISPOSITIVO = '...') > el archivo .env > el valor por omisión.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';

// movil-banco/ (este archivo está en movil-banco/src/config/).
export const RAIZ = path.resolve(import.meta.dirname, '..', '..');

try {
  process.loadEnvFile(path.join(RAIZ, '.env'));
} catch {
  // Sin archivo .env: se usan la terminal y los valores por omisión.
}

function leer(nombre: string, porOmision: string): string {
  const valor = process.env[nombre]?.trim();
  return valor ? valor : porOmision;
}

function numero(nombre: string, porOmision: number): number {
  const texto = leer(nombre, String(porOmision));
  const valor = Number(texto);
  if (!Number.isInteger(valor) || valor <= 0) {
    throw new Error(`La variable ${nombre} debe ser un número entero positivo y vale «${texto}».`);
  }
  return valor;
}

export const entorno = {
  host: leer('APPIUM_HOST', '127.0.0.1'),
  puerto: numero('APPIUM_PUERTO', 4723),
  /** El nombre que muestra «adb devices». */
  dispositivo: leer('DISPOSITIVO', 'emulator-5554'),
  versionAndroid: leer('VERSION_ANDROID', ''),
  rutaApp: path.resolve(RAIZ, leer('RUTA_APP', path.join('apps', 'banco-demo.apk'))),
  /** El paquete del Banco Demo en Android (capacitor.config.json → appId). */
  paquete: 'co.knotacademy.bancodemo',
  tiempoArranque: numero('TIEMPO_ARRANQUE', 120_000),
  /** Pausa extra después de cada paso (ms): solo para grabar una demo que se pueda seguir. Como slowMo. */
  pasoLento: Number(leer('PASO_LENTO', '0')) || 0,
  carpetaEvidencias: path.join(RAIZ, 'evidencias'),
} as const;

/** Falla temprano y en español si falta el APK. */
export function verificarApp(): void {
  if (!fs.existsSync(entorno.rutaApp)) {
    throw new Error(
      `No encuentro la app en ${entorno.rutaApp}.\n` +
      '  Descárgala con:  npm.cmd run app:descargar   (macOS: npm run app:descargar). Trae el APK del release del curso.\n' +
      '  O compílala con:  npm.cmd run apk, o pon aquí el APK que te compartió el instructor.\n' +
      '  O cambia la ruta con la variable RUTA_APP (ver .env.ejemplo).',
    );
  }
}

/** Las CAPACIDADES: lo que el cliente le pide a Appium al abrir la sesión («abrir el navegador», pero en un celular). */
export function capacidades(): WebdriverIO.Capabilities {
  return {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': entorno.dispositivo,
    'appium:udid': entorno.dispositivo,
    ...(entorno.versionAndroid ? { 'appium:platformVersion': entorno.versionAndroid } : {}),
    'appium:app': entorno.rutaApp,
    // Siempre instala el APK de apps/: si no, con la misma versión (versionCode) Appium deja la app vieja del celular
    // y la prueba corre contra la pantalla de ayer sin avisar.
    'appium:enforceAppInstall': true,
    'appium:appWaitActivity': '*',
    // Siempre en vertical: en un celular real con la rotación automática activa, la app puede girar a horizontal,
    // el teclado tapa el formulario y un campo «desaparece» del árbol (pasó en un Redmi con Android 11).
    'appium:orientation': 'PORTRAIT',
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 300,
    'appium:uiautomator2ServerLaunchTimeout': entorno.tiempoArranque,
    'appium:uiautomator2ServerInstallTimeout': entorno.tiempoArranque,
    'appium:adbExecTimeout': 60_000,
  };
}
