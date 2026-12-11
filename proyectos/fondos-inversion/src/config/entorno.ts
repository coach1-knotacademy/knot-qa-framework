/**
 * CONFIG (Singleton de la S5): un solo lugar para la dirección, la clave de práctica y la velocidad de la grabación.
 * Se cambia con variables de entorno, nunca en las pruebas.
 */
export const entorno = {
  puerto: Number(process.env.FONDOS_PUERTO || 4310),
  get urlBase(): string { return process.env.FONDOS_URL || `http://127.0.0.1:${this.puerto}/`; },
  /** La clave de práctica de los clientes inventados. En un sistema real viene de un secreto, nunca del repo. */
  clave: process.env.FONDOS_CLAVE || 'Fondos-2026',
  /** Milisegundos entre acciones: más lento = un video que negocio alcanza a leer. 0 = a toda velocidad. */
  lento: Number(process.env.FONDOS_LENTO ?? 350),
  /** Pausa al cerrar cada Entonces (para que el resultado quede en pantalla en el video). */
  pausaResultado: Number(process.env.FONDOS_PAUSA ?? 1200),
};
