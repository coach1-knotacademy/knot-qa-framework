import type { Page } from '@playwright/test';
import { entorno } from '../config/entorno';
import type { Estado } from '../datos/clientes';
import { PaginaIngreso } from '../paginas/PaginaIngreso';

/** FLUJOS (Screenplay de la S5): tareas de negocio que juntan varias páginas. */

/** Deja la app en el estado del escenario (como «por API»: rápido y estable) y en la pantalla de ingreso. */
export async function prepararEscenario(page: Page, estado: Estado): Promise<void> {
  await page.evaluate((e) => (window as unknown as { FondosDemo: { preparar(x: unknown): void } }).FondosDemo.preparar(e), estado);
}

/** «Dado que <cliente> tiene la sesión abierta…»: prepara el estado e ingresa por la pantalla. */
export async function abrirSesion(page: Page, usuario: string, estado: Estado): Promise<void> {
  await prepararEscenario(page, estado);
  await new PaginaIngreso(page).ingresar(usuario, entorno.clave);
}
