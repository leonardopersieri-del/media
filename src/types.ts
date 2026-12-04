// ─────────────────────────────────────────────────────────────
// TUSCIA CONNECT — modello dati di dominio
// Ogni contenuto è associato a un Comune (codice ISTAT) e dichiara
// la propria provenienza, così da distinguere fonti verificate,
// testate giornalistiche, associazioni, sponsorizzati e dati demo.
// ─────────────────────────────────────────────────────────────

export interface Comune {
  istat: string; // codice ISTAT a 6 cifre (es. 056059 = Viterbo)
  slug: string;
  nome: string;
  cap: string[];
  lat: number; // centro del Comune (dataset ISTAT)
  lng: number;
  superficieKmq: number;
  capoluogo: boolean;
}

/** Provenienza di un contenuto. */
export type SourceKind =
  | 'istituzionale' // comunicazione istituzionale verificata
  | 'testata' // testata giornalistica
  | 'associazione' // associazioni e organizzazioni
  | 'sponsorizzato' // contenuto a pagamento, sempre etichettato
  | 'redazione' // redazione della piattaforma
  | 'demo'; // contenuto dimostrativo, NON reale

export interface Source {
  kind: SourceKind;
  name: string;
  url?: string; // link alla pubblicazione originale, se disponibile
  verified?: boolean;
}

/** Provenienza di un dato importato automaticamente da una fonte aperta. */
export interface Provenance {
  name: string; // es. "Wikidata", "OpenStreetMap"
  url: string; // pagina dell'elemento nella fonte
  license: string;
  importedAt: string; // ISO
  note?: string;
  wikipedia?: string;
}

export interface BaseContent {
  id: string;
  comuneIstat: string | null; // null = intera provincia
  demo: boolean; // true = dato dimostrativo, da sostituire
  createdAt: string;
  updatedAt: string;
  status: 'pubblicato' | 'bozza' | 'in-moderazione' | 'archiviato';
}

export type NewsCategory =
  | 'locale'
  | 'cronaca'
  | 'politica'
  | 'economia'
  | 'cultura'
  | 'sport'
  | 'scuola'
  | 'ambiente'
  | 'istituzionale';

export interface NewsArticle extends BaseContent {
  title: string;
  subtitle: string;
  body: string; // paragrafi separati da \n\n
  category: NewsCategory;
  publishedAt: string;
  source: Source;
  imageUrl?: string;
  imageCredit?: string;
  submission?: Submission;
}

export type EventCategory =
  | 'concerti'
  | 'sagre'
  | 'teatro'
  | 'mostre'
  | 'conferenze'
  | 'sport'
  | 'cultura'
  | 'bambini'
  | 'istituzionali';

export interface EventItem extends BaseContent {
  title: string;
  description: string;
  category: EventCategory;
  start: string; // ISO
  end?: string;
  venue: string;
  address?: string;
  organizer: string;
  price: { free: boolean; label?: string };
  bookingUrl?: string;
  source: Source;
  recurring?: string; // descrizione ricorrenza per tradizioni annuali
  imageUrl?: string;
  allDay?: boolean;
  /** Come è arrivato l'evento (proposta pubblica, calendario ICS, estrazione AI). I contatti sono visibili solo allo staff. */
  submission?: Submission;
}

export interface Submission {
  channel: 'modulo' | 'ics' | 'ai' | 'rss';
  at: string;
  contactName?: string;
  contactEmail?: string;
  sourceUrl?: string;
  /** Per l'estrazione AI: avvertenze del modello da controllare prima della pubblicazione. */
  warnings?: string[];
}

export type PlaceCategory =
  | 'borghi'
  | 'monumenti'
  | 'castelli'
  | 'palazzi'
  | 'musei'
  | 'chiese'
  | 'archeologia'
  | 'laghi'
  | 'parchi'
  | 'trekking'
  | 'enogastronomia'
  | 'giardini';

export interface Place extends BaseContent {
  name: string;
  category: PlaceCategory;
  summary: string;
  description: string;
  history: string;
  address?: string; // solo se verificato
  /** Coordinate puntuali solo se verificate da una fonte; altrimenti si usa il centro del Comune. */
  geo?: { lat: number; lng: number; source: string };
  hours?: string; // solo se verificati
  prices?: string;
  officialUrl?: string;
  photos: { url: string; credit: string }[];
  tags: string[];
  verifiedInfo: boolean; // orari/prezzi verificati?
  provenance?: Provenance;
}

export type BusinessCategory =
  | 'ristoranti'
  | 'bar'
  | 'alberghi'
  | 'bb'
  | 'negozi'
  | 'artigiani'
  | 'professionisti'
  | 'svago'
  | 'servizi-persona'
  | 'imprese';

export interface Business extends BaseContent {
  name: string;
  category: BusinessCategory;
  description: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  hours?: string;
  services: string[];
  photos: { url: string; credit: string }[];
  sponsored: boolean;
  offers: { title: string; until?: string }[];
  claimedBy?: string; // userId del titolare verificato
  /** Posizione puntuale dalla fonte (es. OpenStreetMap). */
  geo?: { lat: number; lng: number; source: string };
  /** Orari come dichiarati dalla fonte, da verificare (formato OpenStreetMap opening_hours). */
  sourceHours?: string;
  provenance?: Provenance;
}

export type NoticeLevel = 'info' | 'importante' | 'urgente';

export interface Notice extends BaseContent {
  title: string;
  body: string;
  level: NoticeLevel;
  validFrom: string;
  validTo?: string;
  source: Source;
}

export type ReportCategory =
  | 'strade'
  | 'illuminazione'
  | 'rifiuti'
  | 'verde'
  | 'barriere'
  | 'degrado'
  | 'segnaletica'
  | 'ambiente'
  | 'altro';

export type ReportStatus =
  | 'ricevuta'
  | 'in-verifica'
  | 'inoltrata'
  | 'in-lavorazione'
  | 'risolta'
  | 'non-competenza';

export interface ReportEvent {
  at: string;
  status: ReportStatus;
  note?: string;
  by: string; // ruolo/operatore, mai dati personali del segnalante
  publicNote: boolean;
}

export interface Report {
  id: string;
  code: string; // codice pubblico di tracciamento
  category: ReportCategory;
  comuneIstat: string;
  address?: string;
  position?: { lat: number; lng: number };
  description: string;
  photoDataUrl?: string; // facoltativa, compressa lato client
  createdAt: string;
  status: ReportStatus;
  timeline: ReportEvent[];
  /** Dati del segnalante: MAI esposti nelle viste pubbliche. */
  reporter: { userId?: string; contactEmail?: string };
  publicVisible: boolean;
  demo: boolean;
}

export type Role = 'cittadino' | 'superadmin' | 'redazione' | 'eventi' | 'attivita' | 'segnalazioni';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  comunePreferito?: string;
  createdAt: string;
  demoAccount?: boolean;
  notificationPrefs: { eventi: boolean; avvisi: boolean; segnalazioni: boolean; notizie: boolean };
  disabled?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  link?: string;
  createdAt: string;
  comuneIstat?: string | null;
  audience: 'tutti' | 'comune';
  kind: 'avviso' | 'evento' | 'segnalazione' | 'sistema';
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string; // email operatore
  role: Role;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
}

export interface BusinessRequest {
  id: string;
  type: 'nuova' | 'rivendicazione' | 'aggiornamento' | 'offerta';
  businessId?: string;
  businessName: string;
  category: BusinessCategory;
  comuneIstat: string;
  contactName: string;
  contactEmail: string;
  message: string;
  createdAt: string;
  status: 'in-attesa' | 'approvata' | 'respinta';
  sponsoredRequested: boolean;
}

export interface DataRequest {
  id: string;
  userId: string;
  email: string;
  type: 'esportazione' | 'cancellazione';
  createdAt: string;
  status: 'in-attesa' | 'completata';
}
