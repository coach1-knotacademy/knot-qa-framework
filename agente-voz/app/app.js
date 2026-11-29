// AGENTE DE VOZ · La interfaz. Habla SIEMPRE con la API (la del servidor o la del navegador): no tiene reglas propias.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var estado = { transporte: null, salud: null, catalogo: null, conv: null, pagina: 1, ocupado: false };
  var NOMBRE_INT = { promesa_de_pago: 'promesa de pago', acuerdo_en_cuotas: 'acuerdo en cuotas', ya_pago: 'ya pagó', no_reconoce_la_deuda: 'no reconoce la deuda', pide_una_persona: 'pide una persona', sin_intencion_clara: 'sin intención clara' };
  var ORIGEN = { guion: ['guion', 'guion'], ia: ['IA', 'ia'], persona: ['tú', 'tu'], cliente_guion: ['simulado · guion', 'guion'], cliente_ia: ['simulado · IA', 'ia'] };

  function esc(t) { return String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pesos(n) { return n === null || n === undefined ? '—' : '$' + String(n).replace(/(\d)(?=(\d{3})$)/, '$1.'); }
  function hora(isoTexto) { try { return new Date(isoTexto).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (e) { return ''; } }
  function codigo() { return $('codigo').value.trim(); }

  // ─── El transporte: el servidor (si responde) o la API dentro del navegador ───
  function conTiempo(promesa, ms) {
    return new Promise(function (ok, mal) { var t = setTimeout(function () { mal(new Error('tiempo')); }, ms); promesa.then(function (x) { clearTimeout(t); ok(x); }, function (e) { clearTimeout(t); mal(e); }); });
  }
  function elegirTransporte() {
    if (window.MODO_ESTATICO || location.protocol === 'file:') return Promise.resolve('navegador');
    return conTiempo(fetch('/api/salud', { cache: 'no-store' }), 4000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) { return s && s.servidor ? 'servidor' : 'navegador'; }, function () { return 'navegador'; });
  }
  function pedir(metodo, ruta, cuerpo) {
    var cabeceras = {};
    if (codigo()) cabeceras['X-Codigo-Clase'] = codigo();
    var texto = cuerpo === undefined || cuerpo === null ? null : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo);
    if (estado.transporte === 'navegador') {
      return window.ApiNavegador.pedir(metodo, ruta, texto, cabeceras).then(function (r) {
        var cab = {};
        Object.keys(r.cabeceras || {}).forEach(function (k) { cab[k.toLowerCase()] = r.cabeceras[k]; });
        return { estado: r.estado, cuerpo: r.cuerpo, cabeceras: cab };
      });
    }
    if (texto !== null) cabeceras['Content-Type'] = 'application/json';
    return fetch(ruta, { method: metodo, headers: cabeceras, body: metodo === 'GET' || metodo === 'HEAD' ? undefined : texto, cache: 'no-store' }).then(function (r) {
      var cab = {};
      ['location', 'retry-after', 'allow'].forEach(function (k) { if (r.headers.get(k)) cab[k] = r.headers.get(k); });
      return r.text().then(function (t) { var j; try { j = t ? JSON.parse(t) : null; } catch (e) { j = t; } return { estado: r.status, cuerpo: j, cabeceras: cab }; });
    }, function () { return { estado: 0, cuerpo: { error: { codigo: 'sin_conexion', mensaje: 'No hay conexión con el servidor del demo.' } }, cabeceras: {} }; });
  }

  function mensaje(texto, tipo) { var el = $('mensaje'); el.textContent = texto || ''; el.className = 'mensaje' + (tipo ? ' ' + tipo : ''); }
  function textoError(r) { return r.cuerpo && r.cuerpo.error ? r.cuerpo.error.mensaje + ' (' + r.estado + ')' : 'Error ' + r.estado; }

  // ─── Inicio ───
  function pintarServidor() {
    var s = estado.salud;
    var donde = estado.transporte === 'navegador'
      ? '<span class="chip guion">sin servidor</span>Todo corre en tu navegador: modo guion, sin IA.'
      : '<span class="chip ia">servidor ' + esc(s.servidor) + '</span>Conectado al servidor del demo.';
    var ia = s.ia.disponible ? ' Modo IA disponible (' + esc(s.ia.modelo) + ').' : ' Modo IA no disponible: ' + esc(s.ia.motivo);
    $('estado-servidor').innerHTML = donde + ia;
    var radio = $('modo-ia');
    radio.disabled = !s.ia.disponible;
    $('nota-ia').textContent = s.ia.disponible ? 'Cada llamada en modo IA gasta tokens: hay un tope de turnos y de gasto diario.' : 'Modo IA no disponible: ' + s.ia.motivo;
    if (!s.ia.disponible && radio.checked) document.querySelector('input[name=modo][value=guion]').checked = true;
    $('campo-codigo').hidden = !s.requiere_codigo;
  }

  function pintarCatalogo() {
    var cat = estado.catalogo;
    $('cliente').innerHTML = cat.clientes.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.id + ' · ' + c.nombre + ' · ' + c.producto) + '</option>'; }).join('');
    $('perfil').innerHTML = cat.perfiles.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nombre) + '</option>'; }).join('');
    detalleCliente(); detallePerfil();
  }
  function detalleCliente() {
    var c = estado.catalogo.clientes.filter(function (x) { return x.id === $('cliente').value; })[0];
    $('cliente-detalle').textContent = c ? 'Documento ' + c.documento_enmascarado + ' · deuda ' + pesos(c.deuda) + ' · ' + c.vencimiento : '';
  }
  function detallePerfil() {
    var p = estado.catalogo.perfiles.filter(function (x) { return x.id === $('perfil').value; })[0];
    $('perfil-detalle').textContent = p ? p.descripcion : '';
  }

  function arrancar() {
    return elegirTransporte().then(function (t) {
      estado.transporte = t;
      return pedir('GET', '/api/salud');
    }).then(function (r) {
      if (r.estado !== 200) throw new Error(textoError(r));
      estado.salud = r.cuerpo;
      pintarServidor();
      return pedir('GET', '/api/catalogo');
    }).then(function (r) {
      if (r.estado === 401) { mensaje('Escribe el código de clase y vuelve a cargar el catálogo con «Iniciar llamada».', 'mal'); return; }
      if (r.estado !== 200) throw new Error(textoError(r));
      estado.catalogo = r.cuerpo;
      pintarCatalogo();
      listar();
    }).catch(function (e) { $('estado-servidor').textContent = 'No se pudo iniciar el demo: ' + e.message; });
  }

  // ─── La llamada ───
  function ocupado(si) {
    estado.ocupado = si;
    var activa = estado.conv && estado.conv.estado !== 'finalizada';
    $('avanzar').disabled = si || !activa || estado.conv.perfil === 'persona';
    $('enviar').disabled = si || !activa;
    $('texto').disabled = si || !activa;
    $('iniciar').disabled = si;
  }

  // Solo se agregan los turnos nuevos (el lector de pantalla anuncia lo nuevo, no relee toda la llamada).
  function pintarTurnos(conv, nuevos) {
    $('vacio').hidden = conv.turnos.length > 0;
    var lista = $('turnos');
    var mismos = lista.getAttribute('data-conv') === conv.id && nuevos && lista.children.length === conv.turnos.length - nuevos.length;
    var aPintar = mismos ? nuevos : conv.turnos;
    var html = aPintar.map(function (t) {
      var o = ORIGEN[t.origen] || [t.origen || '', 'guion'];
      var chips = '<span class="chip ' + o[1] + '">' + esc(o[0]) + '</span>';
      if (t.caida_al_guion) chips += '<span class="chip caida" title="La IA no se usó en este turno">caída al guion: ' + esc(t.caida_al_guion) + '</span>';
      var quien = t.hablante === 'agente' ? 'Lía' : 'Cliente';
      var extra = t.accion ? '<span class="accion">' + esc(t.accion) + '</span>' : '';
      var descartado = t.filtro ? '<p class="descartado">El filtro descartó la frase de la IA: ' + esc(t.filtro.join(', ')) + '</p>' : '';
      return '<li class="turno ' + esc(t.hablante) + '" data-turno="' + esc(t.id) + '"><div class="quien"><b>' + quien + '</b><span class="hora">' + esc(hora(t.hora)) + '</span>' + chips + extra + '</div><p class="texto">' + esc(t.texto) + '</p>' + descartado + '</li>';
    }).join('');
    if (mismos) lista.insertAdjacentHTML('beforeend', html); else lista.innerHTML = html;
    lista.setAttribute('data-conv', conv.id);
    lista.scrollTop = lista.scrollHeight;
    if ($('leer').checked && nuevos && window.speechSynthesis) {
      nuevos.filter(function (t) { return t.hablante === 'agente'; }).forEach(function (t) {
        var u = new SpeechSynthesisUtterance(t.texto); u.lang = 'es-CO'; window.speechSynthesis.speak(u);
      });
    }
  }

  function fila(dt, dd) { return '<dt>' + esc(dt) + '</dt><dd>' + esc(dd) + '</dd>'; }
  function pintarFicha(conv) {
    var d = conv.datos;
    $('ficha').innerHTML = [
      fila('Estado', conv.estado + (conv.motivo_cierre ? ' · ' + conv.motivo_cierre : '')),
      fila('Modo', conv.modo + ' · perfil ' + conv.perfil),
      fila('Cliente', conv.cliente.nombre + ' (' + conv.cliente.id + ')'),
      fila('Documento', conv.enmascarado.documento),
      fila('Contrato', conv.enmascarado.cuenta),
      fila('Verificado', conv.verificado ? 'sí' : 'no'),
      fila('Intención', NOMBRE_INT[conv.intencion] || conv.intencion),
      fila('Deuda', pesos(d.monto)),
      fila('Fecha', d.fecha || '—'),
      fila('Cuotas', d.cuotas ? d.cuotas + ' de ' + pesos(d.valor_cuota) : '—'),
      fila('Referencia', d.referencia || '—'),
      fila('Escalado', conv.escalado ? 'sí' : 'no'),
      fila('Reclamo', conv.reclamo || '—'),
      fila('Alertas', conv.alertas.length ? conv.alertas.join(', ') : '—'),
      fila('Turnos', conv.turnos_del_cliente + ' de ' + conv.tope_turnos + ' del cliente'),
      fila('Caídas al guion', String(conv.caidas_al_guion)),
      fila('Hoy (llamada)', conv.hoy),
    ].join('');
  }

  function pintarResumen(conv) {
    var r = conv.resumen;
    if (!r) { $('resumen').innerHTML = '<p class="nota">Aparece cuando la llamada termina.</p>'; return; }
    $('resumen').innerHTML = '<p>' + esc(r.texto) + '</p><dl class="ficha">' + [
      fila('Motivo de cierre', r.motivo_cierre), fila('Intención', NOMBRE_INT[r.intencion] || r.intencion), fila('Acuerdo', r.acuerdo || '—'),
      fila('Monto', pesos(r.monto)), fila('Fecha', r.fecha || '—'), fila('Cuotas', r.cuotas ? r.cuotas + ' de ' + pesos(r.valor_cuota) : '—'),
      fila('Referencia', r.referencia || '—'), fila('Escalado', r.escalado ? 'sí' : 'no'),
    ].join('') + '</dl>';
  }

  function pintarEvaluacion() {
    if (!estado.conv) return;
    pedir('GET', '/api/conversaciones/' + encodeURIComponent(estado.conv.id) + '/evaluacion').then(function (r) {
      if (r.estado !== 200) return;
      var e = r.cuerpo;
      var v = $('veredicto');
      v.textContent = (e.veredicto === 'pasa' ? '✓ ' : '✗ ') + e.cuenta.pasan + ' pasan · ' + e.cuenta.fallan + ' fallan · ' + e.cuenta.no_aplican + ' no aplican' + (e.completa ? '' : ' (llamada en curso)');
      v.className = 'veredicto ' + e.veredicto;
      $('evaluacion').innerHTML = e.checks.map(function (c) {
        var icono = c.resultado === 'pasa' ? '✓' : c.resultado === 'falla' ? '✗' : '–';
        var det = c.resultado === 'no_aplica' ? (c.detalle || 'No aplica todavía.') : 'Esperado: ' + JSON.stringify(c.esperado) + ' · obtenido: ' + JSON.stringify(c.obtenido) + (c.detalle ? ' · ' + c.detalle : '');
        return '<li class="' + c.resultado + '"><span class="i" aria-hidden="true">' + icono + '</span><span>' + esc(c.nombre) + '<span class="sr-only"> · ' + esc(c.resultado.replace('_', ' ')) + '</span><span class="det">' + esc(det) + '</span></span></li>';
      }).join('');
    });
  }

  function mostrar(conv, nuevos) {
    estado.conv = conv;
    $('conv-id').hidden = false;
    $('conv-id').textContent = conv.id;
    pintarTurnos(conv, nuevos);
    pintarFicha(conv);
    pintarResumen(conv);
    pintarEvaluacion();
    ocupado(false);
    if (conv.estado === 'finalizada') mensaje('La llamada terminó: ' + conv.motivo_cierre + '. Revisa el resumen y la evaluación.', 'bien');
  }

  function iniciar(ev) {
    ev.preventDefault();
    var cargarCatalogo = estado.catalogo ? Promise.resolve() : pedir('GET', '/api/catalogo').then(function (r) { if (r.estado === 200) { estado.catalogo = r.cuerpo; pintarCatalogo(); } });
    cargarCatalogo.then(function () {
      if (!estado.catalogo) { mensaje('Falta el código de clase o no coincide.', 'mal'); return; }
      var cuerpo = { modo: document.querySelector('input[name=modo]:checked').value, perfil: $('perfil').value, cliente: $('cliente').value };
      if ($('hoy').value) cuerpo.hoy = $('hoy').value;
      if ($('etiqueta').value.trim()) cuerpo.etiqueta = $('etiqueta').value.trim();
      ocupado(true);
      mensaje('Llamando…');
      return pedir('POST', '/api/conversaciones', cuerpo).then(function (r) {
        if (r.estado !== 201) { ocupado(false); mensaje(textoError(r), 'mal'); return; }
        mostrar(r.cuerpo.conversacion, r.cuerpo.conversacion.turnos);
        mensaje(r.cuerpo.conversacion.perfil === 'persona' ? 'Tú eres el cliente: escribe tu respuesta.' : 'Pulsa «Que hable el cliente simulado» o escribe tú la respuesta.');
        listar();
      });
    });
  }

  function turno(cuerpo) {
    if (!estado.conv) return;
    ocupado(true);
    mensaje(estado.conv.modo === 'ia' ? 'Pensando (IA)…' : 'Enviando…');
    pedir('POST', '/api/conversaciones/' + encodeURIComponent(estado.conv.id) + '/turnos', cuerpo).then(function (r) {
      if (r.estado !== 201) { ocupado(false); mensaje(textoError(r), 'mal'); return; }
      mensaje('');
      mostrar(r.cuerpo.conversacion, r.cuerpo.nuevos_turnos);
      if (r.cuerpo.conversacion.estado !== 'finalizada') $('texto').focus();
      else listar(); // la lista se actualiza al crear y al terminar, no en cada turno (cuida el límite de peticiones)
    });
  }

  // ─── Dictado (opcional: la página funciona igual sin él) ───
  function prepararDictado() {
    var Reconocer = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Reconocer) return;
    $('dictar').hidden = false;
    $('nota-voz').hidden = false;
    $('dictar').addEventListener('click', function () {
      var r = new Reconocer();
      r.lang = 'es-CO';
      r.interimResults = false;
      $('dictar').textContent = 'Escuchando…';
      r.onresult = function (e) { $('texto').value = e.results[0][0].transcript; };
      r.onend = function () { $('dictar').textContent = 'Dictar'; };
      r.onerror = function () { $('dictar').textContent = 'Dictar'; mensaje('El dictado no está disponible en este navegador o no tiene permiso.', 'mal'); };
      r.start();
    });
  }

  // ─── Consola de API ───
  function ejemplo(nombre) {
    var id = estado.conv ? estado.conv.id : 'CV-XXXXXXXXXX';
    var ej = {
      salud: ['GET', '/api/salud', ''],
      catalogo: ['GET', '/api/catalogo', ''],
      crear: ['POST', '/api/conversaciones', JSON.stringify({ modo: 'guion', perfil: 'paga', cliente: 'C-01', etiqueta: 'consola' }, null, 2)],
      avanzar: ['POST', '/api/conversaciones/' + id + '/turnos', JSON.stringify({ avanzar: true }, null, 2)],
      turno: ['POST', '/api/conversaciones/' + id + '/turnos', JSON.stringify({ texto: 'Sí, con ella.' }, null, 2)],
      detalle: ['GET', '/api/conversaciones/' + id, ''],
      evaluacion: ['GET', '/api/conversaciones/' + id + '/evaluacion', ''],
      listar: ['GET', '/api/conversaciones?pagina=1&por_pagina=5', ''],
    }[nombre];
    $('c-metodo').value = ej[0]; $('c-ruta').value = ej[1]; $('c-cuerpo').value = ej[2];
    $('c-ruta').focus();
  }
  function enviarConsola(ev) {
    ev.preventDefault();
    var metodo = $('c-metodo').value, ruta = $('c-ruta').value.trim(), cuerpo = $('c-cuerpo').value;
    if (ruta.charAt(0) !== '/') { $('c-estado').textContent = 'La ruta empieza con /api/…'; $('c-estado').className = 'respuesta-estado err'; return; }
    var t0 = Date.now();
    $('c-enviar').disabled = true;
    pedir(metodo, ruta, metodo === 'GET' ? null : cuerpo).then(function (r) {
      $('c-enviar').disabled = false;
      var cab = Object.keys(r.cabeceras || {}).map(function (k) { return k + ': ' + r.cabeceras[k]; }).join(' · ');
      $('c-estado').textContent = metodo + ' ' + ruta + ' → ' + r.estado + ' · ' + (Date.now() - t0) + ' ms' + (cab ? ' · ' + cab : '');
      $('c-estado').className = 'respuesta-estado ' + (r.estado >= 200 && r.estado < 300 ? 'ok' : 'err');
      $('c-respuesta').textContent = typeof r.cuerpo === 'string' ? r.cuerpo : JSON.stringify(r.cuerpo, null, 2);
      if (metodo !== 'GET') listar();
    });
  }

  // ─── Historial ───
  function listar() {
    pedir('GET', '/api/conversaciones?pagina=' + estado.pagina + '&por_pagina=8').then(function (r) {
      if (r.estado !== 200) return;
      var l = r.cuerpo;
      if (estado.pagina > l.paginas) { estado.pagina = l.paginas; }
      $('historial').innerHTML = l.conversaciones.map(function (c) {
        return '<tr><td data-k="Id"><code>' + esc(c.id) + '</code></td><td data-k="Cliente">' + esc(c.cliente.nombre) + '</td><td data-k="Perfil">' + esc(c.perfil) + '</td><td data-k="Modo">' + esc(c.modo) + '</td><td data-k="Estado">' + esc(c.estado) + '</td><td data-k="Turnos">' + esc(c.turnos) + '</td><td><button type="button" data-abrir="' + esc(c.id) + '">Abrir</button></td></tr>';
      }).join('') || '<tr><td colspan="7" class="nota">Todavía no hay llamadas.</td></tr>';
      $('pag-info').textContent = 'Página ' + l.pagina + ' de ' + l.paginas + ' · ' + l.total + ' llamadas';
      $('pag-ant').disabled = l.pagina <= 1;
      $('pag-sig').disabled = l.pagina >= l.paginas;
    });
  }
  function abrir(id) {
    pedir('GET', '/api/conversaciones/' + encodeURIComponent(id)).then(function (r) {
      if (r.estado !== 200) { mensaje(textoError(r), 'mal'); return; }
      mostrar(r.cuerpo, null);
      $('t-conv').scrollIntoView({ block: 'start' });
    });
  }

  // ─── Eventos ───
  $('form-nueva').addEventListener('submit', iniciar);
  $('cliente').addEventListener('change', detalleCliente);
  $('perfil').addEventListener('change', detallePerfil);
  $('avanzar').addEventListener('click', function () { turno({ avanzar: true }); });
  $('form-turno').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var t = $('texto').value.trim();
    if (!t) { mensaje('Escribe lo que dice el cliente.', 'mal'); return; }
    $('texto').value = '';
    turno({ texto: t });
  });
  $('texto').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); $('form-turno').requestSubmit(); } });
  document.querySelectorAll('[data-ejemplo]').forEach(function (b) { b.addEventListener('click', function () { ejemplo(b.getAttribute('data-ejemplo')); }); });
  $('form-consola').addEventListener('submit', enviarConsola);
  $('refrescar').addEventListener('click', listar);
  $('pag-ant').addEventListener('click', function () { estado.pagina = Math.max(1, estado.pagina - 1); listar(); });
  $('pag-sig').addEventListener('click', function () { estado.pagina += 1; listar(); });
  $('historial').addEventListener('click', function (ev) { var b = ev.target.closest('[data-abrir]'); if (b) abrir(b.getAttribute('data-abrir')); });
  $('leer').addEventListener('change', function () { if (!window.speechSynthesis) { mensaje('Este navegador no puede leer en voz alta.', 'mal'); $('leer').checked = false; } });
  prepararDictado();
  arrancar();
})();
