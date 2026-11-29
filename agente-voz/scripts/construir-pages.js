// Arma la página del demo en UN solo archivo HTML (CSS, logo y scripts adentro), sin pedir nada a internet salvo las fuentes.
//
//   npm run pages              → pages/index.html      versión SIN servidor (modo guion, API dentro del navegador).
//                                 Abre con doble clic y es la que se publica en GitHub Pages.
//   npm run pages -- --publicado → publicado/index.html la misma página, pero busca primero la API del servidor
//                                 (la usa Netlify al desplegar: netlify.toml)
//
// Nunca se incluyen los documentos del instructor ni las pruebas: solo app/ y nucleo/.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PUBLICADO = process.argv.includes('--publicado');
const SALIDA = PUBLICADO ? path.join(RAIZ, 'publicado', 'index.html') : path.join(RAIZ, 'pages', 'index.html');

const leer = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const seguro = (js) => js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

let html = leer('app/index.html');
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(RAIZ, 'app', 'logo.png')).toString('base64');
html = html.replace(/(src|href)="logo\.png"/g, `$1="${logo}"`);
html = html.replace('<link rel="stylesheet" href="app.css">', () => `<style>\n${leer('app/app.css')}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>\n?/g, (todo, src) => {
  const archivo = src.startsWith('../') ? src.slice(3) : path.join('app', src);
  return `<script>\n${seguro(leer(archivo))}\n</script>\n`;
});
const marca = PUBLICADO
  ? '<script>window.MODO_ESTATICO = false;</script>\n'
  : '<script>window.MODO_ESTATICO = true;</script>\n';
html = html.replace('<script>\n', marca + '<script>\n');
html = html.replace('<title>Demo de voz · Lía</title>', PUBLICADO ? '<title>Demo de voz · Lía</title>' : '<title>Demo de voz · Lía (sin servidor)</title>');

// Revisiones: lo que nunca puede ir en una página para participantes.
const prohibido = [/claude\.ai/i, /HALLAZGOS/, /VOZ-0[2-9]/, /sembrad/i, /sk-ant-/, /ANTHROPIC_API_KEY\s*=/];
for (const p of prohibido) if (p.test(html)) throw new Error(`La página tiene algo que no debe publicarse: ${p}`);
if (/<script src=|href="app\.css"|src="\.\.\//.test(html)) throw new Error('Quedó un archivo sin incrustar.');

fs.mkdirSync(path.dirname(SALIDA), { recursive: true });
fs.writeFileSync(SALIDA, html);
console.log(`Listo: ${path.relative(process.cwd(), SALIDA)} (${Math.round(html.length / 1024)} KB)`);
