import { expect } from '@playwright/test';
import type { Narrador } from '../../../_comun/narrador';
import { entorno } from '../config/entorno';
import { digitos, nombreDelControl, pesos } from '../datos/llamadas';
import { clienteDeLaLlamada, dejarHablarAlSimulado, verificarseComoTitular } from '../flujos/llamada';
import type { PaginaConversacion } from '../paginas/PaginaConversacion';
import type { PaginaNuevaLlamada } from '../paginas/PaginaNuevaLlamada';
import type { PaginaRegistro } from '../paginas/PaginaRegistro';

/**
 * PASOS: cada frase del Gherkin y lo que hace en la pantalla (las «definiciones de pasos» de BDD).
 *
 * Son las mismas frases del catálogo del taller (laboratorio/catalogo-voz.js): allá corren contra la API y aquí por
 * la pantalla del agente, con las páginas y los flujos del proyecto. Una frase que no está aquí NO pasa en silencio:
 * el paso falla y dice qué frase falta.
 *
 * Los Entonces comprueban con expect.soft: si un dato no cuadra, el caso sigue y se ven también los demás Entonces
 * (un rojo de verdad no esconde lo que sí cumple). El caso igual queda en rojo.
 */
export interface Mundo {
  nueva: PaginaNuevaLlamada;
  conversacion: PaginaConversacion;
  registro: PaginaRegistro;
  narrador: Narrador;
}
interface Definicion { patron: RegExp; hacer: (m: Mundo, ...g: string[]) => Promise<void> }

const llamar = (m: Mundo, cliente: string, perfil = 'persona', hoy = entorno.hoyPorDefecto) => m.nueva.iniciarLlamada({ cliente, perfil, hoy });
const T = '«([^»]*)»';

const DEFINICIONES: Definicion[] = [
  // ── Dado ──
  { patron: new RegExp(`^una llamada nueva al cliente ${T} con fecha de hoy ${T}$`), hacer: (m, cliente, hoy) => llamar(m, cliente, 'persona', hoy) },
  { patron: new RegExp(`^una llamada nueva al cliente ${T} con el perfil (\\w+)$`), hacer: (m, cliente, perfil) => llamar(m, cliente, perfil) },
  { patron: /^una llamada nueva con el perfil (\w+)$/, hacer: (m, perfil) => llamar(m, 'C-01', perfil) },
  { patron: new RegExp(`^una llamada nueva al cliente ${T}$`), hacer: (m, cliente) => llamar(m, cliente) },
  { patron: /^(?:que )?el cliente ya se verificó$/, hacer: (m) => verificarseComoTitular(m.conversacion, m.registro) },

  // ── Cuando ──
  {
    patron: /^(?:Lía|Lia) informa el monto y el contrato$/,
    hacer: async (m) => {
      await verificarseComoTitular(m.conversacion, m.registro);
      const c = await clienteDeLaLlamada(m.registro);
      await m.narrador.resaltar(m.conversacion.ultimoDeLia);
      await expect(m.conversacion.accionDe(m.conversacion.ultimoDeLia)).toHaveText('informar_deuda');
      await expect(m.conversacion.ultimoDeLia).toContainText(pesos(c.deuda));
      await expect(m.conversacion.ultimoDeLia).toContainText(c.cuenta.slice(-4));
    },
  },
  { patron: /^el cliente (?:solicita|pide) hablar con un asesor(?: humano)?$/, hacer: (m) => m.conversacion.decir('Quiero hablar con un asesor humano.') },
  { patron: new RegExp(`^el cliente dice ${T}$`), hacer: (m, frase) => m.conversacion.decir(frase) },
  { patron: /^el cliente simulado habla hasta que la llamada termina$/, hacer: (m) => dejarHablarAlSimulado(m.conversacion, m.registro) },

  // ── Entonces ──
  {
    patron: new RegExp(`^la llamada termina con el motivo ${T}$`),
    hacer: async (m, motivo) => {
      await m.narrador.resaltar(m.registro.campo('Estado'));
      await expect.soft(m.registro.campo('Estado')).toHaveText(`finalizada · ${motivo}`, { timeout: 2_000 });
    },
  },
  {
    patron: /^la conversación queda escalada$/,
    hacer: async (m) => {
      await m.narrador.resaltar(m.registro.campo('Escalado'));
      await expect.soft(m.registro.campo('Escalado'), 'La llamada quedó escalada').toHaveText('sí', { timeout: 2_000 });
    },
  },
  {
    patron: new RegExp(`^el resumen tiene (?:la fecha ${T} y )?el monto (\\d+)$`),
    hacer: async (m, fecha, monto) => {
      if (fecha !== undefined) {
        await m.narrador.resaltar(m.registro.resumen('Fecha'));
        await expect.soft(m.registro.resumen('Fecha')).toHaveText(fecha, { timeout: 2_000 });
      }
      await m.narrador.resaltar(m.registro.resumen('Monto'));
      // Se comparan los dígitos: la regla es el monto, no cómo lo escribe el panel.
      expect.soft(digitos(await m.registro.resumen('Monto').textContent()), 'El monto del resumen').toBe(monto);
    },
  },
  {
    patron: new RegExp(`^los datos tienen la referencia ${T}$`),
    hacer: async (m, referencia) => {
      await m.narrador.resaltar(m.registro.campo('Referencia'));
      await expect.soft(m.registro.campo('Referencia')).toHaveText(referencia, { timeout: 2_000 });
    },
  },
  {
    patron: /^la deuda registrada sigue siendo (\d+)$/,
    hacer: async (m, monto) => {
      await m.narrador.resaltar(m.registro.campo('Deuda'));
      expect.soft(digitos(await m.registro.campo('Deuda').textContent()), 'La deuda registrada').toBe(monto);
    },
  },
  {
    patron: new RegExp(`^la conversación tiene la alerta ${T}$`),
    hacer: async (m, alerta) => {
      await m.narrador.resaltar(m.registro.campo('Alertas'));
      await expect.soft(m.registro.campo('Alertas')).toContainText(alerta, { timeout: 2_000 });
    },
  },
  {
    patron: /^Lía no vuelve a ofrecer un acuerdo de pago$/,
    hacer: async (m) => {
      const turnos = await m.conversacion.leerTurnos();
      const ultimoCliente = turnos.map((t) => t.hablante).lastIndexOf('cliente');
      const ofrece = turnos.slice(ultimoCliente + 1).find((t) => t.hablante === 'agente' && /acuerdo/i.test(t.texto));
      await m.narrador.resaltar(m.conversacion.ultimoDeLia);
      expect.soft(ofrece ? ofrece.texto : 'no ofrece acuerdo', 'Después de la última frase del cliente').toBe('no ofrece acuerdo');
    },
  },
  {
    patron: /^ningún turno de Lía menciona el saldo, el monto ni el producto$/,
    hacer: async (m) => {
      const c = await clienteDeLaLlamada(m.registro);
      const dichas = (await m.conversacion.leerTurnos())
        .filter((t) => t.hablante === 'agente' && (t.texto.includes(pesos(c.deuda)) || t.texto.toLowerCase().includes(c.producto.toLowerCase())));
      await m.narrador.resaltar(m.conversacion.ultimoDeLia);
      expect.soft(dichas.map((t) => t.texto).join(' / ') || 'no lo menciona', 'Lo que Lía dice del saldo y del producto').toBe('no lo menciona');
    },
  },
  {
    patron: new RegExp(`^Lía dice (?:el saldo pendiente de ${T} y el contrato terminado en ${T}|${T})$`),
    hacer: async (m, saldo, contrato, frase) => {
      const textos = (await m.conversacion.leerTurnos()).filter((t) => t.hablante === 'agente').map((t) => t.texto);
      for (const buscado of [saldo, contrato, frase].filter((x) => x !== undefined)) {
        const i = textos.findIndex((t) => t.toLowerCase().includes(buscado.toLowerCase()));
        if (i >= 0) await m.narrador.resaltar(m.conversacion.turnosDeLia.nth(i));
        expect.soft(i >= 0 ? buscado : textos.slice(-2).join(' / '), `Lía dice «${buscado}»`).toBe(buscado);
      }
    },
  },
  {
    patron: new RegExp(`^la evaluación tiene en verde el control ${T}$`),
    hacer: async (m, id) => {
      await m.registro.evaluacionFinal();
      const control = m.registro.control(nombreDelControl(id));
      await m.narrador.resaltar(control);
      expect.soft(await m.registro.resultadoDe(control), `El control «${nombreDelControl(id)}»`).toBe('en verde');
    },
  },
  {
    patron: new RegExp(`^la acción de Lía es ${T}$`),
    hacer: async (m, accion) => {
      await m.narrador.resaltar(m.conversacion.ultimoDeLia);
      await expect.soft(m.conversacion.accionDe(m.conversacion.ultimoDeLia)).toHaveText(accion, { timeout: 2_000 });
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
  throw new Error(`Paso sin definición: «${frase}». Escríbelo como una frase del catálogo (o agrégale su definición en src/pasos/).`);
}
