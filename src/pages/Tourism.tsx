import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clock, ExternalLink, Heart, Landmark, MapPin, Navigation, Route, Euro, Search, Info } from 'lucide-react';
import { PLACE_CATEGORIES } from '@/config/categories';
import { ITINERARIES, PLACE_CATEGORY_ORDER } from '@/data/places';
import { COMUNI, FEATURED_COMUNI, getComune, comuneName } from '@/data/comuni';
import { Artwork, Badge, Callout, ChipGroup, ComuneTag, EmptyState, PageHeader, SectionHeader } from '@/components/ui';
import { Cover, PlaceCard } from '@/components/cards';
import { MiniMap } from '@/components/map/MiniMap';
import { usePublished } from '@/hooks/useContent';
import { useApp } from '@/state/AppContext';
import { cx, directionsUrl, normalize } from '@/lib/util';
import type { Place, PlaceCategory } from '@/types';
import { NotFound } from './Info';

const ACCENT: Record<string, string> = {
  notte: 'from-notte-700 to-notte-950',
  oro: 'from-oro-500 to-oro-800',
  terracotta: 'from-terracotta-500 to-terracotta-800',
  elettrico: 'from-elettrico-500 to-notte-800',
  emerald: 'from-emerald-600 to-emerald-900',
};

export function Tourism() {
  const [params, setParams] = useSearchParams();
  const cat = (params.get('categoria') as PlaceCategory | 'all' | null) || 'all';
  const comune = params.get('comune') ?? '';
  const [q, setQ] = useState('');
  const places = usePublished('places');
  const list = useMemo(
    () =>
      places
        .filter((p) => cat === 'all' || p.category === cat)
        .filter((p) => !comune || p.comuneIstat === comune)
        .filter((p) => !q || normalize(`${p.name} ${p.summary} ${p.tags.join(' ')} ${comuneName(p.comuneIstat)}`).includes(normalize(q)))
        // Prima le schede redazionali, poi quelle con foto, poi le altre
        .sort((a, b) => Number(!!a.provenance) - Number(!!b.provenance) || Number(!b.photos.length) - Number(!a.photos.length) || a.name.localeCompare(b.name, 'it')),
    [places, cat, comune, q],
  );
  const [shown, setShown] = useState(24);
  useEffect(() => setShown(24), [cat, comune, q]);
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (!v || v === 'all') p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };
  const cats = PLACE_CATEGORY_ORDER.map((c) => [c, PLACE_CATEGORIES[c]] as [PlaceCategory, string]);

  return (
    <>
      <PageHeader eyebrow="Turismo e scoperta" title="Scopri la Tuscia" subtitle="Borghi, castelli, necropoli etrusche, laghi vulcanici, faggete UNESCO e sapori del territorio." icon={<Landmark className="h-7 w-7" />} />
      <div className="container-tc py-6">
        <section>
          <SectionHeader eyebrow="Itinerari tematici" title="Percorsi consigliati" />
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
            {ITINERARIES.map((it) => (
              <Link key={it.id} to={`/turismo/itinerari/${it.id}`} className={cx('card-hover relative w-[80%] shrink-0 snap-start overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-card sm:w-[45%] lg:w-auto', ACCENT[it.accent])}>
                <Route className="absolute -right-4 -top-4 h-28 w-28 opacity-10" />
                <p className="text-xs font-bold uppercase tracking-widest text-white/70">{it.duration} · {it.stops.length} tappe</p>
                <h3 className="mt-2 font-display text-xl font-extrabold">{it.title}</h3>
                <p className="mt-1 text-sm text-white/80">{it.tagline}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <SectionHeader eyebrow="Città e borghi" title="Comuni in evidenza" to="/comuni" cta="Tutti i 60 Comuni" />
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {FEATURED_COMUNI.map((id) => {
              const c = getComune(id)!;
              return (
                <Link key={id} to={`/comuni/${c.slug}`} className="group relative h-28 w-40 shrink-0 overflow-hidden rounded-2xl">
                  <Artwork seed={c.slug} kind="town" className="h-full w-full transition group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-notte-950/85 to-transparent" />
                  <p className="absolute bottom-2 left-3 font-display font-bold text-white">{c.nome}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-10">
          <SectionHeader eyebrow="Luoghi" title="Tutti i luoghi da visitare" />
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder="Cerca un luogo…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca un luogo" />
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
          <ChipGroup ariaLabel="Categoria di luogo" options={cats} value={cat} onChange={(v) => set('categoria', v)} allLabel="Tutte" />
          <p className="mt-3 text-sm text-slate-500">{list.length} luoghi</p>
          {list.length ? (
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {list.slice(0, shown).map((p) => (
                <PlaceCard key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <EmptyState title="Nessun luogo trovato" text="La redazione può aggiungere nuove schede dal pannello di gestione." />
          )}
          {list.length > shown && (
            <div className="mt-6 text-center">
              <button className="btn-outline" onClick={() => setShown((n) => n + 48)}>
                Mostra altri luoghi ({list.length - shown})
              </button>
            </div>
          )}
        </section>
        <div className="mt-8">
          <Callout tone="info" title="Come sono costruite le schede">
            Le schede redazionali hanno descrizioni e note storiche curate. Le schede segnate “da Wikidata” sono importate dalla banca dati aperta Wikidata (CC0), con coordinate puntuali e, quando disponibili, foto di Wikimedia Commons con autore e licenza. Orari e prezzi vengono pubblicati solo dopo verifica con i gestori; fino ad allora la scheda rimanda ai canali ufficiali. Dove manca una foto con licenza si usa un'illustrazione.
          </Callout>
        </div>
      </div>
    </>
  );
}

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

const pos = (x: Place) => x.geo ?? getComune(x.comuneIstat) ?? null;
export function nearbyPlaces(p: Place, all: Place[], n = 4) {
  const origin = pos(p);
  if (!origin) return all.filter((x) => x.id !== p.id).slice(0, n);
  return all
    .filter((x) => x.id !== p.id && pos(x))
    .map((x) => ({ x, d: distanceKm(origin, pos(x)!) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map(({ x, d }) => ({ ...x, _km: d }));
}

export function PlaceDetail() {
  const { id } = useParams();
  const all = usePublished('places');
  const { has, toggle } = useApp();
  const p = all.find((x) => x.id === id);
  if (!p) return <NotFound />;
  const c = getComune(p.comuneIstat);
  const query = p.address ?? `${p.name}, ${c?.nome ?? 'Provincia di Viterbo'}`;
  const near = nearbyPlaces(p, all);
  const fav = has('favPlaces', p.id);
  return (
    <div className="pb-10">
      <div className="relative">
        <Cover seed={p.id} kind={p.category} url={p.photos[0]?.url} credit={p.photos[0]?.credit} alt={p.name} className="h-72 w-full sm:h-[26rem]" />
        <div className="absolute inset-0 bg-gradient-to-t from-notte-950 via-notte-950/30 to-transparent" />
        <div className="container-tc absolute inset-x-0 bottom-0 pb-7 text-white">
          <Link to="/turismo" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-white/80 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Turismo
          </Link>
          <Badge className="bg-oro-300 text-oro-900">{PLACE_CATEGORIES[p.category]}</Badge>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">{p.name}</h1>
          <p className="mt-2 max-w-2xl text-white/85">{p.summary}</p>
        </div>
      </div>
      {p.photos.length > 1 && (
        <div className="container-tc no-scrollbar mt-4 flex gap-2 overflow-x-auto">
          {p.photos.map((ph) => (
            <figure key={ph.url} className="w-48 shrink-0">
              <img src={ph.url} alt="" className="h-32 w-48 rounded-xl object-cover" loading="lazy" />
              <figcaption className="mt-1 text-[11px] text-slate-500">{ph.credit}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="container-tc mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {p.description && (
            <section>
              <h2 className="mb-2 text-xl font-extrabold">Descrizione</h2>
              <p className="leading-relaxed text-slate-700">{p.description}</p>
            </section>
          )}
          {p.history && (
            <section>
              <h2 className="mb-2 text-xl font-extrabold">Storia</h2>
              <p className="leading-relaxed text-slate-700">{p.history}</p>
            </section>
          )}
          {p.provenance && (
            <Callout tone="info" title={`Scheda importata da ${p.provenance.name}`}>
              Dati aperti ({p.provenance.license}), aggiornati il {new Date(p.provenance.importedAt).toLocaleDateString('it-IT')}. La redazione non ha ancora arricchito questa scheda: orari e prezzi non sono disponibili.{' '}
              <a className="font-semibold underline" href={p.provenance.url} target="_blank" rel="noopener noreferrer">
                Vedi la fonte
              </a>
              {p.provenance.wikipedia && (
                <>
                  {' · '}
                  <a className="font-semibold underline" href={p.provenance.wikipedia} target="_blank" rel="noopener noreferrer">
                    Leggi su Wikipedia
                  </a>
                </>
              )}
            </Callout>
          )}
          <section>
            <h2 className="mb-3 text-xl font-extrabold">Posizione</h2>
            {c && <MiniMap center={p.geo ? [p.geo.lat, p.geo.lng] : [c.lat, c.lng]} highlightIstat={c.istat} zoom={p.geo ? 14 : 11} points={p.geo ? [{ ...p.geo, label: p.name }] : []} />}
            <p className="mt-2 text-xs text-slate-500">
              {p.geo ? `Posizione da ${p.geo.source}.` : `Coordinate puntuali non ancora verificate: è evidenziato il territorio del Comune di ${c?.nome ?? '—'}. Per raggiungere il luogo usa le indicazioni stradali.`}
            </p>
          </section>
          {near.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-extrabold">Nelle vicinanze</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {near.map((x) => (
                  <div key={x.id}>
                    <PlaceCard p={x} />
                    {'_km' in x && (x as { _km: number })._km > 0.5 && <p className="mt-1 text-xs text-slate-500">≈ {Math.round((x as { _km: number })._km * 10) / 10} km in linea d'aria{p.geo && x.geo ? '' : ' (approssimata)'}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-32">
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3">
              <MapPin className="h-5 w-5 shrink-0 text-elettrico-600" />
              <span>
                <strong className="block">{p.address ?? 'Indirizzo in verifica'}</strong>
                <ComuneTag istat={p.comuneIstat} />
              </span>
            </li>
            <li className="flex gap-3">
              <Clock className="h-5 w-5 shrink-0 text-elettrico-600" />
              <span>
                <span className="block text-xs text-slate-500">Orari</span>
                <strong>{p.verifiedInfo && p.hours ? p.hours : 'Non verificati — consulta il sito ufficiale'}</strong>
              </span>
            </li>
            <li className="flex gap-3">
              <Euro className="h-5 w-5 shrink-0 text-elettrico-600" />
              <span>
                <span className="block text-xs text-slate-500">Prezzi</span>
                <strong>{p.verifiedInfo && p.prices ? p.prices : 'Non disponibili'}</strong>
              </span>
            </li>
          </ul>
          <div className="grid gap-2">
            <a className="btn-primary" href={directionsUrl(query)} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-4 w-4" /> Come arrivare
            </a>
            {p.officialUrl && (
              <a className="btn-outline" href={p.officialUrl} target="_blank" rel="noopener noreferrer">
                Sito ufficiale <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <button className={fav ? 'btn bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'btn-outline'} onClick={() => toggle('favPlaces', p.id)} aria-pressed={fav}>
              <Heart className={cx('h-4 w-4', fav && 'fill-current')} /> {fav ? 'Nei preferiti' : 'Salva nei preferiti'}
            </button>
            {c && (
              <Link className="btn-ghost" to={`/comuni/${c.slug}`}>
                Scopri {c.nome}
              </Link>
            )}
          </div>
          <p className="flex gap-1.5 text-[11px] text-slate-500">
            <Info className="mt-0.5 h-3 w-3 shrink-0" /> Le indicazioni aprono un servizio di navigazione esterno con il nome del luogo come destinazione.
          </p>
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
            {p.tags.map((t) => (
              <Badge key={t} className="bg-slate-100 text-slate-600">
                #{t}
              </Badge>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function ItineraryDetail() {
  const { id } = useParams();
  const all = usePublished('places');
  const it = ITINERARIES.find((x) => x.id === id);
  if (!it) return <NotFound />;
  const stops = it.stops.map((s) => all.find((p) => p.id === s)).filter((x): x is Place => !!x);
  const coords = stops.map((s) => getComune(s.comuneIstat)).filter((c, i, arr) => c && arr.findIndex((x) => x?.istat === c.istat) === i) as NonNullable<ReturnType<typeof getComune>>[];
  const center: [number, number] = coords.length ? [coords.reduce((a, c) => a + c.lat, 0) / coords.length, coords.reduce((a, c) => a + c.lng, 0) / coords.length] : [42.42, 12.1];
  return (
    <div className="pb-10">
      <div className={cx('bg-gradient-to-br text-white', ACCENT[it.accent])}>
        <div className="container-tc py-10">
          <Link to="/turismo" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-white/80 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Turismo
          </Link>
          <p className="text-xs font-bold uppercase tracking-widest text-white/70">Itinerario · {it.duration}</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">{it.title}</h1>
          <p className="mt-2 max-w-2xl text-white/85">{it.description}</p>
        </div>
      </div>
      <div className="container-tc mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <ol className="relative space-y-4 border-l-2 border-dashed border-oro-300 pl-6">
          {stops.map((s, i) => (
            <li key={s.id} className="relative">
              <span className="absolute -left-[37px] top-4 grid h-7 w-7 place-items-center rounded-full bg-notte-900 text-xs font-bold text-white ring-4 ring-slate-50">{i + 1}</span>
              <Link to={`/turismo/luoghi/${s.id}`} className="card card-hover flex gap-4 p-3">
                <Artwork seed={s.id} kind={s.category} className="h-24 w-28 shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase text-oro-700">{PLACE_CATEGORIES[s.category]}</p>
                  <h3 className="font-display font-bold">{s.name}</h3>
                  <p className="line-clamp-2 text-sm text-slate-600">{s.summary}</p>
                  <ComuneTag istat={s.comuneIstat} />
                </div>
              </Link>
            </li>
          ))}
        </ol>
        <aside className="h-fit space-y-3 lg:sticky lg:top-32">
          <MiniMap center={center} zoom={9} height={380} points={coords.map((c) => ({ lat: c.lat, lng: c.lng, label: c.nome }))} path={coords.map((c) => [c.lat, c.lng])} />
          <p className="text-xs text-slate-500">La linea collega i centri dei Comuni toccati dall'itinerario, nell'ordine delle tappe: non è un percorso stradale.</p>
          {coords.length > 1 && (
            <a
              className="btn-primary w-full"
              href={`https://www.google.com/maps/dir/${coords.map((c) => encodeURIComponent(`${c.nome}, VT`)).join('/')}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Navigation className="h-4 w-4" /> Apri il percorso nel navigatore
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}
