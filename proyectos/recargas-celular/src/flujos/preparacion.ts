/**
 * FLUJOS: lo que deja listo el «Dado» sin pasar por la pantalla. Es la regla del curso: la precondición va por API
 * (rápida y estable) y lo que se prueba va por la pantalla, como lo haría el cliente.
 *
 * Usa las capas del framework del curso (src/ de la raíz): el mismo ClienteBanco y el mismo abrirConSesion de la S3.
 */
import type { Page } from '@playwright/test';
import { ClienteBanco } from '../../../../src/api/ClienteBanco';
import { usuarios } from '../../../../src/datos/usuarios';
import { abrirConSesion } from '../../../../src/flujos/sesion';

/** Las recargas que deja hechas «hoy ya recargó»: de a $50.000, que es lo máximo sin código de seguridad. */
const RECARGA_SIN_CODIGO = 50_000;

/** Los clientes de las frases («Ana») y su usuario de práctica. */
export function usuarioDe(nombre: string) {
  const usuario = (usuarios as Record<string, (typeof usuarios)['ana']>)[nombre.toLowerCase()];
  if (!usuario) throw new Error(`No hay un usuario de práctica que se llame «${nombre}» (hay: Ana y Luis)`);
  return usuario;
}

/** Inicia sesión por API y deja el token en el navegador: la siguiente pantalla que se abra ya tiene la sesión. */
export async function sesionAbierta(page: Page, cliente: ClienteBanco, nombre: string): Promise<void> {
  await abrirConSesion(page, cliente, usuarioDe(nombre));
}

/**
 * «Hoy ya recargó $200.000»: recargas por API EN LA MISMA SESIÓN que usa el navegador (el banco suma lo recargado
 * por sesión). Cada una debe salir con comprobante; si no, el Dado falla y dice cuál no pasó.
 */
export async function dejarRecargado(cliente: ClienteBanco, total: number): Promise<void> {
  for (let hecho = 0; hecho < total; hecho += RECARGA_SIN_CODIGO) {
    const monto = Math.min(RECARGA_SIN_CODIGO, total - hecho);
    const r = await cliente.recargar({ operador: 'Claro', numero: '3001234567', monto });
    if (r.estado !== 201) throw new Error(`No se pudo dejar hecho «hoy ya recargó»: la recarga de $${monto} respondió ${r.estado} ${r.datos.error ?? ''}`);
  }
}
