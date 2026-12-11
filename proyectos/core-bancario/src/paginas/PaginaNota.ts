import { expect, type Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

export interface Nota { tipo: string; causa: string; monto: string; concepto: string }

/** Nota crédito / débito sobre la cuenta en foco (la última consultada). */
export class PaginaNota extends PaginaBase {
  async aplicar(nota: Nota): Promise<void> {
    await this.irA('Nota crédito / débito');
    await this.page.getByLabel('Tipo de transacción').selectOption({ label: nota.tipo });
    await this.elegirCausa(nota.causa);
    await this.page.getByLabel('Monto').fill(nota.monto);
    await this.page.getByLabel('Concepto').fill(nota.concepto);
    await this.page.getByRole('button', { name: 'Aceptar' }).click();
  }
  /**
   * La causa se elige de la lista del core. Si el nombre del Gherkin no es el del core, se dice cuál es el del core
   * (mismo código, otro nombre) en vez de esperar a que aparezca una opción que no existe.
   */
  private async elegirCausa(causa: string): Promise<void> {
    const lista = this.page.getByLabel('Causa');
    const opciones = await lista.locator('option').allTextContents();
    const codigo = causa.split('-')[0].trim();
    const delCore = opciones.find((o) => o.split('-')[0].trim() === codigo) ?? '(el código no está en la lista)';
    expect(delCore, `La causa ${codigo} en la lista de causas del core`).toBe(causa);
    await lista.selectOption({ label: causa });
  }
  campo(nombre: string): Locator { return this.dato('Resultado de la nota', nombre); }
}
