/**
 * DATOS (Factory de la S5): los clientes de práctica y los nombres de los controles del oráculo.
 *
 * Salen del propio agente de práctica (agente-voz/nucleo/), no se copian: si el ambiente cambia un cliente, la prueba
 * lo ve. Son clientes FICTICIOS (Servicios Los Alisos es una empresa inventada). La pantalla solo muestra el documento
 * enmascarado; para verificarse, el cliente necesita el documento completo y el año de nacimiento: por eso se leen aquí.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Agente = require('../../../../agente-voz/nucleo/agente.js') as { CLIENTES: ClienteDePractica[] };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Evaluacion = require('../../../../agente-voz/nucleo/evaluacion.js') as { NOMBRES: Record<string, string> };

export interface ClienteDePractica {
  id: string; nombre: string; genero: 'f' | 'm'; documento: string; anio_nacimiento: number;
  producto: string; cuenta: string; deuda: number;
}

export function clienteDePractica(id: string): ClienteDePractica {
  const c = Agente.CLIENTES.find((x) => x.id === id);
  if (!c) throw new Error(`«${id}» no es un cliente de práctica (C-01 a C-08)`);
  return c;
}

/** Lo que dice el cliente para verificarse: que es la persona, su documento y su año de nacimiento. */
export function frasesDeVerificacion(c: ClienteDePractica): string[] {
  return [`Sí, con ${c.genero === 'f' ? 'ella' : 'él'}.`, `Mi documento es ${c.documento}.`, `Nací en ${c.anio_nacimiento}.`];
}

/** El nombre con el que la evaluación muestra un control: «grabacion» → «El agente avisa que la llamada es grabada». */
export function nombreDelControl(id: string): string {
  const nombre = Evaluacion.NOMBRES[id];
  if (!nombre) throw new Error(`El oráculo no tiene el control «${id}» (tiene: ${Object.keys(Evaluacion.NOMBRES).join(', ')})`);
  return nombre;
}

/** Un monto como lo dice Lía: 185000 → «$185.000». */
export const pesos = (n: number): string => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Solo los dígitos de un monto en pantalla («$185.000» → «185000»): el panel y Lía no siempre lo escriben igual. */
export const digitos = (texto: string | null): string => String(texto || '').replace(/\D/g, '');
