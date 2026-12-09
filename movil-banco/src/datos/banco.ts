/**
 * CAPA DE DATOS: los datos de práctica del Banco Demo (ficticios). Las pruebas los toman de aquí:
 * si un dato cambia, se cambia en un solo lugar.
 * Las reglas y los supuestos están en README.md («Las reglas de las llaves»).
 */
export const CLIENTA = {
  usuario: 'ana',
  clave: 'Clave123',
  nombre: 'Ana Pérez',
  // Sus datos registrados en el banco: solo con estos se crean sus llaves de documento, celular y correo.
  documento: '1012345678',
  celular: '3104567890',
  correo: 'ana.perez@correo.demo',
} as const;

/** Las opciones de cuenta, tal como las muestra la lista. */
export const CUENTAS = {
  ahorros: 'Ahorros · 1000000001',
  corriente: 'Corriente · 1000000002',
} as const;

/** Saldos con los que empieza cada sesión. */
export const SALDO_INICIAL = { ahorros: 1_500_000, corriente: 250_000 } as const;

/** Llaves de OTRAS personas (ficticias) que ya existen en el directorio. */
export const LLAVES_DE_OTROS = {
  carlos: { llave: '3001234567', nombre: 'Carlos R*** M***', entidad: 'Banco Aliado' },
  tienda: { llave: '@TIENDA2024', nombre: 'Tienda La E***', entidad: 'Banco Aliado' },
  maria: { llave: '1020304050', nombre: 'María T*** L***', entidad: 'Cooperativa Demo' },
  luis: { llave: 'luis.gomez@correo.demo', nombre: 'Luis G***', entidad: 'Banco Demo' },
} as const;

/** El reloj de pruebas arranca siempre el martes 1 de diciembre de 2026 a las 10:00 a. m. */
export const HOY_DEL_RELOJ = '2026-12-01';

/** $1.234.567 → 1234567 (para comparar montos que la pantalla muestra con formato). */
export const aNumero = (texto: string): number => Number(texto.replace(/[^\d]/g, ''));
/** 1234567 → «$1.234.567», como lo muestra la app. */
export const pesos = (n: number): string => '$' + n.toLocaleString('es-CO');
/** 4x1000 del Banco Demo: 4 pesos por cada 1.000, redondeado. */
export const gmf = (monto: number): number => Math.round((monto * 4) / 1000);
