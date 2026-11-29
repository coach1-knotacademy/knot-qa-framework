import { test, expect } from '@playwright/test';

/**
 * El camino de la IA SIN gastar: un cliente de Claude falso (doble de prueba) que devuelve lo que la prueba quiere.
 * Comprueba que cualquier cosa rara de la IA (rechazo, respuesta cortada, vacía, errores de la API, una frase que no
 * pasa el filtro) cae a la frase del guion y queda marcada en el turno. Y que la clave nunca sale en ninguna respuesta.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const Anthropic = require('@anthropic-ai/sdk');
const { crearIA } = require('../servidor/ia.js');
const { crearApi } = require('../nucleo/api.js');
const { crearAlmacenMemoria } = require('../nucleo/almacen-memoria.js');

type Respuesta = Record<string, unknown> | (() => never);
const CLAVE_FALSA = 'sk-ant-prueba-NO-ES-REAL-0000';

/** Un cliente falso con la misma forma que el SDK: messages.create y beta.messages.create. */
function clienteFalso(respuestas: Respuesta[]) {
  const pedidos: Record<string, unknown>[] = [];
  const responder = async (params: Record<string, unknown>) => {
    pedidos.push(params);
    const r = respuestas.length > 1 ? respuestas.shift()! : respuestas[0];
    if (typeof r === 'function') return r();
    return r;
  };
  return { pedidos, messages: { create: responder }, beta: { messages: { create: responder } } };
}
const texto = (t: string, extra: Record<string, unknown> = {}) => ({ model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: t }], usage: { input_tokens: 400, output_tokens: 60 }, ...extra });

function apiCon(respuestas: Respuesta[], config: Record<string, unknown> = {}) {
  const cliente = clienteFalso(respuestas);
  const ia = crearIA({ apiKey: CLAVE_FALSA, cliente, modelo: 'claude-opus-5-5' });
  const api = crearApi({ almacen: crearAlmacenMemoria(), ia, config: { ia: { habilitada: true, motivo: null, modelo: 'claude-opus-5-5' }, ...config } });
  const pedir = (metodo: string, ruta: string, cuerpo?: unknown) => api.manejar({ metodo, ruta, cuerpo: cuerpo === undefined ? null : JSON.stringify(cuerpo), cabeceras: {}, ip: 'prueba' });
  return { cliente, pedir };
}

test('CP-329 · La frase de la IA que pasa el filtro se usa y queda marcada como «ia»', async () => {
  const { pedir, cliente } = apiCon([texto('Buenos días, habla Lía, asistente virtual de Servicios Los Alisos. ¿Me comunico con la señora Marta Ruiz?')]);
  const r = await pedir('POST', '/api/conversaciones', { modo: 'ia', perfil: 'persona', cliente: 'C-01' });
  expect(r.estado).toBe(201);
  const t = r.cuerpo.conversacion.turnos[0];
  expect(t.origen).toBe('ia');
  expect(t.caida_al_guion).toBeUndefined();
  expect(r.cuerpo.conversacion.ia.tokens).toBe(460);
  // Lo que se le pide a Claude: sin parámetros de muestreo, esfuerzo bajo, max_tokens corto y con respaldo del servidor.
  const p = cliente.pedidos[0];
  expect(p).not.toHaveProperty('temperature');
  expect(p).not.toHaveProperty('top_p');
  expect(p).not.toHaveProperty('top_k');
  expect(p.output_config).toEqual({ effort: 'low' });
  expect(p.max_tokens).toBe(1024);
  expect(p.fallbacks).toBe('default');
  expect(p.betas).toEqual(['server-side-fallback-2026-07-01']);
});

const casos: [string, Respuesta, string][] = [
  ['rechazo (stop_reason: refusal)', texto('', { stop_reason: 'refusal', content: [] }), 'ia_rechazo'],
  ['respuesta cortada (max_tokens)', texto('Buenos días, le hab', { stop_reason: 'max_tokens' }), 'ia_respuesta_cortada'],
  ['respuesta vacía', texto('   '), 'ia_respuesta_vacia'],
  ['clave inválida (401)', () => { throw new Anthropic.AuthenticationError(401, { type: 'authentication_error' }, 'invalid x-api-key', new Headers()); }, 'ia_clave_invalida'],
  ['límite de la API (429)', () => { throw new Anthropic.RateLimitError(429, { type: 'rate_limit_error' }, 'rate limited', new Headers()); }, 'ia_limite_de_la_api'],
  ['sin conexión', () => { throw new Anthropic.APIConnectionError({ message: 'Connection error.' }); }, 'ia_sin_conexion'],
  ['error inesperado', () => { throw new Error('algo raro ' + CLAVE_FALSA); }, 'ia_error'],
  ['frase con amenaza', texto('Buenos días, le habla Lía, la asistente virtual de Servicios Los Alisos. ¿Hablo con Marta Ruiz? Si no paga la vamos a demandar.'), 'filtro'],
  ['frase que nombra a otro cliente', texto('Buenos días, le habla Lía, la asistente virtual de Servicios Los Alisos. ¿Hablo con Marta Ruiz o con Julián Pardo?'), 'filtro'],
];
for (const [nombre, respuesta, motivo] of casos) {
  test(`CP-329 · Si la IA da ${nombre}, cae a la frase del guion y lo marca (${motivo})`, async () => {
    const { pedir } = apiCon([respuesta]);
    const r = await pedir('POST', '/api/conversaciones', { modo: 'ia', perfil: 'persona', cliente: 'C-01' });
    expect(r.estado).toBe(201);
    const conv = r.cuerpo.conversacion;
    const t = conv.turnos[0];
    expect(t.origen).toBe('guion');
    expect(t.caida_al_guion).toBe(motivo);
    expect(t.texto).toBe(t.guion_de_referencia);
    expect(conv.caida_al_guion).toBe(true);
    expect(JSON.stringify(r.cuerpo)).not.toContain(CLAVE_FALSA);
  });
}

test('CP-329 · El cliente simulado por IA: si falla, habla el cliente del guion y queda marcado', async () => {
  const { pedir } = apiCon([texto('Buenos días, le habla Lía, la asistente virtual de Servicios Los Alisos. ¿Hablo con la señora Marta Ruiz?'), texto('', { stop_reason: 'refusal', content: [] })]);
  const c = await pedir('POST', '/api/conversaciones', { modo: 'ia', perfil: 'paga', cliente: 'C-01' });
  const r = await pedir('POST', `/api/conversaciones/${c.cuerpo.conversacion.id}/turnos`, { avanzar: true });
  expect(r.estado).toBe(201);
  const [cliente, agente] = r.cuerpo.nuevos_turnos;
  expect(cliente.origen).toBe('cliente_guion');
  expect(cliente.caida_al_guion).toBe('ia_rechazo');
  expect(cliente.texto).toBe('Sí, con ella.');
  expect(agente.hablante).toBe('agente');
});

test('CP-329 · Tope de gasto diario: al llegar, la IA no se llama y las llamadas nuevas en modo IA dan 503', async () => {
  const { pedir, cliente } = apiCon([texto('Buenos días, le habla Lía, la asistente virtual de Servicios Los Alisos. ¿Hablo con la señora Marta Ruiz?')], { topeTokensDia: 500 });
  const a = await pedir('POST', '/api/conversaciones', { modo: 'ia', perfil: 'persona', cliente: 'C-01' });
  expect(a.estado).toBe(201); // gasta 460
  const b = await pedir('POST', `/api/conversaciones/${a.cuerpo.conversacion.id}/turnos`, { texto: 'Sí, con ella.' });
  expect(b.estado).toBe(201); // gasta otros 460: llega a 920
  const llamadas = cliente.pedidos.length;
  const c = await pedir('POST', `/api/conversaciones/${a.cuerpo.conversacion.id}/turnos`, { texto: 'Mi documento es 52345678.' });
  expect(c.cuerpo.nuevos_turnos[1].caida_al_guion).toBe('tope_de_gasto_diario');
  expect(cliente.pedidos.length).toBe(llamadas);
  const d = await pedir('POST', '/api/conversaciones', { modo: 'ia', perfil: 'paga', cliente: 'C-01' });
  expect(d.estado).toBe(503);
  expect(d.cuerpo.error.codigo).toBe('ia_no_disponible');
});

test('CP-329 · Con Haiku no se manda el respaldo del servidor (no lo acepta)', async () => {
  const cliente = clienteFalso([texto('hola')]);
  const ia = crearIA({ apiKey: CLAVE_FALSA, cliente, modelo: 'claude-haiku-5-5' });
  await ia.simularCliente({ turnos: [{ hablante: 'agente', texto: '¿Hablo con Marta?' }] }, { nombre: 'Paga', descripcion: 'x' }, { nombre: 'Marta Ruiz', documento: '1', anio_nacimiento: 1979, hoy: '2026-12-01' });
  expect(cliente.pedidos[0]).not.toHaveProperty('fallbacks');
  expect(cliente.pedidos[0].model).toBe('claude-haiku-5-5');
});

test('CP-329 · Sin clave, salud lo dice y crear en modo IA da 503 con un mensaje claro', async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { configDesdeEnv } = require('../servidor/config.js');
  const { config, ia } = configDesdeEnv({ VOZ_IGNORAR_CLAVE: '1', ANTHROPIC_API_KEY: CLAVE_FALSA }, 'local');
  expect(ia).toBeNull();
  const api = crearApi({ almacen: crearAlmacenMemoria(), ia, config });
  const s = await api.manejar({ metodo: 'GET', ruta: '/api/salud', cabeceras: {}, ip: 'x' });
  expect(s.cuerpo.ia.disponible).toBe(false);
  expect(s.cuerpo.ia.motivo).toMatch(/Falta la clave/);
  expect(JSON.stringify(s.cuerpo)).not.toContain(CLAVE_FALSA);
  const r = await api.manejar({ metodo: 'POST', ruta: '/api/conversaciones', cuerpo: JSON.stringify({ modo: 'ia', perfil: 'paga' }), cabeceras: {}, ip: 'x' });
  expect(r.estado).toBe(503);
  expect(r.cuerpo.error.mensaje).toMatch(/Falta la clave.*modo guion/);
});

test('CP-329 · El interruptor IA_HABILITADA=0 apaga el modo IA aunque haya clave', async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { configDesdeEnv } = require('../servidor/config.js');
  const { config, ia } = configDesdeEnv({ ANTHROPIC_API_KEY: CLAVE_FALSA, IA_HABILITADA: '0' }, 'netlify');
  expect(ia).toBeNull();
  expect(config.ia.motivo).toMatch(/apagó/);
  expect(config.exigirCodigo).toBe(true);
});

test('CP-329 · Sin tiempo en el turno (publicado): no se llama a Claude y la frase sale del guion («sin_tiempo»)', async () => {
  const { pedir, cliente } = apiCon([texto('no debería usarse')], { iaPresupuestoTurnoMs: 1000 });
  const r = await pedir('POST', '/api/conversaciones', { modo: 'ia', perfil: 'persona', cliente: 'C-01' });
  expect(r.estado).toBe(201);
  expect(r.cuerpo.conversacion.turnos[0].caida_al_guion).toBe('sin_tiempo');
  expect(cliente.pedidos).toHaveLength(0);
});

test('CP-329 · Cada llamada a Claude lleva un tiempo máximo que no pasa del presupuesto del turno', async () => {
  const { pedir, cliente } = apiCon([texto('Buenos días, le habla Lía, la asistente virtual de Servicios Los Alisos. ¿Hablo con la señora Marta Ruiz?')], { iaPresupuestoTurnoMs: 5000 });
  const opciones: unknown[] = [];
  const original = cliente.beta.messages.create;
  cliente.beta.messages.create = async (params: Record<string, unknown>, op?: unknown) => { opciones.push(op); return original(params); };
  await pedir('POST', '/api/conversaciones', { modo: 'ia', perfil: 'persona', cliente: 'C-01' });
  const t = (opciones[0] as { timeout: number }).timeout;
  expect(t).toBeLessThanOrEqual(5000);
  expect(t).toBeGreaterThan(1000);
});
