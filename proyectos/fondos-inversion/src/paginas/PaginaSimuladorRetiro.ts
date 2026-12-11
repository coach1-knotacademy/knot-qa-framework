import type { Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

export class PaginaSimuladorRetiro extends PaginaBase {
  async simular(): Promise<void> { await this.page.getByRole('button', { name: 'Simular retiro' }).filter({ visible: true }).click(); }
  private fila(nombre: RegExp): Locator {
    return this.page.getByRole('table', { name: 'Resultado de la simulación' }).getByRole('row', { name: nombre }).getByRole('cell').last();
  }
  get retencion(): Locator { return this.fila(/^Retención/); }
  get penalizacion(): Locator { return this.fila(/^Penalización/); }
  get disponible(): Locator { return this.fila(/^Disponible para retirar/); }
}
