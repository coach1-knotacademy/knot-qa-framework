import { expect } from '@wdio/globals';
import { PaginaIngreso } from '../src/paginas/PaginaIngreso';
import { paso } from '../src/soporte/evidencias';

describe('Humo · la app del Banco Demo abre', () => {
  it('la app abre en la pantalla de ingreso', async () => {
    const ingreso = new PaginaIngreso();
    await paso('Entonces la app abre en «Ingresa a tu banca»', async () => {
      await ingreso.esperarQueCargue();
    });
    await paso('Y el ingreso todavía no muestra ningún error', async () => {
      await expect(await ingreso.leerError()).toBe('');
    });
  });
});
