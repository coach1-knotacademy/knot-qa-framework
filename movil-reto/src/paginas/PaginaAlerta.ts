import { PaginaBase } from './PaginaBase';
// Descomenta los peldaños que uses:
// import { porId, porTexto } from './localizadores';

/**
 * PAGE OBJECT de la ALERTA nativa de Android (la ventanita con título, mensaje y botón OK).
 * ── TU PARTE: HITO 3 ──
 *
 * No es una pantalla de la app: la dibuja Android encima. Por eso sus elementos casi nunca tienen
 * content-desc (peldaño 1) y sí tienen resource-id del sistema. Míralo en el Inspector con la alerta abierta.
 * Ojo: Appium tarda un instante en verla; espera antes de leer.
 *
 * No cambies las firmas: las pruebas de tests/reto.spec.ts ya las usan.
 */
export class PaginaAlerta extends PaginaBase {
  // TODO hito 3: tus selectores aquí.

  /** Espera a que la alerta se vea. */
  async esperarQueCargue(): Promise<void> {
    throw new Error('TODO hito 3: PaginaAlerta.esperarQueCargue()');
  }

  /** El título de la alerta (por ejemplo «Success»). Espera a que la alerta se vea. */
  async leerTitulo(): Promise<string> {
    throw new Error('TODO hito 3: PaginaAlerta.leerTitulo()');
  }

  /** El mensaje de la alerta (por ejemplo «You are logged in!»). Espera a que la alerta se vea. */
  async leerMensaje(): Promise<string> {
    throw new Error('TODO hito 3: PaginaAlerta.leerMensaje()');
  }

  /** Toca OK y espera a que la alerta DESAPAREZCA (no basta con tocar). */
  async aceptar(): Promise<void> {
    throw new Error('TODO hito 3: PaginaAlerta.aceptar()');
  }

  /** ¿Hay una alerta abierta ahora mismo? No espera ni falla: true o false. */
  async estaAbierta(): Promise<boolean> {
    throw new Error('TODO hito 4: PaginaAlerta.estaAbierta()');
  }
}
