import { test as base, expect } from '@playwright/test';
import { Narrador } from '../../../_comun/narrador';
import { ClienteBanco } from '../../../../src/api/ClienteBanco';
import { PaginaInicio } from '../../../../src/paginas/PaginaInicio';
import { PaginaRecargas } from '../../../../src/paginas/PaginaRecargas';
import { PaginaTransferir } from '../../../../src/paginas/PaginaTransferir';
import { entorno } from '../config/entorno';
import type { Mundo } from '../pasos/catalogo';

/**
 * SOPORTE (inyección de dependencias de la S5): cada prueba recibe las pantallas del curso, el cliente de la API y
 * el narrador ya armados. Cada prueba inicia su propia sesión: lo recargado en un caso no cuenta en otro.
 */
interface Fixtures { narrador: Narrador; mundo: Mundo }

export const test = base.extend<Fixtures>({
  page: async ({ page }, usar) => {
    await page.goto('/'); // la pantalla de ingreso: el narrador necesita una página donde poner el título del caso
    await usar(page);
  },
  narrador: async ({ page }, usar) => usar(new Narrador(page, entorno.pausaResultado)),
  mundo: async ({ page, request, narrador }, usar) => usar({
    page,
    cliente: new ClienteBanco(request),
    inicio: new PaginaInicio(page),
    recargas: new PaginaRecargas(page),
    transferir: new PaginaTransferir(page),
    narrador,
  }),
});
export { expect };
