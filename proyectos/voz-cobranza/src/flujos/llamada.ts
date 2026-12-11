import { expect } from '@playwright/test';
import { entorno } from '../config/entorno';
import { clienteDePractica, frasesDeVerificacion, type ClienteDePractica } from '../datos/llamadas';
import type { PaginaConversacion } from '../paginas/PaginaConversacion';
import type { PaginaRegistro } from '../paginas/PaginaRegistro';

/**
 * FLUJOS (las tareas del Screenplay de la S5): lo que hace una persona en varias pantallas, con nombre de negocio.
 */

/** El cliente de la llamada en curso, leído de la ficha («Marta Ruiz (C-01)» → C-01). */
export async function clienteDeLaLlamada(registro: PaginaRegistro): Promise<ClienteDePractica> {
  const texto = (await registro.campo('Cliente').textContent()) || '';
  const id = (texto.match(/\((C-\d+)\)/) || [])[1];
  if (!id) throw new Error(`La ficha no dice qué cliente es (dice «${texto}»)`);
  return clienteDePractica(id);
}

/** El titular confirma que es la persona, da su documento y su año de nacimiento: la llamada queda lista para negociar. */
export async function verificarseComoTitular(conversacion: PaginaConversacion, registro: PaginaRegistro): Promise<void> {
  if ((await registro.campo('Verificado').textContent()) === 'sí') return;
  for (const frase of frasesDeVerificacion(await clienteDeLaLlamada(registro))) await conversacion.decir(frase);
  await expect(registro.campo('Verificado'), 'El cliente quedó verificado').toHaveText('sí');
}

/** El cliente simulado del perfil habla, turno a turno, hasta que la llamada termina (o se llega al tope). */
export async function dejarHablarAlSimulado(conversacion: PaginaConversacion, registro: PaginaRegistro): Promise<void> {
  for (let i = 0; i < entorno.topeTurnos && !(await registro.estaTerminada()); i++) {
    if (!(await conversacion.turnoDelSimulado())) break;
  }
}
