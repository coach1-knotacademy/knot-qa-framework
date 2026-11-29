import { PaginaBase } from './PaginaBase';
// Vas a necesitar los peldaños de la escalera. Descomenta los que uses:
// import { porAccesibilidad, porTexto, porTextoQueContiene } from './localizadores';
import type { Credenciales, Registro } from '../datos/cuentas';

/**
 * PAGE OBJECT de la pantalla «Login / Sign up Form». ── TU PARTE: HITOS 2, 3 Y 4 ──
 *
 * El CONTRATO ya está: cada método tiene su firma y dice qué debe hacer. Tú escribes el CÓMO.
 *  1. Abre la app en Appium Inspector (README) y mira cada elemento: content-desc, resource-id, text.
 *  2. Escribe arriba los selectores como campos privados, con la escalera (peldaño 1 primero).
 *     Mira PaginaInicio.ts: así se ve uno terminado.
 *  3. Reemplaza cada `throw new Error('TODO…')` por el código, usando los métodos de PaginaBase
 *     (tocar, escribir, leerTexto, estaVisible, leerTextosDeTodos...). Nada de $() suelto aquí.
 *
 * No cambies las firmas: las pruebas de tests/reto.spec.ts ya las usan.
 */
export class PaginaLogin extends PaginaBase {
  // TODO hito 2: tus selectores aquí. Ejemplo de la forma (no es un selector de esta pantalla):
  // private readonly pantalla = porAccesibilidad('…');

  /** Espera algo que SOLO tenga esta pantalla (no basta con que exista un campo de texto). */
  async esperarQueCargue(): Promise<void> {
    throw new Error('TODO hito 2: PaginaLogin.esperarQueCargue()');
  }

  /** Va a la pestaña «Login» de la barra de abajo y espera a que la pantalla cargue. */
  async abrir(): Promise<void> {
    throw new Error('TODO hito 2: PaginaLogin.abrir()');
  }

  /** El título de arriba del formulario, tal como se ve («Login / Sign up Form»). */
  async leerTitulo(): Promise<string> {
    throw new Error('TODO hito 2: PaginaLogin.leerTitulo()');
  }

  /** ¿Se ve el botón LOGIN? No espera ni falla: true o false. */
  async seVeElBotonEntrar(): Promise<boolean> {
    throw new Error('TODO hito 2: PaginaLogin.seVeElBotonEntrar()');
  }

  /** Escribe el correo y la clave (los que vengan, aunque estén vacíos) y toca LOGIN. */
  async entrarCon(credenciales: Credenciales): Promise<void> {
    throw new Error(`TODO hito 3: PaginaLogin.entrarCon(${credenciales.correo || '«vacío»'})`);
  }

  /**
   * Los mensajes de validación que se ven ahora debajo de los campos, de arriba abajo.
   * Si no hay ninguno, una lista vacía. (Pista: todos empiezan igual).
   */
  async leerMensajesDeValidacion(): Promise<string[]> {
    throw new Error('TODO hito 4: PaginaLogin.leerMensajesDeValidacion()');
  }

  /** Cambia al formulario «Sign up» y espera a que se vea el campo «Confirm password». */
  async cambiarARegistro(): Promise<void> {
    throw new Error('TODO hito 4: PaginaLogin.cambiarARegistro()');
  }

  /** En el formulario «Sign up»: escribe correo, clave y repetición, y toca SIGN UP. */
  async registrarseCon(registro: Registro): Promise<void> {
    throw new Error(`TODO hito 4: PaginaLogin.registrarseCon(${registro.correo || '«vacío»'})`);
  }
}
