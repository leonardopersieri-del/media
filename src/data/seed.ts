/**
 * Contenuti DIMOSTRATIVI per il prototipo.
 * Tutti i record hanno demo=true e fonte "demo": NON descrivono fatti reali,
 * servono solo a mostrare formati, filtri e flussi. Vanno sostituiti da
 * contenuti reali pubblicati dalla redazione o importati da fonti verificate.
 * Le date sono calcolate rispetto al giorno di primo avvio, perché il calendario
 * risulti sempre popolato.
 */
import type { Business, EventItem, NewsArticle, Notice, Report, Source } from '@/types';

const DEMO: Source = { kind: 'demo', name: 'Contenuto dimostrativo', verified: false };

const day = (offset: number, h = 9, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString();
};
const nextWeekday = (weekday: number, h: number) => {
  const d = new Date();
  const diff = (weekday - d.getDay() + 7) % 7 || 7;
  return day(diff, h);
};

const base = (id: string, comuneIstat: string | null) => ({
  id,
  comuneIstat,
  demo: true,
  status: 'pubblicato' as const,
  createdAt: day(-1),
  updatedAt: day(-1),
});

const demoBody = (topic: string) =>
  `Questo articolo è un CONTENUTO DIMOSTRATIVO: non descrive un fatto realmente accaduto. Serve a mostrare come la piattaforma presenta ${topic}.\n\nIn produzione, ogni articolo riporta la fonte originale, la data di pubblicazione, il Comune interessato e, quando disponibile, il collegamento alla pubblicazione originale. Le comunicazioni istituzionali sono contrassegnate come verificate solo se provengono dai canali ufficiali dell'ente.\n\nLa redazione può pubblicare, modificare e archiviare gli articoli dal pannello amministratore.`;

export function seedNews(): NewsArticle[] {
  const n = (
    id: string,
    comune: string | null,
    category: NewsArticle['category'],
    title: string,
    subtitle: string,
    offsetH: number,
  ): NewsArticle => ({
    ...base(id, comune),
    title,
    subtitle,
    category,
    body: demoBody(subtitle.toLowerCase()),
    publishedAt: new Date(Date.now() - offsetH * 3600_000).toISOString(),
    source: DEMO,
  });
  return [
    n('news-demo-1', '056059', 'istituzionale', 'Esempio di comunicazione istituzionale: modifiche alla viabilità', 'Formato di un avviso comunale su lavori e deviazioni', 2),
    n('news-demo-2', null, 'economia', 'Esempio di notizia economica: bando per le imprese locali', 'Come appare una notizia su opportunità di finanziamento', 5),
    n('news-demo-3', '056050', 'cultura', 'Esempio di notizia culturale: nuova apertura serale di un museo', 'Formato di una notizia culturale con rimando alla fonte', 9),
    n('news-demo-4', '056036', 'sport', 'Esempio di notizia sportiva: risultati del campionato locale', 'Come appare un aggiornamento sportivo', 20),
    n('news-demo-5', '056021', 'scuola', 'Esempio di notizia sulla scuola: iscrizioni ai servizi scolastici', 'Formato di una comunicazione per le famiglie', 26),
    n('news-demo-6', '056008', 'ambiente', 'Esempio di notizia ambientale: monitoraggio delle acque del lago', 'Come appare una notizia su ambiente e territorio', 30),
    n('news-demo-7', '056052', 'politica', 'Esempio di notizia amministrativa: seduta del consiglio comunale', 'Formato di una notizia di politica locale', 44),
    n('news-demo-8', '056049', 'locale', 'Esempio di notizia locale: inaugurazione di uno spazio pubblico', 'Come appare una notizia di comunità', 52),
    n('news-demo-9', '056001', 'cronaca', 'Esempio di notizia di cronaca: intervento dei soccorsi', 'Formato di una notizia di cronaca, senza dati personali', 70),
    n('news-demo-10', '056015', 'cultura', 'Esempio di comunicato di associazione: rassegna di musica antica', 'Come appare un comunicato di un\'associazione', 90),
  ].map((a, i) =>
    i === 9 ? { ...a, source: { kind: 'demo', name: 'Associazione (demo)', verified: false } } : a,
  );
}

export function seedEvents(): EventItem[] {
  const e = (
    id: string,
    comune: string,
    category: EventItem['category'],
    title: string,
    start: string,
    venue: string,
    free: boolean,
    priceLabel?: string,
    hours = 3,
  ): EventItem => ({
    ...base(id, comune),
    title,
    description:
      'EVENTO DIMOSTRATIVO: titolo, data e luogo sono di esempio e non corrispondono a un evento reale. In produzione la scheda riporta descrizione, orari, organizzatore, prezzo e link di prenotazione forniti dall\'organizzatore o da fonte verificata.',
    category,
    start,
    end: new Date(new Date(start).getTime() + hours * 3600_000).toISOString(),
    venue,
    organizer: 'Organizzatore dimostrativo',
    price: { free, label: priceLabel },
    source: DEMO,
  });
  const sat = nextWeekday(6, 18);
  const sun = nextWeekday(0, 10);
  return [
    e('ev-demo-1', '056059', 'concerti', 'Concerto d\'esempio in centro storico', sat, 'Centro storico (luogo di esempio)', false, 'Biglietto (prezzo di esempio)'),
    e('ev-demo-2', '056036', 'sagre', 'Festa d\'esempio dei prodotti locali', sun, 'Piazza (luogo di esempio)', true, undefined, 8),
    e('ev-demo-3', '056050', 'mostre', 'Mostra d\'esempio di arte contemporanea', day(1, 10), 'Spazio espositivo (esempio)', true, undefined, 72),
    e('ev-demo-4', '056052', 'teatro', 'Spettacolo teatrale d\'esempio', day(3, 21), 'Teatro (luogo di esempio)', false, 'Biglietto (esempio)'),
    e('ev-demo-5', '056008', 'bambini', 'Laboratorio d\'esempio per bambini', day(2, 16), 'Biblioteca (luogo di esempio)', true),
    e('ev-demo-6', '056021', 'conferenze', 'Conferenza d\'esempio sulla ceramica', day(5, 17), 'Sala conferenze (esempio)', true),
    e('ev-demo-7', '056015', 'cultura', 'Visita guidata d\'esempio', sat, 'Punto di ritrovo (esempio)', false, 'Contributo (esempio)'),
    e('ev-demo-8', '056049', 'sport', 'Camminata d\'esempio sulla Via Francigena', sun, 'Punto di partenza (esempio)', true, undefined, 5),
    e('ev-demo-9', '056059', 'istituzionali', 'Incontro pubblico d\'esempio con i cittadini', day(7, 18), 'Sala consiliare (esempio)', true),
    e('ev-demo-10', '056001', 'sagre', 'Festa di paese d\'esempio', day(10, 19), 'Piazza (luogo di esempio)', true, undefined, 5),
    e('ev-demo-11', '056003', 'concerti', 'Concerto d\'esempio al tramonto', day(12, 18), 'Belvedere (esempio)', false, 'Biglietto (esempio)'),
    e('ev-demo-12', '056057', 'bambini', 'Spettacolo d\'esempio per famiglie', day(14, 16), 'Teatro (esempio)', false, 'Biglietto (esempio)'),
    e('ev-demo-13', '056042', 'cultura', 'Rievocazione storica d\'esempio', day(18, 15), 'Centro storico (esempio)', true, undefined, 6),
    e('ev-demo-14', '056039', 'mostre', 'Esposizione d\'esempio di fotografia', day(-2, 10), 'Sala espositiva (esempio)', true, undefined, 240),
    e('ev-demo-15', '056059', 'sport', 'Gara podistica d\'esempio', day(21, 9), 'Partenza dal centro (esempio)', false, 'Iscrizione (esempio)'),
    e('ev-demo-16', '056012', 'sagre', 'Degustazione d\'esempio di olio nuovo', day(4, 11), 'Frantoio (esempio)', false, 'Contributo (esempio)'),
  ];
}

/** Tradizioni ricorrenti reali: date indicative da confermare ogni anno con l'organizzatore. */
export function seedTraditions(): EventItem[] {
  const year = new Date().getMonth() > 8 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  const t = (id: string, comune: string, title: string, desc: string, month: number, dayOfMonth: number, recurring: string): EventItem => ({
    id,
    comuneIstat: comune,
    demo: false,
    status: 'pubblicato',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    title,
    description: desc,
    category: 'cultura',
    start: new Date(year, month, dayOfMonth, 21, 0).toISOString(),
    venue: 'Centro storico',
    organizer: 'Da verificare con l\'organizzatore ufficiale',
    price: { free: true },
    recurring,
    source: { kind: 'redazione', name: 'Redazione Tuscia Connect — tradizione ricorrente', verified: false },
  });
  return [
    t(
      'trad-santa-rosa',
      '056059',
      'Trasporto della Macchina di Santa Rosa',
      'Ogni anno la sera del 3 settembre i Facchini di Santa Rosa trasportano a spalla per le vie di Viterbo la Macchina, una torre illuminata alta circa 30 metri. Dal 2013 fa parte della "Rete delle grandi macchine a spalla italiane", Patrimonio immateriale UNESCO. Orari e percorso vanno confermati sui canali ufficiali.',
      8,
      3,
      'Ogni anno, 3 settembre',
    ),
    t(
      'trad-misteri-santa-cristina',
      '056008',
      'Misteri di Santa Cristina',
      'Nelle giornate del 23 e 24 luglio, a Bolsena, vengono rappresentati in forma di quadri viventi gli episodi del martirio di Santa Cristina. Programma da confermare sui canali ufficiali.',
      6,
      23,
      'Ogni anno, 23-24 luglio',
    ),
    t(
      'trad-corpus-domini-bolsena',
      '056008',
      'Corpus Domini e Infiorata a Bolsena',
      'Nella città del miracolo eucaristico, la festa del Corpus Domini è accompagnata dall\'infiorata lungo il percorso della processione. La data varia ogni anno secondo il calendario liturgico.',
      5,
      1,
      'Ogni anno, data mobile (Corpus Domini)',
    ),
  ];
}

export function seedBusinesses(): Business[] {
  const b = (
    id: string,
    comune: string,
    category: Business['category'],
    name: string,
    services: string[],
    sponsored = false,
  ): Business => ({
    ...base(id, comune),
    name,
    category,
    description:
      'SCHEDA DIMOSTRATIVA: nome e dati di contatto sono di esempio e non si riferiscono a un\'attività reale. Le attività reali possono richiedere l\'inserimento o rivendicare la propria scheda dalla pagina "Registra la tua attività".',
    services,
    photos: [],
    sponsored,
    offers: sponsored ? [{ title: 'Offerta di esempio per i visitatori', until: day(20) }] : [],
    hours: 'Orari di esempio',
    phone: undefined,
    website: undefined,
  });
  return [
    b('biz-demo-1', '056059', 'ristoranti', 'Osteria Esempio', ['Cucina tipica', 'Opzioni vegetariane', 'Accessibile'], true),
    b('biz-demo-2', '056008', 'ristoranti', 'Trattoria del Lago (demo)', ['Pesce di lago', 'Dehors']),
    b('biz-demo-3', '056008', 'bar', 'Caffè sul Lungolago (demo)', ['Colazioni', 'Wi-Fi']),
    b('biz-demo-4', '056050', 'alberghi', 'Hotel Esempio Tarquinia', ['Parcheggio', 'Colazione inclusa', 'Accessibile']),
    b('biz-demo-5', '056036', 'bb', 'B&B Vista Lago (demo)', ['Colazione', 'Biciclette']),
    b('biz-demo-6', '056021', 'artigiani', 'Bottega della Ceramica (demo)', ['Laboratori', 'Vendita diretta']),
    b('biz-demo-7', '056059', 'negozi', 'Emporio dei Prodotti Tipici (demo)', ['Prodotti DOP', 'Spedizioni']),
    b('biz-demo-8', '056052', 'svago', 'Noleggio Bici Tuscia (demo)', ['E-bike', 'Tour guidati'], true),
    b('biz-demo-9', '056015', 'imprese', 'Azienda Agricola Nocciole (demo)', ['Vendita diretta', 'Visite in azienda']),
    b('biz-demo-10', '056049', 'servizi-persona', 'Centro Benessere Esempio', ['Massaggi', 'Prenotazione online']),
    b('biz-demo-11', '056001', 'professionisti', 'Guida Escursionistica (demo)', ['Escursioni', 'Francigena']),
    b('biz-demo-12', '056003', 'ristoranti', 'Locanda del Borgo (demo)', ['Cucina tipica', 'Terrazza panoramica']),
    b('biz-demo-13', '056012', 'imprese', 'Frantoio Esempio', ['Olio DOP', 'Degustazioni']),
    b('biz-demo-14', '056059', 'bar', 'Bar della Piazza (demo)', ['Aperitivi', 'Dehors']),
  ];
}

export function seedNotices(): Notice[] {
  return [
    {
      ...base('notice-demo-1', '056059', ),
      title: 'Esempio di avviso: chiusura temporanea di un ufficio comunale',
      body: 'AVVISO DIMOSTRATIVO. In produzione gli avvisi riportano ente emittente, periodo di validità e collegamento all\'atto o al comunicato ufficiale.',
      level: 'importante',
      validFrom: day(-1),
      validTo: day(6),
      source: DEMO,
    },
    {
      ...base('notice-demo-2', null),
      title: 'Esempio di avviso provinciale: consultazione pubblica',
      body: 'AVVISO DIMOSTRATIVO sul formato di una comunicazione rivolta a tutti i cittadini della provincia.',
      level: 'info',
      validFrom: day(-3),
      validTo: day(14),
      source: DEMO,
    },
    {
      ...base('notice-demo-3', '056008'),
      title: 'Esempio di avviso urgente: interruzione di un servizio',
      body: 'AVVISO DIMOSTRATIVO: mostra come appare un avviso urgente con validità limitata.',
      level: 'urgente',
      validFrom: day(0),
      validTo: day(1),
      source: DEMO,
    },
  ];
}

export function seedReports(): Report[] {
  const r = (
    id: string,
    code: string,
    comune: string,
    category: Report['category'],
    desc: string,
    statusFlow: Report['status'][],
    offset: number,
  ): Report => {
    const timeline = statusFlow.map((status, i) => ({
      at: day(offset + i, 10 + i),
      status,
      by: i === 0 ? 'Sistema' : 'Operatore segnalazioni (demo)',
      note: i === 0 ? 'Segnalazione registrata sulla piattaforma.' : undefined,
      publicNote: true,
    }));
    return {
      id,
      code,
      comuneIstat: comune,
      category,
      description: desc,
      address: 'Indirizzo di esempio',
      createdAt: timeline[0].at,
      status: statusFlow[statusFlow.length - 1],
      timeline,
      reporter: {},
      publicVisible: true,
      demo: true,
    };
  };
  return [
    r('rep-demo-1', 'TC-DEMO-0001', '056059', 'strade', 'Segnalazione dimostrativa: buca sulla carreggiata.', ['ricevuta', 'in-verifica'], -4),
    r('rep-demo-2', 'TC-DEMO-0002', '056036', 'illuminazione', 'Segnalazione dimostrativa: lampione spento.', ['ricevuta'], -1),
    r('rep-demo-3', 'TC-DEMO-0003', '056008', 'rifiuti', 'Segnalazione dimostrativa: rifiuti abbandonati vicino a un sentiero.', ['ricevuta', 'in-verifica', 'non-competenza'], -9),
  ];
}
