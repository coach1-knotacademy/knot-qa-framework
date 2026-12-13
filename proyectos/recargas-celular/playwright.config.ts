import { defineConfig, devices } from '@playwright/test';
import { videoDelProyecto } from '../_comun/grabacion';
import { entorno } from './src/config/entorno';

/**
 * Proyecto Recargas (Equipo 7): las capas del curso, sobre el Banco Demo del curso. Graba un video por caso y deja
 * los resultados para el reporte para negocio.
 *   npx playwright test -c proyectos/recargas-celular
 */
export default defineConfig({
  testDir: 'tests',
  outputDir: 'resultados/ejecucion',
  fullyParallel: false,
  workers: 1, // en orden (el video sigue el .feature) y de a uno: el buzón de SMS es por usuario, no por sesión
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
  // El Banco Demo del curso (banco-demo/server.js), tal cual, en un puerto propio.
  webServer: {
    command: 'node ../../banco-demo/server.js',
    env: { PUERTO_DEMO: String(entorno.puerto) },
    url: `${entorno.urlBase}/api/salud`,
    reuseExistingServer: true,
  },
});
