/*
 * La pantalla del core de práctica. Todas las reglas están en el core de práctica del taller (gemelo-core.js):
 * esta página solo lo muestra, como lo vería una operadora de depósitos. No agrega ni quita reglas.
 * Cada carga de la página es un core NUEVO con los datos sembrados: cada prueba empieza igual.
 */
(function () {
  'use strict';
  const datos = window.GemeloCore.datosDePractica();
  const core = window.GemeloCore.crearCore();
  const $ = (id) => document.getElementById(id);
  let cuentaEnFoco = '';

  /** 1520000 → «1.520.000,00» (igual en cualquier navegador, sin depender del idioma del equipo). */
  function formato(n) {
    const [entero, dec] = Math.abs(Number(n)).toFixed(2).split('.');
    return (Number(n) < 0 ? '−' : '') + entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
  }
  const mayus = (t) => String(t).toUpperCase();
  const opcion = (valor, texto) => { const o = document.createElement('option'); o.value = valor; o.textContent = texto; return o; };

  // ── Listas del ingreso (las da el core) ──
  const filial = $('filial');
  const oficina = $('oficina');
  filial.append(opcion('', 'Seleccione'), ...Object.keys(datos.filiales).map((f) => opcion(f, mayus(f))));
  function llenarOficinas() {
    oficina.replaceChildren(opcion('', 'Seleccione'), ...(datos.filiales[filial.value] || []).map((o) => opcion(o, mayus(o))));
  }
  filial.addEventListener('change', llenarOficinas);
  llenarOficinas();
  $('rol').append(opcion('', 'Seleccione'), ...Object.keys(datos.roles).map((r) => opcion(r, r)));
  $('causa').append(opcion('', 'Seleccione'), ...datos.causas.map((c) => opcion(`${c.codigo} - ${c.nombre}`, `${c.codigo} - ${c.nombre}`)));

  // ── Navegación ──
  const VISTAS = ['ingreso', 'consulta', 'nota'];
  function ir(vista) {
    VISTAS.forEach((v) => { $('vista-' + v).hidden = v !== vista; });
    document.querySelectorAll('#menu [data-ir]').forEach((b) => { if (b.dataset.ir === vista) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (vista === 'nota' && cuentaEnFoco && !$('numero-nota').value) $('numero-nota').value = cuentaEnFoco;
  }
  function mensaje(id, texto, ok) { const m = $(id); m.textContent = texto || ''; m.classList.toggle('ok', !!ok); }

  // ── Ingreso ──
  $('form-ingreso').addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await core.ingresar({ usuario: $('usuario').value, clave: $('clave').value, filial: filial.value, oficina: oficina.value, rol: $('rol').value });
    if (r.estado !== 200) { mensaje('mensaje-ingreso', r.datos.error); return; }
    mensaje('mensaje-ingreso', '');
    $('s-usuario').textContent = r.datos.nombre;
    $('s-lugar').textContent = `${mayus(r.datos.filial)} · ${mayus(r.datos.oficina)}`;
    $('s-perfil').textContent = r.datos.rol;
    $('ambiente').textContent = r.datos.ambiente;
    $('sesion-datos').hidden = false;
    $('menu').hidden = false;
    ir('consulta');
  });

  // ── Consulta ──
  $('form-consulta').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('detalle-cuenta').hidden = true;
    const r = await core.buscarCuenta($('numero-consulta').value);
    if (r.estado !== 200) { mensaje('mensaje-consulta', r.datos.error); return; }
    mensaje('mensaje-consulta', '');
    const c = r.datos;
    cuentaEnFoco = c.numero;
    $('numero-nota').value = '';
    $('c-numero').textContent = c.numero;
    $('c-tipo').textContent = c.tipo;
    $('c-moneda').textContent = c.moneda;
    $('c-estado').textContent = c.estado;
    $('c-estado').classList.toggle('no', c.estado !== 'Activa');
    $('c-titular').textContent = c.titular;
    $('c-contable').textContent = formato(c.saldoContable);
    $('c-retenido').textContent = formato(c.retenido);
    $('c-disponible').textContent = formato(c.disponible);
    $('detalle-cuenta').hidden = false;
  });

  // ── Nota crédito / débito ──
  $('form-nota').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('resultado-nota').hidden = true;
    const r = await core.nota({ cuenta: $('numero-nota').value, tipo: $('tipo-nota').value, causa: $('causa').value, monto: $('monto').value, concepto: $('concepto').value });
    if (r.estado !== 201 && r.estado !== 202) { mensaje('mensaje-nota', r.datos.error); return; }
    mensaje('mensaje-nota', r.datos.mensaje, true);
    $('n-comprobante').textContent = r.datos.comprobante;
    $('n-estado').textContent = r.datos.estado;
    $('n-monto').textContent = formato(r.datos.monto);
    $('n-disponible').textContent = formato(r.datos.disponible);
    $('resultado-nota').hidden = false;
  });

  // ── Menú ──
  document.querySelectorAll('#menu [data-ir]').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.ir !== 'salir') { ir(b.dataset.ir); return; }
    await core.salir();
    cuentaEnFoco = '';
    $('sesion-datos').hidden = true;
    $('menu').hidden = true;
    $('form-ingreso').reset();
    llenarOficinas();
    ir('ingreso');
  }));
})();
