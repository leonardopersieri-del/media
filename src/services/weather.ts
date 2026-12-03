/**
 * Meteo: integrazione reale con Open-Meteo (https://open-meteo.com), servizio gratuito
 * senza chiave API, con dati da modelli meteorologici nazionali e internazionali.
 * Nessun dato viene inventato: in caso di errore l'interfaccia mostra "servizio non disponibile".
 * Licenza dati: CC BY 4.0 — attribuzione obbligatoria (mostrata in pagina).
 */
import { features, env } from '@/config/env';

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparent: number;
  humidity: number;
  precipitation: number;
  code: number;
  windSpeed: number;
  windDir: number;
}
export interface DailyWeather {
  date: string;
  code: number;
  tMax: number;
  tMin: number;
  precipitation: number;
  precipProb: number | null;
  windMax: number;
}
export interface Forecast {
  current: CurrentWeather;
  daily: DailyWeather[];
  hourly: { time: string; temperature: number; precipProb: number | null }[];
  fetchedAt: string;
}

const BASE = 'https://api.open-meteo.com/v1/forecast';
const cache = new Map<string, { at: number; data: unknown }>();
const TTL = 15 * 60 * 1000;

async function cachedJson<T>(url: string): Promise<T> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL) return hit.data as T;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as T;
    cache.set(url, { at: Date.now(), data });
    return data;
  } finally {
    clearTimeout(t);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function parse(j: any): Forecast {
  const c = j.current;
  return {
    fetchedAt: new Date().toISOString(),
    current: {
      time: c.time,
      temperature: c.temperature_2m,
      apparent: c.apparent_temperature,
      humidity: c.relative_humidity_2m,
      precipitation: c.precipitation,
      code: c.weather_code,
      windSpeed: c.wind_speed_10m,
      windDir: c.wind_direction_10m,
    },
    daily: (j.daily.time as string[]).map((date, i) => ({
      date,
      code: j.daily.weather_code[i],
      tMax: j.daily.temperature_2m_max[i],
      tMin: j.daily.temperature_2m_min[i],
      precipitation: j.daily.precipitation_sum[i],
      precipProb: j.daily.precipitation_probability_max?.[i] ?? null,
      windMax: j.daily.wind_speed_10m_max[i],
    })),
    hourly: (j.hourly.time as string[]).slice(0, 48).map((time, i) => ({
      time,
      temperature: j.hourly.temperature_2m[i],
      precipProb: j.hourly.precipitation_probability?.[i] ?? null,
    })),
  };
}

const params = (lat: number, lng: number) =>
  `latitude=${lat}&longitude=${lng}` +
  '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m' +
  '&hourly=temperature_2m,precipitation_probability' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max' +
  '&timezone=Europe%2FRome&forecast_days=7';

export async function getForecast(lat: number, lng: number): Promise<Forecast> {
  return parse(await cachedJson(`${BASE}?${params(lat, lng)}`));
}

/** Più località in una sola richiesta (Open-Meteo accetta liste di coordinate). */
export async function getForecastMany(points: { lat: number; lng: number }[]): Promise<Forecast[]> {
  const lat = points.map((p) => p.lat).join(',');
  const lng = points.map((p) => p.lng).join(',');
  const j = await cachedJson<any>(`${BASE}?${params(0, 0).replace('latitude=0&longitude=0', `latitude=${lat}&longitude=${lng}`)}`);
  return (Array.isArray(j) ? j : [j]).map(parse);
}

export const WMO: Record<number, { label: string; icon: 'sun' | 'cloud-sun' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm' }> = {
  0: { label: 'Sereno', icon: 'sun' },
  1: { label: 'Prevalentemente sereno', icon: 'cloud-sun' },
  2: { label: 'Parzialmente nuvoloso', icon: 'cloud-sun' },
  3: { label: 'Coperto', icon: 'cloud' },
  45: { label: 'Nebbia', icon: 'fog' },
  48: { label: 'Nebbia con brina', icon: 'fog' },
  51: { label: 'Pioviggine debole', icon: 'drizzle' },
  53: { label: 'Pioviggine', icon: 'drizzle' },
  55: { label: 'Pioviggine intensa', icon: 'drizzle' },
  56: { label: 'Pioviggine gelata', icon: 'drizzle' },
  57: { label: 'Pioviggine gelata intensa', icon: 'drizzle' },
  61: { label: 'Pioggia debole', icon: 'rain' },
  63: { label: 'Pioggia', icon: 'rain' },
  65: { label: 'Pioggia forte', icon: 'rain' },
  66: { label: 'Pioggia gelata', icon: 'rain' },
  67: { label: 'Pioggia gelata forte', icon: 'rain' },
  71: { label: 'Neve debole', icon: 'snow' },
  73: { label: 'Neve', icon: 'snow' },
  75: { label: 'Neve forte', icon: 'snow' },
  77: { label: 'Granelli di neve', icon: 'snow' },
  80: { label: 'Rovesci deboli', icon: 'rain' },
  81: { label: 'Rovesci', icon: 'rain' },
  82: { label: 'Rovesci violenti', icon: 'storm' },
  85: { label: 'Rovesci di neve', icon: 'snow' },
  86: { label: 'Rovesci di neve forti', icon: 'snow' },
  95: { label: 'Temporale', icon: 'storm' },
  96: { label: 'Temporale con grandine', icon: 'storm' },
  99: { label: 'Temporale con grandine forte', icon: 'storm' },
};
export const wmo = (code: number) => WMO[code] ?? { label: 'n.d.', icon: 'cloud' as const };

export const windDirLabel = (deg: number) => ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(deg / 45) % 8];

/* ───────────── Allerte ufficiali ───────────── */

export interface OfficialAlert {
  id: string;
  title: string;
  level: 'verde' | 'gialla' | 'arancione' | 'rossa';
  risk: string;
  area: string;
  validFrom: string;
  validTo: string;
  issuedAt: string;
  source: { name: string; url: string };
}

export type AlertsResult = { status: 'not-configured' } | { status: 'error'; message: string } | { status: 'ok'; alerts: OfficialAlert[] };

/**
 * Le allerte meteo/idrogeologiche sono emesse dal Centro Funzionale Regionale (Regione Lazio)
 * e dal Dipartimento della Protezione Civile. Non esiste un'API pubblica CORS documentata:
 * serve un servizio server (VITE_ALERTS_ENDPOINT) che legga i bollettini ufficiali e restituisca
 * OfficialAlert[]. Senza tale servizio la piattaforma NON mostra allerte.
 */
export async function getOfficialAlerts(): Promise<AlertsResult> {
  if (!features.officialAlerts) return { status: 'not-configured' };
  try {
    const alerts = await cachedJson<OfficialAlert[]>(env.alertsEndpoint);
    return { status: 'ok', alerts };
  } catch (e) {
    return { status: 'error', message: (e as Error).message };
  }
}

export const OFFICIAL_ALERT_LINKS = [
  { label: 'Protezione Civile Regione Lazio — Centro Funzionale', url: 'https://protezionecivile.regione.lazio.it/' },
  { label: 'Dipartimento della Protezione Civile — Bollettini e avvisi', url: 'https://www.protezionecivile.gov.it/it/' },
  { label: 'Servizio Meteorologico dell\'Aeronautica Militare', url: 'https://www.meteoam.it/' },
];
