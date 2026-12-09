import { $, driver } from '@wdio/globals';
import { porAccesibilidad, porTexto } from './localizadores';

/** Los enlaces del menú de arriba (su accessibility id). */
export type Menu = 'Mis cuentas' | 'Llaves' | 'Enviar con llave' | 'Programados' | 'Pruebas';

/**
 * CLASE PADRE (abstracta): lo que comparten todas las pantallas. La misma idea de movil/ y de Playwright.
 *
 * Lo propio de una app híbrida: la página es más larga que la pantalla y lo de abajo NO existe en el árbol
 * hasta que se ve. Por eso buscar() primero espera el elemento y, si no aparece, desplaza el WebView
 * hasta encontrarlo (UiScrollable). Nunca se desplaza «toda la pantalla»: en una página corta eso termina
 * bajando el panel de notificaciones de Android.
 */
export abstract class PaginaBase {
  protected readonly espera = 15_000;

  abstract esperarQueCargue(): Promise<void>;

  /** Devuelve el elemento ya visible: lo espera y, si no está a la vista, desplaza el WebView hasta él. */
  protected async buscar(selector: string, ms = this.espera) {
    const elemento = await $(selector);
    try {
      await elemento.waitForDisplayed({ timeout: Math.min(ms, 4_000) });
      return elemento;
    } catch {
      // Lo de abajo de la página: se desplaza el WebView (y solo el WebView) hasta encontrarlo.
    }
    // ~Llaves (accessibility id) es lo mismo que new UiSelector().description("Llaves"): así también se puede desplazar.
    const uiSelector = selector.startsWith('android=') ? selector.slice('android='.length)
      : selector.startsWith('~') ? `new UiSelector().description("${selector.slice(1)}")` : '';
    if (uiSelector) {
      const desplazado = await $(`android=new UiScrollable(new UiSelector().className("android.webkit.WebView")).scrollIntoView(${uiSelector})`);
      await desplazado.waitForDisplayed({ timeout: ms, timeoutMsg: `No apareció en ${ms / 1000} s (ni desplazando): ${selector}` });
      return desplazado;
    }
    await elemento.waitForDisplayed({ timeout: ms, timeoutMsg: `No apareció en ${ms / 1000} s: ${selector}` });
    return elemento;
  }

  protected async esperarVisible(selector: string, ms = this.espera): Promise<void> {
    await this.buscar(selector, ms);
  }

  /** ¿Se ve ahora mismo? No espera ni falla. */
  protected async estaVisible(selector: string): Promise<boolean> {
    try {
      return await $(selector).isDisplayed();
    } catch {
      return false;
    }
  }

  protected async tocar(selector: string): Promise<void> {
    await (await this.buscar(selector)).click();
  }

  /** Escribe en un campo: lo toca, borra lo que tenía, escribe y CIERRA EL TECLADO (si no, tapa el botón de abajo). */
  protected async escribir(selector: string, texto: string): Promise<void> {
    const campo = await this.buscar(selector);
    await campo.click();
    await campo.clearValue();
    if (texto) await campo.setValue(texto);
    await this.ocultarTeclado();
  }

  /** Una lista <select>: se toca y Android abre su lista nativa; se toca la opción por su texto. */
  protected async elegir(selector: string, opcion: string): Promise<void> {
    await this.tocar(selector);
    await $(porTexto(opcion)).waitForDisplayed({ timeout: this.espera, timeoutMsg: `La lista no mostró la opción «${opcion}»` });
    await $(porTexto(opcion)).click();
  }

  protected async leerTexto(selector: string): Promise<string> {
    return (await this.buscar(selector)).getText();
  }

  /** Lee el texto si aparece en `ms`; si no aparece, devuelve '' (para mensajes que pueden no salir). */
  protected async leerSiAparece(selector: string, ms = 3_000): Promise<string> {
    try {
      return await (await this.buscar(selector, ms)).getText();
    } catch {
      return '';
    }
  }

  async ocultarTeclado(): Promise<void> {
    if (await driver.isKeyboardShown()) await driver.hideKeyboard();
  }

  /** El menú de arriba (enlaces: accessibility id). Está en todas las pantallas después del ingreso. */
  async irA(menu: Menu): Promise<void> {
    await this.tocar(porAccesibilidad(menu));
  }
}
