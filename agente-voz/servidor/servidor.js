// AGENTE DE VOZ · Servidor local: la app (app/) y la API (/api/...) en el mismo puerto. Sin dependencias de servidor.
//
//   npm start                    http://127.0.0.1:4310
//   PUERTO_VOZ=4320 npm start    otro puerto (en Windows: $env:PUERTO_VOZ = '4320'; npm.cmd start)
//
// La clave de Claude se lee del .env de la raíz del repo (ANTHROPIC_API_KEY). Sin clave, el modo guion funciona igual
// y el modo IA dice que falta la clave. La clave nunca se imprime ni se manda al navegador.
// Las conversaciones viven en memoria: al reiniciar el servidor se borran.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { crearApi } = require('../nucleo/api');
const { crearAlmacenMemoria } = require('../nucleo/almacen-memoria');
const { entorno, configDesdeEnv } = require('./config');

const env = entorno();
const PUERTO = Number(env.PUERTO_VOZ || 4310);
const HOST = env.HOST_VOZ || '127.0.0.1';
const RAIZ = path.join(__dirname, '..');
const { config, ia } = configDesdeEnv(env, 'local');
const api = crearApi({ almacen: crearAlmacenMemoria(), ia, config });

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon' };
// Solo se sirven estas carpetas (nunca el .env, ni las pruebas, ni los documentos del instructor).
const CARPETAS = { '/': path.join(RAIZ, 'app'), '/nucleo/': path.join(RAIZ, 'nucleo') };

function archivoEstatico(ruta) {
  const base = ruta.startsWith('/nucleo/') ? '/nucleo/' : '/';
  const relativo = decodeURIComponent(ruta.slice(base.length)) || 'index.html';
  const carpeta = CARPETAS[base];
  const destino = path.normalize(path.join(carpeta, relativo));
  if (!destino.startsWith(carpeta + path.sep) && destino !== carpeta) return null;
  if (!fs.existsSync(destino) || !fs.statSync(destino).isFile()) return null;
  return destino;
}

function leerCuerpo(req) {
  return new Promise((resolve) => {
    let datos = '';
    let largo = 0;
    req.on('data', (parte) => {
      largo += parte.length;
      if (largo <= 64 * 1024) datos += parte;
    });
    req.on('end', () => resolve(largo > 64 * 1024 ? '\u0000demasiado' : datos));
  });
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const seguridad = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' };
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    const cuerpo = await leerCuerpo(req);
    if (cuerpo === '\u0000demasiado') {
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8', ...seguridad });
      return res.end(JSON.stringify({ error: { codigo: 'cuerpo_grande', mensaje: 'El cuerpo supera 64 KB.' } }));
    }
    const r = await api.manejar({ metodo: req.method, ruta: url.pathname, consulta: url.searchParams, cuerpo, cabeceras: req.headers, ip: req.socket.remoteAddress });
    res.writeHead(r.estado, { 'Content-Type': 'application/json; charset=utf-8', ...seguridad, ...r.cabeceras });
    return res.end(JSON.stringify(r.cuerpo, null, 2));
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET', ...seguridad });
    return res.end();
  }
  const archivo = archivoEstatico(url.pathname);
  if (!archivo) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...seguridad });
    return res.end('No existe');
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream', ...seguridad });
  fs.createReadStream(archivo).pipe(res);
});

servidor.listen(PUERTO, HOST, () => {
  console.log(`Demo de voz (Lía · Servicios Los Alisos, datos ficticios): http://${HOST}:${PUERTO}`);
  console.log(`Modo IA: ${config.ia.habilitada ? `disponible (${config.ia.modelo})` : `no disponible. ${config.ia.motivo}`}`);
  if (config.codigoClase) console.log('Código de clase: activado (cabecera X-Codigo-Clase).');
});
