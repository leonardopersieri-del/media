export interface AssistantLink {
  label: string;
  to: string; // percorso interno o URL esterno
  external?: boolean;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  links?: AssistantLink[];
  /** Avvertenze di trasparenza (es. "contiene dati DEMO", "orari non verificati"). */
  notes?: string[];
  provider?: 'local' | 'remote';
  at: string;
}

export interface AssistantContext {
  comuneIstat: string | null;
  now: string;
}

/** Documento recuperato dalla piattaforma, usato sia dal motore locale sia come contesto per il modello remoto. */
export interface GroundingDoc {
  type: 'luogo' | 'evento' | 'attivita' | 'notizia' | 'avviso' | 'comune' | 'itinerario';
  id: string;
  title: string;
  text: string;
  url: string;
  comune?: string;
  demo: boolean;
}

export interface AssistantProvider {
  id: 'local' | 'remote';
  label: string;
  answer(history: AssistantMessage[], question: string, ctx: AssistantContext): Promise<Omit<AssistantMessage, 'id' | 'at' | 'role'>>;
}
