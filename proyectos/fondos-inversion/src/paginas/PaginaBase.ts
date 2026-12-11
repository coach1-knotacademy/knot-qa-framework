import type { Locator, Page } from '@playwright/test';

/** PÁGINAS (Page Object de la S3 y la S5): lo común de todas las pantallas de la app. */
export class PaginaBase {
  constructor(protected readonly page: Page) {}
  /** El mensaje visible de la pantalla actual (las alertas de negocio salen aquí). */
  get mensaje(): Locator { return this.page.getByRole('alert').filter({ hasText: /\S/ }); }
}
