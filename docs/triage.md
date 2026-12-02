# Triage de fallas: ¿rojo del sistema, del script o del ambiente? (S9)

Construye sobre las capas de la S3 (ver [arquitectura.md](arquitectura.md)), la configuración y los localizadores de la S6 (ver [configuracion-y-localizadores.md](configuracion-y-localizadores.md)) y el reporte de la S8 (ver [datos-y-reportes.md](datos-y-reportes.md)). Este archivo lo genera `laboratorio/generar/generar_actividades_s9.py` desde `fichas_s9.py`, la misma fuente de las actividades y del deck: si cambias algo, cámbialo allí. Los mensajes de error son los reales: se leen del reporte del triage (`npm run triage:generar`).

**Un rojo no es un bug hasta que sabes de quién es.**

Objetivo de la sesión: En grupo, diseñar 5 casos de una regla del banco, ejecutarlos y decir de cada rojo en qué caja va (sistema, script o ambiente) con su evidencia: el esperado contra el obtenido.

> Antes de abrir un bug, díganme la caja y la línea que lo prueba.

| Pieza | Dónde verla |
|---|---|
| Los 4 rojos (proyecto `triage`, solo corre si se pide) | `tests/triage-s09/` · `npx.cmd playwright test --project=triage` |
| El registro de la corrida (`test.info().attach`) | `src/soporte/registro.ts` |
| El bug conocido, registrado (la falla esperada) | `src/soporte/hallazgos.ts` |
| El `throw` de la configuración (falla de inmediato) | `src/config/ambientes.ts` |
| El reporte con los traces | [https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/index.html](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/index.html) |
| Las actividades de la clase | [https://coach1-knotacademy.github.io/knot-qa-framework/actividades-s9.html](https://coach1-knotacademy.github.io/knot-qa-framework/actividades-s9.html) |

## Triage: sistema, script o ambiente

| | |
|---|---|
| **El problema que ya sufrías a mano** | Un rojo llega al daily y cada uno culpa a otro: el desarrollador dice ambiente, infraestructura dice script, QA dice bug. Se pierde un día, y el bug real (si lo hay) sigue ahí. |
| **La idea, en una frase** | Todo rojo cae en una de **tres cajas**, y la caja se decide con **evidencia**, no con intuición: **sistema** (el esperado sale de la regla y el sistema no la cumple), **script** (la prueba está mal: localizador, `await`, dato) o **ambiente** (lo que la prueba necesita no está: una clave, un servicio, tiempo). |
| **Sus partes, en el repo** | `tests/triage-s09/` (los 4 rojos, en el proyecto `triage`, que solo corre si se pide) · `src/soporte/registro.ts` (el registro de la corrida con `test.info().attach`) · `src/soporte/hallazgos.ts` (el bug conocido, registrado) · el trace y el reporte. |
| **Sí, cuando** | Hay un rojo y alguien tiene que decidir a quién va el ticket: a desarrollo, a QA o a infraestructura. |
| **No, cuando** | Se «arregla» un rojo subiendo el *timeout*, agregando `retries` o con `test.slow()` sin saber la caja: eso lo esconde. |
| **La frase para tu líder** | Un rojo sin caja es ruido; con caja y evidencia es un reporte. El ticket lleva la caja, la línea que lo prueba y el ID del caso. |
| **Cómo pedírselo a la IA** | «Este es el mensaje de error y el último paso del trace de una prueba de Playwright: ___. ¿En qué caja va (sistema, script o ambiente)? Dame la línea exacta que lo prueba y qué evidencia falta para estar seguro. No inventes lo que no está en el texto.» |

## Las tres cajas

| La caja | Qué es | Cómo se ve el mensaje | A quién va el ticket |
|---|---|---|---|
| **Sistema** | El esperado sale de la **regla del negocio** y el sistema no la cumple. | Esperado contra obtenido de una regla: en el ejecutor, «Esperado: $1.500.000 · Obtenido: $1.480.000» (CP-106, BUG-04). | Ticket a desarrollo, con la regla y el ID del caso. |
| **Script** | La **prueba** está mal: el dato, el esperado mal copiado, un paso que no existe o el localizador. | En el ejecutor: «Esperado: Superaste el límite diario de recargas · Obtenido: … ($200.000)», o «Paso no definido». En código: `waiting for locator(...)` hasta `Test timeout of 30000ms exceeded`. | Lo arregla QA: es su caso o su código. |
| **Ambiente** | Lo que la prueba **necesita** no está: una clave, un servicio, la red o el tiempo de respuesta. | La página no carga, un `401` porque falta el código de clase o una clave, o una petición sin respuesta. | Ticket a infraestructura o al dueño del servicio, con la hora y la petición. |

## Los 4 rojos de código (repaso)

### Rojo 1 · El operador no responde y el saldo baja · caja: **sistema**

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 1500000
Received: 1480000
```

- **Cómo se provoca.** El CP-106 **sin** la marca `hallazgoEsperado`: el operador simulado no responde (número de pruebas `3000000504`).
- **La evidencia.** La **regla del negocio**: el cliente no pierde la plata. Esperado $1.500.000, obtenido $1.480.000 (por API, el saldo real). En la red, `POST recargas` responde 504: ese es el escenario del caso (el operador no responde), no la falla. La caja la decide la regla.
- **Lo que se aprende.** En la suite, el mismo caso sale como **falla esperada**: es el cuarto estado. Un bug conocido, registrado con su ID (BUG-04), que no ensucia la corrida y avisa si un día se arregla.
- **Capturas:** [1 · la acción](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo1-1-accion.png) · [2 · el error](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo1-2-error.png) · [3 · la red](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo1-3-red.png) · [el trace](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/traces/rojo1.zip) (zip, para trace.playwright.dev)

### Rojo 2 · El rediseño rompe un localizador · caja: **script**

```
Test timeout of 30000ms exceeded.

Error: locator.selectOption: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('xpath=/html/body/main/form[1]/select')
```

- **Cómo se provoca.** `REDISENO=1` cambia la pantalla y la prueba usa `PaginaRecargasHeredada`, con los localizadores de antes.
- **La evidencia.** El **trace**: `selectOption` espera un XPath que nunca aparece, hasta que vence el límite de la prueba (30 s). En la captura, la lista «Operador» está ahí, con el mismo nombre, en otro contenedor.
- **Lo que se aprende.** La escalera de la S6: rol y nombre sobreviven al rediseño; el localizador frágil, no.
- **Capturas:** [1 · la acción](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo2-1-accion.png) · [2 · el error](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo2-2-error.png) · [3 · la red](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo2-3-red.png) · [el trace](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/traces/rojo2.zip) (zip, para trace.playwright.dev)

### Rojo 3 · Falta la clave · caja: **ambiente**

```
Error: Falta CLAVE_BANCO para el ambiente qa. Defínela en la terminal: $env:CLAVE_BANCO = '...'
    at claveDelAmbiente (src/config/ambientes.ts:80:21)
    at configurarAmbiente (src/config/ambientes.ts:105:12)
    at Object.<anonymous> (src/config/entorno.ts:28:42)
    at Object.<anonymous> (playwright.config.ts:2:1)
    … (y el resto de la pila de Node)
```

- **Cómo se provoca.** Se corre contra el ambiente `qa` sin la clave en la terminal: `npm.cmd run triage:sin-clave`.
- **La evidencia.** **No hay trace**: todo cae en el segundo cero y la **consola** dice qué clave falta. Esa ausencia también es evidencia.
- **Lo que se aprende.** Fallar de inmediato (S6) y el `throw` de la configuración: falla la corrida entera, no una prueba.
- **Capturas:** [1 · la consola](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo3-1-consola.png)

### Rojo 4 · El saldo tarda más que el expect · caja: **ambiente**

```
Error: expect(locator).toHaveText(expected) failed

Locator:  locator('#saldo')
Expected: "$1.500.000"
Received: "…"
Timeout:  5000ms

Call log:
  - Expect "toHaveText" locator('#saldo') with timeout 5000ms
  - waiting for locator('#saldo')
    14 × locator resolved to <strong id="saldo" data-testid="saldo-disponible">…</strong>
       - unexpected value "…"
```

- **Cómo se provoca.** `page.route` demora el servicio de saldos 7 segundos; el `expect` espera 5.
- **La evidencia.** En la **red** del trace, la petición de saldos (`GET cuentas`) no tiene respuesta: sale cancelada, sin duración ni tamaño, y el `expect` venció a los 5 s. El servicio no respondió a tiempo. El localizador `#saldo` sí se encontró (el call log dice «14 × locator resolved»): no es del script. Con `--retries=1` y la demora solo en el primer intento, el reporte dice **1 flaky**.
- **Lo que se aprende.** Ni `test.slow()` (triplica el *timeout* de la prueba, no el del `expect`) ni subir el *timeout* lo arreglan: es un ticket al ambiente, con la hora y la petición.
- **Capturas:** [1 · la acción](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo4-1-accion.png) · [2 · el error](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo4-2-error.png) · [3 · la red](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/capturas/rojo4-3-red.png) · [el trace](https://coach1-knotacademy.github.io/knot-qa-framework/reportes/triage/traces/rojo4.zip) (zip, para trace.playwright.dev)

## Las salas de la clase (por regla, en el ejecutor)

Cada sala arranca de **su ejemplo en el ejecutor**: la fila 1 sale verde y hay **un rojo sembrado** para calentar. Lo que cuenta son **sus** filas: cada persona escribe al menos una (es su CP), una técnica por fila, y el reto de la regla.

| Sala | La regla | Arranque | El reto |
|---|---|---|---|
| 1 · Recargas | Mínimo $1.000 y máximo $100.000 · más de $50.000 pide código · límite diario $200.000 (es «más de»). | CP-140 y CP-141 (rojo sembrado: CP-141) | Hay un bug sembrado en esta regla. Pista: el celular de prueba 3000000504. |
| 2 · Transferencias y saldo | Mínimo $1.000 · el 4x1000 se cobra desde Ahorros o desde Corriente · saldo insuficiente · tope diario $1.500.000. | CP-150 a CP-152 (rojo sembrado: CP-151) | Hay bugs sembrados en esta regla. Pista: el límite exacto y la otra cuenta. |
| 3 · Ingreso y código de seguridad | Código por SMS · al tercer código equivocado se bloquea · un usuario bloqueado no entra, lo escriba como lo escriba. | CP-160 y CP-161 (rojo sembrado: CP-161) | Hay un bug sembrado en esta regla. Pista: «lo escriba como lo escriba». |
| 4 · Firma con tarjeta de coordenadas | Más de $200.000 pide una coordenada que elige el banco · valor de 3 dígitos · al tercer valor equivocado se bloquea. | CP-170 y CP-171 (rojo sembrado: CP-171) | Con la tarjeta bloqueada, ¿debería pasar una transferencia de $100.000? ¿Regla o bug? Escriban el caso y defiéndanlo. |

La línea pegable: `Sala X · ___ escenarios, ___ en verde, ___ en rojo · un rojo de nuestras filas: CP-___ · caja: ___ · evidencia: ___ (el esperado contra el obtenido)`

Salas **por regla**, de **5 personas como máximo**: cada grupo entra entero a la sala de su regla, y quien va solo completa una sala. **Corre el ejecutor y comparte pantalla** quien va primero en orden alfabético; **pega en el chat** el segundo; **cuida el reloj** el tercero.

## La tarjeta de trampas

| La trampa | Cómo se ve | El arreglo |
|---|---|---|
| El esperado escrito de memoria | «Esperado: Superaste el límite diario de recargas» · «Obtenido: … ($200.000)» | Se copia de la regla, letra por letra, con los paréntesis. |
| Una fila de otra regla en el Esquema | $1.000 en «recarga rechazada»: sale comprobante, no mensaje | Va en otro Esquema: mismos pasos, otro dato, el mismo tipo de Entonces. |
| «Ve el mensaje» cuando la operación pasa | «Obtenido: (sin mensaje: el banco aceptó la transferencia…)» | Lo que pasa se comprueba con «ve el comprobante «Transferencia exitosa»». |
| El límite «más de» | ¿Ya recargó $180.000 y recarga $20.000 supera el límite? | No: llegar justo pasa. El par es $20.000 (pasa) y $20.001 (rechaza). |
| El saldo sin valor | «y el saldo no cambia» | Con su valor: «Y su saldo de Ahorros sigue en $1.500.000». |
| El título repetido | Tres filas con el mismo título en el reporte | El dato va en el título: «…: &lt;monto&gt; (&lt;tecnica&gt;)». |
| Un dato que elige el sistema | «firma con la coordenada A4» | Lo que elige el banco no va en la tabla: el paso lo lee («firma con la coordenada que le pidió el banco»). |

## Una técnica por fila

| La técnica | Qué fila sale |
|---|---|
| límite − 1 | el valor justo antes del borde: $999 si el mínimo es $1.000 |
| límite | el borde exacto: $1.000, o $200.000 cuando la regla es «más de» |
| límite + 1 | el primero del otro lado: $100.001, $200.001 |
| partición inválida | un representante de lo que no se acepta: $150.000, letras, un celular de 6 dígitos |
| reglas cruzadas | dos reglas a la vez: ¿cuál mensaje gana? (saldo bajo y monto alto, tope y firma) |

## El mírame (en el ejecutor)

| Qué | Dónde | Qué se ve |
|---|---|---|
| El primer borrador | Ejecutor → «Sala 4 · Firma con tarjeta» → Ejecutar | El CP-171 sale rojo: «Paso no definido». La coordenada A4 la puso el tester, y la elige el banco. |
| Reescrito | «Y firma con la coordenada que le pidió el banco» → Ejecutar | Verde: el comprobante dice «Total debitado: $502.000» y Ahorros queda en $998.000. |
| Un rojo de cada caja | CP-141 (Sala 1) · CP-106 (ejemplo «S7») · la demo de voz sin código de clase | Script: el esperado mal copiado · sistema: BUG-04 · ambiente: el 401. |

## Repaso: los rojos de código, el trace y el flaky

| Qué | El comando | Qué se ve |
|---|---|---|
| Rojo 2 con su trace | `npx.cmd playwright test --project=triage -g "rojo 2"` (tarda unos 30 s) y abrir el trace | El XPath que espera y la captura donde la lista «Operador» está en otro contenedor. |
| Rojo 4 con su trace | `npx.cmd playwright test --project=triage -g "rojo 4"` | La pestaña de red: la petición de saldos sin respuesta cuando vence el `expect`. |
| El flaky | `npx.cmd playwright test --project=triage -g "flaky" --retries=1` | El reporte dice «1 flaky»: falló la primera vez y pasó al reintentar. En el repo, `retries` es 0: aquí se muestra a propósito. |

> Un reintento que pasa no es un verde: es un aviso de *flaky*. Pregunten siempre cuántas pasaron al segundo intento.

## En una línea

| La pieza | En una línea |
|---|---|
| `test.info().attach` | Pega un valor o un archivo a la prueba y el reporte lo muestra: es el **registro de la corrida** (`registrar()` en `src/soporte/registro.ts`). No es un log que se imprime: queda con la prueba. |
| `test.slow()` | Triplica el *timeout* de **la prueba**, no el del `expect`, que sigue en 5 s. Es para una prueba lenta a propósito, no para tapar un rojo. |
| `retries` | En el repo es 0. En un pipeline se usa `process.env.CI ? 2 : 0`, y cada *flaky* es una alerta con ticket, no un verde. |

## Las frases y de dónde salen

- Flaky: falló la primera vez y pasó al reintentar. (playwright.dev/docs/test-retries)
- on-first-retry graba el trace solo en el primer reintento. (playwright.dev/docs/trace-viewer)
- trace.playwright.dev carga el trace en tu navegador y no lo envía a ningún servidor. (playwright.dev/docs/trace-viewer)
- test.slow() triplica el timeout de la prueba, no el del expect. (playwright.dev/docs/test-annotations)
- El expect espera 5 segundos por defecto. (playwright.dev/docs/test-timeouts)
- attach pega un valor o un archivo a la prueba, y el reporte lo muestra. (playwright.dev/docs/api/class-testinfo)
- test.fail(): la prueba tiene que fallar; si un día pasa, avisa. (playwright.dev/docs/test-annotations)

## Tu proyecto

**Su rojo, clasificado y en su lámina**: tomen el rojo más interesante de su sala (el bug sembrado, si lo encontraron), digan su caja con su evidencia y armen la **lámina 4** con la plantilla. Pega en el chat principal: «Mi CP · falla: ___ · caja: ___ · evidencia: ___».

Si tu proyecto es otro (la voz, el móvil o tu propio caso): lleva su escenario al ejecutor o al revisor, provoca un rojo cambiando una fila y clasifícalo igual.

## Fuentes

- Playwright, «Retries» (playwright.dev/docs/test-retries): reintentos y pruebas *flaky*.
- Playwright, «Trace viewer» (playwright.dev/docs/trace-viewer): `on-first-retry` y trace.playwright.dev.
- Playwright, «Annotations» (playwright.dev/docs/test-annotations): `test.fail()` y `test.slow()`.
- Playwright, «TestInfo» (playwright.dev/docs/api/class-testinfo): `attach`.
- Playwright, «Continuous Integration» (playwright.dev/docs/ci): `retries` en CI.
- ISTQB, CTFL v4.0: defecto, falla y error; el informe de defectos.
