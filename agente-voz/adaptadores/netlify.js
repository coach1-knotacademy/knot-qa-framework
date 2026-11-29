// AGENTE DE VOZ · Adaptador para Netlify Functions (formato v2: recibe un Request y devuelve un Response).
//
// Traduce la petición al formato del manejador independiente (nucleo/api.js) y guarda en Netlify Blobs.
// Publicado, el código de clase es OBLIGATORIO: si CODIGO_CLASE no está configurado, la API responde 503 (falla cerrado).
// Otro proveedor (Vercel, Cloudflare, AWS Lambda…) solo necesita un archivo como este y un almacén como almacen-blobs.js.
const { crearApi } = require('../nucleo/api');
const { configDesdeEnv } = require('../servidor/config');
const { crearAlmacenBlobs } = require('./almacen-blobs');

const MAX_CUERPO = 64 * 1024;
const CABECERAS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };

/** getStore: el de @netlify/blobs (en pruebas, uno falso). env: process.env (o Netlify.env). */
function crearManejadorNetlify({ getStore, env, reloj }) {
  let api = null;
  function obtenerApi() {
    // Se arma en la primera petición: getStore necesita el contexto de Netlify, que existe solo durante la invocación.
    if (!api) {
      const { config, ia } = configDesdeEnv(env, 'netlify');
      const almacen = crearAlmacenBlobs(getStore({ name: env.BLOBS_TIENDA || 'agente-voz', consistency: 'strong' }), reloj);
      api = crearApi({ almacen, ia, config, reloj });
    }
    return api;
  }

  return async function manejar(request, context) {
    const url = new URL(request.url);
    let cuerpo = null;
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      cuerpo = await request.text();
      if (cuerpo.length > MAX_CUERPO) {
        return new Response(JSON.stringify({ error: { codigo: 'cuerpo_grande', mensaje: 'El cuerpo supera 64 KB.' } }), { status: 413, headers: CABECERAS });
      }
    }
    const cabeceras = {};
    request.headers.forEach((valor, clave) => { cabeceras[clave] = valor; });
    const ip = (context && context.ip) || request.headers.get('x-nf-client-connection-ip') || 'desconocida';
    const r = await obtenerApi().manejar({ metodo: request.method, ruta: url.pathname, consulta: url.searchParams, cuerpo, cabeceras, ip });
    return new Response(JSON.stringify(r.cuerpo, null, 2), { status: r.estado, headers: { ...CABECERAS, ...r.cabeceras } });
  };
}

module.exports = { crearManejadorNetlify };
