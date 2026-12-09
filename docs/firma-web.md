# Proyecto final · Ruta crítica de transferencias con firma por coordenadas (canal web)

Esta es la guía del equipo **Firma por coordenadas**.

Lo que se prueba es un flujo que existe en cualquier banca web: el cliente transfiere un monto alto y el banco le pide **una coordenada de su tarjeta**. Por ejemplo: «Escribe el valor de la casilla C5». Sin ese valor, la plata no sale.

Lo construimos en el **Banco Demo**, el banco de práctica del curso. **No es el sistema de un banco real ni lo imita.** Es un gemelo del flujo, para que el Gherkin del equipo **se ejecute de verdad**. Algunas reglas son supuestos del Banco Demo. En la presentación se dicen así: «en el Banco Demo, la regla es…».

## 1. ¿Por qué esta es la «ruta crítica»?

Una ruta crítica es el camino que, si se rompe, **para el negocio o deja expuesto al cliente**. Aquí hay dos riesgos, y los dos son graves:

| Si falla… | Qué pasa |
|---|---|
| La firma rechaza al cliente que escribe bien | El cliente no puede mover su plata: llamada a la línea, queja, cliente perdido |
| La firma deja pasar a quien no tiene la tarjeta | Fraude: basta con robar el usuario y la clave para vaciar la cuenta |

Por eso la ruta crítica se prueba **completa y por la pantalla**: ingreso, transferencia, coordenada, firma, comprobante y saldo final. Las variantes de la regla (valor equivocado, formato, bloqueo y umbral) se prueban aparte, más rápido.

## 2. Las reglas del Banco Demo

| Regla | Detalle |
|---|---|
| Quién firma | Solo el cliente que tiene activa la **firma con tarjeta**. Se activa en el menú **Pruebas**, una vez por sesión |
| Cuándo se pide | En toda transferencia de **más de $200.000**. $200.000 justos no la piden; $200.001 sí |
| Qué coordenada | **La elige el banco** en cada transferencia, de A1 a H8. No la elige el tester ni va en la tabla de datos |
| El valor | Tiene **3 dígitos**. Un valor con otro formato no cuenta como intento |
| El bloqueo | Al **tercer valor equivocado**, la tarjeta queda bloqueada. Ni el valor correcto la desbloquea |
| El saldo | No se mueve hasta firmar. Las reglas de siempre (mínimo, máximo, 4x1000, saldo y tope diario) se revisan antes de la firma |

Los mensajes exactos son:
- «Coordenada incorrecta»
- «El valor de la coordenada tiene 3 dígitos»
- «Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención»

## 3. Probarlo a mano, sin instalar nada

1. Abre el [Banco Demo en línea](https://coach1-knotacademy.github.io/knot-qa-framework/banco/index.html) y entra con **ana / Clave123**. El código de seguridad está en el «Buzón de SMS (pruebas)».
2. En el menú **Pruebas**, pulsa **«Activar la firma con tarjeta»**. Después pulsa **«Ver mi tarjeta de coordenadas»**: es la tarjeta de práctica de Ana. Ábrela en otra pestaña, como el cliente que tiene la tarjeta en la mano.
3. En **Transferir**, envía $500.000 desde Ahorros a la cuenta 2000000001.
4. El banco muestra **«Firma con tu tarjeta de coordenadas»** y la casilla que pide, por ejemplo «E2». Busca ese valor en la tarjeta y pulsa **Firmar**.
5. Sale el comprobante: monto $500.000, 4x1000 $2.000, **total debitado $502.000**. En Inicio, Ahorros queda en **$998.000**.

Para empezar de cero, inicia sesión otra vez. Cada sesión arranca con los saldos de partida y **sin la firma activa**: hay que activarla de nuevo en Pruebas.

## 4. Los ejemplos trabajados (CP-861 a CP-864)

El archivo es [`especificaciones/firma-web-ruta-critica.feature`](../especificaciones/firma-web-ruta-critica.feature).

| CP | Qué prueba | Técnica |
|---|---|---|
| CP-861 `@ruta-critica` | Transfiere $500.000, firma con la coordenada correcta y recibe el comprobante. El saldo queda en $998.000 | El camino feliz, de punta a punta |
| CP-862 | Un valor equivocado y un valor de 2 dígitos se rechazan, y el saldo **sigue igual** | Partición inválida (dos clases distintas) |
| CP-863 | 3 valores equivocados bloquean la tarjeta, y después ni el correcto pasa | Transición de estado |
| CP-864 | $200.000 justos no piden coordenada | Valor límite |

**Sus casos van del CP-865 al CP-879**, en el mismo archivo o en uno nuevo dentro de `especificaciones/`.

## 5. Un mismo `.feature`, dos formas de ejecutarlo

| Forma | Comando | Qué ejercita |
|---|---|---|
| Por API, con el catálogo de pasos | `npm.cmd run gherkin` (o en el taller, como Equipo 6) | La regla del banco, rápido |
| Por la pantalla, con Playwright | `npm.cmd run firma-web` | Lo que ve el cliente: el panel de firma, los mensajes y el comprobante |

```powershell
git pull --no-rebase --no-edit
npm.cmd run firma-web                                   # los 5 casos por la pantalla
npx.cmd playwright test --project=firma-web --headed    # para verlo en el navegador
npx.cmd playwright test --project=firma-web --grep "@ruta-critica"
npm.cmd run reporte                                     # el reporte con un paso por línea del Gherkin
```

El código usa las mismas capas del framework de la S3:

| Capa | Archivo | Qué aporta |
|---|---|---|
| Página | `src/paginas/PaginaTransferir.ts` | El panel de firma: `coordenadaQuePideElBanco()` y `firmar(valor)` |
| Página | `src/paginas/PaginaPruebas.ts` | `activarFirma()` y `valorDe('C5')`: lee la tarjeta de práctica |
| Flujo | `src/flujos/sesion.ts` | `iniciarSesionPorUi` (el CP-861 entra como el cliente) y `abrirConSesion` (los demás entran por API) |
| API | `src/api/ClienteBanco.ts` | `activarFirma()` y `tarjeta()`, para preparar datos sin pasar por la pantalla |
| Prueba | `tests/firma-web/ruta-critica.spec.ts` | Cada `test.step` es una línea del Gherkin |

¿Por qué solo el CP-861 hace el ingreso por la pantalla? El ingreso **no es lo que prueban** los demás casos. Repetirlo hace la suite más lenta y más frágil, y un fallo del ingreso pintaría de rojo casos que no tienen nada que ver con la firma.

## 6. Preguntas para diseñar sus casos

- **¿Qué pasa en $200.001?** El CP-864 prueba $200.000. ¿Qué técnica completa ese borde?
- **¿«12», «1234», «abc» y «» son la misma clase?** ¿Cuentan como intento? La regla dice que no: ¿cómo lo demuestran?
- **¿Dos equivocados y después el correcto?** ¿La transferencia pasa? ¿El contador vuelve a cero?
- **¿La firma revisa el saldo?** ¿Qué pasa si el monto más el 4x1000 no alcanza, o si la transferencia supera el tope diario?
- **¿Desde Corriente funciona igual?** ¿Y el 4x1000?
- **Con la tarjeta bloqueada, ¿una transferencia de $100.000 debería pasar?** ¿Es regla o es bug? Si la regla no lo dice, se escribe como **pregunta para negocio**, con su evidencia.

Como todo el Banco Demo, puede tener **defectos sembrados**. Un rojo solo es hallazgo si la regla les da la razón y lo defienden con evidencia: el esperado, lo obtenido y el paso para reproducirlo.
