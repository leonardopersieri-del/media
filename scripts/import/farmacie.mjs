// Farmacie attive in provincia di Viterbo dall'open data del Ministero della Salute (IODL 2.0).
import { fetchRetry, log, makeLocator, round5, writeJson } from './lib.mjs';

const PAGE = 'https://www.dati.salute.gov.it/it/dataset/farmacie/';
const BASE = 'https://www.dati.salute.gov.it';

function parseCsv(text) {
  const [head, ...lines] = text.split(/\r?\n/).filter(Boolean);
  const cols = head.split(';');
  return lines.map((l) => {
    const v = l.split(';');
    return Object.fromEntries(cols.map((c, i) => [c, (v[i] ?? '').trim()]));
  });
}
const num = (s) => Number(String(s).replace(',', '.'));
const title = (s) =>
  s
    .toLowerCase()
    .replace(/(^|[\s'(./-])([a-zàèéìòù])/g, (_, a, b) => a + b.toUpperCase())
    .replace(/\b(S\.r\.l\.|S\.n\.c\.|S\.a\.s\.|S\.p\.a\.)/gi, (m) => m.toLowerCase())
    .replace(/\bDott\b/g, 'dott')
    .replace(/\bDr\b/g, 'dr');

export async function importFarmacie() {
  // Il nome del file cambia a ogni aggiornamento: lo si ricava dalla pagina del dataset.
  const page = await (await fetchRetry(PAGE, {}, { wait: 15000 })).text();
  const path = /\/sites\/default\/files\/opendata\/FRM_FARMA_[^"]+\.csv/.exec(page)?.[0];
  if (!path) throw new Error('file CSV delle farmacie non trovato nella pagina del dataset');
  log(`Farmacie: scarico ${path}`);
  const rows = parseCsv(await (await fetchRetry(BASE + path, {}, { wait: 15000 })).text());
  const locate = makeLocator();
  const items = rows
    .filter((r) => r.sigla_provincia === 'VT' && (r.data_fine_validita === '-' || r.data_fine_validita === ''))
    .map((r) => {
      const lat = num(r.latitudine);
      const lng = num(r.longitudine);
      const ok = Number.isFinite(lat) && Number.isFinite(lng) && locate(lat, lng) === r.cod_comune;
      return {
        id: `farmacia-${r.cod_farmacia}`,
        nome: title(r.descrizione_farmacia),
        tipologia: r.descrizione_tipologia,
        indirizzo: r.indirizzo,
        cap: r.cap,
        frazione: r.frazione && r.frazione !== '-' ? title(r.frazione) : null,
        comuneIstat: r.cod_comune,
        // Coordinate solo se cadono nel Comune dichiarato (altrimenti non affidabili)
        geo: ok ? { lat: round5(lat), lng: round5(lng) } : null,
      };
    })
    .sort((a, b) => a.comuneIstat.localeCompare(b.comuneIstat) || a.nome.localeCompare(b.nome, 'it'));
  // Coordinate identiche per farmacie a indirizzi diversi = posizione approssimata (es. centro del paese): scartate.
  const byCoord = new Map();
  for (const i of items) if (i.geo) byCoord.set(`${i.geo.lat},${i.geo.lng}`, (byCoord.get(`${i.geo.lat},${i.geo.lng}`) ?? 0) + 1);
  for (const i of items) if (i.geo && byCoord.get(`${i.geo.lat},${i.geo.lng}`) > 1) i.geo = null;
  log(`Farmacie: ${items.length} attive, ${items.filter((i) => i.geo).length} con coordinate verificate`);
  writeJson('farmacie.json', items, {
    source: 'Ministero della Salute – Elenco farmacie (open data)',
    license: 'IODL 2.0',
    url: PAGE,
    note: 'Turni e orari non sono inclusi nel dataset: vanno verificati con la farmacia o con l\'ASL di Viterbo.',
  });
  return items.length;
}
