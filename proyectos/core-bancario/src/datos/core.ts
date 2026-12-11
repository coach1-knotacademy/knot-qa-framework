/**
 * DATOS: los usuarios de práctica y cómo se traducen los datos del Gherkin a lo que muestra el core.
 * Los valores salen del .feature; aquí solo se decide su forma.
 */

/** Los usuarios del Gherkin y su usuario en el core de práctica. */
const USUARIOS: Record<string, string> = { Marta: 'marta' };

export function usuarioDe(nombre: string): string {
  const u = USUARIOS[nombre];
  if (!u) throw new Error(`«${nombre}» no es un usuario de práctica del core. Los que hay: ${Object.keys(USUARIOS).join(', ')}`);
  return u;
}

export interface Ingreso { usuario: string; filial: string; oficina: string; rol: string }

/** «… Marta … la filial "FILIAL CENTRO", la oficina "OFICINA PRINCIPAL" y el rol "…"»: los datos salen de la misma línea del Gherkin. */
export function ingresoDe(linea: string): Ingreso {
  const m = linea.match(/(\p{Lu}\p{Ll}+) (?:inicia sesión|ingresó al core) con la filial "([^"]+)", la oficina "([^"]+)" y el rol "([^"]+)"/u);
  if (!m) throw new Error(`No se reconocen los datos de ingreso en: ${linea}`);
  return { usuario: usuarioDe(m[1]), filial: m[2], oficina: m[3], rol: m[4] };
}

/** «1500.00», como lo escribe el Gherkin → «1.500,00», como lo muestra el core. */
export function comoLoMuestraElCore(monto: string): string {
  const [entero, dec] = Number(monto).toFixed(2).split('.');
  return entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
}
