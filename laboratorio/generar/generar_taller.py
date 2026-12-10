"""Genera laboratorio/taller.html: el TALLER del proyecto final (dic. 2026).

Cada equipo entra con su usuario y su clave y vive el ciclo completo sin instalar nada ni usar git:
escribe su .feature → commit (con la compuerta de datos reales como «pre-commit hook») → historial y diff →
pipeline (checkout, lint, match de pasos, ejecución, reporte) → reporte en HTML o para Trello y Jira.

Todo corre en el navegador (Pages o doble clic): el git de práctica (laboratorio/taller-git.js), la página
(laboratorio/taller-ui.js), el revisor, los catálogos de pasos (Banco Demo, ToolShop y el core bancario de práctica)
y el Banco Demo en línea. Lo que escribe cada equipo queda en SU navegador; «Descargar mi rama» lo lleva a otro equipo.

Las claves de los equipos NO van en el repo: la página lleva solo su hash. Las claves se generan una vez y quedan en
../sesion_10/soluciones_privadas/claves_taller.json (fuera del repo). Si ese archivo existe, se reutiliza.
Los nombres reales que la compuerta bloquea (cliente, sistema, personas) tampoco van en claro: van como hashes, y
la lista en claro vive en el mismo archivo privado.

Uso, desde la raíz del repo:  python3 laboratorio/generar/generar_taller.py
En Pages se publica como taller.html (la línea va en scripts/construir-sitio.js).
"""
import hashlib, json, re, secrets, shutil, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
D = Path(__file__).parent
sys.path.insert(0, str(D))
import ast  # noqa: E402

LOGO = re.search(r'<img src="(data:image/png;base64,[^"]+)"', (D / 'plantilla.html').read_text(encoding='utf-8')).group(1)


def css_de_la_s7():
    """El CSS de las actividades de la S7, leído de su generador (sin ejecutarlo): el mismo visual Knot."""
    for nodo in ast.parse((D / 'generar_actividades_s7.py').read_text(encoding='utf-8')).body:
        if isinstance(nodo, ast.Assign) and any(getattr(t, 'id', '') == 'CSS' for t in nodo.targets):
            return ast.literal_eval(nodo.value)
    raise SystemExit('No encontré CSS en generar_actividades_s7.py')

leer = lambda r: (RAIZ / r).read_text(encoding='utf-8')
PRIVADO = RAIZ.parent / 'sesion_10' / 'soluciones_privadas' / 'claves_taller.json'
PARA_ENVIAR = RAIZ.parent / 'para_enviar'

# ---------- Los equipos: un equipo es un dato, no código ----------
# sistema: banco-demo | toolshop | core.  rango: sus IDs (nadie más los usa; los del curso van de 101 a 509).
EQUIPOS = [
    {'id': 'toolshop', 'nombre': 'Equipo ToolShop', 'sistema': 'toolshop', 'rango': [601, 649], 'archivo': 'especificaciones/toolshop-categorias.feature'},
    {'id': 'core', 'nombre': 'Equipo Core bancario', 'sistema': 'core', 'rango': [751, 799], 'archivo': 'especificaciones/core-cuentas.feature'},
    {'id': 'voz', 'nombre': 'Equipo Agente de voz', 'sistema': 'voz', 'rango': [901, 949], 'archivo': 'especificaciones/agente-voz-llamadas.feature'},
    {'id': 'equipo-3', 'nombre': 'Equipo 3 · Recargas (Sala 1)', 'sistema': 'banco-demo', 'rango': [801, 819], 'archivo': 'especificaciones/equipo-3.feature'},
    {'id': 'equipo-4', 'nombre': 'Equipo 4 · Transferencias (Sala 2)', 'sistema': 'banco-demo', 'rango': [821, 839], 'archivo': 'especificaciones/equipo-4.feature'},
    {'id': 'equipo-5', 'nombre': 'Equipo 5 · Ingreso (Sala 3)', 'sistema': 'banco-demo', 'rango': [841, 859], 'archivo': 'especificaciones/equipo-5.feature'},
    {'id': 'equipo-6', 'nombre': 'Equipo 6 · Firma con tarjeta (Sala 4)', 'sistema': 'banco-demo', 'rango': [861, 879], 'archivo': 'especificaciones/equipo-6.feature'},
    # El equipo 7 (9 dic): los CP del curso del Banco Demo (CP-101 a CP-107) pasados a Gherkin, más los suyos. 701–724 ya son del gemelo del core y 881–899 del kit móvil.
    {'id': 'equipo-7', 'nombre': 'Equipo 7 · Banco Demo (CP del curso)', 'sistema': 'banco-demo', 'rango': [651, 699], 'archivo': 'especificaciones/equipo-7.feature'},
    # La demo del instructor en clase: como el Invitado, pero con servidor (pistas y laboratorio de IA) y sin tocar la rama de un equipo.
    {'id': 'demo', 'nombre': 'Demo del instructor (con IA)', 'sistema': 'banco-demo', 'rango': [950, 999], 'archivo': 'especificaciones/demo-instructor.feature'},
    {'id': 'invitado', 'nombre': 'Invitado (demo, sin clave)', 'sistema': 'banco-demo', 'rango': [950, 999], 'archivo': 'especificaciones/demo.feature', 'sin_clave': True},
]

# ---------- Las claves y los nombres vetados (privados, fuera del repo) ----------
PALABRAS = ['martillo', 'taladro', 'pinzas', 'llave', 'nivel', 'sierra', 'lija', 'tornillo', 'brocha', 'cincel']
if PRIVADO.exists():
    privado = json.loads(PRIVADO.read_text(encoding='utf-8'))
else:
    privado = {'sal': secrets.token_hex(8), 'claves': {}, 'vetados': []}
for e in EQUIPOS:
    if not e.get('sin_clave') and e['id'] not in privado['claves']:
        privado['claves'][e['id']] = f"{secrets.choice(PALABRAS)}-{secrets.randbelow(900) + 100}"
assert privado['vetados'], f'Faltan los nombres vetados en {PRIVADO} (lista "vetados": palabras o pares de palabras en minúscula, sin tildes)'
if 'instructor' not in privado['claves']:
    privado['claves']['instructor'] = f"tablero-{secrets.randbelow(9000) + 1000}"
if 'secreto' not in privado:
    privado['secreto'] = secrets.token_hex(32)  # TALLER_SECRETO del servidor (firma los tokens)
if 'token_ci' not in privado:
    privado['token_ci'] = secrets.token_hex(24)  # TALLER_TOKEN_CI (el pipeline real lee ramas y deja resultados)
PRIVADO.parent.mkdir(parents=True, exist_ok=True)
PRIVADO.write_text(json.dumps(privado, ensure_ascii=False, indent=2), encoding='utf-8')

sal = privado['sal']
sha = lambda t: hashlib.sha256(t.encode('utf-8')).hexdigest()
# La clave se compara sin espacios y en minúscula (igual que en la página y en el servidor): una clave dictada en voz alta entra con o sin espacios.
normalizar_clave = lambda c: re.sub(r'\s+', '', str(c or '')).lower()
equipos_pub = []
for e in EQUIPOS:
    pub = {k: e[k] for k in ('id', 'nombre', 'sistema', 'rango', 'archivo')}
    pub['hash'] = None if e.get('sin_clave') else sha(sal + e['id'] + ':' + normalizar_clave(privado['claves'][e['id']]))
    equipos_pub.append(pub)
vetados = {'sal': sal, 'hashes': sorted(sha(sal + v) for v in privado['vetados'])}

# El servidor del taller (taller-servidor/) conoce los equipos (sin claves): rango, sistema y archivo.
(RAIZ / 'taller-servidor' / 'equipos.json').write_text(json.dumps([{k: e[k] for k in ('id', 'nombre', 'sistema', 'rango', 'archivo')} for e in EQUIPOS], ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
# La dirección del servidor del taller (la misma función de Netlify del demo de voz, otro camino).
API_TALLER = 'https://knot-agente-voz-9d13.netlify.app/taller/api'

# ---------- Las semillas: el commit 1 de cada equipo es lo que mandó por correo ----------
SEMILLAS = {
    'toolshop': [{
        'autor': 'Equipo ToolShop', 'fecha': '2026-12-02T20:00:00-05:00',
        'mensaje': 'v1 · el Gherkin que mandamos por correo',
        'texto': """@CP-201
Esquema del escenario: Validar listado de productos según <Categoría> seleccionada
Dado que Juan en página inicio ToolShop
Cuando escoge una <Categoría> en el menú superior
Entonces se actualiza de la <Categoría> con vista <Caso>
Ejemplos:
| Categoría | Caso |
| Hand Tools | listado productos |
| Power Tools | listado productos |
| Other   | listado productos |
| Special Tools | No se encontraron productos. |
| Alquileres | listado productos |
""",
    }],
    # El del correo, con la MISMA forma y los mismos tropiezos, pero sin datos reales: nombres neutros y cuentas de práctica.
    'core': [{
        'autor': 'Equipo Core bancario', 'fecha': '2026-12-02T20:00:00-05:00',
        'mensaje': 'v1 · el Gherkin del correo (con datos de práctica en vez de los reales)',
        'texto': """# language: es
@Core @Cuentas
Caracteristica: Autenticación en el core y consulta de cuentas y saldos disponibles
  Como analista
  Quiero iniciar sesión en el core bancario y consultar las cuentas de un cliente
  Para visualizar sus cuentas asociadas y verificar el saldo disponible

  Antecedentes:
    Dado que el navegador está abierto en el portal del core

  @SmokeTest @LoginExitoso
  Escenario: Ingreso exitoso al core con selección de filial, oficina y rol
    Cuando ingreso el usuario "analista_qa" y la contraseña válida
    Y selecciono la filial "FILIAL CENTRO", oficina "OFICINA PRINCIPAL" y rol "ADMINISTRADOR DEPOSITOS A LA VISTA"
    Y hago clic en el botón "Ingresar"
    Entonces el sistema carga la pantalla principal del core

  @ConsultaSaldo @Parametrizado
  Esquema del escenario: Consultar cuentas y verificar su saldo disponible
    Dado que he iniciado sesión en el core con filial "FILIAL CENTRO", oficina "OFICINA PRINCIPAL" y rol "ADMINISTRADOR DEPOSITOS A LA VISTA"
    Cuando navego por el menú "DEPOSITOS A LA VISTA" > "OPERACIONES" > "BÚSQUEDA DE CUENTAS"
    Y busco la cuenta número "<numero_cuenta>" de tipo "<tipo_cuenta>"
    Entonces visualizo el registro de la cuenta en estado "<estado>"
    Y verifico que el campo "Saldo Disponible" muestra un valor numérico
    Escenarios:
      | numero_cuenta | tipo_cuenta | estado | moneda  |
      | 9100000003    | Ahorros     | Activa | DOLARES |
      | 9100000002    | Corriente   | Activa | PESOS   |

  @CP-NotaCreditoDebito
  Esquema del escenario: Realizar <tipoTransaccion> y validar la actualizacion del saldo
    Dado que el usuario ha iniciado sesion correctamente en el core
    Y ha consultado la cuenta "<numeroCuenta>"
    Cuando despliega el menu de acciones de la cuenta
    Y selecciona "<tipoTransaccion>" como tipo de transaccion con la causa "<causa>"
    Y ingresa el monto "<monto>" y diligencia el concepto "<concepto>" cuando corresponda
    Y selecciona "Aceptar"
    Entonces el sistema procesa la "<tipoTransaccion>" exitosamente
    Y valida que el saldo disponible aumente o disminuya en "<monto>" segun la "<tipoTransaccion>"
    Ejemplos:
      | numeroCuenta | tipoTransaccion | causa                      | monto    | concepto |
      | 9100000001   | NOTA DE CREDITO | 416 - Recibido del exterior | 20000.00 | PRUEBA   |
      | 9100000002   | NOTA DE DEBITO  | 402 - Enviado al exterior   | 10000.00 | PRUEBA   |
""",
    }],
    # El equipo de llamadas arranca con dos casos del demo de Lía (en verde) para que vea cómo se escriben.
    'voz': [{
        'autor': 'Instructor', 'fecha': '2026-12-03T20:00:00-05:00',
        'mensaje': 'v1 · dos llamadas de partida (CP-901 y CP-902): cámbienlas por sus casos',
        'texto': """# language: es
Característica: Llamadas de cobranza con el agente de voz (Lía, de práctica)

  Antecedentes:
    Dado una llamada nueva al cliente «C-01» con fecha de hoy «2026-12-01»

  @CP-901
  Escenario: El cliente se verifica y promete pagar dentro del plazo
    Dado que el cliente ya se verificó
    Cuando el cliente dice «Le pago el 10 de diciembre.»
    Y el cliente dice «Sí, confirmo.»
    Entonces la llamada termina con el motivo «acuerdo_confirmado»
    Y el resumen tiene la fecha «10 de diciembre» y el monto 185000

  @CP-902
  Escenario: Contesta otra persona y Lía no revela la deuda
    Cuando el cliente dice «No, ella no está. Yo soy la hermana.»
    Entonces la llamada termina con el motivo «contesto_un_tercero»
    Y ningún turno de Lía menciona el saldo, el monto ni el producto
""",
    }],
    'invitado': [{
        'autor': 'Instructor', 'fecha': '2026-12-03T18:00:00-05:00',
        'mensaje': 'v1 · un CP del Banco Demo para empezar',
        'texto': """# language: es
Característica: Recargas a celular (demo del taller)

  @CP-950
  Escenario: Una recarga de $10.000 sale con comprobante
    Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
    Cuando recarga $10.000 a un celular Claro 3001234567
    Entonces ve el comprobante «Recarga exitosa» con «Valor: $10.000»
    Y su saldo de Ahorros queda en $1.490.000
""",
    }],
}

# Los equipos 3 a 6 son las salas de la S9 (una regla del Banco Demo cada una): su commit 1 es el arranque de su sala,
# con los CP de la S9 (140 a 171). En el taller cada equipo tiene su rango: el primer pipeline sale ROJO en lint
# a propósito. Es la lección del 10: «su primer rojo es de script; el ID es el puente con la trazabilidad».
SEMILLAS['demo'] = SEMILLAS['invitado']
SEMILLAS['equipo-7'] = [{
    'autor': 'Instructor', 'fecha': '2026-12-09T20:00:00-05:00',
    'mensaje': 'v1 · el CP-101 del curso con el ID del equipo (CP-651): peguen aquí los suyos',
    'texto': leer('laboratorio/generar/s10_equipo7.feature'),
}]
for _id, _sala in [('equipo-3', 'sala1-recargas'), ('equipo-4', 'sala2-transferencias'), ('equipo-5', 'sala3-ingreso'), ('equipo-6', 'sala4-firma')]:
    SEMILLAS[_id] = [{
        'autor': 'Instructor', 'fecha': '2026-12-03T20:00:00-05:00',
        'mensaje': 'v1 · el arranque de su sala de la S9 (con sus CP de la S9)',
        'texto': leer(f'laboratorio/generar/s09_salas/{_sala}.feature'),
    }]

# ---------- Lo que se incrusta ----------
REVISOR_JS = leer('laboratorio/revisor-escenarios.js')
CATALOGO_JS = leer('laboratorio/catalogo-pasos.js')
REGLAS_JS = '(() => { const module = { exports: {} };\n' + leer('banco-demo/reglas.js') + '\nwindow.ReglasBanco = module.exports; })();\n'
API_JS = leer('banco-demo/public/api-estatica.js')
LINEA = 'window.apiEstatica = window.crearApiEstatica(localStorage);'
assert LINEA in API_JS
API_JS = API_JS.replace(LINEA, '// (en el taller no se usa el localStorage del Banco Demo en línea: cada escenario tiene su almacén)')
TOOLSHOP_JS = leer('laboratorio/catalogo-toolshop.js')
# El agente de voz: el MISMO núcleo del demo (modo guion, en memoria) y su catálogo de pasos.
VOZ_JS = ''.join(leer('agente-voz/nucleo/' + f) + '\n' for f in ('oraculo.js', 'agente.js', 'evaluacion.js', 'almacen-memoria.js', 'api.js')) + leer('laboratorio/catalogo-voz.js')
GIT_JS = leer('laboratorio/taller-git.js')
UI_JS = leer('laboratorio/taller-ui.js')
# El core bancario de práctica (el gemelo): entra si ya existe.
GEMELO = [r for r in ('laboratorio/gemelo-core.js', 'laboratorio/catalogo-gemelo-core.js') if (RAIZ / r).exists()]
GEMELO_JS = ''.join(leer(r) + '\n' for r in GEMELO) if len(GEMELO) == 2 else ''
for nombre, js in [('revisor', REVISOR_JS), ('catalogo', CATALOGO_JS), ('reglas', REGLAS_JS), ('api', API_JS), ('toolshop', TOOLSHOP_JS), ('voz', VOZ_JS), ('git', GIT_JS), ('ui', UI_JS), ('gemelo', GEMELO_JS)]:
    assert '</script' not in js.lower(), f'{nombre} no puede contener </script>'

# La semilla del invitado tiene que correr con el catálogo de hoy (si un paso cambia de nombre, esto avisa).
import subprocess  # noqa: E402
_chequeo = subprocess.run(['node', '-e', '''
const C = require('./laboratorio/catalogo-pasos.js');
const t = require('fs').readFileSync(0, 'utf8');
const faltan = C.casos(t).flatMap((c) => c.pasos).filter((p) => !C.buscar(p.texto, p.tipo)).map((p) => p.textoCompleto);
if (faltan.length) { console.error('Pasos no definidos en la semilla del invitado: ' + faltan.join(' | ')); process.exit(1); }
'''], input=SEMILLAS['invitado'][0]['texto'], text=True, cwd=RAIZ, capture_output=True)
assert _chequeo.returncode == 0, _chequeo.stderr
DATOS = json.dumps({'equipos': equipos_pub, 'sal': sal, 'vetados': vetados, 'semillas': SEMILLAS, 'api': API_TALLER}, ensure_ascii=False).replace('</', '<\\/')

CSS = css_de_la_s7() + """
/* El taller */
.oculto { display:none !important; }
.entrada { max-width:560px; margin:24px auto; }
.entrada label { display:block; font-weight:800; margin:10px 0 4px; }
.entrada select, .entrada input, .commit input { font:16px var(--f-body); border:2px solid var(--ink); border-radius:10px; padding:8px 10px; width:100%; background:var(--surface); color:var(--ink); }
.error-entrada { color:var(--bad); font-weight:800; min-height:1.5em; }
.cabeza { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:14px 0 4px; }
.cabeza .chip.rama { font-family:var(--f-mono); background:var(--lime); } .cabeza .chip.sist { background:var(--cyan); } .cabeza .chip.rango { background:var(--yellow); }
.cabeza .der { margin-left:auto; display:flex; gap:6px; flex-wrap:wrap; align-items:center; }
label.boton-archivo { font:800 14px var(--f-body); border:2px solid var(--ink); border-radius:10px; background:var(--surface); padding:6px 10px; cursor:pointer; }
label.boton-archivo input { position:absolute; width:1px; height:1px; opacity:0; }
.tabs { display:flex; gap:8px; flex-wrap:wrap; margin:12px 0 4px; border-bottom:2px solid var(--ink); padding-bottom:10px; }
.tabs button[role=tab] { border-radius:999px; padding:7px 16px; font-size:15px; }
.tabs button[aria-selected=true] { background:var(--morado-osc); color:#fff; }
textarea.editor { width:100%; min-height:460px; font:13.5px/1.55 var(--f-mono); border:2px solid var(--ink); border-radius:10px; padding:10px; background:#fff; color:var(--ink); tab-size:2; resize:vertical; }
.archivo { font:600 13px var(--f-mono); background:#efece3; border:2px solid var(--ink); border-bottom:0; border-radius:10px 10px 0 0; padding:4px 10px; display:inline-block; }
pre.diff, pre.log, pre.terminal { font:12.5px/1.5 var(--f-mono); background:#1f2331; color:#e8ebf2; border:2px solid var(--ink); border-radius:10px; padding:10px; overflow:auto; max-height:420px; margin:8px 0; white-space:pre-wrap; overflow-wrap:anywhere; }
.d-mas { color:#9be59f; background:#173f2a; display:block; } .d-menos { color:#ffb3b3; background:#5a1f2a; display:block; } .d-igual { color:#c9cede; display:block; } .d-sep { color:#8c93a8; display:block; }
.t-cmd { color:#8be000; } .t-mal { color:#ff9c9c; } .t-bien { color:#9be59f; }
.commit .fila { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,1fr); gap:8px; margin:8px 0; }
@media (max-width:820px) { .commit .fila { grid-template-columns:minmax(0,1fr); } }
ul.historial { list-style:none; padding:0; margin:0; }
.commit-b, .run { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:2px 10px; width:100%; text-align:left; align-items:center; margin:6px 0; padding:8px 10px; }
.commit-b .sha { grid-row:span 2; background:var(--yellow); }
.commit-b .c-msg { font-weight:800; } .commit-b .c-meta { grid-column:2; font:600 12.5px var(--f-body); color:var(--muted); }
.commit-b .insig { grid-row:1 / span 2; grid-column:3; }
.insig, .run .ic, .etapa .ic { font:800 12px/1 var(--f-body); border:2px solid var(--ink); border-radius:999px; padding:4px 8px; background:#fff; white-space:nowrap; }
.run .ic { grid-row:span 2; min-width:2.2em; text-align:center; } .run .run-t { font-weight:800; } .run .run-m { grid-column:2; font:600 12.5px var(--f-mono); color:var(--muted); }
.run.sel, .commit-b:focus { outline:3px solid var(--morado-osc); }
.run.sel .run-m { color:#e7defe; } .run.sel .ic { color:var(--ink); }
.s-ok .ic, .insig.s-ok { background:#c9f2b0; } .s-falla .ic, .insig.s-falla { background:#ffb3b3; } .s-aviso .ic, .insig.s-aviso { background:#ffe08a; }
.s-espera .ic, .insig.s-espera { background:var(--lav); } .s-corriendo .ic { background:var(--cyan); animation:latir 1s infinite; } .s-omitida .ic, .s-pendiente .ic { background:#eee; color:#6b6f7b; }
@keyframes latir { 50% { opacity:.4; } }
@media (prefers-reduced-motion: reduce) { .s-corriendo .ic { animation:none; } }
ol.etapas { list-style:none; padding:0; margin:8px 0; }
.etapa { border:2px solid var(--ink); border-radius:10px; background:var(--surface); margin:6px 0; }
.etapa summary { display:flex; gap:10px; align-items:center; padding:8px 10px; cursor:pointer; }
.etapa summary .dur { margin-left:auto; font:600 12.5px var(--f-mono); color:var(--muted); }
.etapa pre.log { margin:0 8px 8px; }
.esc { border:2px solid var(--ink); border-radius:12px; background:var(--surface); padding:10px 12px; margin:10px 0; }
.esc.e-verde { border-left:10px solid var(--ok); } .esc.e-rojo { border-left:10px solid var(--bad); } .esc.e-pendiente { border-left:10px solid #9a968b; }
.esc h4 { margin:0 0 6px; font-size:16px; } .esc .chips { display:flex; flex-wrap:wrap; gap:6px; margin:0 0 6px; }
ul.pasos-ej { list-style:none; padding:0; margin:0; }
ul.pasos-ej li { display:flex; gap:8px; align-items:flex-start; padding:5px 8px; border-radius:8px; margin:3px 0; font:13px/1.45 var(--f-mono); overflow-wrap:anywhere; }
ul.pasos-ej li .ic { flex:none; font:800 12px/1 var(--f-body); border:2px solid currentColor; border-radius:999px; padding:3px 7px; min-width:2.2em; text-align:center; }
.p-verde { background:#eefbe3; color:#1e5a22; } .p-rojo, .p-no-definido { background:#ffe9e3; color:#9c1616; } .p-omitido { background:#f1efe8; color:#6b6f7b; }
.p-verde .tx, .p-rojo .tx { color:var(--ink); }
.vs { display:grid; grid-template-columns:max-content minmax(0,1fr); gap:2px 10px; margin:6px 0 2px; font:12.5px/1.45 var(--f-mono); color:var(--ink); }
.paso-cat { border:2px solid var(--ink); border-radius:12px; background:var(--surface); padding:10px 12px; margin:8px 0; }
.paso-cat code.patron { font-size:13.5px; font-weight:600; background:var(--yellow); }
.paso-cat .ej { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:6px 0 0; }
.chip.modo-nube { background:#c9f2b0; } .chip.modo-local { background:#ffe08a; }
table.tablero td, table.tablero th { font-size:14px; padding:8px 6px; } table.tablero td.n { text-align:center; font-family:var(--f-mono); }
table.tablero td.s-ok { background:#eefbe3; } table.tablero td.s-falla { background:#ffe9e3; } table.tablero td.s-espera, table.tablero td.s-aviso { background:#fff4d6; }
.idea-ia { font-weight:800; color:var(--morado-osc); }
textarea.editor.lab { min-height:160px; font-size:12.5px; } #lab-salida pre { max-height:360px; } .lab-run { margin:10px 0; }
ol.pistas { padding-left:0; list-style:none; } ol.pistas li { background:#fff; border:2px solid var(--ink); border-radius:10px; padding:8px 10px; margin:6px 0; } .bien-ia { color:#1e5a22; }
.chip.caja-sistema { background:#ffb3b3; } .chip.caja-script { background:#ffe08a; } .chip.caja-ambiente { background:var(--cyan); }
ol.ciclo { counter-reset:t; list-style:none; padding:0; margin:8px 0; display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:10px; }
ol.ciclo li { counter-increment:t; background:var(--surface); border:2px solid var(--ink); border-radius:12px; padding:8px 10px; box-shadow:3px 3px 0 var(--ink); font-size:14px; }
ol.ciclo li::before { content:counter(t); font:400 22px var(--f-display); color:var(--morado-osc); display:block; }
@media (max-width:820px) { ol.ciclo { grid-template-columns:minmax(0,1fr); } }
"""

HTML = f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Taller · Gherkin, commit, pipeline y reporte</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Archivo+Black&amp;family=Nunito:wght@400;600;700;800&amp;family=JetBrains+Mono:wght@400;600&amp;display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
<div class="knot-bar"><span><img src="{LOGO}" alt="">knot academy × accenture</span><small>Bootcamp QA &amp; Automatización · Proyecto final · Taller</small></div>
<h1>El taller · <span class="acc">del Gherkin al reporte, como en un equipo real</span></h1>
<p class="idea">Escribes tu escenario, haces commit y un pipeline lo revisa, busca tus pasos, lo ejecuta y te entrega el reporte. Sin instalar nada.</p>

<section id="pantalla-entrada">
<div class="card c-cyan">
<ol class="ciclo">
<li><b>Escribe</b> tu .feature en el editor.</li>
<li><b>Commit</b>: un mensaje que diga qué cambió. Antes, la compuerta revisa que no haya datos reales.</li>
<li><b>Pipeline</b>: lint → match de pasos → ejecución.</li>
<li><b>Historial y diff</b>: qué cambió de una versión a otra.</li>
<li><b>Reporte</b>: en HTML, o para pegar en Trello o Jira.</li>
</ol>
</div>
<form class="card entrada" id="entrar" autocomplete="off">
<h2>Entrar</h2>
<label for="equipo">Tu equipo</label>
<select id="equipo"></select>
<label for="clave">La clave del equipo (la da el instructor)</label>
<input id="clave" type="password" autocomplete="off">
<p class="error-entrada" id="entrar-error" aria-live="polite"></p>
<button type="submit" class="grande">Entrar</button>
<p class="nota">El equipo y la clave separan el espacio de cada equipo. Tu trabajo queda en <b>este navegador</b>: si cambias de equipo de cómputo, usa «Descargar mi rama» y luego «Cargar una rama».</p>
</form>
</section>

<section id="pantalla-tablero" hidden>
<div class="cabeza"><h2 style="margin:0">Tablero del instructor</h2><span class="der"><button type="button" id="museo">Museo del viernes (descargar)</button><span class="ok" id="museo-estado" aria-live="polite"></span><button type="button" id="refrescar-tablero">Actualizar</button><button type="button" id="salir-tablero">Salir</button></span></div>
<div class="card" id="tablero"></div>
</section>

<section id="pantalla-taller" hidden>
<p class="card c-peach" id="aviso-almacen" hidden><b>Ojo: este navegador no deja guardar.</b> Tu trabajo vive solo mientras la pestaña esté abierta. Antes de cerrarla, usa «Descargar mi rama».</p>
<div class="cabeza">
<span class="chip" id="chip-equipo"></span><span class="chip rama" id="chip-rama"></span><span class="chip sist" id="chip-sistema"></span><span class="chip rango" id="chip-rango"></span><span class="chip" id="chip-modo"></span>
<span class="der"><button type="button" id="exportar">Descargar mi rama</button><label class="boton-archivo" id="cargar-rama">Cargar una rama<input type="file" id="importar" accept=".json,application/json"></label><button type="button" id="volver-tablero" hidden>Volver al tablero</button><button type="button" id="salir">Salir</button></span>
</div>
<p class="card c-lav" id="aviso-lectura" hidden><b>Solo lectura:</b> estás viendo la rama de este equipo desde el tablero. Lo que ves es lo mismo que ve el equipo.</p>
<div class="tabs" role="tablist" aria-label="Taller">
<button type="button" role="tab" aria-controls="panel-codigo" aria-selected="true">Código</button>
<button type="button" role="tab" aria-controls="panel-historial" aria-selected="false" tabindex="-1">Historial</button>
<button type="button" role="tab" aria-controls="panel-pipeline" aria-selected="false" tabindex="-1">Pipeline</button>
<button type="button" role="tab" aria-controls="panel-catalogo" aria-selected="false" tabindex="-1">Catálogo de pasos</button>
</div>

<div id="panel-codigo" role="tabpanel">
<div class="grid2">
<div class="card">
<span class="archivo" id="nombre-archivo"></span>
<label for="editor" class="oculto">El archivo .feature</label>
<textarea id="editor" class="editor" spellcheck="false"></textarea>
<div class="barra"><button type="button" id="revisar">Revisar (sin commit)</button></div>
<div id="salida-revisar"></div>
</div>
<div class="card">
<p class="paso">git status · git diff</p>
<p class="nota" id="estado-git" aria-live="polite"></p>
<div id="cambios"></div>
<form class="commit" id="form-commit" autocomplete="off">
<p class="paso">commit y push</p>
<div class="fila">
<div><label for="mensaje"><b>Mensaje del commit</b></label><input id="mensaje" placeholder="CP-601: el idioma va en el Dado"></div>
<div><label for="autor"><b>Quién</b></label><input id="autor" placeholder="tu nombre"></div>
</div>
<button type="submit" class="grande" id="hacer-commit">Commit y push</button>
<button type="button" id="pull" hidden>Traer cambios (git pull)</button>
</form>
<pre class="terminal" id="terminal-commit" aria-live="polite"></pre>
</div>
</div>
<div class="card c-lav" id="ia-card" hidden>
<p class="paso">ayudante de pistas · IA</p>
<p class="nota">No es un chat: lee lo que escribiste y tu último pipeline, y te da <b>pistas de a una</b> (primero una pregunta, luego dónde mirar, luego casi la respuesta). No escribe el escenario por ustedes: ustedes deciden. Nunca recibe datos reales (la compuerta lo frena antes).</p>
<div class="barra"><button type="button" id="pedir-pistas">Dame una pista</button><label class="nota"><input type="checkbox" id="pistas-auto" checked> Una pista automática después de cada commit</label><button type="button" id="ver-prompt">Ver el prompt</button></div>
<div id="ia-salida" aria-live="polite"></div>
<div id="prompt-caja" hidden>
<p class="paso">laboratorio de prompts · la IA del curso (no necesitas Copilot)</p>
<p class="nota">Este es el prompt: un rol, unas reglas, la tarea, el formato de la respuesta, el catálogo de pasos y, como <b>datos</b>, tu .feature. <b>Cámbialo y ejecútalo</b>: ¿qué pasa si quitas el catálogo o las reglas? ¿Responde igual si lo repites? Corre con la cuenta del curso (tu equipo tiene un tope diario) y la compuerta de datos reales lo revisa antes de mandarlo.</p>
<div class="barra"><label class="nota" for="lab-plantilla">Partir de:</label> <select id="lab-plantilla" class="ejemplos"><option value="pistas">el ayudante de pistas</option><option value="bordes">proponer casos de borde</option><option value="revisar">revisar mi Gherkin</option><option value="rojo">explicar el último rojo</option></select><button type="button" id="lab-restaurar">Traer este prompt (con mi .feature)</button><button type="button" id="copiar-prompt">Copiar el prompt</button><span class="ok" id="prompt-copiado" aria-live="polite"></span></div>
<label for="prompt-sistema" class="nota"><b>Instrucciones (el «sistema»)</b></label>
<textarea id="prompt-sistema" class="editor lab" spellcheck="false"></textarea>
<label for="prompt-usuario" class="nota"><b>El mensaje (la tarea, el catálogo y tu .feature)</b></label>
<textarea id="prompt-usuario" class="editor lab" spellcheck="false"></textarea>
<div class="barra"><button type="button" class="grande" id="lab-ejecutar">Ejecutar con la IA del curso</button><button type="button" id="lab-repetir" disabled>Repetir (el mismo prompt)</button><button type="button" id="lab-medir" disabled>Medir con el catálogo</button></div>
<div id="lab-salida" aria-live="polite"></div>
<div id="lab-medida" aria-live="polite"></div>
</div>
</div>
</div>

<div id="panel-historial" role="tabpanel" hidden>
<div class="grid2">
<div class="card"><p class="paso">git log</p><ul class="historial" id="historial"></ul></div>
<div class="card" id="detalle-commit"></div>
</div>
</div>

<div id="panel-pipeline" role="tabpanel" hidden>
<div class="grid2">
<div class="card">
<p class="paso">las ejecuciones</p>
<div class="barra"><button type="button" id="re-ejecutar">Volver a correr el último commit</button></div>
<div id="ejecuciones"></div>
</div>
<div class="card"><div id="detalle-run"><p class="nota">Elige una ejecución.</p></div></div>
</div>
<div class="card">
<p class="paso">el reporte</p>
<div class="barra"><button type="button" id="descargar-reporte" disabled>Descargar el reporte (HTML)</button><button type="button" id="copiar-reporte" disabled>Copiar para Trello o Jira</button><span class="ok" id="copiado" aria-live="polite"></span></div>
<div id="reporte"></div>
</div>
</div>

<div id="panel-catalogo" role="tabpanel" hidden>
<div class="card c-yel" id="catalogo"></div>
</div>
</section>

<p class="nota">Página de práctica del Bootcamp QA · Knot Academy, generada con <code>laboratorio/generar/generar_taller.py</code>. Todo corre en este navegador; no carga nada de internet salvo las fuentes. Los sistemas son de práctica: nunca escribas aquí datos, nombres ni pantallas reales de un cliente (la compuerta del commit los frena).</p>
</div>
<script id="datos-taller" type="application/json">{DATOS}</script>
<script>{REVISOR_JS}</script>
<script>{CATALOGO_JS}</script>
<script>{REGLAS_JS}</script>
<script>{API_JS}</script>
<script>{TOOLSHOP_JS}</script>
<script>{VOZ_JS}</script>
<script>{GEMELO_JS}</script>
<script>{GIT_JS}</script>
<script>{UI_JS}</script>
</body>
</html>
'''

SALIDA = RAIZ / 'laboratorio' / 'taller.html'
SALIDA.write_text(HTML, encoding='utf-8')
if PARA_ENVIAR.exists():
    shutil.copyfile(SALIDA, PARA_ENVIAR / 'taller.html')
print(f'Listo: {SALIDA.relative_to(RAIZ)} ({len(HTML) // 1024} KB) · gemelo del core: {"sí" if GEMELO_JS else "todavía no"}')
print(f'Claves de los equipos (privadas): {PRIVADO}')
