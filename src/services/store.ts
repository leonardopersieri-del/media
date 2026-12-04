/**
 * Livello dati.
 * - L'interfaccia è sincrona per l'interfaccia utente (cache in memoria + sottoscrizioni).
 * - Persistenza predefinita: localStorage del browser (modalità prototipo, dati per dispositivo).
 * - Se è configurato Supabase (VITE_SUPABASE_URL/ANON_KEY), ogni collezione viene caricata
 *   dal database e le modifiche sono scritte anche sul server (vedi ./supabaseSync.ts).
 */
import { useSyncExternalStore } from 'react';
import type {
  AppNotification,
  AuditEntry,
  Business,
  BusinessRequest,
  DataRequest,
  EventItem,
  NewsArticle,
  Notice,
  Place,
  Report,
  User,
} from '@/types';
import { PLACES_SEED } from '@/data/places';
import { seedBusinesses, seedEvents, seedNews, seedNotices, seedReports, seedTraditions } from '@/data/seed';

export interface CollectionMap {
  news: NewsArticle;
  events: EventItem;
  places: Place;
  businesses: Business;
  notices: Notice;
  reports: Report;
  users: User & { passwordHash?: string; salt?: string };
  notifications: AppNotification;
  audit: AuditEntry;
  businessRequests: BusinessRequest;
  dataRequests: DataRequest;
}
export type CollectionName = keyof CollectionMap;

const SEEDS: { [K in CollectionName]: () => CollectionMap[K][] } = {
  news: seedNews,
  events: () => [...seedTraditions(), ...seedEvents()],
  places: () => PLACES_SEED,
  businesses: seedBusinesses,
  notices: seedNotices,
  reports: seedReports,
  users: () => [],
  notifications: () => [
    {
      id: 'notif-welcome',
      title: 'Benvenuto in Tuscia Connect',
      body: 'Questo è un prototipo: i contenuti contrassegnati come DEMO sono dimostrativi.',
      createdAt: new Date().toISOString(),
      audience: 'tutti',
      kind: 'sistema',
      link: '/integrazioni',
    },
  ],
  audit: () => [],
  businessRequests: () => [],
  dataRequests: () => [],
};

const VERSION = 'v1';
const key = (n: string) => `tc:${VERSION}:${n}`;

export function tombstones(name: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(key(`tombstones:${name}`)) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
function addTombstone(name: string, id: string) {
  const t = tombstones(name);
  t.add(id);
  try {
    localStorage.setItem(key(`tombstones:${name}`), JSON.stringify([...t]));
  } catch {
    /* ignora */
  }
}

type Listener = () => void;
export type RemoteWriter = {
  upsert: (name: CollectionName, item: { id: string }) => Promise<void>;
  remove: (name: CollectionName, id: string) => Promise<void>;
};
let remote: RemoteWriter | null = null;
export const setRemoteWriter = (w: RemoteWriter) => {
  remote = w;
};

class Collection<T extends { id: string }> {
  private items: T[];
  private listeners = new Set<Listener>();
  constructor(
    private name: CollectionName,
    seed: () => T[],
  ) {
    this.items = this.load(seed);
  }
  private load(seed: () => T[]): T[] {
    try {
      const raw = localStorage.getItem(key(this.name));
      if (raw) return JSON.parse(raw) as T[];
    } catch {
      /* storage non disponibile */
    }
    const s = seed();
    this.persist(s);
    return s;
  }
  private persist(items: T[]) {
    try {
      localStorage.setItem(key(this.name), JSON.stringify(items));
    } catch (e) {
      console.warn('Archivio locale pieno o non disponibile', e);
    }
  }
  private emit() {
    this.persist(this.items);
    this.listeners.forEach((l) => l());
  }
  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  all = () => this.items;
  get = (id?: string) => this.items.find((i) => i.id === id);
  upsert(item: T) {
    const i = this.items.findIndex((x) => x.id === item.id);
    this.items = i >= 0 ? this.items.map((x, j) => (j === i ? item : x)) : [item, ...this.items];
    this.emit();
    void remote?.upsert(this.name, item).catch((e) => console.error('Sync remoto fallito', e));
  }
  remove(id: string) {
    // Un elemento importato da una fonte aperta, se eliminato, non va reinserito al prossimo aggiornamento.
    const it = this.items.find((x) => x.id === id) as { provenance?: unknown } | undefined;
    if (it?.provenance) addTombstone(this.name, id);
    this.items = this.items.filter((x) => x.id !== id);
    this.emit();
    void remote?.remove(this.name, id).catch((e) => console.error('Sync remoto fallito', e));
  }
  /** Sostituisce il contenuto (usato dal caricamento remoto). */
  replaceAll(items: T[]) {
    this.items = items;
    this.emit();
  }
  reset() {
    const seed = SEEDS[this.name] as unknown as () => T[];
    this.items = seed();
    this.emit();
  }
}

type Db = { [K in CollectionName]: Collection<CollectionMap[K]> };

export const db = Object.fromEntries(
  (Object.keys(SEEDS) as CollectionName[]).map((n) => [n, new Collection(n, SEEDS[n] as () => { id: string }[])]),
) as unknown as Db;

export function useCollection<K extends CollectionName>(name: K): CollectionMap[K][] {
  const c = db[name];
  return useSyncExternalStore(c.subscribe, c.all, c.all);
}

export function resetAllData() {
  (Object.keys(db) as CollectionName[]).forEach((n) => {
    if (n !== 'users') db[n].reset();
    try {
      localStorage.removeItem(key(`tombstones:${n}`));
    } catch {
      /* ignora */
    }
  });
  window.dispatchEvent(new Event('tc:data-reset'));
}
