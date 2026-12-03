"""La S9 (¿rojo del sistema, del script o del ambiente?) y el ensayo de la S10: UNA sola fuente.

La usan:
  - laboratorio/generar/generar_actividades_s9.py  → actividades_S9.html, plantilla de láminas y docs/triage.md
  - laboratorio/generar/generar_proyecto.py        → la guía de estudio (S9)
  - ../sesion_09/generar_deck_S9.py                → el deck del instructor
Decisiones en ../../../sesion_09/council_S9.md y council_S9_v2.md (1 dic, después de la S8: salas POR REGLA con los grupos
del proyecto, cada sala arranca de un ejemplo del ejecutor y clasifica SUS rojos; los 4 rojos preconstruidos quedan de repaso).

Marcado mínimo: `código`, **negrita** y *cursiva*. a_html() lo pasa a HTML; en Markdown queda tal cual.
"""
from fichas_s6 import a_html, PAGES  # noqa: F401
from fichas_s7 import REPO, PROYECTO, GUIA  # noqa: F401
from fichas_s8 import ACTIVIDADES as ACTIVIDADES_S8, CPS_PAGINA, VIA_ESPECIFICADOR  # noqa: F401

ACTIVIDADES = PAGES + 'actividades-s9.html'
LAMINAS = PAGES + 'laminas-s10.html'
REPORTE_TRIAGE = PAGES + 'reportes/triage/index.html'

TEMA = 'Tus casos, tus rojos: diseñar, ejecutar y clasificar (sistema, script o ambiente)'
OBJETIVO = ('En grupo, diseñar 5 casos de una regla del banco, ejecutarlos y decir de cada rojo en qué caja va '
            '(sistema, script o ambiente) con su evidencia: el esperado contra el obtenido.')
IDEA_FUERZA = 'Un rojo no es un bug hasta que sabes de quién es.'
FRASE_GANCHO = ('Un equipo trajo su caso real: «Transferencia exitosa con firma por coordenada: monto $500.000, coordenada A4». '
                'Antes de correrlo, una pregunta: ¿quién elige la coordenada, el tester o el banco?')
FRASE_REGLA = 'Antes de abrir un bug, díganme la caja y la línea que lo prueba.'
FRASE_FLAKY = 'Un reintento que pasa no es un verde: es un aviso de *flaky*. Pregunten siempre cuántas pasaron al segundo intento.'
FRASE_ENSAYO = 'Este ensayo no se califica: es la última vez que alguien les puede decir qué falta, a tiempo para arreglarlo aquí, hoy.'
FRASE_CIERRE = ('Un rojo no es un bug hasta que sabes de quién es. Y una prueba no es tuya hasta que la puedes contar en seis minutos. '
                'El jueves 10 la llevamos al taller; el día de proyectos, la cuentan.')
FRASE_CHAT = 'Lo que no está en el chat principal no pasó.'

# ─────────────────────────── 6:00 · La línea de llegada (los grupos) ───────────────────────────
REGLAS_SALA = '1 recargas · 2 transferencias · 3 ingreso · 4 firma con tarjeta'
LLEGADA = (f'En el chat, una línea: **grupo: ___ · sala: ___** ({REGLAS_SALA}). '
           'Si no tienes grupo, escribe «sin grupo»: a las 6:08 el instructor te asigna una sala.')
LLEGADA_EJEMPLO = 'grupo: con ___ y ___ · sala: 4'

# ─────────────────────────── 6:15 · La ficha de las tres cajas ───────────────────────────
FICHA = {
  'id': 'triage', 'titulo': 'Triage: sistema, script o ambiente', 'color': 'peach',
  'problema': 'Un rojo llega al daily y cada uno culpa a otro: el desarrollador dice ambiente, infraestructura dice script, QA dice bug. Se pierde un día, y el bug real (si lo hay) sigue ahí.',
  'idea': 'Todo rojo cae en una de **tres cajas**, y la caja se decide con **evidencia**, no con intuición: **sistema** (el esperado sale de la regla y el sistema no la cumple), **script** (la prueba está mal: localizador, `await`, dato) o **ambiente** (lo que la prueba necesita no está: una clave, un servicio, tiempo).',
  'partes': '`tests/triage-s09/` (los 4 rojos, en el proyecto `triage`, que solo corre si se pide) · `src/soporte/registro.ts` (el registro de la corrida con `test.info().attach`) · `src/soporte/hallazgos.ts` (el bug conocido, registrado) · el trace y el reporte.',
  'si': 'Hay un rojo y alguien tiene que decidir a quién va el ticket: a desarrollo, a QA o a infraestructura.',
  'no': 'Se «arregla» un rojo subiendo el *timeout*, agregando `retries` o con `test.slow()` sin saber la caja: eso lo esconde.',
  'lider': 'Un rojo sin caja es ruido; con caja y evidencia es un reporte. El ticket lleva la caja, la línea que lo prueba y el ID del caso.',
  'ia': '«Este es el mensaje de error y el último paso del trace de una prueba de Playwright: ___. ¿En qué caja va (sistema, script o ambiente)? Dame la línea exacta que lo prueba y qué evidencia falta para estar seguro. No inventes lo que no está en el texto.»',
}
CAJAS = [
  ('Sistema', 'El esperado sale de la **regla del negocio** y el sistema no la cumple.', 'Esperado contra obtenido de una regla: en el ejecutor, «Esperado: $1.500.000 · Obtenido: $1.480.000» (CP-106, BUG-04).', 'Ticket a desarrollo, con la regla y el ID del caso.'),
  ('Script', 'La **prueba** está mal: el dato, el esperado mal copiado, un paso que no existe o el localizador.', 'En el ejecutor: «Esperado: Superaste el límite diario de recargas · Obtenido: … ($200.000)», o «Paso no definido». En código: `waiting for locator(...)` hasta `Test timeout of 30000ms exceeded`.', 'Lo arregla QA: es su caso o su código.'),
  ('Ambiente', 'Lo que la prueba **necesita** no está: una clave, un servicio, la red o el tiempo de respuesta.', 'La página no carga, un `401` porque falta el código de clase o una clave, o una petición sin respuesta.', 'Ticket a infraestructura o al dueño del servicio, con la hora y la petición.'),
]

# ¿En qué caja va? (a la vez, por el mensaje del rojo; correctas mezcladas: c, b, a)
EN_QUE_CAJA = [
  ('Transfirió $100.000 desde Ahorros y el ejecutor dice `Esperado: $1.400.000 · Obtenido: $1.399.600`', ['sistema', 'ambiente', 'script'], 'c',
   'La regla cobra el 4x1000: $100.000 descuentan $100.400. El banco cumplió la regla; el caso la olvidó. Es de la prueba: script.'),
  ('La demo de voz responde `401 · Falta o no coincide el código de clase (cabecera X-Codigo-Clase)`', ['sistema', 'ambiente', 'script'], 'b',
   'La prueba no cambió y el sistema no falló: falta una credencial del ambiente. Pasó en la S8.'),
  ('CP-106: `Esperado: $1.500.000 · Obtenido: $1.480.000` en el saldo, después de un operador que no responde', ['sistema', 'script', 'ambiente'], 'a',
   'La regla dice que el cliente no pierde la plata. El sistema no la cumple: BUG-04, sistema.'),
]

# ─────────────────────────── Los 4 rojos (tests/triage-s09/, proyecto «triage») ───────────────────────────
ROJOS = [
  {'n': 1, 'caja': 'sistema', 'titulo': 'El operador no responde y el saldo baja',
   'como': 'El CP-106 **sin** la marca `hallazgoEsperado`: el operador simulado no responde (número de pruebas `3000000504`).',
   'evidencia': 'La **regla del negocio**: el cliente no pierde la plata. Esperado $1.500.000, obtenido $1.480.000 (por API, el saldo real). En la red, `POST recargas` responde 504: ese es el escenario del caso (el operador no responde), no la falla. La caja la decide la regla.',
   'aprende': 'En la suite, el mismo caso sale como **falla esperada**: es el cuarto estado. Un bug conocido, registrado con su ID (BUG-04), que no ensucia la corrida y avisa si un día se arregla.'},
  {'n': 2, 'caja': 'script', 'titulo': 'El rediseño rompe un localizador',
   'como': '`REDISENO=1` cambia la pantalla y la prueba usa `PaginaRecargasHeredada`, con los localizadores de antes.',
   'evidencia': 'El **trace**: `selectOption` espera un XPath que nunca aparece, hasta que vence el límite de la prueba (30 s). En la captura, la lista «Operador» está ahí, con el mismo nombre, en otro contenedor.',
   'aprende': 'La escalera de la S6: rol y nombre sobreviven al rediseño; el localizador frágil, no.'},
  {'n': 3, 'caja': 'ambiente', 'titulo': 'Falta la clave',
   'como': 'Se corre contra el ambiente `qa` sin la clave en la terminal: `npm.cmd run triage:sin-clave`.',
   'evidencia': '**No hay trace**: todo cae en el segundo cero y la **consola** dice qué clave falta. Esa ausencia también es evidencia.',
   'aprende': 'Fallar de inmediato (S6) y el `throw` de la configuración: falla la corrida entera, no una prueba.'},
  {'n': 4, 'caja': 'ambiente', 'titulo': 'El saldo tarda más que el expect',
   'como': '`page.route` demora el servicio de saldos 7 segundos; el `expect` espera 5.',
   'evidencia': 'En la **red** del trace, la petición de saldos (`GET cuentas`) no tiene respuesta: sale cancelada, sin duración ni tamaño, y el `expect` venció a los 5 s. El servicio no respondió a tiempo. El localizador `#saldo` sí se encontró (el call log dice «14 × locator resolved»): no es del script. Con `--retries=1` y la demora solo en el primer intento, el reporte dice **1 flaky**.',
   'aprende': 'Ni `test.slow()` (triplica el *timeout* de la prueba, no el del `expect`) ni subir el *timeout* lo arreglan: es un ticket al ambiente, con la hora y la petición.'},
]
# ─────────────────────────── 6:18 · Las salas, POR REGLA (con los grupos del proyecto) ───────────────────────────
# Cada sala arranca de su ejemplo en el ejecutor (laboratorio/generar/s09_salas/): la fila 1 sale verde y hay UN rojo sembrado.
# En las salas 1 a 3 hay además un bug sembrado del Banco Demo para encontrar (la clave: sesion_09/soluciones_privadas/).
SALAS = [
  {'n': 1, 'nombre': 'Recargas', 'ejemplo': 's9-sala1', 'cps': 'CP-140 y CP-141', 'rojo': 'CP-141',
   'regla': 'Mínimo $1.000 y máximo $100.000 · más de $50.000 pide código · límite diario $200.000 (es «más de»).',
   'reto': 'Hay un bug sembrado en esta regla. Pista: el celular de prueba 3000000504.'},
  {'n': 2, 'nombre': 'Transferencias y saldo', 'ejemplo': 's9-sala2', 'cps': 'CP-150 a CP-152', 'rojo': 'CP-151',
   'regla': 'Mínimo $1.000 · el 4x1000 se cobra desde Ahorros o desde Corriente · saldo insuficiente · tope diario $1.500.000.',
   'reto': 'Hay bugs sembrados en esta regla. Pista: el límite exacto y la otra cuenta.'},
  {'n': 3, 'nombre': 'Ingreso y código de seguridad', 'ejemplo': 's9-sala3', 'cps': 'CP-160 y CP-161', 'rojo': 'CP-161',
   'regla': 'Código por SMS · al tercer código equivocado se bloquea · un usuario bloqueado no entra, lo escriba como lo escriba.',
   'reto': 'Hay un bug sembrado en esta regla. Pista: «lo escriba como lo escriba».'},
  {'n': 4, 'nombre': 'Firma con tarjeta de coordenadas', 'ejemplo': 's9-sala4', 'cps': 'CP-170 y CP-171', 'rojo': 'CP-171',
   'regla': 'Más de $200.000 pide una coordenada que elige el banco · valor de 3 dígitos · al tercer valor equivocado se bloquea.',
   'reto': 'Con la tarjeta bloqueada, ¿debería pasar una transferencia de $100.000? ¿Regla o bug? Escriban el caso y defiéndanlo.'},
]
SALAS_NOTA = ('Cada sala arranca de **su ejemplo en el ejecutor**: la fila 1 sale verde y hay **un rojo sembrado** para calentar. '
              'Lo que cuenta son **sus** filas: cada persona escribe al menos una (es su CP), una técnica por fila, y el reto de la regla.')
LINEA_SALA = 'Sala X · ___ escenarios, ___ en verde, ___ en rojo · un rojo de nuestras filas: CP-___ · caja: ___ · evidencia: ___ (el esperado contra el obtenido)'
ROLES_SALA = ('Salas **por regla**, de **5 personas como máximo**: cada grupo entra entero a la sala de su regla, y quien va solo completa una sala. '
              '**Corre el ejecutor y comparte pantalla** quien va primero en orden alfabético; **pega en el chat** el segundo; **cuida el reloj** el tercero.')
ANUNCIO_1 = 'Minuto 12: el arranque ya está corrido y el rojo sembrado, clasificado. Si no, peguen el arranque tal cual y córranlo ya.'
ANUNCIO_2 = 'Minuto 27: peguen en el chat de la sala la línea con su resumen y un rojo DE SUS FILAS, clasificado. A las 6:56, la misma persona la pega en el chat principal.'
CRITERIO_SALA = ('**Terminaron cuando** cada persona escribió al menos **una fila suya** (con su técnica), lo ejecutaron, '
                 'probaron el reto de su regla y la línea con **un rojo de sus propias filas**, clasificado, está en el chat principal. '
                 'El rojo sembrado no cuenta: es el calentamiento.')

# La tarjeta de trampas: los debates de la S8, para revisarlos DENTRO de la sala, antes de ejecutar.
TRAMPAS = [
  ('El esperado escrito de memoria', '«Esperado: Superaste el límite diario de recargas» · «Obtenido: … ($200.000)»', 'Se copia de la regla, letra por letra, con los paréntesis.'),
  ('Una fila de otra regla en el Esquema', '$1.000 en «recarga rechazada»: sale comprobante, no mensaje', 'Va en otro Esquema: mismos pasos, otro dato, el mismo tipo de Entonces.'),
  ('«Ve el mensaje» cuando la operación pasa', '«Obtenido: (sin mensaje: el banco aceptó la transferencia…)»', 'Lo que pasa se comprueba con «ve el comprobante «Transferencia exitosa»».'),
  ('El límite «más de»', '¿Ya recargó $180.000 y recarga $20.000 supera el límite?', 'No: llegar justo pasa. El par es $20.000 (pasa) y $20.001 (rechaza).'),
  ('El saldo sin valor', '«y el saldo no cambia»', 'Con su valor: «Y su saldo de Ahorros sigue en $1.500.000».'),
  ('El título repetido', 'Tres filas con el mismo título en el reporte', 'El dato va en el título: «…: <monto> (<tecnica>)».'),
  ('Un dato que elige el sistema', '«firma con la coordenada A4»', 'Lo que elige el banco no va en la tabla: el paso lo lee («firma con la coordenada que le pidió el banco»).'),
]
# Las técnicas, una por fila (la columna «tecnica» del Esquema)
TECNICAS = [
  ('límite − 1', 'el valor justo antes del borde: $999 si el mínimo es $1.000'),
  ('límite', 'el borde exacto: $1.000, o $200.000 cuando la regla es «más de»'),
  ('límite + 1', 'el primero del otro lado: $100.001, $200.001'),
  ('partición inválida', 'un representante de lo que no se acepta: $150.000, letras, un celular de 6 dígitos'),
  ('reglas cruzadas', 'dos reglas a la vez: ¿cuál mensaje gana? (saldo bajo y monto alto, tope y firma)'),
]
# Example Mapping (el mírame de las 6:11 lo hace en vivo con la firma)
MAPEO = {
  'regla': 'Más de $200.000 pide una coordenada de la tarjeta, que elige el banco.',
  'ejemplos': ['$200.000 → no pide coordenada', '$200.001 → pide coordenada', 'el valor correcto → pasa y descuenta $500.000 + 4x1000',
               'el valor de otra coordenada → «Coordenada incorrecta»', '3 valores equivocados → la tarjeta se bloquea'],
  'preguntas': ['Con la tarjeta bloqueada, ¿pasa una transferencia de $100.000?', 'Un valor con letras, ¿cuenta como intento?'],
}

# El mírame (6:11, 7 minutos): el borrador reescrito y un rojo de cada caja, todo en el ejecutor.
MIRAME = [
  ('El primer borrador', 'Ejecutor → «Sala 4 · Firma con tarjeta» → Ejecutar', 'El CP-171 sale rojo: «Paso no definido». La coordenada A4 la puso el tester, y la elige el banco.'),
  ('Reescrito', '«Y firma con la coordenada que le pidió el banco» → Ejecutar', 'Verde: el comprobante dice «Total debitado: $502.000» y Ahorros queda en $998.000.'),
  ('Un rojo de cada caja', 'CP-141 (Sala 1) · CP-106 (ejemplo «S7») · la demo de voz sin código de clase', 'Script: el esperado mal copiado · sistema: BUG-04 · ambiente: el 401.'),
]
# El repaso (no se hace en clase): los 4 rojos preconstruidos con su trace y el flaky
REPASO = [
  ('Rojo 2 con su trace', '`npx.cmd playwright test --project=triage -g "rojo 2"` (tarda unos 30 s) y abrir el trace', 'El XPath que espera y la captura donde la lista «Operador» está en otro contenedor.'),
  ('Rojo 4 con su trace', '`npx.cmd playwright test --project=triage -g "rojo 4"`', 'La pestaña de red: la petición de saldos sin respuesta cuando vence el `expect`.'),
  ('El flaky', '`npx.cmd playwright test --project=triage -g "flaky" --retries=1`', 'El reporte dice «1 flaky»: falló la primera vez y pasó al reintentar. En el repo, `retries` es 0: aquí se muestra a propósito.'),
]
UNA_LINEA = [
  ('`test.info().attach`', 'Pega un valor o un archivo a la prueba y el reporte lo muestra: es el **registro de la corrida** (`registrar()` en `src/soporte/registro.ts`). No es un log que se imprime: queda con la prueba.'),
  ('`test.slow()`', 'Triplica el *timeout* de **la prueba**, no el del `expect`, que sigue en 5 s. Es para una prueba lenta a propósito, no para tapar un rojo.'),
  ('`retries`', 'En el repo es 0. En un pipeline se usa `process.env.CI ? 2 : 0`, y cada *flaky* es una alerta con ticket, no un verde.'),
]
FUENTES_FRASES = [
  ('Flaky: falló la primera vez y pasó al reintentar.', 'playwright.dev/docs/test-retries'),
  ('on-first-retry graba el trace solo en el primer reintento.', 'playwright.dev/docs/trace-viewer'),
  ('trace.playwright.dev carga el trace en tu navegador y no lo envía a ningún servidor.', 'playwright.dev/docs/trace-viewer'),
  ('test.slow() triplica el timeout de la prueba, no el del expect.', 'playwright.dev/docs/test-annotations'),
  ('El expect espera 5 segundos por defecto.', 'playwright.dev/docs/test-timeouts'),
  ('attach pega un valor o un archivo a la prueba, y el reporte lo muestra.', 'playwright.dev/docs/api/class-testinfo'),
  ('test.fail(): la prueba tiene que fallar; si un día pasa, avisa.', 'playwright.dev/docs/test-annotations'),
]
SIN_INSTALAR = [
  'Las **capturas numeradas** de cada rojo en esta página: la acción, el error y la red.',
  'El **reporte del triage** publicado en Pages: abre el trace de cada rojo sin subir nada.',
  'Extra: el zip de cada trace en **trace.playwright.dev** (se abre en tu navegador; puede estar bloqueado en tu equipo).',
]

# ─────────────────────────── 7:12 · Su rojo y su lámina (18 min, en las mismas salas) ───────────────────────────
PROYECTO_S9 = ('**Su rojo, clasificado y en su lámina**: tomen el rojo más interesante de su sala (el bug sembrado, si lo encontraron), '
               'digan su caja con su evidencia y armen la **lámina 4** con la plantilla. '
               'Pega en el chat principal: «Mi CP · falla: ___ · caja: ___ · evidencia: ___».')
PROYECTO_ESPECIFICADOR = ('Si tu proyecto es otro (la voz, el móvil o tu propio caso): lleva su escenario al ejecutor o al revisor, '
                          'provoca un rojo cambiando una fila y clasifícalo igual.')

# ─────────────────────────── 7:27 · El modelo del instructor (3 min, cronometrado) y el ensayo ───────────────────────────
MODELO = [
  ('El problema', 'Pruebo la firma con tarjeta de coordenadas; el riesgo es que una transferencia alta salga sin firma o que un cliente quede bloqueado sin razón.'),
  ('La evidencia', 'El reporte del ejecutor: 10 escenarios en verde, y el rojo que me enseñó algo: mi borrador fijaba la coordenada A4, y la coordenada la elige el banco.'),
  ('La decisión', 'La coordenada no va en la tabla: el paso la lee del banco y busca su valor en la tarjeta de pruebas. Y no automaticé la firma por toque en el celular: no hay ambiente para eso.'),
  ('El lunes', 'El lunes, en la regresión de cada release, la firma corre sola con estas diez filas.'),
]
MODELO_FRASE = 'Lo que vieron tiene cuatro partes: problema, evidencia, decisión y lunes. Su lámina 1 empieza igual.'
ENSAYO = ('En las **mismas salas** (Teams conserva la asignación): cada persona, **90 segundos** con su apertura y su falla; '
          'quien queda último en orden alfabético lleva el cronómetro. Después, **30 segundos de feedback** con la tarjeta.')
TARJETA_FEEDBACK = ['Entendí que tu CP prueba ___.', 'Lo que más me convenció fue ___.', 'Yo cortaría ___.']
PREGUNTAS_ENSAYO = ['¿Dijo la caja de su falla?', '¿Mostró evidencia (y no código)?', '¿Terminó a tiempo?']

# La plantilla de láminas de la S10 (laminas-s10.html)
LAMINAS_S10 = [
  ('1 · El problema', 'Tu caso en una frase, sin datos del banco: «Pruebo ___; el riesgo es ___».'),
  ('2 · El mapa', 'Las capas del framework con tu pieza resaltada.'),
  ('3 · Tu CP', 'El escenario (o la tabla de Ejemplos), la prueba o el mapeo, y la captura del reporte.'),
  ('4 · La falla', 'La falla provocada: el mensaje, la caja y la línea que lo prueba.'),
  ('5 · La decisión y el límite', 'Una decisión de diseño y su porqué, y qué NO automatizaste y por qué.'),
  ('6 · El lunes', 'Qué harías el lunes en tu equipo con esto.'),
]
CREDITOS_NOTA = 'Si vas por la vía de especificador, la lámina 1 lleva la línea de créditos: «Escenarios, datos y aceptación: ___ · Código de los pasos: el catálogo del curso (y el instructor, si agregó uno)».'
FORMATO_S10 = ('El día de proyectos (la fecha la confirmo por chat): en equipo, unos 8 minutos más 3 de preguntas, y cada persona presenta su CP; '
               'individual, unos 6 más 2. La demo es el reporte del taller ya generado y las capturas, no una corrida en vivo. '
               'Solo sistemas de práctica, datos sintéticos y nombres neutros: una captura o un dato real anula la presentación.')

# ─────────────────────────── 7:45 · Boleto de la S9 (a la vez; correctas: c, a, b, c). La 4 es un rojo nuevo ───────────────────────────
BOLETO = [
  ('En el ejecutor: «Esperado: Superaste el límite diario de recargas · Obtenido: Superaste el límite diario de recargas ($200.000)». ¿Qué caja?',
   ['sistema', 'ambiente', 'script: el esperado está mal copiado'], 'c',
   'El banco dijo lo que dice la regla; el caso lo copió incompleto. Lo arregla QA.'),
  ('Ya recargó $180.000 y recarga $20.000. ¿Qué pasa?',
   ['pasa: el límite es «más de» y llegar justo a $200.000 se permite', 'el banco la rechaza por el límite diario', 'el banco pide el código de seguridad'], 'a',
   'Verificado en el ejecutor: $20.000 pasa y $20.001 se rechaza.'),
  ('Una prueba con «firma con el valor «213»» (el valor de A1) pasa una vez y falla diez. ¿Qué es?',
   ['un bug del banco', 'un *flaky*: el valor fijo solo acierta cuando el banco pide A1', 'un verde'], 'b',
   'La coordenada cambia en cada transferencia: un valor fijo acierta 1 de cada 64 veces. ' + FRASE_FLAKY),
  ('Un rojo nuevo: la transferencia responde `401 Unauthorized` en QA y en desarrollo pasa. ¿Qué caja?',
   ['sistema', 'script', 'ambiente: la credencial o el permiso de ese ambiente'], 'c',
   'Mismo código, otro ambiente, una credencial que no sirve: ambiente. La evidencia es el 401 y en qué ambiente pasa.'),
]

# ─────────────────────────── Horario (la pausa es el muro) ───────────────────────────
HORARIO = [
  ('5:50', '4 salas creadas a mano, una por regla, con los grupos del correo ya asignados', '—', REGLAS_SALA),
  ('6:00', 'Llegada: «grupo · sala» en el chat', 'Una línea por persona', 'A las 6:08 asignas a quien falte, sin negociar'),
  ('6:08', 'Gancho: el borrador de la coordenada', '—', FRASE_GANCHO),
  ('6:11', 'Mírame en el ejecutor: el borrador reescrito y un rojo de cada caja · «¿en qué caja va?» a la vez', '3 letras (c b a)', FRASE_REGLA),
  ('6:18', '**Salas por regla, 38 min:** el arranque, la tarjeta de trampas y 4 filas suyas, con anuncios a las 6:30 y 6:45', 'La línea de la sala', SALAS_NOTA),
  ('6:56', 'Vuelta: «4 de 4» en el chat principal', '—', 'Nadie comparte pantalla'),
  ('7:00', '**Pausa: es el muro**', '', ''),
  ('7:07', 'Dos líneas del chat, con cronómetro: una bien clasificada y otra no', '—', 'Máximo 5 minutos'),
  ('7:12', '**Su rojo y su lámina (18 min, en las mismas salas):** la falla clasificada y la lámina 4', '«Mi CP · falla · caja · evidencia»', PROYECTO_ESPECIFICADOR),
  ('7:30', 'El modelo del instructor: 3 minutos con el cronómetro en pantalla', '—', MODELO_FRASE),
  ('7:33', '**Ensayo en las mismas salas:** 90 s cada uno y 30 s de feedback', 'La tarjeta', FRASE_ENSAYO),
  ('7:45', 'Boleto a la vez (con un rojo nuevo) · cada sala es su equipo del taller (el 10 trabajan ahí)', '4 letras (c a b c)', ''),
  ('7:52', 'El taller en 3 minutos (Invitado): commit → pipeline por etapas = CI, y cierre', '—', FRASE_CIERRE),
  ('7:56', 'Colchón', '', 'Hasta las 8:00'),
]
CI_FRASE = 'Esto lo corre una máquina en cada push: `pruebas.yml` corre `npm run verificar-clase` y deja el reporte y las evidencias. Es su job de Jenkins o de Azure DevOps.'
CORTE = 'Si vas tarde, se corta en este orden: la captura de CI y el flaky → las dos líneas del chat de las 7:07 (queda el conteo) → el modelo baja a 2 minutos.'
NO_SE_CORTA = 'No se cortan nunca: la pausa, las salas, su rojo y su lámina, el ensayo y el boleto.'

# ─────────────────────────── La guía de estudio ───────────────────────────
GUIA_S9 = {'s': 'S9', 'fecha': 'jue 3 dic', 'tema': 'Tus casos, tus rojos: errores y triage',
  'idea': IDEA_FUERZA,
  'conceptos': ['Las tres cajas: sistema, script o ambiente, y la evidencia que decide (el esperado contra el obtenido, el trace o la consola)', 'Las filas salen de técnicas: límite − 1, límite, límite + 1, partición inválida y reglas cruzadas', 'Lo que elige el sistema no va en la tabla: la firma con tarjeta de coordenadas', 'Un *flaky* es una alerta: falló y pasó al reintentar'],
  'enlaces': [('Actividades S9', 'actividades-s9.html'), ('Ejecutor de Gherkin', 'ejecutor-gherkin.html'), ('Reporte del triage', 'reportes/triage/index.html'), ('Plantilla de láminas de la S10', 'laminas-s10.html'), ('Triage de fallas', REPO + '/blob/main/docs/triage.md')], 'video': []}

FUENTES = [
  'Playwright, «Retries» (playwright.dev/docs/test-retries): reintentos y pruebas *flaky*.',
  'Playwright, «Trace viewer» (playwright.dev/docs/trace-viewer): `on-first-retry` y trace.playwright.dev.',
  'Playwright, «Annotations» (playwright.dev/docs/test-annotations): `test.fail()` y `test.slow()`.',
  'Playwright, «TestInfo» (playwright.dev/docs/api/class-testinfo): `attach`.',
  'Playwright, «Continuous Integration» (playwright.dev/docs/ci): `retries` en CI.',
  'ISTQB, CTFL v4.0: defecto, falla y error; el informe de defectos.',
]
