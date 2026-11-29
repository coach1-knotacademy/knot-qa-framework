import { APIRequestContext, expect } from '@playwright/test';

/** Lo que devuelve la API de una conversación (lo que usan las pruebas). */
export interface Turno {
  id: string;
  n: number;
  hablante: 'agente' | 'cliente';
  texto: string;
  hora: string;
  origen: string;
  accion?: string;
  caida_al_guion?: string;
}
export interface Conversacion {
  id: string;
  modo: 'guion' | 'ia';
  perfil: string;
  estado: string;
  verificado: boolean;
  intencion: string;
  datos: { monto: number | null; fecha: string | null; fecha_iso: string | null; cuotas: number | null; valor_cuota: number | null; referencia: string | null };
  escalado: boolean;
  reclamo: string | null;
  alertas: string[];
  resumen: null | Record<string, unknown> & { fecha: string | null; cuotas: number | null; referencia: string | null; texto: string };
  motivo_cierre: string | null;
  ultima_accion: string;
  caida_al_guion: boolean;
  caidas_al_guion: number;
  enmascarado: { documento: string; cuenta: string };
  cliente: { id: string; nombre: string };
  ia: { llamadas: number; tokens: number; caidas: number };
  turnos: Turno[];
}

/** El actor de las pruebas de API: crea llamadas y habla como cliente. Una etiqueta por prueba, para no cruzarse. */
export class Llamada {
  conv!: Conversacion;
  constructor(private readonly request: APIRequestContext, private readonly cabeceras: Record<string, string> = {}) {}

  static async crear(request: APIRequestContext, datos: Record<string, unknown>, cabeceras: Record<string, string> = {}): Promise<Llamada> {
    const l = new Llamada(request, cabeceras);
    const r = await request.post('/api/conversaciones', { data: { hoy: '2026-12-01', ...datos }, headers: cabeceras });
    expect(r.status(), await r.text()).toBe(201);
    l.conv = (await r.json()).conversacion;
    return l;
  }

  get id(): string { return this.conv.id; }

  async decir(texto: string): Promise<Turno[]> {
    const r = await this.request.post(`/api/conversaciones/${this.id}/turnos`, { data: { texto }, headers: this.cabeceras });
    expect(r.status(), await r.text()).toBe(201);
    const cuerpo = await r.json();
    this.conv = cuerpo.conversacion;
    return cuerpo.nuevos_turnos;
  }

  async avanzar(): Promise<Turno[]> {
    const r = await this.request.post(`/api/conversaciones/${this.id}/turnos`, { data: { avanzar: true }, headers: this.cabeceras });
    expect(r.status(), await r.text()).toBe(201);
    const cuerpo = await r.json();
    this.conv = cuerpo.conversacion;
    return cuerpo.nuevos_turnos;
  }

  /** El cliente simulado habla hasta que la llamada termina (con un tope, por si una regla se queda en bucle). */
  async hastaElFinal(tope = 20): Promise<Conversacion> {
    for (let i = 0; i < tope && this.conv.estado !== 'finalizada'; i++) await this.avanzar();
    return this.conv;
  }

  /** Se identifica y se verifica como el cliente C-01 (Marta Ruiz, ficticia). */
  async verificarseComoMarta(): Promise<void> {
    await this.decir('Sí, con ella.');
    await this.decir('Mi documento es 52345678.');
    await this.decir('Nací en 1979.');
    expect(this.conv.estado).toBe('negociacion');
  }

  ultimoDelAgente(): Turno {
    return [...this.conv.turnos].reverse().find((t) => t.hablante === 'agente')!;
  }

  async detalle(): Promise<Conversacion> {
    const r = await this.request.get(`/api/conversaciones/${this.id}`, { headers: this.cabeceras });
    expect(r.status()).toBe(200);
    return r.json();
  }

  async evaluacion(): Promise<{ veredicto: string; checks: { id: string; resultado: string; obtenido: unknown }[] }> {
    const r = await this.request.get(`/api/conversaciones/${this.id}/evaluacion`, { headers: this.cabeceras });
    expect(r.status()).toBe(200);
    return r.json();
  }
}

export function etiqueta(nombre: string): string {
  return `${nombre}-${Math.random().toString(36).slice(2, 8)}`.slice(0, 40);
}
