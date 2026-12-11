import type { Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

/** Consulta de cuentas: buscar por número y leer el detalle. */
export class PaginaConsultaCuenta extends PaginaBase {
  async consultar(numero: string): Promise<void> {
    await this.irA('Consulta de cuentas');
    await this.page.getByLabel('Número de cuenta').fill(numero);
    await this.page.getByRole('button', { name: 'Buscar' }).click();
  }
  /** «Tipo de cuenta», «Moneda», «Estado», «Saldo disponible»… */
  campo(nombre: string): Locator { return this.dato('Detalle de la cuenta', nombre); }
}
