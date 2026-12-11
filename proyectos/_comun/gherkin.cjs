/*
 * Un lector de .feature pequeño (en español), sin dependencias, para los proyectos de los equipos:
 *   - las pruebas leen de aquí las filas de los Ejemplos (si cambian el .feature, cambia la prueba);
 *   - el reporte para negocio cruza cada línea del Gherkin con los pasos que de verdad corrieron (trazabilidad).
 */
const fs = require('fs');

const CLAVES = /^(Dado|Cuando|Entonces|Y|Pero|Given|When|Then|And|But)\b/;

function leerFeature(ruta) {
  const lineas = fs.readFileSync(ruta, 'utf8').split(/\r?\n/);
  const escenarios = [];
  let caracteristica = '';
  let antecedentes = [];
  let actual = null;
  let enAntecedentes = false;
  let tags = [];
  let tabla = null;
  for (const cruda of lineas) {
    const l = cruda.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('@')) { tags.push(...l.split(/\s+/)); continue; }
    let m;
    if ((m = l.match(/^(Característica|Caracteristica|Feature):\s*(.*)$/))) { caracteristica = m[2]; continue; }
    if (/^(Antecedentes|Background):/.test(l)) { enAntecedentes = true; actual = null; continue; }
    if ((m = l.match(/^(Esquema del escenario|Escenario|Scenario Outline|Scenario):\s*(.*)$/))) {
      enAntecedentes = false;
      actual = { tags, titulo: m[2], esquema: /Esquema|Outline/.test(m[1]), pasos: [], ejemplos: [] };
      escenarios.push(actual); tags = []; tabla = null; continue;
    }
    if (/^(Ejemplos|Examples):/.test(l)) { tabla = []; if (actual) actual.ejemplos = tabla; continue; }
    if (l.startsWith('|') && tabla) { tabla.push(l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); continue; }
    if (CLAVES.test(l)) { (enAntecedentes ? antecedentes : actual.pasos).push(l); continue; }
  }
  return { caracteristica, antecedentes, escenarios };
}

/** Cada escenario, y cada fila de un Esquema, como un caso concreto: { id, titulo, pasos, fila, datos }. */
function casos(ruta) {
  const f = leerFeature(ruta);
  const salida = [];
  for (const e of f.escenarios) {
    const id = (e.tags.find((t) => /^@CP-\d+$/.test(t)) || '').slice(1) || null;
    const base = { id, tags: e.tags };
    if (!e.esquema) { salida.push({ ...base, titulo: e.titulo, pasos: [...f.antecedentes, ...e.pasos], fila: null, datos: null }); continue; }
    const [cab, ...filas] = e.ejemplos;
    filas.forEach((valores, i) => {
      const datos = Object.fromEntries(cab.map((c, j) => [c, valores[j]]));
      const poner = (t) => t.replace(/<([^>]+)>/g, (_, k) => (k in datos ? datos[k] : `<${k}>`));
      salida.push({ ...base, titulo: poner(e.titulo), pasos: [...f.antecedentes, ...e.pasos].map(poner), fila: i + 1, datos });
    });
  }
  return salida;
}

module.exports = { leerFeature, casos };
