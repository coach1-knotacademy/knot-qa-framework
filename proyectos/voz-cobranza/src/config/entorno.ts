/**
 * CONFIG (Singleton de la S5): un solo lugar para la dirección del agente, la fecha de las llamadas y la velocidad de
 * la grabación. Se cambia con variables de entorno, nunca en las pruebas.
 */
export const entorno = {
  puerto: Number(process.env.VOZ_PUERTO || 4330),
  /** Por defecto, la versión sin servidor del agente (agente-voz/pages/), servida en local. VOZ_URL apunta a otra. */
  get urlBase(): string { return process.env.VOZ_URL || `http://127.0.0.1:${this.puerto}/`; },
  /** La fecha de hoy de una llamada cuando la línea del Gherkin no la dice (la misma del catálogo del taller). */
  hoyPorDefecto: '2026-12-01',
  /** Tope de turnos del cliente simulado antes de dar la llamada por atascada. */
  topeTurnos: 25,
  /** Milisegundos entre acciones: más lento = un video que negocio alcanza a leer. 0 = a toda velocidad. */
  lento: Number(process.env.VOZ_LENTO ?? 200),
  /** Pausa al cerrar cada Entonces (para que el resultado quede en pantalla en el video). */
  pausaResultado: Number(process.env.VOZ_PAUSA ?? 1200),
};
