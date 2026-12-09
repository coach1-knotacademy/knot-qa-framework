import { PaginaBase } from './PaginaBase';
import { aNumero } from '../datos/banco';

/**
 * Mis cuentas: la pantalla de inicio después del ingreso.
 *
 * La tabla de cuentas no tiene ids (es la pantalla de siempre del Banco Demo, y no se toca). Por eso el saldo
 * se busca RELATIVO A LA FILA: «en la fila de la cuenta 1000000001, la celda que empieza por $» (fromParent = los hermanos).
 * Es el mismo razonamiento de getByRole('row').filter() en Playwright.
 */
const celdaDeSaldo = (cuenta: string): string =>
  `android=new UiSelector().text("${cuenta}").fromParent(new UiSelector().textStartsWith("$"))`;

export class PaginaCuentas extends PaginaBase {
  /** El título «Mis cuentas» no sirve: el enlace del menú dice lo mismo en las otras pantallas. Sirve la fila de Ahorros. */
  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(celdaDeSaldo('1000000001'));
  }

  /** El saldo de una cuenta, como número. */
  async saldoDe(cuenta: '1000000001' | '1000000002'): Promise<number> {
    return aNumero(await this.leerTexto(celdaDeSaldo(cuenta)));
  }
}
