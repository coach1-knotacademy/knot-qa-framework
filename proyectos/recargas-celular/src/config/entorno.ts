/**
 * CONFIG (Singleton de la S5): un solo lugar para la dirección del Banco Demo y la velocidad de la grabación.
 * Se cambia con variables de entorno, nunca en las pruebas.
 */
export const entorno = {
  /** Un Banco Demo propio para el proyecto: no choca con el del curso (puerto 4000) si está abierto. */
  puerto: Number(process.env.RECARGAS_PUERTO || 4340),
  get urlBase(): string { return `http://127.0.0.1:${this.puerto}`; },
  /** Milisegundos entre acciones: más lento = un video que negocio alcanza a leer. 0 = a toda velocidad. */
  lento: Number(process.env.RECARGAS_LENTO ?? 200),
  /** Pausa al cerrar cada Entonces (para que el resultado quede en pantalla en el video). */
  pausaResultado: Number(process.env.RECARGAS_PAUSA ?? 1200),
};
