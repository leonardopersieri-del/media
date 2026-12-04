import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, GeoJSON, Marker, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Layers, Loader2, MapPin, Search, X, Landmark, CalendarDays, Store, Building2, ChevronRight, AlertCircle, Megaphone } from 'lucide-react';
import { COMUNI, getComune, COMUNE_INTRO } from '@/data/comuni';
import { BUSINESS_CATEGORIES, PLACE_CATEGORIES } from '@/config/categories';
import { useImport } from '@/services/importedData';
import { usePublished, isUpcoming } from '@/hooks/useContent';
import { useCollection } from '@/services/store';
import { loadBoundaries, loadPublicServices, SERVICE_LABELS, type BoundaryFC, type PublicService, type ServiceKind } from '@/services/geo';
import { OSM_ATTR, OSM_TILES } from '@/components/map/MiniMap';
import { useApp } from '@/state/AppContext';
import { cx, normalize } from '@/lib/util';
import type { PlaceCategory } from '@/types';

type LayerKey = 'luoghi' | 'eventi' | 'attivita' | 'segnalazioni' | 'servizi';
const LAYERS: { key: LayerKey; label: string; color: string; icon: typeof MapPin }[] = [
  { key: 'luoghi', label: 'Monumenti e attrazioni', color: '#b8862a', icon: Landmark },
  { key: 'eventi', label: 'Eventi in programma', color: '#c45a3a', icon: CalendarDays },
  { key: 'attivita', label: 'Attività commerciali', color: '#059669', icon: Store },
  { key: 'segnalazioni', label: 'Segnalazioni pubbliche', color: '#e11d48', icon: Megaphone },
  { key: 'servizi', label: 'Servizi pubblici (OSM)', color: '#008cf0', icon: Building2 },
];
const SERVICE_COLORS: Record<ServiceKind, string> = {
  pharmacy: '#16a34a',
  hospital: '#dc2626',
  townhall: '#0a1430',
  police: '#1e3669',
  post_office: '#d1a033',
  library: '#7c3aed',
  train_station: '#008cf0',
};

function FlyTo({ target }: { target: [number, number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target[0], target[1]], target[2], { duration: 0.6 });
  }, [target, map]);
  return null;
}

const countIcon = (n: number, active: boolean) =>
  L.divIcon({
    className: '',
    html: `<div class="tc-marker" style="width:${active ? 34 : 28}px;height:${active ? 34 : 28}px;background:${active ? '#1fa8ff' : '#0a1430'}">${n}</div>`,
    iconSize: [active ? 34 : 28, active ? 34 : 28],
    iconAnchor: [active ? 17 : 14, active ? 17 : 14],
  });

export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const { comune: selComune } = useApp();
  const [fc, setFc] = useState<BoundaryFC | null>(null);
  const [fcError, setFcError] = useState(false);
  const [active, setActive] = useState<Record<LayerKey, boolean>>({ luoghi: true, eventi: true, attivita: true, segnalazioni: false, servizi: false });
  const [placeCat, setPlaceCat] = useState<PlaceCategory | 'all'>('all');
  const [svcKinds, setSvcKinds] = useState<Record<ServiceKind, boolean>>({ pharmacy: true, hospital: true, townhall: true, police: false, post_office: false, library: false, train_station: true });
  const [services, setServices] = useState<{ status: 'idle' | 'loading' | 'ok' | 'error'; data: PublicService[]; msg?: string }>({ status: 'idle', data: [] });
  const [selected, setSelected] = useState<string | null>(params.get('comune') ?? selComune);
  const [target, setTarget] = useState<[number, number, number] | null>(null);
  const [q, setQ] = useState('');
  const [panel, setPanel] = useState(false);

  const places = usePublished('places');
  const events = usePublished('events').filter((e) => isUpcoming(e));
  const businesses = usePublished('businesses');
  const reports = useCollection('reports').filter((r) => r.publicVisible);
  const farmacie = useImport('farmacie');

  useEffect(() => {
    loadBoundaries().then(setFc).catch(() => setFcError(true));
  }, []);
  useEffect(() => {
    if (active.servizi && services.status === 'idle') {
      setServices({ status: 'loading', data: [] });
      loadPublicServices()
        .then((data) => setServices({ status: 'ok', data }))
        .catch((e) => setServices({ status: 'error', data: [], msg: (e as Error).message }));
    }
  }, [active.servizi, services.status]);

  const byComune = useMemo(() => {
    const m = new Map<string, { luoghi: number; eventi: number; attivita: number; segnalazioni: number }>();
    const inc = (id: string | null, k: 'luoghi' | 'eventi' | 'attivita' | 'segnalazioni') => {
      if (!id) return;
      const v = m.get(id) ?? { luoghi: 0, eventi: 0, attivita: 0, segnalazioni: 0 };
      v[k]++;
      m.set(id, v);
    };
    if (active.luoghi) places.filter((p) => placeCat === 'all' || p.category === placeCat).forEach((p) => inc(p.comuneIstat, 'luoghi'));
    if (active.eventi) events.forEach((e) => inc(e.comuneIstat, 'eventi'));
    if (active.attivita) businesses.forEach((b) => inc(b.comuneIstat, 'attivita'));
    if (active.segnalazioni) reports.forEach((r) => inc(r.comuneIstat, 'segnalazioni'));
    return m;
  }, [places, events, businesses, reports, active, placeCat]);

  const select = (istat: string | null, fly = true) => {
    setSelected(istat);
    const p = new URLSearchParams(params);
    if (istat) p.set('comune', istat);
    else p.delete('comune');
    setParams(p, { replace: true });
    const c = getComune(istat);
    if (c && fly) setTarget([c.lat, c.lng, 12]);
  };

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const n = normalize(q);
    const out: { label: string; sub: string; istat: string | null; to?: string }[] = [];
    COMUNI.filter((c) => normalize(c.nome).includes(n)).forEach((c) => out.push({ label: c.nome, sub: 'Comune', istat: c.istat }));
    places.filter((p) => normalize(p.name).includes(n)).forEach((p) => out.push({ label: p.name, sub: PLACE_CATEGORIES[p.category], istat: p.comuneIstat, to: `/turismo/luoghi/${p.id}` }));
    businesses.filter((b) => normalize(b.name).includes(n)).forEach((b) => out.push({ label: b.name, sub: 'Attività', istat: b.comuneIstat, to: `/attivita/${b.id}` }));
    events.filter((e) => normalize(e.title).includes(n)).forEach((e) => out.push({ label: e.title, sub: 'Evento', istat: e.comuneIstat, to: `/eventi/${e.id}` }));
    services.data.filter((s) => normalize(s.name).includes(n)).slice(0, 8).forEach((s) => out.push({ label: s.name, sub: SERVICE_LABELS[s.kind], istat: s.comuneIstat }));
    return out.slice(0, 10);
  }, [q, places, businesses, events, services.data]);

  const sel = getComune(selected);
  const selData = sel
    ? {
        places: places.filter((p) => p.comuneIstat === sel.istat && (placeCat === 'all' || p.category === placeCat)),
        events: events.filter((e) => e.comuneIstat === sel.istat),
        businesses: businesses.filter((b) => b.comuneIstat === sel.istat),
        services: services.data.filter((s) => s.comuneIstat === sel.istat && svcKinds[s.kind]),
        reports: reports.filter((r) => r.comuneIstat === sel.istat),
      }
    : null;

  const controls = (
    <div className="space-y-4">
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
          <Layers className="h-3.5 w-3.5" /> Livelli e legenda
        </p>
        <ul className="space-y-1">
          {LAYERS.map((l) => (
            <li key={l.key}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm hover:bg-slate-50">
                <input type="checkbox" className="h-4 w-4 rounded" checked={active[l.key]} onChange={(e) => setActive({ ...active, [l.key]: e.target.checked })} />
                <span className="grid h-6 w-6 place-items-center rounded-lg text-white" style={{ background: l.color }}>
                  <l.icon className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1">{l.label}</span>
                {l.key === 'servizi' && services.status === 'loading' && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
              </label>
            </li>
          ))}
        </ul>
      </div>
      {active.luoghi && (
        <div>
          <label className="label" htmlFor="map-cat">
            Categoria attrazioni
          </label>
          <select id="map-cat" className="input" value={placeCat} onChange={(e) => setPlaceCat(e.target.value as PlaceCategory | 'all')}>
            <option value="all">Tutte</option>
            {Object.entries(PLACE_CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      )}
      {active.servizi && (
        <div>
          <p className="label">Tipi di servizio pubblico</p>
          <div className="grid grid-cols-2 gap-1">
            {(Object.keys(SERVICE_LABELS) as ServiceKind[]).map((k) => (
              <label key={k} className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" className="h-3.5 w-3.5 rounded" checked={svcKinds[k]} onChange={(e) => setSvcKinds({ ...svcKinds, [k]: e.target.checked })} />
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: SERVICE_COLORS[k] }} />
                {SERVICE_LABELS[k]}
              </label>
            ))}
          </div>
          {services.status === 'error' && (
            <p className="mt-2 flex gap-1.5 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0" /> Servizio OpenStreetMap (Overpass) non raggiungibile: {services.msg}
            </p>
          )}
          {services.status === 'ok' && <p className="mt-2 text-[11px] text-slate-500">{services.data.length} punti da OpenStreetMap (ODbL), dati della comunità: possono essere incompleti.</p>}
        </div>
      )}
      <p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
        I numeri indicano quanti contenuti sono associati a ciascun Comune. Selezionando un Comune compaiono i singoli luoghi (posizione da Wikidata) e attività (posizione da OpenStreetMap) che hanno coordinate; gli altri contenuti restano conteggiati sul centro del Comune. Farmacie: elenco ufficiale del Ministero della Salute; altri servizi pubblici: OpenStreetMap.
      </p>
    </div>
  );

  return (
    <div className="relative h-[calc(100dvh-4rem-4.5rem)] lg:h-[calc(100dvh-6.75rem)]">
      <h1 className="sr-only">Mappa interattiva della Provincia di Viterbo</h1>
      <MapContainer center={[42.45, 12.0]} zoom={9} minZoom={8} className="h-full w-full" zoomControl={false}>
        <TileLayer url={OSM_TILES} attribution={OSM_ATTR} />
        <FlyTo target={target} />
        {fc && (
          <GeoJSON
            key={selected ?? 'none'}
            data={fc}
            style={(f) => ({
              color: f?.properties.istat === selected ? '#1fa8ff' : '#2d4a87',
              weight: f?.properties.istat === selected ? 3 : 1,
              fillColor: f?.properties.istat === selected ? '#1fa8ff' : '#0a1430',
              fillOpacity: f?.properties.istat === selected ? 0.18 : 0.04,
            })}
            onEachFeature={(f, layer) => {
              layer.on('click', () => select(f.properties.istat, false));
              layer.bindTooltip(f.properties.nome, { sticky: true });
            }}
          />
        )}
        {[...byComune.entries()].map(([istat, v]) => {
          const c = getComune(istat);
          const n = v.luoghi + v.eventi + v.attivita + v.segnalazioni;
          if (!c || !n) return null;
          return (
            <Marker key={istat} position={[c.lat, c.lng]} icon={countIcon(n, istat === selected)} eventHandlers={{ click: () => select(istat) }} title={`${c.nome}: ${n} contenuti`} keyboard />
          );
        })}
        {selected && active.luoghi &&
          places
            .filter((p) => p.comuneIstat === selected && p.geo && (placeCat === 'all' || p.category === placeCat))
            .map((p) => (
              <CircleMarker key={p.id} center={[p.geo!.lat, p.geo!.lng]} radius={6} pathOptions={{ color: '#fff', weight: 1.5, fillColor: '#d1a033', fillOpacity: 0.95 }}>
                <Popup>
                  <p className="text-xs font-bold uppercase text-amber-700">{PLACE_CATEGORIES[p.category]}</p>
                  <p className="font-semibold">{p.name}</p>
                  <Link to={`/turismo/luoghi/${p.id}`} className="text-xs">
                    Apri la scheda
                  </Link>
                </Popup>
              </CircleMarker>
            ))}
        {selected && active.attivita &&
          businesses
            .filter((b) => b.comuneIstat === selected && b.geo)
            .map((b) => (
              <CircleMarker key={b.id} center={[b.geo!.lat, b.geo!.lng]} radius={5} pathOptions={{ color: '#fff', weight: 1.5, fillColor: '#059669', fillOpacity: 0.95 }}>
                <Popup>
                  <p className="text-xs font-bold uppercase text-emerald-700">{BUSINESS_CATEGORIES[b.category]}</p>
                  <p className="font-semibold">{b.name}</p>
                  <Link to={`/attivita/${b.id}`} className="text-xs">
                    Apri la scheda
                  </Link>
                </Popup>
              </CircleMarker>
            ))}
        {active.servizi &&
          svcKinds.pharmacy &&
          (farmacie?.items ?? [])
            .filter((f) => f.geo)
            .map((f) => (
              <CircleMarker key={f.id} center={[f.geo!.lat, f.geo!.lng]} radius={6} pathOptions={{ color: '#fff', weight: 1.5, fillColor: SERVICE_COLORS.pharmacy, fillOpacity: 0.95 }}>
                <Popup>
                  <p className="text-xs font-bold uppercase" style={{ color: SERVICE_COLORS.pharmacy }}>
                    Farmacia
                  </p>
                  <p className="font-semibold">{f.nome}</p>
                  <p className="text-xs">{f.indirizzo}</p>
                  <p className="text-xs text-slate-500">Fonte: Ministero della Salute. Turni e orari da verificare.</p>
                </Popup>
              </CircleMarker>
            ))}
        {active.servizi &&
          services.data
            .filter((s) => svcKinds[s.kind] && !(s.kind === 'pharmacy' && farmacie))
            .map((s) => (
              <CircleMarker key={s.id} center={[s.lat, s.lng]} radius={6} pathOptions={{ color: '#fff', weight: 1.5, fillColor: SERVICE_COLORS[s.kind], fillOpacity: 0.95 }}>
                <Popup>
                  <p className="text-xs font-bold uppercase" style={{ color: SERVICE_COLORS[s.kind] }}>
                    {SERVICE_LABELS[s.kind]}
                  </p>
                  <p className="font-semibold">{s.name}</p>
                  {s.tags['addr:street'] && (
                    <p className="text-xs">
                      {s.tags['addr:street']} {s.tags['addr:housenumber'] ?? ''}
                    </p>
                  )}
                  {s.tags.opening_hours && <p className="text-xs">Orari (OSM): {s.tags.opening_hours}</p>}
                  <a href={`https://www.openstreetmap.org/${s.id}`} target="_blank" rel="noopener noreferrer" className="text-xs">
                    Vedi su OpenStreetMap
                  </a>
                </Popup>
              </CircleMarker>
            ))}
      </MapContainer>

      {fcError && <div className="absolute left-1/2 top-3 z-[500] -translate-x-1/2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 shadow">Confini comunali non disponibili</div>}

      {/* Barra di ricerca */}
      <div className="absolute left-3 right-3 top-3 z-[500] sm:right-auto sm:w-96">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input h-12 pl-9 pr-24 shadow-lg" placeholder="Cerca un Comune, luogo, attività…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca sulla mappa" />
          <button className="btn-primary absolute right-1.5 top-1.5 h-9 px-3 text-xs lg:hidden" onClick={() => setPanel(true)}>
            <Layers className="h-4 w-4" /> Filtri
          </button>
        </div>
        {results.length > 0 && (
          <ul className="mt-2 max-h-72 overflow-y-auto rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
            {results.map((r, i) => (
              <li key={i}>
                <button
                  className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm hover:bg-notte-50"
                  onClick={() => {
                    select(r.istat);
                    setQ('');
                  }}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{r.label}</span>
                    <span className="text-xs text-slate-500">
                      {r.sub}
                      {r.istat && r.sub !== 'Comune' ? ` · ${getComune(r.istat)?.nome}` : ''}
                    </span>
                  </span>
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pannello filtri desktop */}
      <div className="absolute bottom-3 left-3 top-20 z-[400] hidden w-80 overflow-y-auto rounded-2xl bg-white/95 p-4 shadow-xl ring-1 ring-slate-200 backdrop-blur lg:block">{controls}</div>

      {/* Pannello filtri mobile */}
      {panel && (
        <div className="absolute inset-0 z-[600] bg-notte-950/40 lg:hidden" onClick={() => setPanel(false)}>
          <div className="absolute inset-x-0 bottom-0 max-h-[75%] overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-lg font-bold">Filtri mappa</p>
              <button className="btn-ghost h-9 w-9 p-0" onClick={() => setPanel(false)} aria-label="Chiudi">
                <X className="h-5 w-5" />
              </button>
            </div>
            {controls}
          </div>
        </div>
      )}

      {/* Scheda informativa */}
      {sel && selData && (
        <div className="absolute inset-x-3 bottom-3 z-[500] max-h-[55%] overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-slate-200 animate-fade-up sm:left-auto sm:right-3 sm:top-3 sm:max-h-none sm:w-96">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Comune · ISTAT {sel.istat}</p>
              <h2 className="text-2xl font-extrabold">{sel.nome}</h2>
              <p className="text-xs text-slate-500">
                CAP {sel.cap.join(', ')} · {sel.superficieKmq.toLocaleString('it-IT')} km²
              </p>
            </div>
            <button className="btn-ghost h-9 w-9 p-0" onClick={() => select(null, false)} aria-label="Chiudi scheda">
              <X className="h-5 w-5" />
            </button>
          </div>
          {COMUNE_INTRO[sel.istat] && <p className="mt-3 line-clamp-3 text-sm text-slate-600">{COMUNE_INTRO[sel.istat]}</p>}
          <div className="mt-4 space-y-3">
            {active.luoghi && selData.places.length > 0 && (
              <MapList title="Attrazioni" color="#b8862a" items={selData.places.map((p) => ({ label: p.name, to: `/turismo/luoghi/${p.id}` }))} />
            )}
            {active.eventi && selData.events.length > 0 && <MapList title="Eventi" color="#c45a3a" items={selData.events.map((e) => ({ label: e.title, to: `/eventi/${e.id}` }))} />}
            {active.attivita && selData.businesses.length > 0 && <MapList title="Attività" color="#059669" items={selData.businesses.map((b) => ({ label: b.name, to: `/attivita/${b.id}` }))} />}
            {active.segnalazioni && selData.reports.length > 0 && <MapList title="Segnalazioni" color="#e11d48" items={selData.reports.map((r) => ({ label: `${r.code} · ${r.description}`, to: `/segnalazioni/${r.code}` }))} />}
            {active.servizi && selData.services.length > 0 && (
              <MapList
                title="Servizi pubblici (OSM)"
                color="#008cf0"
                items={selData.services.slice(0, 12).map((s) => ({ label: `${s.name} · ${SERVICE_LABELS[s.kind]}`, href: `https://www.openstreetmap.org/${s.id}` }))}
              />
            )}
          </div>
          <Link to={`/comuni/${sel.slug}`} className="btn-primary mt-4 w-full">
            Pagina del Comune <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}

function MapList({ title, color, items }: { title: string; color: string; items: { label: string; to?: string; href?: string }[] }) {
  return (
    <div>
      <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide" style={{ color }}>
        <span className="h-2 w-2 rounded-full" style={{ background: color }} /> {title} ({items.length})
      </p>
      <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-100">
        {items.slice(0, 6).map((i) => (
          <li key={i.label}>
            {i.to ? (
              <Link to={i.to} className={cx('flex items-center justify-between px-3 py-2 text-sm hover:bg-slate-50')}>
                <span className="truncate">{i.label}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            ) : (
              <a href={i.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between px-3 py-2 text-sm hover:bg-slate-50">
                <span className="truncate">{i.label}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
