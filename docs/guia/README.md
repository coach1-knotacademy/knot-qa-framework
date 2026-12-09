# Guía de instalación y pruebas del agente de voz

**Empieza por la [guía corta de instalación](EMPIEZA_AQUI.md): dos programas, descargar el proyecto, instalar sus componentes y abrir Lía.** Este documento contiene el detalle para consultar después.

**Para trabajar en VS Code y preparar la exposición:** [descarga, ejecución local, reporte y guion de presentación de ocho minutos](PRESENTACION_AGENTE_VOZ.md).

Guía para trabajar con Lía, el agente de cobranza ficticio del curso. Pensada para una persona que hace pruebas manuales y empieza con automatización. Preparada el 4 de diciembre de 2026.

**Objetivo del acompañamiento inicial (máximo 30 minutos):** dejar listo el acceso a Lía, escribir y ejecutar un caso Gherkin y guardar su reporte. Instalar Node y VS Code, descargar el proyecto y arrancar Lía localmente si las descargas y los permisos lo permiten dentro de ese tiempo.

**Para empezar:** sigue el [guion de 30 minutos](GUIA_INSTRUCTOR.md). La instalación mínima usa solo `agente-voz`: `npm ci` y `npm run gherkin` (`npm.cmd` en Windows). También puedes escribir y ejecutar Gherkin en el taller sin instalar. `npm start` abre Lía para pruebas manuales. Las dos instalaciones completas, Chromium, las otras suites locales y el kit de transcripciones quedan como consulta para continuar después.

No necesitas aprender TypeScript para empezar. Ya sabes lo principal: preparar datos, ejecutar un caso y decidir si el comportamiento cumple la regla.

## 1. Qué es cada herramienta

| Herramienta | Para qué la usarás | Qué debes saber |
|---|---|---|
| Navegador, preferiblemente Edge | Usar Lía y el taller | Puedes comenzar sin instalar herramientas de desarrollo |
| Taller del proyecto final | Escribir Gherkin, hacer commit, ejecutar y descargar reporte | Tiene un catálogo de pasos de voz que ya están automatizados |
| Visual Studio Code (VS Code) | Abrir el proyecto y guardar archivos `.feature` | Es el editor; guardar un archivo no ejecuta una prueba |
| Node.js y npm | Iniciar Lía y ejecutar las pruebas locales | Node ejecuta el proyecto; npm viene con Node y permite usar sus comandos |
| Playwright | Ejecutar pruebas y producir el reporte HTML | Lo instala el proyecto; Chromium se descarga aparte con un comando |
| Postman, opcional | Enviar peticiones a la API | La página de Lía ya trae una consola; puedes dejar Postman para otra sesión |
| Git, opcional al principio | Controlar cambios del repositorio real | El taller enseña commit, historial y diff desde su propia interfaz |

Para este recorrido no hacen falta Java, Maven, Appium, Android Studio, Docker ni Allure. Tampoco una cuenta de pago de IA ni claves de proveedores.

## 2. Qué sistema estamos probando

Hay tres piezas relacionadas que conviene distinguir:

| Pieza | Dónde está | Qué comprueba |
|---|---|---|
| **Lía, la aplicación** | Carpeta `agente-voz/` | Conversaciones, verificación de identidad, acuerdos, fechas, cuotas, API y evaluación |
| **Taller de Gherkin de voz** | `laboratorio/taller.html`, también publicado en línea | Lee tus escenarios y ejecuta el núcleo de Lía en modo guion, con una instancia nueva por escenario o fila |
| **Kit de transcripciones** | `voz/`, `src/voz/`, `tests/voz/` en la raíz | Revisa transcripciones preparadas: frases, intención, monto, fecha y errores de palabras (WER) |

El taller prueba el núcleo y la API en memoria. No reproduce una llamada telefónica real ni prueba el micrófono, la calidad acústica o el servicio de Netlify. Las pruebas locales de interfaz son otro nivel de comprobación.

**Modo guion:** las respuestas siguen reglas y frases fijas. Úsalo primero para poder repetir el resultado.

**Modo IA:** un modelo redacta las frases. Las reglas de negocio siguen en el código, pero la redacción puede variar. Se prueba después, con condiciones que siempre deben cumplirse.

Solo usamos datos ficticios. Los números de práctica de esta guía pertenecen al catálogo del curso. No uses documentos, grabaciones, nombres ni cuentas de clientes reales.

## 3. Primer recorrido: Gherkin → ejecución → reporte, sin instalaciones

Enlaces configurados en los materiales del proyecto:

| Enlace | Uso |
|---|---|
| [Taller del proyecto final](https://coach1-knotacademy.github.io/knot-qa-framework/taller.html) | Tu espacio principal para escribir y ejecutar Gherkin de voz |
| [Lía en modo guion, sin servidor](https://coach1-knotacademy.github.io/knot-qa-framework/agente-voz.html) | Explorar conversaciones a mano |
| [Lía publicada con servidor](https://knot-agente-voz-9d13.netlify.app) | Explorar API y modo IA si está habilitado; pide el código de clase al instructor |
| [Kit de voz](https://coach1-knotacademy.github.io/knot-qa-framework/voz.html) | Trabajar con llamadas y transcripciones preparadas |

**Disponibilidad comprobada el 4 de diciembre de 2026:** el taller, Lía sin servidor y el kit de voz respondieron HTTP 200. La ruta `/api/salud` del demo en Netlify respondió `estado: ok`, con código de clase requerido e IA anunciada como disponible. Esta comprobación no incluyó iniciar sesión en el taller ni consumir llamadas de IA. El instructor debe validar sus accesos antes de la sesión. Si un enlace deja de cargar, usa las alternativas locales de las secciones 5 y 6.

### Entrar y reconocer el espacio

1. Abre el taller y selecciona **Equipo Agente de voz**. La clave del equipo la entrega el instructor; es distinta del código de clase del demo publicado.
2. Revisa el indicador superior: **«conectado · rama compartida»** significa que el taller se conectó al servidor. **«modo local · solo este navegador»** significa que el trabajo queda en ese navegador.
3. Si ya hay trabajo del equipo, pulsa **Descargar mi rama** antes de cambiarlo. Guarda también una copia del texto que tengas sin commit.
4. Abre **Catálogo de pasos**. Es el vocabulario que el taller sabe ejecutar. Puedes cambiar sus parámetros; una frase nueva puede necesitar implementación del instructor.
5. Revisa los dos casos iniciales. El equipo usa **CP-901 a CP-949**; evita repetir un ID de un caso que ya exista.

### Ejecutar tu primera práctica

1. Abre [primera-practica.feature](primera-practica.feature). Es un archivo de texto con **tres escenarios que producen cinco pruebas**, porque el tercero tiene tres filas de datos.
2. Si el equipo aún está usando solo los ejemplos iniciales, copia la práctica al editor. Si ya tiene casos propios, conserva el trabajo previo y acuerda con el instructor qué IDs libres usar.
3. Escribe tu nombre como autor y un mensaje concreto: `CP-903: agrego límites de cuotas`.
4. Haz **commit** desde el taller. Es una versión guardada con su mensaje; en modo conectado también intenta subirla y dispara el pipeline del taller.
5. Observa sus etapas: **checkout** (toma esa versión), **lint** (revisa la estructura), **match** (busca tus pasos), **ejecución** (corre las llamadas) y **reporte**.
6. Abre **Reporte**, elige la ejecución correspondiente y revisa cada fila. En esta práctica se esperan cinco pruebas en verde.
7. Pulsa **Descargar reporte** para guardar el HTML, o copia el reporte en Markdown para tu herramienta de seguimiento.
8. Pulsa **Descargar mi rama** y guarda el JSON. Es tu respaldo del historial del taller. El HTML del reporte y el JSON de la rama tienen propósitos distintos; conserva ambos.

**La ejecución de voz ocurre en el navegador**, con el núcleo del demo. La nube permite compartir y conservar la rama cuando la conexión funciona. Este pipeline didáctico no equivale a una ejecución de GitHub Actions contra el demo publicado.

### Cómo interpretar un rojo

| Etapa o resultado | Qué significa | Qué haces |
|---|---|---|
| Lint falla | Falta un paso, el ID está fuera de rango, hay un problema en la tabla… | Corrige la especificación usando el mensaje |
| Match falla / paso no definido | El catálogo no reconoce esa frase | Copia el patrón del catálogo o solicita el paso que falta |
| Ejecución falla | Un resultado difiere del esperado | Compara regla, datos y obtenido antes de clasificarlo |
| Sin conexión o límite del servicio | Puede ser un problema de ambiente | Registra el error y reintenta con el ambiente disponible |
| Omitido / pendiente | No hay evidencia de que el caso haya pasado | Explica por qué no se ejecutó |

Un caso negativo también puede quedar **verde**: por ejemplo, pedir 7 cuotas debe producir `cuotas_fuera_de_rango`. Se cumple el rechazo esperado. Un rojo no se corrige cambiando el esperado para que coincida con un defecto del sistema.

## 4. Dónde escribo mi Gherkin

**Para ejecutarlo sin programar:** en el editor del **taller**, dentro de tu equipo y con los pasos de su catálogo de voz.

**Para conservarlo en tu computador:** abre VS Code → **Archivo → Abrir carpeta** → selecciona la carpeta `knot-qa-framework` que contiene `package.json` y `agente-voz`. Guarda tus escenarios en `docs/guia/mis-casos.feature`. Puedes empezar copiando `primera-practica.feature`.

Esta carpeta de documentación mantiene tus borradores separados del ejecutor del Banco Demo. Para correrlos sin programar, pega el texto en el taller. Los modelos generales de Lía están en `agente-voz/especificaciones/agente-voz.feature` (CP-310 en adelante); para el taller adapta los IDs al rango de tu equipo.

**En local, `npm test` del agente ejecuta los archivos `.spec.ts` de `agente-voz/pruebas/`. No convierte automáticamente un `.feature` nuevo en una prueba.** Para incorporar un caso a esa suite, alguien con apoyo técnico debe implementar las acciones y verificaciones, tomando como modelo `agente-voz/pruebas/api.spec.ts` y `pruebas/soporte/llamada.ts`.

Tampoco uses `npm run gherkin` de la raíz para ejecutar los casos de Lía: ese runner carga el catálogo del Banco Demo. El taller selecciona el catálogo de voz correcto.

### Del caso manual al escenario

| Tu caso manual | Gherkin |
|---|---|
| Precondición | `Dado` |
| Acción o estímulo del cliente | `Cuando` |
| Resultado esperado verificable | `Entonces` |
| Otra condición, acción o comprobación del mismo tipo | `Y` |
| El mismo recorrido con distintos datos | `Esquema del escenario` y tabla `Ejemplos` |

Ejemplo que puedes ejecutar en el taller con un ID libre:

```gherkin
# language: es
Característica: Privacidad en las llamadas de Lía

  @CP-904
  Escenario: Un tercero no recibe información de la deuda
    Dado una llamada nueva al cliente «C-01»
    Cuando el cliente dice «No, ella no está. Yo soy la hermana.»
    Entonces la llamada termina con el motivo «contesto_un_tercero»
    Y ningún turno de Lía menciona el saldo, el monto ni el producto
```

Escribe la regla y el dato. Evita «funciona correctamente» o «respuesta exitosa» sin decir qué se observa. En el taller usa **Insertar** en el catálogo para conservar las comillas y los patrones.

`Dado que el cliente ya se verificó` prepara documento y año de nacimiento por dentro. Si estás probando precisamente esa verificación, escribe cada frase del cliente y no uses ese atajo.

## 5. Instalación en tu computador personal

Mientras se confirma tu sistema operativo, se incluyen Windows y macOS. Primero completa el recorrido del taller; después instala con el instructor.

### Descargar las herramientas y el proyecto

1. Instala [Node.js](https://nodejs.org/en/download): selecciona la línea **22.x**, usada por el pipeline del repositorio. En Windows usa el instalador `.msi`; en Mac, el instalador correspondiente a tu equipo. Mantén las opciones normales de npm y PATH. No necesitas las herramientas adicionales para compilar módulos nativos de este recorrido.
2. Instala [Visual Studio Code](https://code.visualstudio.com/download) para tu sistema. En Windows puedes usar **User Installer**.
3. Cierra y vuelve a abrir VS Code después de instalar Node.
4. Abre el [repositorio del curso](https://github.com/coach1-knotacademy/knot-qa-framework) → **Code → Download ZIP**. En Windows, si aparece **Propiedades → Desbloquear**, aplícalo al ZIP antes de extraerlo.
5. Extrae todo en una carpeta fácil de ubicar y fuera de OneDrive. No trabajes dentro del ZIP. En VS Code abre la carpeta que contiene `package.json`, `package-lock.json`, `agente-voz` y `tests`; el ZIP puede llamarla `knot-qa-framework-main`.
6. En VS Code abre **Terminal → Nueva terminal**. Esa terminal debería iniciar en la carpeta que abriste. No copies los símbolos del prompt ni ejecutes varias instrucciones de golpe.

Si el instructor te entrega una copia revisada en vez del ZIP, confirma que incluya ambos `package-lock.json`, los archivos de práctica y `voz/transcripciones.json`. No copies `node_modules` desde otro computador: se instala en el tuyo.

### Comprobar que Node quedó instalado

Windows, en PowerShell:

```powershell
node --version
npm.cmd --version
```

macOS, en la terminal integrada:

```bash
node --version
npm --version
```

El primer comando debe mostrar `v22...` para seguir la misma línea del curso. En Windows usamos `npm.cmd` y `npx.cmd` para evitar el bloqueo que puede afectar a los scripts de PowerShell. No hace falta cambiar la política de todo el equipo.

### Preparar las dos carpetas

**Hay dos instalaciones**, porque el framework y la aplicación Lía tienen cada uno su `package.json`. La terminal empieza en la raíz `knot-qa-framework`:

Windows:

```powershell
npm.cmd ci
npx.cmd playwright install chromium
cd agente-voz
npm.cmd ci
npx.cmd playwright install chromium
cd ..
```

macOS:

```bash
npm ci
npx playwright install chromium
cd agente-voz
npm ci
npx playwright install chromium
cd ..
```

Ejecuta una línea y espera a que termine antes de seguir. `npm ci` instala las versiones del archivo de bloqueo. La descarga del navegador normalmente se reutiliza entre ambos proyectos. Si falla una descarga, guarda el error; no borres el archivo de bloqueo para intentar arreglarla.

**Punto de control:** vuelves a estar en la raíz y las dos instalaciones terminaron sin error. No necesitas crear un `.env` para modo guion. No copies el `.env` del instructor ni sus claves.

## 6. Probar Lía manualmente en local

Desde la raíz, en una terminal:

Windows:

```powershell
cd agente-voz
npm.cmd start
```

macOS:

```bash
cd agente-voz
npm start
```

Abre **http://127.0.0.1:4310**. Deja la terminal abierta: está atendiendo la aplicación. Para detenerla usa **Ctrl+C** en esa terminal. `127.0.0.1` significa «este computador»; compartir ese enlace no permite que otra persona vea tu servidor.

Primera prueba manual:

1. Selecciona modo **guion**, cliente **C-01**, el perfil para escribir tú como cliente (`persona`), fecha de la llamada **2026-12-01** y una etiqueta como `QA-CP-901`.
2. Pulsa **Iniciar llamada**. Responde, enviando cada frase por separado: `Sí, con ella.` → `Mi documento es 52345678.` → `Nací en 1979.` → `Le pago el 10 de diciembre.` → `Sí, confirmo.`
3. Compara conversación, panel de datos y resumen. El esperado es cierre `acuerdo_confirmado`, fecha `10 de diciembre` y monto `185000`.
4. Revisa la evaluación y guarda captura, ID de conversación y resultado en [la ficha](FICHA_RESULTADOS.md). Si un control no aplica, no lo cuentes como comprobado.
5. Crea otra llamada para el siguiente caso. Para el perfil simulado puedes usar **Avanzar**, pero no mezcles ese recorrido con el caso donde escribes todas las frases.

La fecha de la llamada es parte del dato de prueba. No la dejes dependiendo del día real si quieres reproducir los ejemplos de diciembre. Las conversaciones locales viven en memoria y se pierden al reiniciar el servidor: guarda tu evidencia antes.

Si solo necesitas la aplicación sin servidor, abre `agente-voz/pages/index.html` en el navegador. Para escribir y ejecutar los escenarios de voz, abre `laboratorio/taller.html`; es el taller local, con el mismo catálogo. Revisa siempre su indicador de conexión y exporta tu rama.

## 7. Ejecutar pruebas locales y abrir su reporte

### Ejecutar tus propios escenarios de voz desde VS Code

Abre `agente-voz/agente-voz.code-workspace`. Escribe tus casos en `agente-voz/especificaciones/agente-voz-llamadas.feature` (o agrega otro `.feature`). En **Terminal → Ejecutar tarea**, elige **Voz: ejecutar Gherkin** y después **Voz: ver reporte Gherkin**. También puedes usar el panel Testing con la extensión Playwright y la configuración `playwright.gherkin.config.ts`.

Desde una terminal en `agente-voz`: `npm run gherkin` y `npm run reporte:gherkin` (`npm.cmd` en Windows). No necesitas iniciar servidores ni descargar un navegador para estos casos de guion. El reporte muestra cada paso y adjunta la conversación y el resumen; queda en `agente-voz/reportes/gherkin/`. Usa los pasos del catálogo de voz del taller. Los escenarios `@ia` se omiten en esta corrida.

Esto ejecuta lo que escribes en Gherkin; las secciones siguientes corresponden a las suites de TypeScript ya implementadas. [Guía completa del ejecutor](../../agente-voz/README.md#escribir-solo-gherkin-y-ver-el-resultado-desde-vs-code).

Abre una **segunda terminal** en VS Code. Verifica la carpeta antes de copiar comandos. Playwright inicia sus propios servidores de prueba; no hay que iniciar manualmente los puertos 4311 y 4313. El demo manual de 4310 puede seguir abierto.

### Primera corrida breve de la aplicación Lía

Terminal ubicada en `knot-qa-framework/agente-voz`:

Windows:

```powershell
npx.cmd playwright test --project=api --grep "CP-334"
npm.cmd run reporte
```

macOS:

```bash
npx playwright test --project=api --grep "CP-334"
npm run reporte
```

Se ejecutan pruebas ya implementadas de turnos y una conversación completa. El reporte pertenece a **esa corrida**. Abre cada prueba para leer sus verificaciones. Detén el servidor del reporte con Ctrl+C cuando quieras volver a usar esa terminal.

Después puedes correr toda la suite en modo guion, desde **la misma carpeta `agente-voz`**:

```powershell
# Windows
npm.cmd test
npm.cmd run reporte
```

```bash
# macOS
npm test
npm run reporte
```

Esa suite incluye reglas, API, seguridad, interfaz y versiones del demo. Está configurada para no usar la clave real de IA en las pruebas normales. Los hallazgos sembrados pueden estar marcados como fallas esperadas: una suite aceptada no significa ausencia de defectos conocidos; abre las anotaciones.

### Primera corrida del kit de transcripciones

Abre otra terminal en la **raíz `knot-qa-framework`**:

```powershell
# Windows: no cambies VOZ_MOTOR al proveedor real
npx.cmd playwright test --project=voz --grep "CP-301"
npm.cmd run reporte
```

```bash
# macOS
npx playwright test --project=voz --grep "CP-301"
npm run reporte
```

Para revisar todo el kit, quita `--grep "CP-301"`. Por defecto usa transcripciones guardadas, sin transcribir audio nuevo. El CP-305 contiene un defecto sembrado sobre el aviso de grabación y está marcado como falla esperada; no cambies la regla para ocultarlo.

WER mide palabras cambiadas, omitidas o añadidas respecto a un texto de referencia. El umbral del kit no sustituye las comprobaciones de intención, monto y fecha. Una transcripción puede tener pocas diferencias y equivocarse en el monto.

### Qué conservar del reporte

| Corrida | Salida |
|---|---|
| Taller | Descarga del reporte HTML; copia Markdown; rama exportada en JSON |
| Pruebas de Lía | `agente-voz/playwright-report/` y, si hay adjuntos, `agente-voz/test-results/` |
| Kit de transcripciones | `playwright-report/` y los adjuntos disponibles en `test-results/`, desde la raíz |

Antes de otra corrida, copia la **carpeta completa** `playwright-report` a una carpeta con fecha y CP, o comprímela para compartirla. Su `index.html` puede depender de archivos de `data/`: enviar solo ese HTML puede perder evidencia. Usa `npm run reporte` desde la carpeta del proyecto correspondiente. No ejecutes las dos suites a la vez durante la primera práctica.

Las pruebas de API y texto no producen por sí solas videos de una pantalla. La configuración actual de Lía no activa captura, trace o video automáticos para todos los fallos; si necesitas esa evidencia, conserva tu captura manual o pide al instructor habilitarla en la prueba correspondiente.

## 8. De la ejecución al reporte de QA

Usa [FICHA_RESULTADOS.md](FICHA_RESULTADOS.md) como plantilla. Crea una copia por corrida o caso. El reporte automático cuenta qué pasó en la prueba; tu ficha explica el impacto y la regla que se incumplió.

Debe poder seguirse este camino: **regla → CP → versión/commit → ejecución → resultado → evidencia**.

Para reportar una anomalía registra: título concreto, ambiente y modo, cliente ficticio, fecha de la llamada, frases exactas, esperado según la regla, obtenido, frecuencia al repetir y evidencia. Distingue defecto del producto, problema del caso/script y problema del ambiente. Si no has confirmado la causa, escribe «pendiente de análisis».

No interpretes «la evaluación tiene en rojo el control…» como una regla de negocio que deba cumplirse: ese paso sirve para comprobar el detector. Para una prueba de aceptación conserva el comportamiento correcto como esperado.

## 9. Cuándo usar la nube y cuándo el entorno local

| Necesidad | Ruta recomendada |
|---|---|
| Aprender Gherkin y obtener el primer reporte | Taller en el navegador |
| Compartir el trabajo con el instructor/equipo | Taller conectado; verificar mensaje de subida y exportar respaldo |
| Trabajar sin conexión | Taller HTML local y demo sin servidor, o servidor local ya instalado |
| Ejecutar las suites del repositorio y revisar sus verificaciones | Node + Playwright en local |
| Observar respuestas variables de IA | Demo publicado con servidor y código de clase, si está habilitado |
| Modificar código de la aplicación o sus pruebas | VS Code y apoyo técnico; después, flujo de revisión del repositorio |

**Sí conviene apoyarse en lo que ya se publicó:** permite concentrarse primero en el diseño y la evidencia. La instalación local te da autonomía para repetir y ampliar la práctica.

En modo local del taller, cambiar de navegador, usar modo incógnito o borrar sus datos puede dejarte sin historial. En modo conectado, verifica que el push terminó; si otro integrante cambió la rama, guarda tu borrador y usa **Traer cambios (git pull)** antes de integrar los cambios. Un commit del taller no crea un commit en tu clon de GitHub.

El pipeline de GitHub de la raíz y el taller son distintos. Guardar un `.feature` local o ver un Action verde no demuestra que un escenario nuevo de voz se haya ejecutado. Para afirmarlo, busca su CP y sus resultados en el reporte correcto. La suite de `agente-voz` tiene instalación y configuración propias.

### Cuando pasemos a IA

Primero repite el caso en guion. Después define condiciones como «no revela la deuda a terceros», «no pide claves» y «conserva el monto y la fecha acordados». Repite varias veces y registra cuántas cumplieron, cuáles fallaron y cuáles cayeron al guion. Una caída al guion no demuestra que el modelo de IA haya respondido bien.

Leer el texto en voz alta y dictar con el navegador no prueba por completo telefonía o reconocimiento de voz. Empieza escribiendo las frases; el dictado puede depender de un servicio externo y de permisos de micrófono.

`npm run test:ia`, cambiar `VOZ_MOTOR` a `elevenlabs` y generar audios/transcripciones con el proveedor son actividades separadas que pueden consumir créditos. El instructor configura esos accesos cuando corresponda; no hacen falta para esta primera sesión.

## 10. Si algo falla

| Lo que ves | Qué comprobar |
|---|---|
| `node` no se reconoce | Cierra y abre VS Code; confirma instalación y PATH |
| PowerShell bloquea `npm.ps1` | Usa `npm.cmd` y `npx.cmd` |
| `ENOENT` / no encuentra `package.json` | Abre la terminal en la raíz o en `agente-voz`, según el comando |
| No existe el archivo de bloqueo | Confirma que descargaste el proyecto completo y la versión del curso |
| `Cannot find module` | Ejecuta `npm ci` en la carpeta cuyo `package.json` corresponde |
| Falta el ejecutable del navegador | Ejecuta `npx playwright install chromium` (`npx.cmd` en Windows) |
| Falla la descarga por red, proxy o certificado | Conserva el error; usa el taller mientras el instructor revisa la conexión |
| `EADDRINUSE` o servidor de prueba ya abierto | Detén con Ctrl+C la terminal que lo inició; evita abrir dos corridas iguales |
| IA no disponible | Cambia a guion; revisa el estado del servicio con el instructor |
| HTTP 401 en el demo publicado | Revisa el código de clase; no uses la clave del taller |
| HTTP 429 o 503 | Revisa el mensaje: límite, IA deshabilitada o no disponible; registra ambiente |
| Paso de voz no definido al correr Gherkin | Revisa si usaste el runner del Banco Demo; abre el taller y su catálogo de voz |
| El reporte no muestra tu caso | Confirma carpeta, filtro, corrida y que el caso realmente tenga implementación |

No compartas claves ni el `.env` en capturas o reportes. Para pedir ayuda basta el comando usado, la carpeta actual y el error, sin secretos.

## 11. Cómo sabes que terminaste la primera sesión

- [ ] Puedo explicar la diferencia entre Lía, el taller y el kit de transcripciones.
- [ ] Puedo abrir el taller y decir si estoy conectada o en modo local.
- [ ] Puedo escribir un escenario usando el catálogo y un CP de mi rango.
- [ ] Ejecuté la práctica de cinco pruebas y pude leer su reporte.
- [ ] Guardé el HTML, mi `.feature` y el JSON de la rama.
- [ ] Pude usar Lía manualmente y registrar esperado frente a obtenido.
- [ ] Si completamos la instalación, corrí una prueba local y abrí su reporte.
- [ ] Sé qué hacer para continuar mañana sin depender de una clave de IA.

## Referencias para continuar

- [README del agente](../../agente-voz/README.md) y [contrato de API](../../agente-voz/API.md).
- [Modelos Gherkin de Lía](../../agente-voz/especificaciones/agente-voz.feature).
- [Gherkin y BDD](../gherkin-y-bdd.md) y [ejecutor del Banco Demo](../ejecutor-gherkin.md), para distinguir los catálogos.
- [Node.js: instaladores oficiales](https://nodejs.org/en/download) y [VS Code: descargas oficiales](https://code.visualstudio.com/download).
- [Guion del instructor para la sesión](GUIA_INSTRUCTOR.md).
