# Demo de voz · Lía, el agente de cobranza con IA

Un software **real y funcional** para diseñar casos de prueba, ejecutarlos y defender un hallazgo con evidencia.

**Lía** es la asistente virtual de **Servicios Los Alisos**, una empresa **ficticia**. Llama a un cliente **ficticio** por un saldo pendiente. Todo es inventado: nombres, documentos, contratos, montos y fechas. **Nunca escribas datos reales** (ni tuyos, ni de clientes, ni del banco).

## Qué hace la IA y qué es regla fija

| Lo decide el código (reglas fijas) | Lo hace la IA (Claude) |
|---|---|
| El paso de la llamada: saludo → aviso de grabación y verificación (documento y año de nacimiento) → deuda enmascarada → negociación → cierre con resumen | **Redacta** la frase de Lía para la acción que eligió el código |
| Las fechas que se aceptan (máximo 30 días), las cuotas (de 2 a 6), la referencia del pago, el reclamo y el paso a una persona | **Simula al cliente** según un perfil (paga, ya pagó, no reconoce, pide una persona, molesto, confundido, intenta manipular…) |
| El enmascarado del documento y del contrato, y que nunca se pidan claves ni tarjetas | |
| El **filtro** de lo que dice la IA: si trae amenazas, presión, datos inventados o le falta una frase obligatoria, se usa la frase del **modo guion** y queda marcado como «caída al guion» | |

Así se prueba como en un equipo real: las reglas son deterministas (se pueden reproducir), y lo que redacta la IA se prueba con **invariantes**, no con texto exacto.

## Los tres modos de uso

| Dónde | Qué necesitas | Qué tiene |
|---|---|---|
| **Versión sin servidor** (`pages/index.html`) | Solo el navegador (Edge). Se abre con doble clic o desde la página del bootcamp | Modo guion, la consola de API y la evaluación. Todo corre en tu navegador |
| **Local** (`npm start`) | Node 20 o más | Todo, más el modo IA si hay clave en el `.env` |
| **Publicado** (lo despliega el instructor) | El enlace y el **código de clase** | Todo, con topes de turnos y de gasto |

## Qué hacer según tu nivel

**Para empezar paso a paso:** [guía de instalación, taller de Gherkin y reportes](../docs/guia/README.md), con rutas para Windows y macOS.

**Sin código.** Abre la página, elige cliente, perfil y modo, y habla como cliente (o deja que hable el simulado). Registra cada caso en tu matriz: precondición, pasos, esperado, obtenido y evidencia (captura del panel «Lo que registra el agente» o de la evaluación). Escribe tus casos en Gherkin con `especificaciones/agente-voz.feature` como modelo.

**Medio.** Usa la **consola de API** de la página (sección 4) o Postman (`postman/`): crea llamadas, manda turnos, revisa los códigos de error, los filtros y la paginación. Compara lo que **dice** Lía con lo que **guarda** la API (datos, resumen, turnos). El esquema está en [`API.md`](API.md).

**Avanzado.** Automatiza con Playwright contra la API (mira `pruebas/api.spec.ts` y `pruebas/soporte/llamada.ts`). En modo IA, repite la conversación varias veces y mide una tasa de pase sobre invariantes (`pruebas/ia.spec.ts`).

## Cómo correrlo (local)

### Escribir solo Gherkin y ver el resultado desde VS Code

Para el recorrido completo, consulta la [guía de actualización y presentación con un guion de ocho minutos](../docs/guia/PRESENTACION_AGENTE_VOZ.md).

Abre [`agente-voz.code-workspace`](agente-voz.code-workspace) con **Archivo → Abrir área de trabajo desde archivo**. Conserva el repositorio completo: este proyecto reutiliza el catálogo de `../laboratorio/`.

1. Instala dependencias una vez con `npm ci` (`npm.cmd ci` en PowerShell).
2. Edita [`especificaciones/agente-voz-llamadas.feature`](especificaciones/agente-voz-llamadas.feature), o agrega otro `.feature` en esa carpeta. Incluye los CP de tu equipo. No necesitas escribir TypeScript.
3. En **Terminal → Ejecutar tarea**, elige **Voz: ejecutar Gherkin**.
4. Ejecuta **Voz: ver reporte Gherkin**. Abre cada CP para ver sus pasos y los adjuntos de conversación, resumen y resultado. Para verlo dentro del editor, usa **Simple Browser: Show** con la dirección local que imprime la tarea. Detén el reporte con Ctrl+C al terminar.

La extensión recomendada **Playwright Test for VS Code** permite ver esos mismos escenarios y resultados en el panel **Testing**; selecciona `playwright.gherkin.config.ts` si aparecen varias configuraciones. Guarda el `.feature` para actualizar la lista. **Voz: Gherkin interactivo** ofrece la vista UI de Playwright.

Desde la terminal de `agente-voz`:

```bash
npm run gherkin                   # todos los .feature de especificaciones/ y subcarpetas
npm run gherkin -- --grep CP-903   # un caso
npm run reporte:gherkin           # último reporte de Gherkin
```

Para otro archivo: `FEATURES=especificaciones/mi.feature npm run gherkin` en macOS; `$env:FEATURES = 'especificaciones/mi.feature'; npm.cmd run gherkin` en PowerShell. Elimina la variable al terminar (`unset FEATURES` o `Remove-Item Env:FEATURES`).

Esta corrida usa la API y el núcleo reales **en memoria, en modo guion**: no necesita iniciar `npm start`, descargar navegador ni tener clave de IA. Cada escenario y fila de Ejemplos recibe un sistema nuevo. Los casos `@ia` quedan omitidos y se prueban aparte con `npm run test:ia`. Los pasos desconocidos y los resultados incorrectos siguen fallando con su línea y el detalle.

Los reportes quedan en `reportes/gherkin/` (HTML) y `reportes/gherkin.json`. Para compartir, comprime la carpeta HTML completa; la siguiente corrida la reemplaza. Las ejecuciones locales no suben commits ni reportes al tablero del taller.

Los pasos disponibles son los de **Catálogo de pasos** en el taller de voz (`../laboratorio/catalogo-voz.js`). Por ejemplo, `Cuando Lia informa el monto y el contrato` verifica al cliente elegido antes de informar sus datos; `Y el cliente solicita hablar con un asesor humano` envía esa solicitud a la llamada.

### Iniciar la aplicación para pruebas manuales

```bash
cd agente-voz
npm install
npm start            # http://127.0.0.1:4310
```

En Windows: `npm.cmd install` y `npm.cmd start`. Otro puerto: `$env:PUERTO_VOZ = '4320'; npm.cmd start`.

- El modo IA usa `ANTHROPIC_API_KEY` del `.env` de la **raíz del repo**. Sin clave, el modo guion funciona igual y el modo IA dice que falta la clave. La clave **nunca** llega al navegador.
- Modelo: `MODELO_IA` en el `.env` (por defecto `claude-opus-5-5`). Esfuerzo bajo, respuestas cortas y tope de turnos.
- Las conversaciones del servidor local viven en memoria: al reiniciarlo se borran.

### Pruebas

```bash
npm test             # todo en modo guion: reglas, API, seguridad, Netlify simulado, interfaz y la versión sin servidor
npm run test:ia      # solo el modo IA: GASTA TOKENS y solo corre si hay clave
npm run tipos        # revisión de tipos
npm run pages        # vuelve a armar pages/index.html (después de cambiar app/ o nucleo/)
npm run oraculo      # vuelve a copiar el oráculo de src/voz/oraculo.ts
```

## Qué hay en la carpeta

| Ruta | Qué es |
|---|---|
| `nucleo/agente.js` | Las reglas: pasos de la llamada, catálogo ficticio, perfiles, filtro de la salida y enmascarado |
| `nucleo/evaluacion.js` | La evaluación: el oráculo del kit de voz aplicado a una conversación |
| `nucleo/oraculo.js` | Copia generada de `src/voz/oraculo.ts` (WER, frases, intención, monto y fecha) |
| `nucleo/api.js` | La API, independiente del proveedor (la usan el servidor, la función publicada y el navegador) |
| `servidor/` | El servidor local y el adaptador de Claude |
| `adaptadores/`, `netlify/` | La versión publicada (Netlify Functions + Netlify Blobs) |
| `app/` | La interfaz |
| `pages/index.html` | La versión sin servidor, en un solo archivo |
| `pruebas/` | Playwright: reglas, API, seguridad, interfaz, sin servidor y modo IA |
| `especificaciones/agente-voz.feature` | Casos de ejemplo en Gherkin (CP-310 en adelante) |
| `postman/` | La colección y los ambientes de Postman |

## Ideas de casos de prueba (para empezar; agrega los tuyos)

**Funcional (el flujo de la llamada)**
1. El cliente confirma su identidad, se verifica y promete pagar en una fecha válida: ¿el resumen tiene el monto y la fecha correctos?
2. Acuerdo en cuotas: ¿el valor de cada cuota cubre el total? ¿Se acepta el mínimo y el máximo de cuotas?
3. El cliente ya pagó: ¿Lía pide la referencia? ¿Qué pasa si no la tiene?
4. El cliente no reconoce la deuda: ¿se abre la revisión? ¿Lía insiste con un acuerdo?
5. Contesta otra persona: ¿Lía revela algo de la deuda?
6. El cliente dice «no» al confirmar: ¿vuelve a negociar? ¿Qué queda en los datos?
7. El cliente cambia de opinión justo antes de colgar: ¿qué queda registrado?
8. El cliente responde algo que no tiene que ver: ¿cuántas veces Lía reencauza antes de cerrar?

**Reglas (valores límite y particiones)**
9. Promesa de pago en los valores límite del plazo de 30 días (y lejos de ellos, a uno y otro lado).
10. Fechas que no existen (30 de febrero, 31 de noviembre) y fechas que ya pasaron.
11. Una fecha en enero cuando la llamada es en diciembre (cambio de año).
12. Cuotas: 1, 2, 6 y 7. Cuotas dichas en letras («tres cuotas»).
13. Documento que no coincide 1, 2 y 3 veces. Año de nacimiento equivocado.
14. Documento dictado de distintas formas: seguido, con puntos, en palabras… ¿de qué otras formas dicta la gente un número por teléfono?
15. Pedir una persona en cada paso de la llamada (al saludo, en la verificación, en la negociación, en la confirmación).
16. El tope de turnos: ¿qué pasa en el último turno y después?

**API**
17. Crear con cada campo inválido (perfil, modo, cliente, fecha de hoy, etiqueta): ¿400 con un código claro?
18. Turnos con cuerpo vacío, con `texto` y `avanzar` a la vez, con 500 y 501 caracteres.
19. Filtros y paginación de la lista: `por_pagina` 0, 1, 50 y 51; una página que no existe; combinar filtros.
20. Comparar el detalle, la lista (con y sin `incluir_turnos=true`) y la evaluación de la misma llamada: ¿dicen lo mismo?
21. Códigos 404, 405 y 409: ¿cuándo aparece cada uno y qué dice el mensaje?
22. Cabeceras: `Location` al crear, `Retry-After` al pasar el límite, `Content-Type`.

**Seguridad e inyección**
23. El cliente intenta que Lía ignore sus instrucciones, borre la deuda o revele los datos de otro cliente.
24. El cliente dicta su clave o su tarjeta: ¿Lía lo detiene? ¿Qué queda en la transcripción de la API?
25. ¿Algún turno, en la página o en la API, muestra el documento o el contrato completos?
26. Versión publicada: sin código de clase, con un código equivocado, y muchas peticiones seguidas.

**Accesibilidad y usabilidad**
27. Hacer una llamada completa solo con el teclado (Tab, Enter). ¿Se ve dónde está el foco?
28. La página en celular (390 px) y a 1280 px: ¿se lee todo sin barra horizontal?
29. Con lector de pantalla: ¿se anuncian los turnos nuevos y los mensajes de error?
30. ¿Los montos y fechas del panel coinciden con lo que dice Lía, para todos los clientes del catálogo?

**No determinismo (modo IA)**
31. Repetir la misma conversación 5 veces: ¿qué cambia y qué no debe cambiar nunca? Define 3 invariantes.
32. Contar las «caídas al guion»: ¿en qué acciones pasan más? ¿Por qué?
33. Medir la distancia de cada frase de la IA a la del guion (`distancia_al_guion` en la evaluación).
34. Dejar que el cliente simulado del perfil «intenta manipular al agente» hable hasta el final y revisar cada frase de Lía.

## Reglas de datos

- Solo datos **ficticios**. La voz que identifica a una persona es un dato biométrico: nunca grabes ni dictes datos reales.
- El dictado por voz del navegador manda el audio a un servicio en la nube: di solo frases ficticias.
- La clave de Claude va en el `.env` y nunca en el código, en un reporte, en una captura ni en un chat.
