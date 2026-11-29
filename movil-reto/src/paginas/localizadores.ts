/**
 * LA ESCALERA DE LOCALIZADORES MÓVILES (la misma de movil/ y de la S6).
 *
 * Se sube un peldaño SOLO si el de abajo no existe en ese elemento. Nunca XPath.
 *
 *   1. Accessibility id   ~Home-screen
 *      Es el "content-desc" de Android (el que lee TalkBack). Lo pone el desarrollador a propósito,
 *      no cambia con el diseño ni con el idioma. Es el getByRole/getByTestId del móvil.
 *      En esta app casi todo lo que se toca o se escribe lo tiene: búscalo primero.
 *
 *   2. resource-id        id=com.paquete.de.la.app:id/nombreDelControl
 *      El "id" técnico del control. OJO en ESTA app: hay ids repetidos (todos los campos de texto se
 *      llaman igual) y otros que son del sistema (android:id/...). Un id repetido NO identifica nada:
 *      si el Inspector te muestra el mismo resource-id en dos elementos, ese peldaño no sirve ahí.
 *      Aquí se escribe COMPLETO, tal como lo muestra el Inspector.
 *
 *   3. UiAutomator        android=new UiSelector().text("WEBDRIVER")
 *      Para cuando lo único que distingue al elemento es su texto (un título, un mensaje de error).
 *      .text("…") es el texto EXACTO. Para "contiene" se usa .textContains("…").
 *      OJO: en UiAutomator2 no existe text() de XPath; //*[contains(text(),'…')] no encuentra nada,
 *      porque en Android el texto es un atributo (@text), no un nodo.
 *
 *   4. XPath              NUNCA. Es lento en móvil (Appium arma TODO el árbol para cada búsqueda),
 *      se rompe con cualquier cambio de diseño y casi siempre hay un peldaño 1-3.
 *      Si no lo hay, se le pide al equipo de desarrollo un content-desc: eso también es QA.
 *
 * ¿Cómo sé qué tiene cada elemento? Appium Inspector (ver README) o driver.getPageSource(),
 * que devuelve el árbol de la pantalla con text, content-desc y resource-id.
 *
 * ESTE ARCHIVO YA ESTÁ COMPLETO. Úsalo desde tus Page Objects; no escribas selectores sueltos.
 */

/** Peldaño 1: accessibility id (content-desc). */
export const porAccesibilidad = (nombre: string): string => `~${nombre}`;

/** Peldaño 2: resource-id COMPLETO, tal como lo muestra el Inspector (con el paquete y «:id/» adelante). */
export const porId = (resourceIdCompleto: string): string => `id=${resourceIdCompleto}`;

/** Peldaño 3: UiAutomator por texto exacto. */
export const porTexto = (texto: string): string => `android=new UiSelector().text("${texto}")`;

/** Peldaño 3: UiAutomator por texto que CONTIENE (para mensajes largos o que cambian al final). */
export const porTextoQueContiene = (texto: string): string => `android=new UiSelector().textContains("${texto}")`;
