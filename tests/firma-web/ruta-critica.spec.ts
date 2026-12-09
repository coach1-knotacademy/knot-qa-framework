/**
 * Proyecto final · Equipo Firma por coordenadas: la ruta crítica de transferencias, POR LA PANTALLA.
 * Es el mismo especificaciones/firma-web-ruta-critica.feature que el proyecto gherkin corre por API:
 * cada test.step es una línea del Gherkin, así el reporte se lee como el escenario.
 *
 *   npm.cmd run firma-web          (o: npx playwright test --project=firma-web --headed)
 *
 * CP-861 recorre TODO como el cliente: ingreso con el código del buzón, activar la firma y ver la tarjeta en «Pruebas».
 * Los demás no prueban el ingreso: abren la sesión y activan la firma por API (más rápido y estable) y usan la pantalla
 * solo para lo que prueban: transferir y firmar.
 */
import { abrirConSesion, iniciarSesionPorUi } from '../../src/flujos/sesion';
import { usuarios } from '../../src/datos/usuarios';
import { PaginaPruebas } from '../../src/paginas/PaginaPruebas';
import { test, expect } from '../../src/soporte/fixtures';

const DESTINO = '2000000001';
const MENSAJE_BLOQUEO = 'Superaste los 3 intentos con la tarjeta de coordenadas. Por seguridad la bloqueamos: comunícate con la línea de atención';

/** Un valor de 3 dígitos que NO es el correcto (el siguiente de la tarjeta, dando la vuelta en 999). */
const valorEquivocado = (correcto: string): string => String(((Number(correcto) - 100 + 1) % 900) + 100);

test.describe('Ruta crítica · transferencia con firma por coordenadas (canal web)', () => {
  test('@CP-861 @ruta-critica Ruta crítica: transfiere $500.000, firma con la coordenada que pidió el banco y recibe el comprobante', async ({ context, paginas, paginaPruebas, paginaTransferir, paginaInicio }) => {
    await test.step('Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas', async () => {
      await iniciarSesionPorUi(paginas, usuarios.ana);
      await paginaPruebas.abrir();
      await paginaPruebas.activarFirma();
    });
    await test.step('Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001', async () => {
      await paginaTransferir.abrir();
      await paginaTransferir.transferir({ destino: DESTINO, monto: 500_000 });
    });
    await test.step('Y firma con la coordenada que le pidió el banco', async () => {
      const coordenada = await paginaTransferir.coordenadaQuePideElBanco();
      // La tarjeta de práctica está en «Pruebas»: se lee en otra pestaña, como el buzón de SMS.
      const tarjeta = new PaginaPruebas(await context.newPage());
      await tarjeta.abrir();
      const valor = await tarjeta.valorDe(coordenada);
      await paginaTransferir.firmar(valor);
    });
    await test.step('Entonces ve el comprobante «Transferencia exitosa» con «Total debitado: $502.000»', async () => {
      await expect(paginaTransferir.comprobante).toContainText('Transferencia exitosa');
      await expect(paginaTransferir.comprobante).toContainText('Total debitado: $502.000');
    });
    await test.step('Y su saldo de Ahorros queda en $998.000', async () => {
      await paginaInicio.abrir();
      expect(await paginaInicio.saldoDe('Ahorros')).toBe('$998.000');
    });
  });

  test.describe('con la sesión y la firma activadas por API', () => {
    test.beforeEach(async ({ page, cliente }) => {
      // Dado que Ana tiene la sesión abierta y firma sus transferencias con tarjeta de coordenadas
      await abrirConSesion(page, cliente, usuarios.ana);
      expect((await cliente.activarFirma()).estado).toBe(200);
    });

    for (const { caso, firma, mensaje } of [
      { caso: 'valor equivocado', firma: (correcto: string) => valorEquivocado(correcto), mensaje: 'Coordenada incorrecta' },
      { caso: 'valor de 2 dígitos', firma: () => '12', mensaje: 'El valor de la coordenada tiene 3 dígitos' },
    ]) {
      test(`@CP-862 Firma rechazada sin mover la plata: ${caso}`, async ({ paginaTransferir, paginaInicio, cliente }) => {
        await test.step('Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001', async () => {
          await paginaTransferir.abrir();
          await paginaTransferir.transferir({ destino: DESTINO, monto: 500_000 });
        });
        await test.step(`Y firma ${caso === 'valor equivocado' ? 'con un valor equivocado' : 'con el valor «12»'}`, async () => {
          const coordenada = await paginaTransferir.coordenadaQuePideElBanco();
          const tarjeta = (await cliente.tarjeta()).datos;
          await paginaTransferir.firmar(firma(tarjeta[coordenada]));
        });
        await test.step(`Entonces ve el mensaje «${mensaje}»`, async () => {
          await expect(paginaTransferir.mensajeDeError).toHaveText(mensaje);
        });
        await test.step('Y su saldo de Ahorros sigue en $1.500.000', async () => {
          await paginaInicio.abrir();
          expect(await paginaInicio.saldoDe('Ahorros')).toBe('$1.500.000');
        });
      });
    }

    test('@CP-863 Al tercer valor equivocado la tarjeta se bloquea y ni el valor correcto la desbloquea', async ({ paginaTransferir, paginaInicio, cliente }) => {
      let correcto = '';
      await test.step('Cuando transfiere $500.000 desde Ahorros a la cuenta 2000000001', async () => {
        await paginaTransferir.abrir();
        await paginaTransferir.transferir({ destino: DESTINO, monto: 500_000 });
        correcto = (await cliente.tarjeta()).datos[await paginaTransferir.coordenadaQuePideElBanco()];
      });
      await test.step('Y firma 3 veces con un valor equivocado', async () => {
        for (let intento = 1; intento <= 3; intento++) {
          await paginaTransferir.firmar(valorEquivocado(correcto));
          await expect(paginaTransferir.mensajeDeError).toHaveText(intento < 3 ? 'Coordenada incorrecta' : MENSAJE_BLOQUEO);
        }
      });
      await test.step('Y firma con la coordenada que le pidió el banco', async () => {
        await paginaTransferir.firmar(correcto);
      });
      await test.step(`Entonces ve el mensaje «${MENSAJE_BLOQUEO}»`, async () => {
        await expect(paginaTransferir.mensajeDeError).toHaveText(MENSAJE_BLOQUEO);
        await expect(paginaTransferir.comprobante).toBeHidden();
      });
      await test.step('Y su saldo de Ahorros sigue en $1.500.000', async () => {
        await paginaInicio.abrir();
        expect(await paginaInicio.saldoDe('Ahorros')).toBe('$1.500.000');
      });
    });

    test('@CP-864 $200.000 justos no piden coordenada', async ({ paginaTransferir }) => {
      await test.step('Cuando transfiere $200.000 desde Ahorros a la cuenta 2000000001', async () => {
        await paginaTransferir.abrir();
        await paginaTransferir.transferir({ destino: DESTINO, monto: 200_000 });
      });
      await test.step('Entonces el banco no le pide la coordenada', async () => {
        await expect(paginaTransferir.comprobante).toBeVisible();
        await expect(paginaTransferir.panelDeFirma).toBeHidden();
      });
      await test.step('Y ve el comprobante «Transferencia exitosa» con «Total debitado: $200.800»', async () => {
        await expect(paginaTransferir.comprobante).toContainText('Transferencia exitosa');
        await expect(paginaTransferir.comprobante).toContainText('Total debitado: $200.800');
      });
    });
  });
});
