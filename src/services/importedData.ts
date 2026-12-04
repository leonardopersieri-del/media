/**
 * Dati reali importati da fonti aperte (generati da scripts/import-open-data.mjs in public/data/imported/).
 *
 * - Luoghi (Wikidata) e attività (OpenStreetMap) vengono uniti all'archivio dell'app, così sono
 *   ricercabili, modificabili dalla redazione e salvabili nei preferiti.
 *   Regole: un elemento modificato dalla redazione non viene più sovrascritto; uno eliminato non viene reinserito;
 *   le schede redazionali con lo stesso nome nello stesso Comune hanno la precedenza (e ricevono coordinate e foto).
 * - Farmacie (Ministero della Salute) e contatti dei Comuni (IndicePA) sono dati di riferimento in sola lettura.
 */
import { useEffect, useState } from 'react';
import { db, tombstones } from './store';
import { normalize } from '@/lib/util';
import { features } from '@/config/env';
import type { Business, BusinessCategory, Place, PlaceCategory, Provenance } from '@/types';

export interface ImportMeta {
  source: string;
  license: string;
  url: string;
  generatedAt: string;
  count: number;
  note?: string;
}
export interface ImportFile<T> {
  meta: ImportMeta;
  items: T[];
}

export interface WikidataPlace {
  id: string;
  qid: string;
  name: string;
  category: PlaceCategory;
  comuneIstat: string;
  description: string;
  types: string[];
  lat: number;
  lng: number;
  website: string | null;
  wikipedia: string | null;
  photo: { url: string; credit: string; page: string } | null;
}
export interface OsmBusiness {
  id: string;
  osm: string;
  name: string;
  category: BusinessCategory;
  comuneIstat: string;
  lat: number;
  lng: number;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  openingHours: string | null;
  services: string[];
}
export interface Farmacia {
  id: string;
  nome: string;
  tipologia: string;
  indirizzo: string;
  cap: string;
  frazione: string | null;
  comuneIstat: string;
  geo: { lat: number; lng: number } | null;
}
export interface ContattiComune {
  istat: string;
  ente: string;
  codiceIPA: string;
  codiceFiscale: string;
  indirizzo: string;
  pec: string | null;
  email: string | null;
  sito: string | null;
  social: { facebook: string | null; twitter: string | null; youtube: string | null };
  responsabile: { titolo: string; nome: string } | null;
  aggiornatoIPA: string;
}

export const IMPORT_FILES = {
  places: 'places.wikidata.json',
  businesses: 'businesses.osm.json',
  farmacie: 'farmacie.json',
  comuni: 'comuni.indicepa.json',
} as const;
type ImportName = keyof typeof IMPORT_FILES;
type ItemOf<N extends ImportName> = N extends 'places' ? WikidataPlace : N extends 'businesses' ? OsmBusiness : N extends 'farmacie' ? Farmacia : ContattiComune;

const cache = new Map<ImportName, Promise<ImportFile<unknown> | null>>();
export function loadImport<N extends ImportName>(name: N): Promise<ImportFile<ItemOf<N>> | null> {
  if (!cache.has(name)) {
    cache.set(
      name,
      fetch(`${import.meta.env.BASE_URL}data/imported/${IMPORT_FILES[name]}`)
        .then((r) => (r.ok ? (r.json() as Promise<ImportFile<unknown>>) : null))
        .catch(() => null),
    );
  }
  return cache.get(name) as Promise<ImportFile<ItemOf<N>> | null>;
}

/** Hook per i dati di riferimento (farmacie, contatti dei Comuni). `undefined` = in caricamento, `null` = non disponibile. */
export function useImport<N extends ImportName>(name: N) {
  const [data, setData] = useState<ImportFile<ItemOf<N>> | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void loadImport(name).then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [name]);
  return data;
}

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const key = (name: string, istat: string | null) =>
  `${istat}|${normalize(name)
    .replace(/\b(chiesa|basilica|cattedrale|santuario|museo|castello|palazzo|rocca|di|del|della|dei|delle|degli|la|il|lo|le|s|san|santa|santo|santi|ss|e)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()}`;

function toPlace(w: WikidataPlace, meta: ImportMeta): Place {
  const at = `${meta.generatedAt}T00:00:00.000Z`;
  const kind = cap(w.types[0] ?? '');
  const provenance: Provenance = { name: 'Wikidata', url: `https://www.wikidata.org/wiki/${w.qid}`, license: 'CC0 1.0', importedAt: at, wikipedia: w.wikipedia ?? undefined };
  return {
    id: w.id,
    name: cap(w.name),
    category: w.category,
    comuneIstat: w.comuneIstat,
    summary: w.description || kind,
    description: '', // il sommario contiene già la descrizione breve di Wikidata
    history: '',
    geo: { lat: w.lat, lng: w.lng, source: 'Wikidata' },
    officialUrl: w.website ?? undefined,
    photos: w.photo ? [{ url: w.photo.url, credit: w.photo.credit }] : [],
    tags: w.types,
    verifiedInfo: false,
    demo: false,
    status: 'pubblicato',
    createdAt: at,
    updatedAt: at,
    provenance,
  };
}

function toBusiness(o: OsmBusiness, meta: ImportMeta): Business {
  const at = `${meta.generatedAt}T00:00:00.000Z`;
  return {
    id: o.id,
    name: o.name,
    category: o.category,
    comuneIstat: o.comuneIstat,
    description: '',
    address: o.address ?? undefined,
    phone: o.phone ?? undefined,
    email: o.email ?? undefined,
    website: o.website ?? undefined,
    sourceHours: o.openingHours ?? undefined,
    services: o.services,
    photos: [],
    sponsored: false,
    offers: [],
    geo: { lat: o.lat, lng: o.lng, source: 'OpenStreetMap' },
    demo: false,
    status: 'pubblicato',
    createdAt: at,
    updatedAt: at,
    provenance: {
      name: 'OpenStreetMap',
      url: `https://www.openstreetmap.org/${o.osm}`,
      license: 'ODbL 1.0 – © OpenStreetMap contributors',
      importedAt: at,
      note: 'Dati inseriti dalla comunità OpenStreetMap, non verificati dal titolare.',
    },
  };
}

/** Unisce gli elementi importati a una collezione rispettando modifiche ed eliminazioni della redazione. */
function merge<T extends { id: string; name: string; comuneIstat: string | null; createdAt: string; updatedAt: string; provenance?: Provenance }>(
  current: T[],
  incoming: T[],
  dead: Set<string>,
  enrichCurated: (curated: T, imported: T) => T | null,
): T[] | null {
  const byId = new Map(current.map((x) => [x.id, x]));
  const curatedByKey = new Map(current.filter((x) => !x.provenance).map((x) => [key(x.name, x.comuneIstat), x]));
  let changed = false;
  for (const inc of incoming) {
    if (dead.has(inc.id)) continue;
    const curated = curatedByKey.get(key(inc.name, inc.comuneIstat));
    if (curated) {
      const enriched = enrichCurated(curated, inc);
      if (enriched) {
        byId.set(curated.id, enriched);
        changed = true;
      }
      continue;
    }
    const ex = byId.get(inc.id);
    if (!ex) {
      byId.set(inc.id, inc);
      changed = true;
    } else if (ex.provenance && ex.updatedAt === ex.createdAt && ex.provenance.importedAt !== inc.provenance?.importedAt) {
      byId.set(inc.id, inc); // non modificato dalla redazione: aggiornato con la nuova importazione
      changed = true;
    }
  }
  return changed ? [...byId.values()] : null;
}

let running: Promise<void> | null = null;
export function mergeImportedData() {
  // Con un database configurato i dati importati vanno caricati lato server (vedi README).
  if (features.supabase) return Promise.resolve();
  running ??= (async () => {
    const [places, businesses] = await Promise.all([loadImport('places'), loadImport('businesses')]);
    if (places) {
      const next = merge(db.places.all(), places.items.map((w) => toPlace(w, places.meta)), tombstones('places'), (cur, inc) => {
        // Scheda redazionale: aggiunge coordinate e foto verificate se mancano (solo se mai modificata).
        if (cur.geo && cur.photos.length) return null;
        if (cur.updatedAt !== cur.createdAt) return null;
        return { ...cur, geo: cur.geo ?? inc.geo, photos: cur.photos.length ? cur.photos : inc.photos, provenance: undefined };
      });
      if (next) db.places.replaceAll(next);
    }
    if (businesses) {
      const next = merge(db.businesses.all(), businesses.items.map((o) => toBusiness(o, businesses.meta)), tombstones('businesses'), () => null);
      if (next) db.businesses.replaceAll(next);
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

if (typeof window !== 'undefined') window.addEventListener('tc:data-reset', () => void mergeImportedData());
