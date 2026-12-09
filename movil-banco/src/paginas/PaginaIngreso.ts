import { PaginaBase } from './PaginaBase';
import { porAccesibilidad, porBoton, porId, porTexto } from './localizadores';
import { PaginaBuzon } from './PaginaBuzon';

/** El ingreso en dos pantallas: usuario y clave, y luego el código de seguridad que llega por «SMS» (el buzón). */
export class PaginaIngreso extends PaginaBase {
  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(porTexto('Ingresa a tu banca'));
  }

  async ingresar(usuario: string, clave: string): Promise<void> {
    await this.escribir(porId('usuario'), usuario);
    await this.escribir(porId('clave'), clave);
    await this.tocar(porBoton('Ingresar'));
  }

  /** ¿Pasó a la pantalla del código? */
  async pideCodigo(): Promise<boolean> {
    try {
      await this.esperarVisible(porTexto('Confirma que eres tú'), 8_000);
      return true;
    } catch {
      return false;
    }
  }

  /** En la pantalla del código: abre el buzón de SMS de pruebas (dentro de la app). */
  async abrirBuzon(): Promise<PaginaBuzon> {
    await this.tocar(porAccesibilidad('Buzón de SMS (pruebas)'));
    const buzon = new PaginaBuzon();
    await buzon.esperarQueCargue();
    return buzon;
  }

  async confirmarCodigo(codigo: string): Promise<void> {
    await this.escribir(porId('codigo'), codigo);
    await this.tocar(porBoton('Validar'));
  }

  /** El flujo completo: usuario y clave → buzón → código. Lo usan las pruebas que necesitan la sesión abierta. */
  async ingresarConCodigo(usuario: string, clave: string): Promise<void> {
    await this.ingresar(usuario, clave);
    if (!(await this.pideCodigo())) throw new Error(`No pasó a la pantalla del código: ${await this.leerError()}`);
    const buzon = await this.abrirBuzon();
    const codigo = await buzon.ultimoCodigo(usuario);
    await buzon.volver();
    await this.confirmarCodigo(codigo);
  }

  /** El mensaje de error del ingreso o del código ('' si no hay). */
  async leerError(): Promise<string> {
    return this.leerSiAparece(porId('error'));
  }
}
