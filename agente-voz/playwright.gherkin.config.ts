import { defineConfig } from '@playwright/test';

/** El catálogo ejecuta la API y el núcleo real en memoria, en modo guion, sin servidor ni IA. */
export default defineConfig({
  testDir: 'pruebas',
  testMatch: 'gherkin.spec.ts',
  fullyParallel: true,
  retries: 0,
  outputDir: 'test-results/gherkin',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reportes/gherkin', open: 'never' }],
    ['json', { outputFile: 'reportes/gherkin.json' }],
  ],
  metadata: { modo: 'guion', sistema: 'API y núcleo del agente de voz en memoria' },
  projects: [{ name: 'gherkin' }],
});
