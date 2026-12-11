/*
 * Fondos de inversión (app de PRÁCTICA) · LAS REGLAS. Funciones puras: las usa la pantalla y se pueden probar solas.
 * Salen de los casos del equipo; lo que los casos no dicen es un SUPUESTO y está marcado (ver proyecto.json).
 */
(function (raiz) {
  var FONDOS = {
    // Supuesto: el 2% mensual del CP-104 es del Digital; el 7% del CP-105 es del Crecer (el de Roberto tiene más de $5.000.000).
    Digital: { tasaMensual: 0.02, minimo: 0, penalizacionAntesDe12: 0.20 },
    Crecer: { tasaMensual: 0.07, minimo: 5000000, penalizacionAntesDe12: 0.50 },
  };
  var RETENCION = 0.10; // la tabla del CP-106: siempre se retiene el 10% del saldo
  var PERMANENCIA_MINIMA = 12; // meses: antes de 12 hay penalización

  var MENSAJES = {
    sinFondo: 'Aún no cuentas con un Fondo, te contactaremos con un asesor',
    listaRestrictiva: 'No es posible iniciar sesión, por favor contactar con un asesor',
    credenciales: 'Usuario o clave incorrectos',
    minimo: function (fondo) { return 'El monto mínimo para el fondo ' + fondo + ' es de ' + pesos(FONDOS[fondo].minimo) + ', por favor seleccione otro fondo o contacte un asesor, gracias'; },
    abierto: function (fondo) { return 'Abriste tu fondo ' + fondo; },
  };

  /** $7.293.269: pesos sin decimales, con punto de miles. */
  function pesos(n) { return '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  /**
   * Un mes más: el saldo rinde la tasa del fondo (interés compuesto) y suma el aporte mensual.
   * Supuesto: se redondea al peso AL MOSTRAR, no cada mes (así da el $7.293.269 del CP-105; redondeando cada mes da $7.293.270).
   */
  function avanzarMes(fondo) {
    var t = FONDOS[fondo.tipo].tasaMensual;
    return Object.assign({}, fondo, {
      saldo: fondo.saldo * (1 + t) + (fondo.aporteMensual || 0),
      permanencia: fondo.permanencia + 1,
      mesesConsultados: (fondo.mesesConsultados || 0) + 1,
    });
  }

  /** Los rendimientos desde el importe inicial: lo que ganó (sin contar aportes) y la tasa. */
  function rendimientos(fondo) {
    var aportes = (fondo.aporteMensual || 0) * (fondo.mesesConsultados || 0);
    return { tasaMensual: FONDOS[fondo.tipo].tasaMensual, ganado: Math.round(fondo.saldo - fondo.importeInicial - aportes), saldo: Math.round(fondo.saldo) };
  }

  /** El simulador de retiro (tabla del CP-106): retención del 10% del saldo y, antes de 12 meses, un % del aporte mensual. */
  function simularRetiro(fondo) {
    var saldo = Math.round(fondo.saldo);
    var retencion = Math.round(saldo * RETENCION);
    var antes = fondo.permanencia < PERMANENCIA_MINIMA;
    var penalizacion = antes ? Math.round((fondo.aporteMensual || 0) * FONDOS[fondo.tipo].penalizacionAntesDe12) : 0;
    return { saldo: saldo, retencion: retencion, penalizacion: penalizacion, disponible: saldo - retencion - penalizacion, conRestriccion: antes };
  }

  /** Abrir un fondo en línea. Supuesto (CP-101 y CP-103): el primer fondo se abre con un asesor; en línea, solo quien ya tiene uno activo. */
  function revisarApertura(cliente, tipo, importe) {
    if (!cliente.fondos.length) return { ok: false, mensaje: MENSAJES.sinFondo };
    if (!FONDOS[tipo]) return { ok: false, mensaje: 'Elige un fondo' };
    if (!(importe > 0)) return { ok: false, mensaje: 'Escribe el importe' };
    if (importe < FONDOS[tipo].minimo) return { ok: false, mensaje: MENSAJES.minimo(tipo) };
    return { ok: true, mensaje: MENSAJES.abierto(tipo) };
  }

  var api = { FONDOS: FONDOS, RETENCION: RETENCION, PERMANENCIA_MINIMA: PERMANENCIA_MINIMA, MENSAJES: MENSAJES, pesos: pesos, avanzarMes: avanzarMes, rendimientos: rendimientos, simularRetiro: simularRetiro, revisarApertura: revisarApertura };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.ReglasFondos = api;
})(this);
