import { PaginaBase } from './PaginaBase';
import { porAccesibilidad, porBoton, porId, porTexto } from './localizadores';
import { CUENTAS } from '../datos/banco';

export type EstadoDelPago = 'Programado' | 'Pagado' | 'Fallido' | 'Cancelado';

/** Pagos programados con llave: programar, ver su estado y cancelar. Los pagos se aplican cuando el reloj de pruebas llega a su fecha. */
export class PaginaProgramados extends PaginaBase {
  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(porTexto('Pagos programados'));
  }

  /** «martes 1 de diciembre de 2026, 10:00 a. m.» */
  async hoy(): Promise<string> {
    return this.leerTexto(porId('hoy'));
  }

  /** fecha en AAAA-MM-DD. */
  async programar(llave: string, monto: number | string, fecha: string, origen: string = CUENTAS.ahorros): Promise<void> {
    await this.escribir(porId('llave'), llave);
    if (origen !== CUENTAS.ahorros) await this.elegir(porId('origen'), origen);
    await this.escribir(porId('monto'), String(monto));
    await this.escribir(porId('fecha'), fecha);
    await this.tocar(porBoton('Programar pago'));
  }

  async mensajeExito(): Promise<string> {
    return this.leerSiAparece(porId('exito'));
  }

  async mensajeError(): Promise<string> {
    return this.leerSiAparece(porId('error'));
  }

  /** El estado del pago N.º n (id «estado-n»). */
  async estadoDe(n: number): Promise<EstadoDelPago> {
    return (await this.leerTexto(porId(`estado-${n}`))) as EstadoDelPago;
  }

  /** Por qué falló el pago N.º n (id «motivo-n»); '' si no falló. */
  async motivoDe(n: number): Promise<string> {
    return this.leerSiAparece(porId(`motivo-${n}`));
  }

  /** El botón Cancelar de cada pago programado tiene accessibility id «Cancelar pago <n>». */
  async cancelar(n: number): Promise<void> {
    await this.tocar(porAccesibilidad(`Cancelar pago ${n}`));
  }
}
