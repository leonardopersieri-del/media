import type { EventItem } from '@/types';
import { comuneName } from '@/data/comuni';

const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\;');

/** Genera un file iCalendar (RFC 5545) per uno o più eventi. */
export function toICS(events: EventItem[]) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tuscia Connect//Agenda//IT', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@tusciaconnect`,
      `DTSTAMP:${fmt(new Date().toISOString())}`,
      `DTSTART:${fmt(e.start)}`,
      `DTEND:${fmt(e.end ?? new Date(new Date(e.start).getTime() + 2 * 3600_000).toISOString())}`,
      `SUMMARY:${esc((e.demo ? '[DEMO] ' : '') + e.title)}`,
      `LOCATION:${esc(`${e.venue}, ${comuneName(e.comuneIstat)}`)}`,
      `DESCRIPTION:${esc(e.description)}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadICS(events: EventItem[], filename = 'tuscia-connect.ics') {
  const blob = new Blob([toICS(events)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const googleCalendarUrl = (e: EventItem) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent((e.demo ? '[DEMO] ' : '') + e.title)}&dates=${fmt(e.start)}/${fmt(e.end ?? e.start)}&location=${encodeURIComponent(`${e.venue}, ${comuneName(e.comuneIstat)}`)}`;
