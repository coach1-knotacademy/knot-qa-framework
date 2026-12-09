import { driver } from '@wdio/globals';
import { entorno } from '../config/entorno';
import { PaginaIngreso } from '../paginas/PaginaIngreso';

/**
 * Cada prueba empieza con la app como recién instalada y en la pantalla de ingreso.
 * Es el «contexto nuevo» de Playwright: clearApp borra el localStorage del WebView, que es donde
 * el Banco Demo guarda sesiones, saldos, llaves y pagos. Así ninguna prueba ve los datos de otra.
 */
export async function abrirAppLimpia(): Promise<void> {
  await driver.execute('mobile: clearApp', { appId: entorno.paquete });
  await driver.execute('mobile: activateApp', { appId: entorno.paquete });
  await new PaginaIngreso().esperarQueCargue();
}
