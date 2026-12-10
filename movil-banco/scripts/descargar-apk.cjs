/**
 * Descarga el APK del Banco Demo desde el release del repositorio y lo deja en apps/banco-demo.apk.
 *
 *   npm.cmd run app:descargar        (macOS: npm run app:descargar)
 *
 * El release está FIJO (no «latest»): así todo el grupo prueba la misma app que el instructor.
 * Antes de guardarlo compara su huella (SHA-256). Si la red corporativa devuelve una página de bloqueo
 * en lugar del archivo, la huella no coincide y el script lo dice aquí, no Appium con un error ilegible.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const VERSION = 'movil-banco-v1.0.0';
const URL = `https://github.com/coach1-knotacademy/knot-qa-framework/releases/download/${VERSION}/banco-demo.apk`;
const PAGINA = `https://github.com/coach1-knotacademy/knot-qa-framework/releases/tag/${VERSION}`;
const HUELLA = 'bdfc8bfe0118f8927fa42c843f19f80681d0b8310acf62d0b49d7390971cfb53';

const destino = path.resolve(__dirname, '..', 'apps', 'banco-demo.apk');
const huellaDe = (datos) => crypto.createHash('sha256').update(datos).digest('hex');

function aMano(motivo) {
  console.error(`\n${motivo}\n`);
  console.error('  Plan B, a mano:');
  console.error(`    1. Abre ${PAGINA}`);
  console.error('    2. Descarga «banco-demo.apk» (en Assets).');
  console.error(`    3. Ponlo en ${destino}\n`);
  process.exit(1);
}

(async () => {
  if (fs.existsSync(destino) && huellaDe(fs.readFileSync(destino)) === HUELLA) {
    console.log(`Ya tienes el APK correcto (${VERSION}) en ${destino}. No hace falta descargarlo.`);
    return;
  }
  console.log(`Descargando ${VERSION} desde GitHub…`);
  let datos;
  try {
    const respuesta = await fetch(URL, { redirect: 'follow', signal: AbortSignal.timeout(120_000) });
    if (!respuesta.ok) aMano(`GitHub respondió ${respuesta.status} al pedir el APK.`);
    datos = Buffer.from(await respuesta.arrayBuffer());
  } catch (error) {
    aMano(`No pude descargar el APK: ${error.message}. ¿La red bloquea github.com o sus descargas?`);
  }
  if (huellaDe(datos) !== HUELLA) {
    aMano(
      `Lo que llegó no es el APK del curso (${datos.length} bytes, huella distinta).\n` +
      'Suele pasar cuando la red corporativa devuelve una página de bloqueo en lugar del archivo.',
    );
  }
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  const temporal = `${destino}.descargando`;
  fs.writeFileSync(temporal, datos);
  fs.renameSync(temporal, destino);
  console.log(`Listo: ${destino} (${(datos.length / 1024 / 1024).toFixed(1)} MB, huella verificada).`);
})();
