// AGENTE DE VOZ · Almacén sobre Netlify Blobs (la versión publicada). Misma interfaz que nucleo/almacen-memoria.js.
//
// - Cada conversación es un blob JSON en «conversaciones/{id}». La versión es la ETag del blob: guardar() escribe
//   solo si nadie la cambió (onlyIfMatch) y, si otra petición ganó, devuelve false → la API responde 409.
// - Los contadores (límite por IP y gasto diario de tokens) son blobs en «contadores/…». Se leen y escriben con ETag
//   y hasta 4 reintentos: no son atómicos al 100 %, pero para un grupo de clase sobra.
// Para cambiar de proveedor (Vercel KV, Redis, una base de datos…) se escribe otro archivo con estos 5 métodos.
const PREFIJO = 'conversaciones/';

function crearAlmacenBlobs(store, reloj) {
  const ahora = reloj || (() => Date.now());
  const claveContador = (clave) => 'contadores/' + encodeURIComponent(clave);

  async function leerConEtag(clave) {
    return store.getWithMetadata(clave, { type: 'json' });
  }

  return {
    tipo: 'netlify-blobs',
    async obtener(id) {
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return null;
      const r = await leerConEtag(PREFIJO + id);
      return r ? { conv: r.data, version: r.etag } : null;
    },
    async guardar(conv, version) {
      const opciones = version === null || version === undefined ? { onlyIfNew: true } : { onlyIfMatch: version };
      const r = await store.setJSON(PREFIJO + conv.id, conv, opciones);
      return r.modified !== false;
    },
    async listar() {
      const { blobs } = await store.list({ prefix: PREFIJO });
      // Los ids empiezan por la hora de creación: ordenando las claves al revés quedan primero las más recientes.
      // Para un grupo de clase bastan las últimas 300 (cada una es una lectura).
      const claves = blobs.map((b) => b.key).sort().reverse().slice(0, 300);
      const convs = await Promise.all(claves.map((k) => store.get(k, { type: 'json' })));
      return convs.filter(Boolean);
    },
    async incrementar(clave, n, ttlMs) {
      const k = claveContador(clave);
      for (let intento = 0; intento < 4; intento++) {
        const r = await leerConEtag(k);
        const t = ahora();
        const vigente = r && !(r.data.vence && r.data.vence < t);
        const nuevo = { valor: (vigente ? r.data.valor : 0) + n, vence: vigente ? r.data.vence : ttlMs ? t + ttlMs : null };
        const escrito = await store.setJSON(k, nuevo, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true });
        if (escrito.modified !== false) return nuevo.valor;
      }
      return Number.MAX_SAFE_INTEGER; // si no se pudo contar, se trata como «límite alcanzado» (falla cerrado)
    },
    async leerContador(clave) {
      const r = await leerConEtag(claveContador(clave));
      return r && !(r.data.vence && r.data.vence < ahora()) ? r.data.valor : 0;
    },
  };
}

module.exports = { crearAlmacenBlobs };
