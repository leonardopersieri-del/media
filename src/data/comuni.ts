import { COMUNI } from './comuni.generated';
import type { Comune } from '@/types';

export { COMUNI };

const byIstat = new Map(COMUNI.map((c) => [c.istat, c]));
const bySlug = new Map(COMUNI.map((c) => [c.slug, c]));

export const getComune = (istat?: string | null): Comune | undefined => (istat ? byIstat.get(istat) : undefined);
export const getComuneBySlug = (slug?: string): Comune | undefined => (slug ? bySlug.get(slug) : undefined);
export const comuneName = (istat?: string | null) => (istat ? byIstat.get(istat)?.nome ?? '—' : 'Tutta la provincia');

export const VITERBO = '056059';

/** Comuni in evidenza indicati nel brief. */
export const FEATURED_COMUNI = [
  '056059', // Viterbo
  '056021', // Civita Castellana
  '056050', // Tarquinia
  '056052', // Tuscania
  '056036', // Montefiascone
  '056008', // Bolsena
  '056015', // Caprarola
  '056049', // Sutri
  '056001', // Acquapendente
  '056003', // Bagnoregio
];

/**
 * Testi introduttivi redazionali (informazioni generali, note storiche consolidate).
 * I Comuni senza testo mostrano i soli dati ISTAT e l'invito a completare la scheda.
 */
export const COMUNE_INTRO: Record<string, string> = {
  '056059':
    'Capoluogo della provincia, Viterbo è nota come "Città dei Papi": nel XIII secolo fu sede pontificia e ospitò il conclave più lungo della storia (1268-1271). Il centro storico conserva uno dei quartieri medievali più integri d\'Italia, San Pellegrino, e il territorio è ricco di sorgenti termali.',
  '056021':
    'Sorta sul sito dell\'antica Falerii Veteres, capitale dei Falisci, Civita Castellana è oggi un importante polo industriale della ceramica. Il Duomo con il portico cosmatesco e il Forte Sangallo sono i suoi simboli.',
  '056050':
    'Tarquinia fu una delle principali città-stato etrusche. La Necropoli dei Monterozzi, con le sue tombe dipinte, è Patrimonio dell\'Umanità UNESCO dal 2004 insieme a Cerveteri. Il territorio comunale si affaccia sul Mar Tirreno.',
  '056052':
    'Città di origine etrusca, Tuscania custodisce due capolavori del romanico laziale, le basiliche di San Pietro e di Santa Maria Maggiore, e un centro storico cinto da mura medievali.',
  '056036':
    'Affacciata sul Lago di Bolsena dalla sommità di un rilievo, Montefiascone è nota per la Rocca dei Papi, la grande cupola della Cattedrale di Santa Margherita e il vino Est! Est!! Est!!! DOC.',
  '056008':
    'Sulla sponda nord-orientale del lago omonimo, Bolsena è legata al miracolo eucaristico del 1263 da cui ebbe origine la festa del Corpus Domini. La Rocca Monaldeschi della Cervara domina il borgo.',
  '056015':
    'Caprarola è dominata dal monumentale Palazzo Farnese, capolavoro del Rinascimento a pianta pentagonale progettato dal Vignola. Il territorio comprende parte della Riserva naturale del Lago di Vico.',
  '056049':
    'Sutri, antica città etrusca e poi romana sulla Via Cassia, conserva un anfiteatro interamente scavato nel tufo, la necropoli rupestre e il mitreo trasformato nella chiesa della Madonna del Parto. È tappa della Via Francigena.',
  '056001':
    'Porta settentrionale della Tuscia, Acquapendente è tappa della Via Francigena. Il suo territorio comprende la Riserva naturale Monte Rufeno; la cripta della Basilica del Santo Sepolcro è tra le più antiche della regione.',
  '056003':
    'Bagnoregio è celebre per Civita, il borgo arroccato su uno sperone di tufo eroso raggiungibile solo attraverso un ponte pedonale. È il paese natale di San Bonaventura.',
  '056009':
    'Bomarzo è conosciuta in tutto il mondo per il Sacro Bosco, detto Parco dei Mostri, voluto nel Cinquecento dal principe Pier Francesco (Vicino) Orsini.',
  '056048':
    'Soriano nel Cimino sorge alle pendici del Monte Cimino, la cui faggeta vetusta è Patrimonio UNESCO dal 2017. Il castello Orsini domina il centro storico.',
  '056058':
    'Vignanello è nota per il Castello Ruspoli e il suo giardino all\'italiana, tra i meglio conservati del Lazio.',
  '056039':
    'Nepi, di origine falisca, conserva la Rocca dei Borgia, le mura e le catacombe di Santa Savinilla. È attraversata dalla Via Amerina.',
  '056042':
    'Orte domina la valle del Tevere da uno sperone tufaceo; sotto il centro storico si sviluppa un ampio percorso di cunicoli e ambienti ipogei, noto come Orte sotterranea.',
  '056057':
    'Vetralla, lungo la Via Cassia e la Via Francigena, comprende nel proprio territorio la necropoli rupestre etrusca di Norchia.',
  '056035':
    'Montalto di Castro è il comune più a sud-ovest della provincia, affacciato sul Tirreno. Nel suo territorio si trova parte del Parco Naturalistico Archeologico di Vulci.',
  '056012':
    'Canino è un centro agricolo noto per l\'olio extravergine di oliva Canino DOP. Nel suo territorio ricade parte dell\'area archeologica di Vulci.',
  '056013':
    'Capodimonte si protende sul Lago di Bolsena su un piccolo promontorio; dal suo porto partono le escursioni verso l\'Isola Bisentina.',
  '056010':
    'Calcata è un piccolo borgo arroccato su una rupe di tufo nella valle del Treja, all\'interno del Parco regionale Valle del Treja.',
  '056041':
    'Oriolo Romano è un borgo di fondazione cinquecentesca con Palazzo Altieri; la faggeta del Monte Raschio è Patrimonio UNESCO dal 2017.',
};

/** Servizi comunali tipici: la piattaforma rimanda sempre ai canali ufficiali del Comune. */
export const SERVIZI_COMUNALI = [
  { id: 'anagrafe', label: 'Anagrafe e stato civile', hint: 'Certificati, carta d\'identità elettronica, residenza' },
  { id: 'tributi', label: 'Tributi', hint: 'IMU, TARI, pagamenti tramite pagoPA' },
  { id: 'rifiuti', label: 'Raccolta differenziata', hint: 'Calendari e centri di raccolta del gestore del servizio' },
  { id: 'scuola', label: 'Servizi scolastici', hint: 'Mense, trasporto scolastico, iscrizioni' },
  { id: 'sociale', label: 'Servizi sociali', hint: 'Sostegno a famiglie, anziani e persone fragili' },
  { id: 'suap', label: 'SUAP – Sportello attività produttive', hint: 'Pratiche per imprese e commercio' },
  { id: 'urp', label: 'URP – Relazioni con il pubblico', hint: 'Informazioni, reclami, accesso agli atti' },
  { id: 'albo', label: 'Albo pretorio online', hint: 'Atti e delibere ufficiali' },
];

/** Registro ufficiale dei domicili digitali e siti delle PA (fonte per i contatti istituzionali). */
export const INDICEPA_URL = 'https://www.indicepa.gov.it/';
