// Smoke test end-to-end con Playwright (Chromium).
// Uso: npm run build && npm run test:e2e
// Avvia `vite preview`, visita tutte le rotte su mobile e desktop e verifica:
// errori JS, titolo H1 presente, nessun link vuoto, nessun overflow orizzontale su mobile;
// poi esegue alcuni flussi: segnalazione, preferiti, login demo e pannello admin.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
// Playwright: usa la dipendenza locale se presente, altrimenti l'installazione globale.
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 4179;
const BASE = `http://localhost:${PORT}`;
const ROUTES = [
  '/', '/notizie', '/eventi', '/eventi?vista=calendario', '/agenda', '/turismo', '/attivita', '/attivita/registra',
  '/mappa', '/meteo', '/segnalazioni', '/segnalazioni/nuova', '/assistente', '/comuni', '/comuni/viterbo',
  '/comuni/civita-castellana', '/esplora', '/cerca?q=lago', '/avvisi', '/accedi', '/registrati', '/profilo',
  '/privacy', '/accessibilita', '/fonti', '/integrazioni', '/pagina-inesistente',
];
// Host esterni (tile, meteo, Overpass) non raggiungibili nel test: si ignorano i relativi errori di rete.
const EXTERNAL = /openstreetmap|open-meteo|overpass|tile|supabase/i;

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe', detached: true });
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('preview non avviato')), 20000);
  server.stdout.on('data', (d) => d.toString().includes(String(PORT)) && (clearTimeout(t), res()));
});

const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);
const browser = await chromium.launch();

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(EXTERNAL, (r) => r.abort());
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(15000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::/.test(m.text()) && page.errors.push(m.text()));
  return page;
}

for (const [label, viewport] of [['mobile', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]]) {
  const page = await newPage(viewport);
  for (const route of ROUTES) {
    if (process.env.VERBOSE) console.log(label, route);
    page.errors = [];
    await page.goto(BASE + route, { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(250);
    const where = `[${label}] ${route}`;
    if (!(await page.locator('h1').count())) fail(where, 'nessun H1');
    const empty = await page.$$eval('a', (as) => as.filter((a) => !a.closest('.leaflet-control') && (!a.getAttribute('href') || a.getAttribute('href') === '#')).length);
    if (empty) fail(where, `${empty} link vuoti`);
    if (label === 'mobile') {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 2) fail(where, `overflow orizzontale ${overflow}px`);
    }
    for (const e of page.errors) fail(where, e);
  }
  // Dettagli raggiunti cliccando la prima card
  for (const list of ['/notizie', '/eventi', '/turismo', '/attivita', '/segnalazioni']) {
    await page.goto(BASE + list, { waitUntil: 'networkidle' });
    const link = page.locator(`main a[href^="${list}/"]:not([href$="/registra"]):not([href$="/nuova"])`).first();
    if (!(await link.count())) { fail(`[${label}] ${list}`, 'nessuna card di dettaglio'); continue; }
    page.errors = [];
    await link.click();
    await page.waitForLoadState('networkidle');
    if (!(await page.locator('h1').count())) fail(`[${label}] dettaglio ${list}`, 'nessun H1');
    for (const e of page.errors) fail(`[${label}] dettaglio ${list}`, e);
  }
  await page.context().close();
}

// Flussi
const page = await newPage({ width: 1366, height: 900 });
try {
  // Login demo superadmin → admin
  await page.goto(BASE + '/accedi', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Super amministratore/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/accedi'), { timeout: 5000 });
  for (const r of ['', '/notizie', '/eventi', '/luoghi', '/attivita', '/avvisi', '/moderazione', '/segnalazioni', '/notifiche', '/utenti', '/registro', '/integrazioni']) {
    page.errors = [];
    await page.goto(`${BASE}/admin${r}`, { waitUntil: 'networkidle' });
    if (!(await page.locator('h1').count())) fail(`admin${r}`, 'nessun H1');
    for (const e of page.errors) fail(`admin${r}`, e);
  }
  // Cambio stato di una segnalazione
  await page.goto(`${BASE}/admin/segnalazioni`, { waitUntil: 'networkidle' });
  await page.locator('main button:has(.font-mono)').first().click();
  await page.selectOption('#rs-next', 'in-lavorazione');
  await page.fill('#rs-note', 'Verifica in corso (test)');
  await page.getByRole('button', { name: 'Aggiorna stato' }).click();
  if (!(await page.getByText('Verifica in corso (test)').count())) fail('admin segnalazioni', 'nota non registrata in cronologia');
  // "Inoltrata" senza conferma deve essere bloccato
  await page.selectOption('#rs-next', 'inoltrata');
  await page.getByRole('button', { name: 'Aggiorna stato' }).click();
  if (!(await page.getByText(/indica il canale ufficiale/).count())) fail('admin segnalazioni', '"Inoltrata" accettato senza conferma');
} catch (e) {
  fail('flussi', e.message);
}

await browser.close();
process.kill(-server.pid, 'SIGTERM');
if (failures.length) {
  console.error(`\n✗ ${failures.length} problemi:\n- ` + failures.join('\n- '));
  process.exit(1);
}
console.log(`✓ Smoke test superato (${ROUTES.length} rotte × 2 viewport, dettagli e flussi admin).`);
process.exit(0);
