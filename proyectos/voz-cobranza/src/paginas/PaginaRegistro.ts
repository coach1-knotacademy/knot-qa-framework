import { expect, type Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

/** Sección «3 · Lo que registra el agente»: la ficha de la llamada, la evaluación del oráculo y el resumen del cierre. */
export class PaginaRegistro extends PaginaBase {
  /** Un dato de la ficha: «Estado» → «finalizada · acuerdo_confirmado», «Alertas» → «cliente_molesto». */
  campo(nombre: string): Locator {
    return this.page.locator(`xpath=//dl[@id="ficha"]/dt[normalize-space()="${nombre}"]/following-sibling::dd[1]`);
  }
  /** Un dato del resumen del cierre: «Fecha», «Monto», «Motivo de cierre». */
  resumen(nombre: string): Locator {
    return this.page.locator(`xpath=//div[@id="resumen"]//dt[normalize-space()="${nombre}"]/following-sibling::dd[1]`);
  }
  get veredicto(): Locator { return this.page.locator('#veredicto'); }
  /** Un control de la evaluación, por el nombre con que lo muestra la pantalla. */
  control(nombre: string): Locator { return this.page.locator('#evaluacion li').filter({ hasText: nombre }); }

  async estaTerminada(): Promise<boolean> { return /^finalizada/.test((await this.campo('Estado').textContent()) || ''); }

  /** La evaluación se pinta después de cada turno: se espera la de la llamada ya cerrada. */
  async evaluacionFinal(): Promise<void> {
    await expect(this.veredicto).toHaveText(/pasan/);
    await expect(this.veredicto).not.toContainText('llamada en curso');
  }

  /** «en verde», «en rojo» o «no aplica»: como lo dice el Gherkin. */
  async resultadoDe(control: Locator): Promise<string> {
    const clase = (await control.getAttribute('class')) || '';
    return clase.includes('pasa') ? 'en verde' : clase.includes('falla') ? 'en rojo' : 'no aplica';
  }
}
