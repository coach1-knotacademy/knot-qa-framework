/**
 * CAPA DE DATOS: la tabla «Ejemplos» del @CP-415 (especificaciones/reto.feature), escrita en TypeScript.
 * YA ESTÁ COMPLETO. Es la misma tabla, fila por fila: si cambias una, cambia la otra.
 *
 * Hito 5: la prueba del @CP-415 recorre esta lista y crea UNA prueba por fila (ver RETO.md).
 */
import type { Credenciales } from './cuentas';

export interface FilaDeValidacion extends Credenciales {
  /** El nombre corto de la fila: sale en el título de la prueba y en la carpeta de evidencias. */
  caso: string;
  /** Los mensajes de validación que deben verse, en el orden de la pantalla (de arriba abajo). */
  mensajes: string[];
}

export const validacionesDelLogin: FilaDeValidacion[] = [
  { caso: 'clave de 7 caracteres', correo: 'cliente@ejemplo.com', clave: '1234567', mensajes: ['Please enter at least 8 characters'] },
  { caso: 'correo sin dominio', correo: 'cliente@ejemplo', clave: '12345678', mensajes: ['Please enter a valid email address'] },
  { caso: 'correo vacio', correo: '', clave: '12345678', mensajes: ['Please enter a valid email address'] },
  { caso: 'todo vacio', correo: '', clave: '', mensajes: ['Please enter a valid email address', 'Please enter at least 8 characters'] },
];
