#!/usr/bin/env node
// Importa dati reali da fonti aperte in src/data/imported/*.json.
//
// Uso:   node scripts/import-open-data.mjs [wikidata] [osm] [indicepa] [farmacie]
//        (senza argomenti: tutte le fonti)
// Dietro un proxy HTTPS (es. ambienti aziendali): NODE_USE_ENV_PROXY=1 node scripts/import-open-data.mjs
//
// I file generati vanno controllati (git diff) e poi pubblicati con un normale commit.
import { log } from './import/lib.mjs';

const SOURCES = {
  wikidata: () => import('./import/wikidata.mjs').then((m) => m.importWikidata()),
  osm: () => import('./import/osm.mjs').then((m) => m.importOsm()),
  indicepa: () => import('./import/indicepa.mjs').then((m) => m.importIndicePA()),
  farmacie: () => import('./import/farmacie.mjs').then((m) => m.importFarmacie()),
};

const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SOURCES);
let failed = 0;
for (const name of wanted) {
  if (!SOURCES[name]) {
    console.error(`Fonte sconosciuta: ${name}. Disponibili: ${Object.keys(SOURCES).join(', ')}`);
    process.exit(2);
  }
  try {
    log(`── ${name}`);
    const n = await SOURCES[name]();
    log(`✓ ${name}: ${n} elementi`);
  } catch (e) {
    failed++;
    console.error(`✗ ${name}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
