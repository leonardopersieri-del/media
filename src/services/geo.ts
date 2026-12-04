/**
 * Servizi cartografici:
 * - Confini comunali ufficiali ISTAT (versione generalizzata, CC BY 3.0) in /data/confini-comuni-vt.geojson
 * - Servizi pubblici in tempo reale da OpenStreetMap tramite Overpass API (ODbL), caricati su richiesta.
 */
import type { FeatureCollection, Polygon, MultiPolygon } from 'geojson';

export type BoundaryFC = FeatureCollection<Polygon | MultiPolygon, { istat: string; nome: string }>;

let boundaries: Promise<BoundaryFC> | null = null;
export function loadBoundaries(): Promise<BoundaryFC> {
  if (!boundaries)
    boundaries = fetch(`${import.meta.env.BASE_URL}data/confini-comuni-vt.geojson`).then((r) => {
      if (!r.ok) throw new Error('Confini non disponibili');
      return r.json();
    });
  return boundaries;
}

function inRing(lng: number, lat: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inPolygon(lng: number, lat: number, poly: number[][][]) {
  if (!inRing(lng, lat, poly[0])) return false;
  for (let k = 1; k < poly.length; k++) if (inRing(lng, lat, poly[k])) return false;
  return true;
}
/** Restituisce il codice ISTAT del Comune che contiene il punto, se nella provincia. */
export function comuneAt(fc: BoundaryFC, lat: number, lng: number): string | null {
  for (const f of fc.features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    if (polys.some((p) => inPolygon(lng, lat, p as number[][][]))) return f.properties.istat;
  }
  return null;
}

export const PROVINCE_BBOX = { south: 42.13, west: 11.44, north: 42.86, east: 12.55 };

export type ServiceKind = 'pharmacy' | 'hospital' | 'townhall' | 'police' | 'post_office' | 'library' | 'train_station';
export const SERVICE_LABELS: Record<ServiceKind, string> = {
  pharmacy: 'Farmacie',
  hospital: 'Ospedali',
  townhall: 'Municipi',
  police: 'Forze dell\'ordine',
  post_office: 'Uffici postali',
  library: 'Biblioteche',
  train_station: 'Stazioni ferroviarie',
};

export interface PublicService {
  id: string;
  kind: ServiceKind;
  name: string;
  lat: number;
  lng: number;
  comuneIstat: string | null;
  tags: Record<string, string>;
}

let servicesCache: PublicService[] | null = null;

export async function loadPublicServices(): Promise<PublicService[]> {
  if (servicesCache) return servicesCache;
  const { south, west, north, east } = PROVINCE_BBOX;
  const bbox = `${south},${west},${north},${east}`;
  const q = `[out:json][timeout:25];(
    nwr["amenity"~"^(pharmacy|hospital|townhall|police|post_office|library)$"](${bbox});
    nwr["railway"="station"](${bbox});
  );out center tags 1500;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: 'data=' + encodeURIComponent(q),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
  const json = (await res.json()) as {
    elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[];
  };
  const fc = await loadBoundaries();
  servicesCache = json.elements
    .map((e) => {
      const lat = e.lat ?? e.center?.lat;
      const lng = e.lon ?? e.center?.lon;
      const tags = e.tags ?? {};
      const kind = (tags.railway === 'station' ? 'train_station' : tags.amenity) as ServiceKind;
      if (lat == null || lng == null || !kind) return null;
      return {
        id: `${e.type}/${e.id}`,
        kind,
        name: tags.name ?? SERVICE_LABELS[kind].replace(/i$/, 'o'),
        lat,
        lng,
        tags,
        comuneIstat: comuneAt(fc, lat, lng),
      } satisfies PublicService;
    })
    .filter((x): x is PublicService => !!x && !!x.comuneIstat);
  return servicesCache;
}
