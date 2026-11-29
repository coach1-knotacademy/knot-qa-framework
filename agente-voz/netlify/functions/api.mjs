// La función publicada de Netlify: toda la API del demo (/api/*). La lógica está en adaptadores/netlify.js.
import { getStore } from '@netlify/blobs';
import adaptador from '../../adaptadores/netlify.js';

const manejar = adaptador.crearManejadorNetlify({ getStore, env: process.env });

export default manejar;

export const config = { path: ['/api', '/api/*'] };
