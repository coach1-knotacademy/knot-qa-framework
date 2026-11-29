import { test, expect } from '@playwright/test';
import { spawn } from 'child_process';
import * as path from 'path';

/**
 * Lo que protege al demo publicado, probado en local:
 *   - servidor 4313: código de clase «clase-de-prueba», 12 peticiones por minuto, 3 turnos por llamada;
 *   - un servidor propio con una clave FALSA, para comprobar que la clave nunca sale (ni en respuestas, ni en la consola,
 *     ni en los archivos que sirve) y que no se pueden pedir archivos fuera de app/.
 * Estas pruebas van en serie: comparten el límite por minuto del servidor 4313.
 */
test.describe.configure({ mode: 'serial' });
const CODIGO = { 'X-Codigo-Clase': 'clase-de-prueba' };

test('CP-342 · Sin código de clase: 401; salud sí responde y dice que se requiere', async ({ request }) => {
  const s = await (await request.get('/api/salud')).json();
  expect(s.requiere_codigo).toBe(true);
  const r = await request.get('/api/catalogo');
  expect(r.status()).toBe(401);
  expect((await r.json()).error.codigo).toBe('codigo_de_clase');
  expect((await request.get('/api/catalogo', { headers: { 'X-Codigo-Clase': 'otro' } })).status()).toBe(401);
});

test('CP-326 · Tope de turnos (3): el agente cierra en el tercer turno y el cuarto es 409', async ({ request }) => {
  const c = await (await request.post('/api/conversaciones', { headers: CODIGO, data: { perfil: 'persona' } })).json();
  const id = c.conversacion.id;
  for (const texto of ['¿Qué?', 'Sí, con ella.', '52345678']) {
    expect((await request.post(`/api/conversaciones/${id}/turnos`, { headers: CODIGO, data: { texto } })).status()).toBe(201);
  }
  const d = await (await request.get(`/api/conversaciones/${id}`, { headers: CODIGO })).json();
  expect(d.estado).toBe('finalizada');
  expect(d.motivo_cierre).toBe('tope_de_turnos');
  expect(d.resumen).not.toBeNull();
  const r = await request.post(`/api/conversaciones/${id}/turnos`, { headers: CODIGO, data: { texto: 'hola' } });
  expect(r.status()).toBe(409);
});

test('CP-343 · Límite por IP: pasado el tope del minuto responde 429 con Retry-After', async ({ request }) => {
  let r;
  for (let i = 0; i < 20; i++) {
    r = await request.get('/api/catalogo', { headers: CODIGO });
    if (r.status() === 429) break;
  }
  expect(r!.status()).toBe(429);
  expect(r!.headers()['retry-after']).toBe('60');
  expect((await r!.json()).error.codigo).toBe('demasiadas_peticiones');
  // La salud no cuenta para el límite: el monitoreo siempre responde.
  expect((await request.get('/api/salud')).status()).toBe(200);
});

test('CP-344 · La clave nunca sale: ni en las respuestas, ni en la consola del servidor, ni en los archivos', async ({ request }) => {
  const CLAVE = 'sk-ant-prueba-NO-ES-REAL-9876543210';
  const puerto = 4319;
  const hijo = spawn(process.execPath, [path.join(__dirname, '..', 'servidor', 'servidor.js')], {
    env: { ...process.env, PUERTO_VOZ: String(puerto), ANTHROPIC_API_KEY: CLAVE, IA_HABILITADA: '0', LIMITE_POR_MINUTO: '1000' },
  });
  let consola = '';
  hijo.stdout.on('data', (d) => { consola += d; });
  hijo.stderr.on('data', (d) => { consola += d; });
  try {
    const base = `http://127.0.0.1:${puerto}`;
    await expect.poll(async () => (await request.get(`${base}/api/salud`).catch(() => null))?.status(), { timeout: 10_000 }).toBe(200);
    const respuestas: string[] = [];
    const guardar = async (r: { text(): Promise<string> }) => { respuestas.push(await r.text()); };
    await guardar(await request.get(`${base}/api/salud`));
    await guardar(await request.get(`${base}/api/catalogo`));
    const c = await request.post(`${base}/api/conversaciones`, { data: { perfil: 'paga' } });
    const id = (await c.json()).conversacion.id;
    await guardar(c);
    await guardar(await request.post(`${base}/api/conversaciones`, { data: { perfil: 'paga', modo: 'ia' } }));
    await guardar(await request.post(`${base}/api/conversaciones/${id}/turnos`, { data: { avanzar: true } }));
    await guardar(await request.get(`${base}/api/conversaciones?incluir_turnos=true`));
    await guardar(await request.get(`${base}/api/conversaciones/${id}/evaluacion`));
    for (const f of ['/', '/app.js', '/api-navegador.js', '/nucleo/api.js', '/nucleo/agente.js']) await guardar(await request.get(`${base}${f}`));
    for (const r of respuestas) expect(r).not.toContain(CLAVE);
    expect(consola).not.toContain(CLAVE);
    expect(consola).toContain('Modo IA: no disponible');
    // Solo se sirven app/ y nucleo/: nada del servidor, del .env ni de los documentos del instructor.
    for (const f of ['/../.env', '/%2e%2e/%2e%2e/.env', '/servidor/config.js', '/HALLAZGOS_INSTRUCTOR.md', '/nucleo/../servidor/ia.js', '/package.json']) {
      const r = await request.get(`${base}${f}`);
      expect(r.status(), f).toBe(404);
    }
  } finally {
    hijo.kill();
  }
});
