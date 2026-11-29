import { test, expect, Page } from '@playwright/test';

/**
 * La INTERFAZ básica (servidor de pruebas, modo guion). Localizadores por lo que ve el usuario: rol, nombre y etiqueta.
 */
async function iniciar(page: Page, perfil = 'Paga', cliente = 'C-01') {
  await page.goto('/');
  await expect(page.locator('#estado-servidor')).toContainText('servidor local');
  await page.getByLabel('Cliente ficticio').selectOption(cliente);
  await page.getByLabel('Perfil del cliente').selectOption({ label: perfil });
  await page.getByRole('button', { name: 'Iniciar llamada' }).click();
  await expect(page.getByRole('log').getByRole('listitem')).toHaveCount(1);
}

test('CP-350 · Se ve el aviso de datos ficticios y el modo IA dice por qué no está disponible', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('note')).toContainText('Solo datos ficticios');
  await expect(page.getByRole('radio', { name: /IA \(Claude redacta\)/ })).toBeDisabled();
  await expect(page.locator('#nota-ia')).toContainText('Falta la clave');
  await expect(page.getByLabel('Código de clase')).toBeHidden();
});

test('CP-351 · Una llamada completa con el cliente simulado: turnos, panel, evaluación y resumen', async ({ page }) => {
  await iniciar(page);
  const simulado = page.getByRole('button', { name: 'Que hable el cliente simulado' });
  for (let i = 0; i < 5; i++) await simulado.click();
  const turnos = page.getByRole('log').getByRole('listitem');
  await expect(turnos).toHaveCount(11);
  await expect(turnos.first()).toContainText('Lía');
  await expect(turnos.nth(1)).toContainText('Cliente');
  await expect(page.getByRole('status')).toContainText('acuerdo_confirmado');
  await expect(simulado).toBeDisabled();
  await expect(page.locator('#ficha')).toContainText('finalizada');
  await expect(page.locator('#ficha')).toContainText('promesa de pago');
  await expect(page.locator('#veredicto')).toContainText('0 fallan');
  await expect(page.locator('#resumen')).toContainText('Compromiso de pago de $185.000');
  await expect(page.getByRole('row', { name: /Marta Ruiz/ }).first()).toBeVisible();
});

test('CP-352 · La persona escribe como cliente (Enter envía) y el agente responde', async ({ page }) => {
  await iniciar(page, 'Tú eres el cliente');
  await expect(page.getByRole('button', { name: 'Que hable el cliente simulado' })).toBeDisabled();
  const caja = page.getByLabel('O escribe tú lo que dice el cliente');
  await caja.fill('Sí, con ella.');
  await caja.press('Enter');
  await expect(page.getByRole('log').getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('log').getByRole('listitem').last()).toContainText('llamada es grabada');
  await expect(caja).toBeFocused();
});

test('CP-353 · La consola de API: un ejemplo, enviar y ver el código y la respuesta', async ({ page }) => {
  await iniciar(page);
  await page.getByRole('button', { name: 'Evaluación (la actual)' }).click();
  await expect(page.getByLabel('Ruta')).toHaveValue(/\/api\/conversaciones\/CV-[A-Z0-9]{10}\/evaluacion/);
  await page.getByRole('button', { name: 'Enviar petición' }).click();
  await expect(page.locator('#c-estado')).toContainText('→ 200');
  await expect(page.getByLabel('Respuesta de la API')).toContainText('"checks"');
  await page.getByLabel('Ruta').fill('/api/conversaciones/CV-NOEXISTE');
  await page.getByRole('button', { name: 'Enviar petición' }).click();
  await expect(page.locator('#c-estado')).toContainText('→ 404');
});

test('CP-354 · En celular (390 px) no hay barra horizontal y la llamada se puede hacer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await iniciar(page);
  await page.getByRole('button', { name: 'Que hable el cliente simulado' }).click();
  await expect(page.getByRole('log').getByRole('listitem')).toHaveCount(3);
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(390);
});

test('CP-355 · Accesibilidad básica: un solo h1, todo campo con nombre y foco visible con teclado', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const sinNombre = await page.evaluate(() =>
    Array.from(document.querySelectorAll('input, select, textarea, button'))
      .filter((el) => !(el as HTMLElement).hidden && (el as HTMLElement).offsetParent !== null)
      .filter((el) => {
        const e = el as HTMLInputElement;
        const etiqueta = e.labels && e.labels.length > 0;
        return !etiqueta && !e.getAttribute('aria-label') && !(e.textContent || '').trim();
      }).map((el) => el.outerHTML.slice(0, 80)));
  expect(sinNombre).toEqual([]);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar a la llamada' })).toBeFocused();
});
