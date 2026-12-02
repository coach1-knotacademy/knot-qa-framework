"""Genera laboratorio/ejecutor_gherkin.html: el EJECUTOR DE GHERKIN en el navegador (proyecto, dic.).

La persona pega su .feature (o elige un ejemplo), lo revisa con el revisor de siempre y lo EJECUTA sin escribir código:
cada escenario (y cada fila de «Ejemplos») corre con el catálogo de pasos (laboratorio/catalogo-pasos.js) contra la
versión en línea del Banco Demo (banco-demo/reglas.js + banco-demo/public/api-estatica.js), que corre dentro de la página
con un ALMACÉN NUEVO EN MEMORIA POR ESCENARIO: no toca el localStorage del Banco Demo en línea ni el de otro escenario.
El reporte sale paso a paso (esperado contra obtenido), con «Copiar el reporte» (Markdown) y «Descargar JSON».

Todo va incrustado (el revisor, el catálogo, las reglas y la API en línea), así la página abre con doble clic (file://)
y en Pages, sin red, y nunca queda desactualizada: si cambia una regla o un paso, se vuelve a generar.
Los estilos son los de la S7 (se leen de generar_actividades_s7.py), el mismo visual Knot de las actividades de la S8.
Todos los enlaces van completos a Pages, así la copia de ../para_enviar/ es el mismo archivo.

Uso, desde la raíz del repo:  python3 laboratorio/generar/generar_ejecutor.py
En Pages se publica como ejecutor-gherkin.html (la línea va en scripts/construir-sitio.js).
"""
import ast, html, json, re, shutil, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
D = Path(__file__).parent
sys.path.insert(0, str(D))
from fichas_s7 import PROYECTO  # noqa: E402
from fichas_s8 import PAGES, ACTIVIDADES as ACTIVIDADES_S8, SALAS  # noqa: E402

leer = lambda r: (RAIZ / r).read_text(encoding='utf-8')
LOGO = re.search(r'<img src="(data:image/png;base64,[^"]+)"', (D / 'plantilla.html').read_text(encoding='utf-8')).group(1)
PARA_ENVIAR = RAIZ.parent / 'para_enviar'
BANCO_EN_LINEA = PAGES + 'banco/index.html'


def css_de_la_s7():
    """El CSS de las actividades de la S7, leído de su generador (sin ejecutarlo): el mismo visual Knot."""
    arbol = ast.parse((D / 'generar_actividades_s7.py').read_text(encoding='utf-8'))
    for nodo in arbol.body:
        if isinstance(nodo, ast.Assign) and any(getattr(t, 'id', '') == 'CSS' for t in nodo.targets):
            return ast.literal_eval(nodo.value)
    raise SystemExit('No encontré CSS en generar_actividades_s7.py')


# ---------- Lo que se incrusta (del repo, tal cual) ----------
REVISOR_JS = leer('laboratorio/revisor-escenarios.js')
CATALOGO_JS = leer('laboratorio/catalogo-pasos.js')
# reglas.js termina en module.exports: se envuelve igual que en scripts/construir-sitio.js (window.ReglasBanco).
REGLAS_JS = '(() => { const module = { exports: {} };\n' + leer('banco-demo/reglas.js') + '\nwindow.ReglasBanco = module.exports; })();\n'
API_JS = leer('banco-demo/public/api-estatica.js')
# En el ejecutor NO se crea window.apiEstatica (la del localStorage del navegador): solo la fábrica, para un almacén por escenario.
LINEA_DEL_BANCO_EN_LINEA = 'window.apiEstatica = window.crearApiEstatica(localStorage);'
assert LINEA_DEL_BANCO_EN_LINEA in API_JS, 'api-estatica.js ya no tiene la línea de window.apiEstatica: revisa crearApiEstatica'
API_JS = API_JS.replace(LINEA_DEL_BANCO_EN_LINEA, '// (en el ejecutor no se usa el localStorage del navegador: cada escenario tiene su almacén)')
for nombre, js in [('revisor-escenarios.js', REVISOR_JS), ('catalogo-pasos.js', CATALOGO_JS), ('reglas.js', REGLAS_JS), ('api-estatica.js', API_JS)]:
    assert '</script' not in js.lower(), f'{nombre} no puede contener </script>'
assert 'RevisorDeEscenarios' in REVISOR_JS and 'leer' in REVISOR_JS, 'revisor-escenarios.js ya no expone leer()'
assert 'CatalogoDePasos' in CATALOGO_JS and 'crearApiEstatica' in API_JS, 'Falta el catálogo o la fábrica de la API en línea'

# ---------- Los ejemplos para elegir ----------
CABEZA = '# language: es\n'


def con_caracteristica(titulo, cuerpo):
    return f'{CABEZA}Característica: {titulo}\n\n' + '\n'.join(('  ' + l) if l.strip() else '' for l in cuerpo.strip('\n').split('\n')) + '\n'


EJEMPLOS = []
# S9: un arranque por sala (la fila 1 en verde y un rojo sembrado para clasificar). Van primero: es lo de la clase.
for _id, _nombre, _archivo in [('s9-sala1', 'Sala 1 · Recargas (CP-140, CP-141)', 'sala1-recargas.feature'),
                               ('s9-sala2', 'Sala 2 · Transferencias y saldo (CP-150 a CP-152)', 'sala2-transferencias.feature'),
                               ('s9-sala3', 'Sala 3 · Ingreso y código de seguridad (CP-160, CP-161)', 'sala3-ingreso.feature'),
                               ('s9-sala4', 'Sala 4 · Firma con tarjeta de coordenadas (CP-170, CP-171)', 'sala4-firma.feature')]:
    EJEMPLOS.append({'id': _id, 'grupo': 'S9 · Las salas: arranca aquí', 'nombre': _nombre, 'texto': leer('laboratorio/generar/s09_salas/' + _archivo)})
for s in SALAS:
    EJEMPLOS.append({'id': f's8-{s["id"]}', 'grupo': 'S8 · Las salas (Esquemas con Ejemplos)',
                     'nombre': f'{s["sala"]} · {s["id"]} · {s["titulo"]}', 'texto': con_caracteristica(s['titulo'], s['solucion'])})
EJEMPLOS.append({'id': 's8-todas', 'grupo': 'S8 · Las salas (Esquemas con Ejemplos)', 'nombre': 'Las 5 salas juntas',
                 'texto': leer('laboratorio/generar/s08_solucion/especificaciones/recargas-datos.feature')})
EJEMPLOS.append({'id': 's7', 'grupo': 'S7 · Los CP en Gherkin', 'nombre': 'CP-101 a CP-106 (el CP-106 sale rojo: BUG-04)',
                 'texto': leer('laboratorio/generar/s07_solucion/especificaciones/recargas.feature')})
EJEMPLOS.append({'id': 'reglas', 'grupo': 'Reglas nuevas del Banco Demo', 'nombre': 'Bloqueo del código, tope diario, beneficiario y hora de corte',
                 'texto': leer('especificaciones/reglas-nuevas.feature')})
EJEMPLOS.append({'id': 'firma', 'grupo': 'Reglas nuevas del Banco Demo', 'nombre': 'Firma con tarjeta de coordenadas (CP-130 a CP-136)',
                 'texto': leer('especificaciones/firma-coordenadas.feature')})
EJEMPLOS.append({'id': 'inventado', 'grupo': 'Para practicar', 'nombre': 'Un paso que no está en el catálogo',
                 'texto': con_caracteristica('Un paso inventado', """@CP-101
Escenario: Una recarga normal, escrita con un paso que no está en el catálogo
  Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
  Cuando recargo 10 mil pesos al Claro 3001234567
  Entonces ve el comprobante «Recarga exitosa»
  Y su saldo de Ahorros queda en $1.490.000""")})
EJEMPLOS.append({'id': 'mio', 'grupo': 'Para practicar', 'nombre': 'Mi escenario (en blanco)',
                 'texto': con_caracteristica('Mi caso de prueba', """@CP-___
Escenario: ___
  Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros
  Cuando ___
  Entonces ___""")})
assert len({e['id'] for e in EJEMPLOS}) == len(EJEMPLOS)

grupos = []
for e in EJEMPLOS:
    if e['grupo'] not in grupos:
        grupos.append(e['grupo'])
opciones_ejemplos = ''.join(
    f'<optgroup label="{html.escape(g)}">' + ''.join(f'<option value="{e["id"]}">{html.escape(e["nombre"])}</option>' for e in EJEMPLOS if e['grupo'] == g) + '</optgroup>'
    for g in grupos)

DATOS = json.dumps({'ejemplos': {e['id']: e['texto'] for e in EJEMPLOS}, 'nombres': {e['id']: e['nombre'] for e in EJEMPLOS}},
                   ensure_ascii=False).replace('</', '<\\/')

CSS = css_de_la_s7() + """
/* El ejecutor de Gherkin */
.tabs { display:flex; gap:8px; flex-wrap:wrap; margin:18px 0 4px; border-bottom:2px solid var(--ink); padding-bottom:10px; }
.tabs button[role=tab] { border-radius:999px; padding:7px 16px; font-size:15px; }
.tabs button[aria-selected=true] { background:var(--morado-osc); color:#fff; }
ol.tres { counter-reset:t; list-style:none; padding:0; margin:8px 0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; }
ol.tres li { counter-increment:t; background:var(--surface); border:2px solid var(--ink); border-radius:12px; padding:10px 12px; box-shadow:3px 3px 0 var(--ink); min-width:0; }
ol.tres li::before { content:counter(t); font:400 24px var(--f-display); color:var(--morado-osc); display:block; }
@media (max-width:820px) { ol.tres { grid-template-columns:minmax(0,1fr); } }
select.ejemplos { font:15px var(--f-body); border:2px solid var(--ink); border-radius:8px; padding:6px 8px; background:var(--surface); color:var(--ink); max-width:100%; min-width:0; }
textarea.gherkin { min-height:420px; }
.total { font:400 clamp(19px,2.6vw,24px)/1.2 var(--f-display); }
.resumen.r-corre { background:var(--cyan); }
.esc { border:2px solid var(--ink); border-radius:12px; background:var(--surface); padding:10px 12px; margin:10px 0; }
.esc.e-verde { border-left:10px solid var(--ok); } .esc.e-rojo { border-left:10px solid var(--bad); } .esc.e-pendiente { border-left:10px solid #9a968b; }
.esc h4 { margin:0 0 6px; font-size:16px; overflow-wrap:anywhere; } .esc .chips { display:flex; flex-wrap:wrap; gap:6px; margin:0 0 6px; }
ul.pasos-ej { list-style:none; padding:0; margin:0; }
ul.pasos-ej li { display:flex; gap:8px; align-items:flex-start; padding:5px 8px; border-radius:8px; margin:3px 0; font:13px/1.45 var(--f-mono); overflow-wrap:anywhere; }
ul.pasos-ej li .ic { flex:none; font:800 12px/1 var(--f-body); border:2px solid currentColor; border-radius:999px; padding:3px 7px; margin-top:1px; min-width:2.2em; text-align:center; }
ul.pasos-ej li > div { min-width:0; }
.p-verde { background:#eefbe3; color:#1e5a22; } .p-rojo, .p-no-definido { background:#ffe9e3; color:#9c1616; } .p-omitido { background:#f1efe8; color:#6b6f7b; }
.p-verde .tx, .p-rojo .tx, .p-no-definido .tx { color:var(--ink); }
.vs { display:grid; grid-template-columns:max-content minmax(0,1fr); gap:2px 10px; margin:6px 0 2px; font:12.5px/1.45 var(--f-mono); color:var(--ink); }
.vs b { font-family:var(--f-body); font-weight:800; }
.sug { margin:4px 0 0; font:13px/1.45 var(--f-body); color:var(--ink); }
.cat-grupo h3 { margin-top:18px; }
.paso-cat { border:2px solid var(--ink); border-radius:12px; background:var(--surface); padding:10px 12px; margin:8px 0; }
.paso-cat code.patron { font-size:13.5px; font-weight:600; background:var(--yellow); }
.paso-cat .ej { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:6px 0 0; }
.paso-cat .ej code { white-space:pre-wrap; }
.tipo-dado { background:var(--lav); } .tipo-cuando { background:var(--lime); } .tipo-entonces { background:var(--peach); }
table.params td:first-child { white-space:nowrap; font-family:var(--f-mono); font-size:14px; }
"""

JS = r"""
(function () {
  function guardar(clave, valor) { try { localStorage.setItem(clave, valor); } catch (e) {} }
  function recuperar(clave) { try { return localStorage.getItem(clave); } catch (e) { return null; } }
  var DATOS = JSON.parse(document.getElementById('datos-ejecutor').textContent);
  var R = window.RevisorDeEscenarios, C = window.CatalogoDePasos;
  var area = document.getElementById('gherkin'), selector = document.getElementById('ejemplo');
  var salida = document.getElementById('salida'), total = document.getElementById('total'), estado = document.getElementById('estado');
  var deshacer = document.getElementById('deshacer'), botonEjecutar = document.getElementById('ejecutar');
  var BORRADOR = 'ejecutor-gherkin:borrador', ELEGIDO = 'ejecutor-gherkin:ejemplo';
  var ultimoReporte = null, respaldo = null;

  function el(etiqueta, clase, texto) { var n = document.createElement(etiqueta); if (clase) n.className = clase; if (texto !== undefined) n.textContent = texto; return n; }
  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function copiar(texto, aviso) {
    var listo = function () { if (aviso) { aviso.textContent = 'Copiado'; setTimeout(function () { aviso.textContent = ''; }, 2500); } };
    var aMano = function () {
      var t = document.createElement('textarea'); t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.left = '-9999px';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); listo(); } catch (e) { if (aviso) aviso.textContent = 'Selecciónalo y usa Ctrl + C'; }
      document.body.removeChild(t);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(listo, aMano); else aMano();
  }

  // ---------- Pestañas ----------
  var tabs = document.querySelectorAll('[role=tab]');
  function mostrar(id) {
    tabs.forEach(function (t) {
      var activa = t.getAttribute('aria-controls') === id;
      t.setAttribute('aria-selected', activa ? 'true' : 'false'); t.tabIndex = activa ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !activa;
    });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { mostrar(t.getAttribute('aria-controls')); }); });

  // ---------- El editor: un ejemplo o el borrador ----------
  function cargar(id, mensaje) {
    respaldo = area.value; area.value = DATOS.ejemplos[id]; guardar(BORRADOR, area.value); guardar(ELEGIDO, id);
    deshacer.hidden = !respaldo || respaldo === area.value; limpiar();
    estado.textContent = mensaje || ('Cargado: ' + DATOS.nombres[id] + '. Pulsa «Ejecutar».');
  }
  var elegido = recuperar(ELEGIDO), borrador = recuperar(BORRADOR);
  if (elegido && DATOS.ejemplos[elegido]) selector.value = elegido;
  if (borrador && borrador.trim()) { area.value = borrador; estado.textContent = 'Tu borrador (se guarda solo en este navegador).'; }
  else { area.value = DATOS.ejemplos[selector.value]; }
  selector.addEventListener('change', function () { cargar(selector.value); });
  area.addEventListener('input', function () { guardar(BORRADOR, area.value); });
  document.getElementById('volver').addEventListener('click', function () { cargar(selector.value, 'Volvió el ejemplo. Si fue sin querer: «Deshacer».'); });
  deshacer.addEventListener('click', function () {
    if (respaldo === null) return;
    area.value = respaldo; guardar(BORRADOR, respaldo); respaldo = null; deshacer.hidden = true; limpiar(); estado.textContent = 'Volvió tu texto.';
  });
  function limpiar() { salida.textContent = ''; total.hidden = true; ultimoReporte = null; botonesReporte(false); }
  function botonesReporte(si) { document.getElementById('copiar-md').disabled = !si; document.getElementById('descargar-json').disabled = !si; }
  botonesReporte(false);

  // ---------- Revisar (el revisor de siempre) ----------
  document.getElementById('revisar').addEventListener('click', function () {
    var res = R.revisar(area.value), errores = 0, avisos = 0, pruebas = 0;
    salida.textContent = ''; ultimoReporte = null; botonesReporte(false);
    if (!res.length) salida.appendChild(el('p', 'escenario h-error', 'No encontré ningún «Escenario:» ni «Esquema del escenario:».'));
    res.forEach(function (e) {
      pruebas += e.pruebas;
      var caja = el('div', 'escenario'); caja.appendChild(el('h4', '', (e.esquema ? 'Esquema' : 'Escenario') + ' (línea ' + e.linea + '): ' + e.titulo + ' · ' + plural(e.pruebas, 'prueba', 'pruebas')));
      var ul = el('ul', 'hallazgos');
      e.hallazgos.forEach(function (x) {
        if (x.nivel === 'error') errores++; if (x.nivel === 'aviso') avisos++;
        var li = el('li', 'h-' + x.nivel); li.appendChild(el('span', 'nivel', (x.nivel === 'ok' ? '✓ ' : x.nivel === 'aviso' ? '! ' : '✗ ') + x.nivel)); li.appendChild(el('span', 't', x.texto)); ul.appendChild(li);
      });
      caja.appendChild(ul); salida.appendChild(caja);
    });
    total.hidden = false; total.className = 'resumen ' + (errores ? 'r-error' : avisos ? 'r-aviso' : 'r-ok');
    total.querySelector('.total').textContent = 'Revisión: ' + plural(errores, 'error', 'errores') + ', ' + plural(avisos, 'aviso', 'avisos') + ' · ' + (pruebas === 1 ? 'sale 1 prueba' : 'salen ' + pruebas + ' pruebas');
    estado.textContent = errores ? 'El revisor encontró cosas por corregir. Igual puedes ejecutarlo.' : 'Revisado. Ahora «Ejecutar».';
  });

  // ---------- Ejecutar: cada escenario con su propio banco, en memoria ----------
  var ICONO = { verde: '✓', rojo: '✗', 'no definido': '?', omitido: '–' };
  var NOMBRE = { verde: 'verde', rojo: 'rojo', 'no definido': 'no definido', omitido: 'no corrió' };
  function pintarEscenario(r) {
    var caja = el('div', 'esc e-' + r.estado);
    caja.appendChild(el('h4', '', (r.estado === 'verde' ? '✓ ' : r.estado === 'rojo' ? '✗ ' : '… ') + r.titulo));
    var chips = el('div', 'chips');
    var lista = [r.estado === 'pendiente' ? 'sin ejecutar' : 'en ' + r.estado, 'línea ' + r.linea];
    if (r.fila) lista.push('fila ' + r.fila.numero + ' de Ejemplos');
    (r.etiquetas || []).forEach(function (t) { lista.push(t); });
    lista.forEach(function (t) { chips.appendChild(el('span', 'chip', t)); });
    caja.appendChild(chips);
    if (r.estado === 'pendiente') caja.appendChild(el('p', 'nota', r.mensaje + '.'));
    var ul = el('ul', 'pasos-ej');
    r.pasos.forEach(function (p) {
      var li = el('li', 'p-' + p.estado.replace(' ', '-'));
      li.appendChild(el('span', 'ic', ICONO[p.estado] || '–'));
      var d = el('div'); d.appendChild(el('div', 'tx', p.texto));
      if (p.estado === 'rojo') {
        var vs = el('div', 'vs');
        if (p.esperado !== undefined) { vs.appendChild(el('b', '', 'Esperado')); vs.appendChild(el('span', '', String(p.esperado))); vs.appendChild(el('b', '', 'Obtenido')); vs.appendChild(el('span', '', String(p.obtenido))); }
        else { vs.appendChild(el('b', '', 'Falla')); vs.appendChild(el('span', '', p.mensaje)); }
        d.appendChild(vs);
        if (p.esperado !== undefined && p.mensaje) d.appendChild(el('p', 'sug', p.mensaje));
      }
      if (p.estado === 'no definido') {
        d.appendChild(el('p', 'sug', 'Paso no definido: no está en el catálogo de pasos.' + (p.sugerencia ? ' ¿Quisiste decir «' + p.sugerencia + '»? (búscalo en «Catálogo de pasos»)' : '')));
      }
      li.title = NOMBRE[p.estado] || '';
      li.appendChild(d); ul.appendChild(li);
    });
    caja.appendChild(ul);
    salida.appendChild(caja);
  }
  function bancoNuevo() {
    // Un almacén nuevo por escenario: nada se comparte con el Banco Demo en línea ni con otro escenario.
    var almacen = C.almacenEnMemoria();
    var api = window.crearApiEstatica(almacen, { esperar: function () { return Promise.resolve(); } });
    return C.bancoEnLinea(api, almacen);
  }
  botonEjecutar.addEventListener('click', function () {
    var casos = C.casos(area.value);
    salida.textContent = ''; ultimoReporte = null; botonesReporte(false);
    if (!casos.length) { total.hidden = true; salida.appendChild(el('p', 'escenario h-error', 'No encontré ningún «Escenario:» ni «Esquema del escenario:» para ejecutar.')); return; }
    botonEjecutar.disabled = true; total.hidden = false; total.className = 'resumen r-corre';
    var hechos = 0;
    total.querySelector('.total').textContent = 'Ejecutando ' + plural(casos.length, 'escenario', 'escenarios') + '…';
    C.ejecutar(area.value, bancoNuevo, {
      alTerminar: function (r) { hechos++; pintarEscenario(r); total.querySelector('.total').textContent = 'Ejecutando… ' + hechos + ' de ' + casos.length; },
    }).then(function (reporte) {
      ultimoReporte = reporte; botonesReporte(true);
      total.className = 'resumen ' + (reporte.resumen.rojos ? 'r-error' : reporte.resumen.pendientes ? 'r-aviso' : 'r-ok');
      total.querySelector('.total').textContent = reporte.resumen.texto;
      estado.textContent = 'Listo: ' + reporte.resumen.texto + '. Copia el reporte para Trello o Jira.';
    }, function (e) {
      total.className = 'resumen r-error'; total.querySelector('.total').textContent = 'El ejecutor se detuvo: ' + e.message;
    }).then(function () { botonEjecutar.disabled = false; });
  });

  // ---------- El reporte: Markdown y JSON ----------
  document.getElementById('copiar-md').addEventListener('click', function () { if (ultimoReporte) copiar(C.aMarkdown(ultimoReporte), document.getElementById('md-ok')); });
  document.getElementById('descargar-json').addEventListener('click', function () {
    if (!ultimoReporte) return;
    var datos = Object.assign({ herramienta: 'Ejecutor de Gherkin · Bootcamp QA', sistema: 'Banco Demo (versión en línea, de práctica)', feature: area.value }, ultimoReporte);
    var blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'reporte-gherkin-' + ultimoReporte.fecha.slice(0, 16).replace(/[-:T]/g, '') + '.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  // ---------- El catálogo de pasos: verlo e insertar el ejemplo ----------
  var cat = document.getElementById('catalogo-lista'), TIPOS = ['Dado', 'Cuando', 'Entonces'];
  var params = document.getElementById('parametros');
  C.parametros().forEach(function (p) {
    var tr = el('tr'); tr.appendChild(el('td', '', '{' + p.nombre + '}')); tr.appendChild(el('td', '', p.ayuda)); var td = el('td'); td.appendChild(el('code', '', p.ejemplo)); tr.appendChild(td); params.appendChild(tr);
  });
  var pasos = C.listar();
  document.getElementById('cuantos').textContent = plural(pasos.length, 'paso', 'pasos');
  TIPOS.forEach(function (tipo) {
    var grupo = el('div', 'cat-grupo'); grupo.appendChild(el('h3', '', tipo + ' · ' + (tipo === 'Dado' ? 'la precondición' : tipo === 'Cuando' ? 'lo que hace el cliente' : 'el resultado, con su dato')));
    pasos.filter(function (p) { return p.tipo === tipo; }).forEach(function (p) {
      var c = el('div', 'paso-cat'); var meta = el('div', 'meta');
      meta.appendChild(el('span', 'chip tipo-' + tipo.toLowerCase(), tipo)); meta.appendChild(el('span', 'chip', p.grupo)); c.appendChild(meta);
      var pat = el('p'); pat.style.margin = '4px 0'; pat.appendChild(el('code', 'patron', p.patrones[0])); c.appendChild(pat);
      if (p.patrones.length > 1) { var otras = el('p', 'nota', 'También: '); p.patrones.slice(1).forEach(function (x, i) { if (i) otras.appendChild(document.createTextNode(' · ')); otras.appendChild(el('code', '', x)); }); c.appendChild(otras); }
      c.appendChild(el('p', '', p.descripcion));
      [p.ejemplo].concat(p.ejemplos).forEach(function (ej) {
        var fila = el('div', 'ej'); fila.appendChild(el('code', '', ej));
        var b = el('button', '', 'Insertar'); b.type = 'button'; b.setAttribute('aria-label', 'Insertar en el editor: ' + ej);
        b.addEventListener('click', function () { insertar(ej); });
        fila.appendChild(b); c.appendChild(fila);
      });
      grupo.appendChild(c);
    });
    cat.appendChild(grupo);
  });
  function insertar(linea) {
    mostrar('panel-ejecutar');
    // Va en una línea nueva debajo del cursor (o en la línea vacía donde está), con la sangría de los pasos.
    var v = area.value, pos = area.selectionStart != null ? area.selectionStart : v.length;
    var inicio = v.lastIndexOf('\n', pos - 1) + 1, fin = v.indexOf('\n', pos); if (fin < 0) fin = v.length;
    var actual = v.slice(inicio, fin), sangria = actual.trim() ? actual.match(/^\s*/)[0] : actual;
    if (/^\s*(@|Escenario|Esquema|Ejemplo|Característica|Caracteristica)/i.test(actual)) sangria += '  ';
    if (!sangria) sangria = '    ';
    var cursor;
    if (actual.trim()) { area.value = v.slice(0, fin) + '\n' + sangria + linea + v.slice(fin); cursor = fin + 1 + sangria.length + linea.length; }
    else { area.value = v.slice(0, inicio) + sangria + linea + v.slice(fin); cursor = inicio + sangria.length + linea.length; }
    area.focus(); area.setSelectionRange(cursor, cursor);
    guardar(BORRADOR, area.value); limpiar(); estado.textContent = 'Insertado: «' + linea + '». Cambia los datos y pulsa «Ejecutar».';
  }
})();
"""

HTML = f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ejecutor de Gherkin</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Archivo+Black&amp;family=Nunito:wght@400;600;700;800&amp;family=JetBrains+Mono:wght@400;600&amp;display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
<div class="knot-bar"><span><img src="{LOGO}" alt="">knot academy × accenture</span><small>Bootcamp QA &amp; Automatización · Proyecto · Gherkin que se ejecuta</small></div>
<h1>Ejecutor de Gherkin · <span class="acc">tu escenario contra el Banco Demo</span></h1>
<p class="idea">Tú escribes el Gherkin. El código está del lado del curso, en un catálogo de pasos que puedes ver.</p>
<div class="card c-cyan">
<p style="margin-top:0"><b>Cómo se usa, sin instalar nada:</b></p>
<ol class="tres">
<li><b>Pega tu .feature</b> en el editor, o elige un ejemplo (las salas de la S8, los CP de la S7, las reglas nuevas).</li>
<li><b>Revisar</b>: el revisor de siempre dice si está bien escrito (ID, Dado, Cuando, Entonces, Ejemplos).</li>
<li><b>Ejecutar</b>: cada escenario y cada fila corre contra el Banco Demo y sale en verde o en rojo, paso a paso. <b>Copiar el reporte</b> lo deja listo para Trello o Jira.</li>
</ol>
<p class="nota">Cada escenario corre con un banco nuevo, en la memoria de esta página: no toca el Banco Demo en línea ni lo que hiciste allí, y un escenario no ve los datos de otro. Si un paso no está en el catálogo, sale «Paso no definido» con el paso más parecido.</p>
<a class="boton blanco" href="{BANCO_EN_LINEA}">Banco Demo en línea</a><a class="boton blanco" href="{ACTIVIDADES_S8}">Actividades S8</a><a class="boton blanco" href="{PROYECTO}">Kit de proyecto</a>
</div>

<div class="tabs" role="tablist" aria-label="Ejecutor">
<button type="button" role="tab" id="tab-ejecutar" aria-controls="panel-ejecutar" aria-selected="true">Ejecutar</button>
<button type="button" role="tab" id="tab-catalogo" aria-controls="panel-catalogo" aria-selected="false" tabindex="-1">Catálogo de pasos</button>
</div>

<section id="panel-ejecutar" role="tabpanel" aria-labelledby="tab-ejecutar">
<div class="grid2 revisor">
<div class="card">
<p class="paso">tu .feature</p>
<p><label for="ejemplo"><b>Un ejemplo:</b></label> <select id="ejemplo" class="ejemplos">{opciones_ejemplos}</select></p>
<label for="gherkin" class="nota">Escribe o pega aquí. Se guarda solo en este navegador.</label>
<textarea id="gherkin" class="gherkin" spellcheck="false"></textarea>
<div class="barra">
<button type="button" id="revisar">Revisar</button>
<button type="button" class="grande" id="ejecutar">Ejecutar</button>
<button type="button" id="volver">Volver al ejemplo</button>
<button type="button" id="deshacer" hidden>Deshacer</button>
</div>
<p class="nota" id="estado" aria-live="polite"></p>
</div>
<div class="card">
<p class="paso">el reporte</p>
<div class="barra">
<button type="button" id="copiar-md">Copiar el reporte</button><span class="ok" id="md-ok" aria-live="polite"></span>
<button type="button" id="descargar-json">Descargar JSON</button>
</div>
<div class="resumen" id="total" hidden aria-live="polite"><span class="total"></span></div>
<div id="salida"><p class="nota">Pulsa «Ejecutar» y aquí sale cada escenario, paso a paso: en verde lo que el banco hizo como dice el escenario; en rojo, el esperado contra lo obtenido.</p></div>
</div>
</div>
</section>

<section id="panel-catalogo" role="tabpanel" aria-labelledby="tab-catalogo" hidden>
<div class="card c-yel">
<h2>Catálogo de pasos · <span class="acc" id="cuantos"></span></h2>
<p>Estos son los pasos que el ejecutor sabe correr. Un paso de tu escenario tiene que decir lo mismo que uno de estos, con tus datos en los <code>{{parámetros}}</code>. «Y» y «Pero» valen lo que el paso de arriba. <b>Insertar</b> pone el ejemplo en el editor, donde está el cursor.</p>
<table class="params"><thead><tr><th>Parámetro</th><th>Qué va</th><th>Por ejemplo</th></tr></thead><tbody id="parametros"></tbody></table>
<p class="nota">El reloj es el reloj de pruebas de cada escenario: arranca a las 10:00 a. m. y solo se mueve con «son las…» y «pasan … minutos». Nadie espera de verdad.</p>
</div>
<div id="catalogo-lista"></div>
</section>

<p class="nota">Página de práctica del Bootcamp QA · Knot Academy, generada con <code>laboratorio/generar/generar_ejecutor.py</code> desde <code>laboratorio/catalogo-pasos.js</code>, <code>laboratorio/revisor-escenarios.js</code> y el Banco Demo (<code>banco-demo/reglas.js</code>, <code>banco-demo/public/api-estatica.js</code>). No carga nada de internet salvo las fuentes. Los datos son de práctica: nunca escribas aquí datos, pantallas ni casos del banco. Lo que escribas queda solo en este navegador.</p>
</div>
<script type="application/json" id="datos-ejecutor">{DATOS}</script>
<script>
{REVISOR_JS}
</script>
<script>
{CATALOGO_JS}
</script>
<script>
{REGLAS_JS}
</script>
<script>
{API_JS}
</script>
<script>{JS}</script>
</body>
</html>
'''

# ---------- Comprobaciones antes de escribir ----------
RELATIVO = re.compile(r'href="(?!https?://|#|data:)([^"]+)"')
assert not RELATIVO.findall(HTML), f'Enlaces relativos (no funcionan con doble clic): {RELATIVO.findall(HTML)}'
assert 'claude.ai' not in HTML, 'Enlace de claude.ai'
assert 'window.apiEstatica =' not in HTML, 'El ejecutor no debe crear la API del localStorage del navegador'

salida = RAIZ / 'laboratorio' / 'ejecutor_gherkin.html'
salida.write_text(HTML, encoding='utf-8')
if PARA_ENVIAR.is_dir():
    shutil.copyfile(salida, PARA_ENVIAR / 'ejecutor_gherkin.html')
print(f'ejecutor_gherkin.html listo ({len(EJEMPLOS)} ejemplos, {len(HTML) // 1024} KB; copia en para_enviar: {PARA_ENVIAR.is_dir()})')
