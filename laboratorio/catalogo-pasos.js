/*
 * EJECUTOR DE GHERKIN · EL CATÁLOGO DE PASOS (proyecto, dic.).
 *
 * La persona escribe el escenario en Gherkin, en español, y lo EJECUTA sin escribir código: el código vive
 * aquí, del lado del curso, en un catálogo CERRADO y VISIBLE de pasos. Es lo que en Cucumber se llama
 * «step definitions»: cada paso tiene un patrón con parámetros, una descripción, un ejemplo y su implementación.
 *
 * Lo usan dos ejecutores con el MISMO catálogo:
 *   - laboratorio/ejecutor_gherkin.html (en el navegador, contra la versión en línea del Banco Demo,
 *     con un almacén nuevo en memoria por escenario).
 *   - tests/gherkin/features.spec.ts (Playwright en Node, contra el Banco Demo local por API, con ClienteBanco).
 *
 * Los pasos no saben con qué banco hablan: usan una INTERFAZ DE BANCO abstracta (la D de SOLID, S4).
 * Cada ejecutor entrega su adaptador con estas operaciones (todas devuelven { estado, datos }, salvo dos):
 *   login(usuario, clave) · otp(idDesafio, codigo) · leerCodigo(usuario) → el último código del buzón (texto)
 *   cuentas() · transferir(origen, destino, monto) · recargar({ operador, numero, monto }) · confirmarRecarga(idDesafio, codigo)
 *   inscribirBeneficiario(cuenta) · moverReloj({ hora: '20:15' } | { minutos: 30 }) · claveDe(usuario) → la clave de práctica
 *   activarFirma() · tarjeta() → la tarjeta de coordenadas de práctica · firmar(idFirma, valor)   (S9: firma con tarjeta)
 *
 * El texto lo lee el revisor (laboratorio/revisor-escenarios.js, su función leer()): el revisor y el ejecutor
 * leen el .feature de la misma manera. «Y» y «Pero» toman el tipo del paso anterior.
 * Un paso que no está en el catálogo da «Paso no definido» y sugiere el más parecido (distancia de texto).
 *
 * CÓMO SE AGREGA UN PASO: ver docs/ejecutor-gherkin.md («Agregar un paso»). En corto: una entrada en PASOS
 * con tipo, patrones, descripción, ejemplo y ejecutar(m, a); y que el ejemplo pase por el revisor sin errores.
 */
(function (raiz) {
  const enNode = typeof module !== 'undefined' && module.exports;
  const Revisor = enNode ? require('./revisor-escenarios.js') : raiz.RevisorDeEscenarios;

  // ───────────── Los datos del Banco Demo que el catálogo conoce ─────────────
  const USUARIOS = { ana: 'ana', luis: 'luis' };
  const CUENTAS = { ahorros: '1000000001', corriente: '1000000002' };
  /** La cuenta de otro cliente para «hoy ya transfirió» (la misma de src/datos/usuarios.ts). */
  const DESTINO_DE_PRUEBA = '2000000001';
  const OPERADOR_POR_DEFECTO = 'Claro'; // el de fabricaDeRecargas.valida()
  const MAXIMO_SIN_CODIGO = 50000; // fabricaDeRecargas.hastaHaberRecargado: de a $50.000, ninguna pide código
  const CODIGO_EQUIVOCADO = '000000'; // los códigos del banco van de 100000 a 999999: este nunca es el correcto
  const ETIQUETA_DEL_CODIGO = 'Código de seguridad'; // lo que ve el cliente en la pantalla de Recargas
  const VALOR_EQUIVOCADO = '000'; // los valores de la tarjeta van de 100 a 999: este nunca es el correcto

  /** 150000 → «$150.000». El punto cada tres cifras, a mano: sale igual en cualquier equipo (como pesos() de la fábrica). */
  const pesos = (n) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  // ───────────── Los parámetros de los patrones ─────────────
  // {monto} · {texto} · {celular} · {cuenta} · {numero} · {operador} · {usuario} · {producto} · {hora}
  // Con dos del mismo tipo en un patrón: {otro:texto}.
  const TIPOS = {
    monto: { re: '\\$\\s?\\d[\\d.]*', a: (t) => Number(t.replace(/\D/g, '')), ayuda: 'un monto en pesos', ej: '$10.000' },
    texto: { re: '«[^»]*»|"[^"]*"|“[^”]*”', a: (t) => t.slice(1, -1), ayuda: 'un texto entre «comillas»', ej: '«Recarga exitosa»' },
    celular: { re: '\\d+', a: String, ayuda: 'los dígitos del celular (el banco revisa si están bien)', ej: '3001234567' },
    cuenta: { re: '\\d+', a: String, ayuda: 'el número de la cuenta', ej: '2000000002' },
    numero: { re: '\\d+', a: Number, ayuda: 'un número entero', ej: '3' },
    operador: { re: '[A-Za-zÁÉÍÓÚáéíóúÑñ]+', a: String, ayuda: 'Claro, Movistar, Tigo o WOM (otro nombre: el banco lo rechaza)', ej: 'Claro' },
    usuario: { re: '[A-Za-zÁÉÍÓÚáéíóúÑñ]+', a: String, ayuda: 'Ana o Luis', ej: 'Ana' },
    producto: { re: 'Ahorros|Corriente', a: String, ayuda: 'Ahorros o Corriente', ej: 'Ahorros' },
    // Taller (dic.): un valor con decimales, sin puntos de miles («20000.00», «$150,50»). {monto} lee «$20.000» como veinte mil;
    // con {monto}, «20000.00» se leería como 2.000.000. El tipo {valor} existe para eso.
    valor: { re: '\\$?\\s?\\d+(?:[.,]\\d{1,2})?', a: (t) => Number(t.replace(/[$\\s]/g, '').replace(',', '.')), ayuda: 'un valor con decimales, sin puntos de miles', ej: '20000.00' },
    hora: { re: '\\d{1,2}:\\d{2}(?:\\s*(?:a\\.\\s?m\\.?|p\\.\\s?m\\.?|am|pm))?', a: aHora24, ayuda: 'una hora del reloj de pruebas', ej: '8:15 p. m.' },
  };

  /** «8:15 p. m.» → '20:15' · «7:59 a. m.» → '07:59' · «20:00» → '20:00'. */
  function aHora24(t) {
    const m = /^(\d{1,2}):(\d{2})\s*(.*)$/.exec(t.trim());
    let h = Number(m[1]);
    const pm = /^p/i.test(m[3]);
    const am = /^a/i.test(m[3]);
    if (pm && h < 12) h += 12;
    if (am && h === 12) h = 0;
    return String(h).padStart(2, '0') + ':' + m[2];
  }

  /**
   * Un patrón legible → una expresión regular.
   *   {tipo} o {nombre:tipo}  un parámetro      (a un|al)  una de varias      [ de prueba]  algo opcional
   */
  function compilar(patron, tipos = TIPOS) {
    const nombres = [];
    let re = '';
    for (let i = 0; i < patron.length; i++) {
      const c = patron[i];
      if (c === '{') {
        const fin = patron.indexOf('}', i);
        const [nombre, tipo] = patron.slice(i + 1, fin).split(':').concat([]);
        const t = tipos[tipo || nombre];
        if (!t) throw new Error(`Tipo de parámetro desconocido en «${patron}»: ${tipo || nombre}`);
        nombres.push({ nombre, tipo: t });
        re += '(' + t.re + ')';
        i = fin;
      } else if (c === '[') re += '(?:';
      else if (c === ']') re += ')?';
      else if (c === '(') re += '(?:';
      else if (c === ')' || c === '|') re += c;
      else if (c === ' ') re += '\\s+';
      else re += c.replace(/[.*+?^$\\]/g, '\\$&');
    }
    return { re: new RegExp('^' + re + '$', 'i'), nombres };
  }

  // ───────────── Las fallas de un paso: lo esperado contra lo obtenido ─────────────
  class FallaDelPaso extends Error {
    constructor(mensaje, esperado, obtenido) {
      super(mensaje);
      this.name = 'FallaDelPaso';
      this.esperado = esperado;
      this.obtenido = obtenido;
    }
  }
  const fallar = (mensaje, esperado, obtenido) => { throw new FallaDelPaso(mensaje, esperado, obtenido); };

  // ───────────── Lo que los pasos comparten en un escenario (el «mundo» de Cucumber) ─────────────
  function nuevoMundo(banco) {
    return { banco, usuario: null, nombre: '', ultima: null, desafioDeIngreso: null, desafioDeRecarga: null, firmaPendiente: null, sesion: false };
  }

  const usuarioDe = (nombre) => {
    const u = USUARIOS[String(nombre).toLowerCase()];
    if (!u) fallar(`El Banco Demo no tiene a «${nombre}»: los clientes de práctica son Ana y Luis`, 'Ana o Luis', nombre);
    return u;
  };
  const exigirSesion = (m) => {
    if (!m.sesion) fallar('Primero hay que abrir la sesión: «Dado que Ana tiene la sesión abierta»', 'la sesión abierta', 'sin sesión');
  };

  async function abrirSesion(m, nombre) {
    const usuario = usuarioDe(nombre);
    const login = await m.banco.login(usuario, m.banco.claveDe(usuario));
    if (login.estado !== 200 || !login.datos.idDesafio) fallar(`No se pudo iniciar sesión como ${nombre}`, 'entrar al banco', `${login.estado} · ${login.datos.error || ''}`);
    const codigo = await m.banco.leerCodigo(usuario);
    const otp = await m.banco.otp(login.datos.idDesafio, codigo);
    if (otp.estado !== 200) fallar('El banco no aceptó el código del SMS', 'entrar al banco', `${otp.estado} · ${otp.datos.error || ''}`);
    Object.assign(m, { usuario, nombre: otp.datos.nombre || nombre, sesion: true, ultima: { operacion: 'ingreso', estado: otp.estado, datos: otp.datos } });
  }

  async function saldoDe(m, producto) {
    exigirSesion(m);
    const { estado, datos } = await m.banco.cuentas();
    if (estado !== 200) fallar('El banco no entregó las cuentas', 'las cuentas', `${estado} · ${(datos && datos.error) || ''}`);
    const cuenta = datos.find((c) => c.tipo.toLowerCase() === String(producto).toLowerCase());
    if (!cuenta) fallar(`No hay cuenta de ${producto}`, producto, datos.map((c) => c.tipo).join(', '));
    return cuenta.saldo;
  }

  /** «Hoy ya recargó $190.000»: recargas de a $50.000 por API (ninguna pide código), como hastaHaberRecargado(). */
  async function yaRecargo(m, total) {
    exigirSesion(m);
    for (let falta = total; falta > 0; falta -= MAXIMO_SIN_CODIGO) {
      const monto = Math.min(falta, MAXIMO_SIN_CODIGO);
      const r = await m.banco.recargar({ operador: OPERADOR_POR_DEFECTO, numero: '3001234567', monto });
      if (r.estado !== 201) fallar(`No se pudo preparar «hoy ya recargó ${pesos(total)}»: la recarga de ${pesos(monto)} no pasó`, 'recarga hecha (201)', `${r.estado} · ${r.datos.error || ''}`);
    }
  }

  /** Lo último que el banco le dijo al cliente: el error, o el aviso de una operación que sí pasó. */
  function mensajeObtenido(u) {
    if (!u) return '(todavía no hizo nada)';
    if (u.datos && u.datos.error) return u.datos.error;
    if (u.datos && u.datos.mensaje) return u.datos.mensaje;
    if (u.estado === 202 && u.datos && u.datos.coordenada) return `(sin mensaje: el banco pidió la coordenada ${u.datos.coordenada} de la tarjeta)`;
    if (u.estado === 202) return `(sin mensaje: el banco pidió el «${ETIQUETA_DEL_CODIGO}»)`;
    if (u.operacion === 'ingreso' && u.estado === 200) return u.datos.token ? `(sin mensaje: entró al banco como ${u.datos.nombre})` : '(sin mensaje: el banco aceptó el usuario y envió el código por SMS)';
    if (u.estado === 201) return `(sin mensaje: el banco aceptó la ${u.operacion}, comprobante ${u.datos.comprobante})`;
    return `(sin mensaje · respuesta ${u.estado})`;
  }

  /** El comprobante como lo pinta la pantalla (recargas.html y transferir.html), para buscar en él un texto. */
  function textoDelComprobante(u) {
    if (!u || u.estado !== 201) return null;
    const d = u.datos;
    if (u.operacion === 'recarga') return `Recarga exitosa\nComprobante: ${d.comprobante}\n${d.operador} · ${d.numero}\nValor: ${pesos(d.monto)}`;
    if (u.operacion === 'transferencia') return `Transferencia exitosa\nComprobante: ${d.comprobante}\nMonto: ${pesos(d.monto)}\n4x1000: ${pesos(d.gmf)}\nTotal debitado: ${pesos(d.total)}`;
    return null;
  }

  async function recargar(m, monto, numero, operador) {
    exigirSesion(m);
    const r = await m.banco.recargar({ operador: operador || OPERADOR_POR_DEFECTO, numero, monto });
    m.ultima = { operacion: 'recarga', estado: r.estado, datos: r.datos };
    m.desafioDeRecarga = r.estado === 202 ? r.datos.idDesafio : null;
  }

  async function transferir(m, monto, cuenta, producto) {
    exigirSesion(m);
    const origen = CUENTAS[String(producto || 'Ahorros').toLowerCase()];
    const r = await m.banco.transferir(origen, cuenta, monto);
    m.ultima = { operacion: 'transferencia', estado: r.estado, datos: r.datos };
    m.firmaPendiente = r.estado === 202 && r.datos.idFirma ? { idFirma: r.datos.idFirma, coordenada: r.datos.coordenada } : null;
  }

  /** S9 · firma la transferencia que pidió coordenada, con el valor que se le pase (o el de la tarjeta, si valor es null). */
  async function firmar(m, valor) {
    exigirSesion(m);
    if (!m.firmaPendiente) fallar('No hay una transferencia esperando la firma: la transferencia anterior no pidió coordenada', 'una transferencia de más de $200.000 con tarjeta de coordenadas', mensajeObtenido(m.ultima));
    const r = await m.banco.firmar(m.firmaPendiente.idFirma, valor);
    m.ultima = { operacion: 'transferencia', estado: r.estado, datos: r.datos };
    if (r.estado === 201) m.firmaPendiente = null;
  }

  /** S9 · la tarjeta de práctica, del ambiente de pruebas (como el buzón de SMS). */
  async function tarjetaDe(m) {
    const r = await m.banco.tarjeta();
    if (r.estado !== 200) fallar('El ambiente de pruebas no entregó la tarjeta de coordenadas', 'la tarjeta', `${r.estado} · ${(r.datos && r.datos.error) || ''}`);
    return r.datos;
  }

  async function escribirCodigo(m, codigo) {
    if (!m.desafioDeIngreso) fallar('Primero hay que pedir el código: «Dado que Ana pidió entrar y le llegó el código por SMS»', 'un código pedido', 'ninguno');
    const r = await m.banco.otp(m.desafioDeIngreso, codigo);
    m.ultima = { operacion: 'ingreso', estado: r.estado, datos: r.datos };
    if (r.estado === 200) Object.assign(m, { sesion: true, nombre: r.datos.nombre });
  }

  // ───────────── EL CATÁLOGO ─────────────
  // tipo: el del paso (Dado, Cuando, Entonces). patrones: el primero es el que se muestra; los demás son otras formas de decirlo.
  const PASOS = [
    // ── Dado: la precondición ──
    {
      id: 'sesion-con-saldo', tipo: 'dado', grupo: 'Sesión y saldos',
      patrones: ['que {usuario} tiene la sesión abierta y {monto} en {producto}'],
      descripcion: 'Inicia sesión por API (usuario, clave del ambiente y el código del buzón de SMS) y comprueba el saldo de esa cuenta. Si el saldo no es ese, el paso queda en rojo.',
      ejemplo: 'Dado que Ana tiene la sesión abierta y $1.500.000 en Ahorros',
      async ejecutar(m, a) {
        await abrirSesion(m, a.usuario);
        const saldo = await saldoDe(m, a.producto);
        if (saldo !== a.monto) fallar(`El saldo de ${a.producto} al empezar no es el del escenario`, pesos(a.monto), pesos(saldo));
      },
    },
    {
      id: 'sesion', tipo: 'dado', grupo: 'Sesión y saldos',
      patrones: ['que {usuario} tiene la sesión abierta'],
      descripcion: 'Inicia sesión por API. Cada escenario arranca con sesión nueva: Ahorros en $1.500.000 y Corriente en $250.000.',
      ejemplo: 'Dado que Ana tiene la sesión abierta',
      async ejecutar(m, a) { await abrirSesion(m, a.usuario); },
    },
    {
      id: 'sesion-ya-recargo', tipo: 'dado', grupo: 'Recargas',
      patrones: ['que {usuario} tiene la sesión abierta y hoy ya recargó {monto}'],
      descripcion: 'Inicia sesión y deja hecho lo que «ya recargó hoy»: recargas por API de a $50.000 (ninguna pide código).',
      ejemplo: 'Dado que Ana tiene la sesión abierta y hoy ya recargó $190.000',
      async ejecutar(m, a) { await abrirSesion(m, a.usuario); await yaRecargo(m, a.monto); },
    },
    {
      id: 'ya-recargo', tipo: 'dado', grupo: 'Recargas',
      patrones: ['[que ]hoy ya recargó {monto}'],
      descripcion: 'Con la sesión abierta, deja hecho lo que «ya recargó hoy» (de a $50.000 por API). Va después de «Dado que Ana tiene la sesión abierta».',
      ejemplo: 'Y hoy ya recargó $200.000',
      async ejecutar(m, a) { await yaRecargo(m, a.monto); },
    },
    {
      id: 'ya-transfirio', tipo: 'dado', grupo: 'Transferencias',
      patrones: ['[que ]hoy ya transfirió {monto}'],
      descripcion: 'Con la sesión abierta, deja hecha una transferencia por ese monto desde Ahorros a la cuenta 2000000001 (otro cliente). Sirve para el tope diario.',
      ejemplo: 'Y hoy ya transfirió $1.300.000',
      async ejecutar(m, a) {
        exigirSesion(m);
        let r = await m.banco.transferir(CUENTAS.ahorros, DESTINO_DE_PRUEBA, a.monto);
        // Con tarjeta de coordenadas, lo que «ya transfirió» quedó firmado bien: se firma con el valor de la tarjeta.
        if (r.estado === 202 && r.datos.idFirma) r = await m.banco.firmar(r.datos.idFirma, (await tarjetaDe(m))[r.datos.coordenada]);
        if (r.estado !== 201) fallar(`No se pudo preparar «hoy ya transfirió ${pesos(a.monto)}»`, 'transferencia hecha (201)', `${r.estado} · ${r.datos.error || ''}`);
      },
    },
    {
      id: 'pidio-codigo', tipo: 'dado', grupo: 'Ingreso y código',
      patrones: ['que {usuario} pidió entrar y le llegó el código por SMS'],
      descripcion: 'Hace el login (usuario y clave del ambiente) y se queda en el paso del código: el código llega al buzón de SMS de práctica.',
      ejemplo: 'Dado que Ana pidió entrar y le llegó el código por SMS',
      async ejecutar(m, a) {
        const usuario = usuarioDe(a.usuario);
        const r = await m.banco.login(usuario, m.banco.claveDe(usuario));
        if (r.estado !== 200) fallar(`No se pudo pedir el código como ${a.usuario}`, 'el código enviado (200)', `${r.estado} · ${r.datos.error || ''}`);
        Object.assign(m, { usuario, desafioDeIngreso: r.datos.idDesafio, ultima: { operacion: 'ingreso', estado: r.estado, datos: r.datos } });
      },
    },
    {
      id: 'usuario-existe', tipo: 'dado', grupo: 'Ingreso y código',
      patrones: ['que el usuario {texto} está bloqueado en el banco', 'que el usuario {texto} existe en el banco'],
      descripcion: 'La precondición de datos de un caso de ingreso: el usuario de práctica existe (ana, luis o bloqueado; este último está bloqueado). No hace ninguna operación: deja escrito con qué dato arranca el caso.',
      ejemplo: 'Dado que el usuario «bloqueado» está bloqueado en el banco',
      ejemplos: ['Dado que el usuario «ana» existe en el banco'],
      async ejecutar(m, a) {
        if (!['ana', 'luis', 'bloqueado'].includes(String(a.texto).toLowerCase())) fallar(`El Banco Demo no tiene el usuario «${a.texto}»: los de práctica son ana, luis y bloqueado`, 'ana, luis o bloqueado', a.texto);
      },
    },
    {
      id: 'reloj', tipo: 'dado', grupo: 'Reloj de pruebas',
      patrones: ['que son las {hora}', 'son las {hora}'],
      descripcion: 'Pone el reloj de pruebas de la sesión en esa hora (la del computador no cuenta). Sin este paso, el reloj marca las 10:00 a. m.',
      ejemplo: 'Y son las 8:15 p. m.',
      async ejecutar(m, a) {
        exigirSesion(m);
        const r = await m.banco.moverReloj({ hora: a.hora });
        if (r.estado !== 200) fallar('El banco no movió el reloj de pruebas', a.hora, `${r.estado} · ${r.datos.error || ''}`);
      },
    },
    {
      id: 'ya-inscribio', tipo: 'dado', grupo: 'Beneficiarios',
      patrones: ['[que ]inscribió la cuenta {cuenta} como beneficiario hace {numero} minutos', '[que ]inscribió la cuenta {cuenta} como beneficiario'],
      descripcion: 'Con la sesión abierta, inscribe la cuenta como beneficiario y, si el paso lo dice, hace pasar esos minutos en el reloj de pruebas.',
      ejemplo: 'Y inscribió la cuenta 2000000002 como beneficiario hace 29 minutos',
      async ejecutar(m, a) {
        exigirSesion(m);
        const r = await m.banco.inscribirBeneficiario(a.cuenta);
        if (r.estado !== 201) fallar(`No se pudo inscribir la cuenta ${a.cuenta}`, 'beneficiario inscrito (201)', `${r.estado} · ${r.datos.error || ''}`);
        if (a.numero) await m.banco.moverReloj({ minutos: a.numero });
      },
    },
    {
      id: 'firma-con-tarjeta', tipo: 'dado', grupo: 'Firma con tarjeta de coordenadas',
      patrones: ['que {usuario} tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas', '[que ]firma sus transferencias con tarjeta de coordenadas'],
      descripcion: 'El ambiente de pruebas activa la firma con tarjeta de coordenadas en esta sesión: desde ahí, toda transferencia de más de $200.000 pide una coordenada. La coordenada la elige el banco, no el escenario.',
      ejemplo: 'Y firma sus transferencias con tarjeta de coordenadas',
      ejemplos: ['Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas'],
      async ejecutar(m, a) {
        if (a.usuario) await abrirSesion(m, a.usuario);
        exigirSesion(m);
        const r = await m.banco.activarFirma();
        if (r.estado !== 200) fallar('El ambiente de pruebas no activó la tarjeta de coordenadas', 'firma con tarjeta (200)', `${r.estado} · ${(r.datos && r.datos.error) || ''}`);
      },
    },

    // ── Cuando: lo que hace el cliente ──
    {
      id: 'recarga', tipo: 'cuando', grupo: 'Recargas',
      patrones: [
        'recarga {monto} a un celular {operador} {celular}',
        'recarga {monto} al celular de prueba {celular}[, cuyo operador no responde]',
        'recarga {monto} al celular {celular}',
      ],
      descripcion: 'Recarga desde Ahorros. Sin operador, va a Claro. Con el celular de prueba 3000000504 el operador no responde. Más de $50.000: el banco pide el código de seguridad.',
      ejemplo: 'Cuando recarga $10.000 a un celular Claro 3001234567',
      ejemplos: ['Cuando recarga $10.000 al celular 300123', 'Cuando recarga $20.000 al celular de prueba 3000000504, cuyo operador no responde'],
      async ejecutar(m, a) { await recargar(m, a.monto, a.celular, a.operador); },
    },
    {
      id: 'confirma-recarga', tipo: 'cuando', grupo: 'Recargas',
      patrones: ['confirma con el código que le llegó por SMS'],
      descripcion: 'Lee el último código del buzón de SMS y confirma la recarga que pidió código.',
      ejemplo: 'Cuando confirma con el código que le llegó por SMS',
      async ejecutar(m) {
        if (!m.desafioDeRecarga) fallar('No hay una recarga esperando código: la recarga anterior no lo pidió', 'una recarga de más de $50.000', mensajeObtenido(m.ultima));
        const codigo = await m.banco.leerCodigo(m.usuario);
        const r = await m.banco.confirmarRecarga(m.desafioDeRecarga, codigo);
        m.ultima = { operacion: 'recarga', estado: r.estado, datos: r.datos };
      },
    },
    {
      id: 'confirma-mal', tipo: 'cuando', grupo: 'Recargas',
      patrones: ['confirma con un código equivocado'],
      descripcion: 'Confirma la recarga que pidió código con un código que no es el del SMS.',
      ejemplo: 'Cuando confirma con un código equivocado',
      async ejecutar(m) {
        if (!m.desafioDeRecarga) fallar('No hay una recarga esperando código: la recarga anterior no lo pidió', 'una recarga de más de $50.000', mensajeObtenido(m.ultima));
        const r = await m.banco.confirmarRecarga(m.desafioDeRecarga, CODIGO_EQUIVOCADO);
        m.ultima = { operacion: 'recarga', estado: r.estado, datos: r.datos };
      },
    },
    {
      id: 'transfiere', tipo: 'cuando', grupo: 'Transferencias',
      patrones: ['transfiere {monto} desde {producto} a la cuenta {cuenta}', 'transfiere {monto} a la cuenta {cuenta}'],
      descripcion: 'Transfiere a otra cuenta. Sin decir desde dónde, sale de Ahorros. El banco cobra el 4x1000.',
      ejemplo: 'Cuando transfiere $100.000 desde Ahorros a la cuenta 2000000001',
      ejemplos: ['Cuando transfiere $100.000 a la cuenta 2000000001'],
      async ejecutar(m, a) { await transferir(m, a.monto, a.cuenta, a.producto); },
    },
    {
      id: 'firma-bien', tipo: 'cuando', grupo: 'Firma con tarjeta de coordenadas',
      patrones: ['firma con la coordenada que le pidió el banco'],
      descripcion: 'Lee qué coordenada pidió el banco (por ejemplo C5), busca su valor en la tarjeta de práctica y firma la transferencia con ese valor.',
      ejemplo: 'Y firma con la coordenada que le pidió el banco',
      async ejecutar(m) {
        if (!m.firmaPendiente) return firmar(m, '');
        await firmar(m, (await tarjetaDe(m))[m.firmaPendiente.coordenada]);
      },
    },
    {
      id: 'firma-otra', tipo: 'cuando', grupo: 'Firma con tarjeta de coordenadas',
      patrones: ['firma con el valor de otra coordenada de su tarjeta'],
      descripcion: 'Firma con un valor que SÍ está en su tarjeta, pero de otra casilla (no la que pidió el banco). Es el error típico del cliente que lee mal la fila.',
      ejemplo: 'Y firma con el valor de otra coordenada de su tarjeta',
      async ejecutar(m) {
        if (!m.firmaPendiente) return firmar(m, '');
        const tarjeta = await tarjetaDe(m);
        const otra = Object.keys(tarjeta).find((c) => c !== m.firmaPendiente.coordenada);
        await firmar(m, tarjeta[otra]);
      },
    },
    {
      id: 'firma-mal', tipo: 'cuando', grupo: 'Firma con tarjeta de coordenadas',
      patrones: ['firma {numero} veces con un valor equivocado', 'firma con un valor equivocado'],
      descripcion: 'Firma con un valor de 3 dígitos que no está en la tarjeta (una o varias veces). Al tercero, el banco bloquea la tarjeta.',
      ejemplo: 'Y firma 3 veces con un valor equivocado',
      ejemplos: ['Y firma con un valor equivocado'],
      async ejecutar(m, a) { for (let i = 0; i < (a.numero || 1); i++) await firmar(m, VALOR_EQUIVOCADO); },
    },
    {
      id: 'firma-valor', tipo: 'cuando', grupo: 'Firma con tarjeta de coordenadas',
      patrones: ['firma con el valor {texto}'],
      descripcion: 'Firma con ese valor exacto, tal cual (sirve para el formato: «12», «ABC»). Ojo: si escribes un valor que sí está en la tarjeta, una de cada 64 veces coincide con la coordenada que pidió el banco: es una prueba flaky.',
      ejemplo: 'Y firma con el valor «12»',
      async ejecutar(m, a) { await firmar(m, a.texto); },
    },
    {
      id: 'inscribe', tipo: 'cuando', grupo: 'Beneficiarios',
      patrones: ['inscribe la cuenta {cuenta} como beneficiario'],
      descripcion: 'Inscribe una cuenta como beneficiario. Se le puede transferir 30 minutos después (del reloj de pruebas).',
      ejemplo: 'Cuando inscribe la cuenta 2000000002 como beneficiario',
      async ejecutar(m, a) {
        exigirSesion(m);
        const r = await m.banco.inscribirBeneficiario(a.cuenta);
        m.ultima = { operacion: 'inscripción', estado: r.estado, datos: r.datos };
      },
    },
    {
      id: 'pasan-minutos', tipo: 'cuando', grupo: 'Reloj de pruebas',
      patrones: ['(pasan|pasa) {numero} (minutos|minuto)'],
      descripcion: 'Hace pasar esos minutos en el reloj de pruebas de la sesión. Nadie espera de verdad: la prueba dura lo mismo.',
      ejemplo: 'Cuando pasan 30 minutos',
      async ejecutar(m, a) {
        exigirSesion(m);
        const r = await m.banco.moverReloj({ minutos: a.numero });
        if (r.estado !== 200) fallar('El banco no movió el reloj de pruebas', `${a.numero} minutos`, `${r.estado} · ${r.datos.error || ''}`);
      },
    },
    {
      id: 'escribe-codigo', tipo: 'cuando', grupo: 'Ingreso y código',
      patrones: ['escribe el código que le llegó por SMS'],
      descripcion: 'Escribe el código de ingreso que llegó al buzón de SMS de práctica.',
      ejemplo: 'Cuando escribe el código que le llegó por SMS',
      async ejecutar(m) { await escribirCodigo(m, await m.banco.leerCodigo(m.usuario)); },
    },
    {
      id: 'escribe-mal', tipo: 'cuando', grupo: 'Ingreso y código',
      patrones: ['escribe {numero} veces un código equivocado', 'escribe un código equivocado'],
      descripcion: 'Escribe un código de ingreso que no es el del SMS (una o varias veces). Al tercero, el banco bloquea ese código.',
      ejemplo: 'Cuando escribe 3 veces un código equivocado',
      ejemplos: ['Cuando escribe un código equivocado'],
      async ejecutar(m, a) { for (let i = 0; i < (a.numero || 1); i++) await escribirCodigo(m, CODIGO_EQUIVOCADO); },
    },
    {
      id: 'intenta-entrar', tipo: 'cuando', grupo: 'Ingreso y código',
      patrones: ['intenta entrar con el usuario {texto}'],
      descripcion: 'Intenta entrar con ese usuario y la clave de práctica del ambiente (la clave nunca va en el escenario).',
      ejemplo: 'Cuando intenta entrar con el usuario «bloqueado»',
      async ejecutar(m, a) {
        const r = await m.banco.login(a.texto, m.banco.claveDe(a.texto));
        m.ultima = { operacion: 'ingreso', estado: r.estado, datos: r.datos };
        Object.assign(m, { usuario: String(a.texto).toLowerCase(), desafioDeIngreso: r.datos.idDesafio || null });
      },
    },

    // ── Entonces: el resultado esperado, con su dato ──
    {
      id: 'mensaje', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['ve el mensaje {texto}'],
      descripcion: 'Compara, letra por letra, el mensaje que el banco le muestra al cliente (el error o el aviso de la última operación).',
      ejemplo: 'Entonces ve el mensaje «El celular debe tener 10 dígitos y empezar por 3»',
      async ejecutar(m, a) {
        const obtenido = mensajeObtenido(m.ultima);
        if (obtenido.trim() !== a.texto.trim()) fallar('El mensaje no es el esperado', a.texto, obtenido);
      },
    },
    {
      id: 'comprobante', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['ve el comprobante {texto} con {otro:texto}', 've el comprobante con {texto}', 've el comprobante {texto}'],
      descripcion: 'La última recarga o transferencia salió con comprobante, y el comprobante dice esos textos (como en la pantalla: «Recarga exitosa», «Valor: $10.000», «Claro · 3001234567»).',
      ejemplo: 'Entonces ve el comprobante «Recarga exitosa» con «Valor: $10.000»',
      ejemplos: ['Entonces ve el comprobante «Recarga exitosa»', 'Entonces ve el comprobante con «Valor: $60.000»'],
      async ejecutar(m, a) {
        const texto = textoDelComprobante(m.ultima);
        const buscados = [a.texto, a.otro].filter((x) => x !== undefined);
        if (texto === null) fallar('No salió comprobante', buscados.map((b) => `«${b}»`).join(' y '), mensajeObtenido(m.ultima));
        const falta = buscados.find((b) => !texto.includes(b));
        if (falta !== undefined) fallar(`El comprobante no dice «${falta}»`, falta, texto.replace(/\n/g, ' · '));
      },
    },
    {
      id: 'pide-codigo', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['el banco le pide el {texto}'],
      descripcion: 'La última recarga quedó esperando el código de seguridad (más de $50.000).',
      ejemplo: 'Entonces el banco le pide el «Código de seguridad»',
      async ejecutar(m, a) {
        if (a.texto !== ETIQUETA_DEL_CODIGO) fallar(`El banco pide el «${ETIQUETA_DEL_CODIGO}»: así se llama en la pantalla`, ETIQUETA_DEL_CODIGO, a.texto);
        if (!m.ultima || m.ultima.estado !== 202 || m.ultima.operacion !== 'recarga') fallar('El banco no pidió el código', `el «${ETIQUETA_DEL_CODIGO}»`, mensajeObtenido(m.ultima));
      },
    },
    {
      id: 'no-pide-codigo', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['el banco no le pide el {texto}'],
      descripcion: 'La última recarga no quedó esperando el código de seguridad.',
      ejemplo: 'Y el banco no le pide el «Código de seguridad»',
      async ejecutar(m) {
        if (m.ultima && m.ultima.estado === 202 && m.ultima.operacion === 'recarga') fallar('El banco sí pidió el código', 'sin código', `el «${ETIQUETA_DEL_CODIGO}»`);
      },
    },
    {
      id: 'pide-coordenada', tipo: 'entonces', grupo: 'Firma con tarjeta de coordenadas',
      patrones: ['el banco le pide una coordenada de su tarjeta'],
      descripcion: 'La última transferencia quedó esperando la firma: el banco pidió una coordenada (cuál, lo decide el banco).',
      ejemplo: 'Entonces el banco le pide una coordenada de su tarjeta',
      async ejecutar(m) {
        const u = m.ultima;
        if (!u || u.operacion !== 'transferencia' || u.estado !== 202 || !u.datos.coordenada) fallar('El banco no pidió coordenada', 'una coordenada de la tarjeta', mensajeObtenido(u));
      },
    },
    {
      id: 'no-pide-coordenada', tipo: 'entonces', grupo: 'Firma con tarjeta de coordenadas',
      patrones: ['el banco no le pide la coordenada'],
      descripcion: 'La última transferencia no quedó esperando firma (por ejemplo, $200.000 o menos).',
      ejemplo: 'Entonces el banco no le pide la coordenada',
      async ejecutar(m) {
        const u = m.ultima;
        if (u && u.estado === 202 && u.datos && u.datos.coordenada) fallar('El banco sí pidió coordenada', 'sin coordenada', `la coordenada ${u.datos.coordenada}`);
      },
    },
    {
      id: 'saldo', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['su saldo de {producto} (queda|sigue) en {monto}'],
      descripcion: 'Pide las cuentas al banco y compara el saldo de esa cuenta.',
      ejemplo: 'Y su saldo de Ahorros queda en $1.490.000',
      ejemplos: ['Y su saldo de Ahorros sigue en $1.500.000'],
      async ejecutar(m, a) {
        const saldo = await saldoDe(m, a.producto);
        if (saldo !== a.monto) fallar(`El saldo de ${a.producto} no es el esperado`, pesos(a.monto), pesos(saldo));
      },
    },
    {
      id: 'entra', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['entra al banco y ve su nombre {texto}'],
      descripcion: 'El último intento de entrar abrió la sesión y el banco muestra ese nombre.',
      ejemplo: 'Entonces entra al banco y ve su nombre «Ana Pérez»',
      async ejecutar(m, a) {
        const u = m.ultima;
        if (!u || u.operacion !== 'ingreso' || u.estado !== 200 || !u.datos.token) fallar('No entró al banco', `entrar como «${a.texto}»`, mensajeObtenido(u));
        if (u.datos.nombre !== a.texto) fallar('El nombre no es el esperado', a.texto, u.datos.nombre);
      },
    },
  ];

  // ───────────── La fábrica de catálogos (taller, dic.) ─────────────
  /**
   * crearCatalogo({ pasos, tipos, nuevoMundo, sistema }) arma un catálogo con su buscar, sugerir, casos y ejecutar.
   * El del Banco Demo es el de siempre (lo que exporta este archivo); el taller arma otros con la misma máquina:
   * el de la ToolShop (laboratorio/catalogo-toolshop.js) y el del core bancario gemelo (laboratorio/catalogo-gemelo-core.js).
   * tipos: los parámetros extra de ese catálogo, que se suman a los de siempre.
   */
  function crearCatalogo({ pasos, tipos = {}, nuevoMundo: mundo = nuevoMundo, sistema = 'Banco Demo' }) {
  const PASOS = pasos;
  const TIPOS_DEL_CATALOGO = Object.assign({}, TIPOS, tipos);
  PASOS.forEach((p) => { p.compilados = p.patrones.map((x) => compilar(x, TIPOS_DEL_CATALOGO)); });

  // ───────────── Buscar un paso, o sugerir el más parecido ─────────────
  const PALABRA = /^\s*(Dado|Dada|Dados|Dadas|Cuando|Entonces|Y|E|Pero)\b\s*/i;
  const limpiar = (texto) => {
    const t = String(texto).replace(PALABRA, '').trim();
    return /[^»"”]\.$/.test(t) ? t.slice(0, -1).trim() : t; // un punto final sobra (salvo dentro de «comillas»)
  };

  function buscar(texto, tipo) {
    const t = limpiar(texto);
    const hallados = [];
    for (const p of PASOS) {
      for (const c of p.compilados) {
        const r = c.re.exec(t);
        if (!r) continue;
        const args = {};
        c.nombres.forEach((n, i) => { if (r[i + 1] !== undefined) args[n.nombre] = n.tipo.a(r[i + 1]); });
        hallados.push({ paso: p, args });
        break;
      }
    }
    // Si dos pasos sirven, gana el del mismo tipo (Dado, Cuando o Entonces).
    return hallados.find((h) => h.paso.tipo === tipo) || hallados[0] || null;
  }

  const normalizar = (t) => limpiar(t).toLowerCase()
    .replace(/«[^»]*»|"[^"]*"|“[^”]*”/g, '«»')
    .replace(/\$\s?[\d.]+/g, '$')
    .replace(/\d+(:\d+)?/g, '#')
    .replace(/\s+/g, ' ');

  function distancia(a, b) {
    const fila = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let previo = fila[0];
      fila[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const guardado = fila[j];
        fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, previo + (a[i - 1] === b[j - 1] ? 0 : 1));
        previo = guardado;
      }
    }
    return fila[b.length];
  }

  /** El paso del catálogo más parecido a un texto que no está: { paso, ejemplo, distancia }. */
  function sugerir(texto) {
    const n = normalizar(texto);
    let mejor = null;
    for (const p of PASOS) {
      for (const ej of [p.ejemplo].concat(p.ejemplos || [])) {
        const d = distancia(n, normalizar(ej));
        if (!mejor || d < mejor.distancia) mejor = { paso: p, ejemplo: ej, distancia: d };
      }
    }
    return mejor;
  }

  // ───────────── Del .feature a los casos que se ejecutan (una fila de Ejemplos = un caso) ─────────────
  const MARCADOR = /<([^<>]+)>/g;
  function llenar(texto, columnas, fila) {
    return String(texto).replace(MARCADOR, (todo, m) => {
      const i = columnas.indexOf(m.trim());
      return i > -1 && fila[i] !== undefined ? fila[i] : todo;
    });
  }

  /**
   * Los casos del texto, en orden: un Escenario es un caso; un Esquema da un caso por fila de «Ejemplos».
   * Cada caso: { titulo, id, etiquetas, linea, fila, pasos: [{ palabra, tipo, texto, textoCompleto, linea }], pendiente }
   * Los títulos salen únicos (si dos se llaman igual, se les agrega la línea o la fila): Playwright no corre títulos repetidos.
   */
  function casos(texto) {
    const salida = [];
    const vistos = {};
    const unico = (t, extra) => {
      let titulo = t;
      if (vistos[titulo]) titulo = `${t} (${extra})`;
      let k = 2;
      while (vistos[titulo]) titulo = `${t} (${extra} · ${k++})`;
      vistos[titulo] = true;
      return titulo;
    };
    Revisor.leer(texto).forEach((e) => {
      const id = (e.etiquetas.find((t) => /^@CP-\d{3}$/.test(t)) || '').replace('@', '') || null;
      let previo = null;
      const pasos = e.pasos.map((p) => {
        let tipo = p.tipo;
        if (/^(y|e|pero)$/.test(tipo)) tipo = previo || 'dado';
        if (/^dad/.test(tipo)) tipo = 'dado';
        previo = tipo;
        const palabra = (p.texto.match(PALABRA) || ['', ''])[1];
        return { palabra, tipo, texto: limpiar(p.texto), textoCompleto: p.texto.trim(), linea: p.linea, tabla: p.tabla ? p.tabla.map((f) => f.slice()) : null };
      });
      const columnas = (e.tablas.find((t) => t.columnas) || {}).columnas || [];
      const filas = [].concat(...e.tablas.map((t) => t.filas));
      const base = { id, etiquetas: e.etiquetas.slice(), linea: e.linea, esquema: e.esquema || e.tablas.length > 0 };
      const nombre = (t) => (id ? `${id} · ${t}` : t);
      if (!pasos.length) {
        salida.push(Object.assign({}, base, { titulo: unico(nombre(e.titulo), `línea ${e.linea}`), fila: null, pasos, pendiente: 'Todavía no tiene pasos' }));
      } else if (base.esquema && !filas.length) {
        salida.push(Object.assign({}, base, { titulo: unico(nombre(e.titulo), `línea ${e.linea}`), fila: null, pasos, pendiente: 'Es un Esquema sin filas en «Ejemplos»: cada fila es una prueba' }));
      } else if (base.esquema) {
        filas.forEach((f, k) => {
          const valores = {};
          columnas.forEach((c, i) => { valores[c] = f.celdas[i]; });
          salida.push(Object.assign({}, base, {
            titulo: unico(nombre(llenar(e.titulo, columnas, f.celdas)), `fila ${k + 1}`),
            fila: { numero: k + 1, linea: f.linea, valores },
            pasos: pasos.map((p) => Object.assign({}, p, { texto: llenar(p.texto, columnas, f.celdas), textoCompleto: llenar(p.textoCompleto, columnas, f.celdas), tabla: p.tabla ? p.tabla.map((t) => t.map((c) => llenar(c, columnas, f.celdas))) : null })),
            pendiente: null,
          }));
        });
      } else {
        salida.push(Object.assign({}, base, { titulo: unico(nombre(e.titulo), `línea ${e.linea}`), fila: null, pasos, pendiente: null }));
      }
    });
    return salida;
  }

  // ───────────── Ejecutar ─────────────
  const ahora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  /**
   * Ejecuta UN caso contra un banco (el adaptador). No lanza errores: devuelve el resultado paso a paso.
   * opciones.envolver(paso, correr): para que Playwright meta cada paso en un test.step (correr lanza si el paso falla).
   * opciones.omitir(paso): para mostrar los pasos que no se corrieron después de una falla.
   */
  async function ejecutarCaso(caso, banco, opciones = {}) {
    const envolver = opciones.envolver || ((paso, correr) => correr());
    const omitir = opciones.omitir || (async () => {});
    const resultado = { titulo: caso.titulo, id: caso.id, etiquetas: caso.etiquetas, linea: caso.linea, fila: caso.fila, estado: 'verde', pasos: [], mensaje: '' };
    if (caso.pendiente) {
      resultado.estado = 'pendiente';
      resultado.mensaje = caso.pendiente;
      resultado.pasos = caso.pasos.map((p) => ({ palabra: p.palabra, texto: p.textoCompleto, linea: p.linea, estado: 'omitido' }));
      return resultado;
    }
    const m = mundo(banco);
    let fallo = null;
    for (const p of caso.pasos) {
      const r = { palabra: p.palabra, texto: p.textoCompleto, linea: p.linea, estado: 'verde', paso: null };
      resultado.pasos.push(r);
      if (fallo) { r.estado = 'omitido'; await omitir(p); continue; }
      const hallado = buscar(p.texto, p.tipo);
      const inicio = ahora();
      try {
        await envolver(p, async () => {
          if (!hallado) {
            const s = sugerir(p.texto);
            r.estado = 'no definido';
            r.sugerencia = s ? s.ejemplo : null;
            throw new FallaDelPaso(`Paso no definido: «${p.textoCompleto}». No está en el catálogo de pasos.` + (s ? ` ¿Quisiste decir «${s.ejemplo}»?` : ''), 'un paso del catálogo', p.textoCompleto);
          }
          r.paso = hallado.paso.id;
          // Un paso con tabla de datos la recibe en a.tabla (las filas, con sus celdas).
          await hallado.paso.ejecutar(m, p.tabla ? Object.assign({}, hallado.args, { tabla: p.tabla }) : hallado.args);
        });
      } catch (e) {
        if (r.estado !== 'no definido') r.estado = 'rojo';
        r.mensaje = e.message;
        if (e.esperado !== undefined) { r.esperado = e.esperado; r.obtenido = e.obtenido; }
        fallo = r;
      }
      r.ms = Math.round(ahora() - inicio);
    }
    if (fallo) {
      resultado.estado = 'rojo';
      resultado.mensaje = `Línea ${fallo.linea} · ${fallo.texto}\n${fallo.mensaje}` + (fallo.esperado !== undefined && fallo.estado !== 'no definido' ? `\n  Esperado: ${fallo.esperado}\n  Obtenido: ${fallo.obtenido}` : '');
    }
    return resultado;
  }

  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  function resumir(escenarios) {
    const verdes = escenarios.filter((e) => e.estado === 'verde').length;
    const rojos = escenarios.filter((e) => e.estado === 'rojo').length;
    const pendientes = escenarios.filter((e) => e.estado === 'pendiente').length;
    const ejecutados = verdes + rojos;
    const texto = `${plural(ejecutados, 'escenario', 'escenarios')}, ${verdes} en verde, ${rojos} en rojo` + (pendientes ? ` (y ${plural(pendientes, 'sin ejecutar', 'sin ejecutar')}: les faltan pasos o Ejemplos)` : '');
    return { total: escenarios.length, ejecutados, verdes, rojos, pendientes, texto };
  }

  /**
   * Ejecuta todo el texto: cada caso con un banco NUEVO (crearBanco(caso) se llama una vez por caso).
   * alTerminar(resultado) se llama al terminar cada caso (para pintar el reporte mientras corre).
   */
  async function ejecutar(texto, crearBanco, opciones = {}) {
    const escenarios = [];
    for (const caso of casos(texto)) {
      const r = await ejecutarCaso(caso, caso.pendiente ? null : await crearBanco(caso), opciones);
      escenarios.push(r);
      if (opciones.alTerminar) await opciones.alTerminar(r);
    }
    return { fecha: new Date().toISOString(), resumen: resumir(escenarios), escenarios };
  }

  /** El reporte en Markdown, para pegar en Trello o Jira. */
  function aMarkdown(reporte, titulo) {
    const ICONO = { verde: '✓', rojo: '✗', 'no definido': '?', omitido: '–', pendiente: '…' };
    const l = [`## ${titulo || 'Ejecución de Gherkin · ' + sistema}`, '', `**${reporte.resumen.texto}**`, `Fecha: ${reporte.fecha.slice(0, 16).replace('T', ' ')} (UTC)`, ''];
    reporte.escenarios.forEach((e) => {
      l.push(`### ${ICONO[e.estado]} ${e.titulo}` + (e.estado === 'pendiente' ? ` · sin ejecutar: ${e.mensaje}` : ''));
      if (e.etiquetas && e.etiquetas.length) l.push(`Etiquetas: ${e.etiquetas.join(' ')}`);
      e.pasos.forEach((p) => {
        let linea = `- ${ICONO[p.estado]} ${p.texto}`;
        if (p.estado === 'no definido') linea += ` — **paso no definido**` + (p.sugerencia ? `; ¿quisiste decir «${p.sugerencia}»?` : '');
        else if (p.estado === 'rojo') linea += ` — **esperado:** ${p.esperado !== undefined ? p.esperado : '?'} · **obtenido:** ${p.obtenido !== undefined ? p.obtenido : p.mensaje}`;
        l.push(linea);
      });
      l.push('');
    });
    l.push(sistema === 'Banco Demo' ? '_Ejecutado con el catálogo de pasos del Bootcamp QA (laboratorio/catalogo-pasos.js) sobre el Banco Demo de práctica._' : `_Ejecutado con el catálogo de pasos del Bootcamp QA sobre ${sistema} (de práctica)._`);
    return l.join('\n');
  }


  const NOMBRE_TIPO = { dado: 'Dado', cuando: 'Cuando', entonces: 'Entonces' };
  /** El catálogo para mostrarlo (la pestaña «Catálogo de pasos» y la documentación). */
  const listar = () => PASOS.map((p) => ({ id: p.id, tipo: NOMBRE_TIPO[p.tipo], grupo: p.grupo, patrones: p.patrones.slice(), descripcion: p.descripcion, ejemplo: p.ejemplo, ejemplos: (p.ejemplos || []).slice() }));
  const parametros = () => Object.keys(TIPOS_DEL_CATALOGO).map((k) => ({ nombre: k, ayuda: TIPOS_DEL_CATALOGO[k].ayuda, ejemplo: TIPOS_DEL_CATALOGO[k].ej }));
  return { sistema, PASOS, listar, parametros, buscar, sugerir, casos, ejecutarCaso, ejecutar, resumir, aMarkdown };
  }

  // ───────────── El adaptador de la versión en línea (api-estatica.js), para el navegador ─────────────
  /**
   * La interfaz de banco sobre la versión en línea: api es la función de crearApiEstatica(almacen) y almacen,
   * el mismo almacén (ahí va el token, como lo guarda la pantalla de login).
   */
  function bancoEnLinea(api, almacen) {
    const post = (ruta, cuerpo) => api(ruta, { method: 'POST', body: JSON.stringify(cuerpo) });
    return {
      claveDe: () => 'Clave123', // la clave de práctica de la versión en línea (la misma para todos)
      login: (usuario, clave) => post('/api/login', { usuario, clave }),
      async otp(idDesafio, codigo) {
        const r = await post('/api/otp', { idDesafio, codigo });
        if (r.estado === 200) almacen.setItem('token', r.datos.token);
        return r;
      },
      async leerCodigo(usuario) {
        const { datos } = await api('/api/buzon?usuario=' + encodeURIComponent(usuario));
        if (!datos.length) fallar(`El buzón de SMS de ${usuario} está vacío`, 'un código en el buzón', 'buzón vacío');
        return datos[0].codigo;
      },
      cuentas: () => api('/api/cuentas'),
      transferir: (origen, destino, monto) => post('/api/transferencias', { origen, destino, monto }),
      recargar: (recarga) => post('/api/recargas', recarga),
      confirmarRecarga: (idDesafio, codigo) => post('/api/recargas/confirmar', { idDesafio, codigo }),
      inscribirBeneficiario: (cuenta) => post('/api/beneficiarios', { cuenta }),
      moverReloj: (cambio) => post('/api/pruebas/reloj', cambio),
      activarFirma: () => post('/api/pruebas/firma', {}),
      tarjeta: () => api('/api/pruebas/tarjeta'),
      firmar: (idFirma, valor) => post('/api/transferencias/firmar', { idFirma, valor }),
    };
  }

  /** Un almacén nuevo, en memoria, con la forma de localStorage: uno por escenario. */
  function almacenEnMemoria() {
    const datos = new Map();
    return {
      getItem: (k) => (datos.has(k) ? datos.get(k) : null),
      setItem: (k, v) => { datos.set(k, String(v)); },
      removeItem: (k) => { datos.delete(k); },
      clear: () => datos.clear(),
      key: (i) => Array.from(datos.keys())[i] ?? null,
      get length() { return datos.size; },
    };
  }

  const banco = crearCatalogo({ pasos: PASOS });
  const api = Object.assign({}, banco, { crearCatalogo, compilar, TIPOS, bancoEnLinea, almacenEnMemoria, pesos, FallaDelPaso });
  if (enNode) module.exports = api;
  else raiz.CatalogoDePasos = api;
})(typeof window !== 'undefined' ? window : globalThis);
