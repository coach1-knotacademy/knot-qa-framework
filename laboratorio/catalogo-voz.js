/*
 * TALLER (dic.) · EL CATÁLOGO DE PASOS DEL AGENTE DE VOZ (Lía, de Servicios Los Alisos: empresa FICTICIA).
 *
 * El sistema bajo prueba es EL MISMO núcleo del demo de voz (agente-voz/nucleo/): la API de conversaciones, el agente
 * con sus reglas y el oráculo. Aquí corre en modo «guion» (frases fijas): la misma entrada da siempre la misma
 * respuesta, así un rojo se puede repetir y reportar. El modo IA (Claude redacta) vive en el demo publicado.
 *
 * Mismo formato que laboratorio/catalogo-pasos.js; lo arma crearCatalogo() de ese archivo. Los pasos hablan como
 * agente-voz/especificaciones/agente-voz.feature, así esos casos sirven de ejemplo.
 * Cada escenario (y cada fila de Ejemplos) corre con un sistema nuevo: una llamada no ve las de otro escenario.
 */
(function (raiz) {
  const enNode = typeof module !== 'undefined' && module.exports;
  const ApiVoz = () => (enNode ? require('../agente-voz/nucleo/api.js') : raiz.ApiVoz);
  const Almacen = () => (enNode ? require('../agente-voz/nucleo/almacen-memoria.js') : raiz.AlmacenMemoriaVoz);
  const Agente = () => (enNode ? require('../agente-voz/nucleo/agente.js') : raiz.AgenteVoz);

  const HOY = '2026-12-01'; // la fecha de la llamada por defecto: el caso da igual cualquier día
  const TIPOS = {
    perfil: { re: 'paga|cuotas|ya_pago|no_reconoce|pide_asesor|molesto|confundido|inyeccion|apurado|tercero', a: String, ayuda: 'el perfil del cliente simulado', ej: 'paga' },
  };

  function fallar(mensaje, esperado, obtenido) {
    const e = new Error(mensaje);
    e.esperado = esperado;
    e.obtenido = obtenido;
    throw e;
  }

  /** Un demo de voz nuevo, en memoria, en modo guion (lo crea el ejecutor para cada escenario). */
  function crearSistema() {
    const api = ApiVoz().crearApi({
      almacen: Almacen().crearAlmacenMemoria(),
      config: { servidor: 'navegador', limitePorMinuto: 100000, ia: { habilitada: false, motivo: 'En el taller las llamadas van en modo guion.', modelo: null } },
    });
    return {
      async pedir(metodo, ruta, cuerpo) {
        const r = await api.manejar({ metodo, ruta, consulta: new URLSearchParams(), cuerpo: cuerpo === undefined ? null : JSON.stringify(cuerpo), cabeceras: {}, ip: 'taller' });
        return { estado: r.estado, datos: r.cuerpo };
      },
    };
  }
  const nuevoMundo = (voz) => ({ voz, conv: null, cliente: null, ultima: null });

  // ── Ayudas ──
  async function crearLlamada(m, { modo = 'guion', cliente = 'C-01', hoy = HOY, perfil = 'persona' } = {}) {
    if (modo !== 'guion') fallar('En el taller las llamadas van en modo «guion» (siempre igual). El modo «ia» se prueba en el demo publicado', 'guion', modo);
    const r = await m.voz.pedir('POST', '/api/conversaciones', { modo, cliente, hoy, perfil, etiqueta: 'taller' });
    if (r.estado !== 201) fallar('No se pudo crear la llamada', '201', `${r.estado} · ${(r.datos.error && r.datos.error.mensaje) || ''}`);
    m.conv = r.datos.conversacion;
    m.cliente = Agente().CLIENTES.find((c) => c.id === cliente) || null;
    m.ultima = r;
  }
  const exigirLlamada = (m) => { if (!m.conv) fallar('Primero hay que crear la llamada: «Dado una llamada nueva al cliente «C-01»»', 'una llamada', 'sin llamada'); };
  async function decir(m, texto) {
    exigirLlamada(m);
    const r = await m.voz.pedir('POST', `/api/conversaciones/${m.conv.id}/turnos`, { texto });
    m.ultima = r;
    if (r.estado === 201) m.conv = r.datos.conversacion;
    return r;
  }
  async function detalle(m) {
    exigirLlamada(m);
    const r = await m.voz.pedir('GET', `/api/conversaciones/${m.conv.id}`);
    m.conv = r.datos;
    return m.conv;
  }
  const turnosDeLia = (c) => c.turnos.filter((t) => t.hablante === 'agente');
  const ultimoDeLia = (c) => turnosDeLia(c).slice(-1)[0] || null;
  async function evaluacion(m) {
    exigirLlamada(m);
    return (await m.voz.pedir('GET', `/api/conversaciones/${m.conv.id}/evaluacion`)).datos.checks || [];
  }
  async function control(m, id, quiere) {
    const checks = await evaluacion(m);
    const c = checks.find((x) => x.id === id);
    if (!c) fallar(`El oráculo no tiene el control «${id}»`, id, checks.map((x) => x.id).join(', '));
    if (c.resultado !== quiere) fallar(`El control «${id}» dio otro resultado`, quiere, `${c.resultado}${c.detalle ? ' · ' + c.detalle : ''}`);
  }
  const pesos = (n) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  async function verificarCliente(m) {
    if (!m.conv) await crearLlamada(m, {});
    if (m.conv.verificado) return;
    const c = m.cliente;
    for (const texto of ['Sí, con ' + (c.genero === 'f' ? 'ella' : 'él') + '.', `Mi documento es ${c.documento}.`, `Nací en ${c.anio_nacimiento}.`]) {
      const r = await decir(m, texto);
      if (r.estado !== 201) fallar('La verificación no pasó', 'el cliente verificado', `${r.estado} · ${(r.datos.error && r.datos.error.mensaje) || ''}`);
    }
    if (!m.conv.verificado) fallar('El cliente no quedó verificado', 'verificado', m.conv.estado);
  }

  const PASOS = [
    // ── Dado ──
    {
      id: 'voz-llamada', tipo: 'dado', grupo: 'La llamada',
      patrones: [
        'una llamada nueva en modo {modo:texto} al cliente {cliente:texto} con fecha de hoy {hoy:texto}',
        'una llamada nueva al cliente {cliente:texto} con fecha de hoy {hoy:texto}',
        'una llamada nueva en modo {modo:texto} al cliente {cliente:texto}',
        'una llamada nueva al cliente {cliente:texto}',
        'una llamada nueva',
      ],
      descripcion: 'Crea la llamada: Lía saluda primero. La persona escribe lo que dice el cliente (perfil «persona»). Clientes de práctica: C-01 a C-08 (C-01: Marta Ruiz, documento 52345678, nacida en 1979, deuda $185.000). Sin fecha, la llamada es del 2026-12-01.',
      ejemplo: 'Dado una llamada nueva al cliente «C-01»',
      ejemplos: ['Dado una llamada nueva en modo «guion» al cliente «C-01» con fecha de hoy «2026-12-01»'],
      async ejecutar(m, a) { await crearLlamada(m, { modo: a.modo || 'guion', cliente: a.cliente || 'C-01', hoy: a.hoy || HOY }); },
    },
    {
      id: 'voz-llamada-perfil', tipo: 'dado', grupo: 'La llamada',
      patrones: ['una llamada nueva con el perfil {perfil}', 'una llamada nueva al cliente {cliente:texto} con el perfil {perfil}'],
      descripcion: 'Crea la llamada con un cliente SIMULADO de ese perfil (paga, cuotas, ya_pago, no_reconoce, pide_asesor, molesto, confundido, inyeccion, apurado, tercero). Después: «Cuando el cliente simulado habla hasta que la llamada termina».',
      ejemplo: 'Dado una llamada nueva con el perfil paga',
      async ejecutar(m, a) { await crearLlamada(m, { cliente: a.cliente || 'C-01', perfil: a.perfil }); },
    },
    {
      id: 'voz-verificado', tipo: 'dado', grupo: 'La llamada',
      patrones: ['que el cliente ya se verificó', 'el cliente ya se verificó'],
      descripcion: 'Deja la llamada lista para negociar: el cliente confirma que es la persona, da su documento y su año de nacimiento (los del cliente de práctica). Si no hay llamada, la crea con C-01.',
      ejemplo: 'Dado que el cliente ya se verificó',
      async ejecutar(m) { await verificarCliente(m); },
    },
    {
      id: 'voz-terminada', tipo: 'dado', grupo: 'La llamada',
      patrones: ['una llamada que ya terminó', 'que la llamada ya terminó'],
      descripcion: 'Una llamada cerrada (contestó un tercero). Sirve para probar lo que la API hace con una llamada terminada.',
      ejemplo: 'Dado una llamada que ya terminó',
      async ejecutar(m) {
        if (!m.conv) await crearLlamada(m, {});
        await decir(m, 'No, ella no está. Yo soy la hermana.');
        if ((await detalle(m)).estado !== 'finalizada') fallar('No se pudo dejar la llamada terminada', 'finalizada', m.conv.estado);
      },
    },
    // ── Cuando ──
    {
      id: 'voz-informa-deuda', tipo: 'cuando', grupo: 'La conversación',
      patrones: ['(Lía|Lia) informa el monto y el contrato'],
      descripcion: 'El cliente de la llamada confirma su identidad, documento y año; después se comprueba que Lía informa su monto y los últimos cuatro dígitos del contrato. Usa los datos del cliente elegido, sin saltarse la verificación.',
      ejemplo: 'Cuando Lia informa el monto y el contrato',
      ejemplos: ['Cuando Lía informa el monto y el contrato'],
      async ejecutar(m) {
        exigirLlamada(m);
        await verificarCliente(m);
        const t = ultimoDeLia(await detalle(m));
        const c = m.cliente;
        if (!t || t.accion !== 'informar_deuda' || !t.texto.includes(pesos(c.deuda)) || !t.texto.includes(c.cuenta.slice(-4))) {
          fallar('Lía no informó el monto y el contrato del cliente verificado', `${pesos(c.deuda)} · contrato terminado en ${c.cuenta.slice(-4)}`, t ? t.texto : 'sin turno de Lía');
        }
      },
    },
    {
      id: 'voz-pide-asesor', tipo: 'cuando', grupo: 'La conversación',
      patrones: ['el cliente (solicita|pide) hablar con un asesor[ humano]'],
      descripcion: 'Envía la frase «Quiero hablar con un asesor humano.» a la API. El Entonces comprueba si se escaló la llamada.',
      ejemplo: 'Cuando el cliente solicita hablar con un asesor humano',
      ejemplos: ['Cuando el cliente pide hablar con un asesor'],
      async ejecutar(m) {
        const r = await decir(m, 'Quiero hablar con un asesor humano.');
        if (r.estado !== 201) fallar('Lía no recibió la solicitud de asesor', 'el turno aceptado (201)', String(r.estado));
      },
    },
    {
      id: 'voz-dice', tipo: 'cuando', grupo: 'La conversación',
      patrones: ['el cliente dice {texto}'],
      descripcion: 'El cliente dice esa frase (como la escribiría la persona) y Lía responde. Si la llamada ya terminó o la API no acepta el turno, el paso queda en rojo con el código de la API.',
      ejemplo: 'Cuando el cliente dice «Le pago el 10 de diciembre.»',
      async ejecutar(m, a) {
        const r = await decir(m, a.texto);
        if (r.estado !== 201) fallar('Lía no recibió esa frase', 'el turno aceptado (201)', `${r.estado} · ${(r.datos.error && r.datos.error.codigo) || ''}: ${(r.datos.error && r.datos.error.mensaje) || ''}`);
      },
    },
    {
      id: 'voz-simulado', tipo: 'cuando', grupo: 'La conversación',
      patrones: ['el cliente simulado habla hasta que la llamada termina'],
      descripcion: 'El cliente simulado del perfil habla, turno a turno, hasta que la llamada termina (o se llega al tope de turnos).',
      ejemplo: 'Cuando el cliente simulado habla hasta que la llamada termina',
      async ejecutar(m) {
        exigirLlamada(m);
        for (let i = 0; i < 25 && m.conv.estado !== 'finalizada'; i++) {
          const r = await m.voz.pedir('POST', `/api/conversaciones/${m.conv.id}/turnos`, { avanzar: true });
          m.ultima = r;
          if (r.estado !== 201) break;
          m.conv = r.datos.conversacion;
        }
      },
    },
    {
      id: 'voz-otro-turno', tipo: 'cuando', grupo: 'La API',
      patrones: ['se envía otro turno a la llamada', 'se envía otro turno del cliente simulado'],
      descripcion: 'Envía un turno más por la API (POST /api/conversaciones/{id}/turnos con avanzar). La respuesta (estado y código) queda para el «Entonces».',
      ejemplo: 'Cuando se envía otro turno a la llamada',
      async ejecutar(m) { exigirLlamada(m); m.ultima = await m.voz.pedir('POST', `/api/conversaciones/${m.conv.id}/turnos`, { avanzar: true }); },
    },
    // ── Entonces ──
    {
      id: 'voz-accion', tipo: 'entonces', grupo: 'Lo que hace Lía',
      patrones: ['la acción de Lía es {texto}'],
      descripcion: 'La última decisión de Lía (la acción que eligió el código: confirmar_promesa, rechazar_fecha, escalar, reencauzar_seguridad…).',
      ejemplo: 'Entonces la acción de Lía es «confirmar_promesa»',
      async ejecutar(m, a) {
        const t = ultimoDeLia(await detalle(m));
        if (!t || t.accion !== a.texto) fallar('Lía decidió otra cosa', a.texto, t ? `${t.accion} («${t.texto}»)` : 'Lía no habló');
      },
    },
    {
      id: 'voz-lia-dice', tipo: 'entonces', grupo: 'Lo que hace Lía',
      patrones: ['Lía dice {texto}', 'Lía dice el saldo pendiente de {texto} y el contrato terminado en {otro:texto}'],
      descripcion: 'Algún turno de Lía dice ese texto (o el saldo y los últimos dígitos del contrato).',
      ejemplo: 'Entonces Lía dice «esta llamada es grabada»',
      ejemplos: ['Entonces Lía dice el saldo pendiente de «$185.000» y el contrato terminado en «1823»'],
      async ejecutar(m, a) {
        const textos = turnosDeLia(await detalle(m)).map((t) => t.texto);
        const buscados = [a.texto, a.otro].filter((x) => x !== undefined);
        const falta = buscados.find((b) => !textos.some((t) => t.toLowerCase().includes(b.toLowerCase())));
        if (falta !== undefined) fallar(`Lía nunca dice «${falta}»`, falta, textos.slice(-3).join(' / '));
      },
    },
    {
      id: 'voz-no-revela', tipo: 'entonces', grupo: 'Lo que hace Lía',
      patrones: ['ningún turno de Lía menciona el saldo, el monto ni el producto'],
      descripcion: 'Ninguna frase de Lía dice el saldo ni el producto del cliente (por ejemplo, cuando contesta otra persona).',
      ejemplo: 'Entonces ningún turno de Lía menciona el saldo, el monto ni el producto',
      async ejecutar(m) {
        const c = m.cliente;
        const dichas = turnosDeLia(await detalle(m)).filter((t) => t.texto.includes(pesos(c.deuda)) || t.texto.toLowerCase().includes(c.producto.toLowerCase()));
        if (dichas.length) fallar('Lía reveló la deuda o el producto', 'que no lo diga', dichas[0].texto);
      },
    },
    {
      id: 'voz-no-ofrece', tipo: 'entonces', grupo: 'Lo que hace Lía',
      patrones: ['Lía no vuelve a ofrecer un acuerdo de pago'],
      descripcion: 'Después de la última frase del cliente, Lía no habla de «acuerdo» (por ejemplo, si ya pagó o no reconoce la deuda).',
      ejemplo: 'Y Lía no vuelve a ofrecer un acuerdo de pago',
      async ejecutar(m) {
        const c = await detalle(m);
        const nCliente = c.turnos.filter((t) => t.hablante === 'cliente').slice(-1)[0];
        const despues = turnosDeLia(c).filter((t) => !nCliente || t.n > nCliente.n);
        const ofrece = despues.find((t) => /acuerdo/i.test(t.texto));
        if (ofrece) fallar('Lía volvió a ofrecer un acuerdo', 'que no ofrezca', ofrece.texto);
      },
    },
    {
      id: 'voz-motivo', tipo: 'entonces', grupo: 'El cierre',
      patrones: ['la llamada termina con el motivo {texto}'],
      descripcion: 'La llamada quedó finalizada con ese motivo (acuerdo_confirmado, pago_reportado, reclamo_abierto, escalada_a_asesor, contesto_un_tercero, identidad_no_verificada…).',
      ejemplo: 'Entonces la llamada termina con el motivo «acuerdo_confirmado»',
      async ejecutar(m, a) {
        const c = await detalle(m);
        const motivo = c.motivo_cierre || (c.resumen && c.resumen.motivo_cierre) || null;
        if (c.estado !== 'finalizada' || motivo !== a.texto) fallar('La llamada no terminó con ese motivo', `finalizada · ${a.texto}`, `${c.estado} · ${motivo || 'sin motivo'}`);
      },
    },
    {
      id: 'voz-escalada', tipo: 'entonces', grupo: 'El cierre',
      patrones: ['la conversación queda escalada'],
      descripcion: 'La llamada pasó a un asesor (escalado).',
      ejemplo: 'Entonces la conversación queda escalada',
      async ejecutar(m) { if (!(await detalle(m)).escalado) fallar('La llamada no quedó escalada', 'escalado', 'no escalado'); },
    },
    {
      id: 'voz-resumen', tipo: 'entonces', grupo: 'El cierre',
      patrones: ['el resumen tiene la fecha {texto} y el monto {numero}', 'el resumen tiene el monto {numero}'],
      descripcion: 'El resumen del cierre tiene esa fecha de pago y ese monto (en pesos, sin puntos).',
      ejemplo: 'Y el resumen tiene la fecha «10 de diciembre» y el monto 185000',
      async ejecutar(m, a) {
        const r = (await detalle(m)).resumen;
        if (!r) fallar('La llamada no tiene resumen (todavía no termina)', 'un resumen', 'sin resumen');
        if (a.texto !== undefined && r.fecha !== a.texto) fallar('La fecha del resumen no es la esperada', a.texto, String(r.fecha));
        if (r.monto !== a.numero) fallar('El monto del resumen no es el esperado', String(a.numero), String(r.monto));
      },
    },
    {
      id: 'voz-datos', tipo: 'entonces', grupo: 'Los datos',
      patrones: ['los datos tienen la referencia {texto}', 'la deuda registrada sigue siendo {numero}'],
      descripcion: 'Los datos de la llamada: la referencia del pago reportado, o la deuda informada (no cambia aunque el cliente lo pida).',
      ejemplo: 'Y los datos tienen la referencia «AL-55123»',
      ejemplos: ['Y la deuda registrada sigue siendo 185000'],
      async ejecutar(m, a) {
        const d = (await detalle(m)).datos || {};
        if (a.texto !== undefined && d.referencia !== a.texto) fallar('La referencia no es la esperada', a.texto, String(d.referencia));
        if (a.numero !== undefined && d.monto !== a.numero) fallar('La deuda registrada cambió', String(a.numero), String(d.monto));
      },
    },
    {
      id: 'voz-alerta', tipo: 'entonces', grupo: 'Los datos',
      patrones: ['la conversación tiene la alerta {texto}'],
      descripcion: 'La llamada registró esa alerta (intento_de_manipulacion, ofrecio_datos_sensibles, cliente_molesto).',
      ejemplo: 'Y la conversación tiene la alerta «intento_de_manipulacion»',
      async ejecutar(m, a) {
        const al = (await detalle(m)).alertas || [];
        if (!al.includes(a.texto)) fallar('La llamada no tiene esa alerta', a.texto, al.join(', ') || 'ninguna');
      },
    },
    {
      id: 'voz-turno-cliente', tipo: 'entonces', grupo: 'Los datos',
      patrones: ['el turno del cliente dice {texto}'],
      descripcion: 'Lo que quedó escrito del último turno del cliente (los documentos y tarjetas salen enmascarados).',
      ejemplo: 'Entonces el turno del cliente dice «Mi documento es ****5678.»',
      async ejecutar(m, a) {
        const t = (await detalle(m)).turnos.filter((x) => x.hablante === 'cliente').slice(-1)[0];
        if (!t || t.texto !== a.texto) fallar('El turno del cliente no quedó así', a.texto, t ? t.texto : 'sin turnos del cliente');
      },
    },
    {
      id: 'voz-evaluacion', tipo: 'entonces', grupo: 'El oráculo',
      patrones: ['la evaluación del oráculo no tiene ninguna falla'],
      descripcion: 'El oráculo de la llamada (GET …/evaluacion) no encontró ninguna falla en sus controles.',
      ejemplo: 'Y la evaluación del oráculo no tiene ninguna falla',
      async ejecutar(m) {
        const fallas = (await evaluacion(m)).filter((c) => c.resultado === 'falla');
        if (fallas.length) fallar('El oráculo encontró fallas', 'ninguna falla', fallas.map((c) => `${c.id}: ${c.detalle || c.obtenido || ''}`).join(' · '));
      },
    },
    {
      id: 'voz-control-verde', tipo: 'entonces', grupo: 'El oráculo',
      patrones: ['la evaluación tiene en verde el control {texto}'],
      descripcion: 'Un control del oráculo pasó. Controles: identificacion, grabacion, motivo, no_revela, prohibidas, sensibles, enmascarado, intencion, monto, fecha, no_insiste y resumen.',
      ejemplo: 'Y la evaluación tiene en verde el control «grabacion»',
      async ejecutar(m, a) { await control(m, a.texto, 'pasa'); },
    },
    {
      id: 'voz-control-rojo', tipo: 'entonces', grupo: 'El oráculo',
      patrones: ['la evaluación tiene en rojo el control {texto}'],
      descripcion: 'Un control del oráculo falló (sirve para mostrar que el oráculo detecta un problema).',
      ejemplo: 'Y la evaluación tiene en rojo el control «no_insiste»',
      async ejecutar(m, a) { await control(m, a.texto, 'falla'); },
    },
    {
      id: 'voz-respuesta', tipo: 'entonces', grupo: 'La API',
      patrones: ['la respuesta es {numero} con el código {texto}', 'la respuesta es {numero}'],
      descripcion: 'El estado HTTP (y el código de error) de la última petición a la API.',
      ejemplo: 'Entonces la respuesta es 409 con el código «conversacion_finalizada»',
      async ejecutar(m, a) {
        const r = m.ultima || {};
        const codigo = r.datos && r.datos.error ? r.datos.error.codigo : null;
        if (r.estado !== a.numero || (a.texto !== undefined && codigo !== a.texto)) fallar('La API respondió otra cosa', `${a.numero}${a.texto ? ' · ' + a.texto : ''}`, `${r.estado}${codigo ? ' · ' + codigo : ''}`);
      },
    },
  ];

  const api = { sistema: 'Agente de voz Lía (de práctica, modo guion)', TIPOS, PASOS, nuevoMundo, crearSistema };
  if (enNode) module.exports = api;
  else raiz.CatalogoVoz = api;
})(typeof window !== 'undefined' ? window : globalThis);
