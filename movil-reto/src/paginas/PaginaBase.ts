import { $, $$, driver } from '@wdio/globals';
import { porAccesibilidad } from './localizadores';

/** Las pestañas de la barra de abajo. Es su accessibility id (content-desc), peldaño 1. */
export type Pestana = 'Home' | 'Webview' | 'Login' | 'Forms' | 'Swipe' | 'Drag';

/**
 * CLASE PADRE (abstracta): lo que todas las pantallas de la app tienen en común.
 * Es la misma PaginaBase de movil/ y del framework de Playwright: cambia el "page" por el celular.
 *
 * ESTE ARCHIVO YA ESTÁ COMPLETO. Tus Page Objects la HEREDAN (extends PaginaBase) y usan estos
 * métodos en vez de llamar a $() y a driver a mano. Así, si mañana cambia cómo se espera o cómo
 * se escribe, se cambia aquí una vez y no en cada pantalla.
 *
 * Todos los métodos reciben un SELECTOR (un texto armado con localizadores.ts: porAccesibilidad,
 * porId, porTexto...) y buscan el elemento en el momento de usarlo. En móvil la pantalla cambia
 * todo el tiempo: un elemento guardado de antes queda "viejo" (stale).
 */
export abstract class PaginaBase {
  /** Cuánto se espera, como máximo, a que algo aparezca (el waitforTimeout de wdio.conf.ts). */
  protected readonly espera = 15_000;

  /**
   * Cada pantalla dice cómo saber que ya cargó (la hija está OBLIGADA a escribirlo: polimorfismo).
   * Regla: esperar algo que SOLO tenga esa pantalla, por peldaño 1 si existe.
   */
  abstract esperarQueCargue(): Promise<void>;

  // ── Esperas ──────────────────────────────────────────────────────────────────────────────

  /** Espera a que el elemento se VEA (no solo que exista). Falla con un mensaje claro si no aparece. */
  protected async esperarVisible(selector: string, ms = this.espera): Promise<void> {
    await $(selector).waitForDisplayed({
      timeout: ms,
      timeoutMsg: `No apareció en ${ms / 1000} s: ${selector}`,
    });
  }

  /** Espera a que el elemento DESAPAREZCA (una alerta que se cierra, un mensaje que se va). */
  protected async esperarQueDesaparezca(selector: string, ms = this.espera): Promise<void> {
    await $(selector).waitForDisplayed({
      timeout: ms,
      reverse: true,
      timeoutMsg: `Seguía en pantalla después de ${ms / 1000} s: ${selector}`,
    });
  }

  /** ¿Se ve ahora mismo? No espera ni falla: devuelve true o false (para preguntas, no para sincronizar). */
  protected async estaVisible(selector: string): Promise<boolean> {
    try {
      return await $(selector).isDisplayed();
    } catch {
      return false;
    }
  }

  // ── Acciones ─────────────────────────────────────────────────────────────────────────────

  /** Toca un elemento cuando ya se ve. */
  protected async tocar(selector: string): Promise<void> {
    await this.esperarVisible(selector);
    await $(selector).click();
  }

  /**
   * Escribe en un campo: lo espera, borra lo que tenía, escribe y CIERRA EL TECLADO.
   * Lo del teclado importa: en pantallas pequeñas tapa el botón de abajo y el siguiente tocar()
   * le da a una tecla en vez de al botón. Con texto vacío solo deja el campo limpio.
   */
  protected async escribir(selector: string, texto: string): Promise<void> {
    await this.esperarVisible(selector);
    const campo = await $(selector);
    await campo.clearValue();
    if (texto) await campo.setValue(texto);
    await this.ocultarTeclado();
  }

  /** Lee el texto que se ve en el elemento (cuando ya se ve). */
  protected async leerTexto(selector: string): Promise<string> {
    await this.esperarVisible(selector);
    return $(selector).getText();
  }

  /**
   * Lee el texto de TODOS los elementos que coinciden con el selector (por ejemplo, todos los
   * mensajes de validación que se ven). Espera hasta `ms` a que aparezca el primero; si no aparece
   * ninguno, devuelve una lista vacía (no falla: «no hay mensajes» también es una respuesta).
   */
  protected async leerTextosDeTodos(selector: string, ms = 3_000): Promise<string[]> {
    try {
      await $(selector).waitForDisplayed({ timeout: ms });
    } catch {
      return [];
    }
    const textos: string[] = [];
    for (const elemento of await $$(selector)) textos.push(await elemento.getText());
    return textos;
  }

  /** Lee un atributo de Android: "checked" (un switch), "enabled", "content-desc"... */
  protected async leerAtributo(selector: string, atributo: string): Promise<string> {
    await this.esperarVisible(selector);
    return (await $(selector).getAttribute(atributo)) ?? '';
  }

  /** Cierra el teclado si está abierto (si no lo está, no hace nada). */
  async ocultarTeclado(): Promise<void> {
    if (await driver.isKeyboardShown()) await driver.hideKeyboard();
  }

  // ── Lo que comparten todas las pantallas: la barra de pestañas de abajo ──────────────────

  /** Va a otra pantalla con la barra de abajo (peldaño 1: cada pestaña tiene su accessibility id). */
  async irALaPestana(pestana: Pestana): Promise<void> {
    await this.tocar(porAccesibilidad(pestana));
  }
}
