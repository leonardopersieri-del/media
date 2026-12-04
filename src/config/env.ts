/**
 * Configurazione pubblica (solo variabili VITE_*). Nessuna chiave segreta deve mai finire qui:
 * le credenziali dei servizi (modello AI, API meteo a pagamento, notifiche push) restano sul server.
 */
const v = (k: string) => ((import.meta.env as Record<string, string | undefined>)[k] ?? '').trim();

export const env = {
  supabaseUrl: v('VITE_SUPABASE_URL'),
  supabaseAnonKey: v('VITE_SUPABASE_ANON_KEY'),
  assistantEndpoint: v('VITE_ASSISTANT_ENDPOINT'),
  alertsEndpoint: v('VITE_ALERTS_ENDPOINT'),
  importEndpoint: v('VITE_IMPORT_ENDPOINT'),
  /** Stemma dell'ente mostrato accanto al marchio. "off" per non mostrarlo. */
  enteLogo: v('VITE_ENTE_LOGO') === 'off' ? '' : v('VITE_ENTE_LOGO') || 'brand/stemma-provincia-viterbo.png',
  enteNome: v('VITE_ENTE_NOME') || 'Provincia di Viterbo',
};

export const features = {
  supabase: Boolean(env.supabaseUrl && env.supabaseAnonKey),
  remoteAssistant: Boolean(env.assistantEndpoint),
  officialAlerts: Boolean(env.alertsEndpoint),
  importHelper: Boolean(env.importEndpoint),
};
