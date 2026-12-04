// Luoghi di interesse (chiese, musei, castelli, siti archeologici, aree protette…) da Wikidata (CC0),
// con foto da Wikimedia Commons (licenza e autore riportati per ogni immagine).
import { fetchRetry, loadComuni, log, makeLocator, round5, sleep, slugify, writeJson } from './lib.mjs';

const SPARQL = 'https://query.wikidata.org/sparql';

// Ordine = priorità: la prima regola che corrisponde a uno dei tipi dell'elemento decide la categoria.
const RULES = [
  ['musei', /^(museo|pinacoteca|galleria d'arte|palazzo museo|antiquarium)/],
  ['archeologia', /^(sito archeologico|necropoli|tomba etrusca|tomba a|parco archeologico|città antica|rovine|anfiteatro romano|teatro romano|villa romana|terme romane|area archeologica|insediamento etrusco)/],
  ['castelli', /^(castello|rocca|fortezza|forte|fortificazione)/],
  ['chiese', /^(chiesa|basilica|concattedrale|cattedrale|duomo|santuario|oratorio|cappella|convento|monastero|abbazia|pieve|eremo|collegiata|edificio religioso)/],
  ['giardini', /^(villa|giardino|parco storico|giardino all'italiana|parco urbano)/],
  ['palazzi', /^(palazzo|palazzo italiano|palazzo nobiliare|casa storica|casa-torre)$/],
  ['laghi', /^(lago|lago vulcanico|lago craterico|bacino artificiale)$/],
  ['parchi', /^(area protetta|area naturale protetta|riserve naturali regionali|riserva naturale|parco naturale|parco regionale|oasi|cascata|gola|forra|monumento naturale)/],
  ['trekking', /^(sentiero escursionistico|percorso escursionistico|cammino)/],
  ['monumenti', /^(fontana|teatro|monumento|porta cittadina|mura cittadine|torre|torre difensiva|torre civica|ponte|acquedotto|anfiteatro|obelisco|arco)/],
];
const SKIP = /^(cimitero|sepoltura|frazione|insediamento umano|comune italiano|palazzo comunale|sede municipale|biblioteca|archivio|stazione|fermata|scuola|ufficio postale|stazione meteorologica|elezione papale)/;

function categorize(types) {
  for (const [cat, re] of RULES) if (types.some((t) => re.test(t))) return cat;
  return null;
}

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

async function sparql(query) {
  const res = await fetchRetry(SPARQL, {
    method: 'POST',
    headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ query }),
    expectJson: true,
  });
  return (await res.json()).results.bindings;
}

/** Autore e licenza delle immagini Commons (50 per richiesta). */
async function commonsCredits(files) {
  const out = new Map();
  for (let i = 0; i < files.length; i += 50) {
    const titles = files.slice(i, i + 50).map((f) => 'File:' + f).join('|');
    const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=960&titles=${encodeURIComponent(titles)}`;
    const data = await (await fetchRetry(url, {}, { wait: 15000 })).json();
    const norm = new Map((data.query.normalized ?? []).map((n) => [n.to, n.from]));
    for (const p of Object.values(data.query.pages ?? {})) {
      const ii = p.imageinfo?.[0];
      if (!ii) continue;
      const m = ii.extmetadata ?? {};
      const strip = (v) => (v?.value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      const license = strip(m.LicenseShortName);
      // Solo licenze libere riutilizzabili
      if (!/^(CC|Public domain|PD|CC0|GFDL|Attribution)/i.test(license)) continue;
      const author = strip(m.Artist).slice(0, 80) || 'autore non indicato';
      const original = (norm.get(p.title) ?? p.title).replace(/^File:/, '');
      out.set(original, { url: ii.thumburl ?? ii.url, credit: `${author} · ${license} · Wikimedia Commons`, page: ii.descriptionurl });
    }
    await sleep(1500);
  }
  return out;
}

export async function importWikidata() {
  const comuni = loadComuni();
  const locate = makeLocator();
  const values = comuni.map((c) => `"${c.istat}"`).join(' ');
  log('Wikidata: interrogo i luoghi georeferenziati dei 60 Comuni (il servizio può limitare a 1 richiesta/minuto)…');
  const rows = await sparql(`
SELECT ?item ?itemLabel ?itemDescription (SAMPLE(?coord) AS ?c) (SAMPLE(?img) AS ?image) (SAMPLE(?web) AS ?site) (SAMPLE(?wp) AS ?wiki)
       (GROUP_CONCAT(DISTINCT ?typeLabel; separator="|") AS ?types) WHERE {
  VALUES ?istat { ${values} }
  ?comune wdt:P635 ?istat .
  ?item wdt:P131 ?comune ; wdt:P625 ?coord ; wdt:P31 ?type .
  ?type rdfs:label ?typeLabel . FILTER(lang(?typeLabel)="it")
  OPTIONAL { ?item wdt:P18 ?img }
  OPTIONAL { ?item wdt:P856 ?web }
  OPTIONAL { ?wp schema:about ?item ; schema:isPartOf <https://it.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "it,en". }
} GROUP BY ?item ?itemLabel ?itemDescription`);
  log(`Wikidata: ${rows.length} righe`);

  const seen = new Set();
  const places = [];
  for (const r of rows) {
    const qid = r.item.value.split('/').pop();
    if (seen.has(qid)) continue;
    seen.add(qid);
    const name = r.itemLabel?.value ?? '';
    if (!name || /^Q\d+$/.test(name)) continue; // nessuna etichetta italiana/inglese
    const types = r.types.value.split('|');
    if (types.every((t) => SKIP.test(t))) continue;
    const category = categorize(types);
    if (!category) continue;
    const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.c?.value ?? '');
    if (!m) continue;
    const lng = Number(m[1]);
    const lat = Number(m[2]);
    const istat = locate(lat, lng);
    if (!istat) continue; // coordinate fuori dai confini provinciali: scartato
    places.push({
      qid,
      name,
      category,
      comuneIstat: istat,
      description: cap(r.itemDescription?.value ?? ''),
      types: types.filter((t) => !SKIP.test(t)).slice(0, 4),
      lat: round5(lat),
      lng: round5(lng),
      image: r.image ? decodeURIComponent(r.image.value.split('/Special:FilePath/').pop()) : null,
      website: r.site?.value ?? null,
      wikipedia: r.wiki?.value ?? null,
    });
  }
  log(`Wikidata: ${places.length} luoghi classificati; recupero autori e licenze delle foto…`);
  const credits = await commonsCredits([...new Set(places.map((p) => p.image).filter(Boolean))]);
  const used = new Set();
  const items = places
    .map((p) => {
      const photo = p.image ? credits.get(p.image) : null;
      let id = `wd-${slugify(p.name)}`;
      if (used.has(id)) id = `${id}-${p.qid.toLowerCase()}`;
      used.add(id);
      const { image: _image, ...rest } = p;
      return { ...rest, id, photo: photo ?? null };
    })
    .sort((a, b) => a.comuneIstat.localeCompare(b.comuneIstat) || a.name.localeCompare(b.name, 'it'));
  writeJson('places.wikidata.json', items, {
    source: 'Wikidata',
    license: 'Dati CC0; foto da Wikimedia Commons con licenze libere indicate per ciascuna immagine',
    url: 'https://www.wikidata.org/',
  });
  return items.length;
}
