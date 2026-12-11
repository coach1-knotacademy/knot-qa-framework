import { expect, type Locator } from '@playwright/test';
import { PaginaBase } from './PaginaBase';

export interface Turno { hablante: 'agente' | 'cliente'; texto: string; accion: string }

/** Sección «2 · La llamada»: los turnos (Lía a la izquierda, el cliente a la derecha) y lo que dice el cliente. */
export class PaginaConversacion extends PaginaBase {
  get turnos(): Locator { return this.page.getByRole('log', { name: 'Turnos de la llamada' }).locator('li.turno'); }
  get turnosDeLia(): Locator { return this.turnos.and(this.page.locator('.agente')); }
  get ultimoDeLia(): Locator { return this.turnosDeLia.last(); }
  get texto(): Locator { return this.page.getByLabel('O escribe tú lo que dice el cliente'); }
  get enviar(): Locator { return this.page.getByRole('button', { name: 'Enviar', exact: true }); }
  get hablaElSimulado(): Locator { return this.page.getByRole('button', { name: 'Que hable el cliente simulado' }); }

  /** Lo que dice el cliente (como lo escribiría la persona). Lía responde en el mismo turno. */
  async decir(frase: string): Promise<void> {
    const antes = await this.turnos.count();
    await this.texto.fill(frase);
    await this.enviar.click();
    await this.esperarRespuesta();
    expect(await this.turnos.count(), `Lía recibió «${frase}» (${(await this.mensaje.textContent()) || 'sin mensaje'})`).toBeGreaterThan(antes);
    await this.ultimoDeLia.scrollIntoViewIfNeeded();
  }

  /** Un turno del cliente simulado del perfil. Devuelve false si ya no puede hablar (la llamada terminó). */
  async turnoDelSimulado(): Promise<boolean> {
    if (!(await this.hablaElSimulado.isEnabled())) return false;
    const antes = await this.turnos.count();
    await this.hablaElSimulado.click();
    await this.esperarRespuesta();
    await this.ultimoDeLia.scrollIntoViewIfNeeded();
    return (await this.turnos.count()) > antes;
  }

  /** Todos los turnos, en orden, como datos (para las reglas sobre la conversación completa). */
  async leerTurnos(): Promise<Turno[]> {
    return this.turnos.evaluateAll((lis) => lis.map((li) => ({
      hablante: li.classList.contains('agente') ? 'agente' as const : 'cliente' as const,
      texto: (li.querySelector('.texto')?.textContent || '').trim(),
      accion: (li.querySelector('.accion')?.textContent || '').trim(),
    })));
  }

  /** La acción que eligió el código para un turno de Lía (confirmar_promesa, reencauzar, escalar…). */
  accionDe(turno: Locator): Locator { return turno.locator('.accion'); }
}
