import { PaginaBase } from './PaginaBase';
import { porBoton, porId, porTexto } from './localizadores';

/** Herramientas de pruebas: el reloj de la sesión (como el buzón de SMS, es del ambiente de pruebas, no del cliente). */
export class PaginaPruebas extends PaginaBase {
  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(porTexto('Herramientas de pruebas'));
  }

  async hoy(): Promise<string> {
    return this.leerTexto(porId('hoy'));
  }

  /** Pasa 1 o 7 días en el reloj de pruebas y espera la confirmación. */
  async pasarDias(dias: 1 | 7): Promise<void> {
    await this.tocar(porBoton(`Pasar ${dias} día${dias === 1 ? '' : 's'}`));
    await this.esperarVisible(porId('exito'));
  }

  /** Pone la hora del día (HH:MM) en el reloj de pruebas. */
  async ponerHora(hora: string): Promise<void> {
    await this.escribir(porId('hora'), hora);
    await this.tocar(porBoton('Poner hora'));
  }
}
