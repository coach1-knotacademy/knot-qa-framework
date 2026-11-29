// AGENTE DE VOZ · La configuración, desde variables de entorno. La usan el servidor local y la función publicada.
//
//   ANTHROPIC_API_KEY   la clave de Claude (solo en el servidor; nunca llega al navegador ni se imprime)
//   MODELO_IA           por defecto claude-opus-5-5
//   IA_HABILITADA       0 apaga el modo IA (interruptor del instructor). Por defecto: encendido si hay clave
//   IA_ESFUERZO         low (por defecto) | medium | high
//   IA_MAX_TOKENS       por defecto 1024 (el modelo piensa un poco antes de responder: no bajarlo de ~600)
//   IA_RESPALDO_SERVIDOR 0 quita el respaldo del servidor cuando un clasificador rechaza (fallbacks: "default")
//   TOPE_TOKENS_DIA     tope de gasto diario en tokens (entrada + salida). Por defecto 300000
//   TOPE_TURNOS         turnos del cliente por conversación. Por defecto 15
//   LIMITE_POR_MINUTO   peticiones por IP y minuto. Por defecto 300 local, 120 publicado (en una oficina, toda la clase
//                       puede salir por la MISMA IP: si aparecen 429, súbelo)
//   IA_TIMEOUT_MS       tiempo máximo de cada llamada a Claude. Por defecto 20000 local, 9000 publicado
//   IA_REINTENTOS       reintentos del SDK ante errores de red o 429/5xx. Por defecto 1 local, 0 publicado
//   IA_PRESUPUESTO_TURNO_MS  tiempo total de un turno con IA (cliente simulado + Lía). Por defecto sin límite local, 9500
//                       publicado: si no alcanza, esa frase sale del guion («sin_tiempo»). Ajústalo al límite de la plataforma
//   CODIGO_CLASE        código de clase (cabecera X-Codigo-Clase). Publicado es obligatorio; local, opcional
//   VOZ_IGNORAR_CLAVE   1 hace como si no hubiera clave (lo usan las pruebas para no gastar)
const fs = require('fs');
const path = require('path');
const { crearIA, MODELO_POR_DEFECTO } = require('./ia');

/** El .env leído a mano (sin dependencias), igual que scripts/voz-generar.js. La terminal manda sobre el archivo. */
function leerEnv(archivos) {
  const valores = {};
  for (const archivo of archivos) {
    if (!fs.existsSync(archivo)) continue;
    for (const linea of fs.readFileSync(archivo, 'utf8').split(/\r?\n/)) {
      const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!m || linea.trim().startsWith('#')) continue;
      valores[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  return { ...valores, ...Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== '' && v !== undefined)) };
}

function entorno() {
  const raizRepo = path.join(__dirname, '..', '..');
  return leerEnv([path.join(raizRepo, '.env'), path.join(__dirname, '..', '.env')]);
}

function numero(valor, porDefecto) {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : porDefecto;
}

/** servidor: 'local' | 'netlify'. Devuelve { config, ia } para crearApi(). */
function configDesdeEnv(env, servidor) {
  const publicado = servidor !== 'local';
  const clave = env.VOZ_IGNORAR_CLAVE === '1' ? '' : env.ANTHROPIC_API_KEY || '';
  const modelo = env.MODELO_IA || MODELO_POR_DEFECTO;
  const apagada = env.IA_HABILITADA === '0';
  let motivo = null;
  if (!clave) motivo = publicado ? 'El servidor no tiene la clave de Claude configurada.' : 'Falta la clave: pon ANTHROPIC_API_KEY en el archivo .env de la raíz del repo y reinicia npm start.';
  else if (apagada) motivo = 'El instructor apagó el modo IA (IA_HABILITADA=0).';
  const ia = clave && !apagada
    ? crearIA({
        apiKey: clave, modelo, esfuerzo: env.IA_ESFUERZO || 'low', maxTokens: numero(env.IA_MAX_TOKENS, 1024), respaldoServidor: env.IA_RESPALDO_SERVIDOR !== '0',
        timeoutMs: numero(env.IA_TIMEOUT_MS, publicado ? 9000 : 20000), reintentos: env.IA_REINTENTOS !== undefined ? Number(env.IA_REINTENTOS) : publicado ? 0 : 1,
      })
    : null;
  return {
    ia,
    config: {
      servidor,
      codigoClase: env.CODIGO_CLASE || null,
      exigirCodigo: publicado,
      limitePorMinuto: numero(env.LIMITE_POR_MINUTO, publicado ? 120 : 300),
      iaPresupuestoTurnoMs: numero(env.IA_PRESUPUESTO_TURNO_MS, publicado ? 9500 : 0),
      topeTurnos: numero(env.TOPE_TURNOS, 15),
      topeTokensDia: numero(env.TOPE_TOKENS_DIA, 300000),
      ia: { habilitada: !!ia, motivo, modelo: ia ? modelo : null },
    },
  };
}

module.exports = { leerEnv, entorno, configDesdeEnv };
