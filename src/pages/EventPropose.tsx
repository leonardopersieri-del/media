import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, CheckCircle2 } from 'lucide-react';
import { EVENT_CATEGORIES } from '@/config/categories';
import { COMUNI } from '@/data/comuni';
import { Field, PageHeader } from '@/components/ui';
import { db } from '@/services/store';
import { useApp } from '@/state/AppContext';
import { romeWallToIso } from '@/lib/icsParse';
import { uid } from '@/lib/util';
import type { EventCategory, EventItem } from '@/types';

const RATE_KEY = 'tc:event-proposals';
function recentCount() {
  try {
    return (JSON.parse(localStorage.getItem(RATE_KEY) ?? '[]') as number[]).filter((t) => Date.now() - t < 3600_000).length;
  } catch {
    return 0;
  }
}
function recordProposal() {
  try {
    const t = (JSON.parse(localStorage.getItem(RATE_KEY) ?? '[]') as number[]).filter((x) => Date.now() - x < 3600_000);
    localStorage.setItem(RATE_KEY, JSON.stringify([...t, Date.now()]));
  } catch {
    /* ignora */
  }
}

/** "2026-10-18T16:00" (ora di Roma, dal campo datetime-local) → ISO UTC */
function localToIso(v: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);
  return m ? romeWallToIso(+m[1], +m[2], +m[3], +m[4], +m[5]) : '';
}

export function EventPropose() {
  const { user, comune } = useApp();
  const [sent, setSent] = useState<EventItem | null>(null);
  const [err, setErr] = useState('');
  const [f, setF] = useState({
    title: '',
    category: 'cultura' as EventCategory,
    comuneIstat: comune ?? '056059',
    start: '',
    end: '',
    venue: '',
    address: '',
    organizer: '',
    description: '',
    free: true,
    priceLabel: '',
    link: '',
    ics: '',
    contactName: user?.name ?? '',
    contactEmail: user?.email ?? '',
    role: false,
    privacy: false,
    hp: '',
  });
  const up = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (f.hp) return;
    if (recentCount() >= 5) return setErr('Hai inviato molte proposte nell\'ultima ora. Riprova più tardi.');
    const start = localToIso(f.start);
    const end = f.end ? localToIso(f.end) : undefined;
    if (!start) return setErr('Indica data e ora di inizio.');
    if (new Date(start).getTime() < Date.now() - 86400000) return setErr('La data di inizio è già passata.');
    if (end && end < start) return setErr('La fine non può precedere l\'inizio.');
    if (f.link && !/^https?:\/\//i.test(f.link.trim())) return setErr('Il link deve iniziare con http:// o https://');
    if (f.ics && !/^(https?|webcal):\/\//i.test(f.ics.trim())) return setErr('L\'indirizzo del calendario deve iniziare con https:// o webcal://');
    const now = new Date().toISOString();
    const ev: EventItem = {
      id: uid('evp'),
      title: f.title.trim(),
      description: f.description.trim(),
      category: f.category,
      comuneIstat: f.comuneIstat,
      start,
      end,
      venue: f.venue.trim(),
      address: f.address.trim() || undefined,
      organizer: f.organizer.trim(),
      price: { free: f.free, label: f.free ? undefined : f.priceLabel.trim() || undefined },
      bookingUrl: f.link.trim() || undefined,
      source: { kind: 'associazione', name: f.organizer.trim(), url: f.link.trim() || undefined, verified: false },
      demo: false,
      status: 'in-moderazione',
      createdAt: now,
      updatedAt: now,
      submission: { channel: 'modulo', at: now, contactName: f.contactName.trim(), contactEmail: f.contactEmail.trim(), sourceUrl: f.ics.trim() || undefined },
    };
    db.events.upsert(ev);
    recordProposal();
    setSent(ev);
  };

  if (sent)
    return (
      <div className="container-tc max-w-2xl py-12">
        <div className="card p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-3 text-2xl font-extrabold">Proposta inviata</h1>
          <p className="mt-2 text-slate-600">
            <strong>{sent.title}</strong> è in attesa di verifica da parte della redazione. Sarà visibile nel calendario dopo l'approvazione.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button className="btn-outline" onClick={() => setSent(null)}>
              Proponi un altro evento
            </button>
            <Link to="/eventi" className="btn-primary">
              Torna agli eventi
            </Link>
          </div>
        </div>
      </div>
    );

  return (
    <>
      <PageHeader eyebrow="Per organizzatori, Pro Loco e associazioni" title="Proponi un evento" subtitle="Segnala gratuitamente un evento nella provincia: dopo una verifica della redazione comparirà nel calendario." icon={<CalendarPlus className="h-7 w-7" />} />
      <form onSubmit={submit} className="container-tc grid max-w-3xl gap-4 py-8">
        <Field label="Titolo dell'evento" htmlFor="ep-title">
          <input id="ep-title" required minLength={5} maxLength={140} className="input" value={f.title} onChange={(e) => up({ title: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoria" htmlFor="ep-cat">
            <select id="ep-cat" className="input" value={f.category} onChange={(e) => up({ category: e.target.value as EventCategory })}>
              {Object.entries(EVENT_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Comune" htmlFor="ep-com">
            <select id="ep-com" className="input" value={f.comuneIstat} onChange={(e) => up({ comuneIstat: e.target.value })}>
              {COMUNI.map((c) => (
                <option key={c.istat} value={c.istat}>
                  {c.nome}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Inizio" htmlFor="ep-start">
            <input id="ep-start" type="datetime-local" required className="input" value={f.start} onChange={(e) => up({ start: e.target.value })} />
          </Field>
          <Field label="Fine (facoltativa)" htmlFor="ep-end">
            <input id="ep-end" type="datetime-local" className="input" value={f.end} onChange={(e) => up({ end: e.target.value })} />
          </Field>
          <Field label="Luogo" htmlFor="ep-venue" hint="Es. Piazza del Plebiscito, Teatro comunale…">
            <input id="ep-venue" required maxLength={120} className="input" value={f.venue} onChange={(e) => up({ venue: e.target.value })} />
          </Field>
          <Field label="Indirizzo (facoltativo)" htmlFor="ep-addr">
            <input id="ep-addr" maxLength={160} className="input" value={f.address} onChange={(e) => up({ address: e.target.value })} />
          </Field>
          <Field label="Organizzatore" htmlFor="ep-org">
            <input id="ep-org" required maxLength={120} className="input" value={f.organizer} onChange={(e) => up({ organizer: e.target.value })} />
          </Field>
          <Field label="Link per informazioni o prenotazioni" htmlFor="ep-link">
            <input id="ep-link" type="url" maxLength={300} className="input" placeholder="https://…" value={f.link} onChange={(e) => up({ link: e.target.value })} />
          </Field>
        </div>
        <Field label="Descrizione" htmlFor="ep-desc">
          <textarea id="ep-desc" required minLength={20} rows={5} maxLength={3000} className="input" value={f.description} onChange={(e) => up({ description: e.target.value })} />
        </Field>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4" checked={f.free} onChange={(e) => up({ free: e.target.checked })} /> Ingresso gratuito
          </label>
          {!f.free && <input className="input max-w-xs" placeholder="Prezzo, es. 10 € intero" maxLength={80} value={f.priceLabel} onChange={(e) => up({ priceLabel: e.target.value })} aria-label="Prezzo" />}
        </div>
        <Field label="Pubblicate un calendario online? (facoltativo)" htmlFor="ep-ics" hint="Indirizzo pubblico in formato iCal (.ics), es. da Google Calendar: la redazione potrà importare anche i vostri prossimi eventi.">
          <input id="ep-ics" type="url" maxLength={500} className="input" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" value={f.ics} onChange={(e) => up({ ics: e.target.value })} />
        </Field>
        <fieldset className="grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">Referente (non pubblicato)</legend>
          <Field label="Nome" htmlFor="ep-cn">
            <input id="ep-cn" required className="input" value={f.contactName} onChange={(e) => up({ contactName: e.target.value })} autoComplete="name" />
          </Field>
          <Field label="Email" htmlFor="ep-ce" hint="Solo per comunicazioni sulla proposta.">
            <input id="ep-ce" type="email" required className="input" value={f.contactEmail} onChange={(e) => up({ contactEmail: e.target.value })} autoComplete="email" />
          </Field>
        </fieldset>
        <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={f.hp} onChange={(e) => up({ hp: e.target.value })} />
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" required className="mt-0.5 h-4 w-4" checked={f.role} onChange={(e) => up({ role: e.target.checked })} />
          Dichiaro di essere l'organizzatore o di essere autorizzato a diffondere queste informazioni, e che sono corrette.
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" required className="mt-0.5 h-4 w-4" checked={f.privacy} onChange={(e) => up({ privacy: e.target.checked })} />
          <span>
            Ho letto l'<Link to="/privacy" className="font-semibold underline">informativa privacy</Link>.
          </span>
        </label>
        {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}
        <button type="submit" className="btn-primary w-full sm:w-auto">
          Invia la proposta
        </button>
      </form>
    </>
  );
}
