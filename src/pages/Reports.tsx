import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, GeoJSON, useMapEvents } from 'react-leaflet';
import { ArrowLeft, Camera, CheckCircle2, Crosshair, Megaphone, Search, Send, ShieldCheck, Trash2, Copy } from 'lucide-react';
import { REPORT_CATEGORIES, REPORT_STATUS } from '@/config/categories';
import { COMUNI, comuneName, getComune } from '@/data/comuni';
import { Callout, ChipGroup, ComuneTag, DemoBadge, EmptyState, Field, PageHeader } from '@/components/ui';
import { OSM_ATTR, OSM_TILES } from '@/components/map/MiniMap';
import { db, useCollection } from '@/services/store';
import { loadBoundaries, comuneAt, type BoundaryFC } from '@/services/geo';
import { useApp } from '@/state/AppContext';
import { cx, fmtDate, fmtDateTime, uid } from '@/lib/util';
import type { Report, ReportCategory, ReportStatus } from '@/types';

export function StatusPill({ s }: { s: ReportStatus }) {
  return <span className={cx('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', REPORT_STATUS[s].tone)}>{REPORT_STATUS[s].label}</span>;
}

export function Reports() {
  const reports = useCollection('reports');
  const { personal, comune: selComune } = useApp();
  const nav = useNavigate();
  const [cat, setCat] = useState<ReportCategory | 'all'>('all');
  const [comune, setComune] = useState(selComune ?? '');
  const [code, setCode] = useState('');
  const list = useMemo(
    () =>
      reports
        .filter((r) => r.publicVisible)
        .filter((r) => cat === 'all' || r.category === cat)
        .filter((r) => !comune || r.comuneIstat === comune)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reports, cat, comune],
  );
  const mine = reports.filter((r) => personal.myReports.includes(r.code));
  return (
    <>
      <PageHeader eyebrow="Partecipazione" title="Segnalazioni dei cittadini" subtitle="Segnala problemi su strade, illuminazione, rifiuti, verde, barriere architettoniche e decoro urbano. Segui lo stato con il codice di tracciamento." icon={<Megaphone className="h-7 w-7" />}>
        <Link to="/segnalazioni/nuova" className="btn bg-white text-notte-900">
          <Send className="h-4 w-4" /> Nuova segnalazione
        </Link>
      </PageHeader>
      <div className="container-tc space-y-6 py-6">
        <Callout tone="warn" title="Importante: nessun inoltro automatico agli enti">
          In questa fase le segnalazioni vengono registrate sulla piattaforma e gestite dagli operatori di Tuscia Connect. Lo stato “Inoltrata all'ente competente” viene impostato solo quando un operatore la trasmette tramite una procedura verificata. Per emergenze chiama il <strong>112</strong>.
        </Callout>

        <form
          className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) nav(`/segnalazioni/${code.trim().toUpperCase()}`);
          }}
        >
          <Field label="Hai un codice di tracciamento?" htmlFor="track">
            <input id="track" className="input font-mono uppercase sm:w-72" placeholder="TC-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
          </Field>
          <button className="btn-primary" type="submit">
            <Search className="h-4 w-4" /> Verifica stato
          </button>
        </form>

        {mine.length > 0 && (
          <section>
            <h2 className="mb-3 text-xl font-extrabold">Le mie segnalazioni</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {mine.map((r) => (
                <ReportRow key={r.id} r={r} />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-3 text-xl font-extrabold">Segnalazioni pubbliche</h2>
          <p className="mb-3 text-sm text-slate-600">Sono pubblicati solo categoria, Comune, descrizione e stato. I dati di chi segnala non vengono mai mostrati.</p>
          <div className="mb-3 flex flex-col gap-3 sm:flex-row">
            <select className="input sm:w-64" value={comune} onChange={(e) => setComune(e.target.value)} aria-label="Filtra per Comune">
              <option value="">Tutti i Comuni</option>
              {COMUNI.map((c) => (
                <option key={c.istat} value={c.istat}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <ChipGroup ariaLabel="Categoria" options={REPORT_CATEGORIES} value={cat} onChange={setCat} allLabel="Tutte" />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {list.map((r) => (
              <ReportRow key={r.id} r={r} />
            ))}
          </div>
          {!list.length && <EmptyState title="Nessuna segnalazione" text="Non ci sono segnalazioni pubbliche con questi filtri." />}
        </section>
      </div>
    </>
  );
}

function ReportRow({ r }: { r: Report }) {
  return (
    <Link to={`/segnalazioni/${r.code}`} className="card card-hover block p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-slate-500">{r.code}</span>
        <div className="flex gap-1.5">
          {r.demo && <DemoBadge />}
          <StatusPill s={r.status} />
        </div>
      </div>
      <p className="mt-1 text-xs font-bold uppercase tracking-wide text-elettrico-700">{REPORT_CATEGORIES[r.category]}</p>
      <p className="mt-0.5 line-clamp-2 font-semibold">{r.description}</p>
      <div className="mt-2 flex gap-3 text-xs text-slate-500">
        <ComuneTag istat={r.comuneIstat} />
        <span>{fmtDate(r.createdAt)}</span>
      </div>
    </Link>
  );
}

function PickPosition({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** Ricomprime la foto lato client: riduce il peso ed elimina i metadati EXIF (es. posizione GPS). */
async function compressImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

const RATE_KEY = 'tc:report-times';
function rateLimited() {
  const times: number[] = JSON.parse(localStorage.getItem(RATE_KEY) ?? '[]').filter((t: number) => Date.now() - t < 3600_000);
  return times.length >= 5;
}
function recordSubmission() {
  const times: number[] = JSON.parse(localStorage.getItem(RATE_KEY) ?? '[]').filter((t: number) => Date.now() - t < 3600_000);
  localStorage.setItem(RATE_KEY, JSON.stringify([...times, Date.now()]));
}

export function ReportNew() {
  const { comune: selComune, user, addMyReport, consent, setConsent } = useApp();
  const [fc, setFc] = useState<BoundaryFC | null>(null);
  const [f, setF] = useState({
    category: 'strade' as ReportCategory,
    comuneIstat: selComune ?? user?.comunePreferito ?? '056059',
    address: '',
    position: null as { lat: number; lng: number } | null,
    description: '',
    photo: '' as string,
    email: user?.email ?? '',
    publicVisible: true,
    privacy: false,
    hp: '',
  });
  const [err, setErr] = useState('');
  const [geoMsg, setGeoMsg] = useState('');
  const [done, setDone] = useState<Report | null>(null);
  const up = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const c = getComune(f.comuneIstat)!;

  useEffect(() => {
    loadBoundaries().then(setFc).catch(() => undefined);
  }, []);

  const pick = (lat: number, lng: number) => {
    const istat = fc ? comuneAt(fc, lat, lng) : f.comuneIstat;
    if (fc && !istat) {
      setGeoMsg('Il punto selezionato è fuori dalla Provincia di Viterbo.');
      return;
    }
    setGeoMsg(istat && istat !== f.comuneIstat ? `Comune aggiornato automaticamente: ${comuneName(istat)}` : '');
    up({ position: { lat, lng }, comuneIstat: istat ?? f.comuneIstat });
  };

  const locate = () => {
    if (!consent.location) {
      if (!confirm('Per usare la tua posizione, il browser chiederà il permesso. La posizione viene usata solo per questa segnalazione. Continuare?')) return;
      setConsent({ location: true });
    }
    if (!navigator.geolocation) return setGeoMsg('Geolocalizzazione non supportata dal dispositivo.');
    setGeoMsg('Rilevamento posizione…');
    navigator.geolocation.getCurrentPosition(
      (p) => pick(p.coords.latitude, p.coords.longitude),
      () => setGeoMsg('Posizione non disponibile: seleziona il punto sulla mappa.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (f.hp) return;
    if (rateLimited()) return setErr('Hai inviato troppe segnalazioni nell\'ultima ora. Riprova più tardi.');
    if (f.description.trim().length < 15) return setErr('Descrivi il problema con almeno 15 caratteri.');
    if (!f.address.trim() && !f.position) return setErr('Indica un indirizzo o seleziona la posizione sulla mappa.');
    const now = new Date().toISOString();
    const code = `TC-${Date.now().toString(36).slice(-4).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const r: Report = {
      id: uid('rep'),
      code,
      category: f.category,
      comuneIstat: f.comuneIstat,
      address: f.address.trim() || undefined,
      position: f.position ?? undefined,
      description: f.description.trim(),
      photoDataUrl: f.photo || undefined,
      createdAt: now,
      status: 'ricevuta',
      timeline: [{ at: now, status: 'ricevuta', by: 'Sistema', note: 'Segnalazione registrata sulla piattaforma.', publicNote: true }],
      reporter: { userId: user?.id, contactEmail: f.email.trim() || undefined },
      publicVisible: f.publicVisible,
      demo: false,
    };
    db.reports.upsert(r);
    recordSubmission();
    addMyReport(code);
    setDone(r);
  };

  if (done)
    return (
      <div className="container-tc max-w-2xl py-12">
        <div className="card p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-3 text-2xl font-extrabold">Segnalazione registrata</h1>
          <p className="mt-2 text-slate-600">Conserva il codice di tracciamento per seguirne lo stato.</p>
          <div className="mx-auto mt-4 flex max-w-xs items-center justify-between gap-2 rounded-2xl bg-notte-50 px-4 py-3 font-mono text-lg font-bold">
            {done.code}
            <button className="btn-ghost h-8 w-8 p-0" onClick={() => void navigator.clipboard?.writeText(done.code)} aria-label="Copia codice">
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-5 text-left">
            <Callout tone="warn">
              Stato attuale: <strong>Ricevuta</strong>. La segnalazione è salvata sulla piattaforma; <strong>non è stata trasmessa automaticamente al Comune</strong>. Un operatore la verificherà e, se possibile, la inoltrerà all'ente competente tramite una procedura verificata.
            </Callout>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to={`/segnalazioni/${done.code}`} className="btn-primary">
              Segui la segnalazione
            </Link>
            <Link to="/segnalazioni" className="btn-outline">
              Tutte le segnalazioni
            </Link>
          </div>
        </div>
      </div>
    );

  return (
    <>
      <PageHeader eyebrow="Segnalazioni" title="Nuova segnalazione" subtitle="Bastano pochi dati. Non inserire informazioni personali di terzi (nomi, targhe, volti riconoscibili)." icon={<Megaphone className="h-7 w-7" />} />
      <form onSubmit={submit} className="container-tc grid gap-6 py-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-5">
          <div>
            <p className="label">Categoria</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.entries(REPORT_CATEGORIES) as [ReportCategory, string][]).map(([k, v]) => (
                <button type="button" key={k} onClick={() => up({ category: k })} aria-pressed={f.category === k} className={cx('rounded-xl border px-3 py-3 text-left text-sm font-semibold transition', f.category === k ? 'border-notte-900 bg-notte-900 text-white' : 'border-slate-200 bg-white hover:border-notte-300')}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Comune" htmlFor="r-com">
              <select id="r-com" className="input" value={f.comuneIstat} onChange={(e) => up({ comuneIstat: e.target.value, position: null })}>
                {COMUNI.map((x) => (
                  <option key={x.istat} value={x.istat}>
                    {x.nome}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Indirizzo o riferimento" htmlFor="r-addr" hint="Es. via e numero civico più vicino.">
              <input id="r-addr" className="input" value={f.address} onChange={(e) => up({ address: e.target.value })} maxLength={160} />
            </Field>
          </div>
          <Field label="Descrizione del problema" htmlFor="r-desc">
            <textarea id="r-desc" required rows={5} className="input" value={f.description} onChange={(e) => up({ description: e.target.value })} maxLength={1500} placeholder="Descrivi cosa hai notato, da quanto tempo e perché è un problema." />
          </Field>
          <div>
            <p className="label">Fotografia (facoltativa)</p>
            {f.photo ? (
              <div className="relative w-fit">
                <img src={f.photo} alt="Anteprima della foto allegata" className="h-40 rounded-xl object-cover" />
                <button type="button" className="absolute right-2 top-2 rounded-lg bg-white p-1.5 shadow" onClick={() => up({ photo: '' })} aria-label="Rimuovi foto">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600 hover:border-elettrico-300">
                <Camera className="h-6 w-6 text-slate-400" />
                Scatta o carica una foto (verrà ridimensionata ed eliminati i metadati di posizione)
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 15 * 1024 * 1024) return setErr('Immagine troppo grande (max 15 MB).');
                    try {
                      up({ photo: await compressImage(file) });
                    } catch {
                      setErr('Impossibile leggere l\'immagine.');
                    }
                  }}
                />
              </label>
            )}
          </div>
          <Field label="Email per aggiornamenti (facoltativa)" htmlFor="r-mail" hint="Visibile solo agli operatori. Non viene mai pubblicata.">
            <input id="r-mail" type="email" className="input" value={f.email} onChange={(e) => up({ email: e.target.value })} autoComplete="email" />
          </Field>
          <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={f.hp} onChange={(e) => up({ hp: e.target.value })} />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 rounded" checked={f.publicVisible} onChange={(e) => up({ publicVisible: e.target.checked })} />
            Rendi visibile la segnalazione nell'elenco pubblico (solo categoria, Comune, descrizione e stato; la foto non viene pubblicata).
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" required className="mt-0.5 h-4 w-4 rounded" checked={f.privacy} onChange={(e) => up({ privacy: e.target.checked })} />
            <span>
              Ho letto l'<Link to="/privacy" className="font-semibold underline">informativa privacy</Link>.
            </span>
          </label>
          {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{err}</p>}
          <button type="submit" className="btn-primary w-full sm:w-auto">
            <Send className="h-4 w-4" /> Invia segnalazione
          </button>
        </div>
        <aside className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="label !mb-0">Posizione sulla mappa</p>
            <button type="button" className="btn-ghost text-xs" onClick={locate}>
              <Crosshair className="h-4 w-4" /> Usa la mia posizione
            </button>
          </div>
          <div className="h-80 overflow-hidden rounded-2xl ring-1 ring-slate-200 lg:h-[28rem]">
            <MapContainer key={f.comuneIstat} center={f.position ? [f.position.lat, f.position.lng] : [c.lat, c.lng]} zoom={13} style={{ height: '100%' }}>
              <TileLayer url={OSM_TILES} attribution={OSM_ATTR} />
              {fc && <GeoJSON data={{ ...fc, features: fc.features.filter((x) => x.properties.istat === f.comuneIstat) } as BoundaryFC} style={{ color: '#1fa8ff', weight: 2, fillOpacity: 0.05 }} />}
              <PickPosition onPick={pick} />
              {f.position && <CircleMarker center={[f.position.lat, f.position.lng]} radius={10} pathOptions={{ color: '#fff', weight: 3, fillColor: '#e11d48', fillOpacity: 1 }} />}
            </MapContainer>
          </div>
          <p className="text-xs text-slate-500">Tocca la mappa per indicare il punto esatto. {geoMsg}</p>
          <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
            <ShieldCheck className="h-4 w-4 shrink-0" /> I tuoi dati di contatto restano riservati agli operatori e non vengono mai pubblicati.
          </div>
        </aside>
      </form>
    </>
  );
}

export function ReportDetail() {
  const { code } = useParams();
  const reports = useCollection('reports');
  const { personal } = useApp();
  const r = reports.find((x) => x.code === code?.toUpperCase());
  if (!r)
    return (
      <div className="container-tc max-w-2xl py-12">
        <EmptyState title="Segnalazione non trovata" text={`Nessuna segnalazione con codice ${code}. Controlla il codice e riprova.`} action={<Link to="/segnalazioni" className="btn-primary">Torna alle segnalazioni</Link>} />
      </div>
    );
  const isMine = personal.myReports.includes(r.code);
  if (!r.publicVisible && !isMine)
    return (
      <div className="container-tc max-w-2xl py-12">
        <EmptyState title="Segnalazione riservata" text="Questa segnalazione non è pubblica. Lo stato è consultabile solo dal dispositivo o dall'account che l'ha inviata." />
      </div>
    );
  const steps: ReportStatus[] = ['ricevuta', 'in-verifica', 'inoltrata', 'in-lavorazione', 'risolta'];
  const idx = steps.indexOf(r.status);
  return (
    <div className="container-tc max-w-3xl py-6">
      <Link to="/segnalazioni" className="btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> Segnalazioni
      </Link>
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-sm text-slate-500">{r.code}</span>
          <div className="flex gap-1.5">
            {r.demo && <DemoBadge />}
            <StatusPill s={r.status} />
          </div>
        </div>
        <p className="mt-2 text-xs font-bold uppercase tracking-wide text-elettrico-700">{REPORT_CATEGORIES[r.category]}</p>
        <h1 className="mt-1 text-2xl font-extrabold">{r.description}</h1>
        <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-500">
          <ComuneTag istat={r.comuneIstat} />
          {r.address && <span>{r.address}</span>}
          <span>Inviata il {fmtDateTime(r.createdAt)}</span>
        </div>
        {isMine && r.photoDataUrl && <img src={r.photoDataUrl} alt="Foto allegata" className="mt-4 max-h-72 rounded-xl object-cover" />}
        {r.status !== 'non-competenza' && (
          <ol className="mt-6 grid grid-cols-5 gap-1" aria-label="Avanzamento">
            {steps.map((s, i) => (
              <li key={s} className="text-center">
                <div className={cx('h-1.5 rounded-full', i <= idx ? 'bg-elettrico-500' : 'bg-slate-200')} />
                <p className={cx('mt-1.5 text-[10px] font-semibold leading-tight sm:text-xs', i <= idx ? 'text-notte-900' : 'text-slate-400')}>{REPORT_STATUS[s].label}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-extrabold">Cronologia</h2>
        <ol className="space-y-3 border-l-2 border-slate-200 pl-5">
          {r.timeline
            .filter((t) => t.publicNote)
            .map((t, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-elettrico-500 ring-4 ring-slate-50" />
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill s={t.status} />
                  <span className="text-xs text-slate-500">{fmtDateTime(t.at)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{t.note ?? REPORT_STATUS[t.status].description}</p>
                <p className="text-xs text-slate-400">{t.by}</p>
              </li>
            ))}
        </ol>
      </section>
    </div>
  );
}
