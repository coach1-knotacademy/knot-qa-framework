#!/usr/bin/env node
/*
 * LA ENTREGA de un proyecto de equipo, después de correr sus pruebas:
 *   node proyectos/_comun/entregar.cjs proyectos/<proyecto>
 * Lee <proyecto>/proyecto.json, <proyecto>/resultados/resultados.json y su .feature, y deja en <proyecto>/entrega/:
 *   - reporte-negocio.html y reporte-negocio.pdf: el resultado en lenguaje de negocio, con evidencia y preguntas abiertas;
 *   - video-pruebas.mp4: todos los casos en el orden del .feature, con portada y cierre (necesita ffmpeg);
 *   - los .feature (el recibido y el que corre) y las capturas.
 * Tres estados por caso: «Cumple», «No cumple» (un defecto) y «Pregunta para negocio» (el esperado no se puede
 * derivar de la regla: no es un defecto del sistema ni de la prueba). Sirve para cualquier proyecto con esta forma.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { casos: casosDe } = require('./gherkin.cjs');

const RAIZ_REPO = path.resolve(__dirname, '..', '..');
const DIR = path.resolve(process.argv[2] || '.');
const P = JSON.parse(fs.readFileSync(path.join(DIR, 'proyecto.json'), 'utf8'));
const RES = path.join(DIR, 'resultados', 'resultados.json');
if (!fs.existsSync(RES)) { console.error('No hay resultados: primero corre las pruebas del proyecto.'); process.exit(1); }
const resultados = JSON.parse(fs.readFileSync(RES, 'utf8'));
const SALIDA = path.join(DIR, 'entrega');
fs.rmSync(SALIDA, { recursive: true, force: true });
fs.mkdirSync(path.join(SALIDA, 'capturas'), { recursive: true });

const limpiar = (t) => String(t || '').replace(/\u001b\[[0-9;]*m/g, '');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CLAVE = /^(Dado|Cuando|Entonces|Y|Pero)\b/;

// ───────────── Las pruebas, en el orden en que corrieron ─────────────
const pruebas = [];
(function recorrer(suite) {
  for (const spec of suite.specs || []) {
    for (const t of spec.tests) {
      const r = t.results[t.results.length - 1] || {};
      const pasos = [];
      (function aplanar(lista) { for (const s of lista || []) { if (CLAVE.test(s.title)) pasos.push({ titulo: s.title, error: limpiar(s.error && s.error.message) }); aplanar(s.steps); } })(r.steps);
      const anot = [...(t.annotations || []), ...(r.annotations || [])];
      const pregunta = anot.find((a) => a.type === 'pregunta-negocio');
      const error = limpiar(r.error && r.error.message);
      const estado = r.status === 'passed' ? 'cumple' : r.status === 'skipped' ? 'pendiente' : pregunta ? 'pregunta' : 'no-cumple';
      const esperado = (error.match(/Expected[^:]*:\s*"?([^"\n]*)"?/) || [])[1];
      const obtenido = (error.match(/Received[^:]*:\s*"?([^"\n]*)"?/) || [])[1];
      const adj = (nombre) => (r.attachments || []).filter((a) => a.name === nombre && a.path && fs.existsSync(a.path)).map((a) => a.path);
      pruebas.push({
        titulo: spec.title, id: (spec.title.match(/@?(CP-\d+)/) || [])[1] || '', estado, segundos: (r.duration || 0) / 1000,
        pasos, error, esperado, obtenido, pregunta: pregunta ? pregunta.description : '', video: adj('video')[0], captura: adj('screenshot').pop(),
      });
    }
  }
  for (const s of suite.suites || []) recorrer(s);
})({ suites: resultados.suites });

// ───────────── Trazabilidad: cada línea del Gherkin tiene su paso ejecutado ─────────────
const feature = path.join(DIR, P.feature);
const casos = casosDe(feature);
let lineas = 0;
let cubiertas = 0;
let noAlcanzadas = 0;
const sinPrueba = [];
const usadas = new Set();
for (const c of casos) {
  // En orden y sin repetir: dos filas pueden tener el mismo título (el mismo dato en dos bloques de Ejemplos).
  const p = pruebas.find((x) => !usadas.has(x) && x.titulo.includes(c.titulo) && (!c.fila || x.titulo.includes(`fila ${c.fila} `)));
  if (p) usadas.add(p);
  if (!p) { sinPrueba.push(c.titulo); lineas += c.pasos.length; continue; }
  p.caso = c;
  // Una línea que no corrió porque el caso se detuvo antes (un rojo en un paso anterior) no es una línea sin paso:
  // se cuenta aparte como «no alcanzada».
  const corrio = c.pasos.map((linea) => p.pasos.some((s) => s.titulo === linea));
  const ultima = corrio.lastIndexOf(true);
  c.pasos.forEach((linea, i) => { lineas++; if (corrio[i]) cubiertas++; else if (p.estado !== 'cumple' && i > ultima) noAlcanzadas++; });
}
const traza = Math.round((cubiertas / Math.max(lineas, 1)) * 100);

// ───────────── Números ─────────────
const n = (e) => pruebas.filter((p) => p.estado === e).length;
const total = pruebas.length;
const fecha = new Date().toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' });
const ETIQUETA = { cumple: 'Cumple', 'no-cumple': 'No cumple', pregunta: 'Pregunta para negocio', pendiente: 'Pendiente' };

pruebas.forEach((p, i) => {
  if (p.captura) { p.capturaArchivo = `capturas/${String(i + 1).padStart(2, '0')}-${p.id || 'caso'}.png`; fs.copyFileSync(p.captura, path.join(SALIDA, p.capturaArchivo)); }
});

// ───────────── El reporte para negocio ─────────────
const LOGO = (() => {
  try { return fs.readFileSync(path.join(RAIZ_REPO, 'laboratorio', 'generar', 'plantilla.html'), 'utf8').match(/<img src="(data:image\/png;base64,[^"]+)"/)[1]; } catch (e) { return ''; }
})();
const conclusion = (() => {
  const partes = [`${n('cumple')} de ${total} casos cumplen la regla del negocio.`];
  if (n('no-cumple')) partes.push(`${n('no-cumple')} no la cumple${n('no-cumple') > 1 ? 'n: son defectos' : ': es un defecto'} para corregir antes de salir${(P.hallazgos || []).length ? ' (ver «Hallazgos»)' : ''}.`);
  if (n('pregunta')) partes.push(`${n('pregunta')} queda${n('pregunta') > 1 ? 'n' : ''} como pregunta para negocio: ${P.motivo_pregunta || 'el resultado esperado no se puede calcular con los datos del caso'}.`);
  return partes.join(' ');
})();
const chip = (e) => `<span class="chip ${e}">${ETIQUETA[e]}</span>`;
const filaCaso = (p) => `<tr>
  <td class="id">${esc(p.id)}</td>
  <td>${esc(p.titulo.replace(/@\S+\s*/g, ''))}${p.estado !== 'cumple' && (p.esperado || p.obtenido) ? `<div class="eo"><span>Esperado: <b>${esc(p.esperado || '—')}</b></span><span>Obtenido: <b>${esc(p.obtenido || '—')}</b></span></div>` : ''}${p.pregunta ? `<div class="nota">${esc(p.pregunta)}</div>` : ''}</td>
  <td>${chip(p.estado)}</td>
  <td>${p.capturaArchivo ? `<img class="mini" src="data:image/png;base64,${fs.readFileSync(path.join(SALIDA, p.capturaArchivo)).toString('base64')}" alt="Pantalla al final de ${esc(p.id)}">` : ''}</td>
</tr>`;

const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reporte de pruebas · ${esc(P.nombre)}</title>
<style>
:root { --bg:#f7f6f2; --surface:#fff; --ink:#1d2130; --muted:#454a58; --morado:#8b55f6; --morado-osc:#5b34c9; --neon:#8be000; --lav:#e7defe; --lime:#e2f7c9; --peach:#ffdccf; --yellow:#fffccb; --ok:#2f7d32; --bad:#c62828;
  --f-display:"Archivo Black","Arial Black",Impact,sans-serif; --f-body:"Nunito","Segoe UI",system-ui,sans-serif; --f-mono:"JetBrains Mono",Consolas,Menlo,monospace; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.55 var(--f-body); }
.wrap { max-width:1040px; margin:0 auto; padding:0 20px 56px; }
.bar { display:flex; justify-content:space-between; align-items:center; padding:16px 0 0; font:800 14px var(--f-body); color:var(--muted); }
.bar img { height:26px; vertical-align:middle; margin-right:8px; }
h1, h2 { font-family:var(--f-display); font-weight:400; letter-spacing:-.01em; line-height:1.2; }
h1 { font-size:36px; margin:22px 0 6px; } h2 { font-size:22px; margin:36px 0 12px; }
.sub { color:var(--muted); margin:0 0 18px; }
.card { background:var(--surface); border:2px solid var(--ink); border-radius:14px; padding:18px 20px; box-shadow:4px 4px 0 var(--ink); margin:0 0 16px; }
.kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin:18px 0; }
.kpi { border:2px solid var(--ink); border-radius:12px; padding:12px 14px; background:var(--surface); }
.kpi b { display:block; font:400 34px/1.1 var(--f-display); } .kpi span { font-size:14px; color:var(--muted); }
.kpi.cumple { background:var(--lime); } .kpi.no-cumple { background:var(--peach); } .kpi.pregunta { background:var(--yellow); } .kpi.total { background:var(--lav); }
.conclusion { font-size:19px; font-weight:700; margin:0; }
.advertencia { background:var(--yellow); border:2px dashed var(--ink); border-radius:12px; padding:12px 16px; font-size:15px; }
table { border-collapse:collapse; width:100%; background:var(--surface); }
th, td { text-align:left; vertical-align:top; padding:10px 12px; border-bottom:1px solid #ddd8cc; font-size:15px; }
th { background:var(--ink); color:#fff; font-weight:800; font-size:13px; text-transform:uppercase; letter-spacing:.04em; }
td.id { font-family:var(--f-mono); font-weight:700; white-space:nowrap; }
.chip { display:inline-block; padding:3px 10px; border-radius:999px; font-weight:800; font-size:13px; border:2px solid var(--ink); white-space:nowrap; }
.chip.cumple { background:var(--lime); } .chip.no-cumple { background:var(--peach); } .chip.pregunta { background:var(--yellow); } .chip.pendiente { background:#eee; }
.eo { display:flex; gap:16px; flex-wrap:wrap; margin-top:6px; font-size:14px; } .eo span { background:#f3f1ea; border-radius:6px; padding:2px 8px; }
.nota { margin-top:6px; font-size:14px; color:var(--muted); }
img.mini { width:180px; border:1px solid #ccc; border-radius:6px; display:block; }
.preg { border-left:6px solid var(--morado); } .hallazgo { border-left:6px solid var(--bad); }
.hallazgo h3 { margin:0 0 6px; font:800 17px var(--f-body); } .hallazgo p { margin:4px 0; font-size:15px; }
.preg h3 { margin:0 0 6px; font:800 17px var(--f-body); } .preg p { margin:4px 0; font-size:15px; }
pre { background:#1d2130; color:#f2f2f2; border-radius:12px; padding:14px 16px; overflow:auto; font:13px/1.5 var(--f-mono); white-space:pre-wrap; }
.tecnico { font-size:14px; color:var(--muted); }
@media print { body { background:#fff; } .card, .kpi { box-shadow:none; } h2 { break-after:avoid; } tr, .card { break-inside:avoid; } .wrap { padding:0 4px; } }
</style></head>
<body><div class="wrap">
<div class="bar"><span>${LOGO ? `<img src="${LOGO}" alt="Knot Academy">` : ''}Bootcamp QA · Proyecto final</span><span>${esc(fecha)}</span></div>
<h1>${esc(P.nombre)}</h1>
<p class="sub">${esc(P.equipo)} · ${esc(P.sistema)}</p>

<div class="card"><p class="conclusion">${esc(conclusion)}</p></div>
<div class="kpis">
  <div class="kpi total"><b>${total}</b><span>casos ejecutados</span></div>
  <div class="kpi cumple"><b>${n('cumple')}</b><span>cumplen</span></div>
  <div class="kpi no-cumple"><b>${n('no-cumple')}</b><span>no cumplen</span></div>
  <div class="kpi pregunta"><b>${n('pregunta')}</b><span>preguntas para negocio</span></div>
</div>
<p class="advertencia"><b>Cómo leer este resultado.</b> ${esc(P.advertencia)}</p>

<h2>Qué se probó</h2>
<p>${esc(P.objetivo)}</p>
<table><thead><tr><th>Regla del negocio</th><th>De dónde sale</th></tr></thead><tbody>
${P.reglas.map((r) => `<tr><td>${esc(r.regla)}</td><td>${esc(r.origen)}</td></tr>`).join('\n')}
</tbody></table>

<h2>Resultado por caso</h2>
<table><thead><tr><th>Caso</th><th>Escenario</th><th>Resultado</th><th>Evidencia</th></tr></thead><tbody>
${pruebas.map(filaCaso).join('\n')}
</tbody></table>
<p class="tecnico">Cada caso tiene su video (en el video de la entrega, en este orden) y su captura de la pantalla final.</p>

${(P.hallazgos || []).length ? `<h2>Hallazgos</h2>
${P.hallazgos.map((h) => `<div class="card hallazgo"><h3>${esc(h.id)} · ${esc(h.titulo)}</h3><p><b>Caso:</b> ${esc(h.cp)}</p><p><b>Qué pasa:</b> ${esc(h.que_pasa)}</p><p><b>Impacto:</b> ${esc(h.impacto)}</p></div>`).join('\n')}` : ''}

${(P.preguntas || []).length ? `<h2>Preguntas para negocio</h2>
${P.preguntas.map((q) => `<div class="card preg"><h3>${esc(q.id)} · ${esc(q.pregunta)}</h3><p><b>Por qué importa:</b> ${esc(q.por_que)}</p><p><b>Mientras tanto se supuso:</b> ${esc(q.supuesto)}</p></div>`).join('\n')}` : ''}

<h2>Qué cambió frente a los casos recibidos</h2>
<table><thead><tr><th>Caso</th><th>Cambio y por qué</th></tr></thead><tbody>
${P.cambios.map((c) => `<tr><td class="id">${esc(c.cp)}</td><td>${esc(c.cambio)}</td></tr>`).join('\n')}
</tbody></table>

<h2>Siguientes pasos</h2>
<ol>${P.siguientes.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>

<h2>Anexo técnico</h2>
<p class="tecnico">Playwright con TypeScript y las capas del curso: configuración, datos (fábricas), páginas (Page Object), flujos, soporte (fixtures) y pruebas. Cada línea del Gherkin es un paso de la prueba con el mismo texto. <b>Trazabilidad: ${cubiertas} de ${lineas} líneas del Gherkin (${traza}%) tienen su paso ejecutado</b>${noAlcanzadas ? `; ${noAlcanzadas === 1 ? 'la otra no se alcanzó' : `las otras ${noAlcanzadas} no se alcanzaron`}: su caso se detuvo antes, en un paso anterior` : ''}${sinPrueba.length ? `; sin prueba: ${esc(sinPrueba.join(' · '))}` : ''}. Duración total: ${Math.round(pruebas.reduce((s, p) => s + p.segundos, 0))} s.</p>
<pre>${esc(fs.readFileSync(feature, 'utf8'))}</pre>
</div></body></html>`;
fs.writeFileSync(path.join(SALIDA, 'reporte-negocio.html'), html);
fs.copyFileSync(feature, path.join(SALIDA, path.basename(feature)));
if (P.recibido) fs.copyFileSync(path.join(DIR, P.recibido), path.join(SALIDA, path.basename(P.recibido)));

// ───────────── PDF, tarjetas y video ─────────────
(async () => {
  const { chromium } = require(path.join(RAIZ_REPO, 'node_modules', '@playwright/test'));
  const navegador = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 720 } });
  await pagina.goto(require('url').pathToFileURL(path.join(SALIDA, 'reporte-negocio.html')).href); // también en Windows (C:\…)
  await pagina.pdf({ path: path.join(SALIDA, 'reporte-negocio.pdf'), format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '14mm', left: '10mm', right: '10mm' } });

  const tarjeta = async (archivo, cuerpo) => {
    await pagina.setContent(`<html><body style="margin:0;width:1280px;height:720px;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box;background:#1d2130;color:#fff;font-family:'Segoe UI',system-ui,sans-serif">${cuerpo}</body></html>`);
    await pagina.screenshot({ path: archivo });
  };
  const tmp = path.join(SALIDA, '.video');
  fs.mkdirSync(tmp, { recursive: true });
  await tarjeta(path.join(tmp, 'portada.png'), `${LOGO ? `<img src="${LOGO}" style="height:44px;align-self:flex-start;margin-bottom:28px;filter:brightness(0) invert(1)">` : ''}
    <div style="color:#8be000;font:800 24px sans-serif;letter-spacing:.05em">${esc(P.equipo.toUpperCase())}</div>
    <div style="font:800 54px/1.15 sans-serif;margin:14px 0 22px">${esc(P.nombre)}</div>
    <div style="font:400 24px/1.5 sans-serif;opacity:.9">${total} casos · los pasos en pantalla son las líneas del Gherkin · ${esc(fecha)}</div>`);
  await tarjeta(path.join(tmp, 'cierre.png'), `<div style="font:800 46px sans-serif;margin-bottom:26px">Resultado</div>
    <div style="display:flex;gap:28px;font:800 30px sans-serif">
      <span style="background:#e2f7c9;color:#1d2130;border-radius:14px;padding:16px 24px">${n('cumple')} ${n('cumple') === 1 ? 'cumple' : 'cumplen'}</span>
      <span style="background:#ffdccf;color:#1d2130;border-radius:14px;padding:16px 24px">${n('no-cumple')} no ${n('no-cumple') === 1 ? 'cumple' : 'cumplen'}</span>
      ${n('pregunta') || (P.preguntas || []).length ? `<span style="background:#fffccb;color:#1d2130;border-radius:14px;padding:16px 24px">${n('pregunta')} ${n('pregunta') === 1 ? 'pregunta' : 'preguntas'} para negocio</span>` : ''}</div>
    <div style="font:400 24px/1.5 sans-serif;margin-top:30px;opacity:.9">${esc(conclusion)}</div>`);
  await navegador.close();

  // Un video de una corrida anterior no puede quedar como si fuera de esta.
  for (const viejo of ['video-pruebas.mp4', 'video-capitulos.txt']) fs.rmSync(path.join(SALIDA, viejo), { force: true });
  const sinVideo = () => { fs.rmSync(tmp, { recursive: true, force: true }); return fin(); };
  if (!pruebas.some((p) => p.video)) { console.log('Esta corrida no grabó video (falta el ffmpeg de Playwright): el reporte y las capturas están listos.'); return sinVideo(); }
  let ffmpeg = 'ffmpeg';
  try { execFileSync(ffmpeg, ['-version'], { stdio: 'ignore' }); } catch (e) { console.log('Sin ffmpeg en el equipo: el reporte está listo; el video de cada caso queda en resultados/ejecucion/ (video.webm, se abre con el navegador).'); return sinVideo(); }
  const comun = ['-r', '25', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1', '-an'];
  const partes = [];
  const clip = (entrada, salida, extra) => { execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...extra, '-i', entrada, ...comun, salida]); partes.push(salida); };
  clip(path.join(tmp, 'portada.png'), path.join(tmp, '00-portada.mp4'), ['-loop', '1', '-t', '4']);
  // Capítulos: en qué minuto empieza cada caso (para saltar directo a uno en la presentación).
  const duracion = (archivo) => { try { return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', archivo]).toString().trim()) || 0; } catch (e) { return 0; } };
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const capitulos = [];
  let t = 4;
  pruebas.forEach((p, i) => {
    if (!p.video) return;
    const salida = path.join(tmp, `${String(i + 1).padStart(2, '0')}.mp4`);
    clip(p.video, salida, []);
    capitulos.push(`${mmss(t)}  ${p.titulo.replace(/@(\S+)\s*/g, (m, tag) => (/^CP-\d+$/.test(tag) ? tag + ' ' : ''))}  ·  ${ETIQUETA[p.estado]}`);
    t += duracion(salida);
  });
  capitulos.push(`${mmss(t)}  Resultado`);
  clip(path.join(tmp, 'cierre.png'), path.join(tmp, '99-cierre.mp4'), ['-loop', '1', '-t', '6']);
  fs.writeFileSync(path.join(tmp, 'lista.txt'), partes.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'lista.txt'), '-c', 'copy', '-movflags', '+faststart', path.join(SALIDA, 'video-pruebas.mp4')]);
  fs.writeFileSync(path.join(SALIDA, 'video-capitulos.txt'), `Capítulos de video-pruebas.mp4 (minuto:segundo · caso · resultado)\n\n${capitulos.join('\n')}\n`);
  fs.rmSync(tmp, { recursive: true, force: true });
  fin();
})().catch((e) => { console.error(e); process.exit(1); });

function fin() {
  console.log(`\n${conclusion}\nTrazabilidad: ${cubiertas}/${lineas} líneas del Gherkin (${traza}%)${noAlcanzadas ? ` · ${noAlcanzadas} no alcanzada(s): el caso se detuvo antes` : ''}${sinPrueba.length ? ' · sin prueba: ' + sinPrueba.join(' · ') : ''}`);
  const hay = ['reporte-negocio.html', 'reporte-negocio.pdf', 'video-pruebas.mp4', 'video-capitulos.txt', 'capturas'].filter((f) => fs.existsSync(path.join(SALIDA, f)));
  console.log(`Entrega: ${path.relative(process.cwd(), SALIDA)}/ (${hay.map((f) => (f === 'capturas' ? 'capturas/' : f)).join(', ')}, .feature)`);
}
