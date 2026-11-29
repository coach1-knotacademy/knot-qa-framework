# Reto móvil · Construye tú el framework de Appium

En [`movil/`](../movil/README.md) está el **ejemplo trabajado**: la tienda de SauceLabs con la suite completa.
Aquí está **el reto**: otra app y el **mismo framework por capas** (config, páginas, datos, pruebas, evidencia), pero **a medio hacer**. Tú escribes los Page Objects, las pruebas que faltan y la evidencia, hito por hito.

**Los hitos, con su criterio de terminado y sus pistas, están en [`RETO.md`](RETO.md).**

## La app

Es la **app de práctica de WebdriverIO** ([`webdriverio/native-demo-app`](https://github.com/webdriverio/native-demo-app)): pública, hecha a propósito para practicar Appium y con **licencia MIT** (OpenJS Foundation). No es de ningún banco, no tiene servidor y no maneja datos reales: acepta cualquier correo con forma de correo y cualquier clave de 8 caracteres o más.

| Pantalla | Qué tiene | Para qué la usa el reto |
|---|---|---|
| Home | Título y barra de pestañas | La prueba de humo (ya está hecha) |
| Login | Formulario de login y de registro, validaciones, alerta nativa | Hitos 2 a 5 |
| Forms | Campo de texto, interruptor, lista desplegable | Extras (CP-416 a CP-418) |

Versión fija: la **1.0.8** (29 MB, Android 5 en adelante, trae imágenes para x86_64 y arm64). La 2.2.0 (124 MB) también sirve: ver `.env.ejemplo`.

## Qué ya está hecho y qué haces tú

| Capa | Archivo | Estado |
|---|---|---|
| Config | `wdio.conf.ts`, `src/config/entorno.ts`, `.env.ejemplo` | Completo |
| Páginas | `src/paginas/localizadores.ts` (la escalera) y `PaginaBase.ts` (esperas, tocar, escribir, leer, pestañas) | Completo |
| Páginas | `src/paginas/PaginaInicio.ts` | Completo: **es tu modelo** |
| Páginas | `PaginaLogin.ts`, `PaginaAlerta.ts`, `PaginaFormularios.ts` | **Tuyo**: el contrato está escrito y cada método dice `TODO` |
| Datos | `src/datos/cuentas.ts`, `src/datos/validaciones.ts` | Completo |
| Pruebas | `tests/humo.spec.ts` | Completo: pasa |
| Pruebas | `tests/reto.spec.ts` | **Tuyo**: todas en `it.skip` (pendientes); unas ya escritas, otras las escribes tú |
| Evidencia | `src/soporte/evidencias.ts` | **Tuyo** (hito 6): captura y video. Lo demás ya funciona |
| Gherkin | `especificaciones/ingreso.feature`, `formularios.feature` | Completo: los 8 casos, del CP-411 al CP-418 |

Hoy, sin tocar nada, `npm.cmd test` da **1 passing y 9 skipped** (pendientes). Al final del reto, **13 passing**: el humo, los CP-411 a CP-414, las 4 filas del CP-415, el hito 6 y los 3 extras.

## Cómo correrlo

Lo que hay que instalar es lo mismo que en el kit `movil/`: Node 22, JDK 21, Android Studio con un emulador, Appium 3.2.0 y UiAutomator2 7.0.0. **Sigue la [guía de instalación en Windows](../movil/GUIA_INSTALACION_WINDOWS.md)** (pasos 0 a 6 y el 8, el del Inspector). Solo cambian la carpeta y el APK.

### Windows (PowerShell)

En PowerShell corporativo usa **`npm.cmd`** y **`npx.cmd`** (así no choca con la política de scripts).

```powershell
cd movil-reto
npm.cmd install          # una vez: WebdriverIO 9.29.1 y TypeScript 5.9.3, solo en esta carpeta
npm.cmd run app          # una vez: baja el APK de práctica (29 MB) a apps\
# Abre el emulador: Android Studio → Device Manager → ▶   (adb devices debe mostrar emulator-5554  device)
npm.cmd run appium       # terminal 1: el servidor (se deja abierta)
npm.cmd run humo         # terminal 2: la prueba de humo → 1 passing
npm.cmd test             # terminal 2: todo → el humo y los hitos
```

- Un solo caso: `npm.cmd test -- --mochaOpts.grep "CP-412"`
- ¿Compila? (sin celular): `npm.cmd run tipos`
- Grabar una demo más lenta para presentar: `$env:PASO_LENTO = '1200'; npm.cmd test`

### macOS

Igual, con `npm` en vez de `npm.cmd`. Para el emulador desde la terminal: `emulator -avd Medium_Phone &`.

### Appium Inspector (para ver los localizadores)

Es la herramienta de trabajo de este reto: ahí ves el `content-desc`, el `resource-id` y el `text` de cada elemento. Instalación en el paso 8 de la guía. Capacidades:

```json
{
  "platformName": "Android",
  "appium:automationName": "UiAutomator2",
  "appium:deviceName": "emulator-5554",
  "appium:app": "C:\\ruta\\del\\repo\\movil-reto\\apps\\android.wdio.native.app.v1.0.8.apk"
}
```

Sin Inspector también se puede: `console.log(await driver.getPageSource())` dentro de una prueba imprime el mismo árbol en XML.

## Plan B: si tu equipo no corre el emulador

Es lo normal en un portátil corporativo (sin virtualización, VDI, sin permisos de administrador). **El reto sigue siendo tuyo**; solo cambia quién aprieta el botón:

1. Escribes el código igual: los Page Objects y las pruebas. Para eso basta con Visual Studio Code (o el editor que tengas) y Copilot. `npm.cmd run tipos` te dice si compila, sin celular (si puedes instalar Node).
2. Los localizadores los sacas de las **capturas del árbol** que te comparte el instructor (o de su Inspector en pantalla compartida), no de memoria.
3. Le pasas tus archivos al instructor y él corre `npm.cmd test` **en su pantalla**, contigo mirando. La evidencia (capturas, video, `pasos.txt`) queda a tu nombre de caso para la S10.
4. Si falla, lees el error con él y corriges tú. Ese ciclo (código, corrida, error, corrección) es el aprendizaje, con o sin emulador propio.

## Si algo falla

| Mensaje | Qué hacer |
|---|---|
| `Appium no responde en http://127.0.0.1:4723/status` | Falta la terminal 1: `npm.cmd run appium`. |
| `No encuentro la app en …apps\…apk` | `npm.cmd run app`, o baja el APK desde el navegador (github.com → webdriverio/native-demo-app → Releases → v1.0.8) y déjalo en `apps\` con el mismo nombre. |
| `npm.cmd run app` dice *incompleto o es otro* | El proxy devolvió una página de bloqueo: pídele a TI que permita `github.com` (ver la guía, paso 0.3). |
| `Could not find a connected Android device` | El emulador no está prendido o `DISPOSITIVO` no coincide con `adb devices`. |
| `The instrumentation process cannot be initialized` | El emulador recién arrancado está ocupado. Espera un minuto y repite, o sube `TIEMPO_ARRANQUE`. |
| `TODO hito N: …` | **No es un error del entorno**: es el método que te falta escribir. El mensaje dice cuál y en qué archivo. |
| `No apareció en 15 s: ~…` | El selector no encuentra nada en esa pantalla. Ábrela en el Inspector y compara letra por letra (mayúsculas, espacios). |

Diagnóstico del entorno: `npm.cmd run doctor`.
