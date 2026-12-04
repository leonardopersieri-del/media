/**
 * Pannello "Importa contenuti": riempire la piattaforma con dati veri senza inserirli a mano.
 *  - Proposte: eventi inviati da organizzatori e Pro Loco tramite il modulo pubblico.
 *  - Calendari ICS: Google Calendar e simili di Comuni, Pro Loco, teatri, musei.
 *  - Pagina web (AI): estrazione di eventi o notizie dal testo di una pagina, lato server.
 *  - Feed RSS/Atom: comunicati e notizie dei siti istituzionali.
 * Tutto ciò che viene importato diventa una BOZZA: si pubblica solo dopo la revisione.
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarPlus, Check, ExternalLink, FileUp, Globe, Inbox, Rss, Sparkles, X } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import { can } from '@/services/permissions';
import { db, useCollection } from '@/services/store';
import { logAction } from '@/services/audit';
import { comuneName, COMUNI } from '@/data/comuni';
import { EVENT_CATEGORIES, NEWS_CATEGORIES, SOURCE_KIND } from '@/config/categories';
import { Badge, Callout, Field } from '@/components/ui';
import { parseIcs, romeWallToIso, type IcsEvent } from '@/lib/icsParse';
import { aiExtract, fetchText, importHelperAvailable, type AiEvent, type AiNews } from '@/services/importHelper';
import { detectComune } from '@/services/assistant/retrieval';
import { cx, fmtDate, fmtDateTime, normalize } from '@/lib/util';
import { features } from '@/config/env';
import type { EventCategory, EventItem, NewsArticle, NewsCategory, SourceKind } from '@/types';

/** Hash breve e stabile per gli id (evita duplicati a ogni nuova importazione). */
export function shortHash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const IMPORT_KINDS: SourceKind[] = ['istituzionale', 'testata', 'associazione', 'redazione'];
const comuneByName = new Map(COMUNI.map((c) => [normalize(c.nome), c.istat]));
const guessComune = (...texts: (string | undefined)[]) => {
  for (const t of texts) {
    if (!t) continue;
    const exact = comuneByName.get(normalize(t));
    if (exact) return exact;
    const d = detectComune(t);
    if (d) return d;
  }
  return '';
};
const EVENT_GUESS: [RegExp, EventCategory][] = [
  [/concert|musica|jazz|orchestra|coro\b|band\b/i, 'concerti'],
  [/sagra|festa|degustazion|enogastronom/i, 'sagre'],
  [/teatr|spettacol|commedia|prosa/i, 'teatro'],
  [/mostra|esposizion|museo|vernissage/i, 'mostre'],
  [/convegn|conferenz|incontro|presentazione|seminari/i, 'conferenze'],
  [/sport|corsa|maratona|calcio|torneo|trekking|bici/i, 'sport'],
  [/bambin|ragazz|famiglie|laboratori/i, 'bambini'],
  [/consiglio comunale|cerimonia|commemoraz|istituzional/i, 'istituzionali'],
];
const guessCategory = (t: string): EventCategory => EVENT_GUESS.find(([r]) => r.test(t))?.[1] ?? 'cultura';

type Tab = 'proposte' | 'ics' | 'ai' | 'rss';

export function ImportContent() {
  const { user } = useApp();
  const canEvents = can(user?.role, 'events');
  const canNews = can(user?.role, 'news');
  const tabs: { id: Tab; label: string; icon: typeof Inbox; show: boolean }[] = [
    { id: 'proposte', label: 'Proposte ricevute', icon: Inbox, show: canEvents },
    { id: 'ics', label: 'Calendari ICS', icon: CalendarPlus, show: canEvents },
    { id: 'ai', label: 'Da pagina web (AI)', icon: Sparkles, show: canEvents || canNews },
    { id: 'rss', label: 'Feed RSS', icon: Rss, show: canNews },
  ];
  const visible = tabs.filter((t) => t.show);
  const [tab, setTab] = useState<Tab>(visible[0]?.id ?? 'ai');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Importa contenuti</h1>
        <p className="mt-1 text-sm text-slate-600">Raccogli eventi e notizie da fonti esistenti invece di inserirli a mano. Tutto entra come bozza o proposta da verificare: niente viene pubblicato automaticamente.</p>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist">
        {visible.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cx('btn', tab === t.id ? 'bg-notte-900 text-white' : 'bg-white text-notte-900 ring-1 ring-slate-200')}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === 'proposte' && <Proposals />}
      {tab === 'ics' && <IcsImport />}
      {tab === 'ai' && <AiImport canEvents={canEvents} canNews={canNews} />}
      {tab === 'rss' && <RssImport />}
    </div>
  );
}

// ── Proposte dal modulo pubblico ─────────────────────────────────────────────
function Proposals() {
  const { user } = useApp();
  const events = useCollection('events');
  const list = events.filter((e) => e.submission && e.status === 'in-moderazione').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const decide = (ev: EventItem, publish: boolean) => {
    const now = new Date().toISOString();
    db.events.upsert({ ...ev, status: publish ? 'pubblicato' : 'archiviato', updatedAt: now });
    logAction(user!, publish ? 'proposta evento pubblicata' : 'proposta evento respinta', 'events', ev.id, ev.title);
  };
  const toDraft = (ev: EventItem) => {
    db.events.upsert({ ...ev, status: 'bozza', updatedAt: new Date().toISOString() });
    logAction(user!, 'proposta evento spostata in bozze', 'events', ev.id, ev.title);
  };
  if (!list.length)
    return (
      <div className="card p-8 text-center text-sm text-slate-600">
        Nessuna proposta in attesa. Gli organizzatori possono inviarle dalla pagina pubblica{' '}
        <Link to="/eventi/proponi" className="font-semibold underline">
          Proponi un evento
        </Link>
        .
      </div>
    );
  return (
    <div className="space-y-3">
      <Callout tone="warn" title="Prima di pubblicare">
        Verifica data, luogo e organizzatore (ad esempio sul sito o sui canali ufficiali dell'organizzatore). I contatti del referente sono visibili solo allo staff e non vengono mai pubblicati.
      </Callout>
      {list.map((ev) => (
        <article key={ev.id} className="card p-4 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-base font-bold">{ev.title}</p>
              <p className="text-slate-600">
                {EVENT_CATEGORIES[ev.category]} · {comuneName(ev.comuneIstat)} · {fmtDateTime(ev.start)}
                {ev.end ? ` → ${fmtDateTime(ev.end)}` : ''}
              </p>
              <p className="text-slate-600">
                {ev.venue}
                {ev.address ? `, ${ev.address}` : ''} · Organizzatore: {ev.organizer} · {ev.price.free ? 'Gratuito' : ev.price.label ?? 'A pagamento'}
              </p>
              <p className="mt-2 whitespace-pre-line text-slate-800">{ev.description}</p>
              {ev.bookingUrl && (
                <a href={ev.bookingUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex items-center gap-1 text-elettrico-700 underline">
                  {ev.bookingUrl} <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <p className="mt-2 rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600">
                Referente (riservato): {ev.submission?.contactName || '—'} · {ev.submission?.contactEmail || '—'} · inviata il {fmtDateTime(ev.submission!.at)}
              </p>
              {ev.submission?.sourceUrl && (
                <p className="mt-1 text-xs text-slate-600">
                  Calendario dell'organizzatore: <span className="break-all font-mono">{ev.submission.sourceUrl}</span> — importalo dalla scheda “Calendari ICS”.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => decide(ev, true)}>
                <Check className="h-4 w-4" /> Pubblica
              </button>
              <button className="btn-outline" onClick={() => toDraft(ev)}>
                Sposta in bozze per modificarla
              </button>
              <button className="btn-outline" onClick={() => decide(ev, false)}>
                <X className="h-4 w-4" /> Respingi
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

// ── Componenti comuni ────────────────────────────────────────────────────────
function SourcePicker({ kind, setKind, name, setName }: { kind: SourceKind | ''; setKind: (k: SourceKind) => void; name: string; setName: (s: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Tipo di fonte" htmlFor="imp-kind" hint="Indica chi pubblica i contenuti originali.">
        <select id="imp-kind" required className="input" value={kind} onChange={(e) => setKind(e.target.value as SourceKind)}>
          <option value="">Scegli…</option>
          {IMPORT_KINDS.map((k) => (
            <option key={k} value={k}>
              {SOURCE_KIND[k].label.replace(' verificata', '')}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Nome della fonte" htmlFor="imp-name" hint="Es. Comune di Tarquinia, Pro Loco di Bagnoregio.">
        <input id="imp-name" required className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
    </div>
  );
}

function ComuneSelect({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return (
    <select id={id} aria-label="Comune" className={cx('input py-1 text-xs', !value && 'ring-2 ring-amber-400')} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Comune?</option>
      {COMUNI.map((c) => (
        <option key={c.istat} value={c.istat}>
          {c.nome}
        </option>
      ))}
    </select>
  );
}

function ImportedNotice({ n, kind }: { n: number; kind: 'events' | 'news' }) {
  return (
    <Callout tone="ok" title={`${n} ${n === 1 ? 'bozza creata' : 'bozze create'}`}>
      Le trovi in{' '}
      <Link to={kind === 'events' ? '/admin/eventi' : '/admin/notizie'} className="font-semibold underline">
        {kind === 'events' ? 'Eventi' : 'Notizie'}
      </Link>{' '}
      con stato “bozza”: controllale e pubblicale.
    </Callout>
  );
}

// ── Calendari ICS ────────────────────────────────────────────────────────────
type IcsRow = IcsEvent & { pick: boolean; comuneIstat: string; category: EventCategory; exists: boolean };

function IcsImport() {
  const { user } = useApp();
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [rows, setRows] = useState<IcsRow[] | null>(null);
  const [calName, setCalName] = useState('');
  const [kind, setKind] = useState<SourceKind | ''>('');
  const [name, setName] = useState('');
  const [defComune, setDefComune] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const [onlyFuture, setOnlyFuture] = useState(true);

  const load = (raw: string) => {
    setErr('');
    setDone(null);
    if (!/BEGIN:VCALENDAR/.test(raw)) return setErr('Il contenuto non è un calendario iCalendar valido (manca BEGIN:VCALENDAR).');
    const cal = parseIcs(raw);
    const now = Date.now();
    const evs = cal.events.filter((e) => !onlyFuture || new Date(e.end ?? e.start).getTime() >= now).sort((a, b) => a.start.localeCompare(b.start));
    setCalName(cal.name ?? '');
    if (!name && cal.name) setName(cal.name);
    setRows(
      evs.map((e) => {
        const id = `ics-${shortHash(e.uid)}`;
        return { ...e, pick: !db.events.get(id), exists: !!db.events.get(id), comuneIstat: guessComune(e.location, e.title, e.description) || defComune, category: guessCategory(`${e.title} ${e.description}`) };
      }),
    );
    if (!evs.length) setErr(cal.events.length ? 'Il calendario contiene solo eventi passati.' : 'Nessun evento trovato nel calendario.');
  };
  const fromUrl = async () => {
    setBusy(true);
    setErr('');
    try {
      load(await fetchText(url.trim().replace(/^webcal:/i, 'https:')));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const fromFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 3_000_000) return setErr('File troppo grande (max 3 MB).');
    load(await f.text());
  };
  const update = (i: number, p: Partial<IcsRow>) => setRows((r) => r!.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const picked = rows?.filter((r) => r.pick) ?? [];
  const missingComune = picked.filter((r) => !r.comuneIstat).length;

  const doImport = () => {
    if (!kind || !name.trim()) return setErr('Indica tipo e nome della fonte.');
    if (missingComune) return setErr(`Assegna il Comune a ${missingComune} eventi selezionati.`);
    const now = new Date().toISOString();
    for (const r of picked) {
      const id = `ics-${shortHash(r.uid)}`;
      const ev: EventItem = {
        id,
        title: r.title,
        description: [r.description, r.recurring].filter(Boolean).join('\n\n'),
        category: r.category,
        comuneIstat: r.comuneIstat,
        start: r.start,
        end: r.end,
        allDay: r.allDay,
        venue: r.location.split(',')[0] || comuneName(r.comuneIstat),
        address: r.location.includes(',') ? r.location.split(',').slice(1).join(',').trim() : undefined,
        organizer: name.trim(),
        price: { free: false },
        bookingUrl: r.url,
        source: { kind, name: name.trim(), url: url.trim() && /^https?:/i.test(url.trim()) ? url.trim() : r.url, verified: false },
        recurring: r.recurring,
        demo: false,
        status: 'bozza',
        createdAt: now,
        updatedAt: now,
        submission: { channel: 'ics', at: now, sourceUrl: url.trim() || undefined },
      };
      db.events.upsert(ev);
    }
    logAction(user!, 'importazione calendario ICS', 'events', undefined, `${picked.length} eventi da ${name.trim()}`);
    setDone(picked.length);
    setRows(null);
  };

  return (
    <div className="space-y-4">
      <div className="card space-y-4 p-4">
        <p className="text-sm text-slate-600">
          Molti Comuni, Pro Loco, teatri e musei pubblicano un calendario online. In Google Calendar: <em>Impostazioni del calendario → Indirizzo pubblico in formato iCal</em>. Incolla l'indirizzo, carica il file .ics oppure incollane il contenuto.
        </p>
        <div className="flex flex-wrap gap-2">
          <input className="input min-w-0 flex-1" type="url" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Indirizzo del calendario" />
          <button className="btn-primary" disabled={!url.trim() || busy} onClick={fromUrl}>
            <Globe className="h-4 w-4" /> {busy ? 'Scarico…' : 'Leggi'}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="btn-outline cursor-pointer">
            <FileUp className="h-4 w-4" /> Carica file .ics
            <input type="file" accept=".ics,text/calendar" className="sr-only" onChange={(e) => void fromFile(e.target.files?.[0])} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={onlyFuture} onChange={(e) => setOnlyFuture(e.target.checked)} /> Solo eventi futuri
          </label>
          <label className="flex items-center gap-2">
            Comune predefinito: <ComuneSelect id="ics-def" value={defComune} onChange={setDefComune} />
          </label>
        </div>
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Oppure incolla il contenuto del calendario</summary>
          <textarea className="input mt-2 font-mono text-xs" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="BEGIN:VCALENDAR…" aria-label="Contenuto ICS" />
          <button className="btn-outline mt-2" disabled={!text.trim()} onClick={() => load(text)}>
            Analizza
          </button>
        </details>
      </div>
      {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}
      {done !== null && <ImportedNotice n={done} kind="events" />}
      {rows && rows.length > 0 && (
        <div className="card space-y-4 p-4">
          <h2 className="font-display text-lg font-bold">
            {rows.length} eventi {calName && <>in “{calName}”</>}
          </h2>
          <SourcePicker kind={kind} setKind={setKind} name={name} setName={setName} />
          <div className="divide-y divide-slate-100">
            {rows.map((r, i) => (
              <div key={r.uid + i} className="flex flex-wrap items-start gap-3 py-3 text-sm">
                <input type="checkbox" className="mt-1 h-4 w-4" checked={r.pick} onChange={(e) => update(i, { pick: e.target.checked })} aria-label={`Importa ${r.title}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {r.title} {r.exists && <Badge className="bg-slate-100 text-slate-700">già importato</Badge>} {r.recurring && <Badge className="bg-amber-100 text-amber-800">ricorrente</Badge>}
                  </p>
                  <p className="text-slate-600">
                    {r.allDay ? fmtDate(r.start) : fmtDateTime(r.start)} {r.location && `· ${r.location}`}
                  </p>
                </div>
                <ComuneSelect id={`ics-c-${i}`} value={r.comuneIstat} onChange={(v) => update(i, { comuneIstat: v })} />
                <select aria-label="Categoria" className="input w-auto py-1 text-xs" value={r.category} onChange={(e) => update(i, { category: e.target.value as EventCategory })}>
                  {Object.entries(EVENT_CATEGORIES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn-primary" disabled={!picked.length} onClick={doImport}>
              Crea {picked.length} bozze
            </button>
            {missingComune > 0 && <span className="text-sm text-amber-700">{missingComune} eventi senza Comune</span>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Estrazione AI da una pagina web ──────────────────────────────────────────
type AiRow<T> = T & { pick: boolean; comuneIstat: string };

function AiImport({ canEvents, canNews }: { canEvents: boolean; canNews: boolean }) {
  const { user } = useApp();
  const [kind, setKindOut] = useState<'events' | 'news'>(canEvents ? 'events' : 'news');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [notes, setNotes] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [evRows, setEvRows] = useState<AiRow<AiEvent>[] | null>(null);
  const [nwRows, setNwRows] = useState<AiRow<AiNews>[] | null>(null);
  const [srcKind, setSrcKind] = useState<SourceKind | ''>('');
  const [srcName, setSrcName] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const comuniNames = useMemo(() => COMUNI.map((c) => c.nome), []);

  if (!importHelperAvailable())
    return (
      <Callout tone="info" title="Servizio non configurato">
        L'estrazione automatica con l'AI richiede la funzione server <code>import-helper</code> (la chiave del modello resta sul server, mai nel browser) e l'accesso con un account staff su Supabase. Istruzioni nel README, sezione “Importare contenuti”. Nel frattempo puoi usare i calendari ICS e il modulo pubblico “Proponi un evento”.
      </Callout>
    );
  if (!features.supabase)
    return (
      <Callout tone="info" title="Serve l'accesso staff su Supabase">
        La funzione di estrazione verifica il ruolo dell'utente tramite Supabase, che in questa installazione non è configurato.
      </Callout>
    );

  const run = async () => {
    setBusy(true);
    setErr('');
    setDone(null);
    setNotes('');
    try {
      const src = url.trim() ? { url: url.trim() } : { text };
      if (kind === 'events') {
        const r = await aiExtract('events', src, comuniNames);
        setEvRows(r.items.map((x) => ({ ...x, pick: !!x.startDate, comuneIstat: guessComune(x.comune, x.venue, x.address) })));
        setNotes(r.notes);
        setSrcUrl(r.sourceUrl);
      } else {
        const r = await aiExtract('news', src, comuniNames);
        setNwRows(r.items.map((x) => ({ ...x, pick: true, comuneIstat: guessComune(x.comune) })));
        setNotes(r.notes);
        setSrcUrl(r.sourceUrl);
      }
      if (!srcName && url.trim()) setSrcName(new URL(url.trim()).hostname.replace(/^www\./, ''));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const toIso = (d: string, t: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
    if (!m) return '';
    const [h, mi] = /^\d{1,2}:\d{2}$/.test(t) ? t.split(':').map(Number) : [0, 0];
    return romeWallToIso(+m[1], +m[2], +m[3], h, mi);
  };

  const importEvents = () => {
    const picked = evRows!.filter((r) => r.pick);
    if (!srcKind || !srcName.trim()) return setErr('Indica tipo e nome della fonte.');
    if (picked.some((r) => !r.comuneIstat)) return setErr('Assegna il Comune a tutti gli eventi selezionati.');
    const now = new Date().toISOString();
    let n = 0;
    for (const r of picked) {
      const start = toIso(r.startDate, r.startTime);
      if (!start) continue;
      const allDay = !r.startTime;
      const end = r.endDate ? toIso(r.endDate, r.endTime || (allDay ? '23:59' : '')) : undefined;
      const category = (r.category in EVENT_CATEGORIES ? r.category : 'cultura') as EventCategory;
      const warnings = [...r.warnings, ...(allDay ? ['Orario non indicato nella pagina.'] : []), `Testo di origine: “${r.evidence}”`];
      db.events.upsert({
        id: `ai-${shortHash(`${normalize(r.title)}|${r.startDate}`)}`,
        title: r.title,
        description: r.description,
        category,
        comuneIstat: r.comuneIstat,
        start,
        end,
        allDay,
        venue: r.venue || comuneName(r.comuneIstat),
        address: r.address || undefined,
        organizer: r.organizer || srcName.trim(),
        price: { free: r.free, label: r.free ? undefined : r.priceLabel || undefined },
        bookingUrl: r.url || undefined,
        source: { kind: srcKind, name: srcName.trim(), url: r.url || srcUrl || undefined, verified: false },
        demo: false,
        status: 'bozza',
        createdAt: now,
        updatedAt: now,
        submission: { channel: 'ai', at: now, sourceUrl: srcUrl || undefined, warnings },
      });
      n++;
    }
    logAction(user!, 'estrazione AI eventi', 'events', undefined, `${n} bozze da ${srcUrl || 'testo incollato'}`);
    setDone(n);
    setEvRows(null);
  };

  const importNews = () => {
    const picked = nwRows!.filter((r) => r.pick);
    if (!srcKind || !srcName.trim()) return setErr('Indica tipo e nome della fonte.');
    const now = new Date().toISOString();
    for (const r of picked) {
      const category = (r.category in NEWS_CATEGORIES ? r.category : 'locale') as NewsCategory;
      const pub = /^\d{4}-\d{2}-\d{2}$/.test(r.publishedDate) ? toIso(r.publishedDate, '') : now;
      const link = r.url || srcUrl;
      db.news.upsert({
        id: `ai-${shortHash(`${normalize(r.title)}|${link}`)}`,
        title: r.title,
        subtitle: r.summary.split(/(?<=\.)\s/)[0] ?? '',
        body: `${r.summary}${link ? `\n\nTesto completo sul sito della fonte: ${link}` : ''}`,
        category,
        comuneIstat: r.comuneIstat || null,
        publishedAt: pub,
        source: { kind: srcKind, name: srcName.trim(), url: link || undefined, verified: false },
        demo: false,
        status: 'bozza',
        createdAt: now,
        updatedAt: now,
        submission: { channel: 'ai', at: now, sourceUrl: srcUrl || undefined, warnings: r.warnings },
      } satisfies NewsArticle);
    }
    logAction(user!, 'estrazione AI notizie', 'news', undefined, `${picked.length} bozze da ${srcUrl || 'testo incollato'}`);
    setDone(picked.length);
    setNwRows(null);
  };

  return (
    <div className="space-y-4">
      <div className="card space-y-4 p-4">
        <p className="text-sm text-slate-600">
          Incolla l'indirizzo di una pagina (es. “Eventi” o “Notizie” sul sito di un Comune) oppure il testo di un comunicato o di una locandina. L'AI propone gli elementi trovati, con le avvertenze da controllare; tu scegli cosa salvare come bozza.
        </p>
        <div className="flex flex-wrap gap-2">
          {canEvents && (
            <button className={cx('btn', kind === 'events' ? 'bg-notte-900 text-white' : 'bg-white ring-1 ring-slate-200')} onClick={() => setKindOut('events')}>
              Eventi
            </button>
          )}
          {canNews && (
            <button className={cx('btn', kind === 'news' ? 'bg-notte-900 text-white' : 'bg-white ring-1 ring-slate-200')} onClick={() => setKindOut('news')}>
              Notizie
            </button>
          )}
        </div>
        <input className="input" type="url" placeholder="https://www.comune.esempio.vt.it/eventi" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Indirizzo della pagina" />
        <textarea className="input" rows={4} placeholder="…oppure incolla qui il testo" value={text} onChange={(e) => setText(e.target.value)} disabled={!!url.trim()} aria-label="Testo da analizzare" />
        <button className="btn-primary" disabled={busy || (!url.trim() && text.trim().length < 40)} onClick={run}>
          <Sparkles className="h-4 w-4" /> {busy ? 'Analisi in corso…' : 'Estrai'}
        </button>
      </div>
      {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}
      {done !== null && <ImportedNotice n={done} kind={kind} />}
      {notes && <p className="text-sm text-slate-600">Note dell'estrazione: {notes}</p>}
      {kind === 'events' && evRows && evRows.length > 0 && (
        <div className="card space-y-4 p-4">
          <SourcePicker kind={srcKind} setKind={setSrcKind} name={srcName} setName={setSrcName} />
          <div className="divide-y divide-slate-100">
            {evRows.map((r, i) => (
              <div key={i} className="flex flex-wrap items-start gap-3 py-3 text-sm">
                <input type="checkbox" className="mt-1 h-4 w-4" checked={r.pick} disabled={!r.startDate} onChange={(e) => setEvRows((x) => x!.map((y, j) => (j === i ? { ...y, pick: e.target.checked } : y)))} aria-label={`Importa ${r.title}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-slate-600">
                    {r.startDate || 'data mancante'} {r.startTime} {r.endDate && `→ ${r.endDate} ${r.endTime}`} · {[r.venue, r.address].filter(Boolean).join(', ') || 'luogo non indicato'}
                  </p>
                  {r.evidence && <p className="mt-1 text-xs italic text-slate-500">“{r.evidence}”</p>}
                  {r.warnings.map((w) => (
                    <p key={w} className="mt-1 flex items-start gap-1 text-xs text-amber-800">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {w}
                    </p>
                  ))}
                </div>
                <ComuneSelect id={`ai-c-${i}`} value={r.comuneIstat} onChange={(v) => setEvRows((x) => x!.map((y, j) => (j === i ? { ...y, comuneIstat: v } : y)))} />
              </div>
            ))}
          </div>
          <button className="btn-primary" disabled={!evRows.some((r) => r.pick)} onClick={importEvents}>
            Crea {evRows.filter((r) => r.pick).length} bozze
          </button>
        </div>
      )}
      {kind === 'news' && nwRows && nwRows.length > 0 && (
        <div className="card space-y-4 p-4">
          <SourcePicker kind={srcKind} setKind={setSrcKind} name={srcName} setName={setSrcName} />
          <div className="divide-y divide-slate-100">
            {nwRows.map((r, i) => (
              <div key={i} className="flex flex-wrap items-start gap-3 py-3 text-sm">
                <input type="checkbox" className="mt-1 h-4 w-4" checked={r.pick} onChange={(e) => setNwRows((x) => x!.map((y, j) => (j === i ? { ...y, pick: e.target.checked } : y)))} aria-label={`Importa ${r.title}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-slate-600">{r.summary}</p>
                  {r.warnings.map((w) => (
                    <p key={w} className="mt-1 flex items-start gap-1 text-xs text-amber-800">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {w}
                    </p>
                  ))}
                </div>
                <ComuneSelect id={`ain-c-${i}`} value={r.comuneIstat} onChange={(v) => setNwRows((x) => x!.map((y, j) => (j === i ? { ...y, comuneIstat: v } : y)))} />
              </div>
            ))}
          </div>
          <button className="btn-primary" disabled={!nwRows.some((r) => r.pick)} onClick={importNews}>
            Crea {nwRows.filter((r) => r.pick).length} bozze
          </button>
        </div>
      )}
    </div>
  );
}

// ── Feed RSS / Atom ──────────────────────────────────────────────────────────
interface FeedItem {
  id: string;
  title: string;
  summary: string;
  link: string;
  date: string;
  pick: boolean;
  exists: boolean;
  comuneIstat: string;
}

/** Legge un feed RSS 2.0 o Atom con il parser XML del browser. */
export function parseFeed(xml: string): { title: string; items: Omit<FeedItem, 'pick' | 'exists' | 'comuneIstat'>[] } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Il contenuto non è un feed RSS/Atom valido.');
  const txt = (el: Element | null | undefined) => (el?.textContent ?? '').trim();
  const strip = (h: string) => {
    const d = new DOMParser().parseFromString(h, 'text/html');
    return (d.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  };
  const entries = [...doc.querySelectorAll('item, entry')];
  const title = txt(doc.querySelector('channel > title, feed > title'));
  return {
    title,
    items: entries.map((e) => {
      const link = txt(e.querySelector('link')) || e.querySelector('link')?.getAttribute('href') || '';
      const raw = txt(e.querySelector('description, summary, content'));
      const dateStr = txt(e.querySelector('pubDate, published, updated')) || txt(e.getElementsByTagName('dc:date')[0]);
      const d = new Date(dateStr);
      return {
        id: `rss-${shortHash(txt(e.querySelector('guid, id')) || link || txt(e.querySelector('title')))}`,
        title: strip(txt(e.querySelector('title'))),
        summary: strip(raw).slice(0, 600),
        link,
        date: Number.isNaN(d.getTime()) ? '' : d.toISOString(),
      };
    }),
  };
}

function RssImport() {
  const { user } = useApp();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [items, setItems] = useState<FeedItem[] | null>(null);
  const [kind, setKind] = useState<SourceKind | ''>('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<NewsCategory>('istituzionale');
  const [defComune, setDefComune] = useState('');
  const [done, setDone] = useState<number | null>(null);

  const read = async () => {
    setBusy(true);
    setErr('');
    setDone(null);
    try {
      const feed = parseFeed(await fetchText(url.trim()));
      if (!name && feed.title) setName(feed.title);
      setItems(
        feed.items.slice(0, 50).map((x) => {
          const exists = !!db.news.get(x.id);
          return { ...x, exists, pick: !exists, comuneIstat: guessComune(feed.title, x.title) || defComune };
        }),
      );
      if (!feed.items.length) setErr('Il feed non contiene elementi.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const picked = items?.filter((x) => x.pick) ?? [];
  const doImport = () => {
    if (!kind || !name.trim()) return setErr('Indica tipo e nome della fonte.');
    const now = new Date().toISOString();
    for (const x of picked) {
      db.news.upsert({
        id: x.id,
        title: x.title,
        subtitle: x.summary.length > 160 ? `${x.summary.slice(0, 157)}…` : x.summary,
        // Solo l'estratto pubblicato nel feed + link all'originale: il testo completo resta sul sito della fonte.
        body: `${x.summary}${x.link ? `\n\nTesto completo sul sito della fonte: ${x.link}` : ''}`,
        category,
        comuneIstat: x.comuneIstat || null,
        publishedAt: x.date || now,
        source: { kind, name: name.trim(), url: x.link || undefined, verified: false },
        demo: false,
        status: 'bozza',
        createdAt: now,
        updatedAt: now,
        submission: { channel: 'rss', at: now, sourceUrl: url.trim() },
      });
    }
    logAction(user!, 'importazione feed RSS', 'news', undefined, `${picked.length} notizie da ${name.trim()}`);
    setDone(picked.length);
    setItems(null);
  };

  return (
    <div className="space-y-4">
      <div className="card space-y-4 p-4">
        <p className="text-sm text-slate-600">
          Molti siti istituzionali (Comuni, Provincia, Regione, ASL) pubblicano un feed RSS di notizie e comunicati. Vengono importati titolo, estratto e link all'originale, come bozze da rivedere.
        </p>
        <div className="flex flex-wrap gap-2">
          <input className="input min-w-0 flex-1" type="url" placeholder="https://www.esempio.it/feed" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Indirizzo del feed" />
          <button className="btn-primary" disabled={!url.trim() || busy} onClick={read}>
            <Rss className="h-4 w-4" /> {busy ? 'Leggo…' : 'Leggi feed'}
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          Comune predefinito: <ComuneSelect id="rss-def" value={defComune} onChange={setDefComune} />
        </label>
      </div>
      {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}
      {done !== null && <ImportedNotice n={done} kind="news" />}
      {items && items.length > 0 && (
        <div className="card space-y-4 p-4">
          <SourcePicker kind={kind} setKind={setKind} name={name} setName={setName} />
          <Field label="Categoria" htmlFor="rss-cat">
            <select id="rss-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value as NewsCategory)}>
              {Object.entries(NEWS_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <div className="divide-y divide-slate-100">
            {items.map((x, i) => (
              <div key={x.id} className="flex flex-wrap items-start gap-3 py-3 text-sm">
                <input type="checkbox" className="mt-1 h-4 w-4" checked={x.pick} onChange={(e) => setItems((s) => s!.map((y, j) => (j === i ? { ...y, pick: e.target.checked } : y)))} aria-label={`Importa ${x.title}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {x.title} {x.exists && <Badge className="bg-slate-100 text-slate-700">già importata</Badge>}
                  </p>
                  <p className="text-xs text-slate-500">{x.date ? fmtDateTime(x.date) : 'data non indicata'}</p>
                  <p className="line-clamp-2 text-slate-600">{x.summary}</p>
                </div>
                <ComuneSelect id={`rss-c-${i}`} value={x.comuneIstat} onChange={(v) => setItems((s) => s!.map((y, j) => (j === i ? { ...y, comuneIstat: v } : y)))} />
              </div>
            ))}
          </div>
          <button className="btn-primary" disabled={!picked.length} onClick={doImport}>
            Crea {picked.length} bozze
          </button>
        </div>
      )}
    </div>
  );
}
