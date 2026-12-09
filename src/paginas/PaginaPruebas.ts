import { Locator, Page } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

/**
 * «Herramientas de pruebas»: lo que el ambiente de pruebas le da al tester y el cliente real no tiene,
 * como el buzón de SMS. Aquí: activar la firma con tarjeta de coordenadas y ver la tarjeta de práctica.
 */
export class PaginaPruebas extends PaginaBase {
  readonly ruta = '/pruebas';
  private readonly botonActivarFirma: Locator;
  private readonly estadoDeLaFirma: Locator;
  private readonly botonVerTarjeta: Locator;

  constructor(page: Page) {
    super(page);
    this.botonActivarFirma = page.getByRole('button', { name: 'Activar la firma con tarjeta' });
    this.estadoDeLaFirma = page.getByText('Firma con tarjeta activa');
    this.botonVerTarjeta = page.getByRole('button', { name: 'Ver mi tarjeta de coordenadas' });
  }

  /** Desde aquí, en ESTA sesión, toda transferencia de más de $200.000 pide una coordenada. */
  async activarFirma(): Promise<void> {
    await this.botonActivarFirma.click();
    await this.estadoDeLaFirma.waitFor();
  }

  /** El valor que tiene la tarjeta de práctica en esa coordenada (por ejemplo «C5» → «372»). */
  async valorDe(coordenada: string): Promise<string> {
    const celda = this.page.locator(`#coord-${coordenada}`);
    if (!(await celda.isVisible())) await this.botonVerTarjeta.click();
    return (await celda.innerText()).trim();
  }
}
