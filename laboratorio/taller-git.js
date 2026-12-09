/*
 * TALLER (dic.) · UN GIT DE PRÁCTICA, EN EL NAVEGADOR.
 *
 * El taller (laboratorio/taller.html) deja vivir el ciclo de un equipo de calidad sin instalar git:
 *   escribir el .feature → commit (con mensaje) → historial → diff → pipeline → reporte.
 * Este archivo es el «git»: commits con su sha, su padre, su autor y su mensaje; la diferencia línea por línea
 * entre dos versiones; la compuerta de datos reales (el «pre-commit hook»); las reglas del equipo (su rango de IDs);
 * y exportar o importar la rama (como un «git bundle»: un archivo que lleva toda la historia).
 *
 * Lo que NO es: un servidor. Todo queda en el navegador de quien lo usa (localStorage, con el prefijo «taller:»).
 * El usuario y la clave separan el espacio de cada equipo; no son seguridad de verdad (la página es pública).
 *
 * Corre igual en el navegador (window.TallerGit) y en Node (module.exports), para probarlo.
 */
(function (raiz) {
  const enNode = typeof module !== 'undefined' && module.exports;
  const PREFIJO = 'taller:';

  // ───────────── El sha de un commit (SHA-256, los 7 primeros caracteres, como git los muestra) ─────────────
  async function sha256(texto) {
    if (enNode) return require('crypto').createHash('sha256').update(texto, 'utf8').digest('hex');
    const datos = new TextEncoder().encode(texto);
    const h = await raiz.crypto.subtle.digest('SHA-256', datos);
    return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // ───────────── El repositorio de un equipo ─────────────
  function crearRepo(equipo) {
    return { formato: 'taller-git/1', equipo, rama: 'equipo/' + equipo, commits: [], ejecuciones: [] };
  }
  const head = (repo) => (repo.commits.length ? repo.commits[repo.commits.length - 1] : null);
  const buscarCommit = (repo, sha) => repo.commits.find((c) => c.sha === sha) || null;
  const padreDe = (repo, commit) => (commit && commit.padre ? buscarCommit(repo, commit.padre) : null);

  /** Compara historias sin descartar commits locales cuando vuelve la conexión. */
  function estadoRamas(local, remota) {
    const a = (local && local.commits) || [], b = (remota && remota.commits) || [];
    if (a.slice(0, Math.min(a.length, b.length)).some((c, i) => c.sha !== b[i].sha)) return 'divergentes';
    return a.length > b.length ? 'local-adelantada' : a.length < b.length ? 'remota-adelantada' : 'iguales';
  }

  /** Hace un commit: { autor, mensaje, archivos: { 'ruta.feature': 'texto' }, fecha? }. Devuelve el commit. */
  async function commit(repo, { autor, mensaje, archivos, fecha, sembrado }) {
    const padre = head(repo);
    const cuando = fecha || new Date().toISOString();
    const contenido = JSON.stringify({ padre: padre ? padre.sha : null, autor, mensaje, archivos, cuando });
    const sha = (await sha256(contenido)).slice(0, 7);
    const c = { sha, padre: padre ? padre.sha : null, autor, mensaje: String(mensaje).trim(), fecha: cuando, archivos: Object.assign({}, archivos) };
    if (sembrado) c.sembrado = true;
    repo.commits.push(c);
    return c;
  }

  /** ¿Hay cambios sin commit? (git status) */
  function hayCambios(repo, archivos) {
    const h = head(repo);
    const antes = (h && h.archivos) || {};
    const nombres = new Set(Object.keys(antes).concat(Object.keys(archivos)));
    for (const n of nombres) if ((antes[n] || '') !== (archivos[n] || '')) return true;
    return false;
  }

  // ───────────── El diff: la secuencia común más larga, línea por línea ─────────────
  /**
   * diffLineas('a\nb', 'a\nc') → [{ tipo: ' ', texto: 'a', a: 1, b: 1 }, { tipo: '-', texto: 'b', a: 2 }, { tipo: '+', texto: 'c', b: 2 }]
   * a y b son los números de línea en la versión de antes y en la de después.
   */
  function diffLineas(antes, despues) {
    const A = String(antes || '').replace(/\r/g, '').split('\n');
    const B = String(despues || '').replace(/\r/g, '').split('\n');
    if (A.length * B.length > 4000000) {
      // Un archivo enorme: todo lo de antes sale y todo lo de después entra (un .feature nunca llega aquí).
      return A.map((t, i) => ({ tipo: '-', texto: t, a: i + 1 })).concat(B.map((t, j) => ({ tipo: '+', texto: t, b: j + 1 })));
    }
    const n = A.length, m = B.length;
    const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const salida = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { salida.push({ tipo: ' ', texto: A[i], a: i + 1, b: j + 1 }); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) { salida.push({ tipo: '-', texto: A[i], a: i + 1 }); i++; }
      else { salida.push({ tipo: '+', texto: B[j], b: j + 1 }); j++; }
    }
    while (i < n) { salida.push({ tipo: '-', texto: A[i], a: i + 1 }); i++; }
    while (j < m) { salida.push({ tipo: '+', texto: B[j], b: j + 1 }); j++; }
    return salida;
  }
  const contarDiff = (d) => ({ mas: d.filter((x) => x.tipo === '+').length, menos: d.filter((x) => x.tipo === '-').length });

  /** El diff de un commit contra su padre, por archivo: [{ archivo, lineas, mas, menos }]. */
  function diffDelCommit(repo, c) {
    const p = padreDe(repo, c);
    const antes = (p && p.archivos) || {};
    const nombres = Array.from(new Set(Object.keys(antes).concat(Object.keys(c.archivos))));
    return nombres.map((archivo) => {
      const lineas = diffLineas(antes[archivo] || '', c.archivos[archivo] || '');
      return Object.assign({ archivo, lineas, nuevo: !(archivo in antes) }, contarDiff(lineas));
    }).filter((x) => x.mas || x.menos || x.nuevo);
  }

  // ───────────── La compuerta de datos reales (el «pre-commit hook») ─────────────
  // Nada de datos reales en un repositorio: ni cuentas, ni cédulas, ni nombres del cliente, ni sus ambientes.
  // Una vez en el historial, quedan para siempre (aunque el siguiente commit los borre). Por eso se para ANTES del commit.
  const MUCHOS_DIGITOS = /\d[\d\s-]{10,}\d/g; // 12 o más dígitos seguidos (con espacios o guiones): una cuenta o un documento real
  const AMBIENTE = /\bambiente\s*[«"“]?\s*(calidad|stg|staging|producci[oó]n|prod|uat|pre-?producci[oó]n)\b/gi;
  const AMBIENTE_SUELTO = /[«"“](stg|staging|prod|uat)[»"”]/gi;
  const quitarTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const palabras = (linea) => quitarTildes(linea.toLowerCase()).replace(/[^a-z0-9ñ]+/g, ' ').trim().split(/\s+/).filter(Boolean);

  /**
   * Revisa el texto y devuelve lo que no puede entrar: [{ linea, motivo }].
   * vetados: { sal, hashes } con los SHA-256 de (sal + palabra) y (sal + dos palabras seguidas) que no pueden aparecer:
   * nombres del cliente, de su sistema o de personas reales. Van como hashes para que la página pública no los publique.
   */
  async function compuerta(texto, vetados) {
    const hallazgos = [];
    const lineas = String(texto || '').split(/\r?\n/);
    const hashes = new Set((vetados && vetados.hashes) || []);
    const sal = (vetados && vetados.sal) || '';
    for (let i = 0; i < lineas.length; i++) {
      const l = lineas[i];
      // Los comentarios (#) también entran al historial: se revisan igual que los pasos.
      const largos = l.match(MUCHOS_DIGITOS);
      if (largos) largos.forEach((x) => { if (x.replace(/\D/g, '').length >= 12) hallazgos.push({ linea: i + 1, motivo: `un número de ${x.replace(/\D/g, '').length} dígitos («${x.trim()}») parece una cuenta o un documento real. Usa los datos de práctica del sistema` }); });
      let m;
      AMBIENTE.lastIndex = 0;
      while ((m = AMBIENTE.exec(l))) hallazgos.push({ linea: i + 1, motivo: `«${m[0]}» es el nombre de un ambiente real. En el escenario no va el ambiente: el ambiente lo elige la configuración (S6)` });
      AMBIENTE_SUELTO.lastIndex = 0;
      while ((m = AMBIENTE_SUELTO.exec(l))) hallazgos.push({ linea: i + 1, motivo: `${m[0]} es el nombre de un ambiente real. El ambiente lo elige la configuración, no el escenario` });
      if (hashes.size) {
        const ps = palabras(l);
        const candidatos = ps.concat(ps.slice(1).map((p, k) => ps[k] + ' ' + p));
        for (const c of candidatos) {
          if (hashes.has(await sha256(sal + c))) { hallazgos.push({ linea: i + 1, motivo: `«${c}» es un nombre real (del cliente, de su sistema o de una persona). Usa los nombres del sistema de práctica` }); break; }
        }
      }
    }
    return hallazgos;
  }

  // ───────────── Las reglas del equipo: su rango de IDs ─────────────
  /**
   * Cada equipo tiene su rango de IDs (por ejemplo CP-601 a CP-649): así dos equipos nunca usan el mismo ID,
   * ni un equipo usa uno del curso (CP-201 ya es una regla del Banco Demo). Devuelve hallazgos del revisor.
   */
  function reglasDelEquipo(revision, equipo) {
    const h = [];
    if (!equipo || !equipo.rango) return h;
    const [desde, hasta] = equipo.rango;
    const vistos = {};
    revision.forEach((e) => {
      if (!e.id) return;
      const n = Number(e.id.replace(/\D/g, ''));
      if (n < desde || n > hasta) h.push({ nivel: 'error', texto: `Línea ${e.linea}: ${e.id} está fuera de tu rango (CP-${desde} a CP-${hasta}). Los demás IDs son de otros equipos o del curso: cámbialo por uno de tu rango` });
      if (vistos[e.id]) h.push({ nivel: 'error', texto: `Línea ${e.linea}: ${e.id} ya lo usa el escenario de la línea ${vistos[e.id]}. Un ID es un caso: cada escenario lleva el suyo` });
      else vistos[e.id] = e.linea;
    });
    return h;
  }

  // ───────────── Guardar, exportar e importar ─────────────
  function cargar(almacen, equipo) {
    try {
      const t = almacen.getItem(PREFIJO + 'repo:' + equipo);
      if (!t) return null;
      const r = JSON.parse(t);
      return r && r.formato === 'taller-git/1' ? r : null;
    } catch (e) { return null; }
  }
  function guardar(almacen, repo) {
    // Se guardan las últimas 30 ejecuciones (con su reporte); los commits, todos.
    if (repo.ejecuciones.length > 30) repo.ejecuciones = repo.ejecuciones.slice(-30);
    almacen.setItem(PREFIJO + 'repo:' + repo.equipo, JSON.stringify(repo));
  }
  /** El archivo de la rama (como un git bundle): toda la historia en un JSON. */
  function exportar(repo) {
    return JSON.stringify({ formato: 'taller-git/1', exportado: new Date().toISOString(), repo }, null, 1);
  }
  /** Lee un archivo exportado. Revisa la forma: lo que no es una rama del taller, no entra. */
  function importar(texto, equipo) {
    let d;
    try { d = JSON.parse(texto); } catch (e) { throw new Error('El archivo no es una rama del taller (no es JSON)'); }
    const r = d && d.repo;
    if (!d || d.formato !== 'taller-git/1' || !r || !Array.isArray(r.commits)) throw new Error('El archivo no es una rama del taller');
    if (r.equipo !== equipo) throw new Error(`Esa rama es de «${r.equipo}», no de tu equipo`);
    r.commits.forEach((c) => {
      if (!/^[0-9a-f]{7}$/.test(c.sha) || typeof c.mensaje !== 'string' || typeof c.archivos !== 'object') throw new Error('La rama tiene un commit dañado');
      Object.values(c.archivos).forEach((t) => { if (typeof t !== 'string') throw new Error('La rama tiene un archivo dañado'); });
    });
    if (!Array.isArray(r.ejecuciones)) r.ejecuciones = [];
    r.formato = 'taller-git/1';
    return r;
  }

  const api = { PREFIJO, sha256, crearRepo, head, buscarCommit, padreDe, estadoRamas, commit, hayCambios, diffLineas, contarDiff, diffDelCommit, compuerta, reglasDelEquipo, cargar, guardar, exportar, importar, quitarTildes, palabras };
  if (enNode) module.exports = api;
  else raiz.TallerGit = api;
})(typeof window !== 'undefined' ? window : globalThis);
