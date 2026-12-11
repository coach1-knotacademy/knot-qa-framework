/**
 * CONFIG (Singleton de la S5): un solo lugar para la dirección, la clave de práctica y la velocidad de la grabación.
 * Se cambia con variables de entorno, nunca en las pruebas.
 */
export const entorno = {
  puerto: Number(process.env.CORE_PUERTO || 4320),
  get urlBase(): string { return process.env.CORE_URL || `http://127.0.0.1:${this.puerto}/`; },
  /** La clave del ambiente de pruebas (la del core de práctica). En un core real viene de un secreto, nunca del repo ni del Gherkin. */
  clave: process.env.CORE_CLAVE || 'Practica.2026',
  /** Milisegundos entre acciones: más lento = un video que negocio alcanza a leer. 0 = a toda velocidad. */
  lento: Number(process.env.CORE_LENTO ?? 350),
  /** Pausa al cerrar cada Entonces (para que el resultado quede en pantalla en el video). */
  pausaResultado: Number(process.env.CORE_PAUSA ?? 1200),
};
