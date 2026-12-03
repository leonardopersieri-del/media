import { useMemo } from 'react';
import { useCollection } from '@/services/store';
import type { EventItem } from '@/types';
import { weekendRange } from '@/lib/util';

/** Contenuti pubblicati, con eventuale priorità/filtro per Comune selezionato. */
export function usePublished<K extends 'news' | 'events' | 'places' | 'businesses' | 'notices'>(name: K, comune?: string | null, strict = false) {
  const all = useCollection(name);
  return useMemo(() => {
    const pub = all.filter((x) => x.status === 'pubblicato');
    if (!comune) return pub;
    const local = pub.filter((x) => x.comuneIstat === comune || x.comuneIstat === null);
    return strict ? local : [...local, ...pub.filter((x) => x.comuneIstat !== comune && x.comuneIstat !== null)];
  }, [all, comune, strict]);
}

export const isUpcoming = (e: EventItem, from = Date.now()) => new Date(e.end ?? e.start).getTime() >= from;
export const sortByStart = (a: EventItem, b: EventItem) => a.start.localeCompare(b.start);

export function inRange(e: EventItem, start: Date, end: Date) {
  const s = new Date(e.start).getTime();
  const en = new Date(e.end ?? e.start).getTime();
  return en >= start.getTime() && s <= end.getTime();
}

export function weekendEvents(events: EventItem[]) {
  const { start, end } = weekendRange();
  return events.filter((e) => inRange(e, start, end)).sort(sortByStart);
}

export function activeNotices<T extends { validFrom: string; validTo?: string }>(list: T[]) {
  const now = Date.now();
  return list.filter((n) => new Date(n.validFrom).getTime() <= now && (!n.validTo || new Date(n.validTo).getTime() >= now));
}
