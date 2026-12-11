import type { Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

/** La tabla de rendimientos: cada dato por su rótulo (si cambia el orden de las filas, la prueba no se rompe). */
export class PaginaRendimientos extends PaginaBase {
  dato(rotulo: 'Importe inicial' | 'Tasa' | 'Meses transcurridos' | 'Rendimiento acumulado' | 'Saldo del fondo'): Locator {
    return this.page.getByRole('table', { name: 'Rendimientos del fondo' }).getByRole('row', { name: rotulo }).getByRole('cell').last();
  }
}
