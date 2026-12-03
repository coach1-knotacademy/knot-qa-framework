// La función publicada del TALLER del proyecto final (otro camino en el mismo sitio del demo de voz: /taller/api/*).
// La lógica está en taller-servidor/servidor.js (en la raíz del repo): aquí solo se le pasa la tienda de Blobs y el SDK de Claude.
// Variables (Site configuration → Environment variables, nunca en el repo): TALLER_SECRETO, TALLER_CLAVES, TALLER_VETADOS,
// TALLER_TOKEN_CI y ANTHROPIC_API_KEY (la misma del demo de voz). Ver docs/taller.md.
import { getStore } from '@netlify/blobs';
import Anthropic from '@anthropic-ai/sdk';
import servidor from '../../../taller-servidor/servidor.js';

let manejar = null;

export default async (request) => {
  if (!manejar) manejar = servidor.crearManejadorTaller({ store: getStore({ name: 'taller', consistency: 'strong' }), env: process.env, Anthropic });
  return manejar(request);
};

export const config = { path: ['/taller/api', '/taller/api/*'] };
