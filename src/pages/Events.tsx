import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock, Euro, ExternalLink, Heart, LayoutList, MapPin, Navigation, Search, Ticket, User, Download, Plus } from 'lucide-react';
import { EVENT_CATEGORIES } from '@/config/categories';
import { Artwork, Badge, Callout, ChipGroup, ComuneTag, DemoBadge, EmptyState, PageHeader, SourceBadge } from '@/components/ui';
import { EventCard } from '@/components/cards';
import { inRange, sortByStart, usePublished } from '@/hooks/useContent';
import { useApp } from '@/state/AppContext';
import { COMUNI, comuneName } from '@/data/comuni';
import { cx, directionsUrl, fmtDate, fmtTime, fmtWeekday, normalize, sameDay, startOfDay, weekendRange } from '@/lib/util';
import { downloadICS, googleCalendarUrl } from '@/lib/ics';
import type { EventCategory, EventItem } from '@/types';
import { NotFound } from './Info';

type When = 'all' | 'oggi' | 'weekend' | 'settimana' | 'mese' | 'giorno';
const WHEN: [Exclude<When, 'all' | 'giorno'>, string][] = [
  ['oggi', 'Oggi'],
  ['weekend', 'Weekend'],
  ['settimana', 'Prossimi 7 giorni'],
  ['mese', 'Prossimi 30 giorni'],
];

function rangeFor(when: When, day?: string): [Date, Date] | null {
  const now = new Date();
  const s = startOfDay(now);
  const add = (d: number) => new Date(s.getTime() + d * 86400000 - 1);
  switch (when) {
    case 'oggi':
      return [s, add(1)];
    case 'weekend': {
      const w = weekendRange(now);
      return [w.start, w.end];
    }
    case 'settimana':
      return [s, add(7)];
    case 'mese':
      return [s, add(30)];
    case 'giorno': {
      if (!day) return null;
      const d = new Date(day + 'T00:00:00');
      return [d, new Date(d.getTime() + 86400000 - 1)];
    }
    default:
      return null;
  }
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function MonthCalendar({ events, selected, onSelect }: { events: EventItem[]; selected?: string; onSelect: (d: string) => void }) {
  const [cursor, setCursor] = useState(() => {
    const d = selected ? new Date(selected) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const first = (cursor.getDay() + 6) % 7; // lunedì = 0
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((first + daysInMonth) / 7) * 7 }, (_, i) => {
    const n = i - first + 1;
    return n >= 1 && n <= daysInMonth ? new Date(cursor.getFullYear(), cursor.getMonth(), n) : null;
  });
  const countFor = (d: Date) => events.filter((e) => inRange(e, d, new Date(d.getTime() + 86400000 - 1))).length;
  const today = new Date();
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <button className="btn-ghost h-9 w-9 p-0" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label="Mese precedente">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="font-display font-bold capitalize">{cursor.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</p>
        <button className="btn-ghost h-9 w-9 p-0" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label="Mese successivo">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-slate-400">
        {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const n = countFor(d);
          const key = ymd(d);
          const isSel = selected === key;
          return (
            <button
              key={i}
              onClick={() => onSelect(key)}
              aria-label={`${fmtDate(d.toISOString())}: ${n} eventi`}
              aria-pressed={isSel}
              className={cx(
                'relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition',
                isSel ? 'bg-notte-900 font-bold text-white' : 'hover:bg-notte-50',
                sameDay(d, today) && !isSel && 'ring-2 ring-elettrico-400',
              )}
            >
              {d.getDate()}
              {n > 0 && <span className={cx('absolute bottom-1 h-1.5 w-1.5 rounded-full', isSel ? 'bg-oro-300' : 'bg-terracotta-500')} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EventsPage() {
  const { comune: selComune } = useApp();
  const [params, setParams] = useSearchParams();
  const when = (params.get('quando') as When) || 'all';
  const day = params.get('giorno') ?? undefined;
  const cat = (params.get('categoria') as EventCategory | 'all' | null) || 'all';
  const comune = params.get('comune') ?? selComune ?? '';
  const [q, setQ] = useState('');
  const [free, setFree] = useState(false);
  const [view, setView] = useState<'lista' | 'calendario'>('lista');
  const all = usePublished('events');

  const set = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === null || v === 'all' || v === '' ? p.delete(k) : p.set(k, v)));
    setParams(p, { replace: true });
  };

  const base = useMemo(
    () =>
      all
        .filter((e) => cat === 'all' || e.category === cat)
        .filter((e) => !comune || e.comuneIstat === comune)
        .filter((e) => !free || e.price.free)
        .filter((e) => !q || normalize(`${e.title} ${e.description} ${e.venue} ${comuneName(e.comuneIstat)}`).includes(normalize(q))),
    [all, cat, comune, free, q],
  );
  const range = rangeFor(when, day);
  const list = useMemo(() => {
    const now = startOfDay(new Date()).getTime();
    return base
      .filter((e) => (range ? inRange(e, range[0], range[1]) : new Date(e.end ?? e.start).getTime() >= now))
      .sort(sortByStart);
  }, [base, range]);

  const grouped = useMemo(() => {
    const m = new Map<string, EventItem[]>();
    list.forEach((e) => {
      const k = ymd(new Date(Math.max(new Date(e.start).getTime(), startOfDay(new Date()).getTime())));
      m.set(k, [...(m.get(k) ?? []), e]);
    });
    return [...m.entries()];
  }, [list]);

  return (
    <>
      <PageHeader eyebrow="Eventi e agenda" title="Cosa succede nella Tuscia" subtitle="Concerti, sagre, teatro, mostre, sport e iniziative istituzionali in tutti i Comuni della provincia." icon={<CalendarDays className="h-7 w-7" />}>
        <div className="flex flex-wrap gap-2">
          <Link to="/agenda" className="btn bg-white text-notte-900">
            <Heart className="h-4 w-4" /> La mia agenda
          </Link>
          <Link to="/eventi/proponi" className="btn bg-white/10 text-white hover:bg-white/20">
            <Plus className="h-4 w-4" /> Proponi un evento
          </Link>
          <div className="inline-flex rounded-xl bg-white/10 p-1" role="tablist" aria-label="Vista">
            {(['lista', 'calendario'] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cx('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold capitalize', view === v ? 'bg-white text-notte-900' : 'text-white')}>
                {v === 'lista' ? <LayoutList className="h-4 w-4" /> : <CalendarDays className="h-4 w-4" />} {v}
              </button>
            ))}
          </div>
        </div>
      </PageHeader>
      <div className="container-tc py-6">
        <Callout tone="demo">
          Gli eventi con etichetta <strong>DEMO</strong> sono dimostrativi. Le <strong>tradizioni ricorrenti</strong> sono reali, con date indicative da confermare sui canali ufficiali.
        </Callout>

        <div className="mt-5 grid gap-6 lg:grid-cols-[300px_1fr]">
          <aside className="space-y-4">
            {view === 'calendario' && <MonthCalendar events={base} selected={day} onSelect={(d) => set({ quando: 'giorno', giorno: d })} />}
            <div className="card space-y-4 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input className="input pl-9" placeholder="Cerca eventi…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca eventi" />
              </div>
              <div>
                <label className="label" htmlFor="ev-comune">
                  Comune
                </label>
                <select id="ev-comune" className="input" value={comune} onChange={(e) => set({ comune: e.target.value })}>
                  <option value="">Tutta la provincia</option>
                  {COMUNI.map((c) => (
                    <option key={c.istat} value={c.istat}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="ev-date">
                  Data specifica
                </label>
                <input id="ev-date" type="date" className="input" value={day ?? ''} onChange={(e) => set({ quando: e.target.value ? 'giorno' : null, giorno: e.target.value || null })} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 rounded" checked={free} onChange={(e) => setFree(e.target.checked)} /> Solo ingresso gratuito
              </label>
            </div>
          </aside>

          <div className="min-w-0 space-y-3">
            <ChipGroup ariaLabel="Periodo" options={WHEN} value={when === 'giorno' ? ('all' as const) : (when as Exclude<When, 'giorno'>)} onChange={(v) => set({ quando: v, giorno: null })} allLabel="Tutti i prossimi" />
            <ChipGroup ariaLabel="Categoria" options={EVENT_CATEGORIES} value={cat} onChange={(v) => set({ categoria: v })} allLabel="Tutte le categorie" />
            <p className="pt-1 text-sm text-slate-500">
              {list.length} eventi{when === 'giorno' && day ? ` il ${fmtDate(day)}` : ''}
              {comune ? ` a ${comuneName(comune)}` : ''}
            </p>
            {grouped.length ? (
              grouped.map(([k, evs]) => (
                <section key={k} className="pt-2">
                  <h2 className="sticky top-16 z-10 -mx-1 mb-2 bg-slate-50/95 px-1 py-1.5 font-display text-sm font-bold capitalize text-notte-700 backdrop-blur lg:top-[6.75rem]">{fmtWeekday(k + 'T12:00:00')}</h2>
                  <div className="grid gap-3">
                    {evs.map((e) => (
                      <EventCard key={e.id} e={e} horizontal />
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <EmptyState title="Nessun evento trovato" text="Modifica i filtri o scegli un altro periodo." action={<button className="btn-outline" onClick={() => setParams({})}>Azzera filtri</button>} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function EventDetail() {
  const { id } = useParams();
  const all = usePublished('events');
  const { has, toggle } = useApp();
  const e = all.find((x) => x.id === id);
  if (!e) return <NotFound />;
  const where = `${e.address ?? e.venue}, ${comuneName(e.comuneIstat)}`;
  const nearby = all.filter((x) => x.id !== e.id && x.comuneIstat === e.comuneIstat).slice(0, 3);
  const fav = has('favEvents', e.id);
  const inAgenda = has('agenda', e.id);
  return (
    <div className="pb-10">
      <div className="relative">
        {e.imageUrl ? <img src={e.imageUrl} alt="" className="h-64 w-full object-cover sm:h-80" /> : <Artwork seed={e.id} kind="town" className="h-64 w-full sm:h-80" />}
        <div className="absolute inset-0 bg-gradient-to-t from-notte-950/80 to-transparent" />
        <div className="container-tc absolute inset-x-0 bottom-0 pb-6 text-white">
          <Link to="/eventi" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-white/80 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Eventi
          </Link>
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge className="bg-white/90 text-notte-900">{EVENT_CATEGORIES[e.category]}</Badge>
            {e.demo && <DemoBadge />}
            {e.recurring && <Badge className="bg-oro-200 text-oro-900">Tradizione ricorrente</Badge>}
          </div>
          <h1 className="max-w-3xl text-3xl font-extrabold sm:text-4xl">{e.title}</h1>
        </div>
      </div>
      <div className="container-tc mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          {e.demo && (
            <div className="mb-4">
              <Callout tone="demo" title="Evento dimostrativo">
                Non corrisponde a un evento reale.
              </Callout>
            </div>
          )}
          {e.recurring && (
            <div className="mb-4">
              <Callout tone="warn" title="Data indicativa">
                {e.recurring}. Data e orari dell'edizione vanno confermati con l'organizzatore ufficiale.
              </Callout>
            </div>
          )}
          <p className="text-[1.05rem] leading-relaxed text-slate-700">{e.description}</p>
          <div className="mt-5">
            <SourceBadge source={e.source} />
          </div>
          {nearby.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-3 text-xl font-extrabold">Altri eventi a {comuneName(e.comuneIstat)}</h2>
              <div className="grid gap-3">
                {nearby.map((x) => (
                  <EventCard key={x.id} e={x} horizontal />
                ))}
              </div>
            </section>
          )}
        </div>
        <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-32">
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3">
              <CalendarDays className="h-5 w-5 shrink-0 text-elettrico-600" />
              <span>
                <strong className="block capitalize">{e.recurring ?? fmtWeekday(e.start)}</strong>
                {!e.recurring && (
                  <span className="text-slate-600">
                    <Clock className="mr-1 inline h-3.5 w-3.5" />
                    {fmtTime(e.start)}
                    {e.end && ` – ${sameDay(new Date(e.start), new Date(e.end)) ? fmtTime(e.end) : `${fmtDate(e.end)} ${fmtTime(e.end)}`}`}
                  </span>
                )}
              </span>
            </li>
            <li className="flex gap-3">
              <MapPin className="h-5 w-5 shrink-0 text-elettrico-600" />
              <span>
                <strong className="block">{e.venue}</strong>
                <ComuneTag istat={e.comuneIstat} />
              </span>
            </li>
            <li className="flex gap-3">
              <User className="h-5 w-5 shrink-0 text-elettrico-600" />
              <span>
                <span className="block text-xs text-slate-500">Organizzatore</span>
                <strong>{e.organizer}</strong>
              </span>
            </li>
            <li className="flex gap-3">
              {e.price.free ? <Ticket className="h-5 w-5 shrink-0 text-emerald-600" /> : <Euro className="h-5 w-5 shrink-0 text-elettrico-600" />}
              <strong>{e.price.free ? 'Ingresso gratuito' : e.price.label ?? 'A pagamento'}</strong>
            </li>
          </ul>
          <div className="grid gap-2">
            {e.bookingUrl ? (
              <a className="btn-accent" href={e.bookingUrl} target="_blank" rel="noopener noreferrer">
                Prenota <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <p className="rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">Link di prenotazione non disponibile</p>
            )}
            <button className={fav ? 'btn bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'btn-outline'} onClick={() => toggle('favEvents', e.id)} aria-pressed={fav}>
              <Heart className={cx('h-4 w-4', fav && 'fill-current')} /> {fav ? 'Nei preferiti' : 'Aggiungi ai preferiti'}
            </button>
            <button className={inAgenda ? 'btn bg-violet-50 text-violet-700 ring-1 ring-violet-200' : 'btn-outline'} onClick={() => toggle('agenda', e.id)} aria-pressed={inAgenda}>
              <CalendarPlus className="h-4 w-4" /> {inAgenda ? 'Nella tua agenda' : 'Aggiungi alla mia agenda'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost text-xs" onClick={() => downloadICS([e], `${e.id}.ics`)}>
                <Download className="h-4 w-4" /> File .ics
              </button>
              <a className="btn-ghost text-xs" href={googleCalendarUrl(e)} target="_blank" rel="noopener noreferrer">
                Google Calendar
              </a>
            </div>
            <a className="btn-primary" href={directionsUrl(where)} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-4 w-4" /> Indicazioni stradali
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
