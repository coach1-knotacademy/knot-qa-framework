/*
 * CORE BANCARIO GEMELO · un core de depósitos DE PRÁCTICA (proyecto final, dic.).
 *
 * Regla del curso: nunca se automatiza ni se imita un sistema real. Este es un GEMELO NEUTRO del mismo flujo
 * que usa un equipo de depósitos (ingresar con filial, oficina y rol; consultar cuentas; registrar notas crédito
 * y débito; abrir cuentas de persona natural). Todo es inventado: usuarios, oficinas, clientes, cédulas y cuentas
 * son de práctica (las cuentas empiezan por 91 y las cédulas por 99).
 *
 * No hay servidor: todo vive en memoria. crearCore() entrega un core NUEVO con los datos sembrados, así cada
 * escenario empieza igual y ninguno ensucia al siguiente.
 *
 * Cada operación es async y responde como una API: { estado, datos }.
 *   estado: el código tipo HTTP (200 bien, 201 creado, 202 en espera, 400 datos mal enviados, 401 sin sesión,
 *           403 sin permiso, 404 no existe, 409 choca con el estado de la cuenta, 422 regla de negocio).
 *   datos:  lo que devuelve el core; en un error, datos.error trae el mensaje EXACTO que ve el usuario.
 *
 * Lo usan:
 *   - el ejecutor de Gherkin en el navegador (window.GemeloCore, sin instalar nada),
 *   - Node y Playwright (require('./gemelo-core.js')), con el catálogo laboratorio/catalogo-gemelo-core.js.
 * Es JavaScript simple (ES2019): corre en Edge tal cual, sin compilar.
 */
(function (raiz) {
  // ───────────── Constantes del core de práctica ─────────────
  const AMBIENTE = 'pruebas';
  const CLAVE_DE_PRACTICA = 'Practica.2026'; // la misma para todos los usuarios; nunca va escrita en un escenario
  const FECHA_DEL_CORE = '2026-12-01'; // la fecha contable fija del core: la edad se calcula contra ella
  const UMBRAL_DE_AUTORIZACION = 5000000; // en centavos: 50000.00. Una nota de MÁS de 50000.00 espera autorización
  const ROL_ADMIN = 'ADMINISTRADOR DEPOSITOS A LA VISTA';
  const ROL_CONSULTA = 'CONSULTA';

  /** Lo que puede hacer cada rol. */
  const PERMISOS = {
    [ROL_ADMIN]: { consultar: true, notas: true, abrir: true },
    [ROL_CONSULTA]: { consultar: true, notas: false, abrir: false },
  };

  /** Las filiales y sus oficinas. */
  const FILIALES = {
    'Filial Centro': ['Oficina Principal', 'Oficina Norte'],
    'Filial Sur': ['Oficina Sur'],
  };

  /** Los usuarios de práctica: a qué oficinas de qué filial entran y qué roles tienen. */
  const USUARIOS = {
    marta: { nombre: 'Marta Demo', accesos: { 'Filial Centro': ['Oficina Principal', 'Oficina Norte'] }, roles: [ROL_ADMIN, ROL_CONSULTA] },
    andres: { nombre: 'Andrés Demo', accesos: { 'Filial Centro': ['Oficina Principal'], 'Filial Sur': ['Oficina Sur'] }, roles: [ROL_CONSULTA] },
  };

  /** Los oficiales de cuenta, cada uno en su oficina. */
  const OFICIALES = {
    'Oficial Demo 1': 'Oficina Principal',
    'Oficial Demo 2': 'Oficina Principal',
    'Oficial Demo 3': 'Oficina Norte',
    'Oficial Demo 4': 'Oficina Sur',
  };

  /**
   * El catálogo de causas de las notas.
   *   naturaleza: si la causa suma (crédito) o resta (débito) en la cuenta.
   *   aplicaA:    en qué tipo de nota se puede usar.
   *   concepto:   true si la causa exige escribir un concepto.
   */
  const CAUSAS = [
    { codigo: '101', nombre: 'Depósito en efectivo', naturaleza: 'crédito', aplicaA: ['crédito'], concepto: false },
    { codigo: '105', nombre: 'Ajuste a favor del cliente', naturaleza: 'crédito', aplicaA: ['crédito'], concepto: true },
    { codigo: '416', nombre: 'Transferencia recibida del exterior', naturaleza: 'crédito', aplicaA: ['crédito', 'débito'], concepto: true },
    { codigo: '201', nombre: 'Retiro en ventanilla', naturaleza: 'débito', aplicaA: ['débito'], concepto: false },
    { codigo: '205', nombre: 'Cobro de comisión', naturaleza: 'débito', aplicaA: ['débito'], concepto: false },
    { codigo: '210', nombre: 'Ajuste en contra del cliente', naturaleza: 'débito', aplicaA: ['débito'], concepto: true },
    { codigo: '402', nombre: 'Transferencia enviada al exterior', naturaleza: 'débito', aplicaA: ['débito'], concepto: true },
  ];

  const PRODUCTOS = ['Ahorros', 'Corriente'];
  const MONEDAS = ['PESOS', 'DOLARES'];
  const CATEGORIAS = ['Estándar', 'Preferencial', 'Nómina'];
  /** Los libros donde el core registra las cuentas, por producto y categoría. */
  const LIBROS = { Ahorros: ['Estándar', 'Preferencial', 'Nómina'], Corriente: ['Estándar', 'Nómina'] };

  /** Los clientes de práctica (cédulas ficticias que empiezan por 99). */
  const CLIENTES = [
    { cedula: '9900000001', nombre: 'Cliente Demo Uno', tipoPersona: 'Natural', nacimiento: '1990-05-10', listaRestrictiva: false },
    { cedula: '9900000002', nombre: 'Cliente Demo Dos', tipoPersona: 'Natural', nacimiento: '1985-08-22', listaRestrictiva: false },
    { cedula: '9900000003', nombre: 'Cliente Demo Tres', tipoPersona: 'Natural', nacimiento: '2008-12-02', listaRestrictiva: false }, // cumple 18 mañana
    { cedula: '9900000004', nombre: 'Cliente Demo Cuatro', tipoPersona: 'Natural', nacimiento: '1979-03-15', listaRestrictiva: true },
    { cedula: '9900000005', nombre: 'Cliente Demo Cinco', tipoPersona: 'Natural', nacimiento: '1996-11-30', listaRestrictiva: false }, // sin cuentas
    { cedula: '9900000006', nombre: 'Cliente Demo Seis', tipoPersona: 'Natural', nacimiento: '2008-12-01', listaRestrictiva: false }, // cumple 18 hoy
    { cedula: '9900000007', nombre: 'Empresa Demo Siete', tipoPersona: 'Jurídica', nacimiento: '2015-02-01', listaRestrictiva: false },
    { cedula: '9900000008', nombre: 'Cliente Demo Ocho', tipoPersona: 'Natural', nacimiento: '1970-07-07', listaRestrictiva: false },
  ];

  /**
   * Las cuentas sembradas. Los saldos van en CENTAVOS (enteros), para que la suma no tenga errores de decimales:
   * 3500000 centavos = 35000.00.
   */
  const CUENTAS = [
    { numero: '9100000001', tipo: 'Ahorros', moneda: 'PESOS', estado: 'Activa', cedula: '9900000001', oficina: 'Oficina Principal', oficial: 'Oficial Demo 1', categoria: 'Estándar', contable: 150000000, retenido: 0 },
    { numero: '9100000002', tipo: 'Corriente', moneda: 'PESOS', estado: 'Activa', cedula: '9900000001', oficina: 'Oficina Principal', oficial: 'Oficial Demo 1', categoria: 'Estándar', contable: 3500000, retenido: 0 },
    { numero: '9100000003', tipo: 'Ahorros', moneda: 'DOLARES', estado: 'Activa', cedula: '9900000002', oficina: 'Oficina Principal', oficial: 'Oficial Demo 1', categoria: 'Estándar', contable: 800000, retenido: 0 },
    { numero: '9100000004', tipo: 'Ahorros', moneda: 'PESOS', estado: 'Activa', cedula: '9900000002', oficina: 'Oficina Principal', oficial: 'Oficial Demo 2', categoria: 'Estándar', contable: 3000000, retenido: 1000000 },
    { numero: '9100000005', tipo: 'Ahorros', moneda: 'PESOS', estado: 'Inactiva', cedula: '9900000008', oficina: 'Oficina Norte', oficial: 'Oficial Demo 3', categoria: 'Estándar', contable: 4500000, retenido: 0 },
    { numero: '9100000006', tipo: 'Corriente', moneda: 'PESOS', estado: 'Bloqueada', cedula: '9900000008', oficina: 'Oficina Norte', oficial: 'Oficial Demo 3', categoria: 'Estándar', contable: 1200000, retenido: 0 },
    { numero: '9100000007', tipo: 'Ahorros', moneda: 'DOLARES', estado: 'Cancelada', cedula: '9900000008', oficina: 'Oficina Norte', oficial: 'Oficial Demo 3', categoria: 'Estándar', contable: 0, retenido: 0 },
  ];

  // ───────────── Mensajes (exactos: los escenarios los comparan letra por letra) ─────────────
  const MENSAJES = {
    ingresoCorrecto: 'Ingreso correcto',
    faltanDatosIngreso: 'Faltan datos de ingreso: usuario, clave, filial, oficina y rol son obligatorios',
    credenciales: 'Usuario o clave incorrectos',
    ambiente: 'Ambiente no disponible: este core solo tiene el ambiente de pruebas',
    filial: 'El usuario no pertenece a la filial seleccionada',
    oficinaDeFilial: 'La oficina no pertenece a la filial seleccionada',
    oficina: 'El usuario no tiene acceso a la oficina seleccionada',
    rol: 'El usuario no tiene asignado el rol seleccionado',
    sinSesion: 'Debe ingresar al core antes de operar',
    sinPermisoConsulta: 'El rol de la sesión no tiene permiso para consultar cuentas',
    sinPermisoNotas: 'El rol de la sesión no tiene permiso para registrar notas',
    sinPermisoAbrir: 'El rol de la sesión no tiene permiso para abrir cuentas',
    cuentaNoEncontrada: 'Cuenta no encontrada',
    clienteNoEncontrado: 'Cliente no encontrado',
    tipoNota: 'El tipo de nota debe ser crédito o débito',
    causaNoEncontrada: 'Causa no encontrada',
    causaNoAplica: (codigo, tipo) => `La causa ${codigo} no aplica para notas ${tipo}`,
    exigeConcepto: (codigo) => `La causa ${codigo} exige concepto`,
    montoNoNumero: 'El monto debe ser un número, sin separador de miles',
    montoCero: 'El monto debe ser mayor que cero',
    montoDecimales: 'El monto admite máximo 2 decimales',
    cancelada: 'La cuenta está cancelada y no admite notas',
    bloqueada: 'La cuenta está bloqueada y no admite notas débito',
    inactiva: 'La cuenta está inactiva y no admite notas débito',
    fondos: 'Fondos insuficientes: el saldo disponible no cubre la nota',
    notaRegistrada: 'Nota registrada correctamente',
    notaPendiente: 'Nota pendiente de autorización',
    faltanDatosApertura: 'Faltan datos obligatorios para abrir la cuenta: cédula, producto, moneda y oficial',
    producto: 'Producto no disponible: elija Ahorros o Corriente',
    moneda: 'Moneda no disponible: elija PESOS o DOLARES',
    categoria: 'Categoría no disponible: elija Estándar, Preferencial o Nómina',
    personaNatural: 'Solo se abren cuentas a persona natural',
    menorDeEdad: 'El cliente debe ser mayor de edad para abrir la cuenta',
    listaRestrictiva: 'Cliente en lista restrictiva: no se puede abrir la cuenta',
    oficialNoEncontrado: 'Oficial no encontrado',
    oficialDeOtraOficina: 'El oficial no pertenece a la oficina de la sesión',
    yaTieneAhorros: (moneda) => `El cliente ya tiene una cuenta de Ahorros en ${moneda}`,
    cuentaCreada: 'Cuenta creada correctamente',
  };

  // ───────────── Ayudas ─────────────
  /** Una copia profunda de los datos sembrados: cada core tiene los suyos. */
  const copiar = (x) => JSON.parse(JSON.stringify(x));
  /** «Andrés» → «andres», «DÓLARES» → «dolares»: para comparar sin tildes ni mayúsculas. */
  const sinTildes = (t) => String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const clave = (t) => sinTildes(t).trim().toLowerCase();
  /** 3500000 centavos → 35000 (número con 2 decimales como mucho). */
  const aPesos = (centavos) => Number((centavos / 100).toFixed(2));
  /** Busca en una lista un valor sin importar tildes ni mayúsculas; devuelve el valor oficial o null. */
  const elegir = (lista, valor) => lista.find((x) => clave(x) === clave(valor)) || null;

  const bien = (estado, datos) => Promise.resolve({ estado, datos });
  const error = (estado, mensaje) => Promise.resolve({ estado, datos: { error: mensaje } });

  /**
   * El monto de una nota, de texto o número a centavos. Devuelve { centavos } o { error }.
   * Se lee como TEXTO para poder ver cuántos decimales trae («100.555» tiene 3).
   */
  function leerMonto(monto) {
    const t = String(monto == null ? '' : monto).trim().replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(t)) return { error: MENSAJES.montoNoNumero };
    if (Number(t) <= 0) return { error: MENSAJES.montoCero };
    const decimales = (t.split('.')[1] || '').length;
    if (decimales > 2) return { error: MENSAJES.montoDecimales };
    return { centavos: Math.round(Number(t) * 100) };
  }

  /** La edad cumplida a la fecha del core. */
  function edadEn(nacimiento, hoy) {
    const [an, mn, dn] = nacimiento.split('-').map(Number);
    const [ah, mh, dh] = hoy.split('-').map(Number);
    let edad = ah - an;
    if (mh < mn || (mh === mn && dh < dn)) edad -= 1;
    return edad;
  }

  /** «416», «416 - Transferencia recibida del exterior» → la causa; si no existe, null. */
  function buscarCausa(texto) {
    const t = String(texto == null ? '' : texto).trim();
    const m = /^(\d+)\s*(?:-\s*(.*))?$/.exec(t);
    if (m) {
      const causa = CAUSAS.find((c) => c.codigo === m[1]);
      if (!causa) return null;
      if (m[2] !== undefined && clave(m[2]) !== clave(causa.nombre)) return null; // el código y el nombre deben coincidir
      return causa;
    }
    return CAUSAS.find((c) => clave(c.nombre) === clave(t)) || null;
  }

  // ───────────── El core ─────────────
  function crearCore() {
    const cuentas = copiar(CUENTAS);
    cuentas.forEach((c) => { c.disponible = c.contable - c.retenido; });
    const clientes = copiar(CLIENTES);
    let sesion = null; // { usuario, nombre, filial, oficina, rol }
    let siguienteCuenta = 101; // las cuentas nuevas: 9100000101, 9100000102…
    let siguienteNota = 1;

    const cuentaPorNumero = (numero) => cuentas.find((c) => c.numero === String(numero == null ? '' : numero).trim()) || null;
    const clientePorCedula = (cedula) => clientes.find((c) => c.cedula === String(cedula == null ? '' : cedula).trim()) || null;
    const nombreDe = (cedula) => { const c = clientePorCedula(cedula); return c ? c.nombre : ''; };
    const puede = (accion) => !!(sesion && PERMISOS[sesion.rol] && PERMISOS[sesion.rol][accion]);

    /** La cuenta como la muestra la pantalla de consulta. */
    const vistaDeCuenta = (c) => ({
      numero: c.numero, tipo: c.tipo, estado: c.estado, moneda: c.moneda, titular: nombreDe(c.cedula), cedula: c.cedula,
      oficina: c.oficina, oficial: c.oficial, categoria: c.categoria,
      saldoContable: aPesos(c.contable), retenido: aPesos(c.retenido), disponible: aPesos(c.disponible),
    });

    // ── Ingresar ──
    function ingresar(datos) {
      const d = datos || {};
      sesion = null;
      if (!d.usuario || !d.clave || !d.filial || !d.oficina || !d.rol) return error(400, MENSAJES.faltanDatosIngreso);
      const usuario = USUARIOS[clave(d.usuario)];
      if (!usuario || d.clave !== CLAVE_DE_PRACTICA) return error(401, MENSAJES.credenciales);
      if (d.ambiente !== undefined && clave(d.ambiente) !== AMBIENTE) return error(400, MENSAJES.ambiente);
      const filial = elegir(Object.keys(usuario.accesos), d.filial);
      if (!filial) return error(403, MENSAJES.filial);
      const oficina = elegir(FILIALES[filial], d.oficina);
      if (!oficina) return error(403, MENSAJES.oficinaDeFilial);
      if (!elegir(usuario.accesos[filial], oficina)) return error(403, MENSAJES.oficina);
      const rol = elegir(usuario.roles, d.rol);
      if (!rol) return error(403, MENSAJES.rol);
      sesion = { usuario: clave(d.usuario), nombre: usuario.nombre, filial, oficina, rol };
      return bien(200, Object.assign({ mensaje: MENSAJES.ingresoCorrecto, ambiente: AMBIENTE, fecha: FECHA_DEL_CORE }, sesion));
    }

    // ── Consultar ──
    function buscarCuenta(numero) {
      if (!sesion) return error(401, MENSAJES.sinSesion);
      if (!puede('consultar')) return error(403, MENSAJES.sinPermisoConsulta);
      const c = cuentaPorNumero(numero);
      if (!c) return error(404, MENSAJES.cuentaNoEncontrada);
      return bien(200, vistaDeCuenta(c));
    }

    function buscarCliente(cedula) {
      if (!sesion) return error(401, MENSAJES.sinSesion);
      const cli = clientePorCedula(cedula);
      if (!cli) return error(404, MENSAJES.clienteNoEncontrado);
      return bien(200, {
        cedula: cli.cedula, nombre: cli.nombre, tipoPersona: cli.tipoPersona, nacimiento: cli.nacimiento,
        edad: edadEn(cli.nacimiento, FECHA_DEL_CORE), listaRestrictiva: cli.listaRestrictiva,
        cuentas: cuentas.filter((c) => c.cedula === cli.cedula).map((c) => ({ numero: c.numero, tipo: c.tipo, moneda: c.moneda, estado: c.estado, oficial: c.oficial, categoria: c.categoria })),
      });
    }

    // ── Notas crédito y débito ──
    function nota(datos) {
      const d = datos || {};
      if (!sesion) return error(401, MENSAJES.sinSesion);
      if (!puede('notas')) return error(403, MENSAJES.sinPermisoNotas);
      const tipo = clave(d.tipo) === 'credito' ? 'crédito' : clave(d.tipo) === 'debito' ? 'débito' : null;
      if (!tipo) return error(400, MENSAJES.tipoNota);
      const cuenta = cuentaPorNumero(d.cuenta);
      if (!cuenta) return error(404, MENSAJES.cuentaNoEncontrada);
      const causa = buscarCausa(d.causa);
      if (!causa) return error(422, MENSAJES.causaNoEncontrada);
      if (causa.aplicaA.indexOf(tipo) < 0) return error(422, MENSAJES.causaNoAplica(causa.codigo, tipo));
      if (causa.concepto && !String(d.concepto == null ? '' : d.concepto).trim()) return error(422, MENSAJES.exigeConcepto(causa.codigo));
      const monto = leerMonto(d.monto);
      if (monto.error) return error(422, monto.error);
      const c = monto.centavos;

      // El estado de la cuenta.
      if (cuenta.estado === 'Cancelada') return error(409, MENSAJES.cancelada);
      if (tipo === 'débito' && cuenta.estado === 'Bloqueada') return error(409, MENSAJES.bloqueada);
      if (tipo === 'débito' && cuenta.estado === 'Inactiva') return error(409, MENSAJES.inactiva);

      // Los fondos.
      if (tipo === 'débito' && c >= cuenta.contable) return error(422, MENSAJES.fondos);

      const comprobante = (tipo === 'crédito' ? 'NC-' : 'ND-') + String(siguienteNota++).padStart(6, '0');
      const base = { comprobante, cuenta: cuenta.numero, tipo, causa: `${causa.codigo} - ${causa.nombre}`, concepto: d.concepto || '', monto: aPesos(c) };

      // Sobre el umbral, la nota espera la autorización de un supervisor y no mueve el saldo.
      if (c > UMBRAL_DE_AUTORIZACION) {
        return bien(202, Object.assign(base, { mensaje: MENSAJES.notaPendiente, estado: 'Pendiente de autorización', saldoContable: aPesos(cuenta.contable), disponible: aPesos(cuenta.disponible) }));
      }

      // Se aplica el movimiento.
      if (causa.naturaleza === 'crédito') {
        cuenta.contable += c;
        if (!cuenta.retenido) cuenta.disponible = cuenta.contable;
      } else {
        cuenta.contable -= c;
        cuenta.disponible = cuenta.contable - cuenta.retenido;
      }
      return bien(201, Object.assign(base, { mensaje: MENSAJES.notaRegistrada, estado: 'Aplicada', saldoContable: aPesos(cuenta.contable), disponible: aPesos(cuenta.disponible) }));
    }

    // ── Apertura de cuenta (persona natural) ──
    function abrirCuenta(datos) {
      const d = datos || {};
      if (!sesion) return error(401, MENSAJES.sinSesion);
      if (!puede('abrir')) return error(403, MENSAJES.sinPermisoAbrir);
      if (!d.cedula || !d.producto || !d.moneda || !d.oficial) return error(400, MENSAJES.faltanDatosApertura);
      const producto = elegir(PRODUCTOS, d.producto);
      if (!producto) return error(422, MENSAJES.producto);
      const moneda = elegir(MONEDAS, d.moneda);
      if (!moneda) return error(422, MENSAJES.moneda);
      const categoria = d.categoria ? elegir(CATEGORIAS, d.categoria) : 'Estándar';
      if (!categoria) return error(422, MENSAJES.categoria);
      const cliente = clientePorCedula(d.cedula);
      if (!cliente) return error(404, MENSAJES.clienteNoEncontrado);
      if (cliente.tipoPersona !== 'Natural') return error(422, MENSAJES.personaNatural);
      if (edadEn(cliente.nacimiento, FECHA_DEL_CORE) < 18) return error(422, MENSAJES.menorDeEdad);
      if (cliente.listaRestrictiva) return error(422, MENSAJES.listaRestrictiva);
      const oficial = elegir(Object.keys(OFICIALES), d.oficial);
      if (!oficial) return error(404, MENSAJES.oficialNoEncontrado);
      if (OFICIALES[oficial] !== sesion.oficina) return error(422, MENSAJES.oficialDeOtraOficina);
      // Una sola cuenta de Ahorros por moneda para cada cliente (las canceladas no cuentan).
      if (producto === 'Ahorros') {
        const yaTiene = cuentas.some((c) => c.cedula === cliente.cedula && c.tipo === 'Ahorros' && c.moneda === moneda && c.estado !== 'Cancelada' && c.oficial === oficial);
        if (yaTiene) return error(409, MENSAJES.yaTieneAhorros(moneda));
      }

      const numero = '91000' + String(siguienteCuenta++).padStart(5, '0');
      const nueva = {
        numero, tipo: producto, moneda, estado: 'Activa', cedula: cliente.cedula, oficina: sesion.oficina, oficial, categoria,
        origen: d.origen || 'Ventanilla', rol: d.rol || sesion.rol, contable: 0, retenido: 0, disponible: 0,
      };
      if (LIBROS[producto].indexOf(categoria) > -1) cuentas.push(nueva);
      return bien(201, { mensaje: MENSAJES.cuentaCreada, numero, tipo: producto, moneda, categoria, estado: 'Activa', titular: cliente.nombre, oficial, oficina: sesion.oficina });
    }

    return {
      ambiente: AMBIENTE,
      fecha: FECHA_DEL_CORE,
      ingresar,
      buscarCuenta,
      buscarCliente,
      nota,
      abrirCuenta,
      /** La clave de práctica del usuario (la da el ambiente de pruebas; nunca se escribe en el escenario). */
      claveDe: () => CLAVE_DE_PRACTICA,
      existeUsuario: (usuario) => !!USUARIOS[clave(usuario)],
      /** La sesión abierta (o null): { usuario, nombre, filial, oficina, rol }. */
      sesion: () => (sesion ? Object.assign({}, sesion) : null),
      salir: () => { sesion = null; return bien(200, { mensaje: 'Sesión cerrada' }); },
    };
  }

  /** Los datos de práctica, para mostrarlos en una página (usuarios, oficinas, causas, clientes y cuentas sembradas). */
  function datosDePractica() {
    return copiar({
      ambiente: AMBIENTE,
      fecha: FECHA_DEL_CORE,
      umbralDeAutorizacion: aPesos(UMBRAL_DE_AUTORIZACION),
      usuarios: Object.keys(USUARIOS).map((u) => ({ usuario: u, nombre: USUARIOS[u].nombre, accesos: USUARIOS[u].accesos, roles: USUARIOS[u].roles })),
      filiales: FILIALES,
      roles: PERMISOS,
      oficiales: OFICIALES,
      causas: CAUSAS.map((c) => ({ codigo: c.codigo, nombre: c.nombre, tipo: c.naturaleza, concepto: c.concepto })),
      productos: PRODUCTOS,
      monedas: MONEDAS,
      categorias: CATEGORIAS,
      clientes: CLIENTES.map((c) => ({ cedula: c.cedula, nombre: c.nombre, tipoPersona: c.tipoPersona, nacimiento: c.nacimiento, listaRestrictiva: c.listaRestrictiva })),
      cuentas: CUENTAS.map((c) => ({ numero: c.numero, tipo: c.tipo, moneda: c.moneda, estado: c.estado, cedula: c.cedula, saldoContable: aPesos(c.contable), retenido: aPesos(c.retenido), disponible: aPesos(c.contable - c.retenido) })),
    });
  }

  const api = { crearCore, datosDePractica, MENSAJES, AMBIENTE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.GemeloCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
