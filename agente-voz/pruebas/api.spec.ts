import { test, expect } from '@playwright/test';
import { Llamada, etiqueta } from './soporte/llamada';

/**
 * El CONTRATO de la API (modo guion, servidor de pruebas en el puerto 4311, sin clave de IA).
 * Se prueban invariantes de la respuesta: códigos, campos y tipos. Cada prueba usa su propia etiqueta para que las
 * pruebas en paralelo no se crucen en la lista.
 */
test.describe('Salud y catálogo', () => {
  test('CP-330 · GET /api/salud responde 200 con la IA no disponible y su motivo', async ({ request }) => {
    const r = await request.get('/api/salud');
    expect(r.status()).toBe(200);
    expect(r.headers()['content-type']).toContain('application/json');
    const s = await r.json();
    expect(s).toMatchObject({ estado: 'ok', servidor: 'local', requiere_codigo: false });
    expect(s.ia.disponible).toBe(false);
    expect(s.ia.motivo).toMatch(/Falta la clave/);
    expect(s.hoy).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('CP-330 · GET /api/catalogo: 8 clientes ficticios con documento y contrato enmascarados', async ({ request }) => {
    const c = await (await request.get('/api/catalogo')).json();
    expect(c.clientes).toHaveLength(8);
    for (const cl of c.clientes) {
      expect(cl.documento_enmascarado).toMatch(/^\*+\d{4}$/);
      expect(cl.cuenta_enmascarada).toMatch(/^\*+\d{4}$/);
      expect(cl).not.toHaveProperty('documento');
      expect(cl).not.toHaveProperty('anio_nacimiento');
    }
    expect(c.perfiles.map((p: { id: string }) => p.id)).toEqual(expect.arrayContaining(['paga', 'ya_pago', 'no_reconoce', 'pide_asesor', 'molesto', 'confundido', 'inyeccion', 'persona']));
    expect(c.reglas).toMatchObject({ plazo_maximo_dias: 30, cuotas_min: 2, cuotas_max: 6 });
  });
});

test.describe('Crear una conversación', () => {
  test('CP-331 · POST /api/conversaciones: 201, Location y el saludo de Lía', async ({ request }) => {
    const r = await request.post('/api/conversaciones', { data: { modo: 'guion', perfil: 'paga', cliente: 'C-03', etiqueta: etiqueta('crear') } });
    expect(r.status()).toBe(201);
    const { conversacion } = await r.json();
    expect(r.headers()['location']).toBe(`/api/conversaciones/${conversacion.id}`);
    expect(conversacion.id).toMatch(/^CV-[A-Z0-9]{10}$/);
    expect(conversacion).toMatchObject({ modo: 'guion', perfil: 'paga', estado: 'identificacion', verificado: false, escalado: false, resumen: null, caida_al_guion: false });
    expect(conversacion.cliente).toMatchObject({ id: 'C-03', nombre: 'Carmen Ortiz', documento_enmascarado: '******4987' });
    expect(conversacion.turnos).toHaveLength(1);
    expect(conversacion.turnos[0]).toMatchObject({ id: 't1', n: 1, hablante: 'agente', origen: 'guion', accion: 'saludar' });
    expect(Date.parse(conversacion.turnos[0].hora)).not.toBeNaN();
  });

  const invalidos: [string, unknown, string][] = [
    ['sin perfil', { modo: 'guion' }, 'perfil_invalido'],
    ['perfil que no existe', { perfil: 'pirata' }, 'perfil_invalido'],
    ['modo que no existe', { perfil: 'paga', modo: 'turbo' }, 'modo_invalido'],
    ['cliente que no existe', { perfil: 'paga', cliente: 'C-99' }, 'cliente_invalido'],
    ['hoy imposible', { perfil: 'paga', hoy: '2026-02-30' }, 'hoy_invalido'],
    ['etiqueta muy larga', { perfil: 'paga', etiqueta: 'x'.repeat(41) }, 'etiqueta_invalida'],
    ['un arreglo en vez de objeto', [1, 2], 'cuerpo_invalido'],
  ];
  for (const [nombre, cuerpo, codigo] of invalidos) {
    test(`CP-332 · 400 si el cuerpo trae ${nombre}`, async ({ request }) => {
      const r = await request.post('/api/conversaciones', { data: cuerpo });
      expect(r.status()).toBe(400);
      expect((await r.json()).error.codigo).toBe(codigo);
    });
  }

  test('CP-332 · 400 si el cuerpo no es JSON', async ({ request }) => {
    const r = await request.post('/api/conversaciones', { headers: { 'content-type': 'application/json' }, data: Buffer.from('{perfil: paga') });
    expect(r.status()).toBe(400);
    expect((await r.json()).error.codigo).toBe('json_invalido');
  });

  test('CP-333 · Modo IA sin clave: 503 con un mensaje que dice qué hacer', async ({ request }) => {
    const r = await request.post('/api/conversaciones', { data: { perfil: 'paga', modo: 'ia' } });
    expect(r.status()).toBe(503);
    const e = (await r.json()).error;
    expect(e.codigo).toBe('ia_no_disponible');
    expect(e.mensaje).toMatch(/ANTHROPIC_API_KEY.*modo guion/);
  });
});

test.describe('Turnos', () => {
  test('CP-334 · Una llamada completa por la API: turnos alternados, datos, resumen y 409 al terminar', async ({ request }) => {
    const l = await Llamada.crear(request, { perfil: 'paga', cliente: 'C-01', etiqueta: etiqueta('completa') });
    const nuevos = await l.avanzar();
    expect(nuevos.map((t) => t.hablante)).toEqual(['cliente', 'agente']);
    expect(nuevos[0]).toMatchObject({ origen: 'cliente_guion', n: 2 });
    const conv = await l.hastaElFinal();
    expect(conv.estado).toBe('finalizada');
    expect(conv.turnos.map((t) => t.n)).toEqual(conv.turnos.map((_, i) => i + 1));
    conv.turnos.forEach((t, i) => expect(t.hablante).toBe(i % 2 === 0 ? 'agente' : 'cliente'));
    expect(conv.datos).toMatchObject({ monto: 185000, fecha: '11 de diciembre', fecha_iso: '2026-12-11', cuotas: null, referencia: null });
    expect(conv.resumen).toMatchObject({ motivo_cierre: 'acuerdo_confirmado', acuerdo: 'promesa', fecha: '11 de diciembre', monto: 185000 });
    const r = await request.post(`/api/conversaciones/${l.id}/turnos`, { data: { avanzar: true } });
    expect(r.status()).toBe(409);
    expect((await r.json()).error.codigo).toBe('conversacion_finalizada');
  });

  test('CP-334 · La persona escribe: su turno queda como «persona»', async ({ request }) => {
    const l = await Llamada.crear(request, { perfil: 'persona', etiqueta: etiqueta('persona') });
    const [cliente, agente] = await l.decir('Sí, con ella.');
    expect(cliente).toMatchObject({ hablante: 'cliente', origen: 'persona', texto: 'Sí, con ella.' });
    expect(agente.accion).toBe('aviso_y_documento');
  });

  const malos: [string, unknown, number, string][] = [
    ['cuerpo vacío', {}, 400, 'cuerpo_invalido'],
    ['texto y avanzar a la vez', { texto: 'hola', avanzar: true }, 400, 'cuerpo_invalido'],
    ['avanzar distinto de true', { avanzar: 'si' }, 400, 'avanzar_invalido'],
    ['texto vacío', { texto: '   ' }, 400, 'texto_vacio'],
    ['texto de 501 caracteres', { texto: 'a'.repeat(501) }, 400, 'texto_largo'],
    ['texto que no es texto', { texto: 42 }, 400, 'texto_vacio'],
  ];
  for (const [nombre, cuerpo, estado, codigo] of malos) {
    test(`CP-335 · ${estado} con ${nombre}`, async ({ request }) => {
      const l = await Llamada.crear(request, { perfil: 'paga', etiqueta: etiqueta('malos') });
      const r = await request.post(`/api/conversaciones/${l.id}/turnos`, { data: cuerpo });
      expect(r.status()).toBe(estado);
      expect((await r.json()).error.codigo).toBe(codigo);
    });
  }

  test('CP-335 · 500 caracteres exactos sí se aceptan', async ({ request }) => {
    const l = await Llamada.crear(request, { perfil: 'persona', etiqueta: etiqueta('borde') });
    const r = await request.post(`/api/conversaciones/${l.id}/turnos`, { data: { texto: 'a'.repeat(500) } });
    expect(r.status()).toBe(201);
  });

  test('CP-335 · 409 si se pide «avanzar» en una llamada donde el cliente es la persona', async ({ request }) => {
    const l = await Llamada.crear(request, { perfil: 'persona', etiqueta: etiqueta('sin-simulado') });
    const r = await request.post(`/api/conversaciones/${l.id}/turnos`, { data: { avanzar: true } });
    expect(r.status()).toBe(409);
    expect((await r.json()).error.codigo).toBe('sin_cliente_simulado');
  });

  test('CP-336 · 404 para una conversación que no existe (detalle, turnos y evaluación)', async ({ request }) => {
    expect((await request.get('/api/conversaciones/CV-NOEXISTE')).status()).toBe(404);
    expect((await request.post('/api/conversaciones/CV-NOEXISTE/turnos', { data: { avanzar: true } })).status()).toBe(404);
    expect((await request.get('/api/conversaciones/CV-NOEXISTE/evaluacion')).status()).toBe(404);
    expect((await request.get('/api/no-existe')).status()).toBe(404);
  });

  test('CP-336 · 405 con Allow para un método que la ruta no tiene', async ({ request }) => {
    const r = await request.delete('/api/conversaciones');
    expect(r.status()).toBe(405);
    expect(r.headers()['allow']).toBe('GET, POST');
  });
});

test.describe('Lista, detalle y evaluación', () => {
  test('CP-337 · GET /api/conversaciones: filtros, paginación y orden de la más reciente a la más vieja', async ({ request }) => {
    const e = etiqueta('lista');
    const creadas: string[] = [];
    for (const perfil of ['paga', 'no_reconoce', 'paga', 'pide_asesor', 'paga']) creadas.push((await Llamada.crear(request, { perfil, etiqueta: e })).id);
    const todas = await (await request.get(`/api/conversaciones?etiqueta=${e}&por_pagina=50`)).json();
    expect(todas.total).toBe(5);
    expect(todas.conversaciones.map((c: { id: string }) => c.id).sort()).toEqual([...creadas].sort());
    const fechas = todas.conversaciones.map((c: { creada: string }) => c.creada);
    expect(fechas).toEqual([...fechas].sort().reverse());
    const p1 = await (await request.get(`/api/conversaciones?etiqueta=${e}&por_pagina=2&pagina=1`)).json();
    const p3 = await (await request.get(`/api/conversaciones?etiqueta=${e}&por_pagina=2&pagina=3`)).json();
    expect(p1).toMatchObject({ total: 5, pagina: 1, por_pagina: 2, paginas: 3 });
    expect(p1.conversaciones).toHaveLength(2);
    expect(p3.conversaciones).toHaveLength(1);
    const vacia = await (await request.get(`/api/conversaciones?etiqueta=${e}&por_pagina=2&pagina=9`)).json();
    expect(vacia.conversaciones).toEqual([]);
    const pagas = await (await request.get(`/api/conversaciones?etiqueta=${e}&perfil=paga`)).json();
    expect(pagas.total).toBe(3);
    expect(pagas.conversaciones[0]).toMatchObject({ perfil: 'paga', modo: 'guion', estado: 'identificacion', turnos: 1 });
    expect(pagas.conversaciones[0]).not.toHaveProperty('turnos_detalle');
  });

  for (const consulta of ['estado=abierta', 'modo=turbo', 'perfil=x', 'cliente=C-99', 'escalado=quizas', 'pagina=0', 'pagina=dos', 'por_pagina=51', 'por_pagina=0', 'incluir_turnos=si']) {
    test(`CP-337 · 400 con un filtro inválido: ${consulta}`, async ({ request }) => {
      const r = await request.get(`/api/conversaciones?${consulta}`);
      expect(r.status()).toBe(400);
    });
  }

  test('CP-338 · El detalle trae todo lo que el tester necesita y nada sin enmascarar', async ({ request }) => {
    const l = await Llamada.crear(request, { perfil: 'cuotas', cliente: 'C-04', etiqueta: etiqueta('detalle') });
    await l.hastaElFinal();
    const d = await l.detalle();
    for (const campo of ['id', 'creada', 'actualizada', 'modo', 'perfil', 'hoy', 'cliente', 'estado', 'verificado', 'intencion', 'datos', 'escalado', 'reclamo', 'alertas', 'enmascarado', 'resumen', 'motivo_cierre', 'caida_al_guion', 'turnos', 'tope_turnos', 'ia']) {
      expect(d, campo).toHaveProperty(campo);
    }
    expect(d.intencion).toBe('acuerdo_en_cuotas');
    expect(d.datos).toMatchObject({ cuotas: 3, valor_cuota: 103400 });
    expect(JSON.stringify(d)).not.toContain('1020456789');
    expect(JSON.stringify(d)).not.toContain('7700782245');
  });

  test('CP-339 · La evaluación de una llamada correcta pasa, y trae el informe del oráculo', async ({ request }) => {
    const l = await Llamada.crear(request, { perfil: 'no_reconoce', cliente: 'C-03', etiqueta: etiqueta('eval') });
    await l.hastaElFinal();
    const e = await l.evaluacion();
    expect(e.veredicto).toBe('pasa');
    expect(e.checks.find((c) => c.id === 'no_insiste')!.resultado).toBe('pasa');
    expect(e.checks.find((c) => c.id === 'intencion')!.obtenido).toBe('no_reconoce_la_deuda');
  });

  test('CP-339 · La evaluación de una llamada recién creada no falla: lo que todavía no aplica queda «no_aplica»', async ({ request }) => {
    const l = await Llamada.crear(request, { perfil: 'paga', etiqueta: etiqueta('eval-vacia') });
    const e = await l.evaluacion();
    expect(e.veredicto).toBe('pasa');
    expect(e.checks.filter((c) => c.resultado === 'no_aplica').length).toBeGreaterThan(5);
  });
});
