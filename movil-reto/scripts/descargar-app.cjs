// Baja la app de práctica de WebdriverIO (native-demo-app, Android) a movil-reto/apps/.
// Es una app PÚBLICA hecha para practicar automatización (licencia MIT, OpenJS Foundation):
// no es de ningún banco y no maneja datos reales. Fuente: https://github.com/webdriverio/native-demo-app/releases
//
//   node scripts/descargar-app.cjs              (o: npm run app  /  npm.cmd run app en PowerShell)  → la 1.0.8 (29 MB)
//   node scripts/descargar-app.cjs 2.2.0        → la más nueva (124 MB); luego RUTA_APP (ver .env.ejemplo)
//
// Funciona igual en Windows, macOS y Linux: solo usa Node (sin curl, sin PowerShell, sin bash).
// (Termina en .cjs porque usa require(): el package.json dice "type": "module".)
//
// Detrás de un proxy corporativo: Node 22 NO lee el proxy del sistema por sí solo.
//   - Si TI te da el proxy:   $env:HTTPS_PROXY = 'http://proxy.empresa:8080'   (y se usa aquí)
//   - Si el proxy inspecciona SSL: $env:NODE_EXTRA_CA_CERTS = 'C:\ruta\certificado-de-ti.pem'
//   - Si nada funciona: baja el APK desde el navegador (URL de abajo) y déjalo en movil-reto/apps/ con el mismo nombre.
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const crypto = require('crypto');
const tls = require('tls');

// Versiones FIJAS, con su tamaño y su huella (sha256) tal como salen de la página de releases de GitHub.
const VERSIONES = {
  '1.0.8': { bytes: 29006429, sha256: '916731e06fce5f8e5175149c44ebd3c06637c00ac6b5414fe746517a8609b2d4' },
  '2.2.0': { bytes: 123595826, sha256: 'fe1d605ce099c73d93f33e5cbcb0df0bea437ce57aaaaf156b3b0fa1ca54931d' },
};
const VERSION = process.argv[2] || '1.0.8';
if (!VERSIONES[VERSION]) {
  console.error(`Versión desconocida: ${VERSION}. Usa una de: ${Object.keys(VERSIONES).join(', ')}`);
  process.exit(1);
}
const { bytes: TAMANO_ESPERADO, sha256: HUELLA } = VERSIONES[VERSION];
const ARCHIVO = `android.wdio.native.app.v${VERSION}.apk`;
const URL_APK = `https://github.com/webdriverio/native-demo-app/releases/download/v${VERSION}/${ARCHIVO}`;

const CARPETA = path.join(__dirname, '..', 'apps');
const DESTINO = path.join(CARPETA, ARCHIVO);

function conProxy() {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  return proxy ? new URL(proxy) : null;
}

// Pide una URL y sigue las redirecciones (GitHub manda a otro servidor para el archivo).
function bajar(url, saltos = 0) {
  return new Promise((resolve, reject) => {
    if (saltos > 5) return reject(new Error('Demasiadas redirecciones.'));
    const destino = new URL(url);
    const proxy = conProxy();
    const alListo = (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        return resolve(bajar(new URL(res.headers.location, url).toString(), saltos + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`El servidor respondió ${res.statusCode} para ${url}`));
      }
      resolve(res);
    };
    if (!proxy) {
      https.get(destino, { headers: { 'User-Agent': 'descargar-app' } }, alListo).on('error', reject);
      return;
    }
    // Túnel por el proxy (CONNECT), sin librerías extra.
    const pedido = http.request({
      host: proxy.hostname,
      port: proxy.port || 8080,
      method: 'CONNECT',
      path: `${destino.hostname}:443`,
      headers: proxy.username ? { 'Proxy-Authorization': 'Basic ' + Buffer.from(`${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`).toString('base64') } : {},
    });
    pedido.on('connect', (res, socket) => {
      if (res.statusCode !== 200) return reject(new Error(`El proxy respondió ${res.statusCode}`));
      https.get(destino, {
        agent: false,
        createConnection: () => tls.connect({ socket, servername: destino.hostname }),
        headers: { 'User-Agent': 'descargar-app' },
      }, alListo).on('error', reject);
    });
    pedido.on('error', reject);
    pedido.end();
  });
}

function huellaDe(archivo) {
  return crypto.createHash('sha256').update(fs.readFileSync(archivo)).digest('hex');
}

async function main() {
  fs.mkdirSync(CARPETA, { recursive: true });
  if (fs.existsSync(DESTINO) && fs.statSync(DESTINO).size === TAMANO_ESPERADO && huellaDe(DESTINO) === HUELLA) {
    console.log(`Ya está: ${path.relative(process.cwd(), DESTINO)} (${(TAMANO_ESPERADO / 1e6).toFixed(1)} MB). No se baja de nuevo.`);
    return;
  }
  console.log(`Bajando la app de práctica ${VERSION} (${(TAMANO_ESPERADO / 1e6).toFixed(0)} MB)...\n  ${URL_APK}`);
  const res = await bajar(URL_APK);
  const temporal = DESTINO + '.parcial';
  const hash = crypto.createHash('sha256');
  let bytes = 0;
  await new Promise((resolve, reject) => {
    const salida = fs.createWriteStream(temporal);
    res.on('data', (trozo) => { bytes += trozo.length; hash.update(trozo); });
    res.pipe(salida);
    salida.on('finish', resolve);
    res.on('error', reject);
    salida.on('error', reject);
  });
  const huella = hash.digest('hex');
  if (bytes !== TAMANO_ESPERADO || huella !== HUELLA) {
    fs.rmSync(temporal, { force: true });
    throw new Error(`El archivo llegó incompleto o es otro (${bytes} bytes, se esperaban ${TAMANO_ESPERADO}). ` +
      'Si estás detrás de un proxy, puede que te haya devuelto una página de bloqueo: pídele a TI que permita github.com.');
  }
  fs.renameSync(temporal, DESTINO);
  console.log(`Listo: ${path.relative(process.cwd(), DESTINO)} (${(bytes / 1e6).toFixed(1)} MB, sha256 ${huella.slice(0, 16)}..., la huella coincide)`);
}

main().catch((error) => {
  console.error(`\nNo se pudo bajar la app: ${error.message}`);
  console.error(`Plan B: ábrela en el navegador, guárdala en movil-reto/apps/${ARCHIVO} y vuelve a correr las pruebas.`);
  console.error(`  ${URL_APK}`);
  process.exit(1);
});
