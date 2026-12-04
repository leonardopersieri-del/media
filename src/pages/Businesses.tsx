import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, Globe, Heart, Mail, MapPin, Navigation, Phone, Search, Store, Tag, BadgeCheck } from 'lucide-react';
import { BUSINESS_CATEGORIES } from '@/config/categories';
import { COMUNI, getComune } from '@/data/comuni';
import { Badge, Callout, ChipGroup, ComuneTag, DemoBadge, EmptyState, Field, PageHeader, SponsoredBadge } from '@/components/ui';
import { BusinessCard, Cover } from '@/components/cards';
import { MiniMap } from '@/components/map/MiniMap';
import { usePublished } from '@/hooks/useContent';
import { useApp } from '@/state/AppContext';
import { db } from '@/services/store';
import { pushNotification } from '@/services/notifications';
import { cx, directionsUrl, fmtDate, normalize, osmHoursIt, uid } from '@/lib/util';
import type { BusinessCategory, BusinessRequest } from '@/types';
import { NotFound } from './Info';

export function Businesses() {
  const { comune: selComune } = useApp();
  const [params, setParams] = useSearchParams();
  const cat = (params.get('categoria') as BusinessCategory | 'all' | null) || 'all';
  const comune = params.get('comune') ?? selComune ?? '';
  const [q, setQ] = useState('');
  const all = usePublished('businesses');
  const [shown, setShown] = useState(30);
  useEffect(() => {
    setShown(30);
  }, [cat, comune, q]);
  const list = useMemo(
    () =>
      all
        .filter((b) => cat === 'all' || b.category === cat)
        .filter((b) => !comune || b.comuneIstat === comune)
        .filter((b) => !q || normalize(`${b.name} ${b.services.join(' ')} ${b.description}`).includes(normalize(q)))
        .sort((a, b) => Number(b.sponsored) - Number(a.sponsored) || a.name.localeCompare(b.name)),
    [all, cat, comune, q],
  );
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (!v || v === 'all') p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };
  return (
    <>
      <PageHeader eyebrow="Attività e imprese" title="Attività locali" subtitle="Ristoranti, ospitalità, negozi, artigiani, professionisti e imprese del territorio." icon={<Store className="h-7 w-7" />}>
        <Link to="/attivita/registra" className="btn bg-white text-notte-900">
          Registra la tua attività
        </Link>
      </PageHeader>
      <div className="container-tc py-6">
        <Callout tone="demo">
          La directory contiene per ora solo <strong>schede DEMO</strong> con nomi fittizi. Le attività reali entrano in piattaforma tramite richiesta del titolare e verifica della redazione. I contenuti <strong>sponsorizzati</strong> sono sempre etichettati.
        </Callout>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Cerca per nome o servizio…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca attività" />
          </div>
          <select className="input sm:w-64" value={comune} onChange={(e) => set('comune', e.target.value)} aria-label="Filtra per Comune">
            <option value="">Tutti i Comuni</option>
            {COMUNI.map((c) => (
              <option key={c.istat} value={c.istat}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3">
          <ChipGroup ariaLabel="Categoria" options={BUSINESS_CATEGORIES} value={cat} onChange={(v) => set('categoria', v)} allLabel="Tutte" />
        </div>
        <p className="mt-3 text-sm text-slate-500">{list.length} attività</p>
        {list.length ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {list.slice(0, shown).map((b) => (
              <BusinessCard key={b.id} b={b} />
            ))}
          </div>
        ) : (
          <EmptyState title="Nessuna attività trovata" text="Conosci un'attività della zona? Invitala a registrarsi." action={<Link to="/attivita/registra" className="btn-primary">Registra un'attività</Link>} />
        )}
        {list.length > shown && (
          <div className="mt-6 text-center">
            <button className="btn-outline" onClick={() => setShown((n) => n + 60)}>
              Mostra altre attività ({list.length - shown})
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export function BusinessDetail() {
  const { id } = useParams();
  const all = usePublished('businesses');
  const { has, toggle } = useApp();
  const b = all.find((x) => x.id === id);
  if (!b) return <NotFound />;
  const c = getComune(b.comuneIstat);
  const fav = has('favBusinesses', b.id);
  return (
    <div className="container-tc max-w-5xl py-6">
      <Link to="/attivita" className="btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> Attività
      </Link>
      <div className="overflow-hidden rounded-3xl">
        <Cover seed={b.id} kind="town" url={b.photos[0]?.url} alt={b.name} className="aspect-[21/8] w-full" />
      </div>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge className="bg-elettrico-100 text-elettrico-800">{BUSINESS_CATEGORIES[b.category]}</Badge>
            {b.sponsored && <SponsoredBadge />}
            {b.demo && <DemoBadge />}
            {b.claimedBy && (
              <Badge className="bg-emerald-100 text-emerald-800">
                <BadgeCheck className="h-3 w-3" /> Gestita dal titolare
              </Badge>
            )}
          </div>
          <h1 className="text-3xl font-extrabold">{b.name}</h1>
          <ComuneTag istat={b.comuneIstat} className="mt-1" />
        </div>
        <button className={fav ? 'btn bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'btn-outline'} onClick={() => toggle('favBusinesses', b.id)} aria-pressed={fav}>
          <Heart className={cx('h-4 w-4', fav && 'fill-current')} /> {fav ? 'Nei preferiti' : 'Salva'}
        </button>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {b.sponsored && <Callout tone="warn">Questa scheda è un <strong>contenuto sponsorizzato</strong>: l'attività ha acquistato maggiore visibilità sulla piattaforma.</Callout>}
          {b.description && <p className="leading-relaxed text-slate-700">{b.description}</p>}
          {b.provenance && !b.claimedBy && (
            <Callout tone="info" title={`Scheda importata da ${b.provenance.name}`}>
              {b.provenance.note} Licenza {b.provenance.license}.{' '}
              <a className="font-semibold underline" href={b.provenance.url} target="_blank" rel="noopener noreferrer">
                Vedi la fonte
              </a>
              . Se sei il titolare puoi rivendicarla e correggerla.
            </Callout>
          )}
          {b.services.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-extrabold">Servizi offerti</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {b.services.map((s) => (
                  <li key={s} className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {s}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {b.offers.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-extrabold">Offerte e iniziative</h2>
              {b.offers.map((o) => (
                <div key={o.title} className="flex items-center gap-3 rounded-2xl bg-oro-50 p-4 ring-1 ring-oro-200">
                  <Tag className="h-5 w-5 text-oro-700" />
                  <div>
                    <p className="font-semibold">{o.title}</p>
                    {o.until && <p className="text-xs text-slate-600">Valida fino al {fmtDate(o.until)}</p>}
                  </div>
                </div>
              ))}
            </section>
          )}
          {c && (
            <section>
              <h2 className="mb-2 text-lg font-extrabold">Mappa</h2>
              <MiniMap center={b.geo ? [b.geo.lat, b.geo.lng] : [c.lat, c.lng]} highlightIstat={c.istat} zoom={b.geo ? 16 : 11} points={b.geo ? [{ ...b.geo, label: b.name }] : []} />
              <p className="mt-1 text-xs text-slate-500">{b.geo ? `Posizione da ${b.geo.source}.` : 'Posizione esatta non disponibile: è evidenziato il territorio comunale.'}</p>
            </section>
          )}
        </div>
        <aside className="card h-fit space-y-3 p-5">
          <p className="flex gap-3 text-sm">
            <MapPin className="h-5 w-5 shrink-0 text-elettrico-600" /> {b.address ?? 'Indirizzo non disponibile'}
          </p>
          <p className="flex gap-3 text-sm">
            <Clock className="h-5 w-5 shrink-0 text-elettrico-600" />
            {b.hours ? (
              b.hours
            ) : b.sourceHours ? (
              <span>
                {osmHoursIt(b.sourceHours).map((h) => (
                  <span key={h} className="block">
                    {h}
                  </span>
                ))}
                <span className="block text-xs text-slate-500">Orari indicati su {b.provenance?.name ?? 'fonte esterna'}, da verificare</span>
              </span>
            ) : (
              'Orari non disponibili'
            )}
          </p>
          <p className="flex gap-3 text-sm">
            <Phone className="h-5 w-5 shrink-0 text-elettrico-600" /> {b.phone ? <a href={`tel:${b.phone}`}>{b.phone}</a> : 'Telefono non disponibile'}
          </p>
          <p className="flex gap-3 text-sm">
            <Mail className="h-5 w-5 shrink-0 text-elettrico-600" /> {b.email ? <a href={`mailto:${b.email}`}>{b.email}</a> : 'Email non disponibile'}
          </p>
          <p className="flex gap-3 text-sm">
            <Globe className="h-5 w-5 shrink-0 text-elettrico-600" />
            {b.website ? (
              <a href={b.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-elettrico-700">
                Sito web <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              'Sito web non disponibile'
            )}
          </p>
          {(b.address || b.geo) && (
            <a className="btn-primary w-full" href={b.geo ? `https://www.google.com/maps/dir/?api=1&destination=${b.geo.lat},${b.geo.lng}` : directionsUrl(`${b.address}, ${c?.nome}`)} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-4 w-4" /> Indicazioni
            </a>
          )}
          <Link className="btn-outline w-full" to={`/attivita/registra?rivendica=${b.id}`}>
            Sei il titolare? Rivendica la scheda
          </Link>
        </aside>
      </div>
    </div>
  );
}

export function BusinessRegister() {
  const [params] = useSearchParams();
  const claimId = params.get('rivendica');
  const claimed = claimId ? db.businesses.get(claimId) : undefined;
  const { user } = useApp();
  const [sent, setSent] = useState<BusinessRequest | null>(null);
  const [f, setF] = useState({
    type: (claimed ? 'rivendicazione' : 'nuova') as BusinessRequest['type'],
    businessName: claimed?.name ?? '',
    category: (claimed?.category ?? 'ristoranti') as BusinessCategory,
    comuneIstat: claimed?.comuneIstat ?? '056059',
    contactName: user?.name ?? '',
    contactEmail: user?.email ?? '',
    message: '',
    sponsoredRequested: false,
    privacy: false,
    hp: '', // honeypot anti-spam
  });
  const up = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.hp) return; // bot
    const req: BusinessRequest = {
      id: uid('req'),
      type: f.type,
      businessId: claimed?.id,
      businessName: f.businessName.trim(),
      category: f.category,
      comuneIstat: f.comuneIstat,
      contactName: f.contactName.trim(),
      contactEmail: f.contactEmail.trim(),
      message: f.message.trim(),
      createdAt: new Date().toISOString(),
      status: 'in-attesa',
      sponsoredRequested: f.sponsoredRequested,
    };
    db.businessRequests.upsert(req);
    pushNotification({ title: 'Richiesta attività ricevuta', body: `La richiesta per "${req.businessName}" è in attesa di verifica.`, audience: 'comune', comuneIstat: req.comuneIstat, kind: 'sistema' });
    setSent(req);
  };

  if (sent)
    return (
      <div className="container-tc max-w-2xl py-12">
        <div className="card p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-3 text-2xl font-extrabold">Richiesta registrata</h1>
          <p className="mt-2 text-slate-600">
            La richiesta per <strong>{sent.businessName}</strong> è stata salvata ed è in attesa di verifica da parte della redazione (gestore attività). Riceverai una risposta all'indirizzo indicato quando sarà attivo il servizio email.
          </p>
          <Callout tone="info">Nel prototipo le richieste sono visibili nel pannello di gestione → Richieste attività.</Callout>
          <Link to="/attivita" className="btn-primary mt-5">
            Torna alla directory
          </Link>
        </div>
      </div>
    );

  return (
    <>
      <PageHeader eyebrow="Per le imprese" title={claimed ? `Rivendica “${claimed.name}”` : 'Registra la tua attività'} subtitle="Inserimento gratuito nella directory. Dopo la verifica potrai aggiornare dati, orari e pubblicare offerte e iniziative." icon={<Store className="h-7 w-7" />} />
      <form onSubmit={submit} className="container-tc grid max-w-3xl gap-4 py-8">
        <Field label="Tipo di richiesta" htmlFor="br-type">
          <select id="br-type" className="input" value={f.type} onChange={(e) => up({ type: e.target.value as BusinessRequest['type'] })}>
            <option value="nuova">Inserimento di una nuova attività</option>
            <option value="rivendicazione">Rivendicazione di una scheda esistente</option>
            <option value="aggiornamento">Aggiornamento dati</option>
            <option value="offerta">Pubblicazione di un'offerta o iniziativa</option>
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome dell'attività" htmlFor="br-name">
            <input id="br-name" required className="input" value={f.businessName} onChange={(e) => up({ businessName: e.target.value })} maxLength={120} />
          </Field>
          <Field label="Categoria" htmlFor="br-cat">
            <select id="br-cat" className="input" value={f.category} onChange={(e) => up({ category: e.target.value as BusinessCategory })}>
              {Object.entries(BUSINESS_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Comune" htmlFor="br-com">
            <select id="br-com" className="input" value={f.comuneIstat} onChange={(e) => up({ comuneIstat: e.target.value })}>
              {COMUNI.map((c) => (
                <option key={c.istat} value={c.istat}>
                  {c.nome}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nome del referente" htmlFor="br-ref">
            <input id="br-ref" required className="input" value={f.contactName} onChange={(e) => up({ contactName: e.target.value })} autoComplete="name" />
          </Field>
          <Field label="Email del referente" htmlFor="br-mail" hint="Usata solo per comunicazioni sulla richiesta.">
            <input id="br-mail" type="email" required className="input" value={f.contactEmail} onChange={(e) => up({ contactEmail: e.target.value })} autoComplete="email" />
          </Field>
        </div>
        <Field label="Messaggio" htmlFor="br-msg" hint="Descrivi l'attività o le modifiche richieste. Per la rivendicazione indica come possiamo verificare la titolarità (es. partita IVA).">
          <textarea id="br-msg" required rows={5} className="input" value={f.message} onChange={(e) => up({ message: e.target.value })} maxLength={2000} />
        </Field>
        <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={f.hp} onChange={(e) => up({ hp: e.target.value })} />
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded" checked={f.sponsoredRequested} onChange={(e) => up({ sponsoredRequested: e.target.checked })} />
          Desidero informazioni sulla visibilità sponsorizzata (i contenuti sponsorizzati sono sempre etichettati).
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" required className="mt-0.5 h-4 w-4 rounded" checked={f.privacy} onChange={(e) => up({ privacy: e.target.checked })} />
          <span>
            Ho letto l'<Link to="/privacy" className="font-semibold underline">informativa privacy</Link> e acconsento al trattamento dei dati per la gestione della richiesta.
          </span>
        </label>
        <button type="submit" className="btn-primary w-full sm:w-auto">
          Invia richiesta
        </button>
      </form>
    </>
  );
}
