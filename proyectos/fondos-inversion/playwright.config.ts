import { defineConfig, devices } from '@playwright/test';
import { videoDelProyecto } from '../_comun/grabacion';
import { entorno } from './src/config/entorno';

/**
 * Proyecto Fondos de inversión: un framework aparte con las mismas capas del curso (config, datos, páginas, flujos,
 * soporte y pruebas). Graba un video por caso y deja los resultados para el reporte para negocio.
 *   npx playwright test -c proyectos/fondos-inversion
 */
export default defineConfig({
  testDir: 'tests',
  outputDir: 'resultados/ejecucion',
  fullyParallel: false,
  workers: 1, // en orden: el video final sigue el orden del .feature
  retries: 0,
  timeout: 60_000,
  reporter: [
    ['list'],
    ['json', { outputFile: 'resultados/resultados.json' }],
    ['html', { outputFolder: 'resultados/reporte-tecnico', open: 'never' }],
  ],
  use: {
    ...devices['Desktop Chrome'],
    channel: process.env.PW_CHANNEL || undefined,
    baseURL: entorno.urlBase,
    viewport: { width: 1280, height: 720 },
    video: videoDelProyecto(), // sin el ffmpeg de Playwright, sin video (y avisa): ver _comun/grabacion.ts
    screenshot: 'on',
    trace: 'retain-on-failure',
    launchOptions: { slowMo: entorno.lento },
  },
  webServer: process.env.FONDOS_URL ? undefined : {
    command: `node ../_comun/servir.cjs app ${entorno.puerto}`,
    url: entorno.urlBase,
    reuseExistingServer: true,
  },
});
