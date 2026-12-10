import { test, expect, Page } from '@playwright/test';
import fs from 'fs';

test.use({ channel: process.env.PW_CHANNEL });

const G = require('../../laboratorio/taller-git.js');
const texto = fs.readFileSync('agente-voz/especificaciones/agente-voz-llamadas.feature', 'utf8');
const archivo = 'especificaciones/agente-voz-llamadas.feature';
const origen = 'https://taller.test';
const html = fs.readFileSync('laboratorio/taller.html', 'utf8').replaceAll('https://knot-agente-voz-9d13.netlify.app/taller/api', `${origen}/taller/api`);

async function rama() {
  const repo = G.crearRepo('voz');
  await G.commit(repo, { autor: 'QA', mensaje: 'casos del equipo', archivos: { [archivo]: texto } });
  return repo;
}

async function abrir(page: Page, local: any, remoto: any) {
  const servidor = { repo: structuredClone(remoto), rechazar: false, pushes: [] as any[] };
  await page.route('**/*', async (ruta) => {
    const req = ruta.request();
    if (req.url() === `${origen}/`) return ruta.fulfill({ body: html, contentType: 'text/html' });
    if (req.url() === `${origen}/taller/api/repo`) {
      if (req.method() === 'GET') return ruta.fulfill({ json: { repo: servidor.repo, version: 'v1' } });
      if (servidor.rechazar) return ruta.fulfill({ status: 409, json: { motivo: 'Conflicto de prueba' } });
      servidor.repo = req.postDataJSON().repo;
      servidor.pushes.push(structuredClone(servidor.repo));
      return ruta.fulfill({ json: { version: 'v2', commits: servidor.repo.commits.length } });
    }
    return ruta.abort(); // nunca se contacta el servidor publicado ni la IA
  });
  await page.addInitScript(({ local }) => {
    if (!localStorage.getItem('taller:repo:voz')) localStorage.setItem('taller:repo:voz', JSON.stringify(local));
    sessionStorage.setItem('taller:nube', JSON.stringify({ token: 'prueba', rol: 'equipo', equipo: 'voz' }));
  }, { local });
  await page.goto(origen);
  await expect(page.locator('#pantalla-taller')).toBeVisible();
  return servidor;
}

test('recupera commits locales al entrar y los comparte al reintentar, sin perder historia', async ({ page }) => {
  const remoto = await rama();
  const local = structuredClone(remoto);
  for (let i = 0; i < 2; i++) await G.commit(local, { autor: 'QA', mensaje: `cambio local ${i}`, archivos: { [archivo]: texto + `\n# cambio ${i}` } });
  const servidor = await abrir(page, local, remoto);
  await expect(page.getByRole('status')).toContainText('2 commits pendientes');
  await page.getByRole('button', { name: 'Subir cambios pendientes' }).click();
  await expect(page.getByRole('status')).toContainText('3 commits');
  expect(servidor.repo.commits.map((c: any) => c.sha)).toEqual(local.commits.map((c: any) => c.sha));
  await page.reload();
  await expect(page.locator('#editor')).toHaveValue(local.commits[2].archivos[archivo]);
  await page.screenshot({ path: test.info().outputPath('taller-sync-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: test.info().outputPath('taller-sync-mobile.png'), fullPage: true });
});

test('conserva un commit rechazado y el reporte local, incluso al recargar y reintentar', async ({ page }) => {
  const remoto = await rama();
  const servidor = await abrir(page, remoto, remoto);
  servidor.rechazar = true;
  await page.locator('#pistas-auto').uncheck();
  await page.locator('#editor').fill(texto + '\n# ajuste pendiente');
  await page.locator('#mensaje').fill('CP-903: probar solicitud de asesor');
  await page.getByRole('button', { name: 'Commit y push', exact: true }).click();
  await expect(page.locator('#detalle-run')).toContainText('en verde', { timeout: 15_000 });
  // «en verde» sale en la etapa Ejecución; la corrida se guarda en el navegador al cerrar la etapa Reporte.
  await expect(page.locator('#detalle-run')).toContainText('Reporte armado', { timeout: 15_000 });
  await page.getByRole('tab', { name: 'Código', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Pendiente de subir');
  await page.reload();
  await expect(page.getByRole('status')).toContainText('1 commit pendiente');
  servidor.rechazar = false;
  await page.getByRole('button', { name: 'Subir cambios pendientes' }).click();
  await expect(page.getByRole('status')).toContainText('Compartido');
  expect(servidor.repo.commits).toHaveLength(2);
  expect(servidor.repo.ejecuciones[0].reporte.ejecucion.resumen.verdes).toBe(3);
});

test('si solo falta subir el reporte, traer la misma historia conserva la ejecución', async ({ page }) => {
  const remoto = await rama();
  const servidor = await abrir(page, remoto, remoto);
  servidor.rechazar = true;
  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  await page.getByRole('button', { name: 'Volver a correr el último commit' }).click();
  await expect(page.locator('#detalle-run')).toContainText('en verde', { timeout: 15_000 });
  await page.getByRole('tab', { name: 'Código', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Pendiente de subir');
  servidor.rechazar = false;
  await page.getByRole('button', { name: 'Subir cambios pendientes' }).click();
  await expect(page.getByRole('status')).toContainText('Compartido');
  expect(servidor.repo.ejecuciones[0].reporte.ejecucion.resumen.verdes).toBe(3);
});

test('historias divergentes no sobrescriben los commits del navegador', async ({ page }) => {
  const remoto = await rama();
  const local = structuredClone(remoto);
  await G.commit(local, { autor: 'A', mensaje: 'cambio local', archivos: { [archivo]: texto + '\n# local' } });
  await G.commit(remoto, { autor: 'B', mensaje: 'cambio remoto', archivos: { [archivo]: texto + '\n# remoto' } });
  await abrir(page, local, remoto);
  await expect(page.getByRole('status')).toContainText('historias distintas');
  await page.getByRole('button', { name: 'Traer cambios (git pull)' }).click();
  await expect(page.locator('#editor')).toHaveValue(texto + '\n# local');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('taller:repo:voz')!).commits[1].mensaje)).toBe('cambio local');
});
