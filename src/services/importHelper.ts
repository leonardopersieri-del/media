/**
 * Client della funzione server "import-helper" (supabase/functions/import-helper).
 * Serve allo staff per scaricare calendari/feed da altri siti e per l'estrazione AI di bozze.
 * Senza VITE_IMPORT_ENDPOINT il servizio è dichiarato non configurato: nessuna simulazione.
 */
import { env, features } from '@/config/env';
import { getSupabase } from './supabaseSync';

export const importHelperAvailable = () => features.importHelper;

async function call<T>(body: Record<string, unknown>): Promise<T> {
  if (!features.importHelper) throw new Error('Servizio di importazione non configurato (VITE_IMPORT_ENDPOINT).');
  const sb = await getSupabase();
  const token = sb ? (await sb.auth.getSession()).data.session?.access_token : undefined;
  const res = await fetch(env.importEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(env.supabaseAnonKey ? { apikey: env.supabaseAnonKey } : {}) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120000),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok || data.error) throw new Error(data.error ?? `Errore ${res.status}`);
  return data;
}

export const fetchRemote = (url: string) => call<{ finalUrl: string; contentType: string; text: string }>({ action: 'fetch', url });

export interface AiEvent {
  title: string;
  description: string;
  category: string;
  comune: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  venue: string;
  address: string;
  organizer: string;
  free: boolean;
  priceLabel: string;
  url: string;
  evidence: string;
  warnings: string[];
}
export interface AiNews {
  title: string;
  summary: string;
  category: string;
  comune: string;
  publishedDate: string;
  url: string;
  warnings: string[];
}
export function aiExtract(kind: 'events', src: { url?: string; text?: string }, comuni: string[]): Promise<{ items: AiEvent[]; notes: string; sourceUrl: string }>;
export function aiExtract(kind: 'news', src: { url?: string; text?: string }, comuni: string[]): Promise<{ items: AiNews[]; notes: string; sourceUrl: string }>;
export function aiExtract(kind: 'events' | 'news', src: { url?: string; text?: string }, comuni: string[]) {
  return call({ action: 'extract', kind, ...src, comuni });
}

/**
 * Scarica un URL: prima direttamente dal browser (funziona se il sito consente CORS, es. molti calendari pubblici),
 * poi tramite la funzione server se configurata.
 */
export async function fetchText(url: string): Promise<string> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (r.ok) return await r.text();
  } catch {
    /* CORS o rete: si prova lato server */
  }
  if (!features.importHelper)
    throw new Error('Il sito non consente la lettura diretta dal browser (CORS). Scarica il file e caricalo qui, oppure configura il servizio di importazione lato server (VITE_IMPORT_ENDPOINT).');
  return (await fetchRemote(url)).text;
}
