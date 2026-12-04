/**
 * Lettura di calendari iCalendar (.ics, RFC 5545) pubblicati da Comuni, Pro Loco e associazioni
 * (es. Google Calendar → "Indirizzo pubblico in formato iCal").
 * Gestisce righe ripiegate, caratteri di escape, date intere e orari con fuso (TZID) o in UTC.
 * Le ricorrenze (RRULE) non vengono espanse: l'evento è importato una volta con la descrizione della regola.
 */
export interface IcsEvent {
  uid: string;
  title: string;
  description: string;
  location: string;
  url?: string;
  start: string; // ISO
  end?: string;
  allDay: boolean;
  recurring?: string;
}
export interface IcsCalendar {
  name?: string;
  events: IcsEvent[];
}

const unescape = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();

/** Converte un'ora "da orologio" di Roma in ISO UTC, tenendo conto dell'ora legale. */
export function romeWallToIso(y: number, mo: number, d: number, h = 0, mi = 0, s = 0): string {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  const offset = (t: number) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(t));
    const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - t;
  };
  let t = guess - offset(guess);
  t = guess - offset(t);
  return new Date(t).toISOString();
}

function parseDate(value: string, params: Record<string, string>): { iso: string; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (!h || params.VALUE === 'DATE') return { iso: romeWallToIso(+y, +mo, +d, 0, 0), allDay: true };
  if (z) return { iso: new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s ?? 0))).toISOString(), allDay: false };
  // Ora locale o con TZID: per i calendari del territorio si assume Europe/Rome.
  return { iso: romeWallToIso(+y, +mo, +d, +h, +mi, +(s ?? 0)), allDay: false };
}

const RRULE_FREQ: Record<string, string> = { DAILY: 'ogni giorno', WEEKLY: 'ogni settimana', MONTHLY: 'ogni mese', YEARLY: 'ogni anno' };

export function parseIcs(text: string): IcsCalendar {
  const lines = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const cal: IcsCalendar = { events: [] };
  let cur: Record<string, { value: string; params: Record<string, string> }> | null = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    if (line === 'BEGIN:VEVENT') {
      cur = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (cur) {
        const st = cur.DTSTART && parseDate(cur.DTSTART.value, cur.DTSTART.params);
        if (st && cur.SUMMARY && (cur.STATUS?.value ?? '') !== 'CANCELLED') {
          const en = cur.DTEND && parseDate(cur.DTEND.value, cur.DTEND.params);
          const freq = /FREQ=(\w+)/.exec(cur.RRULE?.value ?? '')?.[1];
          cal.events.push({
            uid: cur.UID?.value ?? `${cur.SUMMARY.value}-${cur.DTSTART.value}`,
            title: unescape(cur.SUMMARY.value),
            description: unescape(cur.DESCRIPTION?.value ?? '').slice(0, 4000),
            location: unescape(cur.LOCATION?.value ?? ''),
            url: cur.URL?.value,
            start: st.iso,
            // Per gli eventi di giornata intera DTEND è esclusivo: si sottrae un minuto.
            end: en ? (st.allDay ? new Date(new Date(en.iso).getTime() - 60000).toISOString() : en.iso) : undefined,
            allDay: st.allDay,
            recurring: freq ? `Si ripete ${RRULE_FREQ[freq] ?? freq.toLowerCase()} (secondo il calendario di origine)` : undefined,
          });
        }
      }
      cur = null;
      continue;
    }
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const [nameAndParams, value] = [line.slice(0, idx), line.slice(idx + 1)];
    const [name, ...ps] = nameAndParams.split(';');
    const params = Object.fromEntries(ps.map((p) => p.split('=') as [string, string]));
    if (cur) cur[name.toUpperCase()] = { value, params };
    else if (name.toUpperCase() === 'X-WR-CALNAME') cal.name = unescape(value);
  }
  return cal;
}
