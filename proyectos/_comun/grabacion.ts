import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * El video de cada caso lo graba Playwright con SU ffmpeg (se descarga con el navegador: `npx playwright install`).
 * En una red que bloquea esa descarga, las pruebas corren con Edge o Chrome instalados (PW_CHANNEL), pero sin ese ffmpeg
 * NINGUNA prueba arranca si se pide video. Aquí se revisa antes: si falta, las pruebas corren sin video y se avisa.
 */
function carpetaDeNavegadores(): string {
  const propia = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (propia === '0') return path.join(path.dirname(require.resolve('playwright-core/package.json')), '.local-browsers');
  if (propia) return propia;
  if (process.platform === 'win32') return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'ms-playwright');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');
  return path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'ms-playwright');
}

export function hayFfmpegDePlaywright(): boolean {
  try {
    // browsers.json no está en los «exports» del paquete: se lee del disco, junto a su package.json.
    const raiz = path.dirname(require.resolve('playwright-core/package.json'));
    const lista = JSON.parse(fs.readFileSync(path.join(raiz, 'browsers.json'), 'utf8')) as { browsers: { name: string; revision: string }[] };
    const ffmpeg = lista.browsers.find((b) => b.name === 'ffmpeg');
    if (!ffmpeg) return true; // otra versión de Playwright: que decida ella
    const carpeta = path.join(carpetaDeNavegadores(), `ffmpeg-${ffmpeg.revision}`);
    return fs.existsSync(carpeta) && fs.readdirSync(carpeta).some((f) => f.startsWith('ffmpeg'));
  } catch {
    return true;
  }
}

/** Lo que va en `use.video` de cada proyecto: el video de 1280×720, o nada (con un aviso) si falta el ffmpeg. */
export function videoDelProyecto(): { mode: 'on'; size: { width: number; height: number } } | 'off' {
  if (hayFfmpegDePlaywright()) return { mode: 'on', size: { width: 1280, height: 720 } };
  if (process.env.TEST_WORKER_INDEX === undefined) {
    console.log('\n[AVISO] Falta el ffmpeg de Playwright: las pruebas corren SIN video (el reporte y las capturas salen igual).');
    console.log('        Para el video, en esta misma ventana: npx.cmd playwright install ffmpeg   y vuelve a correr.\n');
  }
  return 'off';
}
