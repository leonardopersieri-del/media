import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CloudSun, Droplets, ExternalLink, Loader2, ShieldAlert, Thermometer, Umbrella, Wind, Clock } from 'lucide-react';
import { COMUNI } from '@/data/comuni';
import { Callout, PageHeader } from '@/components/ui';
import { ProvinceWeather, WeatherIcon, WeatherUnavailable, useForecast } from '@/components/WeatherWidgets';
import { getOfficialAlerts, OFFICIAL_ALERT_LINKS, windDirLabel, wmo, type AlertsResult } from '@/services/weather';
import { useApp } from '@/state/AppContext';
import { cx, fmtDateTime, fmtTime } from '@/lib/util';

const LEVEL_TONE = { verde: 'bg-emerald-100 text-emerald-800', gialla: 'bg-yellow-100 text-yellow-800', arancione: 'bg-orange-100 text-orange-800', rossa: 'bg-rose-100 text-rose-800' };

function Alerts() {
  const [s, setS] = useState<AlertsResult | null>(null);
  useEffect(() => {
    void getOfficialAlerts().then(setS);
  }, []);
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-3 flex items-center gap-2">
        <ShieldAlert className="h-6 w-6 text-rose-600" />
        <h2 className="text-xl font-extrabold">Allerte e Protezione Civile</h2>
      </div>
      {!s && (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Verifica in corso…
        </p>
      )}
      {s?.status === 'not-configured' && (
        <Callout tone="warn" title="Servizio allerte non disponibile">
          La piattaforma non è ancora collegata a una fonte ufficiale aggiornata delle allerte meteo e idrogeologiche. Per evitare informazioni errate <strong>non mostriamo alcuna allerta</strong>. Consulta i bollettini ufficiali:
        </Callout>
      )}
      {s?.status === 'error' && (
        <Callout tone="warn" title="Fonte ufficiale non raggiungibile">
          Impossibile aggiornare le allerte ({s.message}). Consulta direttamente i canali ufficiali:
        </Callout>
      )}
      {s?.status === 'ok' &&
        (s.alerts.length === 0 ? (
          <Callout tone="ok">Nessuna allerta in vigore secondo la fonte ufficiale collegata.</Callout>
        ) : (
          <ul className="space-y-3">
            {s.alerts.map((a) => (
              <li key={a.id} className="rounded-2xl p-4 ring-1 ring-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-bold uppercase', LEVEL_TONE[a.level])}>Allerta {a.level}</span>
                  <span className="text-sm font-semibold">{a.risk}</span>
                </div>
                <p className="mt-1 font-semibold">{a.title}</p>
                <p className="mt-1 text-sm text-slate-600">
                  Area: {a.area} · Validità: {fmtDateTime(a.validFrom)} → {fmtDateTime(a.validTo)}
                </p>
                <p className="text-xs text-slate-500">
                  Emessa il {fmtDateTime(a.issuedAt)} · Fonte:{' '}
                  <a href={a.source.url} target="_blank" rel="noopener noreferrer" className="underline">
                    {a.source.name}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        ))}
      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
        {OFFICIAL_ALERT_LINKS.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex h-full items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm font-semibold hover:bg-notte-50">
              {l.label} <ExternalLink className="h-4 w-4 shrink-0" />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">In caso di emergenza chiama il 112 (Numero Unico di Emergenza).</p>
    </section>
  );
}

export default function Weather() {
  const { comune: sel } = useApp();
  const [params, setParams] = useSearchParams();
  const istat = params.get('comune') ?? sel ?? '056059';
  const { comune, state } = useForecast(istat);

  return (
    <>
      <PageHeader eyebrow="Meteo e allerte" title={`Meteo a ${comune.nome}`} subtitle="Condizioni attuali e previsioni a 7 giorni da Open-Meteo. Allerte solo da fonti ufficiali." icon={<CloudSun className="h-7 w-7" />}>
        <select className="input max-w-xs bg-white" value={istat} onChange={(e) => setParams({ comune: e.target.value }, { replace: true })} aria-label="Seleziona il Comune">
          {COMUNI.map((c) => (
            <option key={c.istat} value={c.istat}>
              {c.nome}
            </option>
          ))}
        </select>
      </PageHeader>
      <div className="container-tc space-y-8 py-6">
        {state.status === 'loading' && (
          <div className="card flex items-center gap-2 p-8 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" /> Caricamento previsioni per {comune.nome}…
          </div>
        )}
        {state.status === 'error' && <WeatherUnavailable message={state.message} />}
        {state.status === 'ok' && (
          <>
            <section className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-notte-900 via-notte-800 to-elettrico-700 p-6 text-white shadow-card">
                <p className="text-sm text-white/70">Ora · aggiornato alle {fmtTime(state.data.current.time)}</p>
                <div className="mt-2 flex items-center gap-5">
                  <WeatherIcon code={state.data.current.code} className="h-20 w-20 text-oro-300" />
                  <div>
                    <p className="font-display text-6xl font-extrabold">{Math.round(state.data.current.temperature)}°</p>
                    <p className="text-lg">{wmo(state.data.current.code).label}</p>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <Metric icon={<Thermometer className="h-4 w-4" />} label="Percepita" value={`${Math.round(state.data.current.apparent)}°`} />
                  <Metric icon={<Droplets className="h-4 w-4" />} label="Umidità" value={`${state.data.current.humidity}%`} />
                  <Metric icon={<Umbrella className="h-4 w-4" />} label="Pioggia" value={`${state.data.current.precipitation} mm`} />
                  <Metric icon={<Wind className="h-4 w-4" />} label="Vento" value={`${Math.round(state.data.current.windSpeed)} km/h ${windDirLabel(state.data.current.windDir)}`} />
                </div>
              </div>
              <div className="card p-5">
                <p className="mb-3 flex items-center gap-1.5 text-sm font-bold">
                  <Clock className="h-4 w-4" /> Prossime 24 ore
                </p>
                <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                  {state.data.hourly
                    .filter((h) => new Date(h.time).getTime() >= Date.now() - 3600_000)
                    .slice(0, 24)
                    .map((h) => (
                      <div key={h.time} className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-slate-50 py-2 text-xs">
                        <span className="text-slate-500">{h.time.slice(11, 16)}</span>
                        <span className="mt-1 font-display text-base font-bold">{Math.round(h.temperature)}°</span>
                        <span className="mt-0.5 text-elettrico-700">{h.precipProb ?? '–'}%</span>
                      </div>
                    ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Percentuale = probabilità di precipitazione.</p>
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-xl font-extrabold">Previsioni dei prossimi giorni</h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
                {state.data.daily.map((d, i) => (
                  <div key={d.date} className="card flex items-center gap-3 p-4 lg:flex-col lg:text-center">
                    <p className="w-20 text-sm font-semibold capitalize lg:w-auto">{i === 0 ? 'Oggi' : new Date(d.date + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric' })}</p>
                    <WeatherIcon code={d.code} className="h-9 w-9 text-elettrico-500" />
                    <p className="flex-1 text-xs text-slate-500 lg:flex-none">{wmo(d.code).label}</p>
                    <p className="font-display font-bold">
                      {Math.round(d.tMax)}° <span className="text-slate-400">{Math.round(d.tMin)}°</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      <Umbrella className="mr-0.5 inline h-3 w-3" />
                      {d.precipitation} mm{d.precipProb != null ? ` · ${d.precipProb}%` : ''}
                      <br className="hidden lg:block" />
                      <Wind className="ml-1 mr-0.5 inline h-3 w-3 lg:ml-0" />
                      {Math.round(d.windMax)} km/h
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        <Alerts />

        <section>
          <h2 className="mb-3 text-xl font-extrabold">Quadro provinciale</h2>
          <ProvinceWeather />
        </section>
        <p className="text-xs text-slate-500">
          Previsioni:{' '}
          <a href="https://open-meteo.com/" className="underline" target="_blank" rel="noopener noreferrer">
            Open-Meteo.com
          </a>{' '}
          (CC BY 4.0), calcolate sulle coordinate del centro del Comune (dati ISTAT). Le previsioni sono modellistiche e non sostituiscono i bollettini ufficiali.
        </p>
      </div>
    </>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3">
      <p className="flex items-center gap-1 text-xs text-white/70">
        {icon} {label}
      </p>
      <p className="mt-0.5 font-semibold">{value}</p>
    </div>
  );
}
