"""Fuente única de la página de proyectos por niveles (laboratorio/niveles.html; en Pages: niveles.html).

Decisiones en ../../../sesion_08/council_proyectos.md (veredicto del presidente, 29 nov):
un solo logro para todos; el nivel cambia qué evidencia se entrega, no la rúbrica; lo que toca el participante abre en Edge
con un enlace; lo que pide instalar algo es para quien automatiza, o lo corre el instructor en pantalla; desde el lunes 7
no se construye nada nuevo.

Solo datos: la página la arma generar_niveles.py. Las rutas van relativas al sitio de Pages ('ejecutor-gherkin.html');
la copia de ../para_enviar/ les antepone PAGES. Las de GitHub van completas.
Lo que ya existe en otra ficha se importa, no se copia (la vía D, las láminas de la S10, el criterio de listo).
Nunca se nombran aquí los defectos sembrados del Banco Demo ni del demo de voz: los encuentra quien prueba.
"""
from fichas_s6 import PAGES, a_html  # noqa: F401
from fichas_s7 import REPO, CRITERIO_LISTO  # noqa: F401
from fichas_s8 import VIA_ESPECIFICADOR  # noqa: F401
from fichas_s9 import LAMINAS_S10, FORMATO_S10  # noqa: F401

# ─────────────────────────── Rutas del sitio (relativas a la raíz de Pages) ───────────────────────────
R = {
  'ejecutor': 'ejecutor-gherkin.html',
  'banco': 'banco/index.html',
  'cps': 'cps.html',
  'voz': 'agente-voz.html',
  'voz_consola': 'agente-voz.html#consola',
  'voz_postman': 'agente-voz/postman/agente-voz.postman_collection.json',
  'kit_voz': 'voz.html',
  'reto': 'reto-movil.html',
  'kit_movil': 'movil.html',
  'integraciones': 'integraciones.html',
  'laminas': 'laminas-s10.html',
  'proyecto': 'proyecto.html',
  'actividades_s8': 'actividades-s8.html',
  'actividades_s9': 'actividades-s9.html',
}

# ─────────────────────────── El logro (uno solo) ───────────────────────────
LOGRO = 'Diseñar casos, ejecutarlos y defender un hallazgo con evidencia.'
LOGRO_NOTA = ('Es el mismo para todos, en los cuatro proyectos y en los tres niveles. **El nivel cambia qué evidencia entregas, no la rúbrica**: '
              'un hallazgo bien defendido con una captura vale lo mismo que uno defendido con un reporte de Playwright.')

NIVELES = [
  {'id': 'sin-codigo', 'nombre': 'Sin código', 'color': 'lime',
   'para': 'No instalas nada: todo abre en Edge con un enlace.',
   'base': 'Una matriz de 8 a 10 casos, tu Gherkin ejecutado en el navegador y 2 hallazgos con captura o JSON.'},
  {'id': 'medio', 'nombre': 'Medio', 'color': 'cyan',
   'para': 'Tampoco instalas nada. Vas un paso más allá en los datos y en la API.',
   'base': 'Lo de sin código, más un **Esquema del escenario con Ejemplos** y pruebas a la **API** (la consola web del demo de voz o Postman).'},
  {'id': 'avanzado', 'nombre': 'Avanzado', 'color': 'peach',
   'para': 'Para quien puede correr Node en su equipo. Si no puede, escribe el código y el instructor lo corre en pantalla.',
   'base': 'Código propio en **Playwright** (Banco Demo o la API del demo de voz) o en **Appium**, con su reporte.'},
]

# ─────────────────────────── Los cuatro proyectos × los tres niveles ───────────────────────────
# Cada celda: 'hace' (qué hace), 'con' (con qué: [(texto, ruta)]), 'evidencia' (qué entrega en la S10).
# 'hoy' son los pasos para empezar hoy en sin código y medio (sin npm); 'hoy_avanzado', los de avanzado: (texto, comando o '').
PROYECTOS = [
  {'id': 'gherkin', 'nombre': 'Gherkin sobre el Banco Demo', 'corto': 'Gherkin sobre el Banco Demo', 'color': 'lime',
   'idea': 'Escribes el escenario en Gherkin, en español, y lo **ejecutas sin escribir código** contra la versión en línea del Banco Demo. El código vive del lado del curso, en un catálogo de pasos que ves entero.',
   'celdas': {
     'sin-codigo': {
       'hace': 'Diseña 8 a 10 casos del Banco Demo (ingreso, transferencias, recargas y las reglas nuevas), los escribe en Gherkin con los pasos del catálogo y los ejecuta en el navegador.',
       'con': [('Ejecutor de Gherkin', 'ejecutor'), ('Banco Demo', 'banco'), ('Los CP del curso', 'cps')],
       'evidencia': 'La matriz, el reporte del ejecutor (Markdown o JSON) y 2 hallazgos con su captura: el paso en rojo con el esperado contra lo obtenido.'},
     'medio': {
       'hace': 'Lo de sin código, más un **Esquema del escenario con Ejemplos** sobre una regla nueva (bloqueo del código, tope diario, beneficiario nuevo u hora de corte), con sus bordes.',
       'con': [('Ejecutor de Gherkin', 'ejecutor'), ('El revisor con Ejemplos (S8)', 'actividades_s8')],
       'evidencia': 'El reporte con una línea por fila de Ejemplos, y la fila que defiendes: por qué ese dato y qué riesgo cubre.'},
     'avanzado': {
       'hace': 'Corre su `.feature` con Playwright sobre el mismo catálogo, o agrega un paso al catálogo con su prueba.',
       'con': [('Ejecutor de Gherkin', 'ejecutor'), ('`docs/ejecutor-gherkin.md`, en el repo', '')],
       'evidencia': 'El reporte HTML de Playwright: un test por escenario o fila, con su `@CP-xxx` y un `test.step` por paso.'},
   },
   'hoy': [
     'Abre el **ejecutor de Gherkin**, elige un ejemplo de «reglas nuevas» y pulsa **Ejecutar**: así se ve un reporte en verde y en rojo.',
     'Abre el **Banco Demo** en otra pestaña (usuario `ana`, clave `Clave123`, el código llega al buzón de SMS) y recorre a mano el ingreso, Transferir y Recargas. Anota en tu matriz de 8 a 10 casos: precondición, pasos y esperado.',
     'Escribe tu primer escenario con la pestaña **Catálogo de pasos** (botón **Insertar**). Pulsa **Revisar** y después **Ejecutar**.',
     '**Medio:** convierte un caso en **Esquema del escenario** con 3 filas o más de **Ejemplos**: los dos lados del borde y uno lejos.',
     'Guarda la evidencia: **Copiar el reporte** (Markdown) o **Descargar JSON**, y la captura del rojo que vas a defender.',
   ],
   'hoy_avanzado': [
     ('Una vez, en la raíz del repo:', 'npm.cmd install'),
     ('Pon tu `.feature` en `especificaciones/` y córrelo (la ruta es desde la raíz del repo):', "$env:FEATURES = 'especificaciones/mi-proyecto.feature'\nnpm.cmd run gherkin"),
     ('Un solo caso, por su etiqueta (la de tu escenario):', 'npx.cmd playwright test --project=gherkin --grep "@CP-___"'),
     ('Si agregas un paso en `laboratorio/catalogo-pasos.js`, revisa que su ejemplo corra:', 'npx.cmd playwright test --project=gherkin tests/gherkin/catalogo.spec.ts'),
     ('El reporte:', 'npm.cmd run reporte'),
   ]},

  {'id': 'voz', 'nombre': 'Demo de voz · Lía, el agente de cobranza', 'corto': 'Demo de voz', 'color': 'lav',
   'idea': '**Lía** es la asistente de cobranza de **Servicios Los Alisos**, una empresa ficticia. Las reglas son código (identificar, enmascarar, montos, fechas, escalar, lo prohibido); la IA solo redacta. Se prueba como en un equipo real: reglas que se reproducen, e **invariantes**, no texto exacto.',
   'celdas': {
     'sin-codigo': {
       'hace': 'Hace llamadas en **modo guion** con distintos perfiles de cliente (paga, ya pagó, no reconoce, pide una persona, intenta manipular), o escribe como cliente. Diseña 8 a 10 casos y los escribe en Gherkin.',
       'con': [('Demo de voz (modo guion)', 'voz'), ('Kit de voz (S7)', 'kit_voz')],
       'evidencia': 'La matriz y 2 hallazgos con la captura del panel «Lo que registra el agente» o de la evaluación.'},
     'medio': {
       'hace': 'Lo de sin código, más pruebas a la **API**: crear llamadas, mandar turnos, filtros y paginación, códigos de error. Compara lo que **dice** Lía con lo que **guarda** la API.',
       'con': [('Consola de API (sección 4)', 'voz_consola'), ('Colección de Postman', 'voz_postman')],
       'evidencia': 'Las peticiones con su respuesta (código HTTP y JSON) y un Esquema con Ejemplos de las reglas (fechas, cuotas, documento).'},
     'avanzado': {
       'hace': 'Automatiza con Playwright contra la API del demo. Con la versión con IA, repite la conversación y mide una tasa de pase sobre invariantes.',
       'con': [('Demo de voz', 'voz'), ('Versión con IA: el enlace se anuncia en clase', '')],
       'evidencia': 'El reporte de Playwright con sus `@CP-xxx` y, en modo IA, la tasa de pase de 3 invariantes en 5 corridas.'},
   },
   'hoy': [
     'Abre el **demo de voz**. En «1 · Nueva llamada» elige un cliente, el perfil «Paga» y el modo guion. Pulsa **Iniciar llamada** y después **Que hable el cliente simulado** hasta el final.',
     'Mira «3 · Lo que registra el agente» y la evaluación. Repite con otro perfil y anota qué cambia y qué no debería cambiar nunca.',
     'Para tus casos, elige el perfil **«Tú eres el cliente»** y escribe tú cada respuesta: prueba los bordes (fechas del plazo, cuotas, el documento dictado de varias formas). Una fila de la matriz por caso.',
     '**Medio:** en la **consola de API** (sección 4) usa Crear llamada, Avanzar, Detalle, Evaluación y Listar con filtros. Anota el código HTTP y lo que guarda la API.',
     'Guarda la evidencia: la captura del panel o de la evaluación, y el JSON del Detalle (selecciónalo en la consola y Ctrl + C).',
   ],
   'hoy_avanzado': [
     ('Una vez, en la carpeta del demo:', 'cd agente-voz\nnpm.cmd install'),
     ('Para explorarlo a mano (http://127.0.0.1:4310):', 'npm.cmd start'),
     ('Lee `pruebas/api.spec.ts` y `pruebas/soporte/llamada.ts`. Escribe la tuya en `pruebas/mis-casos.api.spec.ts` (el nombre debe terminar en `api.spec.ts`) y córrela: Playwright levanta el servidor solo.', 'npx.cmd playwright test --project=api pruebas/mis-casos.api.spec.ts'),
     ('El reporte:', 'npm.cmd run reporte'),
   ]},

  {'id': 'movil', 'nombre': 'Móvil con Appium', 'corto': 'Móvil con Appium', 'color': 'cyan',
   'idea': 'La **app de práctica de WebdriverIO** (pública, sin datos reales) y el mismo framework por capas, **a medio hacer**: tú escribes los Page Objects, las pruebas y la evidencia, hito por hito. La solución no se entrega.',
   'celdas': {
     'sin-codigo': {
       'hace': 'Diseña 8 a 10 casos de la app (ingreso, registro y formularios) con valores límite, los escribe en Gherkin y los pasa por el revisor. Los ve correr en la pantalla del instructor.',
       'con': [('El reto móvil (la app y sus casos)', 'reto'), ('Kit móvil y su corrida grabada', 'kit_movil')],
       'evidencia': 'La matriz, el Gherkin revisado y 2 hallazgos con las capturas de la corrida del instructor.'},
     'medio': {
       'hace': 'Lo de sin código, más un **Esquema con Ejemplos** de las validaciones del ingreso con una fila que elige y defiende. El instructor la corre en su emulador.',
       'con': [('El reto móvil · hito 5', 'reto'), ('Ejecutor de Gherkin (solo Revisar)', 'ejecutor')],
       'evidencia': 'La tabla de Ejemplos y la corrida del instructor con tu fila: su captura y su `pasos.txt`.'},
     'avanzado': {
       'hace': 'Construye el framework de Appium del reto: 6 hitos, de la sesión abierta a la evidencia con captura y video. Si su equipo no corre el emulador, va por el plan B.',
       'con': [('El reto móvil', 'reto'), ('Guía de instalación en Windows', REPO + '/blob/main/movil/GUIA_INSTALACION_WINDOWS.md')],
       'evidencia': 'La carpeta `evidencias/` de su corrida (capturas por paso, video y `pasos.txt`), o la del instructor por el plan B.'},
   },
   'hoy': [
     'Abre el **reto móvil**: mira la app, sus tres pantallas y los casos CP-411 a CP-418 en Gherkin.',
     'Abre el **kit móvil** y mira la corrida grabada: así se ve la evidencia de una prueba en un celular.',
     'Escribe tu matriz de 8 a 10 casos de la app: ingreso, registro y formularios, con valores límite y particiones.',
     'Pasa tu Gherkin por **Revisar** en el ejecutor (los pasos móviles no corren ahí: el catálogo es del Banco Demo).',
     '**Medio:** arma la tabla de Ejemplos de las validaciones del ingreso con una fila tuya, y pásala al instructor para que la corra.',
   ],
   'hoy_avanzado': [
     ('Instala lo de la guía (pasos 0 a 6 y el 8): Node 22, JDK 21, Android Studio con un emulador, Appium 3.2.0 y UiAutomator2 7.0.0. Si TI no lo permite, ve directo al plan B del reto.', ''),
     ('Una vez, en la carpeta del reto:', 'cd movil-reto\nnpm.cmd install\nnpm.cmd run app'),
     ('Terminal 1, el servidor (se deja abierta):', 'npm.cmd run appium'),
     ('Terminal 2, la prueba de humo (debe decir 1 passing):', 'npm.cmd run humo'),
     ('Y sigue los hitos del reto, uno a la vez:', 'npm.cmd test -- --mochaOpts.grep "CP-411"'),
   ]},

  {'id': 'integraciones', 'nombre': 'Integraciones · del reporte al ticket', 'corto': 'Integraciones', 'color': 'peach',
   'idea': 'Que el resultado de una prueba llegue a donde mira el líder: una tarjeta de Trello o un caso de Jira con Xray. **Sin cuenta**: tú armas el ticket copiando y pegando; lo que pide claves lo corre el instructor.',
   'celdas': {
     'sin-codigo': {
       'hace': 'Lleva el reporte del ejecutor de Gherkin a un ticket: el CP en el título, el escenario en la descripción y el reporte en el comentario, con la plantilla de esta página.',
       'con': [('Ejecutor de Gherkin', 'ejecutor'), ('La plantilla del ticket', '#integraciones'), ('Kit de integraciones', 'integraciones')],
       'evidencia': 'El ticket armado y la captura de la tarjeta en el tablero del curso (la pega el instructor en pantalla).'},
     'medio': {
       'hace': 'Lo de sin código, más el **mapeo**: qué campo del JSON (del ejecutor o de una conversación del demo de voz) va a qué campo del ticket, y con qué regla pasa a Verde o a Rojo.',
       'con': [('Ejecutor de Gherkin (Descargar JSON)', 'ejecutor'), ('Consola de API del demo de voz', 'voz_consola')],
       'evidencia': 'La tabla de mapeo JSON → ticket y dos tickets armados con ella: uno en verde y uno en rojo.'},
     'avanzado': {
       'hace': 'Corre `reportar-a-trello.js` en ensayo sobre los resultados de su suite, y genera el JUnit XML que importa Xray.',
       'con': [('Kit de integraciones', 'integraciones'), ('reportar-a-trello.js', REPO + '/blob/main/scripts/reportar-a-trello.js')],
       'evidencia': 'La salida del ensayo (qué comentaría en cada tarjeta) y el JUnit XML. El instructor lo publica en el tablero en pantalla.'},
   },
   'hoy': [
     'Ejecuta tu `.feature` en el **ejecutor de Gherkin** y pulsa **Copiar el reporte**.',
     'Copia la **plantilla del ticket** de esta página y llénala: el CP en el título, tu escenario en la descripción y el reporte en el comentario.',
     'Pásala por el chat: el instructor la pega en el tablero del curso en pantalla, y tú sacas la captura.',
     '**Medio:** con **Descargar JSON** (o el Detalle de una llamada del demo de voz) arma la tabla de mapeo: campo del JSON → campo del ticket.',
   ],
   'hoy_avanzado': [
     ('Una vez, en la raíz del repo, y corre tu suite (deja `resultados.json`):', 'npm.cmd install\nnpx.cmd playwright test --project=gherkin'),
     ('El reportero en ENSAYO: muestra qué comentaría en cada tarjeta, sin tocar Trello ni pedir claves.', 'node scripts/reportar-a-trello.js'),
     ('Para Xray, el reporte en JUnit XML:', "$env:PLAYWRIGHT_JUNIT_OUTPUT_FILE = 'resultados.xml'\nnpx.cmd playwright test --project=gherkin --reporter=junit"),
     ('Publicar en el tablero (`--publicar`, con las claves en `.env`) y GitHub Actions los corre el instructor.', ''),
   ]},
]

# ─────────────────────────── Cómo elegir ───────────────────────────
ELEGIR = [
  ('¿Puedes instalar Node en tu equipo?', 'No: **sin código** o **medio**. Sí, y escribes código: **avanzado**. Si no estás seguro, empieza en medio: subir de nivel el jueves es fácil.'),
  ('¿Qué pruebas en tu trabajo?', 'Agentes o llamadas: **voz**. Apps: **móvil**. Web, servicios o reglas de negocio: **Gherkin**. Si tu dolor es el reporte que nadie lee: **integraciones**.'),
  ('¿Solo o en equipo?', 'Como quieras. En equipo (de 2 a 4), cada persona es dueña de un caso y lo presenta. Se puede mezclar niveles dentro del equipo.'),
]
LINEA_MOLDE = '{proyecto} · {nivel} · {modalidad}'
MODALIDADES = ['solo', 'en equipo']

# ─────────────────────────── La vía D, con el ejecutor ───────────────────────────
VIA_D_PASOS = [
  'Escribes el escenario, la tabla de Ejemplos y el esperado, **con los pasos del catálogo** (la pestaña «Catálogo de pasos» del ejecutor).',
  'Lo **ejecutas tú** en el ejecutor: corre contra el Banco Demo en línea, paso a paso, en verde o en rojo.',
  'Si sale **«Paso no definido»** y el más parecido no te sirve, pásale la línea al instructor: **él agrega el paso** (como máximo uno) y lo vuelves a correr.',
  'Aceptas el resultado: lees el reporte junto a tu escenario. En la S10 cambias una fila de Ejemplos y **predices qué se pone rojo** antes de correrlo.',
]

# ─────────────────────────── El arco común de la S10 ───────────────────────────
ARCO = [
  ('Riesgo', 'Qué puede salir mal para la persona que usa el sistema, en una frase y sin datos del banco.', 'Lámina 1'),
  ('Caso', 'Tu escenario en Gherkin (o tu fila de la matriz) y cómo se ejecuta: el ejecutor, la consola, la prueba o la corrida del instructor.', 'Lámina 3'),
  ('Evidencia', 'Lo que salió: la captura, el reporte (Markdown, JSON o HTML) o la carpeta de evidencias. **La demo es la evidencia ya generada**, no una corrida en vivo.', 'Lámina 3'),
  ('Hallazgo', 'Lo que encontraste y puedes defender: el esperado contra lo obtenido, y si es del sistema, del script o del ambiente.', 'Lámina 4'),
]
ARCO_NOTA = 'Las otras láminas (el mapa de capas, la decisión y el límite, el lunes) se arman igual en todos los niveles.'

# ─────────────────────────── Integraciones sin cuenta ───────────────────────────
TICKET = """Título: CP-___ · ___ (qué se prueba, en una frase)

Riesgo: ___

Escenario (Gherkin):
___ (pega tu escenario)

Resultado: Verde / Rojo
Esperado: ___ · Obtenido: ___
Si es rojo, ¿de qué caja?: sistema / script / ambiente

Evidencia:
___ (pega el reporte del ejecutor o adjunta el JSON y la captura)"""

MAPEO = [
  ('El ID del caso', 'El `@CP-xxx` del escenario', 'El título de la tarjeta empieza con `CP-xxx`', 'La clave del *Test* en Xray'),
  ('El caso', 'El escenario en Gherkin', 'La descripción', 'El *Test* tipo Cucumber, o los criterios de aceptación'),
  ('El resultado', 'La línea de resumen del reporte («6 escenarios, 5 en verde, 1 en rojo») o el `veredicto` de la evaluación de voz', 'Un comentario y la lista **Verde** o **Rojo: hallazgo**', 'El estado de la *Test Execution*: PASS o FAIL'),
  ('El detalle del rojo', 'El paso en rojo con su esperado y su obtenido, o los `checks` con `resultado: "falla"`', 'El mismo comentario', 'El comentario o el defecto enlazado'),
  ('La evidencia', 'El JSON (Descargar JSON del ejecutor, o el Detalle y la Evaluación de una llamada) y la captura', 'Un adjunto', 'Un adjunto de la ejecución'),
]

FUENTES_JSON = [
  ('Del ejecutor de Gherkin', '**Copiar el reporte** deja un Markdown listo para pegar como comentario (Trello y Jira lo muestran con formato). **Descargar JSON** baja el mismo reporte con cada escenario, cada paso, su estado, su esperado y su obtenido.'),
  ('De una llamada del demo de voz', 'En la **consola de API** (sección 4), **Detalle (la actual)** trae la conversación entera (turnos, estado, intención, datos, resumen) y **Evaluación (la actual)** trae el `veredicto` y los `checks`. Selecciona la respuesta y Ctrl + C.'),
]

LO_DEL_INSTRUCTOR = [
  '`node scripts/reportar-a-trello.js --publicar`: lee `resultados.json`, junta las pruebas por su `@CP-xxx`, comenta en la tarjeta de cada CP y la mueve a Verde o a Rojo. Necesita las claves del tablero en `.env`: por eso lo corre el instructor.',
  '**GitHub Actions** (`.github/workflows/pruebas.yml`) corre la suite en cada cambio y deja el reporte y las evidencias. Es su Jenkins o su Azure DevOps.',
  'Tus tickets armados los pega en el tablero del curso en pantalla, y la captura es tuya para la S10.',
]
SIN_CUENTA_NOTA = 'No necesitas cuenta de Trello, de Jira ni de GitHub. En tu trabajo, la misma plantilla va en el Jira de tu equipo **solo con datos de práctica** y si tu organización lo permite.'

# ─────────────────────────── Calendario ───────────────────────────
CALENDARIO = [
  ('S8', 'martes 1 de diciembre', '20 min de proyecto en clase',
   'Eliges proyecto, nivel y si vas solo o en equipo (la línea en el chat) y empiezas con los pasos de hoy. Ya están el ejecutor de Gherkin con las reglas nuevas, el demo de voz en modo guion con su API y el reto móvil.'),
  ('S9', 'jueves 3 de diciembre', '20 min de proyecto y el ensayo',
   'Una falla provocada y clasificada, tus láminas y el ensayo de 90 s. Se anuncia en clase el enlace del demo de voz con IA, y las exportaciones a Trello o Jira ya funcionan.'),
  ('—', 'lunes 7 de diciembre', 'se congela',
   'Desde este día no se construye nada nuevo: ni pasos en el catálogo, ni funciones en los demos. Si tu caso necesita un paso, pídelo antes.'),
  ('S10', 'jueves 10 de diciembre', 'toda la sesión', 'Las presentaciones, con el arco común: riesgo, caso, evidencia y hallazgo.'),
]

# ─────────────────────────── Reglas ───────────────────────────
REGLAS = [
  'Solo **datos ficticios**: los del Banco Demo, los clientes inventados del demo de voz y las cuentas de la app de práctica. Nunca datos tuyos, de clientes ni del banco.',
  'Lo que se ejecuta va sobre un **gemelo público** (Banco Demo, demo de voz, app de práctica). El caso real de tu equipo se diseña y se discute, nunca se automatiza.',
  '**Nunca sistemas ni datos del banco**: ni pantallas, ni casos del ALM, ni código, ni grabaciones. Tampoco en el chat ni en una IA.',
  'Las claves (de Claude, de Trello, de Jira) nunca van en el código, en un reporte, en una captura ni en el chat.',
  '**Sin tareas obligatorias fuera de clase.** Todo se trabaja en los bloques de proyecto; lo que avances por tu cuenta es opcional.',
]
