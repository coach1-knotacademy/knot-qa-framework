import { expect, type Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

export interface DatosDeLlamada { cliente: string; perfil: string; hoy: string }

/** Sección «1 · Nueva llamada»: cliente, perfil del cliente, modo y fecha de hoy. */
export class PaginaNuevaLlamada extends PaginaBase {
  get cliente(): Locator { return this.page.getByLabel('Cliente ficticio'); }
  get perfil(): Locator { return this.page.getByLabel('Perfil del cliente'); }
  get modoGuion(): Locator { return this.page.getByLabel('Guion (sin IA, siempre igual)'); }
  get hoy(): Locator { return this.page.getByLabel('Fecha de hoy de la llamada'); }
  get idDeLlamada(): Locator { return this.page.locator('#conv-id'); }

  /** La pantalla cargó el catálogo (los clientes y los perfiles) y ya se puede llamar. */
  async lista(): Promise<void> {
    await expect(this.avisoFicticio, 'Es la pantalla de práctica').toContainText('Solo datos ficticios');
    await expect(this.cliente.locator('option')).not.toHaveCount(0);
    await expect(this.perfil.locator('option')).not.toHaveCount(0);
  }

  /**
   * Inicia una llamada nueva. El perfil y la fecha se eligen SIEMPRE: la pantalla manda lo que tenga el formulario,
   * y una llamada sin fecha tomaría el día real (el resultado cambiaría según el día en que se corra).
   */
  async iniciarLlamada({ cliente, perfil, hoy }: DatosDeLlamada): Promise<void> {
    await this.lista();
    const antes = (await this.idDeLlamada.isVisible()) ? await this.idDeLlamada.textContent() : null;
    await this.cliente.selectOption(cliente);
    await this.perfil.selectOption(perfil);
    await this.modoGuion.check();
    await this.hoy.fill(hoy);
    await this.iniciar.click();
    await this.esperarRespuesta();
    await expect(this.idDeLlamada, 'La llamada nueva se creó').toBeVisible();
    if (antes) await expect(this.idDeLlamada, 'Es una llamada nueva').not.toHaveText(antes);
    await this.page.locator('#t-conv').scrollIntoViewIfNeeded();
  }
}
