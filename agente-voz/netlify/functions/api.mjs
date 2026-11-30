// La función publicada de Netlify: toda la API del demo (/api/*). La lógica está en adaptadores/netlify.js.
import { getStore } from '@netlify/blobs';
// La lógica usa require('@anthropic-ai/sdk') dentro de servidor/ia.js. Netlify empaca las librerías que ve importadas aquí:
// sin esta línea el SDK de Claude queda fuera del paquete y TODA la API responde 502 («Cannot find module»).
import '@anthropic-ai/sdk';
import adaptador from '../../adaptadores/netlify.js';

const manejar = adaptador.crearManejadorNetlify({ getStore, env: process.env });

export default manejar;

export const config = { path: ['/api', '/api/*'] };
