import type { Ingreso } from '../datos/core';
import { PaginaBase } from './PaginaBase';

/** La pantalla de ingreso: usuario, clave, filial, oficina y rol. */
export class PaginaIngreso extends PaginaBase {
  get titulo() { return this.page.getByRole('heading', { name: 'Ingreso al core' }); }
  async ingresar(datos: Ingreso, clave: string): Promise<void> {
    await this.page.getByLabel('Usuario').fill(datos.usuario);
    await this.page.getByLabel('Clave').fill(clave);
    await this.page.getByLabel('Filial').selectOption({ label: datos.filial });
    await this.page.getByLabel('Oficina').selectOption({ label: datos.oficina });
    await this.page.getByLabel('Rol').selectOption({ label: datos.rol });
    await this.page.getByRole('button', { name: 'Ingresar' }).click();
  }
}
