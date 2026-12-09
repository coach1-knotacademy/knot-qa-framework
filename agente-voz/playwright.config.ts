import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas del demo de voz (aparte del framework de la raíz: su propio package.json y su propia configuración).
 *
 *   npm test            todo en MODO GUION: reglas, API, seguridad, Netlify (simulado), interfaz y la página sin servidor.
 *                       Los servidores de prueba IGNORAN la clave de Claude (VOZ_IGNORAR_CLAVE=1): nunca gastan.
 *   npm run test:ia     solo el modo IA (gasta tokens). Corre únicamente si se pide y si hay ANTHROPIC_API_KEY.
 *
 * Puertos: 4311 (servidor de pruebas), 4313 (con código de clase y topes bajos), 4312 (modo IA). Nunca 4000 ni 8777.
 */
const pedidos = process.argv.flatMap((a, i, todos) => (a.startsWith('--project=') ? [a.slice(10)] : a === '--project' ? [todos[i + 1]] : []));
// Los procesos de Playwright que corren las pruebas no ven la línea de comandos: la marca queda en el entorno,
// que sí heredan (el mismo patrón de KNOT_TRIAGE en la raíz). Sin esto: «Project "ia" not found in the worker process».
if (pedidos.includes('ia')) process.env.VOZ_PROYECTO_IA = '1';
if (pedidos.length > 0 && pedidos.every((p) => p === 'ia')) process.env.VOZ_SOLO_IA = '1';
const conIA = process.env.VOZ_PROYECTO_IA === '1';
const soloIA = process.env.VOZ_SOLO_IA === '1';

export const PUERTO = 4311;
export const PUERTO_SEGURIDAD = 4313;
export const PUERTO_IA = 4312;

const servidor = (puerto: number, env: Record<string, string>) => ({
  command: 'node servidor/servidor.js',
  url: `http://127.0.0.1:${puerto}/api/salud`,
  reuseExistingServer: false,
  timeout: 30_000,
  env: { PUERTO_VOZ: String(puerto), ...env },
});

export default defineConfig({
  testDir: 'pruebas',
  testIgnore: 'gherkin.spec.ts', // tiene su propia configuración, sin servidores
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: soloIA
    ? [servidor(PUERTO_IA, { TOPE_TURNOS: '12', LIMITE_POR_MINUTO: '1000' })]
    : [
        servidor(PUERTO, { VOZ_IGNORAR_CLAVE: '1', LIMITE_POR_MINUTO: '100000' }),
        servidor(PUERTO_SEGURIDAD, { VOZ_IGNORAR_CLAVE: '1', CODIGO_CLASE: 'clase-de-prueba', LIMITE_POR_MINUTO: '12', TOPE_TURNOS: '3' }),
        ...(conIA ? [servidor(PUERTO_IA, { TOPE_TURNOS: '12', LIMITE_POR_MINUTO: '1000' })] : []),
      ],
  projects: [
    { name: 'reglas', testMatch: /(reglas|ia-simulada|paridad|netlify)\.spec\.ts/ },
    { name: 'api', testMatch: /api\.spec\.ts/, use: { baseURL: `http://127.0.0.1:${PUERTO}` } },
    { name: 'seguridad', testMatch: /seguridad\.spec\.ts/, use: { baseURL: `http://127.0.0.1:${PUERTO_SEGURIDAD}` } },
    { name: 'hallazgos', testMatch: /hallazgos\.instructor\.spec\.ts/, use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${PUERTO}` } },
    { name: 'ui', testMatch: /ui\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, baseURL: `http://127.0.0.1:${PUERTO}`, channel: process.env.PW_CHANNEL } },
    { name: 'pages', testMatch: /pages\.spec\.ts/, use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL } },
    ...(conIA ? [{ name: 'ia', testMatch: /ia\.spec\.ts/, timeout: 240_000, use: { baseURL: `http://127.0.0.1:${PUERTO_IA}` } }] : []),
  ],
});
