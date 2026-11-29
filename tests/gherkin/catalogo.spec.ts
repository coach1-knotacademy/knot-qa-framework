/**
 * EJECUTOR DE GHERKIN · el catálogo se revisa a sí mismo (corre con el proyecto «gherkin»).
 * Cada ejemplo del catálogo tiene que correr SU paso, y todos juntos tienen que pasar el revisor de escenarios
 * sin errores: si alguien agrega un paso con un ejemplo que no casa, o que el revisor rechaza, esto queda en rojo.
 */
import { test, expect } from '@playwright/test';

interface CatalogoDePasos {
  PASOS: { id: string; tipo: string; ejemplo: string; ejemplos?: string[] }[];
  buscar(texto: string, tipo: string): { paso: { id: string } } | null;
}
interface Revisor { revisar(texto: string): { hallazgos: { nivel: string; texto: string }[] }[] }
// eslint-disable-next-line @typescript-eslint/no-require-imports
const catalogo = require('../../laboratorio/catalogo-pasos.js') as CatalogoDePasos;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const revisor = require('../../laboratorio/revisor-escenarios.js') as Revisor;

test('el catálogo de pasos · cada ejemplo corre su propio paso y pasa el revisor', () => {
  for (const p of catalogo.PASOS) {
    for (const ejemplo of [p.ejemplo, ...(p.ejemplos ?? [])]) {
      expect(catalogo.buscar(ejemplo, p.tipo)?.paso.id, ejemplo).toBe(p.id);
      const errores = revisor.revisar(`@CP-999\nEscenario: el ejemplo\n  Dado que Ana tiene la sesión abierta\n  Cuando pasan 30 minutos\n  Entonces ve el mensaje «ok»\n  ${ejemplo}`)
        .flatMap((e) => e.hallazgos).filter((h) => h.nivel === 'error');
      expect(errores.map((h) => h.texto), ejemplo).toEqual([]);
    }
  }
});
