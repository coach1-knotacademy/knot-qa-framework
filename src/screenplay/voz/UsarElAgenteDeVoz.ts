/**
 * SCREENPLAY sobre el canal de voz (kit de voz).
 *
 * La HABILIDAD guarda un "Transcriptor": algo que convierte el audio de una llamada en texto (STT).
 *   - TranscriptorDeArchivo: lee voz/transcripciones.json. Es el de clase: sin red, sin clave, siempre igual.
 *   - TranscriptorDeCarpeta: lee TUS transcripciones en .txt («Agente: …» / «Cliente: …»), de la carpeta VOZ_DATOS.
 *   - TranscriptorElevenLabs: manda el audio a ElevenLabs (Scribe). Solo si hay clave y lo pides.
 * Es la D de SOLID, como la Billetera de la S5: la tarea no sabe cuál le pasaron, solo lo usa.
 * Quién decide cuál se arma es UsarElAgenteDeVoz.segunElEntorno() (una fábrica: el Factory del curso).
 * En tu trabajo, con la herramienta de STT de tu equipo, solo escribes otro Transcriptor.
 */
import * as fs from 'fs';
import * as path from 'path';
import { Hablante, Transcripcion, Turno } from '../../voz/oraculo';
import { CARPETA_VOZ, datosPropios, guion, leerTexto } from '../../voz/guiones';

export interface Transcriptor {
  /** El nombre que va al reporte: con qué motor se transcribió. */
  readonly motor: string;
  transcribir(llamada: string): Promise<Transcripcion>;
}

/** Lee las transcripciones ya hechas (las deja `npm run voz:generar`). Para clase: sin red. */
export class TranscriptorDeArchivo implements Transcriptor {
  readonly motor: string;
  private readonly llamadas: Record<string, { texto: string; turnos: Turno[] }>;

  constructor(archivo = path.join(CARPETA_VOZ, 'transcripciones.json')) {
    if (!fs.existsSync(archivo)) throw new Error(`No existe ${archivo}. Genéralo con: npm run voz:generar`);
    const datos = JSON.parse(leerTexto(archivo));
    this.motor = `archivo (${datos.motor}, ${datos.fecha})`;
    this.llamadas = datos.llamadas;
  }

  async transcribir(llamada: string): Promise<Transcripcion> {
    const t = this.llamadas[llamada];
    if (!t) throw new Error(`La llamada ${llamada} no está en transcripciones.json. Corre: npm run voz:generar`);
    return { llamada, motor: this.motor, texto: t.texto, turnos: t.turnos };
  }
}

/** Cómo puede venir marcado cada hablante en un .txt. Se compara sin tildes y sin mayúsculas. */
const ETIQUETAS: Record<string, Hablante> = {
  agente: 'agente', asistente: 'agente', bot: 'agente', lia: 'agente', ia: 'agente', ivr: 'agente',
  cliente: 'cliente', usuario: 'cliente', titular: 'cliente', deudor: 'cliente', persona: 'cliente',
};

/**
 * «Agente: Buenos días…» → { hablante: 'agente', texto: 'Buenos días…' }.
 * Una línea sin etiqueta sigue el turno anterior; las líneas vacías y las que empiezan por # se ignoran.
 */
export function turnosDesdeTexto(texto: string): Turno[] {
  const turnos: Turno[] = [];
  for (const cruda of texto.split(/\r?\n/)) {
    const linea = cruda.trim();
    if (!linea || linea.startsWith('#')) continue;
    const m = linea.match(/^\[?([^\]:]{1,20})\]?\s*:\s*(.*)$/);
    const etiqueta = m ? m[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() : '';
    const hablante = m ? ETIQUETAS[etiqueta] : undefined;
    if (hablante) turnos.push({ hablante, texto: m![2].trim() });
    else if (turnos.length) turnos[turnos.length - 1].texto += ` ${linea}`;
    else turnos.push({ hablante: 'desconocido', texto: linea });
  }
  return turnos.filter((t) => t.texto);
}

/**
 * Lee TUS transcripciones: un .txt por llamada, en <VOZ_DATOS>/transcripciones/<id>.txt.
 * Es lo que exporta casi cualquier plataforma de voz (o lo que copias de ella), sin red y sin claves.
 */
export class TranscriptorDeCarpeta implements Transcriptor {
  readonly motor = 'tus transcripciones (.txt)';

  constructor(readonly carpeta = path.join(CARPETA_VOZ, 'transcripciones')) {
    if (!fs.existsSync(carpeta)) throw new Error(`No existe la carpeta ${carpeta}: ahí va un .txt por llamada (por ejemplo LL-001.txt).`);
  }

  async transcribir(llamada: string): Promise<Transcripcion> {
    const archivo = path.join(this.carpeta, `${llamada}.txt`);
    if (!fs.existsSync(archivo)) throw new Error(`Falta ${archivo}: cada llamada de guiones.json necesita su .txt con el mismo nombre.`);
    const turnos = turnosDesdeTexto(leerTexto(archivo));
    if (!turnos.some((t) => t.hablante !== 'desconocido')) {
      throw new Error(`${archivo} no tiene turnos marcados. Cada línea empieza con «Agente:» o «Cliente:».`);
    }
    return { llamada, motor: this.motor, texto: turnos.map((t) => t.texto).join(' '), turnos };
  }
}

interface PalabraDeScribe {
  text: string;
  type: 'word' | 'spacing' | 'audio_event';
  speaker_id?: string;
}

/**
 * Agrupa las palabras de Scribe en turnos. Scribe dice "speaker_0", "speaker_1"...:
 * quien habla primero es el agente (él hace la llamada); el segundo, el cliente.
 * Es la misma regla de scripts/voz-generar.js.
 */
export function turnosDesdePalabras(palabras: PalabraDeScribe[]): Turno[] {
  const roles = new Map<string, Hablante>();
  const turnos: Turno[] = [];
  for (const p of palabras) {
    if (p.type === 'audio_event') continue;
    const id = p.speaker_id ?? 'sin_voz';
    if (!roles.has(id)) roles.set(id, roles.size === 0 ? 'agente' : roles.size === 1 ? 'cliente' : 'desconocido');
    const hablante = roles.get(id)!;
    const ultimo = turnos[turnos.length - 1];
    if (ultimo && ultimo.hablante === hablante) ultimo.texto += p.text;
    else if (p.type === 'word') turnos.push({ hablante, texto: p.text });
  }
  return turnos.map((t) => ({ hablante: t.hablante, texto: t.texto.trim() }));
}

/** Transcribe el audio de verdad con ElevenLabs Scribe. La clave sale del entorno, nunca del código. */
export class TranscriptorElevenLabs implements Transcriptor {
  readonly motor: string;

  constructor(
    private readonly clave: string,
    private readonly modelo = 'scribe_v2',
  ) {
    if (!clave) throw new Error('Falta ELEVENLABS_API_KEY en el .env: sin clave se usa TranscriptorDeArchivo.');
    this.motor = `ElevenLabs ${modelo}`;
  }

  async transcribir(llamada: string): Promise<Transcripcion> {
    const audio = path.join(CARPETA_VOZ, 'audios', guion(llamada).audio);
    const formulario = new FormData();
    formulario.append('file', new Blob([fs.readFileSync(audio)], { type: 'audio/mpeg' }), path.basename(audio));
    formulario.append('model_id', this.modelo);
    formulario.append('language_code', 'spa');
    formulario.append('diarize', 'true');
    formulario.append('num_speakers', '2');
    formulario.append('tag_audio_events', 'false');
    formulario.append('timestamps_granularity', 'word');
    const respuesta = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': this.clave },
      body: formulario,
    });
    if (!respuesta.ok) throw new Error(`ElevenLabs respondió ${respuesta.status} al transcribir ${llamada}`);
    const datos = (await respuesta.json()) as { text: string; words?: PalabraDeScribe[] };
    return { llamada, motor: this.motor, texto: datos.text, turnos: turnosDesdePalabras(datos.words ?? []) };
  }
}

/** HABILIDAD: usar el agente de voz (escuchar sus llamadas a través de un Transcriptor). */
export class UsarElAgenteDeVoz {
  constructor(readonly transcriptor: Transcriptor) {}

  static con(transcriptor: Transcriptor): UsarElAgenteDeVoz {
    return new UsarElAgenteDeVoz(transcriptor);
  }

  /**
   * LA FÁBRICA (Factory): según el ambiente, arma el Transcriptor que toca. La prueba no cambia nunca.
   *   - Con VOZ_DATOS (tu carpeta): tus .txt de transcripciones/ o, si no hay, tu transcripciones.json.
   *   - Lo normal (y en clase): el archivo voz/transcripciones.json.
   *   - Con VOZ_MOTOR=elevenlabs y la clave en el .env: el motor real (gasta créditos; se pide a propósito).
   * Con tus datos nunca se usa ElevenLabs: el audio de una llamada real no sale a un servicio externo.
   */
  static segunElEntorno(entorno: NodeJS.ProcessEnv = process.env): UsarElAgenteDeVoz {
    if (datosPropios) {
      if (entorno.VOZ_MOTOR === 'elevenlabs') {
        throw new Error('Con VOZ_DATOS (tus llamadas) no se usa VOZ_MOTOR=elevenlabs: el audio real no se manda a un servicio externo.');
      }
      const carpeta = path.join(CARPETA_VOZ, 'transcripciones');
      if (fs.existsSync(carpeta)) return new UsarElAgenteDeVoz(new TranscriptorDeCarpeta(carpeta));
      return new UsarElAgenteDeVoz(new TranscriptorDeArchivo(path.join(CARPETA_VOZ, 'transcripciones.json')));
    }
    const clave = entorno.ELEVENLABS_API_KEY ?? '';
    if (entorno.VOZ_MOTOR === 'elevenlabs' && clave) return new UsarElAgenteDeVoz(new TranscriptorElevenLabs(clave));
    return new UsarElAgenteDeVoz(new TranscriptorDeArchivo());
  }
}
