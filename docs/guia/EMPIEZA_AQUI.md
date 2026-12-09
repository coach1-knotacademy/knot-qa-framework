# Guía de instalación para pruebas del agente de voz

Esta es la guía corta para dejar el proyecto en tu computador y hacer tu primera prueba. Sigue los pasos en orden. Solo necesitas conexión a internet para descargar e instalar.

Para actualizar una instalación y preparar la exposición, sigue [el recorrido local y el guion de presentación](PRESENTACION_AGENTE_VOZ.md).

## 1. Instala dos programas

- **Node.js:** entra a https://nodejs.org/en/download y selecciona la versión **22.x** para tu sistema. Descarga el instalador y sigue sus pasos, dejando las opciones normales, incluido npm.
- **Visual Studio Code:** entra a https://code.visualstudio.com/download e instala la versión de tu sistema. En Windows puedes elegir **User Installer**.

Si ya tienes estos programas, revísalos con el instructor antes de volver a instalarlos. Cierra y vuelve a abrir VS Code después de instalar Node.

## 2. Descarga el proyecto

1. Abre https://github.com/coach1-knotacademy/knot-qa-framework.
2. Pulsa **Code → Download ZIP**.
3. En la carpeta Descargas, extrae el ZIP completo. En Windows: clic derecho → **Extraer todo**. Guárdalo fuera de OneDrive, por ejemplo en una carpeta `QA` dentro de tu carpeta de usuario.
4. En VS Code pulsa **Archivo → Abrir carpeta** y selecciona la carpeta extraída que contiene `agente-voz` y `package.json`. Puede llamarse `knot-qa-framework-main`.

**Comprueba:** en el panel izquierdo de VS Code ves la carpeta `agente-voz`. No debes estar trabajando dentro del archivo ZIP.

## 3. Instala lo que necesita Lía

En VS Code pulsa **Terminal → Nueva terminal**. Copia una línea, pulsa Enter y espera a que termine antes de seguir.

**Si usas Windows:**

```powershell
cd agente-voz
npm.cmd ci
```

**Si usas Mac:**

```bash
cd agente-voz
npm ci
```

Verás mensajes mientras se descargan los componentes. Terminó cuando reaparece la línea donde puedes escribir comandos, sin un error que detenga la instalación.

Este paso se hace la primera vez. No necesitas instalar por separado Playwright ni descargar Chromium para abrir Lía y usar el taller de esta guía.

## 4. Abre Lía en tu computador

En **esa misma terminal**, escribe:

```powershell
# Windows
npm.cmd start
```

```bash
# Mac
npm start
```

Abre tu navegador y entra a **http://127.0.0.1:4310**.

**Listo:** debe aparecer la página de Lía. Deja la terminal abierta mientras la usas. Si quieres detenerla, pulsa **Ctrl+C** en la terminal.

Para comprobar que funciona, elige **modo guion**, inicia una llamada y usa **Avanzar** con el cliente simulado. Observa la conversación y el resumen. Todos los datos son ficticios; no escribas datos personales reales.

## 5. Escribe tu Gherkin y descarga un reporte

Puedes ejecutar tus propios `.feature` desde VS Code. En **Archivo → Abrir área de trabajo desde archivo**, selecciona `agente-voz/agente-voz.code-workspace`. Edita `especificaciones/agente-voz-llamadas.feature`, guarda el archivo y, en una terminal ubicada en `agente-voz`, ejecuta:

```powershell
# Windows
npm.cmd run gherkin -- --grep "CP-90[1-3]"
npm.cmd run reporte:gherkin
```

```bash
# Mac
npm run gherkin -- --grep "CP-90[1-3]"
npm run reporte:gherkin
```

También están las tareas **Voz: ejecutar Gherkin** y **Voz: ver reporte Gherkin** en **Terminal → Ejecutar tarea**. La primera ejecuta todos los `.feature` de la carpeta de especificaciones. No necesitas iniciar Lía manualmente para esta corrida de guion. El reporte muestra los pasos y adjunta la conversación y el resumen. Conserva la carpeta completa `reportes/gherkin` antes de volver a ejecutar. Detén el servidor del reporte con Ctrl+C al terminar.

**Si prefieres trabajar sin instalar**, el taller también ejecuta los pasos de voz:

1. Abre https://coach1-knotacademy.github.io/knot-qa-framework/taller.html.
2. Selecciona **Equipo Agente de voz**. El instructor te entrega la clave.
3. Abre **Catálogo de pasos**: allí están las frases que puedes usar en tus escenarios.
4. Conserva el trabajo que ya exista: pulsa **Descargar mi rama** antes de cambiarlo. Para comenzar, trabaja con el instructor sobre un solo caso inicial. También tienes el archivo `primera-practica.feature` con ejemplos.
5. Escribe o modifica el caso en el **editor del taller**. Usa un ID libre entre **CP-901 y CP-949**.
6. Escribe tu nombre y un mensaje que explique el cambio. Pulsa **Hacer commit**.
7. Espera a que termine el pipeline y abre **Reporte**. Lee el resultado del caso y sus pasos.
8. Pulsa **Descargar reporte** y **Descargar mi rama**. Guarda también una copia de tu texto con extensión `.feature`.

**Dónde queda cada cosa:** en VS Code guardas el `.feature` y lo ejecutas con `npm run gherkin`; su reporte queda en tu computador. En el taller se guardan la rama y sus ejecuciones, y hay que comprobar la subida para compartirlas. Ninguna de esas rutas sube automáticamente el trabajo de la otra. Ambas prueban el núcleo y la API de Lía en memoria, en modo guion.

Revisa el indicador del taller: **«conectado · rama compartida»** permite compartir la rama con el equipo. **«modo local · solo este navegador»** significa que debes conservar ese navegador y descargar el respaldo. Un caso rojo requiere comparar esperado y obtenido; no cambies el esperado solo para obtener verde.

## 6. Deja todo guardado para continuar sola

Crea una carpeta llamada **Mis pruebas de voz** y guarda:

- Esta guía.
- Tu archivo `.feature`.
- El reporte `.html` descargado del taller.
- El respaldo de la rama `.json`.
- Tu ficha de resultados, si necesitas registrar un hallazgo (`FICHA_RESULTADOS.md`).

Guarda el enlace del taller en favoritos.

**Otro día, para volver a abrir Lía:** abre la misma carpeta del proyecto en VS Code → **Terminal → Nueva terminal** → ejecuta `cd agente-voz` y después `npm.cmd start` en Windows o `npm start` en Mac. Abre http://127.0.0.1:4310. No necesitas reinstalar los componentes cada vez.

## Si te aparece un problema

| Problema | Qué hacer |
|---|---|
| No reconoce `npm` o `node` | Cierra y vuelve a abrir VS Code. Si continúa, revisa la instalación de Node con el instructor |
| PowerShell bloquea un script | Usa `npm.cmd`, tal como está en esta guía |
| No encuentra `package.json` | Revisa la carpeta: abre la raíz del proyecto en VS Code y entra una sola vez a `agente-voz` |
| El puerto ya está ocupado | Revisa si Lía sigue abierta en otra terminal; usa esa instancia o detén la anterior con Ctrl+C |
| La instalación no descarga o termina con error | Guarda una captura del error y pide apoyo; mientras tanto usa https://coach1-knotacademy.github.io/knot-qa-framework/agente-voz.html y el taller |
| No está disponible el modo IA | Usa **guion**; no necesitas claves de IA para esta práctica |

La instalación manual está terminada cuando puedes abrir Lía en `127.0.0.1:4310`. El recorrido de pruebas está terminado cuando ejecutaste tu caso desde VS Code o en el taller, leíste el resultado y guardaste su reporte.
