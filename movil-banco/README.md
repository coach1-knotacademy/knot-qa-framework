# Banco Demo en Android · Llaves y pagos programados

El Banco Demo empaquetado como **app Android (APK)** y su framework de **Appium + WebdriverIO + TypeScript**. Tiene las mismas capas que [`movil/`](../movil/README.md): config, páginas, datos, pruebas y evidencia.

Es el sistema del **proyecto final del Equipo Llaves**, con cuatro funcionalidades:

| Funcionalidad | Pantalla en la app | Ejemplo trabajado |
|---|---|---|
| Login (usuario, clave y código por SMS) | Ingreso → Código → Buzón de SMS | CP-881 |
| Crear llave | Llaves | CP-882 |
| Transferir con llave | Enviar con llave | CP-883, CP-884 |
| Programar un pago con llave | Programados (+ Pruebas, para mover el reloj) | CP-885 |

**IDs del equipo: CP-881 a CP-899.** Del CP-881 al CP-885 son los ejemplos que ya corren. **Del CP-886 en adelante van los casos de ustedes.**

## Qué es esta app (y qué no)

- Es una **app híbrida**: HTML dentro de un WebView de Android, empaquetado con Capacitor. Muchas apps de banca reales se construyen así.
- **No tiene servidor ni internet.** Las reglas corren dentro del celular (`api-estatica.js` + `banco-demo/reglas.js`, la misma fuente de la versión web). Todo se guarda en el almacenamiento de la app, y cada prueba lo borra al empezar.
- Las páginas son las mismas de la web (`banco-demo/public`). Lo único propio del celular es `scripts/movil.css` (tamaños) y el botón «← Volver» del buzón.
- No es la app de ningún banco ni de ningún sistema de pagos real. Los datos son ficticios.

## Las reglas de las llaves

**De las reglas públicas de los pagos inmediatos con llave en Colombia:**
- Hay cuatro tipos de llave: celular, documento, correo y una alfanumérica que genera la entidad.
- Cada llave apunta a **una sola cuenta**.

**Supuestos del Banco Demo** (en la presentación se dicen así: «en el Banco Demo, la regla es…»):

| Regla | Valor en el Banco Demo |
|---|---|
| Celular | 10 dígitos y empieza por 3 |
| Documento | De 6 a 10 dígitos |
| Correo | Con forma de correo |
| Celular, documento y correo | Solo los que el cliente tiene **registrados en el banco** (la pantalla «Llaves» los muestra) |
| Alfanumérica | La genera el banco: `@` + 4 letras + 4 números. No se escribe |
| Llaves por cliente | Máximo 5 |
| Llave repetida | No se puede registrar una llave que ya existe (tuya o de otra persona) |
| Enviar con llave | Primero se consulta la llave y el banco muestra el nombre **enmascarado** y la entidad; luego se acepta el 4x1000 y se envía |
| Monto al enviar | Las reglas de siempre de Transferir: mínimo $1.000, máximo $2.000.000, 4x1000 en Ahorros, tope diario de $1.500.000 |
| Enviar a tu propia llave | La plata llega a tu otra cuenta; a la misma cuenta de origen no se puede |
| Fecha de un pago programado | Desde **mañana** y hasta **60 días** adelante, en formato AAAA-MM-DD |
| Saldo de un pago programado | No se revisa al programar: se revisa **el día del pago**. Si no alcanza, queda «Fallido» con el motivo |
| Pago aplicado | Queda «Pagado», con comprobante, y descuenta como una transferencia normal |
| Cancelar | Solo un pago que sigue «Programado» |
| Dónde viven las llaves y los pagos | En la **sesión**: al salir y volver a entrar se empieza de cero, y las llaves de Ana no existen para Luis. Como los saldos, que también arrancan iguales en cada ingreso. No es un defecto: es para que ninguna prueba dependa de otra |

**El reloj de pruebas.** Cada sesión arranca el **martes 1 de diciembre de 2026 a las 10:00 a. m.**, nunca la fecha del computador. En la pantalla **Pruebas** se pasan 1 o 7 días o se cambia la hora. Al pasar el día, los pagos que vencen se aplican solos. Es una herramienta del ambiente de pruebas, como el buzón de SMS: en un banco real el cliente no la tiene.

**Datos de práctica** (`src/datos/banco.ts`):
- Clienta: `ana` / `Clave123`, documento 1012345678, celular 3104567890, correo ana.perez@correo.demo.
- Saldos iniciales: Ahorros 1000000001 con $1.500.000 y Corriente 1000000002 con $250.000.
- Llaves de otras personas: 3001234567 (Carlos, Banco Aliado), @TIENDA2024 (Tienda, Banco Aliado), 1020304050 (María, Cooperativa Demo) y luis.gomez@correo.demo (Luis, Banco Demo).

> Como todo el Banco Demo, esta parte **tiene defectos sembrados a propósito**. Encontrarlos, con evidencia, es parte del proyecto. Técnicas que sirven: valores límite en las fechas y en la cantidad de llaves, partición de equivalencia en cómo se escribe una llave, y el **mismo oráculo** (el 4x1000 y el saldo final) en **todos** los caminos por los que sale la plata.

## Cómo correrlo

Se necesita lo mismo que en el kit `movil/`: Node 22, JDK 21, Android Studio con un emulador, Appium 3.2.0 y UiAutomator2 7.0.0. Sigue la [guía de instalación en Windows](../movil/GUIA_INSTALACION_WINDOWS.md) (pasos 0 a 6 y el 8, el del Inspector). Solo cambian la carpeta y el APK.

### Windows (PowerShell)

En PowerShell corporativo usa **`npm.cmd`** y **`npx.cmd`**.

```powershell
cd movil-banco
npm.cmd install          # una vez
npm.cmd run app:descargar   # una vez: trae el APK del release del curso a apps\ y comprueba su huella
# Abre el emulador: Android Studio → Device Manager → ▶   (adb devices debe mostrar emulator-5554  device)
npm.cmd run appium       # terminal 1: el servidor (se deja abierta)
npm.cmd run humo         # terminal 2: la prueba de humo → 1 passing
npm.cmd test             # terminal 2: todo → 6 passing (humo + CP-881 a CP-885), unos 3 minutos
```

- **El APK:** está publicado en el [release movil-banco-v1.0.0](https://github.com/coach1-knotacademy/knot-qa-framework/releases/tag/movil-banco-v1.0.0). Si la red bloquea la descarga del script, bájalo a mano desde esa página y ponlo en `apps\banco-demo.apk`. También puedes compilarlo (ver abajo).
- Un solo caso: `npm.cmd test -- --mochaOpts.grep "CP-883"`
- ¿Compila? (sin celular): `npm.cmd run tipos`
- Demo más lenta para presentar: `$env:PASO_LENTO = '1200'; npm.cmd test`
- La evidencia queda en `evidencias\corrida-<fecha>\CP-xxx\`: una captura por paso, `pasos.txt` y `video.mp4`.

### macOS

Lo mismo, con `npm` en vez de `npm.cmd`. Para el emulador: `emulator -avd Medium_Phone &`.

### En un celular Android real (opcional)

1. En el celular: **Opciones de desarrollador → Depuración USB**. En Xiaomi también **Instalar vía USB** y **Depuración USB (ajustes de seguridad)**, y acepta el aviso en la pantalla la primera vez.
2. Conéctalo y mira su nombre con `adb devices` (por ejemplo `86cd4cf5  device`).
3. Copia `.env.ejemplo` como `.env` y pon `DISPOSITIVO=` con ese nombre. El `.env` no se sube.
4. Deja el celular desbloqueado durante la corrida. La app corre siempre en vertical (`appium:orientation`).

Verificado el 9 dic de 2026 en un Redmi Note 9S con Android 11: 6 passing con el APK del release.

### Compilar el APK (`npm run apk`)

1. Arma `www/` desde `banco-demo/public`.
2. Lo copia al proyecto Android (`npx cap sync android`).
3. Compila con el Gradle que trae el proyecto. La primera vez baja Gradle y la plataforma Android 37, así que necesita internet y tarda.
4. Deja el resultado en `apps/banco-demo.apk` (unos 4,4 MB).

Requiere JDK 21 y la variable `ANDROID_HOME` apuntando al SDK de Android.

- Para probarla a mano: `adb install -r apps/banco-demo.apk`.
- **Si cambias una página o una regla del Banco Demo, vuelve a correr `npm run apk`**: el APK no se actualiza solo. Las pruebas siempre instalan el APK de `apps/` (`enforceAppInstall`).

## Cómo se automatiza una app híbrida (lo que aprendimos armándola)

Se automatiza en el contexto **NATIVE_APP** de siempre, sin chromedriver. Se verificó en el emulador **Medium Phone con Android 17 (API 37)**; la guía de Windows pide una imagen x86_64 de API 35 o 36, y el APK instala desde Android 8 (API 26). Si en tu emulador un `porId(...)` no encuentra nada, mira el árbol con el Inspector: lo que traduce los `id` del HTML es el WebView del celular, y una versión vieja puede no hacerlo. Android traduce la página a su árbol de accesibilidad, y eso define la escalera de localizadores (`src/paginas/localizadores.ts`):

| En el HTML | Lo que ve Appium | Localizador |
|---|---|---|
| `<input id="usuario">` | `EditText` con `resource-id="usuario"` | `porId('usuario')`. **No** `id=usuario`: UiAutomator2 le antepone el paquete |
| `<a>Llaves</a>` | `View` con `content-desc="Llaves"` | `~Llaves` (accessibility id) |
| `<button>Crear llave</button>` | `Button` con `text="Crear llave"` | `porBoton('Crear llave')`. Solo botones: el título h2 dice lo mismo |
| `<select id="tipo">` | Un campo que abre una **lista nativa** | Tocar `porId('tipo')` y luego `porTexto('Celular')` |
| Una tabla sin ids (Mis cuentas) | Cada celda es un nodo con su texto | Relativo a la fila: `text("1000000001").fromParent(textStartsWith("$"))`: «en la fila de la cuenta, la celda que empieza por $» |

Otras cosas que se rompieron en el camino y quedaron resueltas en `PaginaBase.ts`:
- **Lo que está abajo no existe** hasta que se ve. `buscar()` espera el elemento y, si no aparece, desplaza **solo el WebView** (`UiScrollable` sobre `android.webkit.WebView`). Si se desplaza «cualquier cosa desplazable», en una página corta termina bajando el panel de notificaciones de Android.
- **El botón atrás de Android** cerraba la app hasta que se agregó el plugin `@capacitor/app`; ahora vuelve a la pantalla anterior (verificado desde el buzón). El buzón también tiene su «← Volver», que es el que usan las pruebas.
- **Appium no reinstala** un APK con la misma versión: sin `enforceAppInstall`, las pruebas corren contra la app vieja del celular sin avisar.

## Qué hace el equipo

1. Diseñar sus casos (CP-886 a CP-899) en `especificaciones/llaves.feature`, con dato exacto en cada Entonces.
2. Automatizar los que valgan la pena, en `tests/llaves.spec.ts`, usando las páginas que ya existen (o agregando métodos).
3. Encontrar los defectos sembrados y reportarlos con evidencia (las capturas y el video de la corrida).
4. Presentar: el riesgo de cada funcionalidad, qué automatizaron y por qué, y un hallazgo defendido con evidencia.
