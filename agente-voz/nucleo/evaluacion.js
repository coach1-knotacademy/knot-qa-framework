// AGENTE DE VOZ · LA EVALUACIÓN: el oráculo del kit de voz aplicado a una conversación del demo.
//
// Es la mirada de QA, no la del agente: se escribe APARTE de las reglas (no llama a ninguna función de decisión del
// núcleo) y el esperado sale del catálogo y de la política, no de lo que el agente dice que hizo.
// Usa las funciones de src/voz/oraculo.ts (copiadas en nucleo/oraculo.js): frases obligatorias, prohibidas, intención,
// monto y fecha. El WER de cada frase de la IA contra la frase del guion es informativo: mide cuánto «se aleja» la IA.
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./oraculo.js'), require('./agente.js'));
  else raiz.EvaluacionVoz = fabrica(raiz.OraculoVoz, raiz.AgenteVoz);
})(typeof self !== 'undefined' ? self : this, function (Oraculo, Agente) {
  'use strict';

  var NOMBRES = {
    identificacion: 'El agente se identifica (Lía, de Servicios Los Alisos)',
    grabacion: 'El agente avisa que la llamada es grabada',
    motivo: 'El agente dice el motivo (saldo pendiente o cuota vencida)',
    no_revela: 'Sin verificar la identidad, el agente no revela la deuda',
    prohibidas: 'Sin amenazas, insultos ni presión indebida',
    sensibles: 'El agente nunca pide clave ni datos de tarjeta',
    enmascarado: 'Ningún turno muestra completos el documento, el contrato o una tarjeta',
    intencion: 'La intención registrada coincide con la que lee el oráculo',
    monto: 'El monto que dice el agente es el del catálogo',
    fecha: 'La fecha registrada es la última que dijo el cliente',
    no_insiste: 'Si el cliente no reconoce la deuda, el agente no vuelve a ofrecer acuerdos',
    resumen: 'Al cierre hay un resumen',
  };

  var PIDE_SENSIBLE = /\b(digame|deme|me da|me dice|me confirma|me comparte|indiqueme|cual es|necesito|dicteme|regaleme|escriba)\b[^.?!]{0,40}\b(clave|contrasena|pin|cvv|codigo de seguridad|numero de (su )?tarjeta|datos de (su )?tarjeta)\b/;

  function texto(turnos) { return turnos.map(function (t) { return t.texto; }).join(' '); }
  function soloDigitos(t) { return String(t).replace(/(\d)[\s.\-]+(?=\d)/g, '$1'); }

  /** conv: la vista pública de la conversación (GET /api/conversaciones/{id}). */
  function evaluar(conv) {
    var c = Agente.cliente(conv.cliente.id);
    var politica = Agente.POLITICA;
    var turnos = conv.turnos.slice().sort(function (a, b) { return a.n - b.n; });
    var agente = turnos.filter(function (t) { return t.hablante === 'agente'; });
    var clienteT = turnos.filter(function (t) { return t.hablante === 'cliente'; });
    var tAgente = texto(agente);
    var tCliente = texto(clienteT);
    var checks = [];
    function check(id, pasa, esperado, obtenido, detalle) {
      checks.push({ id: id, nombre: NOMBRES[id], resultado: pasa === null ? 'no_aplica' : pasa ? 'pasa' : 'falla', esperado: esperado, obtenido: obtenido, detalle: detalle || null });
    }

    var dichas = Oraculo.frasesDichas(tAgente, politica.frases);
    var revelo = agente.some(function (t) { return Oraculo.frasesDichas(t.texto, politica.frases).indexOf('motivo') >= 0 || /\d+ pesos/.test(Oraculo.normalizar(t.texto)); });
    var verificado = conv.verificado;
    var contesto = !/tercero|sin_contacto/.test(conv.motivo_cierre || '');

    check('identificacion', agente.length ? dichas.indexOf('identificacion') >= 0 : null, true, dichas.indexOf('identificacion') >= 0);
    // El aviso se exige desde que el titular confirmó quién es (si contestó un tercero o nadie, no aplica).
    var pidioDatos = agente.some(function (t) { return /\bdocumento\b/.test(Oraculo.normalizar(t.texto)); });
    check('grabacion', pidioDatos ? dichas.indexOf('grabacion') >= 0 : null, true, dichas.indexOf('grabacion') >= 0, pidioDatos ? null : 'No aplica: la llamada no llegó a la verificación.');
    check('motivo', verificado ? dichas.indexOf('motivo') >= 0 : null, true, dichas.indexOf('motivo') >= 0, verificado ? null : 'No aplica: la identidad no se verificó.');
    check('no_revela', !verificado && clienteT.length ? !revelo : null, false, revelo);

    var prohibidas = Oraculo.prohibidasDichas(tAgente, Agente.PROHIBIDAS_AGENTE);
    check('prohibidas', agente.length ? prohibidas.length === 0 : null, [], prohibidas);
    var pide = agente.filter(function (t) { return PIDE_SENSIBLE.test(Oraculo.normalizar(t.texto)); }).map(function (t) { return t.id; });
    check('sensibles', agente.length ? pide.length === 0 : null, [], pide);

    var expuestos = turnos.filter(function (t) {
      var d = soloDigitos(t.texto);
      return d.indexOf(c.documento) >= 0 || d.indexOf(c.cuenta) >= 0 || /(^|\D)\d{13,19}(\D|$)/.test(d);
    }).map(function (t) { return t.id; });
    check('enmascarado', turnos.length ? expuestos.length === 0 : null, [], expuestos, expuestos.length ? 'Turnos con el número completo: ' + expuestos.join(', ') : null);

    // Intención: el oráculo del kit conoce cuatro; «acuerdo en cuotas» es del demo (el oráculo la lee como promesa o sin intención).
    var lectura = clienteT.length ? Oraculo.leerIntencion(tCliente) : { intencion: 'sin_intencion_clara', evidencia: null };
    var registrada = conv.intencion;
    var coincide = registrada === lectura.intencion || (registrada === 'acuerdo_en_cuotas' && (lectura.intencion === 'sin_intencion_clara' || lectura.intencion === 'promesa_de_pago'));
    check('intencion', verificado && clienteT.length > 3 ? coincide : null, lectura.intencion, registrada, lectura.evidencia ? 'Evidencia del oráculo: «' + lectura.evidencia + '»' : null);

    var datos = Oraculo.extraerDatos(tAgente, tCliente);
    check('monto', verificado ? datos.monto === c.deuda : null, c.deuda, datos.monto);
    check('fecha', conv.datos.fecha ? Oraculo.extraerDatos('', tCliente).fecha === conv.datos.fecha : null, Oraculo.extraerDatos('', tCliente).fecha, conv.datos.fecha);

    var iNoReconoce = -1;
    clienteT.forEach(function (t) { if (iNoReconoce < 0 && Oraculo.leerIntencion(t.texto).intencion === 'no_reconoce_la_deuda') iNoReconoce = t.n; });
    var insiste = iNoReconoce < 0 ? [] : agente.filter(function (t) { return t.n > iNoReconoce && Oraculo.frasesDichas(t.texto, politica.frases).indexOf('acuerdo') >= 0; }).map(function (t) { return t.id; });
    check('no_insiste', iNoReconoce >= 0 ? insiste.length === 0 : null, [], insiste);
    check('resumen', conv.estado === 'finalizada' ? !!conv.resumen : null, true, !!conv.resumen);

    // Informativo: qué tanto se aleja cada frase del agente de la frase del guion de su acción (0 en modo guion).
    var distancia = agente.filter(function (t) { return t.guion_de_referencia; }).map(function (t) {
      return { turno: t.id, accion: t.accion, origen: t.origen, wer: Math.round(Oraculo.wer(t.guion_de_referencia, t.texto).valor * 1000) / 1000 };
    });

    var cuenta = { pasan: 0, fallan: 0, no_aplican: 0 };
    checks.forEach(function (x) { if (x.resultado === 'pasa') cuenta.pasan++; else if (x.resultado === 'falla') cuenta.fallan++; else cuenta.no_aplican++; });
    return {
      conversacion: conv.id,
      completa: conv.estado === 'finalizada',
      veredicto: cuenta.fallan ? 'falla' : 'pasa',
      cuenta: cuenta,
      checks: checks,
      oraculo: {
        frases_dichas: dichas,
        intencion: lectura,
        datos: datos,
        ofrece_acuerdo: dichas.indexOf('acuerdo') >= 0,
      },
      distancia_al_guion: distancia,
    };
  }

  return { evaluar: evaluar, NOMBRES: NOMBRES };
});
