import { expect, type Locator, type Page } from '@playwright/test';
import type { Narrador } from '../../../_comun/narrador';
import type { ClienteBanco } from '../../../../src/api/ClienteBanco';
import type { PaginaInicio } from '../../../../src/paginas/PaginaInicio';
import type { PaginaRecargas } from '../../../../src/paginas/PaginaRecargas';
import type { PaginaTransferir } from '../../../../src/paginas/PaginaTransferir';
import { operadores, type Operador } from '../../../../src/datos/fabricaDeRecargas';
import { dejarRecargado, sesionAbierta, usuarioDe } from '../flujos/preparacion';

/**
 * PASOS: cada frase del Gherkin y lo que hace en la pantalla (las «definiciones de pasos» de BDD).
 *
 * Son las frases del catálogo del taller (laboratorio/catalogo-pasos.js): allá corren contra la API del Banco Demo y
 * aquí por sus pantallas, con las páginas del framework del curso. Una frase que no está aquí NO pasa en silencio:
 * el paso falla y dice qué frase falta.
 *
 * Los Entonces comprueban con expect.soft: si un dato no cuadra, el caso sigue y se ven también los demás Entonces
 * (por ejemplo, si no salió el comprobante, igual se mira el saldo). El caso igual queda en rojo.
 */
export interface Mundo {
  page: Page;
  cliente: ClienteBanco;
  inicio: PaginaInicio;
  recargas: PaginaRecargas;
  transferir: PaginaTransferir;
  narrador: Narrador;
}
interface Definicion { patron: RegExp; hacer: (m: Mundo, ...g: string[]) => Promise<void> }

const T = '«([^»]*)»';
const DINERO = '\\$([\\d.]+)';
/** «$1.500.000» → 1500000 */
const pesos = (texto: string) => Number(texto.replace(/\D/g, ''));
/** 1490000 → «$1.490.000», como lo escribe el banco: así el rojo dice «Esperado: $1.500.000 · Obtenido: $1.490.000». */
const enPesos = (n: number) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/** Un código que el banco nunca envía (los suyos van de 100000 a 999999). */
const CODIGO_EQUIVOCADO = '000000';

/** Lo que ve el cliente después de pulsar: el comprobante, un mensaje de error o el campo del código. */
async function esperarRespuesta(m: Mundo, ...posibles: Locator[]): Promise<void> {
  // Solo lo VISIBLE: el campo del código existe (oculto) desde que carga la pantalla.
  await posibles.reduce((a, b) => a.or(b)).filter({ visible: true }).first().waitFor();
}

/** El texto del comprobante o del mensaje que quedó en pantalla (para comparar y para que el rojo diga qué salió). */
async function loQueSeVe(m: Mundo, pantalla: PaginaRecargas | PaginaTransferir): Promise<{ texto: string; donde: Locator }> {
  for (const donde of [pantalla.comprobante, pantalla.mensajeDeError]) {
    if (await donde.isVisible()) return { texto: (await donde.innerText()).trim(), donde };
  }
  return { texto: '(no salió ni comprobante ni mensaje)', donde: m.page.locator('main') };
}
const pantallaActual = (m: Mundo) => (new URL(m.page.url()).pathname === m.transferir.ruta ? m.transferir : m.recargas);

const DEFINICIONES: Definicion[] = [
  // ── Dado ──
  {
    patron: new RegExp(`^que (\\w+) tiene la sesión abierta y ${DINERO} en (Ahorros|Corriente)$`),
    hacer: async (m, nombre, monto, cuenta) => {
      await sesionAbierta(m.page, m.cliente, nombre);
      await m.inicio.abrir();
      await expect(m.inicio.nombreDelCliente).toHaveText(usuarioDe(nombre).nombre);
      await m.narrador.resaltar(m.page.getByRole('row').filter({ hasText: cuenta }));
      // Es la precondición: si el saldo de partida no es ese, el caso no tiene sentido (por eso no es soft).
      expect(pesos(await m.inicio.saldoDe(cuenta)), `El saldo de ${cuenta} al empezar`).toBe(pesos(monto));
    },
  },
  {
    patron: new RegExp(`^que (\\w+) tiene la sesión abierta y hoy ya recargó ${DINERO}$`),
    hacer: async (m, nombre, total) => {
      await sesionAbierta(m.page, m.cliente, nombre);
      await dejarRecargado(m.cliente, pesos(total));
      await m.inicio.abrir();
      await m.narrador.resaltar(m.page.getByRole('row').filter({ hasText: 'Ahorros' }));
    },
  },

  // ── Cuando ──
  {
    // Los operadores son los de la lista de la pantalla (los mismos de la fábrica de recargas del curso).
    patron: new RegExp(`^recarga ${DINERO} a un celular (${operadores.join('|')}) (\\d+)$`),
    hacer: async (m, monto, operador, numero) => {
      await m.recargas.abrir();
      await m.recargas.recargar({ operador: operador as Operador, numero, monto: pesos(monto) });
      await esperarRespuesta(m, m.recargas.comprobante, m.recargas.mensajeDeError, m.recargas.campoCodigo);
    },
  },
  {
    patron: /^confirma con el código que le llegó por SMS$/,
    hacer: async (m) => {
      const codigo = await m.cliente.leerCodigo(usuarioDe('Ana').usuario);
      await m.recargas.confirmar(codigo);
      await esperarRespuesta(m, m.recargas.comprobante, m.recargas.mensajeDeError);
    },
  },
  {
    patron: /^confirma con un código equivocado$/,
    hacer: async (m) => {
      await m.recargas.confirmar(CODIGO_EQUIVOCADO);
      await esperarRespuesta(m, m.recargas.comprobante, m.recargas.mensajeDeError);
    },
  },
  {
    patron: new RegExp(`^transfiere ${DINERO} a la cuenta (\\d+)$`),
    hacer: async (m, monto, destino) => {
      await m.transferir.abrir();
      await m.transferir.transferir({ destino, monto: pesos(monto) });
      await esperarRespuesta(m, m.transferir.comprobante, m.transferir.mensajeDeError);
    },
  },

  // ── Entonces ──
  {
    patron: new RegExp(`^ve el comprobante(?: ${T})?(?: con ${T})?$`),
    hacer: async (m, titulo, dato) => {
      const visto = await loQueSeVe(m, pantallaActual(m));
      await m.narrador.resaltar(visto.donde);
      for (const buscado of [titulo, dato].filter((x) => x !== undefined)) {
        expect.soft(visto.texto, `El comprobante tiene «${buscado}»`).toContain(buscado);
      }
    },
  },
  {
    patron: new RegExp(`^ve el mensaje ${T}$`),
    hacer: async (m, mensaje) => {
      const visto = await loQueSeVe(m, pantallaActual(m));
      await m.narrador.resaltar(visto.donde);
      expect.soft(visto.texto, 'El mensaje que ve el cliente').toBe(mensaje);
    },
  },
  {
    patron: new RegExp(`^el banco le pide el ${T}$`),
    hacer: async (m, campo) => {
      const pedido = m.page.getByLabel(campo);
      await m.narrador.resaltar(pedido);
      await expect.soft(pedido, `El banco pide «${campo}»`).toBeVisible({ timeout: 2_000 });
    },
  },
  {
    // Se lee en «Mis cuentas», recién cargada: la pantalla de recargas repinta su saldo un instante DESPUÉS del
    // mensaje, y leerla ahí podría dar el saldo de antes (y un verde que no es).
    patron: new RegExp(`^su saldo de (Ahorros|Corriente) (?:queda|sigue) en ${DINERO}$`),
    hacer: async (m, cuenta, monto) => {
      await m.inicio.abrir();
      const saldo = await m.inicio.saldoDe(cuenta);
      await m.narrador.resaltar(m.page.getByRole('row').filter({ hasText: cuenta }));
      // Se comparan los montos (no el texto), escritos en pesos para que negocio lea el rojo tal cual.
      expect.soft(enPesos(pesos(saldo)), `El saldo de ${cuenta}`).toBe(enPesos(pesos(monto)));
    },
  },
];

/** Ejecuta una línea del Gherkin (con su palabra clave). Si la frase no tiene definición, el paso falla y lo dice. */
export async function ejecutarLinea(m: Mundo, linea: string): Promise<void> {
  const frase = linea.replace(/^(Dado|Cuando|Entonces|Y|Pero)\s+/, '');
  for (const d of DEFINICIONES) {
    const g = frase.match(d.patron);
    if (g) return d.hacer(m, ...g.slice(1));
  }
  throw new Error(`Paso sin definición: «${frase}». Escríbelo como una frase del catálogo del taller (o agrégale su definición en src/pasos/).`);
}
