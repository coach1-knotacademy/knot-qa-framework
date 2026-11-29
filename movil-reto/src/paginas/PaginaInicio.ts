import { PaginaBase } from './PaginaBase';
import { porAccesibilidad, porTexto } from './localizadores';

/**
 * PAGE OBJECT de la pantalla de inicio (Home). ESTÁ COMPLETO: es tu MODELO.
 * Míralo antes de escribir PaginaLogin: así se ve un Page Object terminado en este reto.
 *
 *  - Los selectores son privados y están arriba, con su peldaño escrito al lado.
 *  - Los métodos públicos hablan en el idioma del negocio (qué se ve, qué hace la persona),
 *    no en el de Appium. La prueba nunca ve un selector.
 *  - Todo pasa por los métodos de PaginaBase (esperarVisible, leerTexto...).
 */
export class PaginaInicio extends PaginaBase {
  // Peldaño 1: la pantalla entera tiene accessibility id. Es lo que SOLO tiene esta pantalla.
  private readonly pantalla = porAccesibilidad('Home-screen');
  // Peldaño 3: el título grande no tiene content-desc ni resource-id; lo único que lo distingue es su texto.
  private readonly titulo = porTexto('WEBDRIVER');

  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(this.pantalla);
  }

  /** El título grande de la pantalla de inicio. */
  async leerTitulo(): Promise<string> {
    return this.leerTexto(this.titulo);
  }

  /** ¿Se ve la pestaña indicada en la barra de abajo? */
  async tieneLaPestana(nombre: 'Login' | 'Forms'): Promise<boolean> {
    return this.estaVisible(porAccesibilidad(nombre));
  }
}
