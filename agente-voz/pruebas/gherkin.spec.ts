import fs from 'fs';
import path from 'path';
import { test } from '@playwright/test';

// El mismo parser, catálogo y núcleo que ejecuta el taller en el navegador.
const C = require('../../laboratorio/catalogo-pasos.js');
const V = require('../../laboratorio/catalogo-voz.js');
const K = C.crearCatalogo({ pasos: V.PASOS, tipos: V.TIPOS, nuevoMundo: V.nuevoMundo, sistema: V.sistema });
const raiz = path.resolve(__dirname, '..');

function archivos(ruta: string): string[] {
  if (!fs.existsSync(ruta)) throw new Error(`FEATURES: no existe «${ruta}»`);
  if (fs.statSync(ruta).isFile()) {
    if (!ruta.endsWith('.feature')) throw new Error(`FEATURES: se esperaba un archivo .feature: «${ruta}»`);
    return [ruta];
  }
  return fs.readdirSync(ruta, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => e.isDirectory() || e.name.endsWith('.feature') ? archivos(path.join(ruta, e.name)) : []);
}

const pedidos = (process.env.FEATURES || 'especificaciones').split(',').map((r) => r.trim()).filter(Boolean);
const encontrados = [...new Set(pedidos.flatMap((r) => archivos(path.resolve(raiz, r))))];
if (!encontrados.length) throw new Error('No hay archivos .feature en FEATURES o en especificaciones/.');

for (const archivo of encontrados) {
  const nombre = path.relative(raiz, archivo).split(path.sep).join('/');
  const casos = K.casos(fs.readFileSync(archivo, 'utf8'));
  if (!casos.length) throw new Error(`${nombre}: no contiene escenarios ejecutables.`);
  test.describe(nombre, () => {
    for (const caso of casos) {
      test(caso.titulo, {
        tag: caso.etiquetas.filter((t: string) => /^@[\w-]+$/.test(t)),
        annotation: { type: 'gherkin', description: `${nombre}:${caso.linea}` },
      }, async ({}, info) => {
        test.skip(caso.etiquetas.includes('@ia'), 'Los casos @ia se ejecutan con npm run test:ia (requiere clave y consume tokens).');
        test.skip(Boolean(caso.pendiente), caso.pendiente || 'Escenario pendiente');
        const sistema = V.crearSistema();
        let conversacion: unknown = null;
        const voz = {
          async pedir(...args: unknown[]) {
            const r = await sistema.pedir(...args);
            if (r.datos?.conversacion) conversacion = r.datos.conversacion;
            else if (r.datos?.turnos) conversacion = r.datos;
            return r;
          },
        };
        const resultado = await K.ejecutarCaso(caso, voz, {
          envolver: (paso: { textoCompleto: string }, correr: () => Promise<void>) => test.step(paso.textoCompleto, correr),
          omitir: (paso: { textoCompleto: string }) => test.step.skip(paso.textoCompleto, async () => {}),
        });
        await info.attach('resultado del escenario', { body: JSON.stringify(resultado, null, 2), contentType: 'application/json' });
        if (conversacion) await info.attach('conversación y resumen', { body: JSON.stringify(conversacion, null, 2), contentType: 'application/json' });
        if (resultado.estado === 'rojo') throw new Error(resultado.mensaje);
      });
    }
  });
}
