import { test as base, expect } from '@playwright/test';
import { Narrador } from '../../../_comun/narrador';
import { entorno } from '../config/entorno';
import { PaginaConversacion } from '../paginas/PaginaConversacion';
import { PaginaNuevaLlamada } from '../paginas/PaginaNuevaLlamada';
import { PaginaRegistro } from '../paginas/PaginaRegistro';
import type { Mundo } from '../pasos/catalogo';

/**
 * SOPORTE (inyección de dependencias de la S5): cada prueba recibe sus pantallas y el narrador ya armados.
 * Cada prueba abre su propio navegador: las llamadas de un caso no se ven en otro.
 */
interface Fixtures { narrador: Narrador; mundo: Mundo }

export const test = base.extend<Fixtures>({
  page: async ({ page }, usar) => {
    await page.goto(entorno.urlBase);
    await usar(page);
  },
  narrador: async ({ page }, usar) => usar(new Narrador(page, entorno.pausaResultado)),
  mundo: async ({ page, narrador }, usar) => usar({
    nueva: new PaginaNuevaLlamada(page),
    conversacion: new PaginaConversacion(page),
    registro: new PaginaRegistro(page),
    narrador,
  }),
});
export { expect };
