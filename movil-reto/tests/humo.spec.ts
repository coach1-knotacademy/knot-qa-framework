/**
 * PRUEBA DE HUMO (hito 1). Ya está escrita y DEBE PASAR en tu equipo antes de empezar el reto.
 *
 * Si pasa, está todo lo que no es código: Node, Appium, el driver, el emulador, el APK y la sesión.
 * Si no pasa, el problema es del entorno, no de tu código: ver «Si algo falla» en el README.
 *
 *   npm.cmd run humo      →   1 passing
 */
import { expect } from '@wdio/globals';
import { PaginaInicio } from '../src/paginas/PaginaInicio';
import { paso } from '../src/soporte/evidencias';

describe('Humo · La app de práctica abre en el celular', () => {
  const inicio = new PaginaInicio();

  it('@HUMO La app abre y se ve la pantalla de inicio', async () => {
    await paso('Dado que la app se abrió limpia en el celular', async () => {
      await inicio.esperarQueCargue();
    });
    await paso('Entonces ve el título «WEBDRIVER»', async () => {
      expect(await inicio.leerTitulo()).toBe('WEBDRIVER');
    });
    await paso('Y la barra de abajo ofrece «Login» y «Forms»', async () => {
      expect(await inicio.tieneLaPestana('Login')).toBe(true);
      expect(await inicio.tieneLaPestana('Forms')).toBe(true);
    });
  });
});
