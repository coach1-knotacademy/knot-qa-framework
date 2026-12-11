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
  let tagsCaracteristica = [];
  let tabla = null;
  for (const cruda of lineas) {
    const l = cruda.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('@')) { tags.push(...l.split(/\s+/)); continue; }
    let m;
    if ((m = l.match(/^(Característica|Caracteristica|Feature):\s*(.*)$/))) { caracteristica = m[2]; tagsCaracteristica = tags; tags = []; continue; }
    if (/^(Antecedentes|Background):/.test(l)) { enAntecedentes = true; actual = null; continue; }
    if ((m = l.match(/^(Esquema del escenario|Escenario|Scenario Outline|Scenario):\s*(.*)$/))) {
      enAntecedentes = false;
      actual = { tags, titulo: m[2], esquema: /Esquema|Outline/.test(m[1]), pasos: [], ejemplos: [] };
      escenarios.push(actual); tags = []; tabla = null; continue;
    }
    // Un Esquema puede tener varios bloques de Ejemplos, cada uno con su nombre y sus tags (p. ej. @pregunta-negocio).
    if ((m = l.match(/^(Ejemplos|Examples):\s*(.*)$/))) {
      tabla = []; if (actual) actual.ejemplos.push({ nombre: m[2], tags, filas: tabla }); tags = []; continue;
    }
    if (l.startsWith('|') && tabla) { tabla.push(l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); continue; }
    if (CLAVES.test(l)) { (enAntecedentes ? antecedentes : actual.pasos).push(l); continue; }
  }
  return { caracteristica, tags: tagsCaracteristica, antecedentes, escenarios };
}

/** Cada escenario, y cada fila de un Esquema, como un caso concreto: { id, tags, bloque, titulo, pasos, fila, datos }. */
function casos(ruta) {
  const f = leerFeature(ruta);
  const salida = [];
  for (const e of f.escenarios) {
    const id = (e.tags.find((t) => /^@CP-\d+$/.test(t)) || '').slice(1) || null;
    const base = { id, tags: e.tags };
    if (!e.esquema) { salida.push({ ...base, titulo: e.titulo, pasos: [...f.antecedentes, ...e.pasos], fila: null, datos: null }); continue; }
    // Las filas se numeran seguidas a través de todos los bloques: «fila 3» es única en el Esquema.
    let fila = 0;
    for (const bloque of e.ejemplos) {
      const [cab, ...filas] = bloque.filas;
      for (const valores of filas) {
        const datos = Object.fromEntries(cab.map((c, j) => [c, valores[j]]));
        const poner = (t) => t.replace(/<([^>]+)>/g, (_, k) => (k in datos ? datos[k] : `<${k}>`));
        salida.push({ ...base, tags: [...e.tags, ...bloque.tags], bloque: bloque.nombre, titulo: poner(e.titulo), pasos: [...f.antecedentes, ...e.pasos].map(poner), fila: ++fila, datos });
      }
    }
  }
  return salida;
}

module.exports = { leerFeature, casos };
