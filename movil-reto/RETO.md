# El reto · Seis hitos para construir tu framework móvil

Cada hito deja algo **que corre** y que se puede mostrar. No pases al siguiente sin el criterio de terminado del anterior: un hito a medias no se puede presentar; uno terminado, sí.

**Cómo se trabaja cada hito** (siempre igual):

1. En `tests/reto.spec.ts`, cambia `it.skip(` por `it(` **solo** en la prueba del hito.
2. Córrela sola: `npm.cmd test -- --mochaOpts.grep "CP-411"`.
3. Falla con `TODO hito N: Clase.metodo()`. Ese mensaje te dice qué falta y dónde.
4. Abre la pantalla en el **Inspector**, escribe el selector y el método, y vuelve al paso 2.
5. En verde: corre **todo** (`npm.cmd test`) para ver que no rompiste lo anterior.

**Reglas del framework** (las mismas de `movil/` y de Playwright):

- La prueba no tiene ni un selector: los selectores viven en `src/paginas/`.
- Los selectores siguen la **escalera**: accessibility id → resource-id → UiAutomator. **Nunca XPath.**
- Los Page Objects usan los métodos de `PaginaBase` (`tocar`, `escribir`, `leerTexto`...). Nada de `$()` suelto.
- No se usan pausas fijas (`driver.pause`) para sincronizar: para eso están las esperas de `PaginaBase`.
- Cada `paso()` tiene el texto **exacto** de su línea del Gherkin.
- Las firmas del contrato no se cambian (las pruebas ya las usan). Lo que agregues sí puede ser privado.

---

## Hito 1 · Abrir la sesión

**Qué es:** que tu equipo hable con el celular. No hay código que escribir: es el entorno.

**Terminado cuando:**
- [ ] `npm.cmd run humo` dice **`1 passing`**.
- [ ] Abriste la app en **Appium Inspector** y ves el árbol de la pantalla de inicio (con `content-desc` en los elementos).
- [ ] Sabes explicar con tus palabras qué hace cada una de las dos terminales (cliente y servidor).

**Pistas:**
- Si falla, lee la tabla «Si algo falla» del README antes de tocar código: en este hito, todo error es del entorno.
- Si tu equipo no puede (sin virtualización, VDI, sin administrador), pasa al **plan B** del README y sigue con el hito 2. No es un atajo: es como se trabaja en muchos bancos.

## Hito 2 · Tu primer Page Object

**Qué es:** `PaginaLogin` con lo mínimo para reconocer su pantalla. Prueba: **@CP-411**.

**Terminado cuando:**
- [ ] El @CP-411 pasa (`npm.cmd test -- --mochaOpts.grep "CP-411"`).
- [ ] `esperarQueCargue`, `abrir`, `leerTitulo` y `seVeElBotonEntrar` están escritos; sus selectores son campos privados con su **peldaño anotado** al lado (como en `PaginaInicio.ts`).
- [ ] Ningún selector es XPath, y si usaste el peldaño 2 o 3, el comentario dice por qué no el 1.

**Pistas:**
- Lee primero `PaginaInicio.ts` entero: es el mismo patrón.
- `esperarQueCargue` debe esperar algo que **solo** tenga esa pantalla. ¿Qué hace `PaginaInicio` para eso? Busca el equivalente en el Inspector.
- `abrir` no tiene que inventar cómo llegar: `PaginaBase` ya sabe moverse por la barra de abajo.
- Para el título, mira qué tiene el elemento en el Inspector. Si no tiene `content-desc` ni un `resource-id` propio, ¿qué peldaño queda?
- Mira el `resource-id` de los campos de texto en el Inspector: ¿en qué se parecen? ¿Te sirve ese peldaño aquí?

## Hito 3 · Un caso en verde

**Qué es:** el camino feliz completo: entrar y ver la alerta de éxito. Prueba: **@CP-412**. Archivos: `entrarCon` en `PaginaLogin` y casi toda `PaginaAlerta`.

**Terminado cuando:**
- [ ] El @CP-412 pasa **tres veces seguidas** (una prueba que pasa a veces no está terminada).
- [ ] `aceptar` **espera a que la alerta desaparezca**, no solo la toca.
- [ ] Los datos salen de `src/datos/cuentas.ts`; en tu código no hay ningún correo ni clave escritos.

**Pistas:**
- Abre la alerta a mano en el emulador y congélala en el Inspector (botón de refrescar). Es de Android, no de la app: ¿qué tienen sus elementos, `content-desc` o `resource-id`? ¿De quién es ese `resource-id`?
- Si la prueba falla diciendo que no encuentra la alerta pero en la captura sí está: la alerta tarda un instante en salir. ¿Qué método de `PaginaBase` espera?
- `localizadores.porId` recibe el `resource-id` **completo**, con lo que va antes de `:id/`.
- La clave de la cuenta válida tiene **exactamente 8** caracteres. ¿Por qué crees que se eligió ese número? (Lo vas a usar en el hito 5).

## Hito 4 · Un caso negativo

**Qué es:** comprobar que la app **no** deja pasar lo que no debe. Pruebas: **@CP-413** (ya escrita) y **@CP-414** (la escribes tú, con el Gherkin al lado).

**Terminado cuando:**
- [ ] El @CP-413 y el @CP-414 pasan.
- [ ] El @CP-414 tiene un `paso()` por cada línea de su escenario en `especificaciones/ingreso.feature`, con el mismo texto.
- [ ] Las verificaciones comparan la **lista completa** de mensajes (`toEqual([...])`), no «que contenga» uno: si apareciera un mensaje de más, la prueba lo tiene que cazar.
- [ ] Hiciste fallar la prueba a propósito (cambia una letra del mensaje esperado) y el error se entiende sin abrir el código. Luego la dejaste en verde.

**Pistas:**
- Los mensajes de validación no tienen `content-desc` ni `resource-id`. Pero todos **empiezan igual**. ¿Qué peldaño de `localizadores.ts` busca por una parte del texto?
- Para leer **varios** elementos a la vez, `PaginaBase` tiene un método. Míralo: no falla si no hay ninguno.
- `estaAbierta` no espera ni falla: pregunta y responde. ¿Qué método de `PaginaBase` hace eso?
- En el registro, después de cambiar de pestaña aparece un tercer campo. Espera ese campo, no un tiempo fijo.

## Hito 5 · Un caso con datos de una tabla

**Qué es:** el **Esquema del escenario** del @CP-415 hecho código: **una prueba por fila** de la tabla, sin copiar y pegar cuatro pruebas.

**Terminado cuando:**
- [ ] `npm.cmd test -- --mochaOpts.grep "CP-415"` muestra **4 pruebas** en verde, una por fila, cada una con su caso entre corchetes al final del título.
- [ ] Borraste la prueba de relleno `[una prueba por fila]`.
- [ ] Los datos salen de `validacionesDelLogin` (`src/datos/validaciones.ts`), no escritos en la prueba.
- [ ] En `evidencias/` hay **una carpeta por fila** (`CP-415-clave-de-7-caracteres`, …).
- [ ] Agregaste una **quinta fila** que tú elegiste (a la tabla del `.feature` y a `validaciones.ts`) y sabes decir qué riesgo cubre.

**Pistas:**
- En Mocha, un `it()` es una llamada a función como cualquier otra: puede ir dentro de un `for`.
- El título del `it()` se puede armar con una plantilla de texto (`` `…${fila.caso}…` ``).
- `entrarCon` recibe `Credenciales`. ¿Una fila de la tabla cumple esa forma?
- La fila «clave de 7 caracteres» y el @CP-412 (clave de 8) son las dos caras de un **valor límite**. Tu quinta fila puede buscar otro.

## Hito 6 · La evidencia: captura y video

**Qué es:** que cada corrida deje prueba de lo que pasó, sin que la prueba lo pida. Archivo: las tres funciones de arriba de `src/soporte/evidencias.ts`. Prueba: **@HITO-6**.

**Terminado cuando:**
- [ ] El @HITO-6 pasa.
- [ ] Al correr `npm.cmd test`, cada carpeta de `evidencias/corrida-<fecha>/` tiene una captura por paso (`01-dado-que-….png`…), `video.mp4` y `pasos.txt`.
- [ ] Ya no sale «evidencia pendiente: hito 6» en la consola.
- [ ] Una prueba que falla a propósito deja `FALLO.png` y el motivo en `pasos.txt`.
- [ ] Un video de 20 s pesa menos de unos 2 MB.

**Pistas:**
- El cliente le **pide** la captura y el video al servidor de Appium: busca en la documentación de WebdriverIO los comandos de `driver` para guardar una captura y para grabar la pantalla (empiezan por `save…`, `start…` y `stop…`).
- Lo que devuelve Appium al parar el video es **texto** (base64). Para que sea un `.mp4`, hay que convertirlo a bytes antes de escribirlo.
- `carpetaDeLaPrueba()` ya te da dónde guardar. `node:fs` y `node:path` ya están importados.
- El tamaño del video depende de la resolución y de la tasa de bits que le pidas al grabador.

---

## Extra · Si terminaste y te sobra tiempo

Los **@CP-416 a @CP-418** (`especificaciones/formularios.feature`): campo de texto, interruptor y lista desplegable. Escribes `PaginaFormularios` y las tres pruebas.

- El interruptor dice si está encendido en un **atributo** de Android, no en su texto (`PaginaBase.leerAtributo`).
- La lista desplegable cerrada muestra su valor en un elemento **sin** `content-desc`, **dentro** de uno que sí lo tiene. Su `resource-id` no lleva paquete: prueba con `id=` en el Inspector y fíjate en qué pasa. UiAutomator puede buscar un elemento **dentro** de otro.
- Si ningún ayudante de `localizadores.ts` te sirve, puedes escribir el `android=new UiSelector()…` completo **a mano**, pero solo como campo privado del Page Object y con un comentario que diga por qué. Nunca en la prueba, y nunca XPath.

**Pregunta de líder de QA:** corre tu suite con la versión **2.2.0** de la app (`npm.cmd run app -- 2.2.0` y la variable `RUTA_APP`, ver `.env.ejemplo`). ¿Algo se rompe? ¿Qué peldaño era y por qué ese y no otro? Eso es un hallazgo de **mantenimiento** para la S10.

## Para la S10

Presentas con el mismo arco que todo el grupo: **riesgo → caso → evidencia → hallazgo**.

- **Riesgo:** qué podría salir mal para la persona que usa la app (entrar con datos malos, crear una cuenta mal escrita).
- **Caso:** tu escenario en Gherkin y la prueba que lo ejecuta.
- **Evidencia:** las capturas y el video de tu corrida (`evidencias/`), o los de la corrida del instructor si fuiste por el plan B.
- **Hallazgo:** algo que encontraste y puedes defender: un comportamiento de la app, un localizador frágil, una prueba que pasaba por la razón equivocada.
