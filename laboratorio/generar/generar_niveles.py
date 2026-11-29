"""Genera laboratorio/niveles.html (en Pages: niveles.html): los proyectos por niveles, para elegir el martes 1 y presentar el 10.

Todo el contenido sale de fichas_niveles.py (y de fichas_s8 / fichas_s9 para la vía D, las láminas y el formato de la S10).
Decisiones en ../../../sesion_08/council_proyectos.md (veredicto del presidente, 29 nov).
Usa el mismo molde visual que proyecto.html (generar_proyecto.py). En Pages los enlaces del sitio van relativos; en la copia
de ../para_enviar/ apuntan a la dirección completa de Pages, para que funcione con doble clic. Los de GitHub van completos.
No carga nada de internet (solo las fuentes de Google, y si no cargan se usan las del sistema).

Uso, desde la raíz del repo:  python3 laboratorio/generar/generar_niveles.py
"""
import html, json, re, sys
from pathlib import Path

D = Path(__file__).parent
sys.path.insert(0, str(D))
from generar_proyecto import pagina, boton_copiar, RAIZ, PARA_ENVIAR, enlace  # noqa: E402
from fichas_niveles import (PAGES, R, a_html, LOGRO, LOGRO_NOTA, NIVELES, PROYECTOS, ELEGIR, LINEA_MOLDE, MODALIDADES,  # noqa: E402
                            VIA_ESPECIFICADOR, VIA_D_PASOS, ARCO, ARCO_NOTA, LAMINAS_S10, FORMATO_S10, TICKET, MAPEO, FUENTES_JSON,
                            LO_DEL_INSTRUCTOR, SIN_CUENTA_NOTA, CALENDARIO, REGLAS)

e = lambda t: html.escape(t, quote=True)
NIVEL_IDS = [n['id'] for n in NIVELES]


# ─────────────────────────── Revisión de la ficha (antes de generar) ───────────────────────────
def revisar_ficha():
    assert NIVEL_IDS == ['sin-codigo', 'medio', 'avanzado'], NIVEL_IDS
    assert [p['id'] for p in PROYECTOS] == ['gherkin', 'voz', 'movil', 'integraciones']
    scripts = {
        'raiz': json.loads((RAIZ / 'package.json').read_text(encoding='utf-8'))['scripts'],
        'agente-voz': json.loads((RAIZ / 'agente-voz' / 'package.json').read_text(encoding='utf-8'))['scripts'],
        'movil-reto': json.loads((RAIZ / 'movil-reto' / 'package.json').read_text(encoding='utf-8'))['scripts'],
    }
    carpeta = {'gherkin': 'raiz', 'voz': 'agente-voz', 'movil': 'movil-reto', 'integraciones': 'raiz'}
    for p in PROYECTOS:
        assert set(p['celdas']) == set(NIVEL_IDS), p['id']
        for nivel, c in p['celdas'].items():
            assert c['hace'] and c['con'] and c['evidencia'], (p['id'], nivel)
            for _, ruta in c['con']:
                assert ruta == '' or ruta in R or ruta.startswith(('https://', '#')), (p['id'], nivel, ruta)
        assert 3 <= len(p['hoy']) <= 5, (p['id'], len(p['hoy']))
        assert 3 <= len(p['hoy_avanzado']) <= 5, (p['id'], len(p['hoy_avanzado']))
        assert not any(re.search(r'\bnp[mx]', t) for t in p['hoy']), f'{p["id"]}: npm en los pasos sin código y medio'
        comandos = '\n'.join(c for _, c in p['hoy_avanzado'])
        assert 'npm.cmd' in comandos or 'npx.cmd' in comandos, p['id']
        assert not re.search(r'(?<![\w.-])np[mx](?!\.cmd)\b', comandos), f'{p["id"]}: usa npm.cmd / npx.cmd en Windows'
        for corrido in re.findall(r'npm\.cmd run ([\w:-]+)', comandos):
            assert corrido in scripts[carpeta[p['id']]], f'{p["id"]}: «npm.cmd run {corrido}» no está en package.json de {carpeta[p["id"]]}'


# ─────────────────────────── Piezas ───────────────────────────
def con_html(lista, base):
    partes = []
    for texto, ruta in lista:
        if not ruta:
            partes.append(f'<span class="chip">{a_html(texto)}</span>')
        else:
            destino = R.get(ruta, ruta)
            partes.append(f'<a href="{e(enlace(destino, base))}">{a_html(texto)}</a>')
    return ' · '.join(partes)


def comando(cid, texto):
    return (f'<div class="cmd"><pre class="code" id="{cid}">{e(texto)}</pre>'
            f'<div class="cmd-copiar">{boton_copiar(cid)}</div></div>')


CSS_EXTRA = """
table.mapa { table-layout:fixed; } table.mapa th.proy { width:13em; white-space:normal; } table.mapa td, table.mapa th { font-size:15px; }
table.mapa th.proy a { color:var(--ink); font:400 17px/1.2 var(--f-display); text-decoration:none; } table.mapa th.proy a:hover { color:var(--morado-osc); }
table.mapa thead th { color:var(--ink); font:400 17px var(--f-display); } table.mapa thead th small { display:block; font:600 13px var(--f-body); color:var(--muted); }
.celda p { margin:0 0 8px; } .celda p:last-child { margin:0; } .celda .k { display:block; font-weight:800; font-size:13px; color:var(--morado-osc); }
@media (max-width:820px) { table.mapa { table-layout:auto; } table.mapa th.proy { width:auto; display:block; padding:10px 8px 2px; border-top:0; } }
.niveles .card h3 { margin-top:0; }
.proy-hoy { border-top:3px solid var(--ink); padding-top:6px; margin:28px 0 8px; } .proy-hoy:first-of-type { border-top:0; } .proy-hoy h3 { font-size:22px; margin:10px 0 4px; } .proy-hoy .grid2 { align-items:start; }
.cmd { position:relative; margin:4px 0 12px; } .cmd pre.code { margin:4px 0 0; } .cmd-copiar { margin-top:4px; } .cmd-copiar button.grande { padding:4px 12px; font-size:13px; box-shadow:2px 2px 0 var(--ink); margin:0; }
ol.hoy { padding-left:22px; } ol.hoy > li { margin:8px 0; } ol.hoy > li::marker { font-family:var(--f-display); color:var(--morado-osc); }
.eleccion { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin:12px 0; }
.eleccion label { display:flex; flex-direction:column; gap:4px; font-weight:800; font-size:14px; min-width:0; }
.eleccion select { font:16px var(--f-body); border:2px solid var(--ink); border-radius:8px; padding:7px 8px; background:var(--surface); color:var(--ink); min-width:0; max-width:100%; }
@media (max-width:820px) { .eleccion { grid-template-columns:minmax(0,1fr); } }
.linea { font:700 17px/1.4 var(--f-mono); background:var(--surface); border:2px solid var(--ink); border-radius:10px; padding:10px 12px; margin:8px 0; overflow-wrap:anywhere; }
.arco { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; counter-reset:arco; }
.arco .card { margin:0; } .arco .card h3 { margin-top:0; } .arco .chip { display:inline-block; margin-top:6px; }
@media (max-width:980px) { .arco { grid-template-columns:repeat(2,minmax(0,1fr)); } } @media (max-width:560px) { .arco { grid-template-columns:minmax(0,1fr); } }
td.fecha { white-space:nowrap; font-weight:800; } @media (max-width:820px) { td.fecha { white-space:normal; } }
"""

JS_EXTRA = """
(function () {
  // La línea de la elección: «proyecto · nivel · solo o en equipo». Se recuerda solo en este navegador (si lo permite).
  var CLAVE = 'knot-niveles-eleccion', ids = ['el-proyecto', 'el-nivel', 'el-modalidad'];
  var campos = ids.map(function (id) { return document.getElementById(id); }), salida = document.getElementById('linea-eleccion');
  if (!salida) return;
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; } }
  function guardar(s) { try { localStorage.setItem(CLAVE, JSON.stringify(s)); } catch (e) { /* sin almacenamiento: funciona igual */ } }
  function pintar() { salida.textContent = campos.map(function (c) { return c.value || '___'; }).join(' · '); }
  var previo = leer();
  campos.forEach(function (c) {
    if (previo[c.id] && Array.prototype.some.call(c.options, function (o) { return o.value === previo[c.id]; })) c.value = previo[c.id];
    c.addEventListener('change', function () { var s = leer(); s[c.id] = c.value; guardar(s); pintar(); });
  });
  pintar();
})();
"""


def niveles(base):
    s = lambda clave: enlace(R[clave], base)

    tarjetas_nivel = ''.join(
        f'<div class="card c-{n["color"]}"><p class="paso">nivel</p><h3>{e(n["nombre"])}</h3><p>{a_html(n["para"])}</p>'
        f'<p style="margin-bottom:0"><b>Qué entrega:</b> {a_html(n["base"])}</p></div>' for n in NIVELES)

    def celda(c):
        return (f'<div class="celda"><p><span class="k">Qué hace</span>{a_html(c["hace"])}</p>'
                f'<p><span class="k">Con qué</span>{con_html(c["con"], base)}</p>'
                f'<p><span class="k">Evidencia en la S10</span>{a_html(c["evidencia"])}</p></div>')
    filas = ''.join(
        f'<tr><th class="proy" scope="row"><a href="#empezar-{p["id"]}">{e(p["nombre"])}</a></th>'
        + ''.join(f'<td data-k="{e(n["nombre"])}">{celda(p["celdas"][n["id"]])}</td>' for n in NIVELES) + '</tr>'
        for p in PROYECTOS)
    mapa = (f'<table class="apilar mapa"><thead><tr><th class="proy">Proyecto</th>'
            + ''.join(f'<th>{e(n["nombre"])}<small>{a_html(n["para"].split(".")[0])}.</small></th>' for n in NIVELES)
            + f'</tr></thead><tbody>{filas}</tbody></table>')

    empezar = []
    for p in PROYECTOS:
        hoy = ''.join(f'<li>{a_html(t)}</li>' for t in p['hoy'])
        av = ''.join(f'<li>{a_html(t)}' + (comando(f'cmd-{p["id"]}-{k}', c) if c else '') + '</li>'
                     for k, (t, c) in enumerate(p['hoy_avanzado'], 1))
        primero = p['celdas']['sin-codigo']['con'][0]
        empezar.append(
            f'<div class="proy-hoy" id="empezar-{p["id"]}"><h3>{e(p["nombre"])}</h3>'
            f'<p>{a_html(p["idea"])}</p>'
            f'<p><a class="boton chico" href="{e(enlace(R.get(primero[1], primero[1]), base))}">Abrir: {a_html(primero[0])}</a></p>'
            f'<div class="grid2"><div class="card c-{p["color"]}"><p class="paso">sin código y medio · empieza hoy</p><ol class="hoy">{hoy}</ol></div>'
            f'<div class="card"><p class="paso">avanzado · empieza hoy</p><ol class="hoy">{av}</ol>'
            f'<p class="nota">En PowerShell corporativo, <code>npm.cmd</code> y <code>npx.cmd</code>: así no choca con la política de scripts. En macOS, <code>npm</code> y <code>npx</code>.</p></div></div></div>')

    elegir = ''.join(f'<tr><td data-k="La pregunta"><b>{a_html(q)}</b></td><td data-k="La respuesta">{a_html(r)}</td></tr>' for q, r in ELEGIR)
    opciones = lambda valores: '<option value="">elige…</option>' + ''.join(f'<option value="{e(v)}">{e(v)}</option>' for v in valores)
    proyectos_op = opciones([p['corto'] for p in PROYECTOS])
    niveles_op = opciones([n['nombre'].lower() for n in NIVELES])
    modal_op = opciones(MODALIDADES)

    via = VIA_ESPECIFICADOR
    via_pasos = ''.join(f'<li>{a_html(t)}</li>' for t in VIA_D_PASOS)
    limites = ''.join(f'<li>{a_html(t)}</li>' for t in via['limites'])

    laminas = {t.split(' · ')[0]: t for t, _ in LAMINAS_S10}
    arco = ''.join(
        f'<div class="card c-{c}"><p class="paso">{k}</p><h3>{e(t)}</h3><p>{a_html(d)}</p>'
        + f'<span class="chip">Lámina {e(laminas[l.split()[-1]])}</span></div>'
        for k, ((t, d, l), c) in enumerate(zip(ARCO, ['lav', 'cyan', 'lime', 'peach']), 1))

    fuentes = ''.join(f'<div class="card"><p class="paso">{e(t)}</p><p style="margin:0">{a_html(d)}</p></div>' for t, d in FUENTES_JSON)
    mapeo = ''.join(f'<tr><td data-k="Qué"><b>{a_html(a)}</b></td><td data-k="De dónde sale">{a_html(b)}</td><td data-k="Trello (el tablero del curso)">{a_html(c)}</td><td data-k="Jira con Xray">{a_html(d)}</td></tr>'
                    for a, b, c, d in MAPEO)
    instructor = ''.join(f'<li>{a_html(t)}</li>' for t in LO_DEL_INSTRUCTOR)

    calendario = ''.join(f'<tr><td class="id" data-k="Sesión">{e(ses)}</td><td class="fecha" data-k="Fecha">{e(f)}</td><td data-k="En clase">{e(t)}</td><td data-k="Qué pasa">{a_html(q)}</td></tr>'
                         for ses, f, t, q in CALENDARIO)
    reglas = ''.join(f'<li>{a_html(r)}</li>' for r in REGLAS)

    cuerpo = f'''<h1>Tu proyecto, <span class="acc">a tu nivel</span></h1>
<p class="lead">Cuatro proyectos y tres niveles, con un solo logro para todos. Eliges el martes 1, trabajas en los bloques de proyecto de la S8 y la S9, y presentas el jueves 10 de diciembre.</p>
<p class="rotulo">Todo se trabaja en clase; avanzar por tu cuenta es opcional.</p>
<nav class="top" aria-label="Secciones">
<a href="#logro">El logro</a><a href="#mapa">Proyecto × nivel</a><a href="#empezar">Empieza hoy</a><a href="#elegir">Elige</a><a href="#via-d">Vía D</a><a href="#arco">La S10</a><a href="#integraciones">Al ticket, sin cuenta</a><a href="#calendario">Calendario</a><a href="#reglas">Reglas</a><a href="{s("cps")}" style="background:var(--neon)">Los CP</a><a href="{s("proyecto")}">Kit de proyecto</a>
</nav>

<section id="logro">
<h2>Un solo logro, <span class="acc">tres niveles</span></h2>
<div class="card c-lav">
<p class="paso">el logro, uno solo</p>
<p class="pregunta">{e(LOGRO)}</p>
<p style="margin-bottom:0">{a_html(LOGRO_NOTA)}</p>
</div>
<div class="grid3 niveles">{tarjetas_nivel}</div>
</section>

<section id="mapa">
<h2>Proyecto <span class="acc">× nivel</span></h2>
<p>Qué hace cada nivel en cada proyecto, con qué herramienta (el enlace abre directo) y qué evidencia lleva a la S10.</p>
<div class="card">{mapa}</div>
</section>

<section id="empezar">
<h2>Empieza <span class="acc">hoy</span></h2>
<p>Por proyecto, los primeros pasos. Sin código y medio: nada que instalar. Avanzado: los comandos para Windows.</p>
{"".join(empezar)}
</section>

<section id="elegir">
<div class="card c-yel">
<h2>Cómo <span class="acc">elegir</span></h2>
<table class="apilar"><thead><tr><th>La pregunta</th><th>La respuesta</th></tr></thead><tbody>{elegir}</tbody></table>
<h3>Tu línea para el chat</h3>
<div class="eleccion">
<label for="el-proyecto">Proyecto<select id="el-proyecto">{proyectos_op}</select></label>
<label for="el-nivel">Nivel<select id="el-nivel">{niveles_op}</select></label>
<label for="el-modalidad">Solo o en equipo<select id="el-modalidad">{modal_op}</select></label>
</div>
<p class="linea" id="linea-eleccion" aria-live="polite">{e(LINEA_MOLDE.format(proyecto='___', nivel='___', modalidad='___'))}</p>
<p>{boton_copiar("linea-eleccion", "Copiar mi línea")}</p>
<p class="nota">Pégala en el chat principal el martes 1. Si vas en equipo, cada persona pega la suya con el mismo proyecto.</p>
</div>
</section>

<section id="via-d">
<div class="card c-lav via">
<p class="paso"><span class="letra">D</span>{e(via["verbo"])}</p>
<h2>La vía D: <span class="acc">especificador</span>, con el ejecutor</h2>
<p>{a_html(via["para"])}</p>
<ol class="hoy">{via_pasos}</ol>
<p><a class="boton chico" href="{s("ejecutor")}">Abrir el ejecutor de Gherkin</a></p>
<dl><dt>Los límites</dt><dd><ul class="lista">{limites}</ul></dd>
<dt>La defensa en la S10</dt><dd>{a_html(via["defensa"])}</dd>
<dt>Los créditos (en la primera lámina)</dt><dd><p class="creditos" id="creditos-via-d">{e(via["creditos"])}</p>{boton_copiar("creditos-via-d", "Copiar los créditos")}</dd></dl>
</div>
</section>

<section id="arco">
<h2>La S10: <span class="acc">el mismo arco</span> para todos</h2>
<p>Riesgo, caso, evidencia y hallazgo, en ese orden, en cualquier proyecto y en cualquier nivel. Cada parte cae en una lámina de la plantilla.</p>
<div class="arco">{arco}</div>
<p class="nota" style="font-size:15px">{a_html(FORMATO_S10)} {a_html(ARCO_NOTA)}</p>
<p><a class="boton" href="{s("laminas")}">Arma tus láminas con la plantilla</a><a class="boton blanco" href="{s("proyecto")}#listo">El criterio de listo</a></p>
</section>

<section id="integraciones">
<h2>Al ticket, <span class="acc">sin cuenta</span></h2>
<p>Lo que sale de tus pruebas se lleva a una tarjeta de Trello o a un caso de Jira con Xray <b>copiando y pegando</b>. {a_html(SIN_CUENTA_NOTA)}</p>
<div class="grid2">{fuentes}</div>
<div class="card">
<div class="cab"><div><p class="paso">la plantilla del ticket · cópiala y llénala</p></div><div style="flex:none">{boton_copiar("plantilla-ticket", "Copiar la plantilla")}</div></div>
<pre class="code prosa" id="plantilla-ticket">{e(TICKET)}</pre>
</div>
<div class="card">
<h3 style="margin-top:0">Qué va en <span class="acc">cada campo</span></h3>
<table class="apilar"><thead><tr><th>Qué</th><th>De dónde sale</th><th>Trello (el tablero del curso)</th><th>Jira con Xray</th></tr></thead><tbody>{mapeo}</tbody></table>
</div>
<div class="card c-peach">
<h3 style="margin-top:0">Lo que corre <span class="acc">el instructor</span></h3>
<ul class="lista">{instructor}</ul>
<p><a class="boton chico" href="{s("integraciones")}">El kit de integraciones</a></p>
</div>
</section>

<section id="calendario">
<div class="card c-cyan">
<h2>El <span class="acc">calendario</span></h2>
<table class="apilar"><thead><tr><th>Sesión</th><th>Fecha</th><th>En clase</th><th>Qué pasa</th></tr></thead><tbody>{calendario}</tbody></table>
</div>
</section>

<section id="reglas">
<div class="card c-peach">
<h2>Las <span class="acc">reglas</span></h2>
<ul class="lista">{reglas}</ul>
</div>
</section>'''
    salida = pagina('Proyectos por niveles', 'proyectos por niveles', cuerpo, generador='generar_niveles.py')
    salida = salida.replace('</style>', CSS_EXTRA + '</style>', 1)
    return salida.replace('</body>', f'<script>{JS_EXTRA}</script>\n</body>', 1)


# ─────────────────────────── Salida ───────────────────────────
RELATIVO = re.compile(r'href="(?!https?://|#|data:)([^"]+)"')
PROHIBIDO = re.compile(r'claude\.ai|BUG-\d|[Ss]embrad|HALLAZGOS_INSTRUCTOR|hallazgos\.instructor')

if __name__ == '__main__':
    revisar_ficha()
    sitio = niveles('')
    local = niveles(PAGES)
    for nombre, texto in [('sitio', sitio), ('para_enviar', local)]:
        malo = PROHIBIDO.findall(texto)
        assert not malo, f'niveles.html ({nombre}): {malo}'
    sueltos = RELATIVO.findall(local)
    assert not sueltos, f'niveles.html: enlaces relativos en la copia local: {sueltos}'
    (RAIZ / 'laboratorio' / 'niveles.html').write_text(sitio, encoding='utf-8')
    if PARA_ENVIAR.is_dir():
        (PARA_ENVIAR / 'niveles.html').write_text(local, encoding='utf-8')
    print('niveles.html listo (y su copia en para_enviar/ con enlaces completos de Pages)')
