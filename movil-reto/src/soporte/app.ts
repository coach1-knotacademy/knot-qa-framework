import { driver } from '@wdio/globals';
import { entorno } from '../config/entorno';
import { PaginaInicio } from '../paginas/PaginaInicio';

/**
 * Cada prueba empieza con la app como recién instalada y en la pantalla de inicio.
 * Es el equivalente del "contexto nuevo" que Playwright da a cada prueba: así ninguna depende de otra.
 * ("mobile: clearApp" borra los datos de la app, como Ajustes → Apps → Borrar almacenamiento).
 *
 * YA ESTÁ COMPLETO. Lo llama wdio.conf.ts antes de cada prueba (beforeTest).
 */
export async function abrirAppLimpia(): Promise<void> {
  await driver.execute('mobile: clearApp', { appId: entorno.paquete });
  await driver.execute('mobile: activateApp', { appId: entorno.paquete });
  await new PaginaInicio().esperarQueCargue();
}
