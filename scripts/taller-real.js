// TALLER (dic.) · Trae el .feature del ÚLTIMO commit de un equipo desde el servidor del taller.
//
// Lo usa tests/toolshop-taller/feature-del-equipo.spec.ts (la ejecución real), y también sirve a mano para mirar
// qué se va a correr:
//   TALLER_API=https://<sitio>/taller/api  TALLER_TOKEN_CI=...  TALLER_EQUIPO=toolshop  node scripts/taller-real.js
//   (Windows: $env:TALLER_API = '...'; $env:TALLER_TOKEN_CI = '...'; node scripts/taller-real.js)
//
// Hace UNA petición: GET ${TALLER_API}/repo?equipo=... con «Authorization: Bearer ${TALLER_TOKEN_CI}».
// Guarda el .feature en la carpeta que diga --carpeta (por defecto reportes/taller-real/descargas/).
// Con --json escribe en la salida una línea JSON: { ruta, archivo, sha, mensaje, yaCorrido } (eso lee el spec).
// La clave (el token) se lee del ambiente: nunca va en la línea de comandos ni se imprime.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const args = process.argv.slice(2);
const conJson = args.includes('--json');
const iCarpeta = args.indexOf('--carpeta');
const carpeta = iCarpeta > -1 ? path.resolve(args[iCarpeta + 1]) : path.join(RAIZ, 'reportes', 'taller-real', 'descargas');

const api = String(process.env.TALLER_API || '').replace(/\/+$/, '');
const token = process.env.TALLER_TOKEN_CI || '';
const equipo = process.env.TALLER_EQUIPO || 'toolshop';

function salir(mensaje) {
  console.error(`taller-real: ${mensaje}`);
  process.exit(1);
}

async function principal() {
  if (!api || !token) salir('faltan TALLER_API o TALLER_TOKEN_CI (la dirección del servidor del taller y la clave del pipeline).');
  let r;
  try {
    r = await fetch(`${api}/repo?equipo=${encodeURIComponent(equipo)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    salir(`no se pudo hablar con ${api} (${e.message}).`);
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) salir(`el servidor respondió ${r.status}: ${datos.error || 'sin detalle'}.`);

  const repo = datos.repo;
  // Una rama sin commits no es un error: no hay nada que correr todavía.
  if (!repo || !Array.isArray(repo.commits) || !repo.commits.length) {
    const vacio = { ruta: null, archivo: null, sha: null, mensaje: null, yaCorrido: false, vacio: true };
    if (conJson) console.log(JSON.stringify(vacio));
    else console.log(`La rama de «${equipo}» todavía no tiene commits.`);
    return;
  }

  // El último commit es el HEAD de la rama. Su .feature: la clave que termina en .feature (o la única que hay).
  const head = repo.commits[repo.commits.length - 1];
  const nombres = Object.keys(head.archivos || {});
  const archivo = nombres.find((n) => n.endsWith('.feature')) || (nombres.length === 1 ? nombres[0] : null);
  if (!archivo) salir(`el commit ${head.sha} no tiene un archivo .feature.`);

  // ¿Este commit ya tiene una ejecución real? (el cron no la repite)
  const yaCorrido = (repo.ejecuciones || []).some((e) => e.evento === 'pipeline real' && e.sha === head.sha);

  fs.mkdirSync(carpeta, { recursive: true });
  // El nombre del archivo viene de un equipo: se limpia para que no pueda salirse de la carpeta.
  const ruta = path.join(carpeta, `${equipo}-${head.sha}-${path.basename(archivo).replace(/[^\w.-]/g, '_')}`);
  fs.writeFileSync(ruta, head.archivos[archivo], 'utf8');

  const salida = { ruta, archivo, sha: head.sha, mensaje: head.mensaje, yaCorrido };
  if (conJson) console.log(JSON.stringify(salida));
  else console.log(`Equipo ${equipo} · commit ${head.sha} «${head.mensaje}» · ${archivo}\nGuardado en ${path.relative(RAIZ, ruta)}` + (yaCorrido ? '\nEste commit YA tiene una ejecución real.' : ''));
}

principal().catch((e) => salir(e.message));
