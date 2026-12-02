# Ejecutor de Gherkin: escribir el escenario y ejecutarlo sin código

La persona escribe el escenario en Gherkin, en español, y lo **ejecuta sin escribir código**. El código vive del lado del curso, en un **catálogo cerrado y visible de pasos** (`laboratorio/catalogo-pasos.js`). Es lo que en Cucumber se llama *step definitions*: cada paso tiene un patrón con parámetros, una descripción, un ejemplo y su implementación.

El mismo catálogo lo usan dos ejecutores:

| Quién | Dónde corre | Contra qué |
|---|---|---|
| Participante (sin Node) | `ejecutor-gherkin.html` en Pages, o `ejecutor_gherkin.html` con doble clic en Edge | La versión en línea del Banco Demo, dentro de la página, con un **banco nuevo en memoria por escenario** |
| Instructor | `npm.cmd run gherkin` (Playwright) | El Banco Demo local (`banco-demo/server.js`), por API con `ClienteBanco` |

Los dos dan el mismo resultado con el mismo `.feature`.

## Participante: 3 pasos, sin instalar nada

1. **Abre el ejecutor** (el enlace de Pages o el archivo `ejecutor_gherkin.html` que llega por el chat) y **pega tu `.feature`**. También puedes elegir un ejemplo: las 5 salas de la S8, los CP de la S7 o las reglas nuevas.
2. **Revisar**: es el revisor de siempre (el de las actividades de la S7 y la S8). Dice si falta el ID, el Dado, el Cuando, el Entonces o las filas de «Ejemplos».
3. **Ejecutar**: cada escenario, y cada fila de «Ejemplos», corre contra el Banco Demo. Sale paso a paso en verde o en rojo, con **el esperado contra lo obtenido**, y el total arriba («6 escenarios, 5 en verde, 1 en rojo»). Después usas **Copiar el reporte** (Markdown, para pegar en Trello o Jira) o **Descargar JSON**.

Qué hay que saber:
- Si un paso no está en el catálogo, sale **«Paso no definido»** con el paso más parecido. La pestaña **Catálogo de pasos** los muestra todos, cada uno con su ejemplo y un botón **Insertar**.
- **«Y» y «Pero»** toman el tipo del paso de arriba.
- Cada escenario arranca con un **banco nuevo**: Ahorros en $1.500.000 y Corriente en $250.000. No ve lo que hizo otro escenario ni lo que hiciste en el Banco Demo en línea. Tampoco lo cambia: nada se guarda en el `localStorage` del banco.
- El **CP-106 sale rojo, y eso es lo correcto**: es el BUG-04 sembrado. Si el operador no responde, el banco igual descuenta el saldo. Es un rojo del sistema: el esperado sale de la regla del negocio.

## Instructor: el comando

```powershell
npm.cmd run gherkin                    # los .feature de especificaciones/ (los Banco Demo)
$env:FEATURES = 'laboratorio/generar/s07_solucion/especificaciones,laboratorio/generar/s08_solucion/especificaciones'
npm.cmd run gherkin                    # las soluciones de la S7 y la S8
Remove-Item Env:FEATURES
npm.cmd run reporte                    # el reporte HTML: un test por escenario o fila, un test.step por paso
```

- `FEATURES` acepta uno o varios archivos o carpetas, separados por coma, con la ruta desde la raíz del repo.
- Cada escenario o fila es un `test()` con **título único** (el dato de la fila va en el título) y su **`@CP-xxx` como etiqueta**: `npx.cmd playwright test --project=gherkin --grep "@CP-104"`.
- Por defecto **no entran** `toolshop.feature` ni `cobranza-voz.feature`, porque tienen sus propios ejecutores (`tests/toolshop/` y `tests/voz/`). Con `FEATURES` sí entran, pero sus pasos salen «no definidos».
- Un escenario sin pasos, o un Esquema sin filas en «Ejemplos» (los arranques de la S7 y la S8), sale **omitido**, con la razón.
- El proyecto `gherkin` **solo corre si se pide** (igual que `triage` y `toolshop`). La corrida por defecto y `npm.cmd run verificar-clase` no cambian.
- `tests/gherkin/catalogo.spec.ts` revisa el catálogo: cada ejemplo tiene que correr su propio paso y pasar el revisor sin errores.

Para regenerar la página después de cambiar un paso o una regla:

```bash
python3 laboratorio/generar/generar_ejecutor.py   # → laboratorio/ejecutor_gherkin.html (y la copia en ../para_enviar/)
```

## Las reglas nuevas del Banco Demo (solo agregadas)

Ninguna regla, mensaje, monto ni bug sembrado de antes cambia. Todo lo nuevo vive en la sesión o en el desafío del código, así una prueba no le cambia el día a otra. Las reglas están al final de `banco-demo/reglas.js` y las usan igual `server.js` y `api-estatica.js`. Los escenarios están en `especificaciones/reglas-nuevas.feature` (CP-201 a CP-209).

| Regla | Mensaje exacto |
|---|---|
| **Bloqueo del código de ingreso** al tercer intento fallido. Los intentos 1 y 2 dicen «Código incorrecto», como siempre. Desde el tercero, ese código queda bloqueado (423), aunque después se escriba el correcto. | `Superaste los 3 intentos con el código. Por seguridad lo bloqueamos: inicia sesión de nuevo para recibir uno nuevo` |
| **Tope diario de transferencias**: $1.500.000 en total, sumando Ahorros y Corriente. Es «más de»: llegar justo a $1.500.000 pasa. Ninguna transferencia sola cambia de resultado, porque el tope solo se alcanza sumando varias. Se revisa después de las reglas de siempre. | `Superaste el tope diario de transferencias ($1.500.000)` |
| **Beneficiario nuevo**: una cuenta inscrita (`POST /api/beneficiarios`) recibe transferencias 30 minutos después. Las cuentas que no se inscriben siguen como antes. | Al inscribir: `Beneficiario inscrito: podrás transferirle en 30 minutos` · Antes de tiempo: `Beneficiario nuevo: podrás transferirle 30 minutos después de inscribirlo` · Otros: `La cuenta del beneficiario debe tener 10 dígitos`, `No puedes inscribir una cuenta tuya como beneficiario`, `Esa cuenta ya está inscrita` |
| **Hora de corte**: desde las 8:00 p. m. la transferencia no se rechaza. Sale hoy de la cuenta, llega al destino el siguiente día hábil y la respuesta trae `programada: true` y el mensaje. Antes del corte, la respuesta es la de siempre. | `Pasó la hora de corte (8:00 p. m.): la transferencia se aplica el siguiente día hábil` |
| **Firma con tarjeta de coordenadas** (S9). Es *opt-in*: solo la sesión que la activa («firma sus transferencias con tarjeta de coordenadas»). Con ella, toda transferencia de **más de $200.000** pide una coordenada (A1 a H8) **que elige el banco**: responde 202 con `idFirma` y `coordenada`, y no descuenta nada hasta firmar (`POST /api/transferencias/firmar`). El valor tiene 3 dígitos; el formato inválido **no** cuenta como intento. Al **tercer** valor equivocado la tarjeta queda bloqueada para la sesión: ni el valor correcto la desbloquea, y las transferencias de $200.000 o menos siguen pasando. Las reglas de siempre (saldo, tope diario, beneficiario) se revisan **antes** de pedir la firma. La tarjeta de práctica sale del ambiente de pruebas (`GET /api/pruebas/tarjeta`), como el buzón de SMS. Escenarios: `especificaciones/firma-coordenadas.feature` (CP-130 a CP-136). | `Coordenada incorrecta` · `El valor de la coordenada tiene 3 dígitos` · `Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención` · `No hay una transferencia esperando la firma` |

**El reloj de pruebas.** Cada sesión tiene su reloj, que arranca a las **10:00 a. m.** y nunca lee la hora del computador. Así un escenario da lo mismo de día que de noche. Se mueve con `POST /api/pruebas/reloj`, con `{ "hora": "20:15" }` o con `{ "minutos": 30 }`. Es un endpoint del ambiente de pruebas, como el buzón de SMS. En Gherkin: «Y son las 8:15 p. m.» y «Cuando pasan 30 minutos».

La pantalla de Transferir no muestra «programada»: la regla está en la API. Que la pantalla no avise también es algo que se puede reportar.

## El catálogo (30 pasos)

Los parámetros:

| Parámetro | Qué va | Ejemplo |
|---|---|---|
| `{monto}` | un monto en pesos | `$10.000` |
| `{texto}` | un texto entre «comillas» | `«Recarga exitosa»` |
| `{celular}` | los dígitos del celular (el banco revisa si están bien) | `3001234567` |
| `{cuenta}` | el número de la cuenta | `2000000002` |
| `{numero}` | un número entero | `3` |
| `{operador}` | Claro, Movistar, Tigo o WOM (con otro nombre, el banco lo rechaza) | `Claro` |
| `{usuario}` | Ana o Luis | `Ana` |
| `{producto}` | Ahorros o Corriente | `Ahorros` |
| `{hora}` | una hora del reloj de pruebas | `8:15 p. m.` |

| Tipo | Patrón | Ejemplo |
|---|---|---|
| Dado | `que {usuario} tiene la sesión abierta y {monto} en {producto}` | Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros |
| Dado | `que {usuario} tiene la sesión abierta` | Dado que Ana tiene la sesión abierta |
| Dado | `que {usuario} tiene la sesión abierta y hoy ya recargó {monto}` | Dado que Ana tiene la sesión abierta y hoy ya recargó $190.000 |
| Dado | `[que ]hoy ya recargó {monto}` | Y hoy ya recargó $200.000 |
| Dado | `[que ]hoy ya transfirió {monto}` | Y hoy ya transfirió $1.300.000 |
| Dado | `que {usuario} pidió entrar y le llegó el código por SMS` | Dado que Ana pidió entrar y le llegó el código por SMS |
| Dado | `que son las {hora}` · `son las {hora}` | Y son las 8:15 p. m. |
| Dado | `[que ]inscribió la cuenta {cuenta} como beneficiario[ hace {numero} minutos]` | Y inscribió la cuenta 2000000002 como beneficiario hace 29 minutos |
| Cuando | `recarga {monto} a un celular {operador} {celular}` · `recarga {monto} al celular {celular}` · `recarga {monto} al celular de prueba {celular}[, cuyo operador no responde]` | Cuando recarga $10.000 a un celular Claro 3001234567 |
| Cuando | `confirma con el código que le llegó por SMS` | Cuando confirma con el código que le llegó por SMS |
| Cuando | `confirma con un código equivocado` | Cuando confirma con un código equivocado |
| Cuando | `transfiere {monto} desde {producto} a la cuenta {cuenta}` · `transfiere {monto} a la cuenta {cuenta}` | Cuando transfiere $100.000 desde Ahorros a la cuenta 2000000001 |
| Cuando | `inscribe la cuenta {cuenta} como beneficiario` | Cuando inscribe la cuenta 2000000002 como beneficiario |
| Cuando | `(pasan\|pasa) {numero} (minutos\|minuto)` | Cuando pasan 30 minutos |
| Cuando | `escribe el código que le llegó por SMS` | Cuando escribe el código que le llegó por SMS |
| Cuando | `escribe {numero} veces un código equivocado` · `escribe un código equivocado` | Cuando escribe 3 veces un código equivocado |
| Cuando | `intenta entrar con el usuario {texto}` | Cuando intenta entrar con el usuario «bloqueado» |
| Entonces | `ve el mensaje {texto}` | Entonces ve el mensaje «El celular debe tener 10 dígitos y empezar por 3» |
| Entonces | `ve el comprobante {texto} con {texto}` · `ve el comprobante con {texto}` · `ve el comprobante {texto}` | Entonces ve el comprobante «Recarga exitosa» con «Valor: $10.000» |
| Entonces | `el banco le pide el {texto}` | Entonces el banco le pide el «Código de seguridad» |
| Entonces | `el banco no le pide el {texto}` | Y el banco no le pide el «Código de seguridad» |
| Entonces | `su saldo de {producto} (queda\|sigue) en {monto}` | Y su saldo de Ahorros queda en $1.490.000 |
| Entonces | `entra al banco y ve su nombre {texto}` | Entonces entra al banco y ve su nombre «Ana Pérez» |
| Dado | `que {usuario} tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas` · `[que ]firma sus transferencias con tarjeta de coordenadas` | Y firma sus transferencias con tarjeta de coordenadas |
| Cuando | `firma con la coordenada que le pidió el banco` | Y firma con la coordenada que le pidió el banco |
| Cuando | `firma con el valor de otra coordenada de su tarjeta` | Y firma con el valor de otra coordenada de su tarjeta |
| Cuando | `firma {numero} veces con un valor equivocado` · `firma con un valor equivocado` | Y firma 3 veces con un valor equivocado |
| Cuando | `firma con el valor {texto}` | Y firma con el valor «12» |
| Entonces | `el banco le pide una coordenada de su tarjeta` | Entonces el banco le pide una coordenada de su tarjeta |
| Entonces | `el banco no le pide la coordenada` | Entonces el banco no le pide la coordenada |

**Firma con tarjeta: por qué la coordenada no va en la tabla.** En la vida real la elige el banco en cada transferencia; si el escenario la fija («autorizando con la coordenada A4»), la prueba describe algo que el cliente no controla. El paso lee la coordenada de la respuesta y busca su valor en la tarjeta de práctica. **Una trampa:** «firma con el valor «213»» (es el valor de A1) con un valor que sí está en la tarjeta acierta 1 de cada 64 veces: es una prueba *flaky* (pasa o falla según la coordenada que salga). Para valores equivocados se usa «firma con un valor equivocado».
- **Una transferencia que pasa no trae mensaje:** se comprueba con «ve el comprobante «Transferencia exitosa»». «Ve el mensaje «Transferencia exitosa»» sale rojo siempre (el ejecutor dice «sin mensaje: el banco aceptó la transferencia…»).

- «Ve el mensaje» compara letra por letra lo último que el banco le dijo al cliente: el error, o el aviso de una operación que sí pasó (por ejemplo, la hora de corte).
- «Ve el comprobante» busca el texto en el comprobante tal como lo pinta la pantalla. Para una recarga: «Recarga exitosa», «Claro · 3001234567», «Valor: $10.000». Para una transferencia: «Transferencia exitosa», «Monto: …», «4x1000: …», «Total debitado: …».
- La clave nunca va en el escenario: la pone el adaptador. En el navegador es la clave de práctica de la versión en línea; en Node, la del ambiente (`src/config/`).

## Cómo está armado (las capas de la S3)

- **El escenario** (`.feature`) lo lee `leer()` del revisor (`laboratorio/revisor-escenarios.js`). El revisor y el ejecutor leen igual.
- **El catálogo** (`laboratorio/catalogo-pasos.js`, UMD como el revisor) traduce cada paso a operaciones de una **interfaz de banco abstracta**: `login`, `otp`, `leerCodigo`, `cuentas`, `transferir`, `recargar`, `confirmarRecarga`, `inscribirBeneficiario`, `moverReloj` y `claveDe`. Los pasos no saben con qué banco hablan: es la D de SOLID (S4).
- **Los adaptadores** son dos:
  - `bancoEnLinea(api, almacen)`, en el catálogo, sobre `crearApiEstatica(almacen)` de `api-estatica.js`.
  - `bancoDesde(cliente)`, en `tests/gherkin/features.spec.ts`, sobre `ClienteBanco`.
- **Un paso que falla** lanza `FallaDelPaso` con `esperado` y `obtenido`. El ejecutor no usa el `expect` de Playwright, porque el mismo código corre en el navegador.

## Agregar un paso

1. En `laboratorio/catalogo-pasos.js`, agrega una entrada a `PASOS`:

   ```js
   {
     id: 'saldo-total', tipo: 'entonces', grupo: 'Resultados',
     patrones: ['su saldo total queda en {monto}'],
     descripcion: 'Suma Ahorros y Corriente y la compara.',
     ejemplo: 'Entonces su saldo total queda en $1.750.000',
     async ejecutar(m, a) {
       const total = (await saldoDe(m, 'Ahorros')) + (await saldoDe(m, 'Corriente'));
       if (total !== a.monto) fallar('El saldo total no es el esperado', pesos(a.monto), pesos(total));
     },
   },
   ```

   - En los patrones: `{tipo}` o `{nombre:tipo}` es un parámetro, `(a|b)` es una de varias formas, y `[ algo]` es opcional.
   - Si hace falta una operación nueva del banco, agrégala a los dos adaptadores (`bancoEnLinea` y `bancoDesde`) y a `ClienteBanco`.
2. El ejemplo tiene que pasar el revisor sin errores: sin clics, sin la clave escrita y con un dato en el «Entonces».
3. Corre `npx.cmd playwright test --project=gherkin tests/gherkin/catalogo.spec.ts`, que revisa que cada ejemplo corra su propio paso.
4. Regenera la página: `python3 laboratorio/generar/generar_ejecutor.py`.
