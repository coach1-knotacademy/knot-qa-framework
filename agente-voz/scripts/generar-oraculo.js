// Copia el oráculo del kit de voz (../src/voz/oraculo.ts) a nucleo/oraculo.js, convertido a JS y en formato UMD,
// para que el servidor, la función publicada y la página sin servidor usen EXACTAMENTE el mismo código que las
// pruebas del repo. No se edita a mano: si cambia src/voz/oraculo.ts, se corre otra vez.
//
//   npm run oraculo            regenera nucleo/oraculo.js
//   npm run oraculo -- --revisar   solo revisa que la copia esté al día (lo usa la prueba de paridad)
const fs = require('fs');
const path = require('path');

const FUENTE = path.join(__dirname, '..', '..', 'src', 'voz', 'oraculo.ts');
const DESTINO = path.join(__dirname, '..', 'nucleo', 'oraculo.js');

function generar() {
  const ts = require('typescript');
  const fuente = fs.readFileSync(FUENTE, 'utf8');
  const js = ts.transpileModule(fuente, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, removeComments: false },
  }).outputText;
  return `// GENERADO por scripts/generar-oraculo.js a partir de src/voz/oraculo.ts. No editar a mano: npm run oraculo
// Es el mismo oráculo del kit de voz (WER, frases obligatorias y prohibidas, intención, monto y fecha).
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.OraculoVoz = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  var exports = {};
  var module = { exports: exports };
${js}
  return module.exports;
});
`;
}

if (require.main === module) {
  if (!fs.existsSync(FUENTE)) {
    console.error(`No encuentro ${FUENTE}. Este script se corre dentro del repo knot-qa-framework.`);
    process.exit(1);
  }
  const nuevo = generar();
  if (process.argv.includes('--revisar')) {
    const actual = fs.existsSync(DESTINO) ? fs.readFileSync(DESTINO, 'utf8') : '';
    if (actual !== nuevo) {
      console.error('nucleo/oraculo.js no está al día con src/voz/oraculo.ts: corre npm run oraculo');
      process.exit(1);
    }
    console.log('nucleo/oraculo.js está al día.');
  } else {
    fs.writeFileSync(DESTINO, nuevo);
    console.log(`Listo: ${path.relative(process.cwd(), DESTINO)}`);
  }
}

module.exports = { generar, FUENTE, DESTINO };
