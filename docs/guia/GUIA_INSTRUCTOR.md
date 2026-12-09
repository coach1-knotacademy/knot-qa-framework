# Guía del instructor: acompañamiento de instalación y primera prueba

Duración máxima: **30 minutos**. Acompañamiento para que la persona participante instale el proyecto y pueda continuar con sus pruebas.

**Actualización para el trabajo local:** después de `npm ci` en `agente-voz`, abre `agente-voz.code-workspace`, ejecuta `npm run gherkin` y abre `npm run reporte:gherkin` (`npm.cmd` en Windows). La persona ya puede escribir y ejecutar sus `.feature` sin programar TypeScript, iniciar servidores ni descargar Chromium. Usa [la guía de presentación](PRESENTACION_AGENTE_VOZ.md) para este recorrido y la exposición de ocho minutos; las alternativas del taller siguen disponibles si falla la instalación.

## Resultado esperado del acompañamiento

Entregarle primero [EMPIEZA_AQUI.md](EMPIEZA_AQUI.md) y acompañarla sobre esos pasos. La guía extensa queda como referencia.

- Accesos a Lía y al taller guardados en favoritos, con su equipo y credenciales comprobados.
- Un caso Gherkin propio guardado, ejecutado y con su reporte HTML descargado.
- Una carpeta en su computador con la guía, el `.feature`, el reporte y el respaldo JSON del taller.
- Si los permisos y las descargas lo permiten: Node 22, VS Code, el proyecto descargado y Lía funcionando en `http://127.0.0.1:4310`.
- Una instrucción para retomar: abrir el proyecto en VS Code, entrar a `agente-voz` y ejecutar `npm.cmd start` en Windows o `npm start` en Mac; escribir y ejecutar sus escenarios desde el taller.

La instalación de Playwright/Chromium, las suites completas, Postman y la configuración de IA se dejan para después. El taller ya permite completar escenario → ejecución → reporte.

## Preparación antes del acompañamiento

- Confirmar Windows o macOS, permisos para instalar y espacio disponible. La guía incluye ambos sistemas.
- Abrir los enlaces de [la guía](README.md) desde el navegador de la persona participante. Durante esta preparación respondieron HTTP 200 el taller, Lía en Pages, el kit de voz y `/api/salud` en Netlify. Falta comprobar los accesos del equipo y el código de clase en su navegador; no se ejecutaron llamadas de IA.
- Confirmar acceso al **Equipo Agente de voz**, entregar su clave por el canal habitual y comprobar el indicador de conexión. La clave del taller y el código de clase de Lía son distintos.
- Abrir la rama actual y exportar un respaldo antes de usar ejemplos que comparten CP-901 a CP-903. No sustituir casos del equipo sin conservarlos.
- Tener una copia revisada del repositorio con sus archivos de bloqueo, `laboratorio/taller.html`, `agente-voz/pages/index.html`, la práctica y `voz/transcripciones.json`. No incluir `.env` ni claves del instructor. Si la copia viene de un ZIP remoto, revisar que incluya esta guía: los cambios locales aún no se publican automáticamente.
- Dejar listos los instaladores oficiales de Node 22 y VS Code para su sistema y el ZIP revisado del proyecto. Para lograr la instalación dentro de media hora, pedirle que los descargue antes. Si no están listos, usar la ruta del taller sin extender la sesión.

## Agenda sugerida

| Minutos | Actividad | Evidencia de aprendizaje |
|---|---|---|
| 0–3 | Confirmar sistema, revisar Node/VS Code y abrir sus accesos | Sabemos qué falta y el taller abre con su equipo |
| 3–12 | Instalar lo que falte, extraer el proyecto y preparar solo `agente-voz` | Node y editor listos; dependencias de Lía instaladas, si no hay bloqueos |
| 12–17 | Arrancar Lía local y probar una conversación breve | Puede abrir la aplicación y comparar un resultado con la regla |
| 17–25 | En el taller, editar un caso inicial usando el catálogo, hacer commit y ejecutar | Su escenario tiene resultado y reporte |
| 25–30 | Descargar reporte y rama, guardar su `.feature` y pedirle que explique cómo retoma | Tiene sus archivos y conoce el siguiente paso |

**Corte de tiempo:** si al minuto 12 la instalación no terminó, pasar al demo publicado o sin servidor y completar el taller. Registrar exactamente qué quedó pendiente de instalar. No prometer una instalación terminada si hay bloqueos de permisos o red; cerrar al minuto 30 con un caso ejecutado y evidencia guardada.

## Instalación mínima de esta sesión

Abrir en VS Code la carpeta extraída del proyecto y una terminal en esa raíz. Preparar únicamente Lía:

```powershell
# Windows
cd agente-voz
npm.cmd ci
npm.cmd start
```

```bash
# macOS
cd agente-voz
npm ci
npm start
```

Abrir `http://127.0.0.1:4310` y dejar la terminal abierta. Para volver a iniciar otro día, desde una terminal nueva en la raíz se repiten `cd agente-voz` y el comando `start`; no se repite `npm ci` cada vez.

No instalar las dependencias de la raíz ni descargar Chromium durante este apoyo. No se necesitan para arrancar la aplicación y ejecutar Gherkin en el taller. Usar un solo caso inicial, con respaldo previo del trabajo del equipo; la práctica completa de cinco pruebas queda como material posterior.

## Cómo enseñar sin convertirlo en una clase de programación

Pide que la persona participante maneje el teclado y explique lo que espera antes de ejecutar. Una instrucción por vez y un punto de control por etapa. Presenta `package.json` como el menú de comandos y la terminal como el lugar desde el que los pide. Repite siempre desde qué carpeta se ejecuta cada comando.

El criterio de éxito es que pueda repetir el recorrido. No hace falta que escriba clases, configure proveedores de IA o aprenda Git por terminal durante esta sesión.

## Demostración opcional para otra práctica

Después de guardar la primera corrida correcta, en una copia de la práctica cambia **solo el monto esperado** del CP-901, de `185000` a `185001`. Haz commit con un mensaje que indique que es una demostración controlada.

Antes de correr, pregúntale qué debería pasar. El catálogo reconocerá el paso, la llamada conservará 185000 y la comparación quedará roja. Pídele que lea esperado y obtenido y consulte la regla: es un error intencional del caso, no un defecto nuevo de Lía. Restaura el esperado correcto y vuelve a ejecutar. Conserva ambas versiones para enseñar el diff.

Para un defecto real o sembrado, mantén el esperado correcto y exige evidencia reproducible. No uses «cambiar el Entonces» como solución a un bug. Tampoco confundas comprobar que un detector se puso rojo con comprobar que el producto cumple su regla.

## Qué sí y qué no demuestra cada recorrido

| Recorrido | Evidencia que aporta |
|---|---|
| Taller de voz | Los escenarios del catálogo corren contra el núcleo de Lía en memoria, modo guion; se guardan versiones y reportes |
| Lía manual local o publicada | Comportamiento observado en esa aplicación, en ese ambiente y modo |
| `npm run gherkin` en `agente-voz` | Lee los `.feature` de especificaciones y ejecuta sus escenarios con el catálogo de voz; genera reporte y adjuntos |
| `npm test` en `agente-voz` | Las otras pruebas implementadas en `.spec.ts`; tiene su configuración propia |
| Kit `tests/voz/` | Oráculo sobre transcripciones; por defecto no transcribe audio nuevo ni evalúa telefonía |
| GitHub Actions de la raíz | Solo lo que realmente ejecuta su workflow; no asumir cobertura de una suite anidada por ver el pipeline verde |

La nube es útil para empezar y compartir la rama, pero el pipeline de voz del taller corre en el navegador. Comprobar el indicador de conexión y el mensaje de subida, y exportar rama y reporte. Si usa modo local, preservar el navegador y descargar un respaldo.

Hay documentación anterior que dice que no se ha desplegado nada o que todo queda solo en `localStorage`; el código actual incluye conexión al servidor y alternativa local. Para la sesión, usar el estado visible del taller y no dar por hecho que está sincronizado.

## Tarea posterior

Agregar **un caso propio** con un ID libre entre CP-901 y CP-949 y usando las frases del catálogo. Guardar `.feature`, reporte y respaldo de la rama. Si encuentra un rojo, registrar esperado frente a obtenido. La práctica completa y las suites locales quedan disponibles en la guía para cuando las necesite.

Para IA, proponer después una regla que deba cumplirse siempre, repetir varias llamadas y separar respuestas de IA de caídas al guion. Las claves y los costos los administra el instructor.

## Verificación de este material

El 4 de diciembre de 2026 se comprobó la práctica con el mismo catálogo de voz que utiliza el taller: cinco pruebas en verde, sin errores de estructura ni de rango de IDs. Al cambiar el monto esperado a 185001, quedó una sola prueba roja, como indica la demostración. También pasaron las dos pruebas de API filtradas por CP-334 y la prueba de transcripción CP-301. Se verificaron los enlaces internos de esta guía.

Estas comprobaciones se hicieron en el equipo de preparación, con dependencias ya instaladas. No sustituyen validar una instalación limpia en el computador de la persona participante ni una sesión autenticada en el taller publicado.
