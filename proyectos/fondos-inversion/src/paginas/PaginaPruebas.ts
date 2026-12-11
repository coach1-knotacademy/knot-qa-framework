import { PaginaBase } from './PaginaBase';

/** El panel «Pruebas» del ambiente: el reloj. Así «después de 5 meses» se prueba sin esperar 5 meses. */
export class PaginaPruebas extends PaginaBase {
  async avanzarMeses(meses: number): Promise<void> {
    for (let i = 0; i < meses; i++) await this.page.getByRole('button', { name: 'Avanzar 1 mes' }).click();
  }
}
