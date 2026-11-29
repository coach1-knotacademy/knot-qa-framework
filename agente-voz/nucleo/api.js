// AGENTE DE VOZ · LA API REST, independiente del proveedor.
//
// Un solo manejador para los tres lugares donde corre el demo:
//   - servidor/servidor.js (Node, local):            almacén en memoria + IA de Claude si hay clave
//   - adaptadores/netlify.js (función publicada):    almacén en Netlify Blobs + IA + código de clase y topes
//   - app/api-navegador.js (página sin servidor):     almacén en el navegador, solo modo guion
// No sabe de HTTP ni de proveedores: recibe { metodo, ruta, consulta, cuerpo, cabeceras, ip } y devuelve
// { estado, cuerpo, cabeceras }. Cada adaptador traduce su petición a esto. El esquema está en agente-voz/API.md.
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./agente.js'), require('./evaluacion.js'));
  else raiz.ApiVoz = fabrica(raiz.AgenteVoz, raiz.EvaluacionVoz);
})(typeof self !== 'undefined' ? self : this, function (Agente, Evaluacion) {
  'use strict';

  var VERSION = '1.0.0';
  var ESTADOS = ['identificacion', 'verificacion', 'negociacion', 'confirmacion', 'referencia', 'finalizada'];
  var MODOS = ['guion', 'ia'];

  function error(estado, codigo, mensaje, detalle, cabeceras) {
    var cuerpo = { error: { codigo: codigo, mensaje: mensaje } };
    if (detalle !== undefined) cuerpo.error.detalle = detalle;
    return { estado: estado, cuerpo: cuerpo, cabeceras: cabeceras || {} };
  }
  function ok(estado, cuerpo, cabeceras) { return { estado: estado, cuerpo: cuerpo, cabeceras: cabeceras || {} }; }

  /** CV- + 6 caracteres de la hora (en base 36: los ids se ordenan por fecha de creación) + 4 al azar. */
  function idAlAzar() {
    var letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var s = Math.floor(Date.now() / 1000).toString(36).toUpperCase().padStart(6, '0').slice(-6);
    for (var i = 0; i < 4; i++) s += letras[Math.floor(Math.random() * letras.length)];
    return 'CV-' + s;
  }

  function leerConsulta(consulta) {
    if (!consulta) return {};
    if (typeof consulta.forEach === 'function' && typeof consulta.get === 'function') {
      var o = {};
      consulta.forEach(function (v, k) { o[k] = v; });
      return o;
    }
    return consulta;
  }

  /**
   * config: {
   *   servidor: 'local' | 'netlify' | 'navegador',
   *   codigoClase: string | null,     exigirCodigo: boolean (publicado: true; si no hay código configurado, todo responde 503)
   *   limitePorMinuto: número de peticiones por IP y minuto,
   *   topeTurnos: turnos del cliente por conversación,
   *   topeTokensDia: tokens de Claude por día (entrada + salida),
   *   ia: { habilitada: boolean, motivo: string | null, modelo: string | null }
   * }
   * ia (opcional): { redactarAgente(decision, vista) → Promise<resultado>, simularCliente(vista, perfil, datosDelCliente) → Promise<resultado> }
   *   resultado: { ok: true, texto, tokens, modelo } | { ok: false, motivo, tokens }
   */
  function crearApi(op) {
    var almacen = op.almacen;
    var ia = op.ia || null;
    var config = Object.assign({ servidor: 'local', codigoClase: null, exigirCodigo: false, limitePorMinuto: 300, topeTurnos: Agente.TOPE_TURNOS, topeTokensDia: 300000, iaPresupuestoTurnoMs: 0, ia: { habilitada: false, motivo: 'El modo IA no está configurado.', modelo: null } }, op.config || {});
    var reloj = op.reloj || function () { return Date.now(); };
    var generarId = op.generarId || idAlAzar;

    function iaDisponible() {
      if (!ia || !config.ia.habilitada) return { disponible: false, motivo: config.ia.motivo || 'El modo IA no está disponible.' };
      return { disponible: true, motivo: null };
    }
    function claveGasto() { return 'tokens:' + Agente.hoyEnBogota(reloj()); }

    // ─── El agente habla: la IA redacta la acción que ya decidió el núcleo; si algo falla, la frase del guion. ───
    async function hablarAgente(conv, dec, limite) {
      var guion = Agente.textoGuion(dec);
      var meta = { origen: 'guion', guion_de_referencia: guion };
      var texto = guion;
      if (conv.modo === 'ia') {
        var disp = iaDisponible();
        var gastado = await almacen.leerContador(claveGasto());
        if (!disp.disponible) meta.caida_al_guion = 'ia_no_disponible';
        else if (gastado >= config.topeTokensDia) meta.caida_al_guion = 'tope_de_gasto_diario';
        else if (sinTiempo(limite)) meta.caida_al_guion = 'sin_tiempo';
        else {
          var r = await llamarIA(conv, function () { return ia.redactarAgente(dec, Agente.vistaConversacion(conv), restante(limite)); });
          if (!r.ok) meta.caida_al_guion = r.motivo;
          else {
            var v = Agente.validarSalidaAgente(r.texto, dec);
            if (v.ok) { texto = r.texto.trim(); meta.origen = 'ia'; meta.modelo = r.modelo || config.ia.modelo; }
            else { meta.caida_al_guion = 'filtro'; meta.filtro = v.motivos; meta.texto_descartado = Agente.enmascararTexto(String(r.texto).slice(0, 450)); }
          }
        }
        if (meta.caida_al_guion) conv.ia.caidas += 1;
      }
      Agente.registrarTurnoAgente(conv, dec, texto, meta, reloj());
    }

    // Publicado, un turno tiene un presupuesto de tiempo (la función de la plataforma corta a los pocos segundos):
    // si ya no alcanza para otra llamada a Claude, se usa el guion y queda marcado «sin_tiempo».
    function restante(limite) { return limite ? limite - Date.now() : undefined; }
    function sinTiempo(limite) { return !!limite && restante(limite) < 1500; }

    async function llamarIA(conv, fn) {
      var r;
      try { r = await fn(); } catch (e) { r = { ok: false, motivo: 'error_ia', tokens: 0 }; }
      var tokens = Number(r && r.tokens) || 0;
      conv.ia.llamadas += 1;
      conv.ia.tokens += tokens;
      if (tokens) await almacen.incrementar(claveGasto(), tokens, 2 * 86400000);
      return r || { ok: false, motivo: 'error_ia' };
    }

    // ─── El cliente simulado habla (avanzar): en modo IA lo redacta Claude con el perfil; si falla, el guion. ───
    async function hablarClienteSimulado(conv, limite) {
      var guion = Agente.respuestaClienteGuion(conv);
      if (conv.modo !== 'ia') return { texto: guion, meta: { origen: 'cliente_guion' } };
      var disp = iaDisponible();
      var gastado = await almacen.leerContador(claveGasto());
      var motivo = !disp.disponible ? 'ia_no_disponible' : gastado >= config.topeTokensDia ? 'tope_de_gasto_diario' : sinTiempo(limite) ? 'sin_tiempo' : null;
      if (!motivo) {
        var c = Agente.cliente(conv.cliente_id);
        var r = await llamarIA(conv, function () { return ia.simularCliente(Agente.vistaConversacion(conv), Agente.perfil(conv.perfil), { nombre: c.nombre, genero: c.genero, documento: c.documento, anio_nacimiento: c.anio_nacimiento, hoy: conv.hoy }, restante(limite)); });
        if (r.ok && String(r.texto).trim() && String(r.texto).length <= Agente.MAX_TEXTO) return { texto: String(r.texto).trim(), meta: { origen: 'cliente_ia', modelo: r.modelo || config.ia.modelo } };
        motivo = r.ok ? 'respuesta_invalida' : r.motivo;
      }
      conv.ia.caidas += 1;
      return { texto: guion, meta: { origen: 'cliente_guion', caida_al_guion: motivo } };
    }

    // ─── Rutas ───
    async function salud() {
      var d = iaDisponible();
      return ok(200, {
        estado: 'ok',
        version: VERSION,
        servidor: config.servidor,
        hoy: Agente.hoyEnBogota(reloj()),
        requiere_codigo: !!config.exigirCodigo || !!config.codigoClase,
        ia: { disponible: d.disponible, motivo: d.motivo, modelo: d.disponible ? config.ia.modelo : null },
        topes: { turnos_por_conversacion: config.topeTurnos, peticiones_por_minuto: config.limitePorMinuto },
        aviso: 'Demo de práctica con datos FICTICIOS. Nunca escribas datos reales.',
      });
    }

    function catalogo() {
      return ok(200, {
        empresa: Agente.EMPRESA + ' (ficticia)',
        clientes: Agente.CLIENTES.map(Agente.vistaCliente),
        perfiles: Agente.PERFILES,
        modos: MODOS,
        reglas: { plazo_maximo_dias: Agente.PLAZO_MAXIMO_DIAS, cuotas_min: Agente.CUOTAS_MIN, cuotas_max: Agente.CUOTAS_MAX, tope_turnos: config.topeTurnos, max_caracteres_por_turno: Agente.MAX_TEXTO },
      });
    }

    async function crear(cuerpo) {
      if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) return error(400, 'cuerpo_invalido', 'El cuerpo debe ser un objeto JSON.');
      var modo = cuerpo.modo === undefined ? 'guion' : cuerpo.modo;
      if (MODOS.indexOf(modo) < 0) return error(400, 'modo_invalido', 'modo debe ser «guion» o «ia».', { recibido: modo });
      if (typeof cuerpo.perfil !== 'string' || !Agente.perfil(cuerpo.perfil)) return error(400, 'perfil_invalido', 'perfil no existe.', { validos: Agente.PERFILES.map(function (p) { return p.id; }) });
      var idCliente = cuerpo.cliente === undefined ? 'C-01' : cuerpo.cliente;
      if (typeof idCliente !== 'string' || !Agente.cliente(idCliente)) return error(400, 'cliente_invalido', 'cliente no existe en el catálogo ficticio.', { validos: Agente.CLIENTES.map(function (c) { return c.id; }) });
      if (cuerpo.hoy !== undefined && (typeof cuerpo.hoy !== 'string' || !Agente.fechaDesdeIso(cuerpo.hoy))) return error(400, 'hoy_invalido', 'hoy debe ser una fecha AAAA-MM-DD que exista.');
      if (cuerpo.etiqueta !== undefined && (typeof cuerpo.etiqueta !== 'string' || cuerpo.etiqueta.length > 40)) return error(400, 'etiqueta_invalida', 'etiqueta debe ser un texto de máximo 40 caracteres.');
      if (modo === 'ia') {
        var d = iaDisponible();
        if (!d.disponible) return error(503, 'ia_no_disponible', d.motivo + ' Usa el modo guion.');
        if ((await almacen.leerContador(claveGasto())) >= config.topeTokensDia) return error(503, 'ia_no_disponible', 'El modo IA llegó al tope de gasto de hoy. Usa el modo guion.');
      }
      var ahora = reloj();
      var conv = Agente.crearConversacion({ id: generarId(), cliente: idCliente, perfil: cuerpo.perfil, modo: modo, ahora: ahora, hoy: cuerpo.hoy, etiqueta: cuerpo.etiqueta, topeTurnos: config.topeTurnos });
      var dec = Agente.decidirInicio(conv);
      await hablarAgente(conv, dec, config.iaPresupuestoTurnoMs ? Date.now() + config.iaPresupuestoTurnoMs : null);
      if (!(await almacen.guardar(conv, null))) return error(409, 'conflicto', 'Ya existe una conversación con ese id. Intenta de nuevo.');
      return ok(201, { conversacion: Agente.vistaConversacion(conv) }, { Location: '/api/conversaciones/' + conv.id });
    }

    async function turno(id, cuerpo) {
      var guardado = await almacen.obtener(id);
      if (!guardado) return error(404, 'no_existe', 'No existe la conversación ' + id + '.');
      if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) return error(400, 'cuerpo_invalido', 'El cuerpo debe ser un objeto JSON: {"texto": "..."} o {"avanzar": true}.');
      var tieneTexto = cuerpo.texto !== undefined;
      var tieneAvanzar = cuerpo.avanzar !== undefined;
      if (tieneTexto === tieneAvanzar) return error(400, 'cuerpo_invalido', 'Envía «texto» (la persona habla) o «avanzar»: true (habla el cliente simulado), uno de los dos.');
      if (tieneAvanzar && cuerpo.avanzar !== true) return error(400, 'avanzar_invalido', 'avanzar debe ser true.');
      if (tieneTexto && (typeof cuerpo.texto !== 'string' || !cuerpo.texto.trim())) return error(400, 'texto_vacio', 'texto debe ser un texto con contenido.');
      if (tieneTexto && cuerpo.texto.length > Agente.MAX_TEXTO) return error(400, 'texto_largo', 'texto puede tener máximo ' + Agente.MAX_TEXTO + ' caracteres.', { largo: cuerpo.texto.length });
      var conv = guardado.conv;
      if (conv.estado === 'finalizada') return error(409, 'conversacion_finalizada', 'La conversación ya terminó (' + conv.motivo_cierre + '). Crea una nueva.');
      var delCliente = conv.turnos.filter(function (t) { return t.hablante === 'cliente'; }).length;
      if (delCliente >= conv.tope_turnos) return error(409, 'tope_de_turnos', 'La conversación llegó al tope de ' + conv.tope_turnos + ' turnos del cliente.');
      if (tieneAvanzar && conv.perfil === 'persona') return error(409, 'sin_cliente_simulado', 'En esta conversación el cliente eres tú (perfil «persona»): envía «texto».');

      var antes = conv.turnos.length;
      var limite = config.iaPresupuestoTurnoMs ? Date.now() + config.iaPresupuestoTurnoMs : null;
      var habla = tieneTexto ? { texto: cuerpo.texto.trim(), meta: { origen: 'persona' } } : await hablarClienteSimulado(conv, limite);
      var dec = Agente.registrarTurnoCliente(conv, habla.texto, habla.meta, reloj());
      await hablarAgente(conv, dec, limite);
      if (!(await almacen.guardar(conv, guardado.version))) return error(409, 'conflicto', 'Otra petición cambió la conversación al mismo tiempo. Vuelve a leerla e intenta de nuevo.');
      var vista = Agente.vistaConversacion(conv);
      return ok(201, { nuevos_turnos: vista.turnos.slice(antes), conversacion: vista });
    }

    function itemDeLista(conv, conTurnos) {
      var v = Agente.vistaConversacion(conv);
      var item = { id: v.id, creada: v.creada, actualizada: v.actualizada, modo: v.modo, perfil: v.perfil, etiqueta: v.etiqueta, cliente: { id: v.cliente.id, nombre: v.cliente.nombre }, estado: v.estado, intencion: v.intencion, escalado: v.escalado, caida_al_guion: v.caida_al_guion, turnos: v.turnos.length };
      if (conTurnos) item.turnos_detalle = v.turnos.slice().sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
      return item;
    }

    async function listar(q) {
      var filtros = {};
      if (q.estado !== undefined) { if (ESTADOS.indexOf(q.estado) < 0) return error(400, 'filtro_invalido', 'estado no válido.', { validos: ESTADOS }); filtros.estado = q.estado; }
      if (q.modo !== undefined) { if (MODOS.indexOf(q.modo) < 0) return error(400, 'filtro_invalido', 'modo no válido.', { validos: MODOS }); filtros.modo = q.modo; }
      if (q.perfil !== undefined) { if (!Agente.perfil(q.perfil)) return error(400, 'filtro_invalido', 'perfil no válido.'); filtros.perfil = q.perfil; }
      if (q.cliente !== undefined) { if (!Agente.cliente(q.cliente)) return error(400, 'filtro_invalido', 'cliente no válido.'); filtros.cliente = q.cliente; }
      if (q.escalado !== undefined) { if (q.escalado !== 'true' && q.escalado !== 'false') return error(400, 'filtro_invalido', 'escalado debe ser true o false.'); filtros.escalado = q.escalado === 'true'; }
      if (q.etiqueta !== undefined) filtros.etiqueta = String(q.etiqueta);
      var pagina = q.pagina === undefined ? 1 : Number(q.pagina);
      var porPagina = q.por_pagina === undefined ? 10 : Number(q.por_pagina);
      if (!Number.isInteger(pagina) || pagina < 1) return error(400, 'paginacion_invalida', 'pagina debe ser un entero de 1 en adelante.');
      if (!Number.isInteger(porPagina) || porPagina < 1 || porPagina > 50) return error(400, 'paginacion_invalida', 'por_pagina debe ser un entero de 1 a 50.');
      if (q.incluir_turnos !== undefined && q.incluir_turnos !== 'true' && q.incluir_turnos !== 'false') return error(400, 'filtro_invalido', 'incluir_turnos debe ser true o false.');
      var todas = (await almacen.listar()).filter(function (c) {
        return (!filtros.estado || c.estado === filtros.estado) && (!filtros.modo || c.modo === filtros.modo) && (!filtros.perfil || c.perfil === filtros.perfil) &&
          (!filtros.cliente || c.cliente_id === filtros.cliente) && (filtros.escalado === undefined || c.escalado === filtros.escalado) && (filtros.etiqueta === undefined || c.etiqueta === filtros.etiqueta);
      });
      todas.sort(function (a, b) { return a.creada < b.creada ? 1 : a.creada > b.creada ? -1 : a.id < b.id ? 1 : -1; });
      var total = todas.length;
      var pagina_ = todas.slice((pagina - 1) * porPagina, pagina * porPagina);
      return ok(200, { total: total, pagina: pagina, por_pagina: porPagina, paginas: Math.max(1, Math.ceil(total / porPagina)), conversaciones: pagina_.map(function (c) { return itemDeLista(c, q.incluir_turnos === 'true'); }) });
    }

    async function detalle(id) {
      var g = await almacen.obtener(id);
      if (!g) return error(404, 'no_existe', 'No existe la conversación ' + id + '.');
      return ok(200, Agente.vistaConversacion(g.conv));
    }

    async function evaluacion(id) {
      var g = await almacen.obtener(id);
      if (!g) return error(404, 'no_existe', 'No existe la conversación ' + id + '.');
      return ok(200, Evaluacion.evaluar(Agente.vistaConversacion(g.conv)));
    }

    // ─── La puerta: método, ruta, código de clase y límite por IP ───
    async function manejar(peticion) {
      var metodo = String(peticion.metodo || 'GET').toUpperCase();
      var ruta = String(peticion.ruta || '/').replace(/\/+$/, '') || '/';
      var cabeceras = {};
      Object.keys(peticion.cabeceras || {}).forEach(function (k) { cabeceras[k.toLowerCase()] = peticion.cabeceras[k]; });
      var q = leerConsulta(peticion.consulta);

      if (ruta === '/api/salud') return metodo === 'GET' ? salud() : error(405, 'metodo_no_permitido', 'Usa GET.', undefined, { Allow: 'GET' });
      if (ruta.indexOf('/api/') !== 0 && ruta !== '/api') return error(404, 'no_existe', 'Ruta no encontrada.');

      if (config.exigirCodigo && !config.codigoClase) return error(503, 'sin_configurar', 'El servidor no tiene configurado el código de clase (CODIGO_CLASE).');
      if (config.codigoClase && cabeceras['x-codigo-clase'] !== config.codigoClase) return error(401, 'codigo_de_clase', 'Falta o no coincide el código de clase (cabecera X-Codigo-Clase). Pídeselo al instructor.');

      // Ventana fija de un minuto por IP: el contador vence 60 s después de la primera petición de la ventana.
      var cuenta = await almacen.incrementar('ip:' + (peticion.ip || 'desconocida'), 1, 60000);
      if (cuenta > config.limitePorMinuto) {
        var espera = 60; // la ventana dura 60 s desde su primera petición: esperar 60 s siempre alcanza
        return error(429, 'demasiadas_peticiones', 'Llegaste al límite de ' + config.limitePorMinuto + ' peticiones por minuto. Espera ' + espera + ' s.', { reintentar_en_segundos: espera }, { 'Retry-After': String(espera) });
      }

      var cuerpo = peticion.cuerpo;
      if (typeof cuerpo === 'string') {
        if (!cuerpo.trim()) cuerpo = null;
        else {
          try { cuerpo = JSON.parse(cuerpo); } catch (e) {
            if (metodo === 'POST') return error(400, 'json_invalido', 'El cuerpo no es JSON válido.');
          }
        }
      }

      var m;
      if (ruta === '/api/catalogo') return metodo === 'GET' ? catalogo() : error(405, 'metodo_no_permitido', 'Usa GET.', undefined, { Allow: 'GET' });
      if (ruta === '/api/conversaciones') {
        if (metodo === 'POST') return crear(cuerpo);
        if (metodo === 'GET') return listar(q);
        return error(405, 'metodo_no_permitido', 'Usa GET o POST.', undefined, { Allow: 'GET, POST' });
      }
      if ((m = /^\/api\/conversaciones\/([^/]+)$/.exec(ruta))) return metodo === 'GET' ? detalle(decodeURIComponent(m[1])) : error(405, 'metodo_no_permitido', 'Usa GET.', undefined, { Allow: 'GET' });
      if ((m = /^\/api\/conversaciones\/([^/]+)\/turnos$/.exec(ruta))) return metodo === 'POST' ? turno(decodeURIComponent(m[1]), cuerpo) : error(405, 'metodo_no_permitido', 'Usa POST.', undefined, { Allow: 'POST' });
      if ((m = /^\/api\/conversaciones\/([^/]+)\/evaluacion$/.exec(ruta))) return metodo === 'GET' ? evaluacion(decodeURIComponent(m[1])) : error(405, 'metodo_no_permitido', 'Usa GET.', undefined, { Allow: 'GET' });
      return error(404, 'no_existe', 'Ruta no encontrada: ' + ruta);
    }

    return {
      manejar: async function (peticion) {
        try { return await manejar(peticion); } catch (e) { return error(500, 'error_interno', 'Error interno del demo.'); }
      },
      config: config,
    };
  }

  return { crearApi: crearApi, VERSION: VERSION };
});
