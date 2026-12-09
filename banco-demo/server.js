// Banco Demo: sistema de práctica para el bootcamp. Corre solo en tu computador y no usa internet.
// Tiene defectos a propósito, para practicar la caza de bugs. No los corrijas: las pruebas los esperan.
// Se inicia solo al correr las pruebas. Para explorarlo a mano: npm run demo
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { calcularGmf, validarTransferencia, validarRecarga, hacerRecarga, RECARGA_CON_CODIGO } = require('./reglas');
// Reglas nuevas (proyecto Gherkin): solo agregadas. Ver el final de reglas.js.
const { revisarCodigoDeIngreso, validarReglasNuevasDeTransferencia, registrarTransferencia, inscribirBeneficiario, moverReloj, minutosDelReloj, horaLegible } = require('./reglas');
// Regla nueva (e), S9: firma con tarjeta de coordenadas (opt-in por sesión).
const { activarFirma, pedirFirma, revisarFirma, tarjetaDeCoordenadas } = require('./reglas');
// Llaves y pagos programados (proyecto final): solo agregadas. Ver el final de reglas.js.
const { PERFILES, llavesDe, crearLlave, eliminarLlave, consultarLlave, MENSAJES_LLAVES, acreditarSiEsPropia, programarPago, cancelarPago, ejecutarPagosDelDia, programadosDe, hoyDelReloj } = require('./reglas');

const PUERTO = Number(process.env.PUERTO_DEMO || 4000);
// S6 · Con REDISENO=1, Recargas sale rediseñada para todos: "desarrollo publicó el rediseño".
// Las pruebas no se enteran de nada: si sus localizadores leen lo que ve el usuario, siguen en verde.
//   $env:REDISENO = '1'
//   npm.cmd run demo        (y en otra terminal: npm.cmd run recargas)
const REDISENO = process.env.REDISENO === '1';
const PUBLICO = path.join(__dirname, 'public');
const PAGINAS = {
  '/': 'login.html', '/otp': 'otp.html', '/inicio': 'inicio.html',
  '/transferir': 'transferir.html', '/recargas': 'recargas.html', '/buzon': 'buzon.html',
  '/estilos.css': 'estilos.css', '/comun.js': 'comun.js',
  // Llaves y pagos programados (proyecto final).
  '/llaves': 'llaves.html', '/enviar-llave': 'enviar-llave.html', '/programados': 'programados.html', '/pruebas': 'pruebas.html',
};
const USUARIOS = {
  ana: { clave: 'Clave123', nombre: 'Ana Pérez' },
  luis: { clave: 'Clave123', nombre: 'Luis Gómez' },
  bloqueado: { clave: 'Clave123', nombre: 'Usuario Bloqueado', bloqueado: true },
};

// Tabla de equivalencias de la migración a la versión 2 del servicio de cuentas.
const PRODUCTOS_V2 = { Ahorros: 'Ahorros', Corriente: 'Ahorros' };

// Todo vive en memoria: cada inicio de sesión arranca con sus propios saldos.
const desafios = new Map();
const sesiones = new Map();
const buzon = new Map();
const desafiosDeRecarga = new Map();

function responder(res, estado, cuerpo) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(cuerpo));
}

function leerJson(req) {
  return new Promise((resolve) => {
    let datos = '';
    req.on('data', (parte) => { datos += parte; });
    req.on('end', () => { try { resolve(JSON.parse(datos || '{}')); } catch { resolve(null); } });
  });
}

function enviarAlBuzon(usuario, codigo, mensaje) {
  buzon.set(usuario, [{ codigo, mensaje, fecha: new Date().toISOString() }, ...(buzon.get(usuario) || [])].slice(0, 5));
}

function sesionDe(req) {
  return sesiones.get((req.headers.authorization || '').replace('Bearer ', ''));
}

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/salud') return responder(res, 200, { estado: 'ok' });

  if (req.method === 'POST' && url.pathname === '/api/login') {
    const { usuario, clave } = (await leerJson(req)) || {};
    if (!usuario || !clave) return responder(res, 400, { error: 'Usuario y clave son obligatorios' });
    const datos = USUARIOS[String(usuario).toLowerCase()];
    if (!datos || datos.clave !== clave) return responder(res, 401, { error: 'Usuario o clave incorrectos' });
    if (datos.bloqueado && usuario === 'bloqueado') return responder(res, 423, { error: 'Tu usuario está bloqueado. Comunícate con la línea de atención' });
    const idDesafio = crypto.randomUUID();
    const codigo = String(crypto.randomInt(100000, 1000000));
    const clave_ = String(usuario).toLowerCase();
    desafios.set(idDesafio, { usuario: clave_, codigo });
    buzon.set(clave_, [{ codigo, mensaje: `Banco Demo: tu código de seguridad es ${codigo}`, fecha: new Date().toISOString() }, ...(buzon.get(clave_) || [])].slice(0, 5));
    return responder(res, 200, { idDesafio });
  }

  if (req.method === 'POST' && url.pathname === '/api/otp') {
    const { idDesafio, codigo } = (await leerJson(req)) || {};
    const desafio = desafios.get(idDesafio);
    if (!desafio) return responder(res, 401, { error: 'Código incorrecto' });
    // Regla nueva (a): al tercer código fallido, ese código queda bloqueado (los intentos 1 y 2 dicen lo mismo de siempre).
    const rechazo = revisarCodigoDeIngreso(desafio, codigo);
    if (rechazo) return responder(res, rechazo.estado, rechazo.datos);
    desafios.delete(idDesafio);
    const token = crypto.randomUUID();
    sesiones.set(token, {
      usuario: desafio.usuario,
      cuentas: [
        { numero: '1000000001', tipo: 'Ahorros', saldo: 1500000 },
        { numero: '1000000002', tipo: 'Corriente', saldo: 250000 },
      ],
    });
    return responder(res, 200, { token, nombre: USUARIOS[desafio.usuario].nombre });
  }

  if (req.method === 'GET' && url.pathname === '/api/buzon') {
    return responder(res, 200, buzon.get(url.searchParams.get('usuario')) || []);
  }

  const sesion = sesionDe(req);
  if (!sesion) return responder(res, 401, { error: 'Sesión no válida' });

  if (req.method === 'GET' && url.pathname === '/api/cuentas') {
    // Llaves: los pagos programados cuya fecha ya llegó (en el reloj de pruebas) se aplican antes de mostrar saldos.
    ejecutarPagosDelDia(sesion, () => crypto.randomInt(100000, 1000000));
    // Tarda a propósito, como un servicio real: sirve para aprender a esperar sin pausas fijas.
    return setTimeout(() => responder(res, 200, sesion.cuentas), 600);
  }

  if (req.method === 'GET' && url.pathname === '/api/v2/cuentas') {
    // Migración simulada (S3): el servicio nuevo entrega los mismos datos con otros nombres de campo.
    const cuentas = sesion.cuentas.map((c) => ({ id: c.numero, producto: PRODUCTOS_V2[c.tipo], saldoDisponible: c.saldo }));
    return responder(res, 200, { cuentas });
  }

  if (req.method === 'POST' && url.pathname === '/api/transferencias') {
    const { origen, destino, monto } = (await leerJson(req)) || {};
    const { estado, datos } = transferir(sesion, { origen, destino, monto }, true);
    return responder(res, estado, datos);
  }

  // Regla nueva (e): la firma de una transferencia que pidió coordenada. { idFirma, valor }.
  if (req.method === 'POST' && url.pathname === '/api/transferencias/firmar') {
    const { rechazo, transferencia } = revisarFirma(sesion, (await leerJson(req)) || {});
    if (rechazo) return responder(res, rechazo.estado, rechazo.datos);
    const { estado, datos } = transferir(sesion, transferencia, false);
    return responder(res, estado, datos);
  }

  // Ambiente de pruebas (e): esta sesión firma sus transferencias de más de $200.000 con tarjeta de coordenadas.
  if (req.method === 'POST' && url.pathname === '/api/pruebas/firma') {
    const { estado, datos } = activarFirma(sesion);
    return responder(res, estado, datos);
  }
  // Ambiente de pruebas (e): la tarjeta de coordenadas de práctica (como el buzón de SMS: el «archivo» del tester).
  if (req.method === 'GET' && url.pathname === '/api/pruebas/tarjeta') {
    return responder(res, 200, tarjetaDeCoordenadas());
  }

  // Regla nueva (c): inscribir un beneficiario. Se le puede transferir 30 minutos después (del reloj de pruebas).
  if (req.method === 'POST' && url.pathname === '/api/beneficiarios') {
    const { estado, datos } = inscribirBeneficiario(sesion, (await leerJson(req)) || {});
    return responder(res, estado, datos);
  }

  // Ambiente de pruebas: el reloj de la sesión, como el buzón de SMS. { hora: '20:15' } o { minutos: 30 }.
  if (req.method === 'POST' && url.pathname === '/api/pruebas/reloj') {
    const error = moverReloj(sesion, (await leerJson(req)) || {});
    if (error) return responder(res, 400, { error });
    return responder(res, 200, { hora: horaLegible(minutosDelReloj(sesion)) });
  }

  if (req.method === 'POST' && url.pathname === '/api/recargas') {
    const recarga = (await leerJson(req)) || {};
    const error = validarRecarga({ ...recarga, saldo: sesion.cuentas[0].saldo, recargadoHoy: sesion.recargadoHoy || 0 });
    if (error) return responder(res, 400, { error });
    if (recarga.monto > RECARGA_CON_CODIGO) {
      // Monto alto: como en las billeteras reales, se pide un código extra antes de recargar.
      const idDesafio = crypto.randomUUID();
      const codigo = String(crypto.randomInt(100000, 1000000));
      desafiosDeRecarga.set(idDesafio, { sesion, codigo, recarga });
      enviarAlBuzon(sesion.usuario, codigo, `Banco Demo: tu código para la recarga es ${codigo}`);
      return responder(res, 202, { idDesafio, requiereCodigo: true });
    }
    return recargar(res, sesion, recarga);
  }

  if (req.method === 'POST' && url.pathname === '/api/recargas/confirmar') {
    const { idDesafio, codigo } = (await leerJson(req)) || {};
    const desafio = desafiosDeRecarga.get(idDesafio);
    if (!desafio || desafio.sesion !== sesion || desafio.codigo !== String(codigo)) return responder(res, 401, { error: 'Código incorrecto' });
    desafiosDeRecarga.delete(idDesafio);
    return recargar(res, sesion, desafio.recarga);
  }

  // ── Llaves y pagos programados (proyecto final) ──
  const nombre = USUARIOS[sesion.usuario].nombre;
  if (req.method === 'GET' && url.pathname === '/api/llaves') {
    return responder(res, 200, { llaves: llavesDe(sesion), perfil: PERFILES[sesion.usuario] });
  }
  if (req.method === 'POST' && url.pathname === '/api/llaves') {
    const { estado, datos } = crearLlave(sesion, (await leerJson(req)) || {});
    return responder(res, estado, datos);
  }
  if (req.method === 'POST' && url.pathname === '/api/llaves/eliminar') {
    const { estado, datos } = eliminarLlave(sesion, (await leerJson(req)) || {});
    return responder(res, estado, datos);
  }
  if (req.method === 'POST' && url.pathname === '/api/llaves/consultar') {
    const { llave } = (await leerJson(req)) || {};
    if (!String(llave ?? '').trim()) return responder(res, 400, { error: MENSAJES_LLAVES.vacia });
    const destino = consultarLlave(sesion, llave, nombre);
    if (!destino) return responder(res, 404, { error: MENSAJES_LLAVES.noExiste });
    return responder(res, 200, { llave: destino.llave, nombre: destino.nombre, entidad: destino.entidad });
  }
  // Enviar a una llave: la llave lleva a una cuenta y desde ahí es la transferencia de siempre (mismas reglas, mismos bugs).
  if (req.method === 'POST' && url.pathname === '/api/llaves/enviar') {
    const { origen, llave, monto } = (await leerJson(req)) || {};
    if (!String(llave ?? '').trim()) return responder(res, 400, { error: MENSAJES_LLAVES.vacia });
    const destino = consultarLlave(sesion, llave, nombre);
    if (!destino) return responder(res, 404, { error: MENSAJES_LLAVES.noExiste });
    const { estado, datos } = transferir(sesion, { origen, destino: destino.cuenta, monto }, true);
    if (estado === 201) acreditarSiEsPropia(sesion, destino.cuenta, monto);
    return responder(res, estado, estado === 201 ? { ...datos, llave: destino.llave, destinatario: destino.nombre, entidad: destino.entidad } : datos);
  }
  if (req.method === 'GET' && url.pathname === '/api/programados') {
    ejecutarPagosDelDia(sesion, () => crypto.randomInt(100000, 1000000));
    return responder(res, 200, programadosDe(sesion));
  }
  if (req.method === 'POST' && url.pathname === '/api/programados') {
    sesion.ultimoPago = (sesion.ultimoPago || 0) + 1;
    const { estado, datos } = programarPago(sesion, (await leerJson(req)) || {}, nombre, sesion.ultimoPago);
    return responder(res, estado, datos);
  }
  if (req.method === 'POST' && url.pathname === '/api/programados/cancelar') {
    const { estado, datos } = cancelarPago(sesion, (await leerJson(req)) || {});
    return responder(res, estado, datos);
  }
  // Ambiente de pruebas: qué día y qué hora es en el reloj de la sesión (los pagos de ese día ya quedan aplicados).
  if (req.method === 'GET' && url.pathname === '/api/pruebas/reloj') {
    ejecutarPagosDelDia(sesion, () => crypto.randomInt(100000, 1000000));
    return responder(res, 200, hoyDelReloj(sesion));
  }

  return responder(res, 404, { error: 'No existe' });
}

/**
 * La transferencia, con todas sus reglas en orden: las de siempre, las nuevas (b) y (c), la firma (e) y la hora de corte (d).
 * conFirma: false cuando ya se firmó (POST /api/transferencias/firmar): las reglas se revisan otra vez, la firma no.
 */
function transferir(sesion, { origen, destino, monto }, conFirma) {
  const cuenta = sesion.cuentas.find((c) => c.numero === origen);
  if (!cuenta) return { estado: 400, datos: { error: 'La cuenta de origen no existe' } };
  const error = validarTransferencia({ origen, destino, monto, saldo: cuenta.saldo });
  if (error) return { estado: 400, datos: { error } };
  // Reglas nuevas (b) y (c), DESPUÉS de las de siempre: beneficiario en espera y tope diario.
  const nueva = validarReglasNuevasDeTransferencia(sesion, { destino: String(destino), monto });
  if (nueva) return { estado: 400, datos: { error: nueva } };
  // Regla nueva (e): si la sesión firma con tarjeta y el monto pasa de $200.000, el banco pide una coordenada.
  if (conFirma) {
    const firma = pedirFirma(sesion, { origen, destino, monto }, Math.random);
    if (firma) return firma;
  }
  const gmf = calcularGmf(monto);
  cuenta.saldo -= cuenta.tipo === 'Corriente' ? monto : monto + gmf;
  // Regla nueva (d): pasada la hora de corte agrega «programada» y su mensaje; antes del corte la respuesta es la de siempre.
  const corte = registrarTransferencia(sesion, monto);
  return { estado: 201, datos: { comprobante: crypto.randomInt(100000, 1000000), monto, gmf, total: monto + gmf, saldo: cuenta.saldo, ...corte } };
}

function recargar(res, sesion, recarga) {
  const { estado, demora, datos } = hacerRecarga(sesion, recarga, crypto.randomInt(100000, 1000000));
  setTimeout(() => responder(res, estado, datos), demora);
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  const archivo = PAGINAS[url.pathname];
  if (!archivo) { res.writeHead(404); return res.end('No existe'); }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] });
  if (REDISENO && archivo === 'recargas.html') {
    return res.end(fs.readFileSync(path.join(PUBLICO, archivo), 'utf8').replace('</head>', '<script>window.REDISENO_POR_DEFECTO = true;</script></head>'));
  }
  fs.createReadStream(path.join(PUBLICO, archivo)).pipe(res);
}).listen(PUERTO, '127.0.0.1', () => console.log(`Banco Demo en http://127.0.0.1:${PUERTO}${REDISENO ? ' (Recargas con el rediseño)' : ''}`));
