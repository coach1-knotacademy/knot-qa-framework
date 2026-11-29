import { PaginaBase } from './PaginaBase';
// Descomenta los peldaños que uses:
// import { porAccesibilidad, porTexto } from './localizadores';

/**
 * PAGE OBJECT de la pantalla «Form components» (pestaña Forms). ── EXTRA: CP-416 A CP-418 ──
 * Solo si terminaste los 6 hitos y te sobra tiempo. Mismo método: Inspector → selectores → métodos.
 */
export class PaginaFormularios extends PaginaBase {
  // TODO extra: tus selectores aquí.

  async esperarQueCargue(): Promise<void> {
    throw new Error('TODO extra: PaginaFormularios.esperarQueCargue()');
  }

  /** Va a la pestaña «Forms» y espera a que la pantalla cargue. */
  async abrir(): Promise<void> {
    throw new Error('TODO extra: PaginaFormularios.abrir()');
  }

  /** Escribe en el campo «Input field». */
  async escribirEnElCampo(texto: string): Promise<void> {
    throw new Error(`TODO extra: PaginaFormularios.escribirEnElCampo("${texto}")`);
  }

  /** Lo que la pantalla muestra debajo de «You have typed:». */
  async leerLoQueSeEscribio(): Promise<string> {
    throw new Error('TODO extra: PaginaFormularios.leerLoQueSeEscribio()');
  }

  /** Toca el interruptor (Switch) una vez. */
  async tocarElInterruptor(): Promise<void> {
    throw new Error('TODO extra: PaginaFormularios.tocarElInterruptor()');
  }

  /** ¿Está encendido el interruptor? (Pista: Android lo dice en un ATRIBUTO, no en el texto). */
  async interruptorEncendido(): Promise<boolean> {
    throw new Error('TODO extra: PaginaFormularios.interruptorEncendido()');
  }

  /** La leyenda que está debajo del interruptor («Click to turn the switch ON/OFF»). */
  async leerLeyendaDelInterruptor(): Promise<string> {
    throw new Error('TODO extra: PaginaFormularios.leerLeyendaDelInterruptor()');
  }

  /** Abre la lista desplegable y elige la opción con ese texto. */
  async elegirEnLaLista(opcion: string): Promise<void> {
    throw new Error(`TODO extra: PaginaFormularios.elegirEnLaLista("${opcion}")`);
  }

  /** Lo que muestra la lista desplegable cerrada (la opción elegida, o «Select an item...»). */
  async leerOpcionElegida(): Promise<string> {
    throw new Error('TODO extra: PaginaFormularios.leerOpcionElegida()');
  }
}
