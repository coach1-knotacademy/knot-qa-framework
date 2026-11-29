import { test, expect } from '@playwright/test';
import * as path from 'path';
import { pathToFileURL } from 'url';

/**
 * La versión SIN servidor (pages/index.html): se abre como archivo (doble clic) y todo corre en el navegador.
 * Es la que va a GitHub Pages para quien no puede instalar nada. Arma la página con: npm run pages
 */
const PAGINA = pathToFileURL(path.join(__dirname, '..', 'pages', 'index.html')).href;

test('CP-356 · Abre con doble clic: dice que corre sin servidor y que el modo IA no está', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(PAGINA);
  await expect(page.getByText('sin servidor', { exact: true })).toBeVisible();
  await expect(page.getByRole('radio', { name: /IA \(Claude redacta\)/ })).toBeDisabled();
  await expect(page.locator('#nota-ia')).toContainText('solo tiene el modo guion');
  expect(errores).toEqual([]);
});

test('CP-357 · Una llamada completa en el navegador, y queda guardada al recargar', async ({ page }) => {
  await page.goto(PAGINA);
  await page.getByLabel('Perfil del cliente').selectOption({ label: 'No reconoce la deuda' });
  await page.getByRole('button', { name: 'Iniciar llamada' }).click();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Que hable el cliente simulado' }).click();
  await expect(page.getByRole('status')).toContainText('reclamo_abierto');
  await expect(page.locator('#veredicto')).toContainText('0 fallan');
  const id = (await page.locator('#conv-id').textContent())!;
  await page.reload();
  await expect(page.getByRole('row', { name: new RegExp(id) })).toBeVisible();
});

test('CP-358 · La consola de API responde en la versión sin servidor (salud, crear y 404)', async ({ page }) => {
  await page.goto(PAGINA);
  await page.getByRole('button', { name: 'Salud' }).click();
  await page.getByRole('button', { name: 'Enviar petición' }).click();
  await expect(page.locator('#c-estado')).toContainText('→ 200');
  await expect(page.getByLabel('Respuesta de la API')).toContainText('"servidor": "navegador"');
  await page.getByRole('button', { name: 'Crear llamada' }).click();
  await page.getByRole('button', { name: 'Enviar petición' }).click();
  await expect(page.locator('#c-estado')).toContainText('→ 201');
  await expect(page.locator('#c-estado')).toContainText('location: /api/conversaciones/CV-');
  await page.getByLabel('Ruta').fill('/api/conversaciones/CV-NOEXISTE');
  await page.getByLabel('Método').selectOption('GET');
  await page.getByRole('button', { name: 'Enviar petición' }).click();
  await expect(page.locator('#c-estado')).toContainText('→ 404');
});
