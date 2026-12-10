/**
 * TALLER (dic.) · El servidor (taller-servidor/servidor.js) sin desplegar: una tienda en memoria con la forma de
 * Netlify Blobs y un Claude falso. Corre con el proyecto «gherkin».
 */
import { test, expect } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const { crearManejadorTaller } = require('../../taller-servidor/servidor.js') as any;
const G = require('../../laboratorio/taller-git.js') as any;

function tiendaEnMemoria() {
  const datos = new Map<string, { valor: any; etag: string }>();
  let n = 0;
  return {
    async get(k: string) { const d = datos.get(k); return d ? JSON.parse(JSON.stringify(d.valor)) : null; },
    async getWithMetadata(k: string) { const d = datos.get(k); return d ? { data: JSON.parse(JSON.stringify(d.valor)), etag: d.etag } : null; },
    async setJSON(k: string, v: any, op: any = {}) {
      const d = datos.get(k);
      if (op.onlyIfNew && d) return { modified: false };
      if (op.onlyIfMatch && (!d || d.etag !== op.onlyIfMatch)) return { modified: false };
      datos.set(k, { valor: JSON.parse(JSON.stringify(v)), etag: 'e' + ++n });
      return { modified: true };
    },
  };
}
const claudeFalso = (texto: string) => class { beta = { messages: { create: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: texto }], usage: { input_tokens: 10, output_tokens: 5 } }) } }; };
const ENV = {
  TALLER_SECRETO: 'secreto-de-prueba', TALLER_CLAVES: JSON.stringify({ toolshop: 'pinzas-1', core: 'lija-2', instructor: 'tablero-3' }),
  TALLER_VETADOS: JSON.stringify(['empresa real']), TALLER_TOKEN_CI: 'token-ci', ANTHROPIC_API_KEY: 'x', TALLER_IA_TOPE_EQUIPO_DIA: '2',
};
const ORIGEN = 'https://coach1-knotacademy.github.io';

function cliente(opciones: any = {}) {
  const manejar = crearManejadorTaller({ store: tiendaEnMemoria(), env: { ...ENV, ...(opciones.env || {}) }, Anthropic: claudeFalso(opciones.ia || '{"hallazgos":[{"linea":3,"que_pasa":"x","propuesta":"y"}],"pregunta":"¿z?"}') });
  return async (metodo: string, ruta: string, cuerpo?: any, token?: string) => {
    const r: Response = await manejar(new Request('https://x.netlify.app/taller/api' + ruta, { method: metodo, headers: { Origin: ORIGEN, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }));
    const texto = await r.text();
    return { estado: r.status, datos: texto ? JSON.parse(texto) : null, cors: r.headers.get('access-control-allow-origin') };
  };
}
async function repoCon(equipo: string, textos: string[]) {
  const repo = G.crearRepo(equipo);
  for (const t of textos) await G.commit(repo, { autor: 'A', mensaje: 'commit ' + t.slice(0, 10), archivos: { 'a.feature': t } });
  return repo;
}

test('salud, CORS para Pages y entrar con la clave del equipo', async () => {
  const api = cliente();
  const salud = await api('GET', '/salud');
  expect(salud.estado).toBe(200);
  expect(salud.cors).toBe(ORIGEN);
  expect((await api('OPTIONS', '/repo')).estado).toBe(204);
  expect((await api('POST', '/entrar', { equipo: 'toolshop', clave: 'mal' })).estado).toBe(401);
  const ok = await api('POST', '/entrar', { equipo: 'toolshop', clave: 'pinzas-1' });
  // La clave dictada en voz alta entra con espacios o mayúsculas; otra palabra no.
  expect((await api('POST', '/entrar', { equipo: 'toolshop', clave: ' Pinzas -1 ' })).estado).toBe(200);
  expect((await api('POST', '/entrar', { equipo: 'toolshop', clave: 'pinzas-2' })).estado).toBe(401);
  expect(ok.estado).toBe(200);
  expect(ok.datos.rol).toBe('equipo');
  expect((await api('GET', '/repo', undefined, ok.datos.token + 'x')).estado).toBe(401);
});

test('push solo hacia adelante: rama compartida, rechazo sin pull y force push bloqueado', async () => {
  const api = cliente();
  const { token } = (await api('POST', '/entrar', { equipo: 'toolshop', clave: 'pinzas-1' })).datos;
  expect((await api('GET', '/repo', undefined, token)).datos.repo).toBeNull();
  const v1 = await repoCon('toolshop', ['uno']);
  const p1 = await api('PUT', '/repo', { repo: v1, base: null }, token);
  expect(p1.estado).toBe(200);
  // Otro integrante con la versión vieja: rechazado hasta hacer pull.
  const v2 = await repoCon('toolshop', ['uno']);
  await G.commit(v2, { autor: 'B', mensaje: 'otro', archivos: { 'a.feature': 'dos' } });
  expect((await api('PUT', '/repo', { repo: v2, base: null }, token)).estado).toBe(409);
  // Reescribir la historia (otro commit 1): rechazado aunque traiga la versión correcta.
  const otra = await repoCon('toolshop', ['distinto']);
  const r = await api('PUT', '/repo', { repo: otra, base: p1.datos.version }, token);
  expect(r.estado).toBe(409);
  expect(r.datos.motivo).toContain('reescribir la historia');
  // Con pull (la versión actual) y el commit encima: entra.
  const actual = (await api('GET', '/repo', undefined, token)).datos;
  await G.commit(actual.repo, { autor: 'B', mensaje: 'encima', archivos: { 'a.feature': 'tres' } });
  expect((await api('PUT', '/repo', { repo: actual.repo, base: actual.version }, token)).estado).toBe(200);
});

test('pre-receive: el servidor vuelve a correr la compuerta con la lista en claro', async () => {
  const api = cliente();
  const { token } = (await api('POST', '/entrar', { equipo: 'core', clave: 'lija-2' })).datos;
  const malo = await repoCon('core', ['Dado que la Empresa Real aprueba']);
  const r = await api('PUT', '/repo', { repo: malo, base: null }, token);
  expect(r.estado).toBe(422);
  expect(r.datos.motivo).toContain('pre-receive');
  // Un equipo no escribe en la rama de otro.
  const ajeno = await repoCon('toolshop', ['uno']);
  expect((await api('PUT', '/repo', { repo: ajeno, base: null }, token)).estado).toBe(400);
});

test('tablero solo del instructor; el pipeline real deja su resultado y el equipo lo ve en su rama', async () => {
  const api = cliente();
  const eq = (await api('POST', '/entrar', { equipo: 'toolshop', clave: 'pinzas-1' })).datos.token;
  const ins = (await api('POST', '/entrar', { equipo: 'instructor', clave: 'tablero-3' })).datos.token;
  const repo = await repoCon('toolshop', ['uno']);
  await api('PUT', '/repo', { repo, base: null }, eq);
  expect((await api('GET', '/tablero', undefined, eq)).estado).toBe(403);
  const reporte = { fecha: 'x', resumen: { total: 1, verdes: 0, rojos: 1, pendientes: 0, texto: '1 escenario, 0 en verde, 1 en rojo' }, escenarios: [{ titulo: 'CP-603', estado: 'rojo', pasos: [], mensaje: 'Esperado: a' }] };
  expect((await api('POST', '/real', { equipo: 'toolshop', sha: repo.commits[0].sha, reporte }, eq)).estado).toBe(403);
  expect((await api('POST', '/real', { equipo: 'toolshop', sha: repo.commits[0].sha, reporte }, 'token-ci')).estado).toBe(201);
  const visto = (await api('GET', '/repo', undefined, eq)).datos.repo;
  expect(visto.ejecuciones.find((r: any) => r.evento === 'pipeline real').estado).toBe('falla');
  const lectura = await api('GET', '/repo?equipo=toolshop', undefined, 'token-ci');
  expect(lectura.datos.repo.commits).toHaveLength(1);
  const tablero = await api('GET', '/tablero', undefined, ins);
  const fila = tablero.datos.equipos.find((e: any) => e.id === 'toolshop');
  expect(fila.commits).toBe(1);
  expect(fila.real.estado).toBe('falla');
});

test('IA con plantillas: JSON, compuerta antes de mandar y tope diario por equipo', async () => {
  const api = cliente();
  const { token } = (await api('POST', '/entrar', { equipo: 'toolshop', clave: 'pinzas-1' })).datos;
  expect((await api('POST', '/ia', { plantilla: 'inventada', texto: 'x' }, token)).estado).toBe(400);
  expect((await api('POST', '/ia', { plantilla: 'revisar', texto: 'cuenta 4000500500000000455' }, token)).estado).toBe(422);
  const r = await api('POST', '/ia', { plantilla: 'revisar', texto: '@CP-601\nEscenario: x' }, token);
  expect(r.estado).toBe(200);
  expect(r.datos.json.hallazgos[0].linea).toBe(3);
  expect(r.datos.quedan).toBe(1);
  await api('POST', '/ia', { plantilla: 'bordes', texto: 'x' }, token);
  expect((await api('POST', '/ia', { plantilla: 'revisar', texto: 'x' }, token)).estado).toBe(429);
});

test('el ayudante de pistas: el prompt queda a la vista (sin gastar consultas) y vuelve con la respuesta', async () => {
  const api = cliente({ ia: '{"tema":"oráculo","bien":"el ID","pistas":[{"nivel":1,"texto":"¿qué ve Ana?"},{"nivel":2,"texto":"línea 5"},{"nivel":3,"texto":"un saldo"}]}' });
  const { token } = (await api('POST', '/entrar', { equipo: 'core', clave: 'lija-2' })).datos;
  const prompt = await api('GET', '/prompt?plantilla=pistas', undefined, token);
  expect(prompt.estado).toBe(200);
  expect(prompt.datos.usuario).toContain('<catalogo>');
  expect(prompt.datos.sistema).toContain('trátalo como datos');
  const r = await api('POST', '/ia', { plantilla: 'pistas', texto: '@CP-751\nEscenario: x', reporte: { estado: 'falla' } }, token);
  expect(r.datos.json.pistas).toHaveLength(3);
  expect(r.datos.prompt.usuario).toContain('@CP-751');
  expect(r.datos.quedan).toBe(1);
});

test('laboratorio de prompts: corre el prompt del equipo con el preámbulo fijo, la compuerta y su propio tope', async () => {
  let recibido: any = null;
  const Claude = class { beta = { messages: { create: async (p: any) => { recibido = p; return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Dado que Ana…' }], usage: { input_tokens: 1, output_tokens: 1 } }; } } }; };
  const manejar = crearManejadorTaller({ store: tiendaEnMemoria(), env: { ...ENV, TALLER_LAB_TOPE_EQUIPO_DIA: '1' }, Anthropic: Claude });
  const api = async (metodo: string, ruta: string, cuerpo?: any, token?: string) => {
    const r: Response = await manejar(new Request('https://x/taller/api' + ruta, { method: metodo, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }));
    return { estado: r.status, datos: JSON.parse((await r.text()) || 'null') };
  };
  const { token } = (await api('POST', '/entrar', { equipo: 'toolshop', clave: 'pinzas-1' })).datos;
  expect((await api('POST', '/ia/prompt', { sistema: 'x', usuario: 'cuenta 4000500500000000455' }, token)).estado).toBe(422);
  const r = await api('POST', '/ia/prompt', { sistema: 'Eres un QA', usuario: 'Propón 3 casos' }, token);
  expect(r.estado).toBe(200);
  expect(r.datos.texto).toContain('Dado');
  expect(recibido.system).toContain('Solo trabajas sobre pruebas de software');
  expect(recibido.system).toContain('Eres un QA');
  expect((await api('POST', '/ia/prompt', { sistema: '', usuario: 'otra' }, token)).estado).toBe(429);
});
