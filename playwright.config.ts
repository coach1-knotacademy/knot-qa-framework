import { defineConfig, devices } from '@playwright/test';
import { entorno } from './src/config/entorno';
import { entornoParaBank } from './src/sitios/parabank/entorno';
import { entornoToolshop } from './src/sitios/toolshop/entorno';
import { entornoSistemaReal } from './src/sitios/sistema-real/entorno';

/**
 * Configuración de Playwright. Cada carpeta de tests/ es un "proyecto":
 *   npx playwright test --project=ui
 * Cada proyecto dice su carpeta (testDir): plantilla/ (S6) es un framework aparte y no entra aquí.
 * Tampoco entra movil/ (kit de Appium con WebdriverIO): tiene su propio package.json y se corre desde esa carpeta.
 */

// Lo que comparten las pruebas que abren navegador.
const conNavegador = {
  ...devices['Desktop Chrome'],
  baseURL: entorno.urlBase,
  // En equipos que no dejan descargar Chromium: PW_CHANNEL=msedge usa el Edge instalado.
  channel: process.env.PW_CHANNEL,
  screenshot: 'on' as const,
  trace: 'retain-on-failure' as const,
};

// Proyectos pedidos en la línea de comandos (--project=ui o --project ui).
const pedidos = process.argv.flatMap((a, i, todos) => (a.startsWith('--project=') ? [a.slice(10)] : a === '--project' ? [todos[i + 1]] : []));

// ParaBank (S5) es un sitio real en internet: solo corre si se pide (npm run parabank).
// La marca queda en una variable de entorno para que los procesos de Playwright la vean igual.
if (pedidos.includes('parabank')) process.env.KNOT_PARABANK = '1';
const conParaBank = process.env.KNOT_PARABANK === '1';

// Kit «web real» · La Toolshop también es un sitio en internet: solo corre si se pide (--project=toolshop).
// Así la corrida por defecto y la de CI (npm run verificar-clase) no dependen de internet.
if (pedidos.includes('toolshop')) process.env.KNOT_TOOLSHOP = '1';
const conToolshop = process.env.KNOT_TOOLSHOP === '1';

// Taller (dic.) · La ejecución REAL del .feature de un equipo contra la Toolshop (tests/toolshop-taller/).
// Solo corre si se pide (--project=toolshop-taller): la corrida por defecto y la de CI no cambian.
// TALLER_CORRIDA marca esta corrida: los procesos de Playwright la heredan y así comparten el .feature y los resultados.
if (pedidos.includes('toolshop-taller')) {
  process.env.KNOT_TOOLSHOP_TALLER = '1';
  process.env.TALLER_CORRIDA ??= `${Date.now()}`;
}
const conToolshopTaller = process.env.KNOT_TOOLSHOP_TALLER === '1';

// Kit «web real» · El sistema real (producción de un tercero) NUNCA corre por defecto ni en CI.
// Solo existe si alguien pone SISTEMA_REAL=1 a propósito y no está en un servidor de CI.
const conSistemaReal = process.env.SISTEMA_REAL === '1' && !process.env.CI;

// S9 · El triage: cuatro rojos A PROPÓSITO (sistema, script y ambiente) y un flaky. Solo corre si se pide
// (npx.cmd playwright test --project=triage): nunca en la corrida por defecto ni en la de CI (npm run verificar-clase).
if (pedidos.includes('triage')) process.env.KNOT_TRIAGE = '1';
const conTriage = process.env.KNOT_TRIAGE === '1';

// Proyecto · El ejecutor de Gherkin: corre los .feature con el catálogo de pasos (laboratorio/catalogo-pasos.js).
// Solo corre si se pide (npm.cmd run gherkin): la corrida por defecto y la de CI no cambian.
if (pedidos.includes('gherkin')) process.env.KNOT_GHERKIN = '1';
const conGherkin = process.env.KNOT_GHERKIN === '1';

// Estos proyectos no usan el Banco Demo: si solo corres esos, no se inicia.
const SIN_BANCO_DEMO = ['unidad', 'retos-s05', 'retos-s06', 'parabank', 'toolshop', 'toolshop-taller', 'sistema-real', 'voz'];
const soloUnidad = pedidos.length > 0 && pedidos.every((p) => SIN_BANCO_DEMO.includes(p));
// S6 · Fuera de "local" (AMBIENTE=qa o uat) el sistema ya existe en otro lado: no se inicia el Banco Demo.
const sinServidorLocal = soloUnidad || entorno.nombre !== 'local';

export default defineConfig({
  // Uno a la vez: varias pruebas leen el mismo buzón de SMS y así no se cruzan los códigos.
  workers: 1,
  // Una prueba en rojo es un hallazgo o un error de la prueba: no se reintenta.
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'resultados.json' }]],
  // S6 · El reporte dice contra qué ambiente se corrió. Nunca la clave: el reporte se comparte.
  metadata: { ambiente: entorno.nombre, 'dirección': entorno.urlBase },
  // Taller · Si un caso de la ejecución real no alcanzó a dejar su resultado, este cierre arma y envía el reporte igual.
  globalTeardown: conToolshopTaller ? './tests/toolshop-taller/al-terminar.ts' : undefined,

  // Banco Demo: se inicia solo y no necesita internet.
  webServer: sinServidorLocal
    ? undefined
    : {
        command: 'node banco-demo/server.js',
        url: `${entorno.urlBase}/api/salud`,
        reuseExistingServer: true,
        timeout: 60_000,
      },

  projects: [
    // S3 · Así se escribe al empezar: todo dentro de la prueba.
    { name: 'antes', testDir: 'tests/antes', use: conNavegador },
    // Pruebas que usan las capas.
    { name: 'ui', testDir: 'tests/ui', use: conNavegador },
    { name: 'api', testDir: 'tests/api', use: { baseURL: entorno.urlBase } },
    { name: 'migracion', testDir: 'tests/migracion', use: { baseURL: entorno.urlBase } },
    // S3 · Retos de clases y capas.
    { name: 'retos-s03', testDir: 'tests/retos-s03', use: conNavegador },
    // S4 · Retos de SOLID: pruebas de unidad, sin navegador y sin servidor.
    { name: 'unidad', testDir: 'tests/retos-s04' },
    // S5 · Recargas a celular: Page Object, Factory y bloqueos reales (código, límite, operador caído).
    { name: 'recargas', testDir: 'tests/recargas', use: conNavegador },
    // Proyecto final · Equipo Firma: la ruta crítica de transferencias con firma por coordenadas, por la PANTALLA.
    // El mismo .feature (especificaciones/firma-web-ruta-critica.feature) corre por API en el proyecto gherkin y en el taller.
    { name: 'firma-web', testDir: 'tests/firma-web', use: conNavegador },
    // S5 · Retos de patrones: fábrica de datos y una tarea de Screenplay. Sin navegador ni servidor.
    { name: 'retos-s05', testDir: 'tests/retos-s05' },
    // S6 · Reto 1, ambientes: pruebas de unidad de la configuración. Sin navegador ni servidor.
    { name: 'retos-s06', testDir: 'tests/retos-s06', testIgnore: /reto2-/ },
    // S6 · Reto 2, localizadores robustos: con navegador, contra Recargas de hoy y la del rediseño.
    { name: 'retos-s06-ui', testDir: 'tests/retos-s06', testMatch: /reto2-.*\.spec\.ts/, use: conNavegador },
    // Kit de voz · Agente de voz de cobranza: se revisa la transcripción (frases, intención, datos y WER). Sin navegador ni servidor.
    { name: 'voz', testDir: 'tests/voz' },
    // S5 · ParaBank, un banco de práctica real en internet. Se graba todo: video, pantallazos y trace.
    // Un solo proceso a la vez: el sitio corta a quien hace demasiadas peticiones (HTTP 429).
    ...(conParaBank
      ? [{
          name: 'parabank',
          testDir: 'tests/parabank',
          timeout: 60_000,
          use: {
            ...devices['Desktop Chrome'],
            baseURL: entornoParaBank.urlBase,
            channel: process.env.PW_CHANNEL,
            screenshot: 'on' as const,
            trace: 'on' as const,
            video: 'on' as const,
            actionTimeout: 15_000,
            // Más despacio a propósito: el video se puede seguir y no se pasa el límite de peticiones (HTTP 429).
            launchOptions: { slowMo: 250 },
          },
        }]
      : []),
    // Kit «web real» · La Toolshop (Practice Software Testing), una tienda pública hecha para practicar.
    // Con internet, de a una prueba (es un sitio compartido), con trace y pantallazos de cada prueba.
    ...(conToolshop
      ? [{
          name: 'toolshop',
          testDir: 'tests/toolshop',
          workers: 1,
          timeout: 60_000,
          use: {
            ...devices['Desktop Chrome'],
            baseURL: entornoToolshop.urlBase,
            channel: process.env.PW_CHANNEL,
            // El sitio trae atributos data-test pactados: getByTestId('cart-total') los usa.
            testIdAttribute: entornoToolshop.atributoDePrueba,
            locale: entornoToolshop.idioma,
            screenshot: 'on' as const,
            trace: 'on' as const,
            actionTimeout: 15_000,
          },
        }]
      : []),
    // Taller (dic.) · El .feature del equipo, de verdad, contra la Toolshop: un test por caso y un test.step por paso.
    // De a una prueba y sin reintentos (sitio compartido). Trace y pantallazo de todo: son la evidencia del equipo.
    ...(conToolshopTaller
      ? [{
          name: 'toolshop-taller',
          testDir: 'tests/toolshop-taller',
          workers: 1,
          retries: 0,
          timeout: 90_000,
          use: {
            ...devices['Desktop Chrome'],
            baseURL: entornoToolshop.urlBase,
            channel: process.env.PW_CHANNEL,
            testIdAttribute: entornoToolshop.atributoDePrueba,
            locale: entornoToolshop.idioma,
            screenshot: 'on' as const,
            trace: 'on' as const,
            actionTimeout: 15_000,
            // Si el sitio no responde, el caso queda en rojo a los 30 s (y no se come el tiempo de todo el pipeline).
            navigationTimeout: 30_000,
          },
        }]
      : []),
    // S9 · Triage de fallas: cada rojo deja su trace y su captura, pase o no (para leerlos en clase y publicarlos).
    // retries en 0, como todo el repo: el flaky se muestra a propósito con --retries=1, en la línea de comandos.
    ...(conTriage
      ? [{
          name: 'triage',
          testDir: 'tests/triage-s09',
          retries: 0,
          use: { ...conNavegador, screenshot: 'on' as const, trace: 'on' as const },
        }]
      : []),
    // Proyecto · El ejecutor de Gherkin por API: un test() por escenario o fila de Ejemplos, un test.step por paso.
    // FEATURES='ruta1,ruta2' elige otros .feature (por defecto, los de especificaciones/).
    ...(conGherkin
      ? [{
          name: 'gherkin',
          testDir: 'tests/gherkin',
          use: { baseURL: entorno.urlBase },
        }]
      : []),
    // Kit «web real» · El sistema REAL (formulario público de recarga por PSE). Solo el instructor, solo con SISTEMA_REAL=1.
    // Solo validaciones: nunca «Continuar», nunca el antibots, celulares de prueba, una prueba a la vez.
    ...(conSistemaReal
      ? [{
          name: 'sistema-real',
          testDir: 'tests/sistema-real',
          workers: 1,
          retries: 0,
          timeout: 60_000,
          use: {
            ...devices['Desktop Chrome'],
            baseURL: entornoSistemaReal.urlBase,
            channel: process.env.PW_CHANNEL,
            locale: 'es-CO',
            screenshot: 'on' as const,
            trace: 'on' as const,
            actionTimeout: 15_000,
            // Más despacio a propósito: en la demo se ve cada paso.
            launchOptions: { slowMo: 300 },
          },
        }]
      : []),
  ],
});
