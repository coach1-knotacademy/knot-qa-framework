# Preparar y presentar las pruebas del agente de voz

El objetivo de la presentación es mostrar qué regla probaste, cómo elegiste los casos y qué evidencia sostiene el resultado. Puedes escribir todos tus escenarios en Gherkin y ejecutarlos desde VS Code sin programar las pruebas en TypeScript.

El recorrido recomendado dura **8 minutos**. Instala y ensaya antes; durante la presentación ejecuta una corrida breve y abre su reporte.

## 1. Conservar tu trabajo antes de actualizar

En el [taller del equipo](https://coach1-knotacademy.github.io/knot-qa-framework/taller.html), entra desde **el mismo navegador donde trabajaste** y pulsa **Descargar mi rama**. El JSON conserva los commits del taller. Copia también el texto que tengas en el editor a un archivo `.feature`, porque puede haber cambios sin commit.

Si aparece **Subir cambios pendientes**, úsalo y comprueba el mensaje de subida. Si avisa que las historias son distintas, conserva el JSON y solicita apoyo al instructor para reunirlas. No borres los datos del navegador.

Si ya tienes una carpeta local, copia tus `.feature` y reportes a una carpeta de respaldo. El ZIP de GitHub trae el código del curso; no contiene automáticamente la rama que escribiste en el taller.

## 2. Descargar la versión actualizada

1. Abre el [repositorio del curso](https://github.com/coach1-knotacademy/knot-qa-framework) y comprueba que está seleccionada la rama **main**.
2. Pulsa **Code → Download ZIP**. También puedes usar la [descarga directa de main](https://github.com/coach1-knotacademy/knot-qa-framework/archive/refs/heads/main.zip).
3. Extrae **todo el ZIP** en una carpeta nueva. Conserva la carpeta anterior hasta terminar la comprobación. No copies únicamente `agente-voz`: necesita el catálogo que está en `laboratorio`.
4. Abre VS Code. Ve a **Archivo → Abrir área de trabajo desde archivo** y selecciona `agente-voz/agente-voz.code-workspace`, dentro de la carpeta recién extraída.

En el panel izquierdo debes ver `especificaciones`, `package.json` y `playwright.gherkin.config.ts`. La terminal de esta área de trabajo comienza dentro de `agente-voz`; **no vuelvas a escribir `cd agente-voz` si ya estás allí**.

Si ya usas Git con comodidad, también puedes actualizar tu clon con `git pull --ff-only` desde la raíz, después de guardar tus cambios. Si Git señala cambios locales o historias diferentes, conserva tu trabajo y resuélvelo con el instructor; la ruta del ZIP permite continuar sin sobrescribir la carpeta anterior.

## 3. Instalar una vez y comprobar la primera ejecución

Necesitas Node.js 22 y VS Code. Si faltan, usa los instaladores de los [sitios de Node.js](https://nodejs.org/en/download) y [VS Code](https://code.visualstudio.com/download). Después de instalar, cierra y vuelve a abrir VS Code.

Abre **Terminal → Nueva terminal** dentro del área de trabajo del agente. Ejecuta las líneas una a una.

**Windows con PowerShell:**

```powershell
node --version
npm.cmd ci
npm.cmd run gherkin -- --grep "CP-90[1-3]"
npm.cmd run reporte:gherkin
```

**macOS:**

```bash
node --version
npm ci
npm run gherkin -- --grep "CP-90[1-3]"
npm run reporte:gherkin
```

La corrida inicial de CP-901, CP-902 y CP-903 debe mostrar **3 pruebas que pasan**. El último comando abre el reporte. Deja esa terminal abierta mientras lo consultas y usa **Ctrl+C** para detener el servidor del reporte al terminar.

Estas pruebas usan la API y el núcleo de Lía **en memoria, en modo guion**. No necesitas iniciar `npm start`, descargar Chromium, crear `.env` ni disponer de una clave de IA. La primera instalación sí necesita internet.

## 4. Traer tus escenarios del taller a VS Code

Abre `especificaciones/agente-voz-llamadas.feature`. Compara sus ejemplos con el texto que respaldaste del taller. Copia tus escenarios, conserva la cabecera `# language: es` y evita duplicar los mismos casos en dos archivos de esa carpeta.

Guarda con **Ctrl+S** en Windows o **Cmd+S** en macOS. Guardar conserva el archivo; ejecutar es una acción separada.

Cada escenario necesita un objetivo claro, un ID libre entre **CP-901 y CP-949** y un esperado comprobable. `Dado` prepara la llamada; `Cuando` describe lo que sucede; `Entonces` comprueba el resultado. `Y` continúa el tipo del paso anterior.

El vocabulario ejecutable está en **Catálogo de pasos**, dentro del taller del equipo de voz. Cambia sus parámetros y combina esos pasos para crear tus casos. Si necesitas una acción nueva y aparece **paso no definido**, solicita implementar ese paso; no cambies la regla de negocio para obtener verde.

Este es el caso que permite comprobar el paso a un asesor:

```gherkin
  @CP-903
  Escenario: El cliente pide hablar con un asesor humano
    Dado una llamada nueva al cliente «C-03»
    Cuando Lia informa el monto y el contrato
    Y el cliente solicita hablar con un asesor humano
    Entonces la conversación queda escalada
    Y la llamada termina con el motivo «escalada_a_asesor»
```

El paso que informa el monto y el contrato primero verifica la identidad de C-03 con sus datos ficticios; después comprueba los datos informados por Lía. La siguiente acción envía una solicitud de asesor a esa llamada. Los `Entonces` verifican el resultado de la aplicación.

## 5. Agregar un caso propio con una técnica de diseño

Un ejemplo de **valores límite** es probar el máximo permitido de cuotas y el valor inmediatamente siguiente. Agrega este escenario debajo de los existentes, fuera de cualquier tabla anterior. Si CP-904 ya está ocupado en tu trabajo, usa otro ID libre y ajusta el filtro de ejecución.

```gherkin
  @CP-904
  Esquema del escenario: La cantidad de cuotas respeta el máximo permitido
    Dado una llamada nueva al cliente «C-01» con fecha de hoy «2026-12-01»
    Y que el cliente ya se verificó
    Cuando el cliente dice «Quiero pagar en <n> cuotas.»
    Entonces la acción de Lía es «<accion>»

    Ejemplos:
      | n | accion                |
      | 6 | confirmar_cuotas      |
      | 7 | cuotas_fuera_de_rango |
```

Explica tu elección: «La regla permite de 2 a 6 cuotas. Probé 6 porque es el máximo válido y 7 porque supera ese límite». Cada fila de Ejemplos genera una prueba independiente.

Para ejecutar los cuatro CP de la demostración, usa uno de estos comandos según tu sistema:

```powershell
# Windows
npm.cmd run gherkin -- --grep "CP-90[1-4]"
```

```bash
# macOS
npm run gherkin -- --grep "CP-90[1-4]"
```

Con los tres escenarios iniciales y las dos filas del CP-904, esta selección ejecuta **5 pruebas**. `npm run gherkin` sin filtro ejecuta todos los `.feature` de `especificaciones` y sus subcarpetas, incluidos los ejemplos del curso. Los escenarios `@ia` quedan omitidos en esa corrida de guion.

## 6. Ejecutar y leer el reporte desde VS Code

Puedes usar **Terminal → Ejecutar tarea → Voz: ejecutar Gherkin** para la carpeta completa, y luego **Voz: ver reporte Gherkin**. Para ejecutar solo los CP de tu presentación, usa el comando con filtro de la sección anterior.

Si prefieres ver el reporte dentro del editor, deja su servidor abierto, abre la paleta de comandos de VS Code y elige **Simple Browser: Show**. Pega la dirección local que imprime la terminal, por ejemplo `http://localhost:9323`. Si tu editor no muestra ese comando, abre la dirección en Edge o Chrome.

También puedes instalar la extensión recomendada **Playwright Test for VS Code**, abrir el panel **Testing** y seleccionar `playwright.gherkin.config.ts`. Los escenarios aparecen como pruebas; guarda el `.feature` para actualizar la lista. **Voz: Gherkin interactivo** abre la vista interactiva de Playwright.

En el reporte, abre un CP y muestra:

1. El nombre del escenario y el resultado de esta corrida.
2. La secuencia `Dado`, `Cuando`, `Entonces` y el paso que falló, si corresponde.
3. El adjunto **conversación y resumen**: lo que dijo y registró el agente, con los datos enmascarados.
4. El adjunto **resultado del escenario**: el detalle de los pasos y la comparación de esperado frente a obtenido cuando hay una falla.

El HTML está en `agente-voz/reportes/gherkin/` y el resultado JSON en `agente-voz/reportes/gherkin.json`. Antes de la siguiente corrida, copia **la carpeta `gherkin` completa** a tu carpeta de evidencias, con fecha y nombre del caso; después puedes comprimirla en ZIP. Enviar solo `index.html` puede perder adjuntos. Para abrir una copia guardada desde la terminal de `agente-voz`, usa `npx.cmd playwright show-report "ruta-de-tu-copia"` en Windows o `npx playwright show-report "ruta-de-tu-copia"` en macOS.

La ejecución local no sube automáticamente el `.feature`, sus commits ni el reporte al tablero del taller. Si necesitas compartir allí, lleva el texto al taller, haz commit y comprueba que la subida terminó.

## 7. Guion de presentación de ocho minutos

Adapta las frases a tus casos y resultados reales. Lleva abiertas dos ventanas: VS Code con el `.feature` y el reporte de tu última corrida.

| Tiempo | Qué mostrar | Qué puedes decir |
|---|---|---|
| 0:00–0:45 | Objetivo y regla de negocio | «Probamos que Lía gestione la llamada sin revelar información a terceros, registre el acuerdo y atienda la solicitud de un asesor». |
| 0:45–1:30 | Lista de casos y datos ficticios | «Fijamos la fecha de la llamada para repetir el resultado. Cada escenario inicia con una llamada independiente». |
| 1:30–3:00 | CP-903 en el `.feature` | «Preparamos C-03, verificamos su identidad, solicitamos un asesor y comprobamos tanto el escalamiento como el motivo de cierre». |
| 3:00–4:00 | CP-904 con Ejemplos | «Aplicamos valores límite al máximo de cuotas: 6 debe aceptarse y 7 rechazarse. Las dos filas son dos pruebas». |
| 4:00–5:00 | Terminal con la corrida filtrada | «Ahora ejecuto únicamente estos casos. El comando lee los escenarios que acabo de guardar; no estoy mostrando una ejecución anterior». |
| 5:00–6:30 | CP y adjuntos en el reporte recién generado | «Aquí está el resultado por paso. Este adjunto permite contrastar la conversación y lo registrado con el esperado». |
| 6:30–7:15 | Resultado y hallazgo, si existe | «Ejecutamos __ pruebas: __ pasaron, __ fallaron y __ quedaron omitidas. En este rojo esperábamos __ y obtuvimos __; lo clasificamos como __ porque __». |
| 7:15–8:00 | Conclusión y siguiente prueba | «Estos casos cubren __. La siguiente prueba sería __ por el riesgo __. Esta demostración ejecuta las reglas y la API en guion; la variación de IA, la interfaz y el reconocimiento de voz requieren otras pruebas». |

La cantidad de commits sirve para mostrar trazabilidad. La parte principal de la defensa es la elección del esperado y la evidencia que permite decidir si la regla se cumple.

Si la exposición solo permite **5 minutos**, muestra CP-903, una ejecución corta y su reporte; explica la técnica de valores límite sin repetir toda la instalación. La descarga y `npm ci` se hacen antes.

## 8. Cómo explicar un rojo y cómo preparar un respaldo

Si aparece un rojo real, conserva el esperado correcto. Lee la línea, el esperado y el obtenido; repite con una llamada nueva y clasifica la causa como **producto**, **caso o script**, **ambiente** o **pendiente de análisis**. Registra el hallazgo en [FICHA_RESULTADOS.md](FICHA_RESULTADOS.md).

Para enseñar que la comparación detecta diferencias, puedes hacer una demostración controlada: guarda primero el reporte correcto y cambia solo el monto esperado de CP-901 de `185000` a `185001`. Ejecuta ese CP y muestra el rojo. Di expresamente: «Introduje una expectativa incorrecta para demostrar la detección; esto no es un defecto nuevo de Lía». Restaura `185000`, guarda y vuelve a ejecutar antes de cerrar.

Si falla la red durante la exposición, la corrida de Gherkin puede funcionar con las dependencias ya instaladas; no requiere la nube. Si falla la instalación o el equipo, muestra el reporte y la captura que guardaste del ensayo e indica que corresponden a esa ejecución anterior. No los presentes como una corrida en vivo.

## 9. Qué dejar listo antes de presentar

- [ ] Carpeta actualizada y dependencias instaladas.
- [ ] `.feature` propio, guardado, con IDs claros y pasos del catálogo.
- [ ] Corrida ensayada y resultado explicado, incluidos los rojos y omitidos si los hay.
- [ ] Reporte completo y captura de respaldo guardados fuera de la carpeta que se reemplaza en cada corrida.
- [ ] Regla de negocio, técnica de diseño y esperado que puedes defender.
- [ ] VS Code y reporte abiertos; terminal ubicada en `agente-voz`.
- [ ] Si trabajaste en el taller, JSON de la rama descargado desde tu navegador.

Si `npm` no se reconoce, vuelve a abrir VS Code después de instalar Node. Si PowerShell bloquea `npm.ps1`, usa `npm.cmd`. Si falta `package.json`, comprueba la carpeta. Si un paso sale sin definir, revisa el catálogo de voz y confirma que ejecutaste `npm run gherkin` dentro de `agente-voz`. Si el reporte no muestra tu caso, guarda el archivo, revisa el filtro y ejecútalo de nuevo.
