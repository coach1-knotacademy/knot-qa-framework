import { expect, Locator, Page } from '@playwright/test';
import { PaginaCatalogo } from './paginas/PaginaCatalogo';
import { PaginaProducto } from './paginas/PaginaProducto';

/**
 * TALLER (dic.) · EL ADAPTADOR DE LA TOOLSHOP para el pipeline real.
 *
 * Los pasos de laboratorio/catalogo-toolshop.js no saben de Playwright: le piden cosas a «la tienda» (m.tienda)
 * con palabras de negocio: abrir, elegir una categoría, buscar, leer el título. Esta clase es esa tienda,
 * hecha con Playwright sobre los Page Objects de src/sitios/toolshop/paginas/. Es el patrón Adapter:
 * el catálogo habla un idioma, Playwright otro, y aquí se traducen.
 *
 * Reglas de esta clase (las mismas del kit «web real»):
 *  - Nada de esperas fijas (waitForTimeout): se espera algo que se VE, con expect o con un localizador.
 *  - La lista de productos se actualiza DESPUÉS de navegar (primero se vacía y luego se llena):
 *    se lee con expect.poll hasta que dos lecturas seguidas dan lo mismo.
 *  - Lo que la tienda muestra se devuelve TAL CUAL. Si el título en español dice «Categoría: Hand Tools»
 *    (sin traducir), eso es un hallazgo del sitio: el adaptador no lo «arregla».
 */

/** La interfaz que usan los pasos de la ToolShop (m.tienda). */
export interface TiendaDelTaller {
  abrir(idioma: 'es' | 'en'): Promise<void>;
  elegirCategoria(nombre: string): Promise<void>;
  buscar(texto: string): Promise<void>;
  abrirProducto(nombre: string): Promise<void>;
  titulo(): Promise<string>;
  productos(): Promise<string[]>;
  mensaje(): Promise<string>;
}

/** Una falla con esperado y obtenido: el reporte del taller la muestra igual que las fallas de los pasos. */
export class FallaDeLaTienda extends Error {
  constructor(mensaje: string, readonly esperado: string, readonly obtenido: string) {
    super(mensaje);
  }
}

/** Lo que dice el botón de idioma de la tienda («EN» o «ES»). */
const BOTON_IDIOMA = { es: 'ES', en: 'EN' } as const;

export class TiendaParaElTaller implements TiendaDelTaller {
  private readonly catalogo: PaginaCatalogo;
  private readonly producto: PaginaProducto;
  /** El menú de arriba («Main menu»): Inicio, Categorías, Contacto… */
  private readonly menu: Locator;
  /** Las opciones del desplegable «Categories» (en español, «Categorías»). */
  private readonly opcionesDeCategoria: Locator;
  /** Los avisos de «sin productos»: el de una categoría vacía y el de una búsqueda sin resultados. */
  private readonly avisoSinProductos: Locator;

  constructor(private readonly page: Page) {
    this.catalogo = new PaginaCatalogo(page);
    this.producto = new PaginaProducto(page);
    this.menu = page.getByRole('menubar');
    this.opcionesDeCategoria = this.menu.getByRole('listitem').getByRole('link');
    // Peldaño 4 (test-id pactado): el texto del aviso cambia con el idioma; el atributo no.
    this.avisoSinProductos = page.getByTestId('category-empty').or(page.getByTestId('no-results'));
  }

  /**
   * Abre la página de inicio en el idioma pedido.
   * La tienda guarda el idioma en localStorage («language»): se deja puesto ANTES de que cargue la página.
   */
  async abrir(idioma: 'es' | 'en'): Promise<void> {
    await this.page.addInitScript((l) => {
      try { window.localStorage.setItem('language', l); } catch { /* un marco de otro sitio no deja: no importa */ }
    }, idioma);
    await this.catalogo.abrir();
    // Se comprueba que el idioma de verdad quedó puesto: el botón de idioma dice «ES» o «EN».
    await expect(this.page.getByTestId('language-select'), `La tienda no quedó en ${idioma === 'es' ? 'español' : 'inglés'}`).toHaveText(BOTON_IDIOMA[idioma], { timeout: 15_000 });
    await expect(this.catalogo.nombresDeProductos.first()).toBeVisible({ timeout: 20_000 });
  }

  /**
   * Elige una categoría del menú de arriba por el texto que se ve (en el idioma que tenga la tienda).
   * Si no existe, falla de una vez diciendo cuáles hay (en vez de esperar 15 segundos un enlace que no va a aparecer).
   */
  async elegirCategoria(nombre: string): Promise<void> {
    // El botón «Categories» cambia de texto con el idioma: se usa su test-id pactado.
    await this.page.getByTestId('nav-categories').click();
    await expect(this.opcionesDeCategoria.first()).toBeVisible();
    const enlace = this.menu.getByRole('listitem').getByRole('link', { name: nombre, exact: true });
    if ((await enlace.count()) === 0) {
      const hay = (await this.opcionesDeCategoria.allInnerTexts()).map((t) => t.trim()).filter(Boolean);
      throw new FallaDeLaTienda(`El menú de categorías no tiene «${nombre}»`, nombre, `las del menú: ${hay.join(', ')}`);
    }
    const destino = (await enlace.getAttribute('href')) ?? '';
    await enlace.click();
    // Se espera a llegar a la dirección de ESA categoría (Alquileres va a /rentals, las demás a /category/…).
    await expect(this.page).toHaveURL((url) => url.pathname === destino);
  }

  async buscar(texto: string): Promise<void> {
    // No se usa catalogo.buscar(): ese Page Object busca el botón por su nombre en inglés («Search») y aquí
    // la tienda puede estar en español. Los test-ids pactados del buscador no cambian con el idioma.
    await this.page.getByTestId('search-query').fill(texto);
    await this.page.getByTestId('search-submit').click();
    // La búsqueda terminó cuando la tienda dice cuántos encontró para ESE texto (así no se lee la lista vieja).
    await expect(this.page.getByTestId('search-term')).toHaveText(texto);
    await expect(this.page.getByTestId('search-result-count')).toBeVisible();
  }

  async abrirProducto(nombre: string): Promise<void> {
    await this.catalogo.abrirProducto(nombre);
    await expect(this.page).toHaveURL(/\/product\//);
    await expect(this.producto.nombre).toBeVisible();
  }

  /**
   * El título de la página: el de la categoría («Category: Hand Tools»), el de la búsqueda («Searched for: …»)
   * o, en el detalle, el nombre del producto. Se elige según la página en la que está.
   */
  async titulo(): Promise<string> {
    const ruta = new URL(this.page.url()).pathname;
    const titulo = ruta.startsWith('/product/')
      ? this.producto.nombre
      : ruta.startsWith('/search') || (await this.page.getByTestId('search-caption').isVisible())
        ? this.page.getByTestId('search-caption')
        : this.page.getByTestId('page-title');
    await expect(titulo, 'La página no muestra un título').toBeVisible();
    return this.estable(async () => (await titulo.innerText()).trim(), 'El título no se terminó de cargar');
  }

  /**
   * Los nombres de los productos que se ven. Nunca devuelve una lista vacía «por casualidad»:
   * vacía solo si la tienda MUESTRA el aviso de «sin productos». Luego espera a que la lista deje de cambiar.
   */
  async productos(): Promise<string[]> {
    await expect(this.catalogo.nombresDeProductos.first().or(this.avisoSinProductos.first()), 'No aparecen productos ni el aviso de «sin productos»').toBeVisible({ timeout: 20_000 });
    return this.estable(async () => {
      if (await this.avisoSinProductos.first().isVisible()) return [];
      return (await this.catalogo.nombresDeProductos.allInnerTexts()).map((n) => n.trim()).filter(Boolean);
    }, 'La lista de productos no se quedó quieta');
  }

  /** El aviso que se ve (por ejemplo «There are no products found.»). Si no hay ninguno, devuelve ''. */
  async mensaje(): Promise<string> {
    const aviso = this.avisoSinProductos.first();
    // Se le da tiempo a que aparezca (la lista se vacía primero y el aviso sale después). No es una espera fija:
    // termina apenas el aviso se ve.
    const aparecio = await aviso.waitFor({ state: 'visible', timeout: 10_000 }).then(() => true, () => false);
    if (!aparecio) return '';
    return this.estable(async () => (await aviso.innerText()).trim(), 'El aviso no se terminó de cargar');
  }

  /**
   * Lee algo hasta que dos lecturas seguidas dan lo mismo (la técnica de expect.poll de tests/toolshop/).
   * Así no se toma una foto de la pantalla a medio actualizar.
   */
  private async estable<T>(leer: () => Promise<T>, mensaje: string): Promise<T> {
    let anterior: string | undefined;
    let valor!: T;
    await expect.poll(async () => {
      valor = await leer();
      const ahora = JSON.stringify(valor);
      const igual = ahora === anterior;
      anterior = ahora;
      return igual;
    }, { message: mensaje, intervals: [400], timeout: 15_000 }).toBe(true);
    return valor;
  }
}
