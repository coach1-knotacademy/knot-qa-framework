import { test, type Locator, type Page } from '@playwright/test';

/**
 * El narrador del video (sirve para cualquier proyecto): pone en la pantalla el título del caso y la línea del Gherkin
 * que se está ejecutando, y la deja como un test.step con el mismo texto. Así el video, el reporte técnico y el
 * reporte para negocio dicen exactamente lo mismo que el .feature.
 */
export class Narrador {
  /** La línea del Gherkin en pantalla: si el paso cambia de pantalla (por ejemplo, va a «Mis cuentas» a leer el saldo), vuelve a salir. */
  private lineaActual?: string;

  constructor(private readonly page: Page, private readonly pausaResultado = 1200) {
    page.on('load', () => {
      if (this.lineaActual) this.poner({ tipo: 'paso', texto: this.lineaActual }).catch(() => undefined);
    });
  }

  private async poner(html: { tipo: 'titulo' | 'paso'; texto: string; sub?: string }): Promise<void> {
    await this.page.evaluate(({ tipo, texto, sub }) => {
      const id = '__narrador';
      let caja = document.getElementById(id);
      if (!caja) {
        caja = document.createElement('div');
        caja.id = id;
        caja.setAttribute('aria-hidden', 'true');
        document.body.appendChild(caja);
      }
      const base = 'position:fixed;z-index:2147483647;pointer-events:none;font-family:"Segoe UI",system-ui,sans-serif;';
      if (tipo === 'titulo') {
        caja.style.cssText = base + 'inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px;background:#1d2130;color:#fff;text-align:center;padding:40px;';
        caja.innerHTML = '';
        const a = document.createElement('div'); a.textContent = sub || ''; a.style.cssText = 'font:800 26px/1.4 "Segoe UI",system-ui,sans-serif;color:#8be000;letter-spacing:.06em';
        const b = document.createElement('div'); b.textContent = texto; b.style.cssText = 'font:700 40px/1.3 "Segoe UI",system-ui,sans-serif;max-width:1050px';
        caja.append(a, b);
      } else {
        caja.style.cssText = base + 'left:50%;transform:translateX(-50%);bottom:64px;max-width:1100px;width:calc(100% - 80px);background:rgba(29,33,48,.92);color:#fff;border-radius:12px;padding:12px 18px;font:600 19px/1.45 "Segoe UI",system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)';
        const m = texto.match(/^(Dado|Cuando|Entonces|Y|Pero)\s(.*)$/);
        caja.innerHTML = '';
        const k = document.createElement('b'); k.textContent = m ? m[1] + ' ' : ''; k.style.color = '#8be000';
        caja.append(k, document.createTextNode(m ? m[2] : texto));
      }
    }, html);
  }

  /** La tarjeta del caso (1,8 s en el video). */
  async titulo(id: string, titulo: string): Promise<void> {
    this.lineaActual = undefined;
    await this.poner({ tipo: 'titulo', texto: titulo, sub: id });
    await this.page.waitForTimeout(1800);
  }

  /** Señala en el video el dato que se va a comprobar (un contorno verde). Solo muestra: la comprobación la hace el expect. */
  async resaltar(objetivo: Locator): Promise<void> {
    await objetivo.first().evaluate((el) => {
      document.querySelectorAll('.__resaltado').forEach((x) => { x.classList.remove('__resaltado'); (x as HTMLElement).style.outline = ''; });
      el.scrollIntoView({ block: 'center' }); // que se vea, lejos de la barra del paso
      el.classList.add('__resaltado');
      (el as HTMLElement).style.outline = '4px solid #8be000';
      (el as HTMLElement).style.outlineOffset = '3px';
      // Si el dato queda abajo (una pantalla corta no se puede desplazar), la línea del Gherkin sube para no taparlo.
      const caja = document.getElementById('__narrador');
      if (caja && el.getBoundingClientRect().bottom > window.innerHeight - 170) { caja.style.bottom = 'auto'; caja.style.top = '84px'; }
    }, undefined, { timeout: 2_000 }).catch(() => undefined);
  }

  /** Una línea del Gherkin: se muestra, se ejecuta como test.step y, si es un Entonces o su Y, se deja ver el resultado. */
  async paso<T>(linea: string, cuerpo: () => Promise<T>): Promise<T> {
    return test.step(linea, async () => {
      this.lineaActual = linea;
      await this.poner({ tipo: 'paso', texto: linea });
      const r = await cuerpo();
      if (/^(Entonces|Y|Pero)\b/.test(linea)) await this.page.waitForTimeout(this.pausaResultado);
      return r;
    });
  }
}
