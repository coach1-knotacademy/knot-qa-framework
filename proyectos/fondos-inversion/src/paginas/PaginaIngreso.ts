import { PaginaBase } from './PaginaBase';

export class PaginaIngreso extends PaginaBase {
  async ingresar(usuario: string, clave: string): Promise<void> {
    await this.page.getByLabel('Usuario').fill(usuario);
    await this.page.getByLabel('Clave').fill(clave);
    await this.page.getByRole('button', { name: 'Ingresar' }).click();
  }
}
