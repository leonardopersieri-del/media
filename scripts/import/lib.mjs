// Funzioni comuni agli importatori di dati aperti.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const OUT_DIR = resolve(ROOT, 'public/data/imported');
export const UA = 'TusciaConnect-open-data-import/1.0 (progetto civico; import mensile di dati aperti)';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

/** fetch con User-Agent, timeout e nuovi tentativi (rispetta Retry-After e i limiti dei servizi pubblici). */
export async function fetchRetry(url, opts = {}, { tries = 5, wait = 65000, timeout = 180000 } = {}) {
  let last;
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { ...opts, headers: { 'User-Agent': UA, ...(opts.headers ?? {}) }, signal: AbortSignal.timeout(timeout) });
      const ct = res.headers.get('content-type') ?? '';
      if (res.ok && !(opts.expectJson && ct.includes('text/html'))) return res;
      last = new Error(`HTTP ${res.status} ${url.slice(0, 80)}`);
      const ra = Number(res.headers.get('retry-after'));
      if (res.status === 429 || res.status >= 500 || ct.includes('text/html')) {
        const ms = Number.isFinite(ra) && ra > 0 ? ra * 1000 + 1000 : wait;
        log(`  ${last.message} → nuovo tentativo tra ${Math.round(ms / 1000)} s (${i}/${tries})`);
        await sleep(ms);
        continue;
      }
      throw last;
    } catch (e) {
      last = e;
      if (i === tries) break;
      log(`  errore ${e.message} → nuovo tentativo tra ${Math.round(wait / 1000)} s (${i}/${tries})`);
      await sleep(wait);
    }
  }
  throw last;
}

export function loadComuni() {
  const src = readFileSync(resolve(ROOT, 'src/data/comuni.generated.ts'), 'utf8');
  return JSON.parse(src.slice(src.indexOf('= [') + 2, src.lastIndexOf(']') + 1));
}

export function loadBoundaries() {
  return JSON.parse(readFileSync(resolve(ROOT, 'public/data/confini-comuni-vt.geojson'), 'utf8'));
}

function inRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inPolygon(lng, lat, poly) {
  if (!inRing(lng, lat, poly[0])) return false;
  for (let k = 1; k < poly.length; k++) if (inRing(lng, lat, poly[k])) return false;
  return true;
}
/** Restituisce il codice ISTAT del Comune che contiene il punto, oppure null se fuori provincia. */
export function makeLocator() {
  const fc = loadBoundaries();
  return (lat, lng) => {
    for (const f of fc.features) {
      const g = f.geometry;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      if (polys.some((p) => inPolygon(lng, lat, p))) return f.properties.istat;
    }
    return null;
  };
}

export function slugify(s) {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
}

export function writeJson(name, data, meta) {
  mkdirSync(OUT_DIR, { recursive: true });
  const file = resolve(OUT_DIR, name);
  writeFileSync(file, JSON.stringify({ meta: { ...meta, generatedAt: new Date().toISOString().slice(0, 10), count: data.length }, items: data }) + '\n');
  log(`scritto ${file.replace(ROOT + '/', '')} (${data.length} elementi)`);
}

export const round5 = (n) => Math.round(n * 1e5) / 1e5;
