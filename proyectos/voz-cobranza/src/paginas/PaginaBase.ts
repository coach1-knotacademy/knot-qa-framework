import { expect, type Locator, type Page } from '@playwright/test';

/** PÁGINAS (Page Object de la S3 y la S5): lo común de la pantalla del agente (el aviso del ambiente y los mensajes). */
export class PaginaBase {
  constructor(protected readonly page: Page) {}
  /** Dónde corre el agente: «sin servidor» (en el navegador, modo guion) o el servidor del demo. */
  get ambiente(): Locator { return this.page.locator('#estado-servidor'); }
  /** El aviso de «solo datos ficticios» que trae la pantalla. */
  get avisoFicticio(): Locator { return this.page.locator('#aviso-ficticio'); }
  /** El mensaje de estado de la llamada («La llamada terminó…», errores de la API). */
  get mensaje(): Locator { return this.page.locator('#mensaje'); }
  /** El botón de iniciar se apaga mientras la API responde: cuando vuelve, la pantalla ya pintó la respuesta. */
  protected get iniciar(): Locator { return this.page.getByRole('button', { name: 'Iniciar llamada' }); }
  async esperarRespuesta(): Promise<void> { await expect(this.iniciar).toBeEnabled(); }
}
