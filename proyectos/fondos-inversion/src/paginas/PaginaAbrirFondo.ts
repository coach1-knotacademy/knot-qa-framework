import { PaginaBase } from './PaginaBase';

export class PaginaAbrirFondo extends PaginaBase {
  async abrir(tipo: string, importe: number): Promise<void> {
    await this.page.getByRole('combobox', { name: 'Fondo' }).selectOption(tipo);
    await this.page.getByLabel('Importe').fill(String(importe));
    await this.page.locator('#form-abrir').getByRole('button', { name: 'Abrir fondo' }).click();
  }
}
