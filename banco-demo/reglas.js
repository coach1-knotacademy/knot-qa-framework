// Reglas de negocio del Banco Demo. Las usan el servidor y las pruebas.

/** 4x1000: impuesto de 4 pesos por cada 1.000 transferidos, en pesos enteros. */
function calcularGmf(monto) {
  return Math.round((monto * 4) / 1000); // <-- LÍNEA DEL LAB: cambia round por floor
}

const MONTO_MINIMO = 1000;
const MONTO_MAXIMO = 2000000;

/** Devuelve el mensaje de error de la transferencia, o null si es válida. */
function validarTransferencia({ origen, destino, monto, saldo }) {
  if (!/^\d{10}$/.test(String(destino ?? ''))) return 'La cuenta destino debe tener 10 dígitos';
  if (String(destino) === String(origen)) return 'La cuenta destino debe ser diferente a la de origen';
  if (!Number.isInteger(monto) || monto <= 0) return 'El monto debe ser un número entero positivo';
  if (monto <= MONTO_MINIMO) return 'El monto mínimo es $1.000';
  if (monto > MONTO_MAXIMO) return 'El monto máximo por transferencia es $2.000.000';
  if (monto + calcularGmf(monto) > saldo) return 'Saldo insuficiente';
  return null;
}

// ---------- Recargas a celular (S5) ----------
// Como en una billetera digital real: operadores, montos, un código extra para montos altos y un límite diario.
const OPERADORES = ['Claro', 'Movistar', 'Tigo', 'WOM'];
const RECARGA_MINIMA = 1000;
const RECARGA_MAXIMA = 100000;
/** Desde este monto (sin incluirlo) el banco pide un código de seguridad adicional. */
const RECARGA_CON_CODIGO = 50000;
const LIMITE_DIARIO_RECARGAS = 200000;
/**
 * Números "mágicos" del ambiente de pruebas, como las tarjetas de prueba de una pasarela de pagos:
 * con ellos el operador simulado responde siempre lo mismo y se pueden probar los casos difíciles.
 */
const NUMEROS_SANDBOX = { operadorCaido: '3000000504' };

/** Devuelve el mensaje de error de la recarga, o null si es válida. */
function validarRecarga({ operador, numero, monto, saldo, recargadoHoy = 0 }) {
  if (!OPERADORES.includes(operador)) return 'Elige un operador';
  if (!/^3\d{9}$/.test(String(numero ?? ''))) return 'El celular debe tener 10 dígitos y empezar por 3';
  if (!Number.isInteger(monto) || monto <= 0) return 'El monto debe ser un número entero positivo';
  if (monto < RECARGA_MINIMA) return 'La recarga mínima es $1.000';
  if (monto > RECARGA_MAXIMA) return 'La recarga máxima es $100.000';
  if (recargadoHoy + monto > LIMITE_DIARIO_RECARGAS) return 'Superaste el límite diario de recargas ($200.000)';
  if (monto > saldo) return 'Saldo insuficiente';
  return null;
}

/**
 * Aplica la recarga sobre la sesión (todo vive en memoria). Lo usan el servidor y la versión en línea.
 * El operador simulado responde según el número: con NUMEROS_SANDBOX.operadorCaido no contesta.
 */
function hacerRecarga(sesion, { operador, numero, monto }, comprobante) {
  const ahorros = sesion.cuentas[0];
  ahorros.saldo -= monto;
  if (numero === NUMEROS_SANDBOX.operadorCaido) {
    return { estado: 504, demora: 1500, datos: { error: 'El operador no responde. Intenta más tarde.' } };
  }
  sesion.recargadoHoy = (sesion.recargadoHoy || 0) + monto;
  return { estado: 201, demora: 400, datos: { comprobante, operador, numero, monto, saldo: ahorros.saldo } };
}

module.exports = {
  hacerRecarga,
  calcularGmf, validarTransferencia, MONTO_MINIMO, MONTO_MAXIMO,
  OPERADORES, RECARGA_MINIMA, RECARGA_MAXIMA, RECARGA_CON_CODIGO, LIMITE_DIARIO_RECARGAS, NUMEROS_SANDBOX, validarRecarga,
};

// ───────────── Reglas nuevas (proyecto Gherkin, dic.) · SOLO AGREGADAS ─────────────
// Nada de lo de arriba cambia: ningún mensaje, monto ni bug sembrado. Todo lo nuevo vive en la sesión
// (o en el desafío del código), como recargadoHoy, para que ninguna prueba le cambie el día a otra.

// (a) Bloqueo tras 3 códigos fallidos. Cuenta por desafío: los intentos 1 y 2 siguen diciendo «Código incorrecto».
const INTENTOS_DEL_CODIGO = 3;
const MENSAJE_CODIGO_BLOQUEADO = 'Superaste los 3 intentos con el código. Por seguridad lo bloqueamos: inicia sesión de nuevo para recibir uno nuevo';

/** Revisa el código del ingreso. Devuelve null si es correcto, o la respuesta de rechazo (y cuenta el intento fallido). */
function revisarCodigoDeIngreso(desafio, codigo) {
  if (desafio.bloqueado) return { estado: 423, datos: { error: MENSAJE_CODIGO_BLOQUEADO } };
  if (desafio.codigo === String(codigo)) return null;
  desafio.fallidos = (desafio.fallidos || 0) + 1;
  if (desafio.fallidos >= INTENTOS_DEL_CODIGO) {
    desafio.bloqueado = true;
    return { estado: 423, datos: { error: MENSAJE_CODIGO_BLOQUEADO } };
  }
  return { estado: 401, datos: { error: 'Código incorrecto' } };
}

// El reloj de pruebas: cada sesión tiene el suyo y arranca a las 10:00 a. m. Nunca se lee la hora del computador,
// así una prueba da lo mismo a las 9 de la mañana que a las 9 de la noche. Se mueve con POST /api/pruebas/reloj.
const HORA_INICIAL_DEL_RELOJ = 10 * 60;
const minutosDelReloj = (sesion) => (Number.isInteger(sesion.reloj) ? sesion.reloj : HORA_INICIAL_DEL_RELOJ);
/** 1230 → «8:30 p. m.» (la hora del día del reloj de pruebas). */
function horaLegible(minutos) {
  const delDia = ((minutos % 1440) + 1440) % 1440;
  const h = Math.floor(delDia / 60);
  const m = String(delDia % 60).padStart(2, '0');
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
/** Pone la hora del día ({ hora: '20:15' }) o hace pasar minutos ({ minutos: 30 }). Devuelve un error o null. */
function moverReloj(sesion, { hora, minutos } = {}) {
  const ahora = minutosDelReloj(sesion);
  if (hora !== undefined) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora));
    if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return 'La hora va de 00:00 a 23:59';
    sesion.reloj = Math.floor(ahora / 1440) * 1440 + Number(m[1]) * 60 + Number(m[2]);
    return null;
  }
  if (!Number.isInteger(minutos) || minutos < 0) return 'Los minutos deben ser un número entero positivo';
  sesion.reloj = ahora + minutos;
  return null;
}

// (b) Tope diario de transferencias: $1.500.000 en total por día (lo que tiene Ahorros al empezar).
// Ninguna transferencia sola cambia de resultado: el tope solo se alcanza sumando varias. Como el límite
// de recargas, es «más de»: llegar justo a $1.500.000 pasa.
const TOPE_DIARIO_TRANSFERENCIAS = 1500000;
const MENSAJE_TOPE_DIARIO = 'Superaste el tope diario de transferencias ($1.500.000)';
function transferidoHoy(sesion) {
  const dia = Math.floor(minutosDelReloj(sesion) / 1440);
  return sesion.transferido && sesion.transferido.dia === dia ? sesion.transferido.total : 0;
}

// (c) Beneficiario nuevo: una cuenta inscrita (POST /api/beneficiarios) recibe transferencias 30 minutos después.
// Las cuentas que no se inscriben siguen como antes (así ninguna prueba de transferencias cambia).
const ESPERA_BENEFICIARIO_MINUTOS = 30;
const MENSAJE_BENEFICIARIO_INSCRITO = 'Beneficiario inscrito: podrás transferirle en 30 minutos';
const MENSAJE_BENEFICIARIO_EN_ESPERA = 'Beneficiario nuevo: podrás transferirle 30 minutos después de inscribirlo';
function inscribirBeneficiario(sesion, { cuenta } = {}) {
  if (!/^\d{10}$/.test(String(cuenta ?? ''))) return { estado: 400, datos: { error: 'La cuenta del beneficiario debe tener 10 dígitos' } };
  if (sesion.cuentas.some((c) => c.numero === String(cuenta))) return { estado: 400, datos: { error: 'No puedes inscribir una cuenta tuya como beneficiario' } };
  sesion.beneficiarios = sesion.beneficiarios || {};
  if (sesion.beneficiarios[cuenta] !== undefined) return { estado: 400, datos: { error: 'Esa cuenta ya está inscrita' } };
  const ahora = minutosDelReloj(sesion);
  sesion.beneficiarios[cuenta] = ahora;
  return { estado: 201, datos: { cuenta: String(cuenta), habilitadaDesde: horaLegible(ahora + ESPERA_BENEFICIARIO_MINUTOS), mensaje: MENSAJE_BENEFICIARIO_INSCRITO } };
}

// (d) Hora de corte: desde las 8:00 p. m. (del reloj de pruebas) la transferencia sale hoy de la cuenta
// y le llega al destino el siguiente día hábil. No es un rechazo: el comprobante sale con «programada».
const HORA_DE_CORTE = 20 * 60;
const MENSAJE_HORA_DE_CORTE = 'Pasó la hora de corte (8:00 p. m.): la transferencia se aplica el siguiente día hábil';

/**
 * Las reglas nuevas de la transferencia. Se llama DESPUÉS de validarTransferencia (que no cambia):
 * así cada mensaje de antes sigue saliendo primero. Devuelve el mensaje de error o null.
 */
function validarReglasNuevasDeTransferencia(sesion, { destino, monto }) {
  const inscrita = (sesion.beneficiarios || {})[destino];
  if (inscrita !== undefined && minutosDelReloj(sesion) - inscrita < ESPERA_BENEFICIARIO_MINUTOS) return MENSAJE_BENEFICIARIO_EN_ESPERA;
  if (transferidoHoy(sesion) + monto > TOPE_DIARIO_TRANSFERENCIAS) return MENSAJE_TOPE_DIARIO;
  return null;
}

/** Suma la transferencia al día y dice si quedó programada. Fuera del corte devuelve {}: la respuesta queda igual que antes. */
function registrarTransferencia(sesion, monto) {
  const ahora = minutosDelReloj(sesion);
  sesion.transferido = { dia: Math.floor(ahora / 1440), total: transferidoHoy(sesion) + monto };
  return ahora % 1440 >= HORA_DE_CORTE ? { programada: true, mensaje: MENSAJE_HORA_DE_CORTE } : {};
}

// (e) Firma con tarjeta de coordenadas (S9, dic.). Muchos bancos firman las transferencias altas con una tarjeta:
// una tabla fija de valores (A1 … H8). El BANCO elige qué coordenada pide en cada transferencia; el cliente escribe
// el valor que su tarjeta tiene en esa casilla. Es OPT-IN: solo la usa la sesión que la activa (POST /api/pruebas/firma),
// así ninguna transferencia de antes cambia («hoy ya transfirió», el tope diario y la hora de corte siguen igual).
const COLUMNAS_TARJETA = 'ABCDEFGH';
const FILAS_TARJETA = 8;
const UMBRAL_FIRMA = 200000; // es «más de», como el código de las recargas: $200.000 justos no piden firma
const INTENTOS_DE_FIRMA = 3;
const MENSAJE_COORDENADA_INCORRECTA = 'Coordenada incorrecta';
const MENSAJE_FORMATO_COORDENADA = 'El valor de la coordenada tiene 3 dígitos';
const MENSAJE_TARJETA_BLOQUEADA = 'Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención';
const MENSAJE_SIN_FIRMA_PENDIENTE = 'No hay una transferencia esperando la firma';

/** La tarjeta de pruebas: 64 valores fijos de 3 dígitos, todos distintos (37 y 900 no tienen divisores comunes). */
function tarjetaDeCoordenadas() {
  const tarjeta = {};
  for (let c = 0; c < COLUMNAS_TARJETA.length; c++) {
    for (let f = 1; f <= FILAS_TARJETA; f++) {
      const i = c * FILAS_TARJETA + (f - 1);
      tarjeta[COLUMNAS_TARJETA[c] + f] = String(((i * 37 + 113) % 900) + 100);
    }
  }
  return tarjeta;
}

/** El ambiente de pruebas activa la firma para esta sesión (como el buzón de SMS o el reloj de pruebas). */
function activarFirma(sesion) {
  sesion.firma = { activa: true, fallidos: 0, bloqueada: false, pendiente: null };
  return { estado: 200, datos: { firma: 'tarjeta de coordenadas', pideFirmaDesde: UMBRAL_FIRMA + 1 } };
}

/**
 * Se llama en la transferencia DESPUÉS de todas las validaciones y ANTES de descontar.
 * Devuelve null si no hace falta firma (sesión sin tarjeta, o monto de $200.000 o menos), o la respuesta:
 * 202 con la coordenada que eligió el banco, o 423 si la tarjeta ya está bloqueada. aleatorio(): un número de 0 a 1.
 */
function pedirFirma(sesion, transferencia, aleatorio) {
  const firma = sesion.firma;
  if (!firma || !firma.activa || transferencia.monto <= UMBRAL_FIRMA) return null;
  if (firma.bloqueada) return { estado: 423, datos: { error: MENSAJE_TARJETA_BLOQUEADA } };
  const total = COLUMNAS_TARJETA.length * FILAS_TARJETA;
  const i = Math.min(total - 1, Math.floor(aleatorio() * total));
  const coordenada = COLUMNAS_TARJETA[Math.floor(i / FILAS_TARJETA)] + ((i % FILAS_TARJETA) + 1);
  const idFirma = String(Math.floor(100000 + aleatorio() * 900000));
  firma.pendiente = { idFirma, coordenada, transferencia };
  return { estado: 202, datos: { idFirma, coordenada, requiereFirma: true } };
}

/**
 * Revisa el valor que escribió el cliente. Devuelve { rechazo } (y cuenta el intento si el formato es válido)
 * o { transferencia } para hacerla. El formato inválido no cuenta como intento. Al tercer valor equivocado,
 * la tarjeta queda bloqueada para la sesión: ni el valor correcto la desbloquea.
 */
function revisarFirma(sesion, { idFirma, valor } = {}) {
  const firma = sesion.firma;
  const pendiente = firma && firma.pendiente;
  if (!pendiente || pendiente.idFirma !== String(idFirma)) return { rechazo: { estado: 400, datos: { error: MENSAJE_SIN_FIRMA_PENDIENTE } } };
  if (firma.bloqueada) return { rechazo: { estado: 423, datos: { error: MENSAJE_TARJETA_BLOQUEADA } } };
  if (!/^\d{3}$/.test(String(valor ?? ''))) return { rechazo: { estado: 400, datos: { error: MENSAJE_FORMATO_COORDENADA } } };
  if (tarjetaDeCoordenadas()[pendiente.coordenada] === String(valor)) {
    firma.fallidos = 0;
    firma.pendiente = null;
    return { transferencia: pendiente.transferencia };
  }
  firma.fallidos += 1;
  if (firma.fallidos >= INTENTOS_DE_FIRMA) {
    firma.bloqueada = true;
    return { rechazo: { estado: 423, datos: { error: MENSAJE_TARJETA_BLOQUEADA } } };
  }
  return { rechazo: { estado: 401, datos: { error: MENSAJE_COORDENADA_INCORRECTA } } };
}

Object.assign(module.exports, {
  COLUMNAS_TARJETA, FILAS_TARJETA, UMBRAL_FIRMA, INTENTOS_DE_FIRMA, MENSAJE_COORDENADA_INCORRECTA, MENSAJE_FORMATO_COORDENADA,
  MENSAJE_TARJETA_BLOQUEADA, MENSAJE_SIN_FIRMA_PENDIENTE, tarjetaDeCoordenadas, activarFirma, pedirFirma, revisarFirma,
});

Object.assign(module.exports, {
  INTENTOS_DEL_CODIGO, MENSAJE_CODIGO_BLOQUEADO, revisarCodigoDeIngreso,
  HORA_INICIAL_DEL_RELOJ, minutosDelReloj, horaLegible, moverReloj,
  TOPE_DIARIO_TRANSFERENCIAS, MENSAJE_TOPE_DIARIO, transferidoHoy,
  ESPERA_BENEFICIARIO_MINUTOS, MENSAJE_BENEFICIARIO_INSCRITO, MENSAJE_BENEFICIARIO_EN_ESPERA, inscribirBeneficiario,
  HORA_DE_CORTE, MENSAJE_HORA_DE_CORTE, validarReglasNuevasDeTransferencia, registrarTransferencia,
});
