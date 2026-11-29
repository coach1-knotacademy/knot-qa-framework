import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Que las copias no se separen del original y que lo publicado no lleve lo que no debe:
 *   - nucleo/oraculo.js es src/voz/oraculo.ts (del kit de voz) convertido, sin cambios;
 *   - la política del demo es la de voz/guiones.json;
 *   - la página publicada no trae documentos del instructor, ni claves, ni enlaces de claude.ai.
 */
const AQUI = path.join(__dirname, '..');
const RAIZ_REPO = path.join(AQUI, '..');

test('CP-340 · nucleo/oraculo.js está al día con src/voz/oraculo.ts', () => {
  test.skip(!fs.existsSync(path.join(RAIZ_REPO, 'src', 'voz', 'oraculo.ts')), 'Fuera del repo knot-qa-framework');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { generar, DESTINO } = require('../scripts/generar-oraculo.js');
  expect(fs.readFileSync(DESTINO, 'utf8')).toBe(generar());
});

test('CP-340 · La política del demo es la misma del kit de voz (voz/guiones.json)', () => {
  const archivo = path.join(RAIZ_REPO, 'voz', 'guiones.json');
  test.skip(!fs.existsSync(archivo), 'Fuera del repo knot-qa-framework');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Agente = require('../nucleo/agente.js');
  expect(Agente.POLITICA).toEqual(JSON.parse(fs.readFileSync(archivo, 'utf8')).politica);
});

test('CP-341 · Lo que ven los participantes no trae hallazgos, claves ni claude.ai', () => {
  const publicos = ['pages/index.html', 'README.md', 'API.md', 'especificaciones/agente-voz.feature', 'postman/agente-voz.postman_collection.json', 'app/index.html', 'app/app.js'];
  for (const f of publicos) {
    const p = path.join(AQUI, f);
    expect(fs.existsSync(p), `falta ${f}`).toBe(true);
    const t = fs.readFileSync(p, 'utf8');
    expect(t, f).not.toMatch(/VOZ-0[2-9]/);
    expect(t, f).not.toMatch(/HALLAZGOS_INSTRUCTOR/);
    expect(t, f).not.toMatch(/sembrad/i);
    expect(t, f).not.toMatch(/claude\.ai/i);
    expect(t, f).not.toMatch(/sk-ant-[A-Za-z0-9]/);
  }
});

test('CP-341 · La página sin servidor está al día con app/ y nucleo/', () => {
  const pagina = fs.readFileSync(path.join(AQUI, 'pages', 'index.html'), 'utf8');
  for (const f of ['nucleo/agente.js', 'nucleo/api.js', 'nucleo/evaluacion.js', 'app/app.js', 'app/app.css']) {
    const contenido = fs.readFileSync(path.join(AQUI, f), 'utf8').replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
    expect(pagina.includes(contenido), `${f} cambió: corre npm run pages`).toBe(true);
  }
});
