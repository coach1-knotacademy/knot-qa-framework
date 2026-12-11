/*
 * Fondos de inversión (app de PRÁCTICA) · LA PANTALLA. Todo vive en este navegador (localStorage): no hay servidor.
 * Las pruebas preparan el estado de cada escenario con window.FondosDemo.preparar(...) (como «por API» en el Banco Demo)
 * y usan la pantalla solo para lo que prueban.
 */
(function () {
  var R = window.ReglasFondos;
  var CLAVE_ESTADO = 'fondos-demo:v1';
  var CLAVE_PRACTICA = 'Fondos-2026'; // la clave de práctica de todos los clientes (las pruebas la leen de su config)

  /** Los clientes de práctica y su punto de partida (los escenarios lo cambian con preparar). */
  function estadoInicial() {
    return {
      sesion: null,
      clientes: {
        laura: { nombre: 'Laura', listaRestrictiva: false, fondos: [] },
        pedro: { nombre: 'Pedro', listaRestrictiva: true, fondos: [] },
        camila: { nombre: 'Camila', listaRestrictiva: false, fondos: [fondo('Digital', 1000000)] },
        roberto: { nombre: 'Roberto', listaRestrictiva: false, fondos: [fondo('Crecer', 5200000)] },
      },
    };
  }
  function fondo(tipo, importe, extra) {
    return Object.assign({ tipo: tipo, importeInicial: importe, saldo: importe, permanencia: 0, aporteMensual: 0, mesesConsultados: 0 }, extra || {});
  }

  var estado;
  try { estado = JSON.parse(localStorage.getItem(CLAVE_ESTADO)) || estadoInicial(); } catch (e) { estado = estadoInicial(); }
  function guardar() { localStorage.setItem(CLAVE_ESTADO, JSON.stringify(estado)); }

  var $ = function (id) { return document.getElementById(id); };
  var VISTAS = ['ingreso', 'inicio', 'abrir', 'rendimientos', 'retiro'];
  function cliente() { return estado.sesion ? estado.clientes[estado.sesion] : null; }

  function mostrar(vista, i) {
    VISTAS.forEach(function (v) { $('vista-' + v).hidden = v !== vista; });
    $('pruebas').hidden = !estado.sesion;
    $('quien').textContent = cliente() ? cliente().nombre : '';
    if (vista === 'inicio') pintarInicio();
    if (vista === 'rendimientos') pintarRendimientos(i);
    if (vista === 'retiro') pintarRetiro(i);
    if (vista === 'abrir') { $('form-abrir').reset(); $('mensaje-abrir').textContent = ''; }
    location.hash = vista + (i !== undefined ? '/' + i : '');
  }

  // ── Ingreso ──
  $('form-ingreso').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var usuario = $('usuario').value.trim().toLowerCase();
    var c = estado.clientes[usuario];
    var msg = $('mensaje-ingreso');
    if (!c || $('clave').value !== CLAVE_PRACTICA) { msg.textContent = R.MENSAJES.credenciales; return; }
    if (c.listaRestrictiva) { msg.textContent = R.MENSAJES.listaRestrictiva; return; }
    msg.textContent = '';
    estado.sesion = usuario; guardar();
    mostrar('inicio');
  });
  $('salir').addEventListener('click', function () { estado.sesion = null; guardar(); $('form-ingreso').reset(); mostrar('ingreso'); });

  // ── Mis fondos ──
  function pintarInicio() {
    var c = cliente();
    $('saludo').textContent = 'Hola, ' + c.nombre;
    $('resumen-fondos').textContent = c.fondos.length ? 'Tienes ' + c.fondos.length + (c.fondos.length === 1 ? ' fondo activo.' : ' fondos activos.') : 'Todavía no tienes fondos.';
    $('mensaje-inicio').textContent = '';
    var lista = $('lista-fondos');
    lista.textContent = '';
    c.fondos.forEach(function (f, i) {
      var card = document.createElement('article');
      card.className = 'card fondo';
      card.setAttribute('data-testid', 'fondo-' + i);
      card.innerHTML = '<h3></h3><div class="saldo"></div><div class="muted"></div>' +
        '<button data-accion="rendimientos">Ver rendimientos</button><button class="sec" data-accion="retiro">Simular retiro</button>';
      card.querySelector('h3').textContent = 'Fondo ' + f.tipo;
      card.querySelector('.saldo').textContent = R.pesos(f.saldo);
      card.querySelector('.muted').textContent = 'Permanencia: ' + f.permanencia + (f.permanencia === 1 ? ' mes' : ' meses');
      card.querySelector('[data-accion="rendimientos"]').addEventListener('click', function () { mostrar('rendimientos', i); });
      card.querySelector('[data-accion="retiro"]').addEventListener('click', function () { mostrar('retiro', i); });
      lista.appendChild(card);
    });
  }
  $('abrir-fondo').addEventListener('click', function () {
    var r = R.revisarApertura(cliente(), 'Digital', 1);
    if (!r.ok && r.mensaje === R.MENSAJES.sinFondo) { $('mensaje-inicio').textContent = r.mensaje; return; }
    mostrar('abrir');
  });

  // ── Abrir fondo ──
  $('form-abrir').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var tipo = $('tipo-fondo').value;
    var importe = Number(String($('importe').value).replace(/[^\d]/g, ''));
    var r = R.revisarApertura(cliente(), tipo, importe);
    var msg = $('mensaje-abrir');
    msg.className = 'mensaje' + (r.ok ? ' ok' : '');
    msg.textContent = r.mensaje;
    if (r.ok) { cliente().fondos.push(fondo(tipo, importe)); guardar(); }
  });

  // ── Rendimientos ──
  function pintarRendimientos(i) {
    var f = cliente().fondos[i];
    var r = R.rendimientos(f);
    $('titulo-rendimientos').textContent = 'Rendimientos · Fondo ' + f.tipo;
    $('r-inicial').textContent = R.pesos(f.importeInicial);
    $('r-tasa').textContent = Math.round(r.tasaMensual * 1000) / 10 + '% mensual'; // 0.07 × 100 da 7.000000000000001 en coma flotante
    $('r-meses').textContent = String(f.mesesConsultados || 0);
    $('r-ganado').textContent = R.pesos(r.ganado);
    $('r-saldo').textContent = R.pesos(r.saldo);
  }

  // ── Simulador de retiro ──
  var fondoEnRetiro = null;
  function pintarRetiro(i) {
    var f = cliente().fondos[i];
    fondoEnRetiro = i;
    $('titulo-retiro').textContent = 'Simulador de retiro · Fondo ' + f.tipo;
    $('s-saldo').textContent = R.pesos(f.saldo);
    $('s-permanencia').textContent = f.permanencia + (f.permanencia === 1 ? ' mes' : ' meses');
    $('s-aporte').textContent = R.pesos(f.aporteMensual || 0);
    $('resultado-retiro').hidden = true;
  }
  $('calcular-retiro').addEventListener('click', function () {
    var f = cliente().fondos[fondoEnRetiro];
    var s = R.simularRetiro(f);
    $('s-retencion').textContent = R.pesos(s.retencion);
    $('s-penalizacion-nombre').textContent = s.conRestriccion
      ? 'Penalización: ' + Math.round(R.FONDOS[f.tipo].penalizacionAntesDe12 * 100) + '% del aporte mensual (antes de 12 meses)'
      : 'Penalización por permanencia (no aplica: 12 meses o más)';
    $('s-penalizacion').textContent = R.pesos(s.penalizacion);
    $('s-disponible').textContent = R.pesos(s.disponible);
    $('resultado-retiro').hidden = false;
  });

  // ── Volver y el reloj de pruebas ──
  document.querySelectorAll('[data-volver]').forEach(function (b) { b.addEventListener('click', function () { mostrar('inicio'); }); });
  $('avanzar-mes').addEventListener('click', function () {
    var c = cliente();
    c.fondos = c.fondos.map(R.avanzarMes);
    estado.mes = (estado.mes || 0) + 1;
    guardar();
    $('reloj').textContent = 'mes ' + estado.mes;
    pintarInicio();
  });

  /** Para las pruebas: deja el estado de un escenario (clientes y fondos) y cierra la sesión. */
  window.FondosDemo = {
    preparar: function (cambios) {
      estado = estadoInicial();
      Object.keys(cambios || {}).forEach(function (id) {
        var c = cambios[id];
        estado.clientes[id] = Object.assign({}, estado.clientes[id], c, {
          fondos: (c.fondos || estado.clientes[id].fondos).map(function (f) { return fondo(f.tipo, f.saldo || f.importeInicial, f); }),
        });
      });
      guardar();
      $('reloj').textContent = 'mes 0';
      $('form-ingreso').reset(); $('mensaje-ingreso').textContent = '';
      mostrar('ingreso');
    },
  };

  $('reloj').textContent = 'mes ' + (estado.mes || 0);
  mostrar(estado.sesion ? 'inicio' : 'ingreso');
})();
