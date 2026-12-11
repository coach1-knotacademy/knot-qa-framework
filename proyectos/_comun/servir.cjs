/*
 * Sirve una carpeta por HTTP (sin dependencias), para la app de práctica de un proyecto.
 *   node proyectos/_comun/servir.cjs <carpeta> <puerto> [/ruta.js=archivo ...]
 * Los pares «/ruta.js=archivo» sirven un archivo de otra carpeta del repo en esa ruta (una sola fuente de verdad:
 * p. ej. el core de práctica de laboratorio/ que usa la app del proyecto Core, sin copiarlo).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const raiz = path.resolve(process.argv[2] || '.');
const puerto = Number(process.argv[3] || 4310);
const EXTRA = Object.fromEntries(process.argv.slice(4).map((par) => { const [r, a] = par.split('='); return [r, path.resolve(a)]; }));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let archivo = EXTRA[ruta] || path.join(raiz, ruta.endsWith('/') ? ruta + 'index.html' : ruta);
  if (!EXTRA[ruta] && !archivo.startsWith(raiz)) { res.writeHead(403); return res.end(); }
  fs.readFile(archivo, (err, datos) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('No existe'); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(datos);
  });
}).listen(puerto, '127.0.0.1', () => console.log(`Sirviendo ${raiz} en http://127.0.0.1:${puerto}/`));
