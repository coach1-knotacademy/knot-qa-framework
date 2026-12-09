// Arma www/: la web que va DENTRO del APK, a partir de banco-demo/public (la misma fuente que la versión en línea).
// Sin servidor: api-estatica.js hace de servidor dentro del WebView y guarda todo en el localStorage de la app.
// No edites www/ a mano: se borra y se vuelve a armar en cada `npm run apk`.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const PUBLICO = path.join(RAIZ, 'banco-demo', 'public');
const SALIDA = path.join(__dirname, '..', 'www');
fs.rmSync(SALIDA, { recursive: true, force: true });
fs.mkdirSync(SALIDA, { recursive: true });

// En el celular: tamaño real de pantalla y un encabezado que no se desborda.
const CABEZA_MOVIL = '<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="movil.css">';
const pagina = (nombre) => (nombre === 'login' ? 'index' : nombre);

for (const archivo of fs.readdirSync(PUBLICO).filter((a) => a.endsWith('.html'))) {
  const nombre = path.basename(archivo, '.html');
  const html = fs.readFileSync(path.join(PUBLICO, archivo), 'utf8')
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">' + CABEZA_MOVIL)
    .replace('href="/estilos.css"', 'href="estilos.css"')
    .replace('<script src="/comun.js"></script>', '<script src="reglas.js"></script><script src="api-estatica.js"></script><script src="comun.js"></script>')
    // En la app no hay pestañas: el buzón se abre en la misma vista y se vuelve con «Volver» o con el botón atrás.
    .replace(/ target="_blank"/g, '')
    .replace(/href="\/([a-z-]+)"/g, (_, p) => `href="${pagina(p)}.html"`)
    .replace(/location\.href = '\/([a-z-]*)'/g, (_, p) => `location.href = '${p ? pagina(p) : 'index'}.html'`);
  // El buzón, en la app, se abre en la misma vista: necesita su «Volver» (el botón atrás de Android también sirve).
  const final = nombre === 'buzon'
    ? html.replace('</strong></header>', '</strong><button id="volver" type="button" onclick="history.back()">← Volver</button></header>')
    : html;
  fs.writeFileSync(path.join(SALIDA, `${pagina(nombre)}.html`), final);
}
fs.copyFileSync(path.join(PUBLICO, 'estilos.css'), path.join(SALIDA, 'estilos.css'));
fs.copyFileSync(path.join(PUBLICO, 'api-estatica.js'), path.join(SALIDA, 'api-estatica.js'));
fs.writeFileSync(path.join(SALIDA, 'comun.js'), fs.readFileSync(path.join(PUBLICO, 'comun.js'), 'utf8')
  .replace(/location\.href = '\/'/g, "location.href = 'index.html'"));
fs.writeFileSync(path.join(SALIDA, 'reglas.js'),
  `(() => { const module = { exports: {} };\n${fs.readFileSync(path.join(RAIZ, 'banco-demo', 'reglas.js'), 'utf8')}\nwindow.ReglasBanco = module.exports; })();\n`);
fs.copyFileSync(path.join(__dirname, 'movil.css'), path.join(SALIDA, 'movil.css'));

// Ninguna ruta absoluta debe sobrevivir: en el APK, "/" es la raíz del WebView, no el banco.
const sueltas = fs.readdirSync(SALIDA).filter((a) => a.endsWith('.html'))
  .filter((a) => /(href|src)="\/|location\.href = '\//.test(fs.readFileSync(path.join(SALIDA, a), 'utf8')));
if (sueltas.length) { console.error('Rutas absolutas sin convertir en: ' + sueltas.join(', ')); process.exit(1); }
console.log(`www/ listo: ${fs.readdirSync(SALIDA).length} archivos`);
