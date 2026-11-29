"""Genera laboratorio/reto_movil.html (en Pages: reto-movil.html): el reto de Appium en web, para leerlo en Edge sin GitHub.

La fuente es el reto mismo: movil-reto/RETO.md (los 6 hitos, su criterio de terminado y sus pistas, el extra y la S10),
movil-reto/README.md (la app, qué ya está hecho, cómo correrlo, el plan B y «si algo falla") y los .feature de
movil-reto/especificaciones/. Si cambia el reto, se vuelve a generar y la página cambia con él: no se copia texto a mano.
Los pasos de instalación en Windows son el resumen de movil/GUIA_INSTALACION_WINDOWS.md (pasos 0 a 6).

NUNCA lleva la solución: ni código de los Page Objects ni sus selectores. Al generar se comprueba que ningún selector de la
solución privada (../../../sesion_08/soluciones_privadas/movil-reto/, si está en este equipo) aparezca en la página.

Las casillas del criterio de terminado se guardan solo en ese navegador (localStorage, con try/catch).
Usa el mismo molde visual que proyecto.html (generar_proyecto.py) y deja una copia en ../para_enviar/ con los enlaces
completos de Pages.

Uso, desde la raíz del repo:  python3 laboratorio/generar/generar_reto_movil.py
"""
import html, re, sys
from pathlib import Path

D = Path(__file__).parent
sys.path.insert(0, str(D))
from generar_proyecto import pagina, boton_copiar, RAIZ, PARA_ENVIAR, enlace  # noqa: E402
from fichas_s6 import PAGES  # noqa: E402
from fichas_s7 import REPO  # noqa: E402

e = lambda t: html.escape(t, quote=True)
RETO = RAIZ / 'movil-reto'
SOLUCION = RAIZ.parent / 'sesion_08' / 'soluciones_privadas' / 'movil-reto'
RELEASES = 'https://github.com/webdriverio/native-demo-app/releases'
GUIA = REPO + '/blob/main/movil/GUIA_INSTALACION_WINDOWS.md'
APK = 'android.wdio.native.app.v1.0.8.apk'


# ─────────────────────────── Markdown mínimo (lo que usan RETO.md y el README) ───────────────────────────
def url_de(u):
    """Los enlaces relativos del README apuntan al repo; RETO.md es esta misma página."""
    if u.startswith(('http://', 'https://', '#')):
        return u
    if u == 'RETO.md':
        return '#hitos'
    if u.startswith('../'):
        return REPO + '/blob/main/' + u[3:]
    return REPO + '/blob/main/movil-reto/' + u


def inline(texto):
    guardados = []
    def guardar(m):
        guardados.append(m.group(1) if m.group(1) is not None else m.group(2))
        return f'\x00{len(guardados) - 1}\x00'
    t = re.sub(r'``\s?(.+?)\s?``|`([^`]+)`', guardar, texto)
    t = html.escape(t, quote=False)
    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', lambda m: f'<a href="{e(url_de(m.group(2)))}">{m.group(1)}</a>', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'(?<![*\w])\*([^*\n]+)\*(?![*\w])', r'<i>\1</i>', t)
    return re.sub(r'\x00(\d+)\x00', lambda m: f'<code>{e(guardados[int(m.group(1))])}</code>', t)


CONTADOR = {'n': 0}


def codigo(texto, lenguaje=''):
    CONTADOR['n'] += 1
    cid = f'cod-{CONTADOR["n"]}'
    return (f'<div class="cmd"><pre class="code" id="{cid}">{e(texto)}</pre>'
            f'<div class="cmd-copiar">{boton_copiar(cid)}</div></div>')


def tabla(lineas):
    filas = [[c.strip() for c in l.strip().strip('|').split('|')] for l in lineas]
    cab, cuerpo = filas[0], [f for f in filas[2:]]
    th = ''.join(f'<th>{inline(c)}</th>' for c in cab)
    trs = ''.join('<tr>' + ''.join(f'<td data-k="{e(re.sub(r"[*`]", "", cab[i]))}">{inline(c)}</td>' for i, c in enumerate(f)) + '</tr>' for f in cuerpo)
    return f'<table class="apilar"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table>'


def bloques(md):
    """Párrafos, listas (- y 1.), tablas y bloques de código. Lo justo para estos dos archivos."""
    salida, lineas, i = [], md.strip('\n').split('\n'), 0
    while i < len(lineas):
        l = lineas[i]
        if not l.strip() or l.strip() == '---':
            i += 1
        elif l.startswith('```'):
            leng, j = l[3:].strip(), i + 1
            while not lineas[j].startswith('```'):
                j += 1
            salida.append(codigo('\n'.join(lineas[i + 1:j]), leng))
            i = j + 1
        elif l.startswith('|'):
            j = i
            while j < len(lineas) and lineas[j].startswith('|'):
                j += 1
            salida.append(tabla(lineas[i:j]))
            i = j
        elif re.match(r'(\d+\.|-) ', l):
            ordenada = bool(re.match(r'\d+\.', l))
            items, j = [], i
            while j < len(lineas) and re.match(r'(\d+\.|-) ', lineas[j]):
                items.append(re.sub(r'^(\d+\.|-) ', '', lineas[j]))
                j += 1
            tag = 'ol' if ordenada else 'ul'
            salida.append(f'<{tag} class="lista">' + ''.join(f'<li>{inline(x)}</li>' for x in items) + f'</{tag}>')
            i = j
        elif l.startswith('> '):
            salida.append(f'<p class="nota">{inline(l[2:])}</p>')
            i += 1
        else:
            j = i
            while j < len(lineas) and lineas[j].strip() and not re.match(r'(\d+\.|-) |\||```', lineas[j]):
                j += 1
            salida.append(f'<p>{inline(" ".join(lineas[i:j]))}</p>')
            i = j
    return '\n'.join(salida)


def secciones(md, nivel='## '):
    """{título: cuerpo} de cada encabezado de ese nivel."""
    partes = re.split(rf'^{re.escape(nivel)}(.+)$', md, flags=re.M)
    return {partes[k].strip(): partes[k + 1] for k in range(1, len(partes), 2)}


# ─────────────────────────── Lo que se lee del reto ───────────────────────────
RETO_MD = (RETO / 'RETO.md').read_text(encoding='utf-8')
README = (RETO / 'README.md').read_text(encoding='utf-8')
S_RETO = secciones(RETO_MD)
S_README = secciones(README)

INTRO_RETO = RETO_MD.split('\n## ')[0].split('\n', 1)[1]          # antes del primer hito: la regla, cómo se trabaja y las reglas
COMO, REGLAS_FW = re.split(r'^\*\*Reglas del framework\*\*.*$', INTRO_RETO, flags=re.M)
COMO_INTRO, COMO_PASOS = re.split(r'^\*\*Cómo se trabaja cada hito\*\*.*$', COMO, flags=re.M)

HITOS = []
for titulo, cuerpo in S_RETO.items():
    m = re.match(r'Hito (\d) · (.+)', titulo)
    if not m:
        continue
    que = re.search(r'^\*\*Qué es:\*\* (.+)$', cuerpo, re.M).group(1)
    terminado = re.search(r'^\*\*Terminado cuando:\*\*\n((?:- \[ \] .+\n?)+)', cuerpo, re.M).group(1)
    pistas = re.search(r'^\*\*Pistas:\*\*\n((?:- .+\n?)+)', cuerpo, re.M).group(1)
    HITOS.append({'n': int(m.group(1)), 'titulo': m.group(2), 'que': que,
                  'criterios': [x[6:].strip() for x in terminado.strip().split('\n')],
                  'pistas': [x[2:].strip() for x in pistas.strip().split('\n')]})
assert [h['n'] for h in HITOS] == [1, 2, 3, 4, 5, 6], f'RETO.md debe tener los hitos 1 a 6: {[h["n"] for h in HITOS]}'
assert all(h['criterios'] and h['pistas'] for h in HITOS)

EXTRA_TITULO = next(t for t in S_RETO if t.startswith('Extra'))
EXTRA, PREGUNTA = re.split(r'^(?=\*\*Pregunta de líder de QA)', S_RETO[EXTRA_TITULO], flags=re.M)
S10 = S_RETO['Para la S10']

COMO_CORRERLO = secciones(S_README['Cómo correrlo'], '### ')
INTRO_CORRERLO = S_README['Cómo correrlo'].split('\n### ')[0]
WINDOWS = COMO_CORRERLO['Windows (PowerShell)']
INSPECTOR = COMO_CORRERLO['Appium Inspector (para ver los localizadores)']
PLAN_B = next(v for k, v in S_README.items() if k.startswith('Plan B'))
FALLA = S_README['Si algo falla']
LA_APP = S_README['La app']
HECHO = S_README['Qué ya está hecho y qué haces tú']
FEATURES = [(f.name, f.read_text(encoding='utf-8')) for f in sorted((RETO / 'especificaciones').glob('*.feature'))]
assert len(FEATURES) == 2

# La escalera móvil: la misma de src/paginas/localizadores.ts (que está completo y es del esqueleto).
LOCALIZADORES = (RETO / 'src' / 'paginas' / 'localizadores.ts').read_text(encoding='utf-8')
ESCALERA = [
  ('Accessibility id', '~Home-screen', 'El `content-desc` de Android, el que lee TalkBack. Lo pone el desarrollador a propósito: no cambia con el diseño ni con el idioma. Es el `getByRole` / `getByTestId` del móvil. En esta app casi todo lo que se toca o se escribe lo tiene: búscalo primero.'),
  ('resource-id', 'id=com.paquete.de.la.app:id/nombreDelControl', 'El id técnico del control, escrito **completo**, como lo muestra el Inspector. Ojo en esta app: hay ids repetidos y otros que son del sistema. Un id repetido no identifica nada.'),
  ('UiAutomator', 'android=new UiSelector().text("WEBDRIVER")', 'Para cuando lo único que distingue al elemento es su texto (un título, un mensaje). `.text()` es el texto exacto; `.textContains()`, el que contiene.'),
  ('XPath', 'nunca', 'Lento en móvil (Appium arma todo el árbol en cada búsqueda) y se rompe con cualquier cambio de diseño. Si no hay un peldaño 1 a 3, se le pide al equipo de desarrollo un `content-desc`: eso también es QA.'),
]
for _, ej, _ in ESCALERA[:3]:
    assert ej in LOCALIZADORES, f'El ejemplo «{ej}» ya no está en localizadores.ts'

# Instalación en Windows: el resumen de la guía (pasos 0 a 6). Las versiones se comprueban contra el README del reto.
INSTALAR = [
  ('0 · Pregunta a TI antes de instalar', 'Virtualización (o si trabajas en VDI), proxy y antivirus: es lo que de verdad frena en un equipo corporativo. Si alguno dice que no, ve al **plan B**: el reto sigue siendo tuyo.', ''),
  ('1 · Node.js 22 (LTS)', 'El instalador `.msi` o, sin administrador, el ZIP en tu carpeta de usuario y agregado al `PATH` de usuario.', 'node --version\nnpm.cmd --version'),
  ('2 · JDK 21', 'Eclipse Temurin 21, marcando *Set JAVA_HOME variable*.', 'java -version'),
  ('3 · Android Studio', 'Con el SDK, Platform-Tools y el Emulator, y las variables de usuario `ANDROID_HOME` y `PATH` (los comandos exactos están en la guía).', 'adb version'),
  ('4 · El emulador', 'Device Manager → *Create Virtual Device* → Medium Phone, con una imagen **x86_64** en Intel o AMD. Arráncalo con ▶ y comprueba:', 'adb devices'),
  ('5 · Appium y su driver', 'Las mismas versiones para todo el grupo:', 'npm.cmd install -g appium@3.2.0\nappium driver install uiautomator2@7.0.0'),
  ('6 · El doctor', 'Debe terminar con `0 required fixes needed`. Si no, casi siempre es `ANDROID_HOME` o `JAVA_HOME`: cierra y abre la terminal.', 'appium driver doctor uiautomator2'),
]
for v in ('3.2.0', '7.0.0', 'Node 22', 'JDK 21'):
    assert v in README, f'«{v}» ya no está en movil-reto/README.md: revisa los pasos de instalación'
assert (RETO / 'apps' / APK).exists() or APK in (RETO / 'scripts' / 'descargar-app.cjs').read_text(encoding='utf-8') or 'v1.0.8' in README


# ─────────────────────────── La página ───────────────────────────
CSS_EXTRA = """
.cmd { margin:6px 0 12px; } .cmd pre.code { margin:4px 0 0; } .cmd-copiar { margin-top:4px; } .cmd-copiar button.grande { padding:4px 12px; font-size:13px; box-shadow:2px 2px 0 var(--ink); margin:0; }
.hito .cab h3 { margin:2px 0 4px; } .hito .num { font:400 15px var(--f-display); color:var(--morado-osc); }
.cuenta-hito { font:800 14px var(--f-body); border:2px solid var(--ink); border-radius:999px; padding:3px 10px; background:var(--surface); white-space:nowrap; }
.cuenta-hito.listo { background:var(--neon); }
details { border:2px solid var(--ink); border-radius:12px; background:var(--surface); margin:10px 0; }
details > summary { cursor:pointer; padding:9px 12px; font-weight:800; list-style-position:inside; }
details[open] > summary { border-bottom:2px dashed var(--ink); }
details > .dentro { padding:4px 14px 8px; }
.paso-inst { border-top:2px solid var(--ink); padding:10px 0 2px; } .paso-inst:first-of-type { border-top:0; }
.paso-inst h3 { margin:0 0 4px; font-size:17px; }
"""

JS_EXTRA = """
(function () {
  // El criterio de terminado de cada hito: las marcas se guardan solo en este navegador (si el navegador lo permite).
  var CLAVE = 'knot-reto-movil-hitos';
  var casillas = document.querySelectorAll('input.hito-c'), total = document.getElementById('hitos-cuenta');
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; } }
  function guardar(s) { try { localStorage.setItem(CLAVE, JSON.stringify(s)); } catch (e) { /* sin almacenamiento: se marca igual */ } }
  function contar() {
    var hechos = 0, hitos = document.querySelectorAll('[data-hito]');
    hitos.forEach(function (h) {
      var cs = h.querySelectorAll('input.hito-c'), n = 0;
      cs.forEach(function (c) { if (c.checked) n++; });
      var et = h.querySelector('.cuenta-hito');
      if (et) { et.textContent = n + ' de ' + cs.length; et.classList.toggle('listo', n === cs.length); }
      if (n === cs.length) hechos++;
    });
    if (total) total.textContent = hechos + ' de ' + hitos.length + ' hitos terminados';
  }
  var estado = leer();
  casillas.forEach(function (c) {
    c.checked = !!estado[c.getAttribute('data-id')];
    c.addEventListener('change', function () { var s = leer(); s[c.getAttribute('data-id')] = c.checked; guardar(s); contar(); });
  });
  var borrar = document.getElementById('hitos-borrar');
  if (borrar) borrar.addEventListener('click', function () { casillas.forEach(function (c) { c.checked = false; }); guardar({}); contar(); });
  contar();
})();
"""


def plegable(titulo, contenido, abierto=False):
    return f'<details{" open" if abierto else ""}><summary>{titulo}</summary><div class="dentro">{contenido}</div></details>'


def reto(base):
    CONTADOR['n'] = 0
    s = lambda r: enlace(r, base)

    hitos = []
    for h in HITOS:
        casillas = ''.join(
            f'<li><label class="check"><input type="checkbox" class="hito-c" data-id="h{h["n"]}-c{k}"> <span>{inline(c)}</span></label></li>'
            for k, c in enumerate(h['criterios'], 1))
        pistas = '<ul class="lista">' + ''.join(f'<li>{inline(p)}</li>' for p in h['pistas']) + '</ul>'
        color = ['lav', 'cyan', 'lime', 'yel', 'peach', 'lav'][h['n'] - 1]
        hitos.append(
            f'<div class="card hito c-{color}" id="hito-{h["n"]}" data-hito="{h["n"]}">'
            f'<div class="cab"><div><p class="paso">hito {h["n"]}</p><h3>{inline(h["titulo"])}</h3></div>'
            f'<div style="flex:none"><span class="cuenta-hito" aria-live="polite"></span></div></div>'
            f'<p><b>Qué es:</b> {inline(h["que"])}</p>'
            f'<p class="paso">terminado cuando</p><ul class="checks">{casillas}</ul>'
            + plegable(f'Pistas del hito {h["n"]} (ábrelas solo si te trabas)', pistas) + '</div>')

    escalera = ''.join(
        f'<li class="peldano p{n + 1}"><span class="num">{n + 1}</span><div><b>{e(p)}</b><br><code>{e(ej)}</code><div class="nota">{inline(c)}</div></div></li>'
        for n, (p, ej, c) in enumerate(ESCALERA))

    instalar = ''.join(
        f'<div class="paso-inst"><h3>{e(t)}</h3><p>{inline(d)}</p>{codigo(c) if c else ""}</div>' for t, d, c in INSTALAR)

    features = ''.join(plegable(f'<code>especificaciones/{e(n)}</code>', codigo(re.sub(r'\A(#.*\n)+\n?', '', t).rstrip()), abierto=False) for n, t in FEATURES)

    cuerpo = f'''<h1>El reto móvil: <span class="acc">construye tú</span> el framework de Appium</h1>
<p class="lead">Otra app y el mismo framework por capas (config, páginas, datos, pruebas, evidencia), pero <b>a medio hacer</b>. Tú escribes los Page Objects, las pruebas que faltan y la evidencia, hito por hito. Aquí no está la solución: está el camino.</p>
<p class="rotulo">Si tu equipo no corre el emulador, el reto sigue siendo tuyo: <a href="#plan-b">plan B</a>.</p>
<nav class="top" aria-label="Secciones">
<a href="#app">La app</a><a href="#hecho">Qué haces tú</a><a href="#escalera">La escalera</a><a href="#como">Cómo se trabaja</a><a href="#hitos">Los 6 hitos</a><a href="#casos">Los casos</a><a href="#instalar">Instalar en Windows</a><a href="#plan-b">Plan B</a><a href="#falla">Si algo falla</a><a href="#s10">La S10</a><a href="{s("cps.html")}" style="background:var(--neon)">Los CP</a><a href="{s("niveles.html")}">Proyectos por niveles</a>
</nav>

<section id="app">
<h2>La <span class="acc">app</span></h2>
<div class="card">{bloques(LA_APP)}</div>
<div class="card c-yel">
<p class="paso">descargar la app</p>
<p><a class="boton" href="{RELEASES}">Página oficial de descargas (webdriverio/native-demo-app)</a></p>
<p>Baja la versión <b>v1.0.8</b>, el archivo <code>{APK}</code>, y déjalo en la carpeta <code>apps\\</code> del reto con ese mismo nombre. Con Node, <code>npm.cmd run app</code> lo baja solo.</p>
<p class="nota" style="margin-bottom:0">Si GitHub está bloqueado en tu red, el instructor te pasa el archivo por otro canal (y también la carpeta <code>movil-reto/</code> del repo del curso).</p>
</div>
</section>

<section id="hecho">
<h2>Qué ya está hecho <span class="acc">y qué haces tú</span></h2>
<div class="card">{bloques(HECHO)}</div>
</section>

<section id="escalera">
<div class="card">
<h2>La escalera de <span class="acc">localizadores móvil</span></h2>
<p>Se sube un peldaño <b>solo</b> si el de abajo no existe en ese elemento. Los ayudantes ya están escritos en <code>src/paginas/localizadores.ts</code>: úsalos desde tus Page Objects. Los ejemplos son del archivo y de <code>PaginaInicio.ts</code>, tu modelo.</p>
<ol class="escalera">{escalera}</ol>
<p class="nota">¿Cómo sabes qué tiene cada elemento? Con el Appium Inspector (abajo, en la instalación) o con <code>driver.getPageSource()</code>, que devuelve el árbol de la pantalla con <code>text</code>, <code>content-desc</code> y <code>resource-id</code>.</p>
</div>
</section>

<section id="como">
<div class="grid2">
<div class="card c-lav"><h2>Cómo se trabaja <span class="acc">cada hito</span></h2>{bloques(COMO_INTRO)}{bloques(COMO_PASOS)}</div>
<!-- impeccable-disable aphoristic-cadence: las reglas del framework son el texto de movil-reto/RETO.md, tal cual («Nunca XPath», «Nada de $() suelto»): son reglas, no estilo -->
<div class="card c-peach"><h2>Las reglas <span class="acc">del framework</span></h2>{bloques(REGLAS_FW)}</div>
</div>
</section>

<section id="hitos">
<h2>Los <span class="acc">6 hitos</span></h2>
<p>Marca el criterio de terminado a medida que lo cumples. <span class="contador" id="hitos-cuenta" aria-live="polite"></span></p>
{"".join(hitos)}
<p><button type="button" id="hitos-borrar">Desmarcar todo</button></p>
<p class="nota">Las marcas se guardan solo en este navegador. Si el navegador no lo permite, se pueden marcar igual, pero no quedan guardadas.</p>
<div class="card c-cyan" id="extra">
<h3 style="margin-top:0">{inline(EXTRA_TITULO)}</h3>
{bloques(EXTRA)}
<div class="aviso-lider">{bloques(PREGUNTA)}</div>
</div>
</section>

<section id="casos">
<h2>Los casos <span class="acc">en Gherkin</span></h2>
<p>Los 8 casos del reto, del CP-411 al CP-418. Cada escenario es un <code>it()</code> con el mismo título y cada línea, un <code>paso()</code> con el mismo texto. Sirven también para el nivel sin código: tu matriz parte de aquí.</p>
{features}
</section>

<section id="instalar">
<h2>Instalar <span class="acc">en Windows</span></h2>
<div class="card">
<p>El resumen de la <a href="{GUIA}">guía de instalación en Windows</a> (pasos 0 a 6). En PowerShell corporativo usa <code>npm.cmd</code> y <code>npx.cmd</code>.</p>
{instalar}
</div>
<div class="card c-lime">
<h3 style="margin-top:0">El reto, en tu equipo</h3>
{bloques(INTRO_CORRERLO)}
{bloques(WINDOWS)}
</div>
<div class="card">
<h3 style="margin-top:0">Appium Inspector</h3>
{bloques(INSPECTOR)}
</div>
</section>

<section id="plan-b">
<div class="card c-yel">
<h2>Plan B: si tu equipo <span class="acc">no corre el emulador</span></h2>
{bloques(PLAN_B)}
</div>
</section>

<section id="falla">
<div class="card">
<h2>Si algo <span class="acc">falla</span></h2>
{bloques(FALLA)}
</div>
</section>

<section id="s10">
<div class="card c-lav">
<h2>Para <span class="acc">la S10</span></h2>
{bloques(S10)}
<p><a class="boton chico" href="{s("laminas-s10.html")}">La plantilla de láminas</a><a class="boton blanco chico" href="{s("niveles.html")}#arco">El arco común</a></p>
</div>
</section>'''
    salida = pagina('Reto móvil Appium', 'reto móvil · Appium', cuerpo, generador='generar_reto_movil.py')
    salida = salida.replace('</style>', CSS_EXTRA + '</style>', 1)
    return salida.replace('</body>', f'<script>{JS_EXTRA}</script>\n</body>', 1)


# ─────────────────────────── Comprobaciones y salida ───────────────────────────
RELATIVO = re.compile(r'href="(?!https?://|#|data:)([^"]+)"')


def selectores_de_la_solucion():
    """Los textos de la solución privada que parecen selectores y que no están en el esqueleto ni en el Gherkin."""
    if not (SOLUCION / 'src').is_dir():
        return []
    publico = '\n'.join(p.read_text(encoding='utf-8') for p in list((RETO / 'src').rglob('*.ts')) + list((RETO / 'tests').rglob('*.ts'))
                        + list((RETO / 'especificaciones').glob('*.feature')))
    literales = set()
    for p in (SOLUCION / 'src').rglob('*.ts'):
        for a, b in re.findall(r"'([^'\n]{3,})'|\"([^\"\n]{3,})\"", p.read_text(encoding='utf-8')):
            literales.add(a or b)
    return sorted(x for x in literales if re.search(r'[-:=]|UiSelector', x) and not x.startswith('.') and x not in publico)


if __name__ == '__main__':
    sitio = reto('')
    local = reto(PAGES)
    sueltos = RELATIVO.findall(local)
    assert not sueltos, f'reto_movil.html: enlaces relativos en la copia local: {sueltos}'
    secretos = selectores_de_la_solucion()
    for texto in (sitio, local):
        assert 'claude.ai' not in texto
        filtrados = [x for x in secretos if x in html.unescape(texto)]
        assert not filtrados, f'reto_movil.html lleva selectores de la solución: {filtrados}'
    (RAIZ / 'laboratorio' / 'reto_movil.html').write_text(sitio, encoding='utf-8')
    if PARA_ENVIAR.is_dir():
        (PARA_ENVIAR / 'reto_movil.html').write_text(local, encoding='utf-8')
    print(f'reto_movil.html listo (y su copia en para_enviar/). Selectores de la solución revisados: {len(secretos)}' +
          ('' if secretos else ' (la solución privada no está en este equipo: no se pudo revisar)'))
