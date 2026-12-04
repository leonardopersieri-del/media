import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun, WifiOff, Loader2, Wind, Droplets } from 'lucide-react';
import { getForecast, getForecastMany, wmo, type Forecast } from '@/services/weather';
import { getComune, VITERBO } from '@/data/comuni';
import { cx } from '@/lib/util';

const ICONS = { sun: Sun, 'cloud-sun': CloudSun, cloud: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, snow: CloudSnow, storm: CloudLightning };

export function WeatherIcon({ code, className }: { code: number; className?: string }) {
  const I = ICONS[wmo(code).icon];
  return <I className={className} aria-label={wmo(code).label} />;
}

type State<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ok'; data: T };

export function useForecast(istat: string | null) {
  const c = getComune(istat ?? VITERBO)!;
  const [s, setS] = useState<State<Forecast>>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    setS({ status: 'loading' });
    getForecast(c.lat, c.lng)
      .then((data) => alive && setS({ status: 'ok', data }))
      .catch((e) => alive && setS({ status: 'error', message: (e as Error).message }));
    return () => {
      alive = false;
    };
  }, [c.lat, c.lng]);
  return { comune: c, state: s };
}

export function useForecastMany(ids: string[]) {
  const [s, setS] = useState<State<Forecast[]>>({ status: 'loading' });
  const key = ids.join(',');
  useEffect(() => {
    let alive = true;
    const pts = ids.map((i) => getComune(i)!).map((c) => ({ lat: c.lat, lng: c.lng }));
    getForecastMany(pts)
      .then((data) => alive && setS({ status: 'ok', data }))
      .catch((e) => alive && setS({ status: 'error', message: (e as Error).message }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return s;
}

export function WeatherUnavailable({ message, dark }: { message?: string; dark?: boolean }) {
  return (
    <div className={cx('flex items-start gap-3 rounded-2xl p-4 text-sm', dark ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-700')} role="status">
      <WifiOff className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-semibold">Servizio meteo non disponibile</p>
        <p className={cx('mt-0.5 text-xs', dark ? 'text-white/70' : 'text-slate-500')}>
          Impossibile contattare la fonte Open-Meteo{message ? ` (${message})` : ''}. Non vengono mostrati dati non aggiornati o stimati.
        </p>
      </div>
    </div>
  );
}

/** Widget compatto per la hero/homepage. */
export function WeatherMini({ istat }: { istat: string | null }) {
  const { comune, state } = useForecast(istat);
  if (state.status === 'loading')
    return (
      <div className="flex items-center gap-2 text-sm text-white/70">
        <Loader2 className="h-4 w-4 animate-spin" /> Meteo {comune.nome}…
      </div>
    );
  if (state.status === 'error') return <WeatherUnavailable dark message={state.message} />;
  const c = state.data.current;
  return (
    <Link to={`/meteo?comune=${comune.istat}`} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-white ring-1 ring-white/15 backdrop-blur hover:bg-white/15">
      <WeatherIcon code={c.code} className="h-8 w-8 text-oro-300" />
      <div>
        <p className="font-display text-2xl font-extrabold leading-none">{Math.round(c.temperature)}°</p>
        <p className="text-xs text-white/75">
          {comune.nome} · {wmo(c.code).label}
        </p>
      </div>
    </Link>
  );
}

const PROVINCE_POINTS = ['056059', '056050', '056008', '056021', '056001', '056015'];

/** Riepilogo provinciale: 6 località rappresentative. */
export function ProvinceWeather() {
  const s = useForecastMany(PROVINCE_POINTS);
  if (s.status === 'loading')
    return (
      <div className="card flex items-center gap-2 p-6 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Caricamento previsioni…
      </div>
    );
  if (s.status === 'error') return <WeatherUnavailable message={s.message} />;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {s.data.map((f, i) => {
        const c = getComune(PROVINCE_POINTS[i])!;
        return (
          <Link key={c.istat} to={`/meteo?comune=${c.istat}`} className="card card-hover p-4">
            <p className="text-sm font-semibold">{c.nome}</p>
            <div className="mt-2 flex items-center justify-between">
              <WeatherIcon code={f.current.code} className="h-8 w-8 text-elettrico-500" />
              <p className="font-display text-2xl font-extrabold">{Math.round(f.current.temperature)}°</p>
            </div>
            <p className="mt-1 truncate text-xs text-slate-500">{wmo(f.current.code).label}</p>
            <div className="mt-2 flex gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Wind className="h-3 w-3" />
                {Math.round(f.current.windSpeed)} km/h
              </span>
              <span className="inline-flex items-center gap-1">
                <Droplets className="h-3 w-3" />
                {f.daily[0]?.precipProb ?? '–'}%
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
