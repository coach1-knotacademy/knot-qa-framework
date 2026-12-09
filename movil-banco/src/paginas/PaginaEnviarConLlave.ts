import { PaginaBase } from './PaginaBase';
import { porBoton, porId, porTexto } from './localizadores';
import { CUENTAS } from '../datos/banco';

/** Enviar con llave, en dos pasos: datos → Continuar (el banco muestra a quién) → acepta el 4x1000 → Enviar. */
export class PaginaEnviarConLlave extends PaginaBase {
  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(porId('llave'));
  }

  async llenar(llave: string, monto: number | string, origen: string = CUENTAS.ahorros): Promise<void> {
    await this.escribir(porId('llave'), llave);
    if (origen !== CUENTAS.ahorros) await this.elegir(porId('origen'), origen);
    await this.escribir(porId('monto'), String(monto));
    await this.tocar(porBoton('Continuar'));
  }

  /** Lo que el banco muestra antes de enviar: { destinatario, entidad, llave, monto }. */
  async confirmacion(): Promise<{ destinatario: string; entidad: string; llave: string; monto: string }> {
    return {
      destinatario: await this.leerTexto(porId('conf-destinatario')),
      entidad: await this.leerTexto(porId('conf-entidad')),
      llave: await this.leerTexto(porId('conf-llave')),
      monto: await this.leerTexto(porId('conf-monto')),
    };
  }

  async aceptar4x1000(): Promise<void> {
    await this.tocar(porId('acepto'));
  }

  async enviar(): Promise<void> {
    await this.tocar(porBoton('Enviar'));
  }

  /** El comprobante del envío exitoso (los montos, tal como se ven: «$100.400»). */
  async comprobante(): Promise<{ titulo: string; numero: string; destinatario: string; valor: string; gmf: string; total: string }> {
    await this.esperarVisible(porTexto('Envío exitoso'));
    return {
      titulo: 'Envío exitoso',
      numero: await this.leerTexto(porId('numero')),
      destinatario: await this.leerTexto(porId('destinatario')),
      valor: await this.leerTexto(porId('valor')),
      gmf: await this.leerTexto(porId('gmf')),
      total: await this.leerTexto(porId('total')),
    };
  }

  async mensajeError(): Promise<string> {
    return this.leerSiAparece(porId('error'));
  }
}
