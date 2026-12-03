/*
 * EJECUTOR DE GHERKIN · CATÁLOGO DE PASOS DEL CORE BANCARIO GEMELO (proyecto final, dic.).
 *
 * Los pasos en español con los que se escribe y se EJECUTA, sin código, un escenario sobre el core de práctica
 * (laboratorio/gemelo-core.js): ingresar con filial, oficina y rol; consultar cuentas y saldos; registrar notas
 * crédito y débito; abrir cuentas de persona natural.
 *
 * Tiene el MISMO formato que el catálogo del Banco Demo (laboratorio/catalogo-pasos.js) y lo arma la misma máquina:
 *   const Catalogo = require('./catalogo-pasos.js');            // en el navegador: window.CatalogoDePasos
 *   const Gemelo = require('./catalogo-gemelo-core.js');        // en el navegador: window.CatalogoGemeloCore
 *   const catalogo = Catalogo.crearCatalogo({ pasos: Gemelo.PASOS, tipos: Gemelo.TIPOS, nuevoMundo: Gemelo.nuevoMundo, sistema: Gemelo.sistema });
 *   const reporte = await catalogo.ejecutar(textoDelFeature, () => Gemelo.crearSistema());   // un core NUEVO por escenario
 *
 * Cada paso: { id, tipo: 'dado'|'cuando'|'entonces', grupo, patrones, descripcion, ejemplo, ejemplos?, ejecutar(m, a) }.
 *   m: el «mundo» del escenario (lo que los pasos comparten: el core, la sesión, la última respuesta, la cuenta en foco).
 *   a: los parámetros que el patrón leyó del texto ({cuenta}, {valor}, {texto}…).
 * Un paso falla lanzando un error con .esperado y .obtenido: el ejecutor los muestra en el reporte.
 *
 * JavaScript simple (ES2019): corre en Edge tal cual, sin compilar.
 */
(function (raiz) {
  const enNode = typeof module !== 'undefined' && module.exports;
  /** El core se busca al usarlo (no al cargar el archivo): así no importa en qué orden se cargan los scripts. */
  const gemelo = () => (enNode ? require('./gemelo-core.js') : raiz.GemeloCore);

  // ───────────── Las fallas: lo esperado contra lo obtenido ─────────────
  function fallar(mensaje, esperado, obtenido) {
    const e = new Error(mensaje);
    e.name = 'FallaDelPaso';
    e.esperado = esperado;
    e.obtenido = obtenido;
    throw e;
  }

  // ───────────── Ayudas ─────────────
  const sinTildes = (t) => String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const usuarioDe = (nombre) => sinTildes(nombre).trim().toLowerCase();
  /** 35000 → «35000.00» (como se escribe en el escenario). */
  const dos = (n) => (typeof n === 'number' ? n.toFixed(2) : String(n));
  const centavos = (n) => Math.round(Number(n) * 100);
  /** «ahorros» → «Ahorros»: el producto como lo escribe el core. */
  const producto = (p) => (p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : p);

  /** Lo último que el core le dijo al usuario: el error, o el aviso de una operación que sí pasó. */
  function mensajeObtenido(u) {
    if (!u) return '(todavía no hizo nada)';
    if (u.datos && u.datos.error) return u.datos.error;
    if (u.datos && u.datos.mensaje) return u.datos.mensaje;
    return `(sin mensaje · respuesta ${u.estado})`;
  }

  const exigirSesion = (m) => {
    if (!m.sesion) fallar('Primero hay que ingresar al core: «Dado que Marta es operadora de depósitos»', 'la sesión abierta', 'sin sesión');
  };

  /** Ingresa al core; si debe entrar y no entra, el paso falla. */
  async function ingresar(m, a, debeEntrar) {
    const usuario = usuarioDe(a.usuario);
    const r = await m.core.ingresar({ usuario, clave: m.core.claveDe(usuario), ambiente: 'pruebas', filial: a.filial, oficina: a.oficina, rol: a.rol });
    m.ultima = { operacion: 'ingreso', estado: r.estado, datos: r.datos };
    m.sesion = r.estado === 200 ? r.datos : null;
    m.usuario = usuario;
    if (debeEntrar && r.estado !== 200) fallar(`${a.usuario} no pudo ingresar al core`, `ingresar con ${a.filial}, ${a.oficina} y ${a.rol}`, `${r.estado} · ${mensajeObtenido(m.ultima)}`);
  }

  /** La oficina → su filial (para los atajos que solo dicen la oficina). */
  const FILIAL_DE = { 'oficina principal': 'Filial Centro', 'oficina norte': 'Filial Centro', 'oficina sur': 'Filial Sur' };
  const ROL_ADMIN = 'ADMINISTRADOR DEPOSITOS A LA VISTA';

  /** La cuenta, consultada de nuevo en el core (así el saldo es el de ahora, no el de antes). */
  async function cuentaActual(m, numero) {
    exigirSesion(m);
    const n = numero || m.cuenta;
    if (!n) fallar('No hay una cuenta en foco: consulta una cuenta antes, o di cuál («de la cuenta 9100000001»)', 'una cuenta', 'ninguna');
    const r = await m.core.buscarCuenta(n);
    if (r.estado !== 200) fallar(`No se pudo consultar la cuenta ${n}`, 'la cuenta', `${r.estado} · ${r.datos.error || ''}`);
    return r.datos;
  }

  const CAMPO_DE_SALDO = { disponible: 'disponible', contable: 'saldoContable', retenido: 'retenido' };

  /** Los nombres de las columnas de la tabla de apertura → los datos de abrirCuenta. */
  const CAMPOS_DE_APERTURA = { cedula: 'cedula', producto: 'producto', moneda: 'moneda', oficial: 'oficial', categoria: 'categoria', origen: 'origen', rol: 'rol' };
  /** La tabla de datos (vertical «| cédula | 9900000005 |» o con encabezado) → { cedula, producto, … }. */
  function datosDeLaTabla(tabla) {
    const nombre = (t) => CAMPOS_DE_APERTURA[usuarioDe(t).replace(/[«»"]/g, '')];
    const limpio = (t) => String(t).trim().replace(/^[«"“](.*)[»"”]$/, '$1');
    const datos = {};
    const vertical = tabla.every((f) => f.length === 2 && nombre(f[0]));
    if (vertical) tabla.forEach((f) => { datos[nombre(f[0])] = limpio(f[1]); });
    else {
      if (tabla.length < 2) fallar('La tabla necesita una fila de encabezados y una de datos', 'cédula | producto | moneda | oficial', JSON.stringify(tabla));
      tabla[0].forEach((col, i) => { if (nombre(col)) datos[nombre(col)] = limpio(tabla[1][i]); });
    }
    return datos;
  }

  async function abrir(m, datos) {
    exigirSesion(m);
    const r = await m.core.abrirCuenta(datos);
    m.ultima = { operacion: 'apertura', estado: r.estado, datos: r.datos };
    m.cuentaNueva = r.estado === 201 ? r.datos : null;
  }

  // ───────────── Los parámetros propios de este catálogo ─────────────
  // Se suman a los de siempre ({texto}, {cuenta}, {valor}, {usuario}, {producto}, {numero}…).
  // Ojo: dentro de un tipo, los paréntesis van como (?:…), para no correr los parámetros.
  const TIPOS = {
    cedula: { re: '\\d{6,12}', a: String, ayuda: 'la cédula ficticia del cliente, solo dígitos', ej: '9900000005' },
    tipoNota: {
      re: 'crédito|credito|débito|debito',
      a: (t) => (/^cr/i.test(t) ? 'crédito' : 'débito'),
      ayuda: 'crédito o débito', ej: 'crédito',
    },
    moneda: {
      re: '«?(?:PESOS|DOLARES|DÓLARES)»?',
      a: (t) => sinTildes(t.replace(/[«»]/g, '')).toUpperCase(),
      ayuda: 'PESOS o DOLARES', ej: 'PESOS',
    },
    saldo: { re: 'disponible|contable|retenido', a: (t) => t.toLowerCase(), ayuda: 'disponible, contable o retenido', ej: 'disponible' },
    // El monto de una nota se le pasa al core TAL CUAL (como texto): así el core puede rechazar 0, negativos y 3 decimales.
    importe: {
      re: '-?\\$?\\s?\\d+(?:[.,]\\d+)?',
      a: (t) => t.replace(/[$\s]/g, '').replace(',', '.'),
      ayuda: 'el monto de la nota, con punto decimal y sin separador de miles', ej: '25000.50',
    },
    condicion: {
      re: 'no tiene cuentas|es menor de edad|está en lista restrictiva|esta en lista restrictiva|cumple 18 años hoy|es persona jurídica|es persona juridica',
      a: (t) => sinTildes(t).toLowerCase(),
      ayuda: 'no tiene cuentas, es menor de edad, está en lista restrictiva, cumple 18 años hoy o es persona jurídica',
      ej: 'no tiene cuentas',
    },
  };

  /** Cada condición del cliente y cómo se comprueba con lo que devuelve buscarCliente. */
  const CONDICIONES = {
    'no tiene cuentas': (c) => c.cuentas.length === 0,
    'es menor de edad': (c) => c.edad < 18,
    'esta en lista restrictiva': (c) => c.listaRestrictiva === true,
    'cumple 18 anos hoy': (c, hoy) => c.edad === 18 && c.nacimiento.slice(5) === String(hoy).slice(5),
    'es persona juridica': (c) => c.tipoPersona === 'Jurídica',
  };

  // ───────────── El mundo de cada escenario ─────────────
  function nuevoMundo(core) {
    return { core, usuario: null, sesion: null, ultima: null, cuenta: null, cuentaNueva: null };
  }

  /** El sistema contra el que se ejecuta: un core NUEVO (se llama una vez por escenario o fila). */
  function crearSistema() {
    return gemelo().crearCore();
  }

  // ───────────── EL CATÁLOGO ─────────────
  const PASOS = [
    // ── Dado: la precondición ──
    {
      id: 'core-usuario', tipo: 'dado', grupo: 'Ingreso',
      patrones: ['que {usuario} tiene usuario en el core de pruebas'],
      descripcion: 'Comprueba que el usuario existe en el core de práctica (Marta o Andrés). No abre la sesión.',
      ejemplo: 'Dado que Marta tiene usuario en el core de pruebas',
      async ejecutar(m, a) {
        if (!m.core.existeUsuario(usuarioDe(a.usuario))) fallar(`El core de práctica no tiene a «${a.usuario}»`, 'Marta o Andrés', a.usuario);
      },
    },
    {
      id: 'core-ingreso', tipo: 'dado', grupo: 'Ingreso',
      patrones: ['que {usuario} ingresó al core con la filial {filial:texto}, la oficina {oficina:texto} y el rol {rol:texto}'],
      descripcion: 'Ingresa al core con usuario, clave del ambiente, filial, oficina y rol. Si no logra entrar, el paso queda en rojo.',
      ejemplo: 'Dado que Marta ingresó al core con la filial «Filial Centro», la oficina «Oficina Principal» y el rol «ADMINISTRADOR DEPOSITOS A LA VISTA»',
      async ejecutar(m, a) { await ingresar(m, a, true); },
    },
    {
      id: 'core-operadora', tipo: 'dado', grupo: 'Ingreso',
      patrones: ['que {usuario} es (operadora|operador) de depósitos en la {oficina:texto}', 'que {usuario} es (operadora|operador) de depósitos'],
      descripcion: 'Atajo: ingresa con el rol «ADMINISTRADOR DEPOSITOS A LA VISTA» (consulta, notas y aperturas). Sin decir la oficina, entra a la «Oficina Principal» de la «Filial Centro».',
      ejemplo: 'Dado que Marta es operadora de depósitos',
      ejemplos: ['Dado que Marta es operadora de depósitos en la «Oficina Norte»'],
      async ejecutar(m, a) {
        const oficina = a.oficina || 'Oficina Principal';
        await ingresar(m, { usuario: a.usuario, filial: FILIAL_DE[oficina.toLowerCase()] || 'Filial Centro', oficina, rol: ROL_ADMIN }, true);
      },
    },
    {
      id: 'core-consulta', tipo: 'dado', grupo: 'Ingreso',
      patrones: ['que {usuario} solo tiene el rol de consulta'],
      descripcion: 'Atajo: ingresa a la «Oficina Principal» de la «Filial Centro» con el rol «CONSULTA» (puede consultar; no registra notas ni abre cuentas).',
      ejemplo: 'Dado que Andrés solo tiene el rol de consulta',
      async ejecutar(m, a) { await ingresar(m, { usuario: a.usuario, filial: 'Filial Centro', oficina: 'Oficina Principal', rol: 'CONSULTA' }, true); },
    },
    {
      id: 'core-tiene-saldo', tipo: 'dado', grupo: 'Cuentas y saldos',
      patrones: [
        '[que ]la cuenta {cuenta} tiene saldo contable {contable:valor}, retenido {retenido:valor} y disponible {disponible:valor}',
        '[que ]la cuenta {cuenta} tiene disponible {disponible:valor}',
      ],
      descripcion: 'Con la sesión abierta, consulta la cuenta y comprueba sus saldos al empezar. Desde aquí, esa es la cuenta «en foco» de los pasos que no dicen cuál.',
      ejemplo: 'Y que la cuenta 9100000002 tiene disponible 35000.00',
      ejemplos: ['Y que la cuenta 9100000004 tiene saldo contable 30000.00, retenido 10000.00 y disponible 20000.00'],
      async ejecutar(m, a) {
        const c = await cuentaActual(m, a.cuenta);
        m.cuenta = c.numero;
        [['contable', 'saldoContable'], ['retenido', 'retenido'], ['disponible', 'disponible']].forEach(([arg, campo]) => {
          if (a[arg] !== undefined && centavos(c[campo]) !== centavos(a[arg])) fallar(`El saldo ${arg} de la cuenta ${c.numero} al empezar no es el del escenario`, dos(a[arg]), dos(c[campo]));
        });
      },
    },
    {
      id: 'core-cliente', tipo: 'dado', grupo: 'Clientes',
      patrones: ['que el cliente con cédula {cedula} ya tiene una cuenta de {producto} en {moneda}', 'que el cliente con cédula {cedula} {condicion}'],
      descripcion: 'Con la sesión abierta, comprueba en el core cómo está el cliente antes de empezar: no tiene cuentas, es menor de edad, está en lista restrictiva, cumple 18 años hoy, es persona jurídica, o ya tiene una cuenta de ese producto y moneda.',
      ejemplo: 'Y que el cliente con cédula 9900000005 no tiene cuentas',
      ejemplos: ['Y que el cliente con cédula 9900000002 ya tiene una cuenta de Ahorros en DOLARES'],
      async ejecutar(m, a) {
        exigirSesion(m);
        const r = await m.core.buscarCliente(a.cedula);
        if (r.estado !== 200) fallar(`No se pudo consultar el cliente ${a.cedula}`, 'el cliente', `${r.estado} · ${r.datos.error || ''}`);
        const cli = r.datos;
        if (a.producto) {
          const n = cli.cuentas.filter((c) => c.tipo === producto(a.producto) && c.moneda === a.moneda && c.estado !== 'Cancelada').length;
          if (n < 1) fallar(`El cliente ${a.cedula} no tiene cuenta de ${a.producto} en ${a.moneda}`, `una cuenta de ${a.producto} en ${a.moneda}`, `${n}`);
          return;
        }
        if (!CONDICIONES[a.condicion](cli, m.core.fecha)) {
          fallar(`El cliente ${a.cedula} no cumple la condición del escenario`, a.condicion, `${cli.tipoPersona}, ${cli.edad} años, ${cli.cuentas.length} cuentas, lista restrictiva: ${cli.listaRestrictiva ? 'sí' : 'no'}`);
        }
      },
    },

    // ── Cuando: lo que hace el usuario ──
    {
      id: 'core-intenta-ingresar', tipo: 'cuando', grupo: 'Ingreso',
      patrones: ['{usuario} (ingresa|intenta ingresar) al core con la filial {filial:texto}, la oficina {oficina:texto} y el rol {rol:texto}'],
      descripcion: 'Intenta ingresar con esa filial, oficina y rol (la clave es la del ambiente de pruebas: nunca va en el escenario). Si el core lo rechaza, el mensaje queda para el «Entonces».',
      ejemplo: 'Cuando Marta ingresa al core con la filial «Filial Centro», la oficina «Oficina Norte» y el rol «CONSULTA»',
      ejemplos: ['Cuando Andrés intenta ingresar al core con la filial «Filial Centro», la oficina «Oficina Principal» y el rol «ADMINISTRADOR DEPOSITOS A LA VISTA»'],
      async ejecutar(m, a) { await ingresar(m, a, false); },
    },
    {
      id: 'core-consulta-cuenta', tipo: 'cuando', grupo: 'Cuentas y saldos',
      patrones: ['consulta la cuenta {cuenta}'],
      descripcion: 'Consulta la cuenta en el core: tipo, estado, moneda y saldos (contable, retenido y disponible). Queda como la cuenta en foco.',
      ejemplo: 'Cuando consulta la cuenta 9100000001',
      async ejecutar(m, a) {
        exigirSesion(m);
        const r = await m.core.buscarCuenta(a.cuenta);
        m.ultima = { operacion: 'consulta', estado: r.estado, datos: r.datos };
        m.cuenta = a.cuenta;
      },
    },
    {
      id: 'core-nota', tipo: 'cuando', grupo: 'Notas crédito y débito',
      patrones: [
        'registra una nota [de ]{tipoNota} a la cuenta {cuenta} por {monto:importe} con la causa {causa:texto}[ y el concepto {concepto:texto}]',
        'registra una nota [de ]{tipoNota} por {monto:importe} con la causa {causa:texto}[ y el concepto {concepto:texto}]',
      ],
      descripcion: 'Registra una nota crédito o débito. La causa va con su código («101 - Depósito en efectivo» o solo «101»). Sin decir la cuenta, va a la cuenta en foco. El monto va con punto decimal y sin separador de miles (25000.50).',
      ejemplo: 'Cuando registra una nota de crédito por 25000.50 con la causa «101 - Depósito en efectivo»',
      ejemplos: [
        'Cuando registra una nota de débito a la cuenta 9100000002 por 100.00 con la causa «201 - Retiro en ventanilla»',
        'Cuando registra una nota de crédito por 3000.00 con la causa «416 - Transferencia recibida del exterior» y el concepto «Giro familiar de práctica»',
        'Cuando registra una nota débito a la cuenta 9100000001 por 500.00 con la causa «402 - Transferencia enviada al exterior» y el concepto «Pago a proveedor de práctica»',
      ],
      async ejecutar(m, a) {
        exigirSesion(m);
        const cuenta = a.cuenta || m.cuenta;
        if (!cuenta) fallar('No hay una cuenta en foco: di a qué cuenta va la nota («a la cuenta 9100000001»)', 'una cuenta', 'ninguna');
        m.cuenta = cuenta;
        const r = await m.core.nota({ cuenta, tipo: a.tipoNota, causa: a.causa, monto: a.monto, concepto: a.concepto });
        m.ultima = { operacion: 'nota', estado: r.estado, datos: r.datos };
      },
    },
    {
      id: 'core-abre-cuenta', tipo: 'cuando', grupo: 'Apertura de cuentas',
      patrones: [
        'abre una cuenta de {producto} en {moneda} para la cédula {cedula} con el oficial {oficial:texto} y la categoría {categoria:texto}',
        'abre una cuenta de {producto} en {moneda} para la cédula {cedula} con el oficial {oficial:texto}',
      ],
      descripcion: 'Abre una cuenta para una persona natural. Sin decir la categoría, es «Estándar». El oficial tiene que ser de la oficina de la sesión.',
      ejemplo: 'Cuando abre una cuenta de Ahorros en PESOS para la cédula 9900000005 con el oficial «Oficial Demo 1»',
      ejemplos: ['Cuando abre una cuenta de Corriente en PESOS para la cédula 9900000005 con el oficial «Oficial Demo 2» y la categoría «Nómina»'],
      async ejecutar(m, a) {
        await abrir(m, { cedula: a.cedula, producto: a.producto, moneda: a.moneda, oficial: a.oficial, categoria: a.categoria });
      },
    },
    {
      id: 'core-abre-cuenta-tabla', tipo: 'cuando', grupo: 'Apertura de cuentas',
      patrones: ['abre una cuenta con estos datos[:]'],
      descripcion: 'La misma apertura, con los datos en una tabla debajo del paso: | cédula | 9900000005 |, | producto | Ahorros |, | moneda | PESOS |, | oficial | Oficial Demo 1 | (y si quieres: categoría, origen, rol). También sirve con una fila de encabezados y una de datos.',
      ejemplo: 'Cuando abre una cuenta con estos datos:',
      async ejecutar(m, a) {
        if (!a.tabla || !a.tabla.length) fallar('Este paso lleva la tabla de datos debajo (| cédula | 9900000005 | …)', 'una tabla de datos', 'sin tabla');
        await abrir(m, datosDeLaTabla(a.tabla));
      },
    },

    // ── Entonces: el resultado esperado, con su dato ──
    {
      id: 'core-mensaje', tipo: 'entonces', grupo: 'Resultados',
      patrones: ['ve el mensaje {texto}'],
      descripcion: 'Compara, letra por letra, el mensaje que muestra el core (el error o el aviso de la última operación).',
      ejemplo: 'Entonces ve el mensaje «Cuenta creada correctamente»',
      async ejecutar(m, a) {
        const obtenido = mensajeObtenido(m.ultima);
        if (obtenido.trim() !== a.texto.trim()) fallar('El mensaje no es el esperado', a.texto, obtenido);
      },
    },
    {
      id: 'core-ambiente', tipo: 'entonces', grupo: 'Ingreso',
      patrones: ['ve el indicador de ambiente {texto}'],
      descripcion: 'El último ingreso abrió la sesión y el core muestra ese ambiente (el core de práctica solo tiene «pruebas»).',
      ejemplo: 'Entonces ve el indicador de ambiente «pruebas»',
      async ejecutar(m, a) {
        if (!m.sesion) fallar('No ingresó al core', `el ambiente «${a.texto}»`, mensajeObtenido(m.ultima));
        if (m.sesion.ambiente !== a.texto) fallar('El ambiente no es el esperado', a.texto, m.sesion.ambiente);
      },
    },
    {
      id: 'core-ve-cuenta', tipo: 'entonces', grupo: 'Cuentas y saldos',
      patrones: ['ve la cuenta de {producto} en {moneda} en estado {texto}', 've la cuenta de {producto} en estado {texto}'],
      descripcion: 'La última consulta encontró la cuenta, y es de ese producto (y moneda, si el paso la dice) en ese estado: Activa, Inactiva, Bloqueada o Cancelada.',
      ejemplo: 'Entonces ve la cuenta de Ahorros en estado «Activa»',
      ejemplos: ['Entonces ve la cuenta de Ahorros en DOLARES en estado «Cancelada»'],
      async ejecutar(m, a) {
        const u = m.ultima;
        if (!u || u.operacion !== 'consulta' || u.estado !== 200) fallar('La consulta no trajo la cuenta', `una cuenta de ${a.producto}`, mensajeObtenido(u));
        const d = u.datos;
        const esperado = [producto(a.producto), a.moneda, a.texto].filter(Boolean).join(' · ');
        const obtenido = [d.tipo, a.moneda ? d.moneda : null, d.estado].filter(Boolean).join(' · ');
        if (esperado !== obtenido) fallar(`La cuenta ${d.numero} no es la esperada`, esperado, obtenido);
      },
    },
    {
      id: 'core-saldo', tipo: 'entonces', grupo: 'Cuentas y saldos',
      patrones: ['el saldo {saldo} de la cuenta {cuenta} (es|queda en|sigue en) {valor}', 'el saldo {saldo} (es|queda en|sigue en) {valor}'],
      descripcion: 'Consulta la cuenta de nuevo y compara ese saldo (disponible, contable o retenido). Sin decir la cuenta, es la cuenta en foco.',
      ejemplo: 'Entonces el saldo disponible queda en 1525000.50',
      ejemplos: ['Y el saldo contable es 30000.00', 'Y el saldo disponible de la cuenta 9100000001 sigue en 1500000.00'],
      async ejecutar(m, a) {
        const c = await cuentaActual(m, a.cuenta);
        const obtenido = c[CAMPO_DE_SALDO[a.saldo]];
        if (centavos(obtenido) !== centavos(a.valor)) fallar(`El saldo ${a.saldo} de la cuenta ${c.numero} no es el esperado`, dos(a.valor), dos(obtenido));
      },
    },
    {
      id: 'core-nota-queda', tipo: 'entonces', grupo: 'Notas crédito y débito',
      patrones: ['la nota queda {texto}'],
      descripcion: 'El estado de la última nota: «Aplicada» (movió el saldo), «Pendiente de autorización» (más de 50000.00: no mueve el saldo) o «Rechazada» (el core no la aceptó).',
      ejemplo: 'Entonces la nota queda «Pendiente de autorización»',
      async ejecutar(m, a) {
        const u = m.ultima;
        if (!u || u.operacion !== 'nota') fallar('No se registró ninguna nota', a.texto, mensajeObtenido(u));
        const obtenido = u.datos.error ? `Rechazada (${u.datos.error})` : u.datos.estado;
        const comparable = u.datos.error ? 'Rechazada' : u.datos.estado;
        if (comparable !== a.texto) fallar('La nota no quedó en el estado esperado', a.texto, obtenido);
      },
    },
    {
      id: 'core-cuenta-nueva', tipo: 'entonces', grupo: 'Apertura de cuentas',
      patrones: [
        'la cuenta nueva aparece en la consulta como {producto} en {moneda} en estado {texto}',
        'la cuenta nueva aparece en la consulta como {producto} en {moneda}',
        'la cuenta nueva aparece en la consulta',
      ],
      descripcion: 'Consulta en el core el número que dio la apertura: la cuenta tiene que existir, con disponible 0.00, en el estado del paso (sin decirlo: «Activa») y del producto y la moneda, si el paso los dice.',
      ejemplo: 'Y la cuenta nueva aparece en la consulta como Ahorros en PESOS en estado «Activa»',
      ejemplos: ['Y la cuenta nueva aparece en la consulta como Corriente en DOLARES', 'Y la cuenta nueva aparece en la consulta'],
      async ejecutar(m, a) {
        if (!m.cuentaNueva) fallar('La apertura no dio un número de cuenta', 'una cuenta creada (201)', mensajeObtenido(m.ultima));
        const n = m.cuentaNueva.numero;
        const r = await m.core.buscarCuenta(n);
        if (r.estado !== 200) fallar(`La cuenta nueva ${n} no aparece en la consulta`, `la cuenta ${n}`, `${r.estado} · ${r.datos.error || ''}`);
        const d = r.datos;
        const esperado = [producto(a.producto), a.moneda, a.texto || 'Activa', '0.00'].filter(Boolean).join(' · ');
        const obtenido = [a.producto ? d.tipo : null, a.moneda ? d.moneda : null, d.estado, dos(d.disponible)].filter(Boolean).join(' · ');
        if (esperado !== obtenido) fallar(`La cuenta nueva ${n} no es la esperada`, esperado, obtenido);
        m.cuenta = n;
      },
    },
    {
      id: 'core-cliente-cuentas', tipo: 'entonces', grupo: 'Clientes',
      patrones: ['el cliente con cédula {cedula} (tiene|sigue con) {numero} (cuenta|cuentas) de {producto} en {moneda}'],
      descripcion: 'Consulta el cliente y cuenta sus cuentas de ese producto y moneda (sin contar las canceladas).',
      ejemplo: 'Y el cliente con cédula 9900000002 sigue con 1 cuenta de Ahorros en DOLARES',
      async ejecutar(m, a) {
        exigirSesion(m);
        const r = await m.core.buscarCliente(a.cedula);
        if (r.estado !== 200) fallar(`No se pudo consultar el cliente ${a.cedula}`, 'el cliente', `${r.estado} · ${r.datos.error || ''}`);
        const n = r.datos.cuentas.filter((c) => c.tipo === producto(a.producto) && c.moneda === a.moneda && c.estado !== 'Cancelada').length;
        if (n !== a.numero) fallar(`El cliente ${a.cedula} no tiene las cuentas esperadas de ${a.producto} en ${a.moneda}`, String(a.numero), String(n));
      },
    },
  ];

  const api = { sistema: 'Core bancario de práctica', TIPOS, PASOS, nuevoMundo, crearSistema };
  if (enNode) module.exports = api;
  else raiz.CatalogoGemeloCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
