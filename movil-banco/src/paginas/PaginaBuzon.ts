import { PaginaBase } from './PaginaBase';
import { porBoton, porId, porTexto, porTextoQueContiene } from './localizadores';

/** El buzón de SMS de pruebas: la herramienta del tester para leer el código que «llega al celular». */
export class PaginaBuzon extends PaginaBase {
  async esperarQueCargue(): Promise<void> {
    await this.esperarVisible(porTexto('Mensajes recibidos'));
  }

  /** Busca los mensajes del usuario y devuelve el código de 6 dígitos más reciente (el primero de la lista). */
  async ultimoCodigo(usuario: string): Promise<string> {
    await this.escribir(porId('usuario'), usuario);
    await this.tocar(porBoton('Buscar'));
    const mensaje = await this.leerTexto(porTextoQueContiene('tu código de seguridad es'));
    const codigo = mensaje.match(/\d{6}/)?.[0];
    if (!codigo) throw new Error(`El SMS no trae un código de 6 dígitos: «${mensaje}»`);
    return codigo;
  }

  /** Vuelve a la pantalla anterior (el botón de la app; el botón atrás de Android hace lo mismo). */
  async volver(): Promise<void> {
    await this.tocar(porBoton('← Volver'));
  }
}
