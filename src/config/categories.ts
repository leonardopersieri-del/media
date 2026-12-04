import type {
  BusinessCategory,
  EventCategory,
  NewsCategory,
  PlaceCategory,
  ReportCategory,
  ReportStatus,
  SourceKind,
} from '@/types';

export const NEWS_CATEGORIES: Record<NewsCategory, string> = {
  locale: 'Notizie locali',
  cronaca: 'Cronaca',
  politica: 'Politica e amministrazione',
  economia: 'Economia e lavoro',
  cultura: 'Cultura',
  sport: 'Sport',
  scuola: 'Scuola e università',
  ambiente: 'Ambiente e territorio',
  istituzionale: 'Comunicazioni istituzionali',
};

export const EVENT_CATEGORIES: Record<EventCategory, string> = {
  concerti: 'Concerti',
  sagre: 'Feste e sagre',
  teatro: 'Spettacoli teatrali',
  mostre: 'Mostre',
  conferenze: 'Conferenze',
  sport: 'Eventi sportivi',
  cultura: 'Manifestazioni culturali',
  bambini: 'Per bambini',
  istituzionali: 'Eventi istituzionali',
};

export const PLACE_CATEGORIES: Record<PlaceCategory, string> = {
  borghi: 'Borghi',
  monumenti: 'Monumenti',
  castelli: 'Castelli e rocche',
  palazzi: 'Palazzi storici',
  musei: 'Musei',
  chiese: 'Chiese',
  archeologia: 'Aree archeologiche',
  laghi: 'Laghi',
  parchi: 'Parchi naturali',
  trekking: 'Percorsi escursionistici',
  enogastronomia: 'Enogastronomia',
  giardini: 'Ville e giardini',
};

export const BUSINESS_CATEGORIES: Record<BusinessCategory, string> = {
  ristoranti: 'Ristoranti',
  bar: 'Bar',
  alberghi: 'Alberghi',
  bb: 'B&B',
  negozi: 'Negozi',
  artigiani: 'Artigiani',
  professionisti: 'Professionisti',
  svago: 'Attività ricreative',
  'servizi-persona': 'Servizi alla persona',
  imprese: 'Imprese locali',
};

export const REPORT_CATEGORIES: Record<ReportCategory, string> = {
  strade: 'Buche e strade',
  illuminazione: 'Illuminazione pubblica',
  rifiuti: 'Rifiuti',
  verde: 'Verde pubblico',
  barriere: 'Barriere architettoniche',
  degrado: 'Degrado urbano',
  segnaletica: 'Segnaletica',
  ambiente: 'Problemi ambientali',
  altro: 'Altre problematiche',
};

export const REPORT_STATUS: Record<ReportStatus, { label: string; tone: string; description: string }> = {
  ricevuta: { label: 'Ricevuta', tone: 'bg-slate-100 text-slate-700', description: 'Registrata sulla piattaforma.' },
  'in-verifica': { label: 'In verifica', tone: 'bg-amber-100 text-amber-800', description: 'Un operatore sta verificando i contenuti.' },
  inoltrata: {
    label: "Inoltrata all'ente competente",
    tone: 'bg-elettrico-100 text-elettrico-800',
    description: "Trasmessa all'ente tramite una procedura di inoltro verificata, registrata dall'operatore.",
  },
  'in-lavorazione': { label: 'In lavorazione', tone: 'bg-violet-100 text-violet-800', description: "L'ente ha preso in carico l'intervento." },
  risolta: { label: 'Risolta', tone: 'bg-emerald-100 text-emerald-800', description: 'Intervento concluso.' },
  'non-competenza': { label: 'Non di competenza', tone: 'bg-rose-100 text-rose-800', description: 'La segnalazione non riguarda gli enti gestiti.' },
};

export const SOURCE_KIND: Record<SourceKind, { label: string; tone: string }> = {
  istituzionale: { label: 'Fonte istituzionale verificata', tone: 'bg-notte-900 text-white' },
  testata: { label: 'Testata giornalistica', tone: 'bg-elettrico-100 text-elettrico-800' },
  associazione: { label: 'Associazione / organizzazione', tone: 'bg-emerald-100 text-emerald-800' },
  sponsorizzato: { label: 'Contenuto sponsorizzato', tone: 'bg-oro-100 text-oro-800' },
  redazione: { label: 'Redazione Tuscia Connect', tone: 'bg-notte-100 text-notte-800' },
  demo: { label: 'DEMO · contenuto dimostrativo', tone: 'bg-terracotta-100 text-terracotta-800' },
};
