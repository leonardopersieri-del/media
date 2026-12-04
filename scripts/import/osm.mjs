// Attività commerciali e ricettive da OpenStreetMap (© OpenStreetMap contributors, ODbL).
// I dati sono pubblicati come "non verificati": il titolare può rivendicare la scheda e correggerla.
import { fetchRetry, loadBoundaries, log, makeLocator, round5, slugify, writeJson } from './lib.mjs';

const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

// [chiave OSM, regex valore, categoria app]
const RULES = [
  ['amenity', /^(restaurant|fast_food|food_court)$/, 'ristoranti'],
  ['amenity', /^(cafe|bar|pub|ice_cream|biergarten)$/, 'bar'],
  ['tourism', /^(hotel|motel|hostel)$/, 'alberghi'],
  ['tourism', /^(guest_house|apartment|chalet|camp_site|caravan_site)$/, 'bb'],
  ['shop', /^(bakery|butcher|cheese|deli|farm|wine|alcohol|confectionery|pastry|greengrocer|seafood|coffee|tea|chocolate)$/, 'negozi'],
  ['shop', /^(clothes|shoes|books|gift|jewelry|antiques|art|craft|bicycle|sports|toys|florist|garden_centre|hardware|furniture|stationery|optician|music|outdoor|bag|leather|perfumery|cosmetics|interior_decoration|kitchen|houseware|second_hand|variety_store|supermarket|convenience|mall|department_store)$/, 'negozi'],
  ['craft', /.+/, 'artigiani'],
  ['shop', /^(hairdresser|beauty|massage|tattoo)$/, 'servizi-persona'],
  ['leisure', /^(fitness_centre|sports_centre|water_park|miniature_golf|horse_riding|marina)$/, 'svago'],
  ['amenity', /^(cinema|theatre|nightclub|arts_centre)$/, 'svago'],
];

const CUISINE = { regional: 'cucina regionale', italian: 'cucina italiana', pizza: 'pizza', seafood: 'pesce', fish: 'pesce', ice_cream: 'gelateria', coffee_shop: 'caffetteria', burger: 'hamburger', sandwich: 'panini', kebab: 'kebab', vegetarian: 'vegetariano', vegan: 'vegano' };
const TOURISM = { hotel: 'Hotel', motel: 'Motel', hostel: 'Ostello', guest_house: 'Affittacamere / B&B', apartment: 'Appartamento', chalet: 'Casa vacanze', camp_site: 'Campeggio', caravan_site: 'Area camper' };

function categorize(t) {
  for (const [k, re, cat] of RULES) if (t[k] && re.test(t[k])) return cat;
  return null;
}

function bbox() {
  let [s, w, n, e] = [90, 180, -90, -180];
  for (const f of loadBoundaries().features) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const p of polys)
      for (const [x, y] of p[0]) {
        s = Math.min(s, y);
        n = Math.max(n, y);
        w = Math.min(w, x);
        e = Math.max(e, x);
      }
  }
  return [s, w, n, e].map((v) => v.toFixed(4)).join(',');
}

async function overpass(query) {
  let last;
  for (const ep of ENDPOINTS) {
    try {
      log(`OSM: interrogo ${new URL(ep).host}…`);
      const res = await fetchRetry(ep, { method: 'POST', body: new URLSearchParams({ data: query }), expectJson: true }, { tries: 2, wait: 30000, timeout: 240000 });
      return (await res.json()).elements;
    } catch (e) {
      last = e;
      log(`OSM: ${new URL(ep).host} non disponibile (${e.message})`);
    }
  }
  throw last;
}

const clean = (s) => (s ?? '').trim() || null;
const url = (u) => (!u ? null : /^https?:\/\//i.test(u) ? u : `https://${u}`);

export async function importOsm() {
  const bb = bbox();
  const sel = [
    `nwr["amenity"~"^(restaurant|fast_food|food_court|cafe|bar|pub|ice_cream|biergarten|cinema|theatre|nightclub|arts_centre)$"]["name"](${bb});`,
    `nwr["tourism"~"^(hotel|motel|hostel|guest_house|apartment|chalet|camp_site|caravan_site)$"]["name"](${bb});`,
    `nwr["shop"]["name"](${bb});`,
    `nwr["craft"]["name"](${bb});`,
    `nwr["leisure"~"^(fitness_centre|sports_centre|water_park|miniature_golf|horse_riding|marina)$"]["name"](${bb});`,
  ].join('\n');
  const elements = await overpass(`[out:json][timeout:200];(\n${sel}\n);out center tags;`);
  log(`OSM: ${elements.length} elementi nel riquadro della provincia`);
  const locate = makeLocator();
  const used = new Set();
  const items = [];
  for (const el of elements) {
    const t = el.tags ?? {};
    const category = categorize(t);
    if (!category || t.disused || t['disused:shop'] || t.abandoned) continue;
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (lat == null || lng == null) continue;
    const istat = locate(lat, lng);
    if (!istat) continue;
    const street = [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(', ');
    let id = `osm-${slugify(t.name)}-${istat}`;
    if (used.has(id)) id = `osm-${el.type[0]}${el.id}`;
    used.add(id);
    const kind = t.tourism ? TOURISM[t.tourism] : null;
    const cuisine = (t.cuisine ?? '')
      .split(';')
      .map((c) => CUISINE[c.trim()])
      .filter(Boolean);
    items.push({
      id,
      osm: `${el.type}/${el.id}`,
      name: t.name.trim(),
      category,
      comuneIstat: istat,
      lat: round5(lat),
      lng: round5(lng),
      address: street || null,
      phone: clean(t.phone ?? t['contact:phone']),
      email: clean(t.email ?? t['contact:email']),
      website: url(clean(t.website ?? t['contact:website'])),
      openingHours: clean(t.opening_hours),
      services: [kind, ...cuisine, t.wheelchair === 'yes' ? 'accessibile in sedia a rotelle' : null, t.outdoor_seating === 'yes' ? 'tavoli all\'aperto' : null].filter(Boolean).slice(0, 4),
      tag: Object.entries(t).find(([k]) => ['amenity', 'tourism', 'shop', 'craft', 'leisure'].includes(k))?.join('=') ?? null,
    });
  }
  items.sort((a, b) => a.comuneIstat.localeCompare(b.comuneIstat) || a.name.localeCompare(b.name, 'it'));
  writeJson('businesses.osm.json', items, {
    source: 'OpenStreetMap',
    license: 'ODbL 1.0 – © OpenStreetMap contributors',
    url: 'https://www.openstreetmap.org/copyright',
    note: 'Dati inseriti dalla comunità OSM, non verificati dai titolari.',
  });
  return items.length;
}
