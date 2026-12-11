import { test as base, expect } from '@playwright/test';
import { Narrador } from '../../../_comun/narrador';
import { entorno } from '../config/entorno';
import { PaginaAbrirFondo } from '../paginas/PaginaAbrirFondo';
import { PaginaIngreso } from '../paginas/PaginaIngreso';
import { PaginaMisFondos } from '../paginas/PaginaMisFondos';
import { PaginaPruebas } from '../paginas/PaginaPruebas';
import { PaginaRendimientos } from '../paginas/PaginaRendimientos';
import { PaginaSimuladorRetiro } from '../paginas/PaginaSimuladorRetiro';

/** SOPORTE (inyección de dependencias de la S5): cada prueba recibe sus páginas y el narrador ya armados. */
interface Fixtures {
  narrador: Narrador;
  ingreso: PaginaIngreso;
  misFondos: PaginaMisFondos;
  abrirFondo: PaginaAbrirFondo;
  rendimientos: PaginaRendimientos;
  simulador: PaginaSimuladorRetiro;
  pruebas: PaginaPruebas;
}

export const test = base.extend<Fixtures>({
  page: async ({ page }, usar) => {
    await page.goto(entorno.urlBase);
    await usar(page);
  },
  narrador: async ({ page }, usar) => usar(new Narrador(page, entorno.pausaResultado)),
  ingreso: async ({ page }, usar) => usar(new PaginaIngreso(page)),
  misFondos: async ({ page }, usar) => usar(new PaginaMisFondos(page)),
  abrirFondo: async ({ page }, usar) => usar(new PaginaAbrirFondo(page)),
  rendimientos: async ({ page }, usar) => usar(new PaginaRendimientos(page)),
  simulador: async ({ page }, usar) => usar(new PaginaSimuladorRetiro(page)),
  pruebas: async ({ page }, usar) => usar(new PaginaPruebas(page)),
});
export { expect };
