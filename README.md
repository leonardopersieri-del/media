# TUSCIA CONNECT

**Il territorio, finalmente connesso.**

Web app per tutta la Provincia di Viterbo (60 Comuni): notizie, eventi, turismo, attività locali, mappa interattiva, meteo e allerte, segnalazioni dei cittadini, agenda personale e un assistente ("Tuscia AI"). Funziona da mobile (prima di tutto) e da desktop, con pannello di amministrazione a ruoli.

> **Stato: prototipo funzionante.** Tutte le pagine e i pulsanti funzionano. I contenuti editoriali (notizie, eventi, attività, segnalazioni) sono **dimostrativi** e sempre etichettati **DEMO**. Le integrazioni esterne che richiedono accordi o chiavi **non sono attive** e l'app lo dichiara (pagina `/integrazioni`).

## Avvio rapido

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # typecheck + build di produzione in dist/
npm run test:e2e     # smoke test Playwright (richiede prima npm run build)
```

### Account demo (pannello `/admin`)

Password per tutti: `demo-tuscia`. Nella pagina **Accedi** ci sono i pulsanti per entrare con un clic.

| Account | Ruolo |
|---|---|
| superadmin@demo.tusciaconnect.it | Super amministratore |
| redazione@demo.tusciaconnect.it | Redazione |
| eventi@demo.tusciaconnect.it | Gestore eventi |
| attivita@demo.tusciaconnect.it | Gestore attività commerciali |
| segnalazioni@demo.tusciaconnect.it | Operatore segnalazioni |
| cittadino@demo.tusciaconnect.it | Cittadino |

In modalità prototipo l'autenticazione è **locale al browser** (hash SHA-256 con salt in `localStorage`): serve solo a provare i ruoli, non è una protezione reale. In produzione si usa Supabase Auth con le policy RLS di `supabase/migrations`.

## Cosa è reale e cosa è dimostrativo

| Area | Stato |
|---|---|
| 60 Comuni: nomi, codici ISTAT, CAP, superficie, coordinate del centro | **Reale** (open data ISTAT, vedi `scripts/generate-territorial-data.py`) |
| Confini comunali sulla mappa | **Reale** (ISTAT, versione generalizzata, CC BY 3.0) |
| Mappa di base | **Reale** (tile OpenStreetMap; per traffico elevato serve un provider dedicato) |
| Servizi pubblici sulla mappa (farmacie, ospedali, scuole, stazioni…) | **Reale**, caricati a richiesta da OpenStreetMap (Overpass API) |
| Meteo e previsioni | **Reale** (Open-Meteo, CC BY 4.0). Se il servizio non risponde l'app mostra "servizio non disponibile", mai dati inventati |
| Allerte meteo/protezione civile | **Non attive**: richiedono una fonte ufficiale (`VITE_ALERTS_ENDPOINT`). L'app rimanda ai canali ufficiali |
| Luoghi e itinerari turistici | Schede redazionali prudenti + **luoghi importati da Wikidata** (735 in tutti i 60 Comuni, coordinate e foto con licenza libera e autore). **Nessun orario o prezzo inventato** |
| Contatti ufficiali dei Comuni | **Reale** (IndicePA: indirizzo, PEC, email istituzionale, sito, sindaco; CC BY 4.0) |
| Farmacie | **Reale** (Ministero della Salute, 113 farmacie attive; IODL 2.0) |
| Attività commerciali da OpenStreetMap | **Reale ma non verificato** dai titolari: etichettato "da OpenStreetMap · non verificata" |
| Notizie, eventi, avvisi, segnalazioni | **DEMO**, salvo le ricorrenze tradizionali note (es. Santa Rosa, 3 settembre) indicate come tali |
| Assistente Tuscia AI | Motore di **ricerca locale** sui contenuti della piattaforma (nessun modello AI collegato). Pronto per un modello reale via server |
| Notifiche | In-app. Push/email non configurati |
| Inoltro segnalazioni agli enti | **Non automatico.** Lo stato "Inoltrata" si imposta solo dopo un inoltro reale, indicando il canale (es. PEC) |

## Architettura

- **Frontend**: Vite + React 18 + TypeScript (strict) + Tailwind CSS, rotte caricate a richiesta (`src/App.tsx`), mappe con Leaflet / react-leaflet.
- **Dati** (`src/services/store.ts`): collezioni sincrone persistite in `localStorage`, con un adattatore opzionale verso Supabase (`src/services/supabaseSync.ts`). Ogni contenuto ha `comuneIstat`, `status` (bozza / in moderazione / pubblicato) e `demo`.
- **Permessi** (`src/services/permissions.ts`): matrice ruolo → permessi; ogni azione amministrativa finisce nel registro attività (`src/services/audit.ts`).
- **Assistente** (`src/services/assistant/`): interfaccia `AssistantProvider` con due implementazioni:
  - `localProvider`: riconoscimento delle intenzioni + ricerca testuale sui contenuti; risponde solo con ciò che trova e lo dice quando non trova nulla;
  - `remoteProvider`: invia domanda + documenti pertinenti a `VITE_ASSISTANT_ENDPOINT`; in caso di errore torna al motore locale e lo segnala.
- **Server (opzionale)**: `supabase/migrations/0001_schema.sql` (tabelle, ruoli, RLS, bucket foto privato, limite segnalazioni) e `supabase/functions/assistant` (Edge Function che interroga Claude).

```
src/
  components/   UI riutilizzabili (card, layout, mappa, meteo)
  config/       categorie, navigazione, variabili d'ambiente
  data/         Comuni (generati), luoghi, itinerari, contenuti demo
  pages/        pagine pubbliche + admin/
  services/     store, auth, permessi, meteo, geo, assistente, notifiche
  state/        contesto applicativo (utente, Comune, preferiti, preferenze)
supabase/       schema SQL e Edge Function
scripts/        generazione dati territoriali, importatori di dati aperti, smoke test
```

## Importare contenuti senza inserirli a mano

### 1. Dati aperti (automatico, mensile)

```bash
NODE_USE_ENV_PROXY=1 node scripts/import-open-data.mjs            # tutte le fonti
node scripts/import-open-data.mjs wikidata osm                     # solo alcune
```

| Fonte | File generato | Contenuto | Licenza |
|---|---|---|---|
| Wikidata + Wikimedia Commons | `places.wikidata.json` | luoghi di interesse con coordinate, link Wikipedia e foto (solo licenze libere, con autore) | CC0 / licenze delle singole foto |
| OpenStreetMap (Overpass) | `businesses.osm.json` | ristoranti, bar, alloggi, negozi, artigiani… con orari dichiarati | ODbL – © OpenStreetMap contributors |
| IndicePA | `comuni.indicepa.json` | contatti ufficiali dei 60 Comuni | CC BY 4.0 |
| Ministero della Salute | `farmacie.json` | farmacie attive con indirizzo e, se coerenti, coordinate | IODL 2.0 |

I file finiscono in `public/data/imported/` e l'app li unisce all'archivio all'avvio (`src/services/importedData.ts`) con queste regole:
un elemento **modificato dalla redazione non viene più sovrascritto**, uno **eliminato non viene reinserito**, e le schede redazionali con lo stesso nome nello stesso Comune hanno la precedenza (ricevono solo coordinate e foto mancanti). Ogni punto viene assegnato al Comune tramite i confini ISTAT: i punti fuori provincia sono scartati. Ogni scheda mostra la fonte e la licenza; l'elenco completo è in `/fonti`.

La GitHub Action `.github/workflows/aggiorna-dati-aperti.yml` ripete l'importazione il 2 di ogni mese e, se ci sono novità, le pubblica sul ramo `aggiornamento-dati` per la revisione.
Con Supabase attivo i dati importati vanno caricati nel database lato server (stesso formato), non dal browser.

### 2. Eventi da organizzatori e Pro Loco

- **Modulo pubblico** `/eventi/proponi`: chiunque può proporre un evento; resta "in moderazione" finché lo staff non lo approva in *Admin → Importa contenuti → Proposte ricevute*. Il contatto del referente è visibile solo allo staff (con Supabase: tabella `submission_private`, migrazione `0002_proposte.sql`).
- **Calendari ICS** (*Admin → Importa contenuti → Calendari ICS*): incolla l'indirizzo pubblico iCal (es. Google Calendar), carica il file .ics o incollane il testo. Comune e categoria vengono proposti in automatico e si correggono nell'anteprima; gli eventi diventano bozze e, reimportando lo stesso calendario, non si duplicano.

### 3. Feed RSS e pagine web con l'AI (lato server)

- **Feed RSS/Atom** dei siti istituzionali: titolo, estratto e link all'originale come bozze.
- **Pagina web con AI**: l'indirizzo di una pagina "Eventi" o "Notizie" (o il testo di un comunicato/locandina) viene letto dalla funzione server `supabase/functions/import-helper`, che chiede a Claude di estrarre gli elementi in un formato strutturato con **avvertenze** (anno dedotto, orario mancante…) e la frase di origine. Nulla viene pubblicato senza revisione.

```bash
supabase secrets set ANTHROPIC_API_KEY=...  ALLOWED_ORIGIN=https://tuo-dominio.it
supabase functions deploy import-helper
```
poi `VITE_IMPORT_ENDPOINT=https://<progetto>.supabase.co/functions/v1/import-helper`. La funzione accetta solo utenti staff (token Supabase), scarica solo indirizzi pubblici (protezione SSRF, massimo 2 MB) e usa `claude-opus-5-5` con fallback lato server. Senza configurazione il pannello lo dice chiaramente; feed e calendari dei siti che consentono CORS funzionano comunque direttamente dal browser.

## Privacy e sicurezza

- Nel frontend ci sono **solo variabili pubbliche** (`VITE_*`). La chiave del modello AI resta nei secret della Edge Function.
- Le segnalazioni pubbliche **non contengono dati personali**: il contatto del segnalante è separato (`report_private`) e visibile solo agli operatori. Le foto vengono ridimensionate e private dei metadati EXIF (inclusa la posizione GPS) prima dell'invio.
- Nessun cookie di profilazione; la posizione è chiesta solo quando serve. Dal profilo l'utente può esportare i propri dati (JSON) e cancellare l'account.
- Accessibilità: navigazione da tastiera, focus visibile, testo grande, alto contrasto, riduzione animazioni (pagina `/accessibilita`).

## Attivare le integrazioni

1. **Supabase** (database, login reale, foto): creare il progetto, eseguire `supabase/migrations/0001_schema.sql` e `0002_proposte.sql`, impostare `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (vedi `.env.example`). Assegnare i ruoli staff in `profiles.role`.
2. **Assistente AI**:
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=...       # chiave dalla Claude Console
   supabase secrets set ALLOWED_ORIGIN=https://tuo-dominio.it
   supabase functions deploy assistant
   ```
   poi `VITE_ASSISTANT_ENDPOINT=https://<progetto>.supabase.co/functions/v1/assistant`. La funzione usa `claude-opus-5-5`, risponde solo sulla base dei contenuti della piattaforma che le vengono passati, cita le fonti e ha il **fallback lato server** attivo (se il modello è sovraccarico l'API risponde con un modello di riserva).
3. **Allerte ufficiali**: un piccolo proxy server verso il bollettino del Centro Funzionale della Regione Lazio / Protezione Civile, esposto in `VITE_ALERTS_ENDPOINT` (formato in `src/services/weather.ts`, `getOfficialAlerts`).
4. **Notifiche push/email**: Web Push (chiavi VAPID sul server) o un provider email.
5. **Accesso con SPID/CIE**: tramite un fornitore di identità accreditato.
6. **Inoltro segnalazioni**: accordi con i Comuni (PEC, protocollo o API dei loro sistemi).
7. **Contenuti reali**: redazione e fonti autorizzate (feed dei Comuni, Pro Loco, testate con licenza), foto con licenza.
8. **Tile della mappa**: per traffico di produzione, un provider di tile (le tile pubbliche OSM hanno limiti d'uso).

## Test

`npm run test:e2e` avvia `vite preview` e con Playwright visita 28 rotte su viewport mobile (390 px) e desktop. Controlla gli errori JavaScript, la presenza dell'H1, i link vuoti e lo scorrimento orizzontale su mobile, apre il primo dettaglio di ogni elenco e prova i flussi admin: login demo, tutte le sezioni, cambio di stato di una segnalazione e blocco di "Inoltrata" senza conferma, proposta pubblica di un evento (non visibile prima della moderazione, contatti mai esposti in pubblico), importazione di un calendario ICS e di un feed RSS come bozze. Durante il test le richieste a servizi esterni (tile, meteo, Overpass) vengono bloccate, così si verificano anche i messaggi di "servizio non disponibile".
