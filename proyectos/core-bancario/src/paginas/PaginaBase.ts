import type { Locator, Page } from '@playwright/test';

/** PÁGINAS (Page Object de la S3 y la S5): lo común de todas las pantallas del core (encabezado, menú y mensajes). */
export class PaginaBase {
  constructor(protected readonly page: Page) {}
  /** El mensaje visible de la pantalla actual (los errores y confirmaciones del core salen aquí). */
  get mensaje(): Locator { return this.page.getByRole('alert').filter({ hasText: /\S/ }); }
  get ambiente(): Locator { return this.page.getByTitle('Ambiente'); }
  get perfilActivo(): Locator { return this.page.locator('#s-perfil'); }
  async irA(opcion: 'Consulta de cuentas' | 'Nota crédito / débito' | 'Salir'): Promise<void> {
    await this.page.getByRole('navigation', { name: 'Menú del core' }).getByRole('button', { name: opcion }).click();
  }
  /** El valor de una fila de una tabla de datos: «Saldo disponible» → «8.000,00». */
  protected dato(tabla: string, nombre: string): Locator {
    return this.page.getByRole('table', { name: tabla }).getByRole('row')
      .filter({ has: this.page.getByRole('cell', { name: nombre, exact: true }) }).getByRole('cell').nth(1);
  }
}
