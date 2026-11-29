// AGENTE DE VOZ · Almacén en memoria (servidor local y página sin servidor).
//
// Es una de las implementaciones de la interfaz que usa la API (nucleo/api.js). Todas tienen los mismos métodos:
//   obtener(id)              → { conv, version } | null
//   guardar(conv, version)   → true si guardó; false si otra petición la cambió antes (la API responde 409)
//   listar()                 → [conv, ...]
//   incrementar(clave, n, ttlMs) → el valor nuevo del contador (límite por IP y gasto diario de tokens)
//   leerContador(clave)      → número
// La de Netlify Blobs está en adaptadores/almacen-blobs.js. Cambiar de proveedor es escribir otra con estos métodos.
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.AlmacenMemoriaVoz = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** persistencia (opcional): { leer() → objeto | null, escribir(objeto) } — en el navegador, localStorage. */
  function crearAlmacenMemoria(persistencia, reloj) {
    var ahora = reloj || function () { return Date.now(); };
    var estado = { conversaciones: {}, contadores: {} };
    try {
      var previo = persistencia && persistencia.leer();
      if (previo && previo.conversaciones) estado = previo;
    } catch (e) { /* sin almacenamiento: se arranca vacío */ }
    function persistir() {
      try { if (persistencia) persistencia.escribir(estado); } catch (e) { /* lleno o bloqueado: sigue en memoria */ }
    }
    return {
      tipo: 'memoria',
      obtener: function (id) {
        var x = estado.conversaciones[id];
        return Promise.resolve(x ? { conv: JSON.parse(JSON.stringify(x.conv)), version: x.version } : null);
      },
      guardar: function (conv, version) {
        var x = estado.conversaciones[conv.id];
        if ((x ? x.version : null) !== (version === undefined ? null : version)) return Promise.resolve(false);
        estado.conversaciones[conv.id] = { conv: JSON.parse(JSON.stringify(conv)), version: (x ? x.version : 0) + 1 };
        persistir();
        return Promise.resolve(true);
      },
      listar: function () {
        return Promise.resolve(Object.keys(estado.conversaciones).map(function (k) { return JSON.parse(JSON.stringify(estado.conversaciones[k].conv)); }));
      },
      incrementar: function (clave, n, ttlMs) {
        var t = ahora();
        var x = estado.contadores[clave];
        if (!x || (x.vence && x.vence < t)) x = { valor: 0, vence: ttlMs ? t + ttlMs : null };
        x.valor += n;
        estado.contadores[clave] = x;
        // Limpieza de contadores vencidos para que la memoria no crezca.
        Object.keys(estado.contadores).forEach(function (k) { var c = estado.contadores[k]; if (c.vence && c.vence < t) delete estado.contadores[k]; });
        persistir();
        return Promise.resolve(x.valor);
      },
      leerContador: function (clave) {
        var x = estado.contadores[clave];
        return Promise.resolve(x && !(x.vence && x.vence < ahora()) ? x.valor : 0);
      },
      borrarTodo: function () { estado = { conversaciones: {}, contadores: {} }; persistir(); return Promise.resolve(); },
    };
  }

  return { crearAlmacenMemoria: crearAlmacenMemoria };
});
