/**
 * CAPA DE DATOS: las cuentas de prueba, con nombre de negocio. YA ESTÁ COMPLETO.
 *
 * La app de práctica NO tiene servidor: acepta cualquier correo con forma de correo y cualquier
 * clave de 8 caracteres o más. Por eso estos datos son inventados y no son de nadie.
 * En un proyecto real la clave NO va aquí: sale de la capa config (una variable o la bóveda del equipo).
 */
export interface Credenciales {
  correo: string;
  clave: string;
}

export interface Registro extends Credenciales {
  /** Lo que se escribe en «Confirm password». */
  repetirClave: string;
}

export const cuentas = {
  /** Correo válido y clave de EXACTAMENTE 8 caracteres: el valor límite que sí debe entrar. */
  valida: { correo: 'cliente@ejemplo.com', clave: '12345678' },
  /** Correo sin arroba: la app lo debe rechazar antes de intentar entrar. */
  correoSinArroba: { correo: 'cliente.ejemplo.com', clave: '12345678' },
} satisfies Record<string, Credenciales>;

export const registros = {
  /** La repetición de la clave no coincide. */
  clavesDistintas: { correo: 'cliente@ejemplo.com', clave: '12345678', repetirClave: '87654321' },
} satisfies Record<string, Registro>;
