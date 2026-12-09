// Versión en línea: el "servidor" corre dentro de tu navegador. Ningún dato sale de tu equipo.
//
// crearApiEstatica(almacen, { esperar }) arma un "servidor" que guarda todo en el almacén que le pasen.
// El Banco Demo en línea usa el localStorage del navegador (como siempre); el ejecutor de Gherkin le pasa
// un almacén nuevo en memoria por escenario, así un escenario nunca ve los datos de otro ni los del banco en línea.
window.crearApiEstatica = (almacen = localStorage, { esperar = (ms) => new Promise((listo) => setTimeout(listo, ms)) } = {}) => {
  const { calcularGmf, validarTransferencia, validarRecarga, hacerRecarga, RECARGA_CON_CODIGO } = window.ReglasBanco;
  // Reglas nuevas (proyecto Gherkin): solo agregadas. Ver el final de reglas.js.
  const { revisarCodigoDeIngreso, validarReglasNuevasDeTransferencia, registrarTransferencia, inscribirBeneficiario, moverReloj, minutosDelReloj, horaLegible } = window.ReglasBanco;
  // Regla nueva (e), S9: firma con tarjeta de coordenadas (opt-in por sesión).
  const { activarFirma, pedirFirma, revisarFirma, tarjetaDeCoordenadas } = window.ReglasBanco;
  // Llaves y pagos programados (proyecto final): solo agregadas. Ver el final de reglas.js.
  const { PERFILES, llavesDe, crearLlave, eliminarLlave, consultarLlave, MENSAJES_LLAVES, acreditarSiEsPropia, programarPago, cancelarPago, ejecutarPagosDelDia, programadosDe, hoyDelReloj } = window.ReglasBanco;
  const USUARIOS = {
    ana: { clave: 'Clave123', nombre: 'Ana Pérez' },
    luis: { clave: 'Clave123', nombre: 'Luis Gómez' },
    bloqueado: { clave: 'Clave123', nombre: 'Usuario Bloqueado', bloqueado: true },
  };
  const PRODUCTOS_V2 = { Ahorros: 'Ahorros', Corriente: 'Ahorros' };
  const leer = (k, d) => JSON.parse(almacen.getItem('demo:' + k) || JSON.stringify(d));
  const guardar = (k, v) => almacen.setItem('demo:' + k, JSON.stringify(v));
  const azar = () => String(Math.floor(100000 + Math.random() * 900000));
  const r = (estado, datos) => ({ estado, datos });

  /**
   * La transferencia, con todas sus reglas en orden: las de siempre, las nuevas (b) y (c), la firma (e) y la hora de corte (d).
   * conFirma: false cuando ya se firmó (/api/transferencias/firmar): las reglas se revisan otra vez, la firma no.
   */
  function transferir(sesion, { origen, destino, monto }, conFirma) {
    const cuenta = sesion.cuentas.find((c) => c.numero === origen);
    if (!cuenta) return r(400, { error: 'La cuenta de origen no existe' });
    const error = validarTransferencia({ origen, destino, monto, saldo: cuenta.saldo });
    if (error) return r(400, { error });
    // Reglas nuevas (b) y (c), DESPUÉS de las de siempre: beneficiario en espera y tope diario.
    const nueva = validarReglasNuevasDeTransferencia(sesion, { destino: String(destino), monto });
    if (nueva) return r(400, { error: nueva });
    // Regla nueva (e): si la sesión firma con tarjeta y el monto pasa de $200.000, el banco pide una coordenada.
    if (conFirma) {
      const firma = pedirFirma(sesion, { origen, destino, monto }, Math.random);
      if (firma) return r(firma.estado, firma.datos);
    }
    const gmf = calcularGmf(monto);
    cuenta.saldo -= cuenta.tipo === 'Corriente' ? monto : monto + gmf;
    // Regla nueva (d): pasada la hora de corte agrega «programada» y su mensaje; antes del corte la respuesta es la de siempre.
    const corte = registrarTransferencia(sesion, monto);
    return r(201, { comprobante: azar(), monto, gmf, total: monto + gmf, saldo: cuenta.saldo, ...corte });
  }

  return async (ruta, opciones = {}) => {
    const url = new URL(ruta, location.href);
    const cuerpo = opciones.body ? JSON.parse(opciones.body) : {};
    const camino = url.pathname.slice(url.pathname.lastIndexOf('/api/'));

    if (camino === '/api/login') {
      const { usuario, clave } = cuerpo;
      if (!usuario || !clave) return r(400, { error: 'Usuario y clave son obligatorios' });
      const llave = String(usuario).toLowerCase();
      const datos = USUARIOS[llave];
      if (!datos || datos.clave !== clave) return r(401, { error: 'Usuario o clave incorrectos' });
      if (datos.bloqueado && usuario === 'bloqueado') return r(423, { error: 'Tu usuario está bloqueado. Comunícate con la línea de atención' });
      const idDesafio = azar();
      const codigo = azar();
      guardar('desafio:' + idDesafio, { usuario: llave, codigo });
      guardar('buzon:' + llave, [{ codigo, mensaje: `Banco Demo: tu código de seguridad es ${codigo}` }, ...leer('buzon:' + llave, [])].slice(0, 5));
      return r(200, { idDesafio });
    }
    if (camino === '/api/otp') {
      const desafio = leer('desafio:' + cuerpo.idDesafio, null);
      if (!desafio) return r(401, { error: 'Código incorrecto' });
      // Regla nueva (a): al tercer código fallido, ese código queda bloqueado (los intentos 1 y 2 dicen lo mismo de siempre).
      const rechazo = revisarCodigoDeIngreso(desafio, cuerpo.codigo);
      if (rechazo) { guardar('desafio:' + cuerpo.idDesafio, desafio); return r(rechazo.estado, rechazo.datos); }
      const token = azar();
      guardar('sesion:' + token, { usuario: desafio.usuario, cuentas: [
        { numero: '1000000001', tipo: 'Ahorros', saldo: 1500000 },
        { numero: '1000000002', tipo: 'Corriente', saldo: 250000 },
      ] });
      return r(200, { token, nombre: USUARIOS[desafio.usuario].nombre });
    }
    if (camino === '/api/buzon') return r(200, leer('buzon:' + url.searchParams.get('usuario'), []));

    const token = almacen.getItem('token');
    const sesion = leer('sesion:' + token, null);
    if (!sesion) return r(401, { error: 'Sesión no válida' });
    if (camino === '/api/cuentas') {
      // Llaves: los pagos programados cuya fecha ya llegó (en el reloj de pruebas) se aplican antes de mostrar saldos.
      if (ejecutarPagosDelDia) { ejecutarPagosDelDia(sesion, azar); guardar('sesion:' + token, sesion); }
      await esperar(600);
      return r(200, sesion.cuentas);
    }
    if (camino === '/api/v2/cuentas') {
      // Migración simulada (S3): los mismos datos con otros nombres de campo.
      return r(200, { cuentas: sesion.cuentas.map((c) => ({ id: c.numero, producto: PRODUCTOS_V2[c.tipo], saldoDisponible: c.saldo })) });
    }
    if (camino === '/api/transferencias') {
      const { origen, destino, monto } = cuerpo;
      const respuesta = transferir(sesion, { origen, destino, monto }, true);
      guardar('sesion:' + token, sesion);
      return respuesta;
    }
    if (camino === '/api/transferencias/firmar') {
      // Regla nueva (e): la firma de una transferencia que pidió coordenada. { idFirma, valor }.
      const { rechazo, transferencia } = revisarFirma(sesion, cuerpo);
      const respuesta = rechazo ? r(rechazo.estado, rechazo.datos) : transferir(sesion, transferencia, false);
      guardar('sesion:' + token, sesion);
      return respuesta;
    }
    if (camino === '/api/pruebas/firma') {
      // Ambiente de pruebas (e): esta sesión firma sus transferencias de más de $200.000 con tarjeta de coordenadas.
      const { estado, datos } = activarFirma(sesion);
      guardar('sesion:' + token, sesion);
      return r(estado, datos);
    }
    if (camino === '/api/pruebas/tarjeta') return r(200, tarjetaDeCoordenadas()); // la tarjeta de práctica (el «archivo» del tester)
    if (camino === '/api/beneficiarios') {
      // Regla nueva (c): inscribir un beneficiario. Se le puede transferir 30 minutos después (del reloj de pruebas).
      const { estado, datos } = inscribirBeneficiario(sesion, cuerpo);
      guardar('sesion:' + token, sesion);
      return r(estado, datos);
    }
    if (camino === '/api/pruebas/reloj' && (opciones.method || 'GET').toUpperCase() === 'POST') {
      // Ambiente de pruebas: el reloj de la sesión, como el buzón de SMS. { hora: '20:15' } o { minutos: 30 }.
      const error = moverReloj(sesion, cuerpo);
      if (error) return r(400, { error });
      guardar('sesion:' + token, sesion);
      return r(200, { hora: horaLegible(minutosDelReloj(sesion)) });
    }
    if (camino === '/api/recargas' || camino === '/api/recargas/confirmar') {
      let recarga = cuerpo;
      if (camino === '/api/recargas') {
        const error = validarRecarga({ ...recarga, saldo: sesion.cuentas[0].saldo, recargadoHoy: sesion.recargadoHoy || 0 });
        if (error) return r(400, { error });
        if (recarga.monto > RECARGA_CON_CODIGO) {
          const idDesafio = azar();
          const codigo = azar();
          guardar('recarga:' + idDesafio, { token, codigo, recarga });
          guardar('buzon:' + sesion.usuario, [{ codigo, mensaje: `Banco Demo: tu código para la recarga es ${codigo}` }, ...leer('buzon:' + sesion.usuario, [])].slice(0, 5));
          return r(202, { idDesafio, requiereCodigo: true });
        }
      } else {
        const desafio = leer('recarga:' + cuerpo.idDesafio, null);
        if (!desafio || desafio.token !== token || desafio.codigo !== String(cuerpo.codigo)) return r(401, { error: 'Código incorrecto' });
        almacen.removeItem('demo:recarga:' + cuerpo.idDesafio);
        recarga = desafio.recarga;
      }
      const { estado, demora, datos } = hacerRecarga(sesion, recarga, azar());
      guardar('sesion:' + token, sesion);
      await esperar(demora);
      return r(estado, datos);
    }
    // ── Llaves y pagos programados (proyecto final) ──
    const nombre = USUARIOS[sesion.usuario].nombre;
    const metodo = (opciones.method || 'GET').toUpperCase();
    const conSesion = (respuesta) => { guardar('sesion:' + token, sesion); return r(respuesta.estado, respuesta.datos); };
    if (camino === '/api/llaves' && metodo === 'GET') return r(200, { llaves: llavesDe(sesion), perfil: PERFILES[sesion.usuario] });
    if (camino === '/api/llaves') return conSesion(crearLlave(sesion, cuerpo));
    if (camino === '/api/llaves/eliminar') return conSesion(eliminarLlave(sesion, cuerpo));
    if (camino === '/api/llaves/consultar') {
      if (!String(cuerpo.llave ?? '').trim()) return r(400, { error: MENSAJES_LLAVES.vacia });
      const destino = consultarLlave(sesion, cuerpo.llave, nombre);
      if (!destino) return r(404, { error: MENSAJES_LLAVES.noExiste });
      return r(200, { llave: destino.llave, nombre: destino.nombre, entidad: destino.entidad });
    }
    if (camino === '/api/llaves/enviar') {
      // Enviar a una llave: la llave lleva a una cuenta y desde ahí es la transferencia de siempre (mismas reglas, mismos bugs).
      if (!String(cuerpo.llave ?? '').trim()) return r(400, { error: MENSAJES_LLAVES.vacia });
      const destino = consultarLlave(sesion, cuerpo.llave, nombre);
      if (!destino) return r(404, { error: MENSAJES_LLAVES.noExiste });
      const { estado, datos } = transferir(sesion, { origen: cuerpo.origen, destino: destino.cuenta, monto: cuerpo.monto }, true);
      if (estado === 201) acreditarSiEsPropia(sesion, destino.cuenta, cuerpo.monto);
      return conSesion({ estado, datos: estado === 201 ? { ...datos, llave: destino.llave, destinatario: destino.nombre, entidad: destino.entidad } : datos });
    }
    if (camino === '/api/programados' && metodo === 'GET') {
      ejecutarPagosDelDia(sesion, azar);
      guardar('sesion:' + token, sesion);
      return r(200, programadosDe(sesion));
    }
    if (camino === '/api/programados') {
      sesion.ultimoPago = (sesion.ultimoPago || 0) + 1;
      return conSesion(programarPago(sesion, cuerpo, nombre, sesion.ultimoPago));
    }
    if (camino === '/api/programados/cancelar') return conSesion(cancelarPago(sesion, cuerpo));
    if (camino === '/api/pruebas/reloj' && metodo === 'GET') {
      // Ambiente de pruebas: qué día y qué hora es en el reloj de la sesión (los pagos de ese día ya quedan aplicados).
      ejecutarPagosDelDia(sesion, azar);
      guardar('sesion:' + token, sesion);
      return r(200, hoyDelReloj(sesion));
    }
    return r(404, { error: 'No existe' });
  };
};
window.apiEstatica = window.crearApiEstatica(localStorage);
