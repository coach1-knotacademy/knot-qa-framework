/**
 * LA ESCALERA DE LOCALIZADORES · versión APP HÍBRIDA (un WebView, como muchas apps de banca).
 *
 * El Banco Demo es HTML dentro de un WebView de Android. En el contexto NATIVE_APP (el de siempre de
 * Appium, sin chromedriver) Android traduce la página a su árbol de accesibilidad, así:
 *
 *   HTML                         →  lo que ve Appium (Inspector o driver.getPageSource())
 *   <input id="usuario">         →  android.widget.EditText   resource-id="usuario"   (¡el id del HTML, sin paquete!)
 *   <a href="…">Llaves</a>       →  android.view.View         content-desc="Llaves"   (accessibility id)
 *   <button>Ingresar</button>    →  android.widget.Button     text="Ingresar"
 *   <select id="tipo">           →  un campo; al tocarlo abre una lista NATIVA con las opciones como texto
 *   <h1>Mis llaves</h1>          →  android.widget.TextView   text="Mis llaves"
 *
 * La escalera (se sube un peldaño solo si el de abajo no existe en ese elemento; nunca XPath):
 *   1. Accessibility id   ~Llaves                     → los ENLACES del menú.
 *   2. resource-id        porId('usuario')            → todo lo que tiene id en el HTML (campos, mensajes, resultados).
 *                         OJO: aquí NO sirve «id=usuario» (UiAutomator2 le antepone el paquete de la app). Va por UiSelector.
 *   3. Botón por texto    porBoton('Ingresar')        → los BOTONES. Solo la clase Button: así no choca con un título
 *                         que diga lo mismo («Crear llave» es a la vez el título h2 y el botón).
 *   4. Texto              porTexto / porTextoQueContiene → para leer mensajes sin id (el SMS del buzón).
 */

/** Peldaño 1: accessibility id (content-desc). En esta app: los enlaces. */
export const porAccesibilidad = (nombre: string): string => `~${nombre}`;

/** Peldaño 2: el id del HTML, que Android expone como resource-id. */
export const porId = (id: string): string => `android=new UiSelector().resourceId("${id}")`;

/** Peldaño 3: un botón por su texto exacto. */
export const porBoton = (texto: string): string => `android=new UiSelector().className("android.widget.Button").text("${texto}")`;

/** Peldaño 4: texto exacto. */
export const porTexto = (texto: string): string => `android=new UiSelector().text("${texto}")`;

/** Peldaño 4: texto que CONTIENE (mensajes largos o que cambian al final, como el código del SMS). */
export const porTextoQueContiene = (texto: string): string => `android=new UiSelector().textContains("${texto}")`;
