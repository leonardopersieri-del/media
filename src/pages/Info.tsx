import { Link } from 'react-router-dom';
import { CheckCircle2, CircleDashed, Compass, PlugZap, XCircle } from 'lucide-react';
import { features } from '@/config/env';
import { useApp } from '@/state/AppContext';
import { PageHeader, Callout } from '@/components/ui';
import { activeProvider } from '@/services/assistant';
import { useImport } from '@/services/importedData';

function Doc({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} />
      <div className="container-tc max-w-3xl py-8">
        <div className="card space-y-5 p-6 text-[0.95rem] leading-relaxed text-slate-700 sm:p-8 [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-notte-900 [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      </div>
    </>
  );
}

export function Privacy() {
  const { consent, setConsent } = useApp();
  return (
    <Doc eyebrow="GDPR" title="Informativa privacy e consensi">
      <Callout tone="warn">Bozza di informativa per il prototipo. Prima della messa in esercizio va completata con i dati del Titolare, del Responsabile della protezione dei dati (DPO) e validata dall'ente.</Callout>
      <h2>Titolare del trattamento</h2>
      <p>Da definire (ente o soggetto gestore della piattaforma). Contatto DPO: da definire.</p>
      <h2>Dati trattati e finalità</h2>
      <ul>
        <li>Navigazione senza registrazione: solo archiviazione tecnica nel browser (Comune scelto, preferiti, preferenze di accessibilità). Nessun cookie di profilazione.</li>
        <li>Profilo utente: email, nome (facoltativo), Comune preferito, preferenze di notifica — per erogare i servizi personalizzati.</li>
        <li>Segnalazioni: categoria, Comune, posizione, descrizione, foto facoltativa, email facoltativa — per la gestione della segnalazione. I dati del segnalante non sono mai pubblicati; le foto vengono ricompresse eliminando i metadati (incluse le coordinate GPS).</li>
        <li>Richieste delle attività: dati del referente — per verificare e gestire la scheda.</li>
      </ul>
      <h2>Minimizzazione e conservazione</h2>
      <p>Raccogliamo solo i dati indispensabili. Tempi di conservazione proposti: segnalazioni risolte anonimizzate dopo 24 mesi; account inattivi cancellati dopo 36 mesi previo avviso; registro attività amministrative 5 anni.</p>
      <h2>Servizi di terze parti</h2>
      <ul>
        <li>OpenStreetMap (riquadri cartografici) e Overpass API: ricevono l'indirizzo IP del dispositivo per servire i dati della mappa.</li>
        <li>Open-Meteo: riceve le coordinate del centro del Comune selezionato (non la tua posizione).</li>
        <li>Assistente AI (se collegato): le domande sono inviate al server della piattaforma; non inserire dati personali nelle domande.</li>
      </ul>
      <h2>I tuoi diritti</h2>
      <p>Accesso, rettifica, cancellazione, limitazione, portabilità e opposizione (artt. 15-22 GDPR), reclamo al Garante per la protezione dei dati personali. Dal <Link to="/profilo" className="font-semibold underline">profilo</Link> puoi esportare i tuoi dati ed eliminare l'account.</p>
      <h2>Gestione dei consensi</h2>
      <div className="space-y-2">
        <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
          Memorizzare preferenze personalizzate (Comune, preferiti)
          <input type="checkbox" className="h-5 w-5" checked={consent.preferences} onChange={(e) => setConsent({ preferences: e.target.checked })} />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
          Uso della posizione per le segnalazioni (richiesto di volta in volta dal browser)
          <input type="checkbox" className="h-5 w-5" checked={consent.location} onChange={(e) => setConsent({ location: e.target.checked })} />
        </label>
        {consent.at && <p className="text-xs text-slate-500">Ultima scelta registrata: {new Date(consent.at).toLocaleString('it-IT')}</p>}
      </div>
    </Doc>
  );
}

export function Accessibility() {
  const { prefs, setPrefs } = useApp();
  return (
    <Doc eyebrow="Accessibilità" title="Dichiarazione di accessibilità">
      <p>Tuscia Connect è progettata seguendo le Linee guida WCAG 2.1 livello AA e le Linee guida AgID sull'accessibilità degli strumenti informatici.</p>
      <ul>
        <li>Navigazione completa da tastiera, collegamento “Vai al contenuto”, indicatori di focus visibili.</li>
        <li>Struttura semantica, etichette per i controlli, testi alternativi per le immagini e le illustrazioni.</li>
        <li>Contrasto dei colori adeguato; modalità ad alto contrasto, testo ingrandito e riduzione delle animazioni.</li>
        <li>Layout responsive pensato prima per smartphone, con target di tocco ampi.</li>
      </ul>
      <h2>Regola la visualizzazione</h2>
      <div className="space-y-2">
        {(
          [
            ['largeText', 'Testo più grande'],
            ['highContrast', 'Contrasto elevato'],
            ['reduceMotion', 'Riduci animazioni'],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
            {l}
            <input type="checkbox" className="h-5 w-5" checked={prefs[k]} onChange={(e) => setPrefs({ [k]: e.target.checked })} />
          </label>
        ))}
      </div>
      <h2>Limiti noti</h2>
      <p>La mappa interattiva può risultare meno fruibile con lettori di schermo: tutti i contenuti cartografici sono disponibili anche come elenchi nelle pagine dei Comuni, del Turismo e delle Attività. La verifica formale (audit) è da eseguire prima della pubblicazione.</p>
    </Doc>
  );
}

const IMPORT_LABELS = { places: 'Luoghi di interesse', businesses: 'Attività commerciali e ricettive', farmacie: 'Farmacie', comuni: 'Contatti ufficiali dei Comuni' } as const;

function ImportedSources() {
  const places = useImport('places');
  const businesses = useImport('businesses');
  const farmacie = useImport('farmacie');
  const comuni = useImport('comuni');
  const rows = [
    ['places', places],
    ['businesses', businesses],
    ['farmacie', farmacie],
    ['comuni', comuni],
  ] as const;
  return (
    <ul>
      {rows.map(([k, d]) => (
        <li key={k}>
          <strong>{IMPORT_LABELS[k]}</strong>:{' '}
          {d === undefined ? (
            'caricamento…'
          ) : d ? (
            <>
              {d.meta.count} elementi da{' '}
              <a href={d.meta.url} target="_blank" rel="noopener noreferrer">
                {d.meta.source}
              </a>{' '}
              ({d.meta.license}), aggiornati il {new Date(d.meta.generatedAt).toLocaleDateString('it-IT')}.{d.meta.note ? ` ${d.meta.note}` : ''}
            </>
          ) : (
            'non ancora importati.'
          )}
        </li>
      ))}
      <li>
        Gli import sono riproducibili con <code>scripts/import-open-data.mjs</code> e vengono ripetuti ogni mese. Le schede modificate dalla redazione non vengono sovrascritte.
      </li>
    </ul>
  );
}

export function Sources() {
  return (
    <Doc eyebrow="Trasparenza" title="Fonti dei dati e crediti">
      <h2>Dati importati da fonti aperte</h2>
      <ImportedSources />
      <h2>Altre fonti</h2>
      <ul>
        <li>
          <strong>Comuni</strong>: elenco, codici ISTAT, CAP, superficie e coordinate del centro dei 60 Comuni — dati ISTAT, tramite il pacchetto open source <em>italian-cap-comuni-province</em> (licenza MIT).
        </li>
        <li>
          <strong>Confini comunali</strong>: ISTAT, confini delle unità amministrative (versione generalizzata), licenza CC BY 3.0 — tramite il pacchetto <em>confini-istat</em>.
        </li>
        <li>
          <strong>Cartografia</strong>: © OpenStreetMap contributors (ODbL). Servizi pubblici in tempo reale tramite Overpass API.
        </li>
        <li>
          <strong>Meteo</strong>: Open-Meteo.com, licenza CC BY 4.0.
        </li>
        <li>
          <strong>Schede turistiche</strong>: testi redazionali con informazioni storiche consolidate. Orari, prezzi e coordinate puntuali non sono pubblicati finché non verificati.
        </li>
        <li>
          <strong>Notizie, eventi, attività, avvisi, segnalazioni di esempio</strong>: contenuti DEMO, non reali.
        </li>
        <li>
          <strong>Immagini</strong>: illustrazioni generate dal codice dell'applicazione. Le fotografie reali vanno caricate con licenza e crediti (es. Wikimedia Commons, archivi dei Comuni).
        </li>
      </ul>
    </Doc>
  );
}

type Status = 'attivo' | 'parziale' | 'non-configurato';
function Row({ name, status, detail, todo }: { name: string; status: Status; detail: string; todo?: string }) {
  const I = status === 'attivo' ? CheckCircle2 : status === 'parziale' ? CircleDashed : XCircle;
  const color = status === 'attivo' ? 'text-emerald-600' : status === 'parziale' ? 'text-amber-600' : 'text-slate-400';
  const label = status === 'attivo' ? 'Attivo' : status === 'parziale' ? 'Parziale' : 'Non configurato';
  return (
    <li className="flex gap-3 py-4">
      <I className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} />
      <div>
        <p className="font-semibold">
          {name} <span className={`ml-1 text-xs font-bold uppercase ${color}`}>{label}</span>
        </p>
        <p className="text-sm text-slate-600">{detail}</p>
        {todo && <p className="mt-1 text-xs text-slate-500">Per attivarlo: {todo}</p>}
      </div>
    </li>
  );
}

export function Integrations() {
  return (
    <>
      <PageHeader eyebrow="Trasparenza" title="Stato delle integrazioni" subtitle="Cosa è collegato davvero e cosa manca per attivare i servizi esterni." icon={<PlugZap className="h-7 w-7" />} />
      <div className="container-tc max-w-3xl py-8">
        <ul className="card divide-y divide-slate-100 px-5">
          <Row name="Dati territoriali ISTAT (60 Comuni e confini)" status="attivo" detail="Inclusi nell'applicazione." />
          <Row name="Mappa OpenStreetMap / Leaflet" status="attivo" detail="Riquadri dai server della OpenStreetMap Foundation (uso dimostrativo)." todo="in produzione usare un fornitore di tile con contratto o un proprio tile server." />
          <Row name="Servizi pubblici da OpenStreetMap (Overpass API)" status="attivo" detail="Farmacie, ospedali, municipi, stazioni… caricati su richiesta dalla mappa." />
          <Row name="Meteo Open-Meteo" status="attivo" detail="Previsioni reali richieste dal browser, senza chiave API. In caso di errore viene mostrato “servizio non disponibile”." />
          <Row name="Allerte ufficiali di Protezione Civile" status={features.officialAlerts ? 'attivo' : 'non-configurato'} detail={features.officialAlerts ? 'Endpoint configurato.' : 'Nessuna allerta viene mostrata.'} todo="realizzare un servizio server che legga i bollettini del Centro Funzionale Regione Lazio e impostare VITE_ALERTS_ENDPOINT." />
          <Row name="Database e autenticazione (Supabase)" status={features.supabase ? 'attivo' : 'non-configurato'} detail={features.supabase ? 'Sincronizzazione attiva.' : 'Prototipo: i dati sono salvati nel browser di questo dispositivo.'} todo="creare il progetto Supabase, eseguire le migrazioni in supabase/migrations e impostare VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY." />
          <Row name="Assistente AI (modello linguistico)" status={features.remoteAssistant ? 'attivo' : 'parziale'} detail={`In uso: ${activeProvider.label}.`} todo="pubblicare la funzione supabase/functions/assistant con la chiave del modello come secret del server e impostare VITE_ASSISTANT_ENDPOINT." />
          <Row name="Inoltro segnalazioni agli enti" status="non-configurato" detail="Le segnalazioni restano sulla piattaforma; nessun invio automatico." todo="accordi con i Comuni e integrazione con i loro sistemi (PEC, protocollo informatico o piattaforme di segnalazione)." />
          <Row name="Notifiche push ed email" status="parziale" detail="Notifiche visibili nel centro notifiche dell'app." todo="servizio Web Push (chiavi VAPID) e provider email lato server." />
          <Row name="Dati aperti importati (Wikidata, IndicePA, Ministero della Salute, OpenStreetMap)" status="attivo" detail="Luoghi, contatti dei Comuni e farmacie da fonti aperte, aggiornabili ogni mese. Dettagli e licenze in “Fonti”." />
          <Row name="Proposte di eventi e calendari ICS" status="attivo" detail="Organizzatori e Pro Loco propongono eventi dal modulo pubblico; la redazione importa i calendari ICS. Tutto passa dalla moderazione." />
          <Row name="Notizie da feed RSS ed estrazione AI da pagine web" status={features.importHelper ? 'attivo' : 'parziale'} detail={features.importHelper ? 'Servizio di importazione lato server configurato; i contenuti entrano come bozze.' : 'Feed leggibili solo se il sito lo consente dal browser; estrazione AI non attiva.'} todo="pubblicare la funzione supabase/functions/import-helper e impostare VITE_IMPORT_ENDPOINT." />
          <Row name="SPID / CIE" status="non-configurato" detail="Accesso con email e password." todo="adesione come fornitore di servizi e configurazione di un provider OIDC/SAML." />
        </ul>
        <div className="mt-6">
          <Callout tone="info">Nessuna chiave segreta è contenuta nel codice del frontend: le credenziali dei servizi devono essere configurate esclusivamente lato server.</Callout>
        </div>
      </div>
    </>
  );
}

export function NotFound() {
  return (
    <div className="container-tc grid min-h-[50vh] place-items-center py-16 text-center">
      <div>
        <Compass className="mx-auto h-12 w-12 text-notte-300" />
        <h1 className="mt-4 text-3xl font-extrabold">Pagina non trovata</h1>
        <p className="mt-2 text-slate-600">Il contenuto che cerchi non esiste o è stato rimosso.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/" className="btn-primary">
            Torna alla home
          </Link>
          <Link to="/cerca" className="btn-outline">
            Cerca
          </Link>
        </div>
      </div>
    </div>
  );
}
