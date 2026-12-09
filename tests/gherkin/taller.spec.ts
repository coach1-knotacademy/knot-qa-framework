/**
 * TALLER (dic.) · El git de práctica (laboratorio/taller-git.js) y el catálogo de la ToolShop, sin navegador.
 * Corre con el proyecto «gherkin»: npx playwright test --project=gherkin tests/gherkin/taller.spec.ts
 */
import { test, expect } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const G = require('../../laboratorio/taller-git.js') as any;
const C = require('../../laboratorio/catalogo-pasos.js') as any;
const T = require('../../laboratorio/catalogo-toolshop.js') as any;
const R = require('../../laboratorio/revisor-escenarios.js') as any;

test('comparar ramas distingue pendientes locales, avances remotos y divergencia sin modificar historias', async () => {
  const local = G.crearRepo('voz');
  await G.commit(local, { autor: 'A', mensaje: 'inicio', archivos: { 'a.feature': 'uno' } });
  const remota = structuredClone(local);
  expect(G.estadoRamas(local, remota)).toBe('iguales');
  await G.commit(local, { autor: 'A', mensaje: 'pendiente', archivos: { 'a.feature': 'dos' } });
  expect(G.estadoRamas(local, remota)).toBe('local-adelantada');
  expect(G.estadoRamas(remota, local)).toBe('remota-adelantada');
  expect(G.estadoRamas(local, null)).toBe('local-adelantada');
  await G.commit(remota, { autor: 'B', mensaje: 'otro cambio', archivos: { 'a.feature': 'tres' } });
  expect(G.estadoRamas(local, remota)).toBe('divergentes');
  expect(local.commits[1].archivos['a.feature']).toBe('dos');
  expect(remota.commits[1].archivos['a.feature']).toBe('tres');
});

test('commit: sha de 7, padre, historial y diff contra el padre', async () => {
  const repo = G.crearRepo('equipo-x');
  const c1 = await G.commit(repo, { autor: 'A', mensaje: 'v1', archivos: { 'a.feature': 'uno\ndos\ntres' } });
  const c2 = await G.commit(repo, { autor: 'A', mensaje: 'v2', archivos: { 'a.feature': 'uno\nDOS\ntres\ncuatro' } });
  expect(c1.sha).toMatch(/^[0-9a-f]{7}$/);
  expect(c2.padre).toBe(c1.sha);
  expect(G.head(repo).sha).toBe(c2.sha);
  const [d] = G.diffDelCommit(repo, c2);
  expect({ mas: d.mas, menos: d.menos }).toEqual({ mas: 2, menos: 1 });
  expect(G.hayCambios(repo, { 'a.feature': 'uno\nDOS\ntres\ncuatro' })).toBe(false);
});

test('la compuerta frena cuentas largas, ambientes reales y nombres vetados (por hash)', async () => {
  const sal = 'sal-de-prueba';
  const vetados = { sal, hashes: [await G.sha256(sal + 'empresa real'), await G.sha256(sal + 'sistemax')] };
  const texto = 'Dado que la cuenta 4000500500000000455 existe\nY el ambiente «Calidad»\nY el portal de SistemaX\nY la Empresa Real lo aprueba\nY la cuenta 9100000001 de práctica';
  const h = await G.compuerta(texto, vetados);
  expect(h.map((x: any) => x.linea)).toEqual([1, 2, 3, 4]);
});

test('el rango de IDs del equipo: fuera de rango y repetidos son error', () => {
  const rev = R.revisar('@CP-201\nEscenario: a\n  Dado que x\n  Cuando y\n  Entonces ve «z»\n@CP-601\nEscenario: b\n  Dado que x\n  Cuando y\n  Entonces ve «z»\n@CP-601\nEscenario: c\n  Dado que x\n  Cuando y\n  Entonces ve «z»');
  const h = G.reglasDelEquipo(rev, { rango: [601, 649] }).map((x: any) => x.texto);
  expect(h).toHaveLength(2);
  expect(h[0]).toContain('fuera de tu rango');
  expect(h[1]).toContain('ya lo usa');
});

test('importar: solo una rama del mismo equipo y bien formada', async () => {
  const repo = G.crearRepo('toolshop');
  await G.commit(repo, { autor: 'A', mensaje: 'v1', archivos: { 'a.feature': 'x' } });
  const archivo = G.exportar(repo);
  expect(G.importar(archivo, 'toolshop').commits).toHaveLength(1);
  expect(() => G.importar(archivo, 'core')).toThrow(/no de tu equipo/);
  expect(() => G.importar('{"formato":"otro"}', 'toolshop')).toThrow(/no es una rama/);
});

test('el catálogo de la ToolShop: cada ejemplo casa con su paso y pasa el revisor', () => {
  const K = C.crearCatalogo({ pasos: T.PASOS, tipos: T.TIPOS, nuevoMundo: T.nuevoMundo, sistema: T.sistema });
  for (const p of K.PASOS) {
    for (const ej of [p.ejemplo, ...(p.ejemplos ?? [])]) {
      expect(K.buscar(ej, p.tipo)?.paso.id, ej).toBe(p.id);
      const errores = R.revisar(`@CP-999\nEscenario: x\n  Dado que Ana está en la página de inicio de la tienda\n  Cuando busca «a»\n  Entonces ve el mensaje «ok»\n  ${ej}`)
        .flatMap((e: any) => e.hallazgos).filter((h: any) => h.nivel === 'error');
      expect(errores, ej).toEqual([]);
    }
  }
});

test('el revisor del taller: Antecedentes, tablas de datos y palabras clave que Cucumber no reconoce', () => {
  const t = 'Caracteristica: x\nAntecedentes:\n  Dado que el portal está abierto\n@CP-701\nEsquema del escenario: alta <rol>\n  Cuando completa:\n    | Producto | <producto> |\n  Entonces ve «Cuenta creada»\nEscenarios:\n  | rol | producto |\n  | T | Ahorros |';
  const [e] = R.revisar(t);
  const textos = e.hallazgos.map((h: any) => `${h.nivel}: ${h.texto}`).join('\n');
  expect(textos).toContain('«Caracteristica» sin tilde');
  expect(textos).toContain('«Ejemplos:»');
  expect(textos).not.toContain('Falta un «Dado»');
  expect(textos).not.toContain('«producto» no se usa');
  const caso = C.casos(t)[0];
  expect(caso.pasos[0].texto).toBe('que el portal está abierto');
  expect(caso.pasos[1].tabla).toEqual([['Producto', 'Ahorros']]);
});
