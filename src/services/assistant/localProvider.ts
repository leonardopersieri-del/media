/**
 * Motore locale di "Tuscia AI" — NON è un modello linguistico.
 * Interpreta la domanda con regole di intento + ricerca testuale sui contenuti della piattaforma.
 * Risponde solo con ciò che è presente nei dati; quando non sa, lo dichiara e indica le fonti ufficiali.
 */
import { db } from '@/services/store';
import { getComune, INDICEPA_URL } from '@/data/comuni';
import { weekendRange, fmtWeekday, fmtTime, normalize, startOfDay } from '@/lib/util';
import { buildIndex, detectComune, search } from './retrieval';
import { loadImport } from '@/services/importedData';
import type { AssistantLink, AssistantProvider } from './types';

type Intent = 'eventi' | 'visitare' | 'mangiare' | 'dormire' | 'musei' | 'raggiungere' | 'servizi' | 'rifiuti' | 'meteo' | 'segnala' | 'notizie' | 'saluto' | 'generico';

const RULES: [Intent, RegExp][] = [
  ['saluto', /^(ciao|salve|buongiorno|buonasera|hey)\b/],
  ['rifiuti', /(differenziat|rifiut|spazzatur|ecocentr|isola ecologica|porta a porta)/],
  ['meteo', /(meteo|che tempo|piov|pioggia|temperatur|allert|neve|vento)/],
  ['segnala', /(segnal|buca|lampione|degrado)/],
  ['musei', /(muse[oi])/],
  ['raggiungere', /(come (raggiung|arriv|vado|si arriva)|indicazion|treno|autobus|bus|parcheggi)/],
  ['mangiare', /(mangiar|ristorant|trattori|osteri|cena|pranzo|pizzeri|cucina)/],
  ['dormire', /(dormir|hotel|albergh|b&b|bb|alloggi|pernott)/],
  ['eventi', /(event|manifestazion|concert|sagr|fest|weekend|fine settimana|stasera|spettacol|mostr|cosa succede)/],
  ['servizi', /(servizi|anagrafe|certificat|carta d.identita|tribut|imu|tari|uffici|comune offre)/],
  ['notizie', /(notizi|news|novita|attualita)/],
  ['visitare', /(visitar|vedere|cosa fare|luoghi|monument|borgh|castell|chies|itinerar|gita|escursion|trekking|lago)/],
];

export const localProvider: AssistantProvider = {
  id: 'local',
  label: 'Motore di ricerca locale (nessun modello AI collegato)',
  async answer(_history, question, ctx) {
    const q = normalize(question);
    const intent = RULES.find(([, re]) => re.test(q))?.[0] ?? 'generico';
    const mentioned = detectComune(question);
    const comune = mentioned ?? ctx.comuneIstat;
    const c = getComune(comune);
    const where = c ? ` a ${c.nome}` : ' nella provincia';
    const docs = buildIndex();
    const links: AssistantLink[] = [];
    const notes: string[] = [];
    const markDemo = (demo: boolean) => {
      if (demo && !notes.includes(DEMO_NOTE)) notes.push(DEMO_NOTE);
    };

    if (/farmaci/.test(q)) {
      const data = await loadImport('farmacie');
      if (!data) return { text: 'L\'elenco delle farmacie non è disponibile in questo momento. Puoi consultare il sito dell\'ASL di Viterbo.', links: [] };
      if (!c)
        return {
          text: `Nell'elenco ufficiale del Ministero della Salute risultano ${data.items.length} farmacie attive in provincia di Viterbo. Dimmi il Comune (es. "farmacie a Tarquinia") oppure apri la mappa con il livello Servizi pubblici.`,
          links: [{ label: 'Mappa dei servizi', to: '/mappa' }],
        };
      const list = data.items.filter((f) => f.comuneIstat === c.istat);
      return {
        text: list.length
          ? `Farmacie a ${c.nome} secondo l'elenco ufficiale del Ministero della Salute:\n${list.map((f) => `• ${f.nome} — ${f.indirizzo}${f.frazione ? ` (${f.frazione})` : ''}`).join('\n')}\n\nTurni e orari non sono nei dati ufficiali: verificali con la farmacia o con l'ASL di Viterbo.`
          : `Nell'elenco ufficiale non risultano farmacie a ${c.nome}: cerca nei Comuni vicini sulla mappa.`,
        links: [
          { label: `Servizi e contatti di ${c.nome}`, to: `/comuni/${c.slug}` },
          { label: 'Mappa dei servizi', to: `/mappa?comune=${c.istat}` },
        ],
      };
    }

    switch (intent) {
      case 'saluto':
        return {
          text: 'Ciao! Sono Tuscia AI. Posso aiutarti a trovare luoghi da visitare, eventi, attività, servizi del tuo Comune e informazioni pratiche presenti sulla piattaforma. Cosa ti serve?',
          links: [
            { label: 'Eventi del fine settimana', to: '/eventi?quando=weekend' },
            { label: 'Luoghi da scoprire', to: '/turismo' },
          ],
        };

      case 'eventi': {
        const wk = /(weekend|fine settimana|sabato|domenica)/.test(q);
        const today = /(oggi|stasera)/.test(q);
        const now = new Date(ctx.now);
        const range = wk ? weekendRange(now) : today ? { start: startOfDay(now), end: new Date(startOfDay(now).getTime() + 86400000 - 1) } : { start: startOfDay(now), end: new Date(now.getTime() + 30 * 86400000) };
        const evs = db.events
          .all()
          .filter((e) => e.status === 'pubblicato' && (!comune || e.comuneIstat === comune))
          .filter((e) => {
            const s = new Date(e.start).getTime();
            const en = new Date(e.end ?? e.start).getTime();
            return en >= range.start.getTime() && s <= range.end.getTime();
          })
          .sort((a, b) => a.start.localeCompare(b.start))
          .slice(0, 6);
        const when = wk ? 'questo fine settimana' : today ? 'oggi' : 'nei prossimi 30 giorni';
        if (!evs.length)
          return {
            text: `Non risultano eventi pubblicati sulla piattaforma ${when}${where}. Il calendario potrebbe non essere completo: ti consiglio di controllare anche i canali ufficiali del Comune e della Pro Loco.`,
            links: [{ label: 'Apri il calendario eventi', to: '/eventi' }],
          };
        evs.forEach((e) => {
          const ongoing = new Date(e.start) < range.start && e.end;
          const label = ongoing ? `${e.title} — in corso fino a ${fmtWeekday(e.end!)}` : `${e.title} — ${fmtWeekday(e.start)}, ${fmtTime(e.start)}`;
          links.push({ label, to: `/eventi/${e.id}` });
          markDemo(e.demo);
        });
        links.push({ label: 'Tutti gli eventi', to: wk ? '/eventi?quando=weekend' : '/eventi' });
        return { text: `Ecco gli eventi pubblicati ${when}${where} (${evs.length}):`, links, notes };
      }

      case 'mangiare':
      case 'dormire': {
        const cats = intent === 'mangiare' ? ['ristoranti', 'bar'] : ['alberghi', 'bb'];
        const list = db.businesses.all().filter((b) => b.status === 'pubblicato' && cats.includes(b.category) && (!comune || b.comuneIstat === comune));
        if (!list.length)
          return {
            text: `Sulla piattaforma non ci sono ancora ${intent === 'mangiare' ? 'ristoranti o locali' : 'strutture ricettive'} registrati${where}. Le attività possono richiedere l'inserimento della propria scheda.`,
            links: [
              { label: 'Directory attività', to: '/attivita' },
              { label: 'Registra un\'attività', to: '/attivita/registra' },
            ],
          };
        list.slice(0, 6).forEach((b) => {
          links.push({ label: `${b.name}${b.sponsored ? ' (sponsorizzato)' : ''}`, to: `/attivita/${b.id}` });
          markDemo(b.demo);
        });
        if (list.some((b) => b.sponsored)) notes.push('Alcuni risultati sono contenuti sponsorizzati e sono indicati come tali.');
        return { text: `Ho trovato ${list.length} ${intent === 'mangiare' ? 'locali dove mangiare' : 'strutture dove dormire'}${where}:`, links, notes };
      }

      case 'musei': {
        const ms = db.places.all().filter((p) => p.category === 'musei' && (!comune || p.comuneIstat === comune));
        ms.forEach((p) => links.push({ label: p.name, to: `/turismo/luoghi/${p.id}` }));
        return {
          text:
            'Non ho orari di apertura verificati in tempo reale, quindi non posso dirti con certezza quali musei sono aperti adesso. ' +
            (ms.length ? `Ecco i musei presenti sulla piattaforma${where}; prima della visita verifica gli orari sul sito ufficiale del museo.` : `Non ho schede di musei${where}.`),
          links: [...links, { label: 'Tutti i luoghi della cultura', to: '/turismo?categoria=musei' }],
          notes: ['Orari e prezzi non verificati: consulta sempre il sito ufficiale del luogo.'],
        };
      }

      case 'raggiungere': {
        const target = mentioned ? getComune(mentioned) : undefined;
        const placeHit = search(docs, question, { types: ['luogo'], limit: 1 })[0];
        const dest = placeHit && /(raggiung|arriv)/.test(q) && !target ? placeHit.title : target?.nome;
        if (!dest)
          return {
            text: 'Dimmi quale luogo o Comune vuoi raggiungere (ad esempio: "Come raggiungo Tarquinia?").',
          };
        return {
          text: `Per raggiungere ${dest} puoi aprire il percorso nel navigatore. Per i mezzi pubblici consulta gli orari ufficiali di Cotral (autobus regionali) e Trenitalia: non dispongo di orari in tempo reale.`,
          links: [
            { label: `Indicazioni stradali per ${dest}`, to: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest + ', Viterbo, Italia')}`, external: true },
            { label: 'Cotral — orari autobus', to: 'https://www.cotralspa.it/', external: true },
            { label: 'Trenitalia — orari treni', to: 'https://www.trenitalia.com/', external: true },
            ...(target ? [{ label: `Scheda di ${target.nome}`, to: `/comuni/${target.slug}` }] : []),
          ],
        };
      }

      case 'servizi':
      case 'rifiuti': {
        if (!c)
          return {
            text: 'Per quale Comune? Seleziona il tuo Comune in alto oppure scrivilo nella domanda (ad esempio: "Servizi del Comune di Vetralla").',
            links: [{ label: 'Elenco dei Comuni', to: '/comuni' }],
          };
        const isR = intent === 'rifiuti';
        return {
          text: isR
            ? `Calendari e modalità della raccolta differenziata a ${c.nome} sono stabiliti dal Comune e dal gestore del servizio: non ho ancora un collegamento verificato a queste informazioni. Consulta il sito ufficiale del Comune (sezione Ambiente/Rifiuti) o contatta l'URP.`
            : `Nella scheda di ${c.nome} trovi l'elenco dei principali servizi comunali (anagrafe, tributi, servizi scolastici e sociali, SUAP, albo pretorio). Per procedure, orari degli sportelli e modulistica fanno fede i canali ufficiali del Comune.`,
          links: [
            { label: `Scheda del Comune di ${c.nome}`, to: `/comuni/${c.slug}` },
            { label: 'IndicePA — sito e contatti ufficiali degli enti', to: INDICEPA_URL, external: true },
          ],
        };
      }

      case 'meteo':
        return {
          text: `Le condizioni e le previsioni${where} sono nella sezione Meteo, con dati Open-Meteo aggiornati. Le allerte ufficiali sono emesse dalla Protezione Civile della Regione Lazio: la piattaforma non pubblica allerte senza un collegamento verificato.`,
          links: [{ label: 'Apri Meteo e allerte', to: c ? `/meteo?comune=${c.istat}` : '/meteo' }],
        };

      case 'segnala':
        return {
          text: 'Puoi inviare una segnalazione (buche, illuminazione, rifiuti, verde, barriere architettoniche…) indicando Comune, posizione e descrizione. Riceverai un codice per seguirne lo stato.',
          links: [
            { label: 'Nuova segnalazione', to: '/segnalazioni/nuova' },
            { label: 'Segnalazioni pubbliche', to: '/segnalazioni' },
          ],
          notes: ['Nel prototipo le segnalazioni non vengono trasmesse automaticamente agli enti.'],
        };

      case 'notizie': {
        const ns = db.news.all().filter((n) => n.status === 'pubblicato' && (!comune || n.comuneIstat === comune)).slice(0, 5);
        ns.forEach((n) => {
          links.push({ label: n.title, to: `/notizie/${n.id}` });
          markDemo(n.demo);
        });
        return { text: ns.length ? `Ultime notizie${where}:` : `Non ci sono notizie pubblicate${where}.`, links: [...links, { label: 'Tutte le notizie', to: '/notizie' }], notes };
      }

      case 'visitare': {
        let hits = search(docs, question, { types: ['luogo', 'itinerario'], comune, limit: 6 });
        if (!hits.length && comune) hits = docs.filter((d) => d.type === 'luogo' && d.comune === comune).slice(0, 6);
        if (!hits.length && !comune) hits = docs.filter((d) => d.type === 'itinerario');
        if (!hits.length)
          return {
            text: `Non ho ancora schede turistiche${where}. Puoi esplorare la mappa o le schede dei Comuni vicini.`,
            links: [{ label: 'Esplora la mappa', to: '/mappa' }, ...(c ? [{ label: `Scheda di ${c.nome}`, to: `/comuni/${c.slug}` }] : [])],
          };
        hits.forEach((h) => links.push({ label: h.title, to: h.url }));
        const hasToday = /oggi/.test(q);
        return {
          text: `Ecco cosa puoi visitare${where}:`,
          links,
          notes: hasToday ? ['Non dispongo di orari verificati: prima di partire controlla aperture e accessi sui siti ufficiali.'] : undefined,
        };
      }

      default: {
        const hits = search(docs, question, { limit: 6 });
        if (!hits.length)
          return {
            text: 'Non ho trovato informazioni verificate sulla piattaforma per rispondere a questa domanda e preferisco non inventare. Puoi consultare il sito ufficiale del tuo Comune o l\'Ufficio Relazioni con il Pubblico (URP).',
            links: [
              { label: 'IndicePA — siti ufficiali degli enti', to: INDICEPA_URL, external: true },
              { label: 'Cerca nella piattaforma', to: `/cerca?q=${encodeURIComponent(question)}` },
            ],
          };
        hits.forEach((h) => {
          links.push({ label: `${h.title} · ${TYPE_LABEL[h.type]}`, to: h.url });
          markDemo(h.demo);
        });
        return { text: 'Ho trovato questi contenuti pertinenti sulla piattaforma:', links, notes };
      }
    }
  },
};

const DEMO_NOTE = 'Alcuni risultati sono contenuti DEMO dimostrativi, non informazioni reali.';
const TYPE_LABEL = { luogo: 'Luogo', evento: 'Evento', attivita: 'Attività', notizia: 'Notizia', avviso: 'Avviso', comune: 'Comune', itinerario: 'Itinerario' } as const;
