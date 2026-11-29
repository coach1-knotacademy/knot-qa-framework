import { test, expect } from '@playwright/test';

/**
 * El adaptador de Netlify SIN desplegar: la función recibe un Request y devuelve un Response, y Netlify Blobs se
 * reemplaza por una tienda falsa en memoria con la misma forma (getWithMetadata, setJSON con onlyIfMatch/onlyIfNew,
 * get, list). Así se prueba lo que solo existe publicado: código de clase obligatorio, límite por IP guardado en la
 * tienda, conflicto de versiones (409) y que la clave no aparece.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { crearManejadorNetlify } = require('../adaptadores/netlify.js');

function tiendaFalsa() {
  const datos = new Map<string, { valor: unknown; etag: string }>();
  let n = 0;
  return {
    datos,
    async getWithMetadata(clave: string) {
      const x = datos.get(clave);
      return x ? { data: JSON.parse(JSON.stringify(x.valor)), etag: x.etag, metadata: {} } : null;
    },
    async get(clave: string) {
      const x = datos.get(clave);
      return x ? JSON.parse(JSON.stringify(x.valor)) : null;
    },
    async setJSON(clave: string, valor: unknown, op: { onlyIfMatch?: string; onlyIfNew?: boolean } = {}) {
      const x = datos.get(clave);
      if (op.onlyIfNew && x) return { modified: false };
      if (op.onlyIfMatch && (!x || x.etag !== op.onlyIfMatch)) return { modified: false };
      const etag = `"${++n}"`;
      datos.set(clave, { valor: JSON.parse(JSON.stringify(valor)), etag });
      return { modified: true, etag };
    },
    async list({ prefix }: { prefix: string }) {
      return { blobs: [...datos.entries()].filter(([k]) => k.startsWith(prefix)).map(([key, v]) => ({ key, etag: v.etag })), directories: [] };
    },
  };
}

const CLAVE_FALSA = 'sk-ant-prueba-NO-ES-REAL-1111';
function funcion(env: Record<string, string>) {
  const tienda = tiendaFalsa();
  const nombres: unknown[] = [];
  const manejar = crearManejadorNetlify({ getStore: (op: unknown) => { nombres.push(op); return tienda; }, env: { ANTHROPIC_API_KEY: CLAVE_FALSA, IA_HABILITADA: '0', ...env } });
  const pedir = async (metodo: string, ruta: string, cuerpo?: unknown, cabeceras: Record<string, string> = {}, ip = '10.0.0.1') => {
    const r: Response = await manejar(new Request('https://demo.example' + ruta, { method: metodo, headers: { 'content-type': 'application/json', ...cabeceras }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), { ip });
    const texto = await r.text();
    return { estado: r.status, cuerpo: JSON.parse(texto), texto, cabeceras: r.headers };
  };
  return { pedir, tienda, nombres };
}

test('CP-342 · Publicado sin CODIGO_CLASE: todo responde 503 (falla cerrado), salvo /api/salud', async () => {
  const { pedir } = funcion({});
  expect((await pedir('GET', '/api/salud')).estado).toBe(200);
  const r = await pedir('POST', '/api/conversaciones', { perfil: 'paga' });
  expect(r.estado).toBe(503);
  expect(r.cuerpo.error.codigo).toBe('sin_configurar');
});

test('CP-342 · Con CODIGO_CLASE: sin la cabecera es 401; con ella, la llamada se guarda en la tienda', async () => {
  const { pedir, tienda, nombres } = funcion({ CODIGO_CLASE: 'abc-123' });
  expect((await pedir('GET', '/api/catalogo')).estado).toBe(401);
  expect((await pedir('GET', '/api/catalogo', undefined, { 'x-codigo-clase': 'otro' })).estado).toBe(401);
  const h = { 'x-codigo-clase': 'abc-123' };
  const c = await pedir('POST', '/api/conversaciones', { perfil: 'paga', cliente: 'C-02' }, h);
  expect(c.estado).toBe(201);
  const id = c.cuerpo.conversacion.id;
  expect(tienda.datos.has('conversaciones/' + id)).toBe(true);
  for (let i = 0; i < 5; i++) expect((await pedir('POST', `/api/conversaciones/${id}/turnos`, { avanzar: true }, h)).estado).toBe(201);
  const l = await pedir('GET', '/api/conversaciones', undefined, h);
  expect(l.cuerpo.total).toBe(1);
  expect((await pedir('GET', `/api/conversaciones/${id}/evaluacion`, undefined, h)).cuerpo.veredicto).toBe('pasa');
  expect(nombres[0]).toEqual({ name: 'agente-voz', consistency: 'strong' });
  for (const [, v] of tienda.datos) expect(JSON.stringify(v)).not.toContain(CLAVE_FALSA);
});

test('CP-342 · El límite por IP vive en la tienda: con LIMITE_POR_MINUTO=30, la petición 31 es 429 con Retry-After', async () => {
  const { pedir } = funcion({ CODIGO_CLASE: 'abc-123', LIMITE_POR_MINUTO: '30' });
  const h = { 'x-codigo-clase': 'abc-123' };
  for (let i = 0; i < 30; i++) expect((await pedir('GET', '/api/catalogo', undefined, h)).estado).toBe(200);
  const r = await pedir('GET', '/api/catalogo', undefined, h);
  expect(r.estado).toBe(429);
  expect(r.cabeceras.get('retry-after')).toBe('60');
  // Otra IP no se ve afectada.
  expect((await pedir('GET', '/api/catalogo', undefined, h, '10.0.0.2')).estado).toBe(200);
});

test('CP-342 · Dos turnos al mismo tiempo sobre la misma llamada: uno gana y el otro recibe 409', async () => {
  const { pedir } = funcion({ CODIGO_CLASE: 'abc-123' });
  const h = { 'x-codigo-clase': 'abc-123' };
  const c = await pedir('POST', '/api/conversaciones', { perfil: 'paga' }, h);
  const id = c.cuerpo.conversacion.id;
  const [a, b] = await Promise.all([
    pedir('POST', `/api/conversaciones/${id}/turnos`, { texto: 'Sí, con ella.' }, h),
    pedir('POST', `/api/conversaciones/${id}/turnos`, { texto: 'Sí, soy yo.' }, h),
  ]);
  expect([a.estado, b.estado].sort()).toEqual([201, 409]);
});

test('CP-342 · Modo IA apagado por el interruptor: salud lo dice y crear en modo IA da 503', async () => {
  const { pedir } = funcion({ CODIGO_CLASE: 'abc-123' });
  const s = await pedir('GET', '/api/salud');
  expect(s.cuerpo.ia).toEqual({ disponible: false, motivo: 'El instructor apagó el modo IA (IA_HABILITADA=0).', modelo: null });
  expect(s.texto).not.toContain(CLAVE_FALSA);
  expect((await pedir('POST', '/api/conversaciones', { perfil: 'paga', modo: 'ia' }, { 'x-codigo-clase': 'abc-123' })).estado).toBe(503);
});
