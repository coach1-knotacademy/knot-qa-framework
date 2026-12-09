import { PaginaBase } from './PaginaBase';
import { porAccesibilidad, porBoton, porId, porTexto } from './localizadores';

export type TipoDeLlave = 'Celular' | 'Documento' | 'Correo' | 'Alfanumérica';

/** Mis llaves: ver, crear y eliminar llaves. */
export class PaginaLlaves extends PaginaBase {
  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(porTexto('Mis llaves'));
  }

  /** Crea una llave. La alfanumérica no lleva valor (la genera el banco). cuenta: el texto de la lista (CUENTAS). */
  async crear(tipo: TipoDeLlave, valor: string, cuenta: string): Promise<void> {
    await this.elegir(porId('tipo'), tipo);
    if (tipo !== 'Alfanumérica') await this.escribir(porId('valor'), valor);
    await this.elegir(porId('cuenta'), cuenta);
    await this.tocar(porBoton('Crear llave'));
  }

  async mensajeExito(): Promise<string> {
    return this.leerSiAparece(porId('exito'));
  }

  async mensajeError(): Promise<string> {
    return this.leerSiAparece(porId('error'));
  }

  /** ¿La llave aparece en la tabla de «Mis llaves»? (las celdas no exponen id a Android: se busca por su texto exacto) */
  async tieneLaLlave(llave: string): Promise<boolean> {
    return (await this.leerSiAparece(porTexto(llave), 4_000)) === llave;
  }

  /** El botón Eliminar de cada fila tiene accessibility id «Eliminar <llave>». */
  async eliminar(llave: string): Promise<void> {
    await this.tocar(porAccesibilidad(`Eliminar ${llave}`));
  }
}
