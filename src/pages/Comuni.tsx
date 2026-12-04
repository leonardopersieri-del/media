import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, ExternalLink, MapPin, Search, Star, Ruler, Mail, Landmark, CalendarDays, Newspaper, Store, ChevronRight, Phone, Cross, Navigation } from 'lucide-react';
import { COMUNI, COMUNE_INTRO, FEATURED_COMUNI, getComuneBySlug, INDICEPA_URL, SERVIZI_COMUNALI } from '@/data/comuni';
import { Artwork, Callout, EmptyState, PageHeader, SectionHeader } from '@/components/ui';
import { BusinessCard, EventCard, NewsCard, PlaceCard } from '@/components/cards';
import { MiniMap } from '@/components/map/MiniMap';
import { WeatherMini } from '@/components/WeatherWidgets';
import { usePublished, isUpcoming, sortByStart } from '@/hooks/useContent';
import { useApp } from '@/state/AppContext';
import { normalize, cx, directionsUrl } from '@/lib/util';
import { useImport } from '@/services/importedData';
import { NotFound } from './Info';

export function ComuniList() {
  const [q, setQ] = useState('');
  const places = usePublished('places');
  const list = useMemo(() => COMUNI.filter((c) => normalize(c.nome).includes(normalize(q))), [q]);
  return (
    <>
      <PageHeader eyebrow="Territorio" title="I 60 Comuni della Provincia di Viterbo" subtitle="Ogni Comune ha una pagina con informazioni generali, notizie, eventi, luoghi, attività, servizi e mappa." icon={<Building2 className="h-7 w-7" />} />
      <div className="container-tc py-6">
        <div className="relative mb-5 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Cerca un Comune…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca un Comune" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((c) => {
            const n = places.filter((p) => p.comuneIstat === c.istat).length;
            return (
              <Link key={c.istat} to={`/comuni/${c.slug}`} className="card card-hover flex items-center gap-3 p-3">
                <Artwork seed={c.slug} kind="town" className="h-14 w-14 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 font-display font-bold">
                    {c.nome} {c.capoluogo && <Star className="h-3.5 w-3.5 fill-oro-400 text-oro-400" aria-label="Capoluogo" />}
                    {FEATURED_COMUNI.includes(c.istat) && !c.capoluogo && <span className="sr-only">(in evidenza)</span>}
                  </p>
                  <p className="text-xs text-slate-500">
                    CAP {c.cap[0]} · {Math.round(c.superficieKmq)} km²{n ? ` · ${n} luoghi` : ''}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            );
          })}
        </div>
        <p className="mt-6 text-xs text-slate-500">Fonte: ISTAT — elenco dei Comuni, codici, CAP, superficie e coordinate del centro; confini amministrativi (CC BY 3.0).</p>
      </div>
    </>
  );
}

const TABS = [
  { id: 'panoramica', label: 'Panoramica', icon: MapPin },
  { id: 'notizie', label: 'Notizie', icon: Newspaper },
  { id: 'eventi', label: 'Eventi', icon: CalendarDays },
  { id: 'luoghi', label: 'Luoghi', icon: Landmark },
  { id: 'attivita', label: 'Attività', icon: Store },
  { id: 'servizi', label: 'Servizi e contatti', icon: Building2 },
] as const;

export function ComuneDetail() {
  const { slug } = useParams();
  const c = getComuneBySlug(slug);
  const { comune, setComune } = useApp();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('panoramica');
  const news = usePublished('news', c?.istat, true).filter((n) => n.comuneIstat === c?.istat);
  const events = usePublished('events').filter((e) => e.comuneIstat === c?.istat && isUpcoming(e)).sort(sortByStart);
  const places = usePublished('places')
    .filter((p) => p.comuneIstat === c?.istat)
    .sort((a, b) => Number(!!a.provenance) - Number(!!b.provenance) || Number(!b.photos.length) - Number(!a.photos.length));
  const biz = usePublished('businesses').filter((b) => b.comuneIstat === c?.istat);
  if (!c) return <NotFound />;
  const isMine = comune === c.istat;

  return (
    <div className="pb-10">
      <div className="relative isolate overflow-hidden bg-notte-950 text-white">
        <Artwork seed={c.slug} kind="town" className="absolute inset-0 -z-10 h-full w-full opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-notte-950 via-notte-950/50 to-notte-950/20" />
        <div className="container-tc pb-8 pt-10 sm:pt-16">
          <Link to="/comuni" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-white/80 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Tutti i Comuni
          </Link>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-elettrico-300">{c.capoluogo ? 'Capoluogo di provincia' : 'Comune della Provincia di Viterbo'}</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">{c.nome}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button onClick={() => setComune(isMine ? null : c.istat)} className={cx('btn', isMine ? 'bg-elettrico-500 text-white' : 'bg-white text-notte-900')} aria-pressed={isMine}>
              <Star className={cx('h-4 w-4', isMine && 'fill-current')} /> {isMine ? 'Il tuo Comune' : 'Imposta come mio Comune'}
            </button>
            <WeatherMini istat={c.istat} />
          </div>
        </div>
      </div>
      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:top-[6.75rem]">
        <div className="container-tc no-scrollbar flex gap-1 overflow-x-auto py-2" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold', tab === t.id ? 'bg-notte-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="container-tc mt-6">
        {tab === 'panoramica' && (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="space-y-6">
              <section className="card p-5">
                <h2 className="mb-2 text-xl font-extrabold">Informazioni generali</h2>
                {COMUNE_INTRO[c.istat] ? (
                  <p className="leading-relaxed text-slate-700">{COMUNE_INTRO[c.istat]}</p>
                ) : (
                  <p className="text-slate-600">La scheda descrittiva di {c.nome} è in preparazione. La redazione può completarla insieme all'amministrazione comunale.</p>
                )}
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs text-slate-500">Codice ISTAT</dt>
                    <dd className="font-semibold">{c.istat}</dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs text-slate-500">CAP</dt>
                    <dd className="font-semibold">{c.cap.join(', ')}</dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="flex items-center gap-1 text-xs text-slate-500">
                      <Ruler className="h-3 w-3" /> Superficie
                    </dt>
                    <dd className="font-semibold">{c.superficieKmq.toLocaleString('it-IT')} km²</dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs text-slate-500">Provincia</dt>
                    <dd className="font-semibold">Viterbo (VT)</dd>
                  </div>
                </dl>
              </section>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  ['luoghi', places.length, 'Luoghi'],
                  ['eventi', events.length, 'Eventi'],
                  ['notizie', news.length, 'Notizie'],
                  ['attivita', biz.length, 'Attività'],
                ].map(([id, n, l]) => (
                  <button key={id as string} onClick={() => setTab(id as typeof tab)} className="card card-hover p-4 text-left">
                    <p className="font-display text-3xl font-extrabold">{n}</p>
                    <p className="text-sm text-slate-600">{l}</p>
                  </button>
                ))}
              </div>
              {places.length > 0 && (
                <section>
                  <SectionHeader title="Da non perdere" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    {places.slice(0, 2).map((p) => (
                      <PlaceCard key={p.id} p={p} />
                    ))}
                  </div>
                </section>
              )}
            </div>
            <aside className="space-y-3">
              <MiniMap center={[c.lat, c.lng]} highlightIstat={c.istat} zoom={11} height={320} />
              <Link to={`/mappa?comune=${c.istat}`} className="btn-outline w-full">
                Apri nella mappa interattiva
              </Link>
            </aside>
          </div>
        )}
        {tab === 'notizie' && (news.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{news.map((a) => <NewsCard key={a.id} a={a} />)}</div> : <EmptyState title={`Nessuna notizia per ${c.nome}`} />)}
        {tab === 'eventi' &&
          (events.length ? (
            <div className="grid gap-3 md:grid-cols-2">{events.map((e) => <EventCard key={e.id} e={e} horizontal />)}</div>
          ) : (
            <EmptyState title={`Nessun evento in programma a ${c.nome}`} action={<Link to="/eventi" className="btn-outline">Eventi in provincia</Link>} />
          ))}
        {tab === 'luoghi' && (places.length ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{places.slice(0, 24).map((p) => <PlaceCard key={p.id} p={p} />)}</div>
            {places.length > 24 && (
              <div className="mt-6 text-center">
                <Link to={`/turismo?comune=${c.istat}`} className="btn-outline">
                  Vedi tutti i {places.length} luoghi di {c.nome}
                </Link>
              </div>
            )}
          </>
        ) : <EmptyState title={`Nessuna scheda turistica per ${c.nome}`} text="La redazione può aggiungere schede dal pannello di gestione." />)}
        {tab === 'attivita' && (biz.length ? (
          <>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{biz.slice(0, 30).map((b) => <BusinessCard key={b.id} b={b} />)}</div>
            {biz.length > 30 && (
              <div className="mt-6 text-center">
                <Link to={`/attivita?comune=${c.istat}`} className="btn-outline">
                  Vedi tutte le {biz.length} attività di {c.nome}
                </Link>
              </div>
            )}
          </>
        ) : <EmptyState title={`Nessuna attività registrata a ${c.nome}`} action={<Link to="/attivita/registra" className="btn-primary">Registra un'attività</Link>} />)}
        {tab === 'servizi' && (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <section>
              <h2 className="mb-3 text-xl font-extrabold">Servizi comunali</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {SERVIZI_COMUNALI.map((s) => (
                  <li key={s.id} className="card p-4">
                    <p className="font-semibold">{s.label}</p>
                    <p className="text-sm text-slate-600">{s.hint}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-slate-500">Procedure, orari degli sportelli e modulistica sono pubblicati sul sito istituzionale del Comune, che fa sempre fede.</p>
            </section>
            <aside className="space-y-4">
              <ContattiComuneCard istat={c.istat} nome={c.nome} />
            </aside>
          </div>
        )}
        {tab === 'servizi' && <FarmacieComune istat={c.istat} nome={c.nome} />}
      </div>
    </div>
  );
}

function ContattiComuneCard({ istat, nome }: { istat: string; nome: string }) {
  const data = useImport('comuni');
  const k = data?.items.find((x) => x.istat === istat);
  return (
    <div className="card h-fit space-y-3 p-5">
      <h2 className="text-lg font-extrabold">Contatti istituzionali</h2>
      {data === undefined && <p className="text-sm text-slate-500">Caricamento…</p>}
      {data !== undefined && !k && (
        <>
          <Callout tone="info">I contatti ufficiali di {nome} non sono disponibili in questo momento. Fonte di riferimento: IndicePA, il registro ufficiale delle Pubbliche Amministrazioni.</Callout>
          <a href={INDICEPA_URL} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
            Cerca su IndicePA <ExternalLink className="h-4 w-4" />
          </a>
        </>
      )}
      {k && (
        <>
          <ul className="space-y-2.5 text-sm">
            <li className="flex gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-elettrico-600" /> {k.indirizzo}
            </li>
            {k.pec && (
              <li className="flex gap-2">
                <Mail className="h-4 w-4 shrink-0 text-elettrico-600" />
                <span className="min-w-0 break-all">
                  <span className="block text-xs text-slate-500">PEC</span>
                  <a className="font-semibold text-elettrico-700" href={`mailto:${k.pec}`}>
                    {k.pec}
                  </a>
                </span>
              </li>
            )}
            {k.email && (
              <li className="flex gap-2">
                <Mail className="h-4 w-4 shrink-0 text-elettrico-600" />
                <span className="min-w-0 break-all">
                  <span className="block text-xs text-slate-500">Email</span>
                  <a className="font-semibold text-elettrico-700" href={`mailto:${k.email}`}>
                    {k.email}
                  </a>
                </span>
              </li>
            )}
            {k.responsabile && (
              <li className="flex gap-2">
                <Building2 className="h-4 w-4 shrink-0 text-elettrico-600" /> {k.responsabile.titolo}: {k.responsabile.nome}
              </li>
            )}
            <li className="text-xs text-slate-500">Codice fiscale {k.codiceFiscale} · Codice IPA {k.codiceIPA}</li>
          </ul>
          {k.sito && (
            <a href={k.sito} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
              Sito istituzionale <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <p className="text-xs text-slate-500">
            Fonte: IndicePA (AgID, CC BY 4.0), dati aggiornati dall'ente il {new Date(k.aggiornatoIPA).toLocaleDateString('it-IT')}.
          </p>
        </>
      )}
      <p className="flex items-center gap-2 text-xs text-slate-500">
        <Phone className="h-3.5 w-3.5" /> Emergenze: 112 · Guardia medica e numeri sanitari: ASL di Viterbo.
      </p>
    </div>
  );
}

function FarmacieComune({ istat, nome }: { istat: string; nome: string }) {
  const data = useImport('farmacie');
  if (!data) return null;
  const list = data.items.filter((f) => f.comuneIstat === istat);
  return (
    <section className="mt-8">
      <h2 className="mb-1 flex items-center gap-2 text-xl font-extrabold">
        <Cross className="h-5 w-5 text-emerald-600" /> Farmacie a {nome}
      </h2>
      <p className="mb-3 text-sm text-slate-500">Turni e orari non sono inclusi nei dati ufficiali: verificali con la farmacia o con l'ASL di Viterbo.</p>
      {list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((f) => (
            <li key={f.id} className="card p-4">
              <p className="font-semibold">{f.nome}</p>
              <p className="text-sm text-slate-600">
                {f.indirizzo}
                {f.frazione ? ` · ${f.frazione}` : ''}
              </p>
              <a className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-elettrico-700" href={f.geo ? `https://www.google.com/maps/dir/?api=1&destination=${f.geo.lat},${f.geo.lng}` : directionsUrl(`${f.indirizzo}, ${f.cap} ${nome}`)} target="_blank" rel="noopener noreferrer">
                <Navigation className="h-4 w-4" /> Indicazioni
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-600">Nessuna farmacia risulta nell'elenco ufficiale per questo Comune: la più vicina è in un Comune limitrofo.</p>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Fonte: {data.meta.source} ({data.meta.license}), aggiornato il {new Date(data.meta.generatedAt).toLocaleDateString('it-IT')}.
      </p>
    </section>
  );
}

