import type { Page } from '@playwright/test';
import { entorno } from '../config/entorno';
import type { Ingreso } from '../datos/core';
import { PaginaIngreso } from '../paginas/PaginaIngreso';

/** FLUJOS (Screenplay de la S5): tareas de negocio que juntan varias pantallas. */

/** Ingresa al core con la clave del ambiente de pruebas (la clave nunca va en el Gherkin). */
export async function ingresarAlCore(page: Page, datos: Ingreso): Promise<void> {
  await new PaginaIngreso(page).ingresar(datos, entorno.clave);
}
