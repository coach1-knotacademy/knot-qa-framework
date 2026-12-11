/**
 * DATOS (Factory de la S5): el estado de partida de cada escenario. Los nombres son de los casos del equipo;
 * todo es inventado. Cada fábrica devuelve lo que la app recibe en FondosDemo.preparar(...).
 */
export type TipoFondo = 'Digital' | 'Crecer';
export interface FondoInicial { tipo: TipoFondo; importeInicial?: number; saldo?: number; permanencia?: number; aporteMensual?: number }
export type Estado = Record<string, { listaRestrictiva?: boolean; fondos?: FondoInicial[] }>;

export const clientes = {
  lauraSinFondo: (): Estado => ({ laura: { fondos: [] } }),
  pedroEnListaRestrictiva: (): Estado => ({ pedro: { listaRestrictiva: true } }),
  camilaConUnFondo: (): Estado => ({ camila: { fondos: [{ tipo: 'Digital', importeInicial: 1_000_000 }] } }),
  conFondoNuevo: (quien: string, tipo: TipoFondo, importeInicial: number): Estado => ({ [quien]: { fondos: [{ tipo, importeInicial }] } }),
  conFondoParaRetiro: (quien: string, tipo: TipoFondo, saldo: number, permanencia: number, aporteMensual = 0): Estado =>
    ({ [quien]: { fondos: [{ tipo, saldo, importeInicial: saldo, permanencia, aporteMensual }] } }),
};

/** «$7.293.269» → 7293269 */
export const aNumero = (pesos: string): number => Number(pesos.replace(/[^\d]/g, ''));
