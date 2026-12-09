/**
 * Los ejemplos trabajados del Equipo Llaves (especificaciones/llaves.feature, CP-881 a CP-885).
 * Cada paso() es una línea del Gherkin: sale en la consola, deja su captura en evidencias/ y el video de la prueba.
 * La prueba solo habla con PÁGINAS y DATOS: ningún selector ni ningún dato suelto aquí.
 */
import { expect } from '@wdio/globals';
import { PaginaIngreso } from '../src/paginas/PaginaIngreso';
import { PaginaCuentas } from '../src/paginas/PaginaCuentas';
import { PaginaLlaves } from '../src/paginas/PaginaLlaves';
import { PaginaEnviarConLlave } from '../src/paginas/PaginaEnviarConLlave';
import { PaginaProgramados } from '../src/paginas/PaginaProgramados';
import { PaginaPruebas } from '../src/paginas/PaginaPruebas';
import { CLIENTA, CUENTAS, LLAVES_DE_OTROS, SALDO_INICIAL, gmf, pesos } from '../src/datos/banco';
import { paso } from '../src/soporte/evidencias';

const ingreso = new PaginaIngreso();
const cuentas = new PaginaCuentas();

/** «Dado que Ana ingresó a la app»: el ingreso completo es una PRECONDICIÓN, no lo que se prueba. */
async function anaIngreso(): Promise<void> {
  await ingreso.ingresarConCodigo(CLIENTA.usuario, CLIENTA.clave);
  await cuentas.esperarQueCargue();
}

describe('Llaves · app Android del Banco Demo', () => {
  it('@CP-881 Ana ingresa con el código de seguridad que le llega por SMS', async () => {
    await paso('Dado que Ana abre la app del Banco Demo', async () => {
      await ingreso.esperarQueCargue();
    });
    await paso('Cuando ingresa con su usuario, su clave y el código del SMS', async () => {
      await ingreso.ingresarConCodigo(CLIENTA.usuario, CLIENTA.clave);
    });
    await paso('Entonces ve sus cuentas con Ahorros en $1.500.000', async () => {
      await cuentas.esperarQueCargue();
      await expect(await cuentas.saldoDe('1000000001')).toBe(SALDO_INICIAL.ahorros);
    });
  });

  it('@CP-882 Ana crea su llave de celular hacia la cuenta Corriente', async () => {
    const llaves = new PaginaLlaves();
    await paso('Dado que Ana ingresó a la app', anaIngreso);
    await paso(`Cuando crea la llave de celular ${CLIENTA.celular} hacia Corriente 1000000002`, async () => {
      await cuentas.irA('Llaves');
      await llaves.esperarQueCargue();
      await llaves.crear('Celular', CLIENTA.celular, CUENTAS.corriente);
    });
    await paso(`Entonces ve «Llave ${CLIENTA.celular} creada. Ya puedes recibir pagos en la cuenta 1000000002»`, async () => {
      await expect(await llaves.mensajeExito()).toBe(`Llave ${CLIENTA.celular} creada. Ya puedes recibir pagos en la cuenta 1000000002`);
    });
    await paso(`Y la llave ${CLIENTA.celular} aparece en «Mis llaves»`, async () => {
      await expect(await llaves.tieneLaLlave(CLIENTA.celular)).toBe(true);
    });
  });

  it('@CP-883 Ana envía $100.000 a la llave de Carlos y paga el 4x1000', async () => {
    const enviar = new PaginaEnviarConLlave();
    const carlos = LLAVES_DE_OTROS.carlos;
    const monto = 100_000;
    await paso('Dado que Ana ingresó a la app', anaIngreso);
    await paso(`Cuando envía ${pesos(monto)} desde Ahorros a la llave ${carlos.llave}`, async () => {
      await cuentas.irA('Enviar con llave');
      await enviar.esperarQueCargue();
      await enviar.llenar(carlos.llave, monto);
    });
    await paso(`Entonces antes de enviar ve que le paga a «${carlos.nombre}» de «${carlos.entidad}»`, async () => {
      const confirmacion = await enviar.confirmacion();
      await expect(confirmacion.destinatario).toBe(carlos.nombre);
      await expect(confirmacion.entidad).toBe(carlos.entidad);
      await enviar.aceptar4x1000();
      await enviar.enviar();
    });
    await paso(`Y el comprobante dice «Envío exitoso» con 4x1000 de ${pesos(gmf(monto))} y total debitado de ${pesos(monto + gmf(monto))}`, async () => {
      const comprobante = await enviar.comprobante();
      await expect(comprobante.gmf).toBe(pesos(gmf(monto)));
      await expect(comprobante.total).toBe(pesos(monto + gmf(monto)));
      await expect(comprobante.numero).toMatch(/^\d{6}$/);
    });
    await paso(`Y Ahorros queda en ${pesos(SALDO_INICIAL.ahorros - monto - gmf(monto))}`, async () => {
      await enviar.irA('Mis cuentas');
      await cuentas.esperarQueCargue();
      await expect(await cuentas.saldoDe('1000000001')).toBe(SALDO_INICIAL.ahorros - monto - gmf(monto));
    });
  });

  it('@CP-884 Una llave que no existe no deja continuar', async () => {
    const enviar = new PaginaEnviarConLlave();
    await paso('Dado que Ana ingresó a la app', anaIngreso);
    await paso('Cuando intenta enviar $50.000 a la llave 3000000000', async () => {
      await cuentas.irA('Enviar con llave');
      await enviar.esperarQueCargue();
      await enviar.llenar('3000000000', 50_000);
    });
    await paso('Entonces ve «La llave no existe. Revisa que esté bien escrita»', async () => {
      await expect(await enviar.mensajeError()).toBe('La llave no existe. Revisa que esté bien escrita');
    });
  });

  it('@CP-885 Un pago programado se aplica el día del pago', async () => {
    const programados = new PaginaProgramados();
    const pruebas = new PaginaPruebas();
    const tienda = LLAVES_DE_OTROS.tienda;
    const monto = 50_000;
    await paso('Dado que Ana ingresó a la app', anaIngreso);
    await paso(`Y programó ${pesos(monto)} desde Corriente a la llave ${tienda.llave} para el 2026-12-02`, async () => {
      await cuentas.irA('Programados');
      await programados.esperarQueCargue();
      await programados.programar(tienda.llave, monto, '2026-12-02', CUENTAS.corriente);
      await expect(await programados.mensajeExito()).toBe('Pago programado para el 2026-12-02 (N.º 1)');
      await expect(await programados.estadoDe(1)).toBe('Programado');
    });
    await paso('Cuando pasa 1 día en el reloj de pruebas', async () => {
      await programados.irA('Pruebas');
      await pruebas.esperarQueCargue();
      await pruebas.pasarDias(1);
    });
    await paso('Entonces el pago N.º 1 queda «Pagado»', async () => {
      await pruebas.irA('Programados');
      await programados.esperarQueCargue();
      await expect(await programados.estadoDe(1)).toBe('Pagado');
    });
    await paso(`Y Corriente queda en ${pesos(SALDO_INICIAL.corriente - monto)}`, async () => {
      await programados.irA('Mis cuentas');
      await cuentas.esperarQueCargue();
      await expect(await cuentas.saldoDe('1000000002')).toBe(SALDO_INICIAL.corriente - monto);
    });
  });
});
