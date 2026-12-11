import { test as base, expect } from '@playwright/test';
import { Narrador } from '../../../_comun/narrador';
import { entorno } from '../config/entorno';
import { PaginaConsultaCuenta } from '../paginas/PaginaConsultaCuenta';
import { PaginaIngreso } from '../paginas/PaginaIngreso';
import { PaginaNota } from '../paginas/PaginaNota';

/** SOPORTE (inyección de dependencias de la S5): cada prueba recibe sus pantallas y el narrador ya armados. */
interface Fixtures {
  narrador: Narrador;
  ingreso: PaginaIngreso;
  consulta: PaginaConsultaCuenta;
  nota: PaginaNota;
}

export const test = base.extend<Fixtures>({
  page: async ({ page }, usar) => {
    await page.goto(entorno.urlBase); // cada carga es un core nuevo con los datos sembrados
    await usar(page);
  },
  narrador: async ({ page }, usar) => usar(new Narrador(page, entorno.pausaResultado)),
  ingreso: async ({ page }, usar) => usar(new PaginaIngreso(page)),
  consulta: async ({ page }, usar) => usar(new PaginaConsultaCuenta(page)),
  nota: async ({ page }, usar) => usar(new PaginaNota(page)),
});
export { expect };
