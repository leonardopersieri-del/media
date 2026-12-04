export const uid = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');

const dtf = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...o });
export const fmtDate = (iso: string) => dtf({ day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
export const fmtDateShort = (iso: string) => dtf({ day: 'numeric', month: 'short' }).format(new Date(iso));
export const fmtTime = (iso: string) => dtf({ hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
export const fmtDateTime = (iso: string) => `${fmtDate(iso)}, ${fmtTime(iso)}`;
export const fmtWeekday = (iso: string) => dtf({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));

export const relTime = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('it', { numeric: 'auto' });
  if (Math.abs(diff) < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
  if (Math.abs(diff) < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  return rtf.format(-Math.round(diff / 86400), 'day');
};

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Weekend corrente (o prossimo): da venerdì 00:00 a domenica 23:59. */
export const weekendRange = (now = new Date()) => {
  const d = startOfDay(now);
  const dow = d.getDay(); // 0 dom
  const fri = new Date(d);
  if (dow === 0) fri.setDate(d.getDate() - 2);
  else if (dow === 6) fri.setDate(d.getDate() - 1);
  else fri.setDate(d.getDate() + (5 - dow));
  const end = new Date(fri);
  end.setDate(fri.getDate() + 2);
  end.setHours(23, 59, 59);
  return { start: fri, end };
};

export const directionsUrl = (query: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
export const osmSearchUrl = (query: string) => `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`;

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Rende leggibile in italiano un orario in formato OpenStreetMap (es. "Mo-Fr 08:00-13:00; Su off"). */
export function osmHoursIt(s: string) {
  const days: Record<string, string> = { Mo: 'Lun', Tu: 'Mar', We: 'Mer', Th: 'Gio', Fr: 'Ven', Sa: 'Sab', Su: 'Dom', PH: 'festivi' };
  return s
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (d) => days[d])
    .replace(/\boff\b/g, 'chiuso')
    .replace(/24\/7/g, 'sempre aperto')
    .split(/\s*;\s*/)
    .filter(Boolean);
}
