/*
 * TALLER (dic.) · LA PÁGINA: entrar con el equipo, escribir, hacer commit, ver el pipeline y el reporte.
 * Usa TallerGit (laboratorio/taller-git.js), el revisor, el catálogo de cada sistema y el Banco Demo en línea.
 * Lo genera laboratorio/generar/generar_taller.py dentro de laboratorio/taller.html, con los datos de los equipos.
 */
(function () {
  'use strict';
  const G = window.TallerGit, R = window.RevisorDeEscenarios, C = window.CatalogoDePasos;
  const DATOS = JSON.parse(document.getElementById('datos-taller').textContent);
  const $ = (id) => document.getElementById(id);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  function el(etiqueta, clase, texto) { const n = document.createElement(etiqueta); if (clase) n.className = clase; if (texto !== undefined) n.textContent = texto; return n; }
  const almacen = (() => { try { localStorage.setItem('taller:prueba', '1'); localStorage.removeItem('taller:prueba'); return localStorage; } catch (e) { return C.almacenEnMemoria(); } })();
  const sesionGuardada = (() => { try { return sessionStorage; } catch (e) { return C.almacenEnMemoria(); } })();

  // ───────────── Los sistemas: qué catálogo usa cada uno y si se ejecuta aquí ─────────────
  function bancoNuevo() {
    const a = C.almacenEnMemoria();
    return C.bancoEnLinea(window.crearApiEstatica(a, { esperar: () => Promise.resolve() }), a);
  }
  const SISTEMAS = {
    'banco-demo': { nombre: 'Banco Demo', catalogo: C, crear: bancoNuevo, aqui: true },
  };
  if (window.CatalogoToolShop) {
    const T = window.CatalogoToolShop;
    SISTEMAS.toolshop = { nombre: 'ToolShop', catalogo: C.crearCatalogo({ pasos: T.PASOS, tipos: T.TIPOS, nuevoMundo: T.nuevoMundo, sistema: T.sistema }), crear: null, aqui: false,
      porque: 'La ToolShop es un sitio real en internet: su menú, sus títulos y sus avisos son textos de la pantalla. Estos pasos corren con Playwright en el pipeline real (GitHub Actions), que dispara el instructor. En el navegador, el pipeline llega hasta «match de pasos».' };
  }
  if (window.CatalogoVoz && window.ApiVoz) {
    const V = window.CatalogoVoz;
    SISTEMAS.voz = { nombre: 'Agente de voz (Lía, de práctica)', catalogo: C.crearCatalogo({ pasos: V.PASOS, tipos: V.TIPOS, nuevoMundo: V.nuevoMundo, sistema: V.sistema }), crear: () => V.crearSistema(), aqui: true };
  }
  if (window.CatalogoGemeloCore && window.GemeloCore) {
    const K = window.CatalogoGemeloCore;
    SISTEMAS.core = { nombre: 'Core bancario de práctica', catalogo: C.crearCatalogo({ pasos: K.PASOS, tipos: K.TIPOS || {}, nuevoMundo: K.nuevoMundo, sistema: K.sistema }), crear: () => K.crearSistema(), aqui: true };
  } else {
    SISTEMAS.core = { nombre: 'Core bancario de práctica', catalogo: C.crearCatalogo({ pasos: [], sistema: 'Core bancario de práctica' }), crear: null, aqui: false,
      porque: 'El core bancario de práctica (el gemelo) todavía se está construyendo: llega en la próxima versión del taller. Mientras tanto, el pipeline revisa tu Gherkin y te dice qué pasos va a necesitar.' };
  }

  // ───────────── El estado ─────────────
  let equipo = null, repo = null, sistema = null, archivo = null, corriendo = false, runVisto = null;
  // La nube (el servidor del taller): { token, rol, version }. Sin servidor, todo queda en este navegador (modo local).
  const API = DATOS.api || null;
  let nube = null, soloLectura = false, guardando = false;
  const avisoSync = el('p', 'nota');
  avisoSync.setAttribute('role', 'status');
  $('estado-git').before(avisoSync);
  const subir = el('button', '', 'Subir cambios pendientes');
  subir.type = 'button'; subir.hidden = true;
  $('pull').after(subir);
  function estadoSync(mensaje) {
    if (nube) nube.aviso = mensaje;
    avisoSync.textContent = mensaje;
    subir.hidden = !nube || soloLectura;
    subir.disabled = guardando || corriendo;
  }
  async function pedir(metodo, ruta, cuerpo, ms) {
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), ms || 9000);
    try {
      const h = { 'Content-Type': 'application/json' };
      if (nube && nube.token) h.Authorization = 'Bearer ' + nube.token;
      const r = await fetch(API + ruta, { method: metodo, headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo), signal: control.signal });
      let datos = null;
      try { datos = await r.json(); } catch (e) { datos = null; }
      return { estado: r.status, datos: datos || {} };
    } finally { clearTimeout(reloj); }
  }
  /** La rama para subir: sin las ejecuciones del pipeline real (esas las guarda el servidor). */
  const paraSubir = () => Object.assign({}, repo, { ejecuciones: repo.ejecuciones.filter((r) => r.evento !== 'pipeline real') });
  /** git push: sube la rama si nadie la cambió desde el último pull. Devuelve { ok, motivo }. */
  async function push() {
    if (!nube || soloLectura) return { ok: true };
    try {
      const r = await pedir('PUT', '/repo', { repo: paraSubir(), base: nube.version });
      if (r.estado === 200) {
        nube.version = r.datos.version;
        estadoSync(`Compartido con el equipo: ${plural(repo.commits.length, 'commit', 'commits')} y los reportes subidos al servidor.`);
        return { ok: true };
      }
      estadoSync('Pendiente de subir: ' + (r.datos.motivo || r.datos.error || 'El servidor no aceptó el push') + '. Tu historia sigue guardada en este navegador.');
      return { ok: false, motivo: r.datos.motivo || r.datos.error || 'El servidor no aceptó el push', estado: r.estado };
    } catch (e) {
      const motivo = 'Sin conexión: los commits y reportes están solo en este navegador. Usa «Subir cambios pendientes» al recuperar la conexión';
      estadoSync(motivo);
      return { ok: false, motivo, estado: 0 };
    }
  }
  /** git pull: trae la rama del servidor. Lo que tienes sin commit en el editor no se toca. */
  async function pull() {
    const r = await pedir('GET', '/repo' + (soloLectura ? '?equipo=' + encodeURIComponent(equipo.id) : ''));
    if (r.estado !== 200) throw new Error(r.datos.error || 'No se pudo traer la rama');
    const local = soloLectura ? null : repo || G.cargar(almacen, equipo.id);
    const relacion = G.estadoRamas(local, r.datos.repo);
    nube.version = r.datos.version;
    if (local && (relacion === 'local-adelantada' || relacion === 'divergentes')) {
      repo = local;
      estadoSync(relacion === 'divergentes'
        ? 'Hay historias distintas en este navegador y en el servidor. Conservamos tus commits: descarga tu rama y compártela con el instructor para reunir los cambios.'
        : `Hay ${plural(local.commits.length - ((r.datos.repo && r.datos.repo.commits.length) || 0), 'commit pendiente', 'commits pendientes')} en este navegador. Pulsa «Subir cambios pendientes» para compartirlos.`);
    } else {
      repo = r.datos.repo;
      // Un push puede subir el commit y fallar después de correr el pipeline. No pierdas ese reporte al reintentar.
      if (repo && local && relacion === 'iguales') {
        const runs = new Map();
        for (const run of (repo.ejecuciones || []).concat(local.ejecuciones || [])) {
          const clave = JSON.stringify([run.sha, run.n, run.fecha, run.evento]);
          const anterior = runs.get(clave);
          if (!anterior || run.estado !== 'corriendo') runs.set(clave, run);
        }
        repo.ejecuciones = Array.from(runs.values()).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
      }
      estadoSync(`Rama del servidor: ${plural(repo ? repo.commits.length : 0, 'commit', 'commits')}.`);
    }
    if (repo && !soloLectura) G.guardar(almacen, repo);
    return r.datos;
  }
  subir.addEventListener('click', async () => {
    if (guardando || corriendo) return;
    guardando = true; subir.disabled = true;
    try {
      await pull(); // renueva la versión sin descartar commits pendientes
      await push();
    } catch (err) { estadoSync(err.message + '. Tus commits siguen en este navegador.'); }
    finally { guardando = false; subir.disabled = false; pintarHistorial(); pintarCambios(); }
  });

  // ───────────── Entrar ─────────────
  const selEquipo = $('equipo');
  DATOS.equipos.forEach((e) => { const o = el('option', '', e.nombre); o.value = e.id; selEquipo.appendChild(o); });
  if (API) { const o = el('option', '', 'Instructor · tablero'); o.value = 'instructor'; selEquipo.appendChild(o); }
  async function entrar(id, clave) {
    if (API && id !== 'invitado') {
      let r = null;
      try { r = await pedir('POST', '/entrar', { equipo: id, clave }); } catch (e) { r = null; }
      if (r && r.estado === 200) {
        nube = { token: r.datos.token, rol: r.datos.rol, version: null };
        sesionGuardada.setItem('taller:nube', JSON.stringify({ token: nube.token, rol: nube.rol, equipo: id }));
        if (nube.rol === 'instructor') { await mostrarTablero(); return null; }
        return entrarEquipo(id);
      }
      if (r && r.estado === 401) return r.datos.error || 'Esa no es la clave del equipo';
      // El servidor no respondió: se sigue en modo local (solo este navegador).
    }
    if (id === 'instructor') return 'El tablero necesita el servidor del taller y no respondió. Intenta de nuevo en un momento';
    const e = DATOS.equipos.find((x) => x.id === id);
    if (!e) return 'Elige tu equipo';
    if (e.hash) {
      const h = await G.sha256(DATOS.sal + e.id + ':' + String(clave || '').replace(/\s+/g, '').toLowerCase()); // sin espacios y en minúscula, como el servidor
      if (h !== e.hash) return 'Esa no es la clave del equipo. La da el instructor';
    }
    nube = null;
    return entrarEquipo(id);
  }
  /** Ya con la clave aceptada: la rama del servidor (si hay nube) o la de este navegador. Sin rama, se siembra el commit 1. */
  async function entrarEquipo(id) {
    const e = DATOS.equipos.find((x) => x.id === id);
    equipo = e; sistema = SISTEMAS[e.sistema] || SISTEMAS['banco-demo']; archivo = e.archivo; soloLectura = false;
    sesionGuardada.setItem('taller:sesion', e.id);
    repo = null;
    if (nube) {
      try { await pull(); } catch (err) { return err.message; }
    } else {
      repo = G.cargar(almacen, e.id);
    }
    if (!repo) {
      repo = G.crearRepo(e.id);
      for (const s of (DATOS.semillas[e.id] || [])) {
        const c = await G.commit(repo, { autor: s.autor, mensaje: s.mensaje, archivos: { [archivo]: s.texto }, fecha: s.fecha, sembrado: true });
        await correrPipeline(c, { silencioso: true, evento: 'semilla' });
      }
      G.guardar(almacen, repo);
      if (nube) { const r = await push(); if (!r.ok) { try { await pull(); } catch (err) { /* sigue con la local */ } } }
    }
    mostrarTaller();
    return null;
  }
  $('entrar').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    $('entrar-error').textContent = '';
    const error = await entrar(selEquipo.value, $('clave').value);
    if (error) $('entrar-error').textContent = error;
  });
  $('salir').addEventListener('click', () => { sesionGuardada.removeItem('taller:sesion'); sesionGuardada.removeItem('taller:nube'); location.reload(); });

  // ───────────── La pantalla del taller ─────────────
  const area = $('editor');
  const BORRADOR = () => 'taller:borrador:' + equipo.id;
  function mostrarTaller() {
    $('pantalla-entrada').hidden = true;
    $('pantalla-taller').hidden = false;
    // Si el navegador no deja guardar (modo privado o política de la empresa), se trabaja en memoria: se avisa a la vista.
    $('aviso-almacen').hidden = almacen === window.localStorage;
    $('chip-equipo').textContent = equipo.nombre;
    $('chip-rama').textContent = repo.rama;
    $('chip-sistema').textContent = sistema.nombre;
    $('chip-rango').textContent = equipo.rango ? `CP-${equipo.rango[0]} a CP-${equipo.rango[1]}` : '';
    $('chip-modo').textContent = soloLectura ? 'solo lectura (tablero)' : nube ? 'conectado · rama compartida' : 'modo local · solo este navegador';
    $('chip-modo').className = 'chip ' + (nube ? 'modo-nube' : 'modo-local');
    estadoSync(nube ? nube.aviso || 'Rama compartida con el equipo.' : 'Modo local: los commits y reportes quedan solo en este navegador. Descarga tu rama para compartirla con el instructor.');
    $('nombre-archivo').textContent = archivo;
    ['form-commit', 'ia-card', 'pull', 'exportar'].forEach((id) => { $(id).hidden = soloLectura || (id === 'pull' && !nube) || (id === 'ia-card' && !nube); });
    $('cargar-rama').hidden = soloLectura;
    $('volver-tablero').hidden = !soloLectura;
    $('salir').hidden = soloLectura;
    $('aviso-lectura').hidden = !soloLectura;
    area.readOnly = soloLectura;
    const h = G.head(repo);
    const borrador = soloLectura ? null : almacen.getItem(BORRADOR());
    area.value = borrador !== null ? borrador : (h ? h.archivos[archivo] || '' : '');
    $('autor').value = almacen.getItem('taller:autor') || '';
    pintarCambios(); pintarHistorial(); pintarEjecuciones(); pintarCatalogo();
    const ultima = repo.ejecuciones[repo.ejecuciones.length - 1];
    if (ultima) verEjecucion(ultima.n);
  }

  // ── Pestañas ──
  const tabs = Array.from(document.querySelectorAll('[role=tab]'));
  function pestaña(id) {
    tabs.forEach((t) => {
      const activa = t.getAttribute('aria-controls') === id;
      t.setAttribute('aria-selected', activa ? 'true' : 'false'); t.tabIndex = activa ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = !activa;
    });
  }
  tabs.forEach((t) => t.addEventListener('click', () => pestaña(t.getAttribute('aria-controls'))));

  // ───────────── Código: el editor y «cambios sin commit» ─────────────
  let temporizador = null;
  area.addEventListener('input', () => {
    if (soloLectura) return;
    almacen.setItem(BORRADOR(), area.value);
    clearTimeout(temporizador); temporizador = setTimeout(pintarCambios, 250);
  });
  $('autor').addEventListener('input', () => almacen.setItem('taller:autor', $('autor').value));

  function pintarDiff(destino, lineas, soloCambios) {
    destino.textContent = '';
    const pre = el('pre', 'diff');
    let escondidas = 0;
    lineas.forEach((l, k) => {
      if (soloCambios && l.tipo === ' ') {
        const cerca = lineas.slice(Math.max(0, k - 2), k + 3).some((x) => x.tipo !== ' ');
        if (!cerca) { escondidas++; return; }
      }
      if (escondidas) { pre.appendChild(el('span', 'd-sep', `   ··· ${plural(escondidas, 'línea igual', 'líneas iguales')}\n`)); escondidas = 0; }
      const n = l.tipo === '-' ? l.a : l.b;
      pre.appendChild(el('span', l.tipo === '+' ? 'd-mas' : l.tipo === '-' ? 'd-menos' : 'd-igual', `${l.tipo} ${String(n).padStart(3, ' ')}  ${l.texto}\n`));
    });
    if (escondidas) pre.appendChild(el('span', 'd-sep', `   ··· ${plural(escondidas, 'línea igual', 'líneas iguales')}\n`));
    destino.appendChild(pre);
  }
  function pintarCambios() {
    const h = G.head(repo);
    const antes = h ? h.archivos[archivo] || '' : '';
    const lineas = G.diffLineas(antes, area.value);
    const { mas, menos } = G.contarDiff(lineas);
    const caja = $('cambios');
    if (!mas && !menos) {
      $('estado-git').textContent = `En la rama ${repo.rama}. No hay cambios sin commit: tu archivo es igual al último commit` + (h ? ` (${h.sha}).` : '.');
      caja.textContent = '';
      $('hacer-commit').disabled = true;
      return;
    }
    $('estado-git').textContent = `En la rama ${repo.rama}. Cambios sin commit en ${archivo}: +${mas} −${menos}.`;
    pintarDiff(caja, lineas, true);
    $('hacer-commit').disabled = corriendo;
  }

  // ── Revisar sin commit (lint local) ──
  $('revisar').addEventListener('click', () => {
    const { errores, avisos, lista } = lint(area.value);
    const s = $('salida-revisar');
    s.textContent = '';
    s.appendChild(el('p', errores ? 'resumen r-error' : avisos ? 'resumen r-aviso' : 'resumen r-ok', `Revisión local: ${plural(errores, 'error', 'errores')}, ${plural(avisos, 'aviso', 'avisos')}. (El pipeline hace esta misma revisión.)`));
    const ul = el('ul', 'hallazgos');
    lista.forEach((x) => { const li = el('li', 'h-' + x.nivel); li.appendChild(el('span', 'nivel', (x.nivel === 'ok' ? '✓ ' : x.nivel === 'aviso' ? '! ' : '✗ ') + x.nivel)); li.appendChild(el('span', 't', x.texto)); ul.appendChild(li); });
    s.appendChild(ul);
  });

  // ── Commit (y push): la compuerta, el commit y el pipeline ──
  $('form-commit').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (corriendo || guardando) return;
    guardando = true;
    try {
      const mensaje = $('mensaje').value.trim();
      const autor = $('autor').value.trim() || equipo.nombre;
      const terminal = $('terminal-commit');
      terminal.textContent = '';
      const linea = (t, clase) => terminal.appendChild(el('span', clase || '', t + '\n'));
      linea(`$ git commit -m "${mensaje}"`, 't-cmd');
      if (mensaje.length < 8) { linea('error: el mensaje del commit dice QUÉ cambió y POR QUÉ (mínimo 8 letras). Ejemplo: «CP-601: el idioma va en el Dado»', 't-mal'); return; }
      if (!G.hayCambios(repo, { [archivo]: area.value })) { linea('nada para hacer commit: el archivo es igual al último commit', 't-mal'); return; }
      linea('pre-commit: compuerta de datos reales…');
      const vetado = await G.compuerta(area.value, DATOS.vetados);
      if (vetado.length) {
        vetado.forEach((v) => linea(`  ✗ línea ${v.linea}: ${v.motivo}`, 't-mal'));
        linea('pre-commit: RECHAZADO. El commit no se hizo. Una vez en el historial, un dato real queda para siempre (aunque lo borres después).', 't-mal');
        return;
      }
      linea('  ✓ sin datos reales', 't-bien');
      if (nube) {
        // Antes de escribir encima: ¿la rama del servidor sigue como la dejé? (si otro integrante hizo push, primero pull)
        let remota = null;
        try { remota = await pedir('GET', '/repo'); } catch (e) { remota = null; }
        if (remota && remota.estado === 200 && remota.datos.version !== nube.version) {
          linea(`! [rejected] ${repo.rama} (fetch first): otro integrante hizo push. Pulsa «Traer cambios (git pull)» y vuelve a hacer el commit; lo que escribiste sigue en el editor.`, 't-mal');
          return;
        }
      }
      const c = await G.commit(repo, { autor, mensaje, archivos: { [archivo]: area.value } });
      G.guardar(almacen, repo); // sobrevive a cerrar la página mientras el push está pendiente
      const { mas, menos } = G.contarDiff(G.diffLineas((G.padreDe(repo, c) || { archivos: {} }).archivos[archivo] || '', c.archivos[archivo]));
      linea(`[${repo.rama} ${c.sha}] ${mensaje}`, 't-bien');
      linea(` 1 archivo cambiado, ${plural(mas, 'línea agregada', 'líneas agregadas')} (+), ${plural(menos, 'línea quitada', 'líneas quitadas')} (−)`);
      linea(`$ git push origin ${repo.rama}`, 't-cmd');
      if (nube) {
        const r = await push();
        if (!r.ok) {
          linea(`  ! ${r.motivo}`, 't-mal');
        } else linea(`  → subido al servidor: tu equipo ya lo ve. El push dispara el pipeline (on: push).`, 't-bien');
      } else linea(`  → el push dispara el pipeline (on: push). Míralo en la pestaña «Pipeline».`, 't-bien');
      almacen.removeItem(BORRADOR());
      G.guardar(almacen, repo);
      $('mensaje').value = '';
      pintarCambios(); pintarHistorial();
      pestaña('panel-pipeline');
      await correrPipeline(c, { evento: 'push' });
      await push(); // la ejecución también queda en el servidor
      // El ayudante lee el commit y su pipeline y deja una pista (si el equipo lo tiene encendido).
      if (nube && $('pistas-auto').checked) { pestaña('panel-codigo'); pedirPistas(); }
    } finally { guardando = false; subir.disabled = false; pintarCambios(); }
  });
  $('pull').addEventListener('click', async () => {
    if (guardando || corriendo) return;
    const terminal = $('terminal-commit');
    terminal.textContent = '';
    terminal.appendChild(el('span', 't-cmd', `$ git pull origin ${repo.rama}\n`));
    try {
      const antes = repo.commits.length;
      await pull();
      const nuevos = repo.commits.length - antes;
      terminal.appendChild(el('span', 't-bien', nuevos > 0 ? `  ${plural(nuevos, 'commit nuevo', 'commits nuevos')} del equipo. Lo que tenías sin commit sigue en el editor.\n` : '  Ya estabas al día.\n'));
      pintarCambios(); pintarHistorial(); pintarEjecuciones();
    } catch (e) { terminal.appendChild(el('span', 't-mal', '  ' + e.message + '\n')); }
  });

  // ───────────── El lint del pipeline: el revisor + las reglas del equipo ─────────────
  function lint(texto) {
    const revision = R.revisar(texto);
    const lista = [];
    if (!revision.length) lista.push({ nivel: 'error', texto: 'No encontré ningún «Escenario:» ni «Esquema del escenario:»' });
    G.reglasDelEquipo(revision, equipo).forEach((x) => lista.push(x));
    revision.forEach((e) => e.hallazgos.forEach((x) => { if (x.nivel !== 'ok' || /^(Salen|Sale) /.test(x.texto)) lista.push(Object.assign({}, x, { texto: `«${e.titulo}» · ${x.texto}` })); }));
    const errores = lista.filter((x) => x.nivel === 'error').length;
    const avisos = lista.filter((x) => x.nivel === 'aviso').length;
    const pruebas = revision.reduce((n, e) => n + e.pruebas, 0);
    return { revision, lista, errores, avisos, pruebas };
  }

  // ───────────── El pipeline ─────────────
  const ETAPAS = ['Checkout', 'Lint · revisor de escenarios', 'Match de pasos', 'Ejecución', 'Reporte'];
  const reloj = (t0) => { const ms = Math.round(performance.now() - t0); return `[${String(Math.floor(ms / 1000)).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}]`; };

  async function correrPipeline(c, { silencioso, evento } = {}) {
    corriendo = true; $('hacer-commit').disabled = true; $('re-ejecutar').disabled = true;
    const n = repo.ejecuciones.filter((r) => r.n < 1000).reduce((m, r) => Math.max(m, r.n), 0) + 1;
    const run = { n, sha: c.sha, mensaje: c.mensaje, autor: c.autor, evento: evento || 'push', fecha: new Date().toISOString(), sistema: sistema.nombre, estado: 'corriendo', etapas: ETAPAS.map((nombre) => ({ nombre, estado: 'pendiente', log: [], ms: 0 })), reporte: null };
    repo.ejecuciones.push(run);
    const t0 = performance.now();
    const pausa = silencioso ? 0 : 450;
    const pintar = () => { if (!silencioso) { pintarEjecuciones(); verEjecucion(run.n); } };
    const etapa = async (i, fn) => {
      const e = run.etapas[i];
      e.estado = 'corriendo'; pintar();
      const t = performance.now();
      const log = (texto) => { e.log.push(`${reloj(t0)} ${texto}`); };
      await espera(pausa);
      try { e.estado = (await fn(log)) || 'ok'; } catch (err) { e.estado = 'falla'; log('✗ El pipeline se detuvo: ' + err.message); }
      e.ms = Math.round(performance.now() - t);
      pintar();
      return e.estado;
    };
    const texto = c.archivos[archivo] || '';
    const rep = { equipo: equipo.nombre, rama: repo.rama, sistema: sistema.nombre, commit: { sha: c.sha, mensaje: c.mensaje, autor: c.autor, fecha: c.fecha }, archivo, texto, lint: null, match: null, ejecucion: null };
    const omitirDesde = (i, porque) => { for (let k = i; k < run.etapas.length - 1; k++) { run.etapas[k].estado = 'omitida'; run.etapas[k].log.push(porque); } };

    await etapa(0, (log) => {
      log(`Rama ${repo.rama} · commit ${c.sha} «${c.mensaje}» · autor: ${c.autor}`);
      log(`${archivo}: ${plural(texto.split('\n').length, 'línea', 'líneas')}`);
      log(`Sistema bajo prueba: ${sistema.nombre}`);
    });
    const estadoLint = await etapa(1, (log) => {
      const l = lint(texto);
      rep.lint = { errores: l.errores, avisos: l.avisos, pruebas: l.pruebas, lista: l.lista };
      log(`Revisor de escenarios: ${plural(l.revision.length, 'escenario', 'escenarios')} · ${l.pruebas === 1 ? 'sale 1 prueba' : 'salen ' + l.pruebas + ' pruebas'}`);
      l.lista.forEach((x) => log(`${x.nivel === 'error' ? '✗ error' : x.nivel === 'aviso' ? '! aviso' : '✓'}  ${x.texto}`));
      log(l.errores ? `✗ ${plural(l.errores, 'error', 'errores')}: el pipeline se detiene aquí (falla rápido: no se ejecuta lo que está mal escrito)` : `✓ Sin errores${l.avisos ? ` (con ${plural(l.avisos, 'aviso', 'avisos')}: léelos)` : ''}`);
      return l.errores ? 'falla' : l.avisos ? 'aviso' : 'ok';
    });
    let estadoMatch = 'omitida';
    if (estadoLint === 'falla') omitirDesde(2, 'No corrió: el lint falló.');
    else {
      estadoMatch = await etapa(2, (log) => {
        const cat = sistema.catalogo;
        const casos = cat.casos(texto);
        const vistos = new Set();
        const filas = [];
        let faltan = 0;
        log(`Catálogo de pasos de ${sistema.nombre}: ${plural(cat.PASOS.length, 'paso', 'pasos')}`);
        casos.forEach((caso) => caso.pasos.forEach((p) => {
          const hallado = cat.buscar(p.texto, p.tipo);
          const clave = (hallado ? hallado.paso.id : 'x') + '|' + p.linea;
          if (vistos.has(clave)) return;
          vistos.add(clave);
          if (hallado) { filas.push({ linea: p.linea, texto: p.textoCompleto, paso: hallado.paso.id }); log(`✓ línea ${p.linea}: ${p.textoCompleto}  →  ${hallado.paso.id}`); }
          else {
            faltan++;
            const s = cat.PASOS.length ? cat.sugerir(p.texto) : null;
            filas.push({ linea: p.linea, texto: p.textoCompleto, paso: null, sugerencia: s ? s.ejemplo : null });
            log(`? línea ${p.linea}: ${p.textoCompleto}  →  paso no definido` + (s ? `. ¿Quisiste decir «${s.ejemplo}»?` : ''));
          }
        }));
        rep.match = { pasos: filas, faltan };
        log(faltan ? `✗ ${plural(faltan, 'paso no definido', 'pasos no definidos')}. Escríbelos como los del catálogo (pestaña «Catálogo de pasos»), o repórtalo como hallazgo de testabilidad: «este paso no existe y lo necesito»` : '✓ Todos los pasos están en el catálogo');
        return faltan ? 'falla' : 'ok';
      });
      if (estadoMatch === 'falla') omitirDesde(3, 'No corrió: hay pasos no definidos.');
      else {
        await etapa(3, async (log) => {
          if (!sistema.aqui) { log(sistema.porque); rep.ejecucion = { espera: sistema.porque }; return 'espera'; }
          log(`Cada escenario (y cada fila de Ejemplos) corre con un ${sistema.nombre} nuevo, en la memoria de esta página.`);
          const reporte = await sistema.catalogo.ejecutar(texto, () => sistema.crear(), {
            alTerminar: (r) => {
              log(`${r.estado === 'verde' ? '✓' : r.estado === 'rojo' ? '✗' : '…'} ${r.titulo}`);
              if (r.estado === 'rojo') r.mensaje.split('\n').forEach((x) => log('    ' + x));
            },
          });
          rep.ejecucion = reporte;
          log(reporte.resumen.texto);
          return reporte.resumen.rojos ? 'falla' : 'ok';
        });
      }
    }
    await etapa(4, (log) => { log('Reporte armado: pestaña «Reporte» (se puede descargar en HTML o copiar para Trello y Jira).'); });
    const estados = run.etapas.map((e) => e.estado);
    run.estado = estados.includes('falla') ? 'falla' : estados.includes('espera') ? 'espera' : 'ok';
    run.ms = Math.round(performance.now() - t0);
    rep.run = { n: run.n, estado: run.estado, etapas: run.etapas.map((e) => ({ nombre: e.nombre, estado: e.estado, ms: e.ms })) };
    run.reporte = rep;
    G.guardar(almacen, repo);
    corriendo = false; $('re-ejecutar').disabled = false;
    if (!silencioso) { pintarEjecuciones(); verEjecucion(run.n); pintarHistorial(); pintarCambios(); }
    return run;
  }
  $('re-ejecutar').addEventListener('click', async () => {
    const h = G.head(repo);
    if (!h || corriendo || soloLectura) return;
    await correrPipeline(h, { evento: 'manual' });
    await push();
  });
  const nombreRun = (r) => (r.evento === 'pipeline real' ? `#R${r.n - 1000}` : `#${r.n}`);

  // ── Pintar el pipeline ──
  const ICONO = { ok: '✓', aviso: '!', falla: '✗', omitida: '–', pendiente: '·', corriendo: '◌', espera: '⏸' };
  const NOMBRE_ESTADO = { ok: 'en verde', aviso: 'con avisos', falla: 'en rojo', omitida: 'omitida', pendiente: 'pendiente', corriendo: 'corriendo…', espera: 'espera el pipeline real' };
  function pintarEjecuciones() {
    const lista = $('ejecuciones');
    lista.textContent = '';
    if (!repo.ejecuciones.length) { lista.appendChild(el('p', 'nota', 'Todavía no hay ejecuciones: haz tu primer commit.')); return; }
    repo.ejecuciones.slice().reverse().forEach((r) => {
      const b = el('button', 'run s-' + r.estado + (r.n === runVisto ? ' sel' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'ic', ICONO[r.estado] || '·'));
      b.appendChild(el('span', 'run-t', `${nombreRun(r)} · ${r.mensaje}`));
      b.appendChild(el('span', 'run-m', `${r.sha} · ${r.evento === 'semilla' ? 'sembrado por el instructor' : r.evento === 'manual' ? 'a mano' : r.evento === 'pipeline real' ? 'pipeline real: Playwright en GitHub Actions' : 'push'}${r.ms ? ' · ' + (r.ms / 1000).toFixed(1) + ' s' : ''}`));
      b.dataset.n = r.n;
      b.addEventListener('click', () => verEjecucion(r.n));
      lista.appendChild(b);
    });
  }
  function verEjecucion(n) {
    const r = repo.ejecuciones.find((x) => x.n === n);
    if (!r) return;
    runVisto = n;
    Array.from($('ejecuciones').children).forEach((b) => b.classList.toggle('sel', b.dataset.n === String(n)));
    const caja = $('detalle-run');
    caja.textContent = '';
    caja.appendChild(el('h3', '', `Ejecución ${nombreRun(r)} · ${NOMBRE_ESTADO[r.estado] || r.estado}`));
    caja.appendChild(el('p', 'nota', `Commit ${r.sha} «${r.mensaje}» · ${r.autor} · ${new Date(r.fecha).toLocaleString('es-CO')}`));
    const ol = el('ol', 'etapas');
    r.etapas.forEach((e) => {
      const li = el('li', 'etapa s-' + e.estado);
      const det = el('details');
      if (e.estado === 'falla' || e.estado === 'corriendo' || e.estado === 'espera') det.open = true;
      const sum = el('summary');
      sum.appendChild(el('span', 'ic', ICONO[e.estado]));
      sum.appendChild(el('b', '', e.nombre));
      sum.appendChild(el('span', 'dur', e.estado === 'corriendo' ? 'corriendo…' : e.ms ? (e.ms / 1000).toFixed(1) + ' s' : NOMBRE_ESTADO[e.estado]));
      det.appendChild(sum);
      if (e.log.length) det.appendChild(el('pre', 'log', e.log.join('\n')));
      li.appendChild(det);
      ol.appendChild(li);
    });
    caja.appendChild(ol);
    pintarReporte(r);
  }

  // ───────────── Historial (git log) ─────────────
  function pintarHistorial() {
    const ul = $('historial');
    ul.textContent = '';
    repo.commits.slice().reverse().forEach((c, k) => {
      const run = repo.ejecuciones.slice().reverse().find((r) => r.sha === c.sha);
      const d = G.diffDelCommit(repo, c);
      const mas = d.reduce((s, x) => s + x.mas, 0), menos = d.reduce((s, x) => s + x.menos, 0);
      const li = el('li', 'commit');
      const b = el('button', 'commit-b');
      b.type = 'button';
      b.appendChild(el('code', 'sha', c.sha));
      b.appendChild(el('span', 'c-msg', c.mensaje + (k === 0 ? '  (HEAD)' : '')));
      b.appendChild(el('span', 'c-meta', `${c.autor}${c.sembrado ? ' · sembrado' : ''} · ${new Date(c.fecha).toLocaleString('es-CO')} · +${mas} −${menos}`));
      if (run) b.appendChild(el('span', 'insig s-' + run.estado, `${ICONO[run.estado]} pipeline #${run.n}`));
      b.addEventListener('click', () => verCommit(c));
      li.appendChild(b);
      ul.appendChild(li);
    });
    if (repo.commits.length) verCommit(G.head(repo));
  }
  function verCommit(c) {
    const caja = $('detalle-commit');
    caja.textContent = '';
    const p = G.padreDe(repo, c);
    caja.appendChild(el('h3', '', `commit ${c.sha}`));
    caja.appendChild(el('p', 'nota', `${c.autor} · ${new Date(c.fecha).toLocaleString('es-CO')} · padre: ${p ? p.sha : '(ninguno: es el primero)'}`));
    caja.appendChild(el('p', '', c.mensaje));
    G.diffDelCommit(repo, c).forEach((d) => {
      caja.appendChild(el('p', 'nota', `${d.archivo}${d.nuevo ? ' (archivo nuevo)' : ''}: +${d.mas} −${d.menos}`));
      const div = el('div');
      pintarDiff(div, d.lineas, !d.nuevo);
      caja.appendChild(div);
    });
    const barra = el('div', 'barra');
    const volver = el('button', '', 'Llevar esta versión al editor');
    volver.type = 'button';
    volver.addEventListener('click', () => {
      area.value = c.archivos[archivo] || '';
      almacen.setItem(BORRADOR(), area.value);
      pintarCambios(); pestaña('panel-codigo');
      $('estado-git').textContent += ` (Trajiste la versión ${c.sha}: si haces commit, queda como un commit nuevo encima, igual que «git revert».)`;
    });
    barra.appendChild(volver);
    caja.appendChild(barra);
  }

  // ───────────── El reporte ─────────────
  function pintarReporte(run) {
    const caja = $('reporte');
    caja.textContent = '';
    const rep = run.reporte;
    $('descargar-reporte').disabled = !rep; $('copiar-reporte').disabled = !rep;
    if (!rep) { caja.appendChild(el('p', 'nota', 'El reporte sale cuando termina el pipeline.')); return; }
    caja.appendChild(el('p', 'resumen ' + (run.estado === 'ok' ? 'r-ok' : run.estado === 'falla' ? 'r-error' : 'r-aviso'), resumenRun(run)));
    if (rep.ejecucion && rep.ejecucion.escenarios) rep.ejecucion.escenarios.forEach((r) => caja.appendChild(tarjetaEscenario(r)));
    else if (rep.ejecucion && rep.ejecucion.espera) caja.appendChild(el('p', 'nota', rep.ejecucion.espera));
    if (rep.match && rep.match.faltan) {
      caja.appendChild(el('h4', '', 'Pasos no definidos'));
      const ul = el('ul', 'hallazgos');
      rep.match.pasos.filter((p) => !p.paso).forEach((p) => { const li = el('li', 'h-error'); li.appendChild(el('span', 't', `Línea ${p.linea}: ${p.texto}` + (p.sugerencia ? ` · ¿Quisiste decir «${p.sugerencia}»?` : ''))); ul.appendChild(li); });
      caja.appendChild(ul);
    }
    if (rep.lint && rep.lint.lista.length) {
      caja.appendChild(el('h4', '', 'La revisión (lint)'));
      const ul = el('ul', 'hallazgos');
      rep.lint.lista.forEach((x) => { const li = el('li', 'h-' + x.nivel); li.appendChild(el('span', 'nivel', (x.nivel === 'ok' ? '✓ ' : x.nivel === 'aviso' ? '! ' : '✗ ') + x.nivel)); li.appendChild(el('span', 't', x.texto)); ul.appendChild(li); });
      caja.appendChild(ul);
    }
  }
  function resumenRun(run) {
    const rep = run.reporte;
    if (run.estado === 'ok') return `Pipeline #${run.n} en verde · ${rep.ejecucion && rep.ejecucion.resumen ? rep.ejecucion.resumen.texto : ''}`;
    const enRojo = run.etapas.find((e) => e.estado === 'falla');
    if (enRojo) return `Pipeline #${run.n} en rojo en «${enRojo.nombre}»` + (rep.ejecucion && rep.ejecucion.resumen ? ` · ${rep.ejecucion.resumen.texto}` : '');
    return `Pipeline #${run.n}: revisado y con todos los pasos en el catálogo. La ejecución espera el pipeline real.`;
  }
  const ICONO_PASO = { verde: '✓', rojo: '✗', 'no definido': '?', omitido: '–' };
  function tarjetaEscenario(r) {
    const caja = el('div', 'esc e-' + r.estado);
    caja.appendChild(el('h4', '', (r.estado === 'verde' ? '✓ ' : r.estado === 'rojo' ? '✗ ' : '… ') + r.titulo));
    const chips = el('div', 'chips');
    [r.estado === 'pendiente' ? 'sin ejecutar' : 'en ' + r.estado, 'línea ' + r.linea].concat(r.fila ? ['fila ' + r.fila.numero + ' de Ejemplos'] : []).concat(r.etiquetas || []).forEach((t) => chips.appendChild(el('span', 'chip', t)));
    caja.appendChild(chips);
    if (r.estado === 'pendiente') caja.appendChild(el('p', 'nota', r.mensaje));
    const ul = el('ul', 'pasos-ej');
    r.pasos.forEach((p) => {
      const li = el('li', 'p-' + p.estado.replace(' ', '-'));
      li.appendChild(el('span', 'ic', ICONO_PASO[p.estado] || '–'));
      const d = el('div'); d.appendChild(el('div', 'tx', p.texto));
      if (p.estado === 'rojo') {
        const vs = el('div', 'vs');
        if (p.esperado !== undefined) { vs.appendChild(el('b', '', 'Esperado')); vs.appendChild(el('span', '', String(p.esperado))); vs.appendChild(el('b', '', 'Obtenido')); vs.appendChild(el('span', '', String(p.obtenido))); }
        else { vs.appendChild(el('b', '', 'Falla')); vs.appendChild(el('span', '', p.mensaje)); }
        d.appendChild(vs);
      }
      li.appendChild(d); ul.appendChild(li);
    });
    caja.appendChild(ul);
    return caja;
  }

  // ── Descargar el reporte en HTML (un archivo que abre solo, sin internet) ──
  const esc = (t) => String(t === undefined || t === null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function reporteHTML(run) {
    const rep = run.reporte;
    const etapas = run.etapas.map((e) => `<li class="s-${esc(e.estado)}"><b>${esc(ICONO[e.estado])} ${esc(e.nombre)}</b> · ${esc(NOMBRE_ESTADO[e.estado])}${e.ms ? ' · ' + (e.ms / 1000).toFixed(1) + ' s' : ''}</li>`).join('');
    const escenarios = rep.ejecucion && rep.ejecucion.escenarios ? rep.ejecucion.escenarios.map((r) => `<section class="e-${esc(r.estado)}"><h3>${esc(r.estado === 'verde' ? '✓' : r.estado === 'rojo' ? '✗' : '…')} ${esc(r.titulo)}</h3><p class="n">${esc((r.etiquetas || []).join(' '))} · línea ${esc(r.linea)}${r.fila ? ' · fila ' + esc(r.fila.numero) : ''}</p><ul>${r.pasos.map((p) => `<li class="p-${esc(p.estado.replace(' ', '-'))}">${esc(ICONO_PASO[p.estado] || '–')} ${esc(p.texto)}${p.estado === 'rojo' ? `<div class="vs">${p.esperado !== undefined ? `<b>Esperado:</b> ${esc(p.esperado)}<br><b>Obtenido:</b> ${esc(p.obtenido)}` : esc(p.mensaje)}</div>` : ''}</li>`).join('')}</ul></section>`).join('') : `<p>${esc(rep.ejecucion && rep.ejecucion.espera ? rep.ejecucion.espera : 'La ejecución no corrió (mira las etapas).')}</p>`;
    const lint = rep.lint ? `<ul>${rep.lint.lista.map((x) => `<li class="h-${esc(x.nivel)}">${esc(x.nivel)}: ${esc(x.texto)}</li>`).join('')}</ul>` : '<p>No corrió.</p>';
    const match = rep.match ? `<ul>${rep.match.pasos.map((p) => `<li class="${p.paso ? 'h-ok' : 'h-error'}">línea ${esc(p.linea)}: ${esc(p.texto)} → ${p.paso ? esc(p.paso) : 'paso no definido' + (p.sugerencia ? ' (¿«' + esc(p.sugerencia) + '»?)' : '')}</li>`).join('')}</ul>` : '<p>No corrió.</p>';
    const feature = esc(rep.texto).split('\n').map((l, i) => `<span class="ln">${String(i + 1).padStart(3, ' ')}</span> ${l}`).join('\n');
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reporte · ${esc(rep.equipo)} · pipeline #${esc(run.n)}</title><style>
body{margin:0;background:#f7f6f2;color:#1d2130;font:15px/1.5 "Nunito","Segoe UI",system-ui,sans-serif}.w{max-width:960px;margin:0 auto;padding:20px}
h1,h2{font-family:"Archivo Black","Arial Black",sans-serif;font-weight:400}h1{font-size:28px;margin:6px 0}h1 span{color:#5b34c9}
.c{background:#fff;border:2px solid #1d2130;border-radius:12px;box-shadow:4px 4px 0 #1d2130;padding:14px 16px;margin:14px 0}
.r{font-weight:800;font-size:18px}.s-ok,.e-verde,.p-verde,.h-ok{color:#1e5a22}.s-falla,.e-rojo,.p-rojo,.p-no-definido,.h-error{color:#9c1616}.s-aviso,.s-espera,.h-aviso{color:#7a5200}.s-omitida,.p-omitido{color:#6b6f7b}
section{border:2px solid #9a968b;padding:4px 12px;margin:10px 0;background:#fff;border-radius:8px}section.e-verde{border-color:#2f7d32;background:#f3fbec}section.e-rojo{border-color:#c62828;background:#fff4f1}
h3{margin:4px 0;font-size:16px;color:#1d2130}.n{color:#454a58;font-size:13px;margin:0}ul{padding-left:20px}li{margin:3px 0}.vs{font:13px/1.5 Consolas,monospace;color:#1d2130;background:#ffe9e3;border-radius:6px;padding:4px 8px;margin:4px 0}
pre{font:12.5px/1.5 Consolas,"Cascadia Mono",monospace;background:#1f2331;color:#e8ebf2;border-radius:10px;padding:12px;overflow:auto}.ln{color:#8c93a8}
.k{display:inline-block;border:2px solid #1d2130;border-radius:999px;padding:1px 10px;font-weight:800;font-size:13px;margin:2px;background:#fff}</style></head><body><div class="w">
<p><b>knot academy × accenture</b> · Bootcamp QA &amp; Automatización · Taller</p>
<h1>Reporte del pipeline #${esc(run.n)} · <span>${esc(rep.equipo)}</span></h1>
<p><span class="k">rama ${esc(rep.rama)}</span><span class="k">commit ${esc(rep.commit.sha)}</span><span class="k">${esc(rep.sistema)}</span><span class="k">${esc(new Date(run.fecha).toLocaleString('es-CO'))}</span></p>
<div class="c"><p class="r s-${esc(run.estado)}">${esc(resumenRun(run))}</p><p>«${esc(rep.commit.mensaje)}» · ${esc(rep.commit.autor)}</p><ol>${etapas}</ol></div>
<div class="c"><h2>Ejecución</h2>${escenarios}</div>
<div class="c"><h2>Match de pasos</h2>${match}</div>
<div class="c"><h2>Revisión (lint)</h2>${lint}</div>
<div class="c"><h2>${esc(rep.archivo)}</h2><pre>${feature}</pre></div>
<p class="n">Generado por el Taller del Bootcamp QA (Knot Academy) en el navegador. Sistema de práctica: los datos son ficticios.</p>
</div></body></html>`;
  }
  function descargar(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const runActual = () => repo.ejecuciones.find((x) => x.n === runVisto);
  $('descargar-reporte').addEventListener('click', () => { const r = runActual(); if (r && r.reporte) descargar(`reporte-${equipo.id}-pipeline-${r.n}-${r.sha}.html`, reporteHTML(r), 'text/html'); });
  $('copiar-reporte').addEventListener('click', () => {
    const r = runActual(); if (!r || !r.reporte) return;
    const rep = r.reporte;
    const md = rep.ejecucion && rep.ejecucion.escenarios ? sistema.catalogo.aMarkdown(rep.ejecucion, `Pipeline #${r.n} · ${rep.equipo} · ${r.sha}`) : `## Pipeline #${r.n} · ${rep.equipo} · ${r.sha}\n\n**${resumenRun(r)}**\n\n` + (rep.match ? rep.match.pasos.map((p) => `- ${p.paso ? '✓' : '?'} línea ${p.linea}: ${p.texto}${p.paso ? '' : ' — **paso no definido**' + (p.sugerencia ? `; ¿«${p.sugerencia}»?` : '')}`).join('\n') : (rep.lint ? rep.lint.lista.map((x) => `- ${x.nivel}: ${x.texto}`).join('\n') : ''));
    copiar(md, $('copiado'));
  });
  function copiar(texto, aviso) {
    const listo = () => { aviso.textContent = 'Copiado'; setTimeout(() => { aviso.textContent = ''; }, 2500); };
    const aMano = () => { const t = document.createElement('textarea'); t.value = texto; t.style.position = 'fixed'; t.style.left = '-9999px'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); listo(); } catch (e) { aviso.textContent = 'Selecciónalo y usa Ctrl + C'; } document.body.removeChild(t); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(listo, aMano); else aMano();
  }

  // ───────────── La rama: descargar y cargar (como un git bundle) ─────────────
  $('exportar').addEventListener('click', () => descargar(`rama-${equipo.id}-${new Date().toISOString().slice(0, 10)}.json`, G.exportar(repo), 'application/json'));
  $('importar').addEventListener('change', async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    try {
      const nuevo = G.importar(await f.text(), equipo.id);
      if (!confirm(`La rama del archivo tiene ${plural(nuevo.commits.length, 'commit', 'commits')}. Reemplaza la de este navegador (${plural(repo.commits.length, 'commit', 'commits')}). ¿Seguimos?`)) return;
      repo = nuevo; G.guardar(almacen, repo); almacen.removeItem(BORRADOR()); runVisto = null;
      if (nube) { const r = await push(); if (!r.ok) { alert('El servidor no aceptó esa rama: ' + r.motivo); await pull(); } }
      mostrarTaller();
    } catch (e) { alert(e.message); }
    ev.target.value = '';
  });

  // ───────────── El catálogo del sistema ─────────────
  function pintarCatalogo() {
    const caja = $('catalogo');
    caja.textContent = '';
    const cat = sistema.catalogo;
    caja.appendChild(el('p', '', `${sistema.nombre}: ${plural(cat.PASOS.length, 'paso', 'pasos')}. Un paso de tu escenario tiene que decir lo mismo que uno de estos, con tus datos en los {parámetros}. «Y» y «Pero» valen lo que el paso de arriba.`));
    if (!sistema.aqui && sistema.porque) caja.appendChild(el('p', 'nota', sistema.porque));
    const params = cat.parametros();
    const tabla = el('table', 'params');
    const th = el('tr'); ['Parámetro', 'Qué va', 'Por ejemplo'].forEach((t) => th.appendChild(el('th', '', t))); tabla.appendChild(th);
    params.forEach((p) => { const tr = el('tr'); tr.appendChild(el('td', '', '{' + p.nombre + '}')); tr.appendChild(el('td', '', p.ayuda)); const td = el('td'); td.appendChild(el('code', '', p.ejemplo)); tr.appendChild(td); tabla.appendChild(tr); });
    caja.appendChild(tabla);
    ['Dado', 'Cuando', 'Entonces'].forEach((tipo) => {
      const pasos = cat.listar().filter((p) => p.tipo === tipo);
      if (!pasos.length) return;
      caja.appendChild(el('h3', '', tipo));
      pasos.forEach((p) => {
        const c = el('div', 'paso-cat');
        const pat = el('p'); pat.appendChild(el('code', 'patron', p.patrones[0])); c.appendChild(pat);
        c.appendChild(el('p', 'nota', p.descripcion));
        [p.ejemplo].concat(p.ejemplos).forEach((ej) => {
          const fila = el('div', 'ej'); fila.appendChild(el('code', '', ej));
          const b = el('button', '', 'Insertar'); b.type = 'button';
          b.addEventListener('click', () => insertar(ej));
          fila.appendChild(b); c.appendChild(fila);
        });
        caja.appendChild(c);
      });
    });
  }
  function insertar(linea) {
    pestaña('panel-codigo');
    const v = area.value, pos = area.selectionStart != null ? area.selectionStart : v.length;
    const fin0 = v.indexOf('\n', pos), fin = fin0 < 0 ? v.length : fin0;
    area.value = v.slice(0, fin) + '\n    ' + linea + v.slice(fin);
    area.focus(); area.setSelectionRange(fin + 5 + linea.length, fin + 5 + linea.length);
    almacen.setItem(BORRADOR(), area.value); pintarCambios();
  }

  // ───────────── El tablero del instructor ─────────────
  const ESTADO_CORTO = { ok: '✓ verde', falla: '✗ rojo', aviso: '! avisos', espera: '⏸ espera real', corriendo: '◌' };
  async function mostrarTablero() {
    $('pantalla-entrada').hidden = true; $('pantalla-taller').hidden = true; $('pantalla-tablero').hidden = false;
    const caja = $('tablero');
    caja.textContent = 'Cargando…';
    const r = await pedir('GET', '/tablero');
    caja.textContent = '';
    if (r.estado !== 200) { caja.appendChild(el('p', 'error-entrada', r.datos.error || 'No se pudo leer el tablero')); return; }
    const t = el('table', 'tablero');
    const th = el('tr'); ['Equipo', 'Sistema', 'Commits', 'Último commit', 'Pipeline', 'Pipeline real', 'IA hoy', ''].forEach((x) => th.appendChild(el('th', '', x))); t.appendChild(th);
    r.datos.equipos.forEach((e) => {
      const tr = el('tr');
      tr.appendChild(el('td', '', e.nombre));
      tr.appendChild(el('td', '', e.sistema));
      tr.appendChild(el('td', 'n', String(e.commits)));
      tr.appendChild(el('td', '', e.ultimo ? `${e.ultimo.sha} «${e.ultimo.mensaje}» · ${e.ultimo.autor} · ${new Date(e.ultimo.fecha).toLocaleString('es-CO')}` : '—'));
      tr.appendChild(el('td', e.ultimaEjecucion ? 's-' + e.ultimaEjecucion.estado : '', e.ultimaEjecucion ? `#${e.ultimaEjecucion.n} ${ESTADO_CORTO[e.ultimaEjecucion.estado] || e.ultimaEjecucion.estado}` : '—'));
      tr.appendChild(el('td', e.real ? 's-' + e.real.estado : '', e.real ? `${ESTADO_CORTO[e.real.estado] || e.real.estado} · ${e.real.sha}` : '—'));
      tr.appendChild(el('td', 'n', `${e.iaHoy}/${r.datos.iaTope}`));
      const td = el('td'); const b = el('button', '', 'Ver la rama'); b.type = 'button'; b.disabled = !e.commits;
      b.addEventListener('click', () => verRamaDe(e.id)); td.appendChild(b); tr.appendChild(td);
      t.appendChild(tr);
    });
    caja.appendChild(t);
    caja.appendChild(el('p', 'nota', `Actualizado a las ${new Date().toLocaleTimeString('es-CO')}. Lo que cada equipo ve es lo mismo que ves aquí al abrir su rama (en solo lectura).`));
  }
  async function verRamaDe(id) {
    const e = DATOS.equipos.find((x) => x.id === id);
    equipo = e; sistema = SISTEMAS[e.sistema] || SISTEMAS['banco-demo']; archivo = e.archivo; soloLectura = true; runVisto = null;
    try { await pull(); } catch (err) { alert(err.message); return; }
    $('pantalla-tablero').hidden = true;
    mostrarTaller();
  }
  $('refrescar-tablero').addEventListener('click', mostrarTablero);

  // ── El modo museo: el viernes no corre nada en vivo. Un solo HTML con el último reporte de cada equipo y la rúbrica ──
  const RUBRICA = [
    ['El caso', 'El esperado tiene un dato exacto y la técnica tiene nombre (borde, partición, negativo).'],
    ['El hallazgo', 'El rojo está en su caja (sistema, script o ambiente), con el esperado contra el obtenido, y otro tester lo reproduce.'],
    ['La trazabilidad', 'Regla → CP → evidencia: el ID del caso lleva al reporte.'],
    ['Su criterio', 'Qué le confía a la máquina, qué a la IA y qué no, y por qué.'],
  ];
  async function museo() {
    const estado = $('museo-estado');
    estado.textContent = 'Armando el museo…';
    const t = await pedir('GET', '/tablero');
    if (t.estado !== 200) { estado.textContent = 'No se pudo leer el tablero'; return; }
    let estilo = '';
    const partes = [];
    for (const e of t.datos.equipos) {
      if (!e.commits) continue;
      const r = await pedir('GET', '/repo?equipo=' + encodeURIComponent(e.id));
      const runs = ((r.datos.repo && r.datos.repo.ejecuciones) || []).filter((x) => x.reporte);
      const ultima = runs.filter((x) => x.evento !== 'pipeline real').slice(-1)[0];
      const real = runs.filter((x) => x.evento === 'pipeline real').slice(-1)[0];
      for (const run of [ultima, real].filter(Boolean)) {
        const doc = reporteHTML(run);
        if (!estilo) estilo = (doc.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
        partes.push({ id: e.id + (run === real ? '-real' : ''), nombre: e.nombre + (run === real ? ' · ejecución real (Playwright)' : ''), cuerpo: (doc.match(/<div class="w">([\s\S]*)<\/div><\/body>/) || ['', ''])[1] });
      }
    }
    const indice = partes.map((p) => `<a class="k" href="#${esc(p.id)}">${esc(p.nombre)}</a>`).join(' ');
    const rub = RUBRICA.map(([c, d]) => `<tr><td><b>${esc(c)}</b></td><td>${esc(d)}</td><td>0 · 1 · 2</td></tr>`).join('');
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Museo del viernes 11 · Bootcamp QA</title><style>${estilo}
table{width:100%;border-collapse:collapse}td{border-top:2px solid #1d2130;padding:6px;vertical-align:top}.equipo{border-top:6px solid #5b34c9;margin-top:30px;padding-top:6px}</style></head><body><div class="w">
<p><b>knot academy × accenture</b> · Bootcamp QA &amp; Automatización</p>
<h1>Museo del viernes 11 · <span>los reportes de los equipos</span></h1>
<p class="n">Descargado el ${esc(new Date().toLocaleString('es-CO'))}. Nada corre en vivo: esto es lo que cada equipo llevó hasta su último commit.</p>
<div class="c"><h2>La rúbrica (0 a 2 por criterio)</h2><table>${rub}</table><p><b>Compuerta:</b> un dato, un nombre o una captura real del cliente anula la presentación. Solo sistemas de práctica, datos sintéticos y nombres neutros.</p></div>
<p>${indice}</p>
${partes.map((p) => `<section class="equipo" id="${esc(p.id)}">${p.cuerpo}</section>`).join('\n')}
</div></body></html>`;
    descargar(`museo-viernes11-${new Date().toISOString().slice(0, 10)}.html`, html, 'text/html');
    estado.textContent = `Listo: ${plural(partes.length, 'reporte', 'reportes')}`;
  }
  $('museo').addEventListener('click', museo);
  $('volver-tablero').addEventListener('click', () => { $('pantalla-taller').hidden = true; mostrarTablero(); });
  $('salir-tablero').addEventListener('click', () => { sesionGuardada.removeItem('taller:nube'); sesionGuardada.removeItem('taller:sesion'); location.reload(); });

  // ───────────── El ayudante de pistas (IA en el servidor: la llave nunca llega a la página) ─────────────
  // No es un chat: lee lo que el equipo escribió y su último pipeline, y da pistas de a una. El prompt queda a la vista.
  function resumenDeLaUltima() {
    const r = repo.ejecuciones.slice().reverse()[0];
    if (!r || !r.reporte) return null;
    const rep = r.reporte;
    const etapa = r.etapas.find((e) => e.estado === 'falla');
    const resumen = { ejecucion: nombreRun(r), estado: r.estado, etapa_en_rojo: etapa ? etapa.nombre : null, commit: r.sha };
    if (rep.ejecucion && rep.ejecucion.resumen) resumen.resultado = rep.ejecucion.resumen.texto;
    if (rep.ejecucion && rep.ejecucion.escenarios) resumen.escenarios_en_rojo = rep.ejecucion.escenarios.filter((e) => e.estado === 'rojo').slice(0, 4).map((e) => ({ titulo: e.titulo, pasos: e.pasos.filter((p) => p.estado !== 'verde').map((p) => ({ texto: p.texto, estado: p.estado, esperado: p.esperado, obtenido: p.obtenido })) }));
    if (rep.match && rep.match.faltan) resumen.pasos_no_definidos = rep.match.pasos.filter((p) => !p.paso).map((p) => ({ linea: p.linea, texto: p.texto }));
    if (rep.lint) resumen.lint = rep.lint.lista.filter((x) => x.nivel !== 'ok').slice(0, 8).map((x) => `${x.nivel}: ${x.texto}`);
    return resumen;
  }
  async function pedirPistas() {
    const salida = $('ia-salida');
    salida.textContent = '';
    const texto = area.value;
    const vetado = await G.compuerta(texto, DATOS.vetados);
    if (vetado.length) { salida.appendChild(el('p', 'error-entrada', `No se manda a la IA: línea ${vetado[0].linea}: ${vetado[0].motivo}`)); return; }
    $('pedir-pistas').disabled = true;
    salida.appendChild(el('p', 'nota', 'Leyendo tu escenario y tu último pipeline… (unos segundos)'));
    let r;
    try { r = await pedir('POST', '/ia', { plantilla: 'pistas', texto, reporte: resumenDeLaUltima() }, 45000); } catch (e) { r = { estado: 0, datos: { error: 'El ayudante no respondió a tiempo. Intenta de nuevo' } }; }
    $('pedir-pistas').disabled = false;
    salida.textContent = '';
    if (r.estado !== 200) { salida.appendChild(el('p', 'error-entrada', r.datos.error || 'El ayudante no respondió')); return; }
    pintarPistas(salida, r.datos);
    if (r.datos.prompt) mostrarPrompt(r.datos.prompt);
  }
  function pintarPistas(salida, d) {
    const j = d.json;
    if (!j || !Array.isArray(j.pistas)) { salida.appendChild(el('pre', 'log', d.texto || '(sin respuesta)')); return; }
    if (j.bien) { const p = el('p', 'bien-ia'); p.appendChild(el('b', '', 'Va bien: ')); p.appendChild(document.createTextNode(j.bien)); salida.appendChild(p); }
    if (j.tema) { const p = el('p'); p.appendChild(el('b', '', 'Para mirar ahora: ')); p.appendChild(document.createTextNode(j.tema)); salida.appendChild(p); }
    const lista = el('ol', 'pistas');
    salida.appendChild(lista);
    const pistas = j.pistas.slice(0, 3);
    let vistas = 0;
    const otra = el('button', '', 'Otra pista (más directa)'); otra.type = 'button';
    const mostrarOtra = () => {
      const x = pistas[vistas++];
      const li = el('li', 'pista-' + (x.nivel || vistas));
      li.appendChild(el('span', 'chip', `pista ${vistas} de ${pistas.length}`));
      li.appendChild(el('span', '', ' ' + x.texto));
      lista.appendChild(li);
      if (vistas >= pistas.length) otra.hidden = true;
    };
    otra.addEventListener('click', mostrarOtra);
    mostrarOtra();
    salida.appendChild(otra);
    salida.appendChild(el('p', 'nota', 'Prueba primero con la pista 1: la idea es que lo descubran ustedes.' + (typeof d.quedan === 'number' ? ` Le quedan ${d.quedan} consultas hoy a tu equipo.` : '')));
  }
  function mostrarPrompt(pr) {
    $('prompt-sistema').value = pr.sistema;
    $('prompt-usuario').value = pr.usuario;
    $('prompt-caja').hidden = false;
  }
  $('pedir-pistas').addEventListener('click', pedirPistas);
  $('copiar-prompt').addEventListener('click', () => copiar(`${$('prompt-sistema').value}\n\n${$('prompt-usuario').value}`, $('prompt-copiado')));
  /** Trae la plantilla elegida con TU .feature y el resumen de tu último pipeline ya puestos (como en el servidor). */
  async function traerPrompt() {
    const r = await pedir('GET', '/prompt?plantilla=' + encodeURIComponent($('lab-plantilla').value));
    if (r.estado !== 200) return;
    const resumen = resumenDeLaUltima();
    mostrarPrompt({ sistema: r.datos.sistema, usuario: r.datos.usuario.replace('(aquí va tu .feature)', area.value).replace('(aquí va el resumen de tu último pipeline)', resumen ? JSON.stringify(resumen) : '(todavía no hay pipeline)') });
  }
  $('ver-prompt').addEventListener('click', async () => {
    if (!$('prompt-caja').hidden) { $('prompt-caja').hidden = true; return; }
    await traerPrompt();
  });
  $('lab-restaurar').addEventListener('click', traerPrompt);

  // ── El laboratorio: ejecutar el prompt editado, repetirlo y medir la respuesta contra el catálogo ──
  let labCorridas = 0, labUltimo = '';
  async function ejecutarLab() {
    const salida = $('lab-salida');
    const sistemaP = $('prompt-sistema').value, usuarioP = $('prompt-usuario').value;
    for (const t of [sistemaP, usuarioP]) {
      const v = await G.compuerta(t, DATOS.vetados);
      if (v.length) { salida.appendChild(el('p', 'error-entrada', `No se manda a la IA: línea ${v[0].linea}: ${v[0].motivo}`)); return; }
    }
    ['lab-ejecutar', 'lab-repetir', 'lab-medir'].forEach((id) => { $(id).disabled = true; });
    const espera = el('p', 'nota', 'La IA está respondiendo… (unos segundos)');
    salida.appendChild(espera);
    let r;
    try { r = await pedir('POST', '/ia/prompt', { sistema: sistemaP, usuario: usuarioP }, 60000); } catch (e) { r = { estado: 0, datos: { error: 'La IA no respondió a tiempo. Intenta de nuevo' } }; }
    espera.remove();
    $('lab-ejecutar').disabled = false;
    if (r.estado !== 200) { salida.appendChild(el('p', 'error-entrada', r.datos.error || 'La IA no respondió')); $('lab-repetir').disabled = !labUltimo; $('lab-medir').disabled = !labUltimo; return; }
    labCorridas++;
    labUltimo = r.datos.texto || '';
    const caja = el('div', 'lab-run');
    caja.appendChild(el('p', 'paso', `respuesta ${labCorridas} · ${(r.datos.ms / 1000).toFixed(1)} s · le quedan ${r.datos.quedan} ejecuciones hoy a tu equipo` + (r.datos.cortada ? ' · (se cortó: pide algo más corto)' : '')));
    caja.appendChild(el('pre', 'log', labUltimo));
    salida.insertBefore(caja, salida.firstChild);
    $('lab-repetir').disabled = false; $('lab-medir').disabled = false;
  }
  $('lab-ejecutar').addEventListener('click', ejecutarLab);
  $('lab-repetir').addEventListener('click', ejecutarLab);
  /** La respuesta puede venir en texto o en JSON (con el Gherkin dentro de cadenas): se juntan todas las cadenas. */
  function textoParaMedir(t) {
    const limpio = String(t).replace(/```[a-z]*\n?/gi, '');
    const i = limpio.indexOf('{'), j = limpio.lastIndexOf('}');
    if (i > -1 && j > i) {
      try {
        const cadenas = [];
        const recorrer = (x) => { if (typeof x === 'string') cadenas.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(recorrer); };
        recorrer(JSON.parse(limpio.slice(i, j + 1)));
        return cadenas.join('\n');
      } catch (e) { /* no era JSON: se mide como texto */ }
    }
    return limpio.replace(/\\n/g, '\n');
  }
  /** N = pasos de Gherkin en la última respuesta · M = cuántos existen en el catálogo de tu sistema · K lo cuenta la pareja. */
  $('lab-medir').addEventListener('click', () => {
    const caja = $('lab-medida');
    caja.textContent = '';
    const cat = sistema.catalogo;
    let previo = 'dado';
    const pasos = [];
    textoParaMedir(labUltimo).split(/\r?\n/).forEach((l) => {
      const m = l.replace(/^[\s>*`-]+/, '').match(/^(Dado|Dada|Dados|Dadas|Cuando|Entonces|Y|E|Pero)\s+(.+)$/i);
      if (!m) return;
      let tipo = m[1].toLowerCase();
      if (/^(y|e|pero)$/.test(tipo)) tipo = previo; else if (/^dad/.test(tipo)) tipo = 'dado';
      previo = tipo;
      const texto = m[2].trim().replace(/[`*]+$/, '');
      const hallado = /<[^>]+>/.test(texto) ? null : cat.buscar(texto, tipo);
      pasos.push({ linea: l.trim(), ok: !!hallado || /<[^>]+>/.test(texto), conMarcador: /<[^>]+>/.test(texto), sugerencia: hallado ? null : (cat.PASOS.length ? cat.sugerir(texto) : null) });
    });
    const N = pasos.length, M = pasos.filter((p) => p.ok).length;
    caja.appendChild(el('p', 'resumen ' + (N && M === N ? 'r-ok' : 'r-aviso'), `N = ${N} pasos propuestos · M = ${M} existen en el catálogo de ${sistema.nombre}` + (N - M ? ` · ${N - M} inventados` : '')));
    const ul = el('ul', 'hallazgos');
    pasos.forEach((p) => {
      const li = el('li', p.ok ? 'h-ok' : 'h-error');
      li.appendChild(el('span', 'nivel', p.ok ? (p.conMarcador ? '✓ (con <marcador>: se revisa con la fila)' : '✓ existe') : '✗ inventado'));
      li.appendChild(el('span', 't', p.linea + (p.sugerencia ? ` · el más parecido: «${p.sugerencia.ejemplo}»` : '')));
      ul.appendChild(li);
    });
    caja.appendChild(ul);
    const inventado = pasos.find((p) => !p.ok);
    const lineaChat = `N=${N} / M=${M} / K=__ · ${inventado ? 'paso inventado: «' + inventado.linea.slice(0, 80) + '»' : 'Entonces débil: «___»'} · al repetir: ___`;
    caja.appendChild(el('p', 'nota', 'K = los que tienen un «Entonces» con un dato exacto que fallaría si la regla estuviera mal. Ese lo cuentan ustedes. La línea para el chat:'));
    const fila = el('div', 'barra');
    fila.appendChild(el('code', '', lineaChat));
    const b = el('button', '', 'Copiar la línea'); b.type = 'button';
    const ok = el('span', 'ok');
    b.addEventListener('click', () => copiar(lineaChat, ok));
    fila.appendChild(b); fila.appendChild(ok);
    caja.appendChild(fila);
  });

  // ───────────── Arranque: si ya entró en esta pestaña, sigue adentro ─────────────
  (async () => {
    const guardada = (() => { try { return JSON.parse(sesionGuardada.getItem('taller:nube') || 'null'); } catch (e) { return null; } })();
    if (guardada && API) {
      nube = { token: guardada.token, rol: guardada.rol, version: null };
      if (guardada.rol === 'instructor') { await mostrarTablero(); return; }
      const error = await entrarEquipo(guardada.equipo);
      if (!error) return;
      nube = null; sesionGuardada.removeItem('taller:nube');
    }
    const previo = sesionGuardada.getItem('taller:sesion');
    if (previo && DATOS.equipos.some((e) => e.id === previo)) {
      // La clave no se guarda: con la sesión de la pestaña basta (al cerrar la pestaña hay que volver a entrar).
      const e = DATOS.equipos.find((x) => x.id === previo);
      if (G.cargar(almacen, e.id) || !e.hash) await entrarEquipo(previo);
    }
  })();
})();
