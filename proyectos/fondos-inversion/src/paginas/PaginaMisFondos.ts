import type { Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

export class PaginaMisFondos extends PaginaBase {
  get saludo(): Locator { return this.page.getByRole('heading', { level: 1 }); }
  get resumen(): Locator { return this.page.locator('#resumen-fondos'); }
  fondo(tipo: string): Locator { return this.page.locator('article.fondo').filter({ hasText: `Fondo ${tipo}` }).first(); }
  async intentarAbrirFondo(): Promise<void> { await this.page.getByRole('button', { name: 'Abrir fondo' }).click(); }
  async verRendimientos(tipo: string): Promise<void> { await this.fondo(tipo).getByRole('button', { name: 'Ver rendimientos' }).click(); }
  async simularRetiro(tipo: string): Promise<void> { await this.fondo(tipo).getByRole('button', { name: 'Simular retiro' }).click(); }
  async volver(): Promise<void> { await this.page.getByRole('button', { name: 'Volver' }).filter({ visible: true }).click(); }
}
