// Contatti istituzionali ufficiali dei 60 Comuni da IndicePA (open data AgID, CC BY 4.0).
import { fetchRetry, loadComuni, log, writeJson } from './lib.mjs';

const API = 'https://indicepa.gov.it/ipa-dati/api/3/action/datastore_search';
const RESOURCE_ENTI = 'd09adf99-dc10-4349-8c53-27b1e5aa97b6';

const url = (u) => (!u ? null : /^https?:\/\//i.test(u) ? u : `https://${u}`);

export async function importIndicePA() {
  const comuni = loadComuni();
  const filters = JSON.stringify({ Codice_Categoria: 'L6', Codice_comune_ISTAT: comuni.map((c) => c.istat) });
  const res = await fetchRetry(`${API}?resource_id=${RESOURCE_ENTI}&limit=500&filters=${encodeURIComponent(filters)}`, {}, { wait: 15000 });
  const records = (await res.json()).result.records;
  log(`IndicePA: ${records.length} enti trovati`);
  const items = records
    .filter((r) => /^comune di /i.test(r.Denominazione_ente))
    .map((r) => {
      const mails = [1, 2, 3, 4, 5].map((i) => ({ mail: r[`Mail${i}`], tipo: r[`Tipo_Mail${i}`] })).filter((m) => m.mail);
      const surname = (r.Cognome_responsabile ?? '').toLowerCase().replace(/[^a-z]/g, '');
      // Indirizzi email nominativi (che contengono il cognome del responsabile) non vengono importati.
      const generic = mails.find((m) => m.tipo !== 'Pec' && !(surname && m.mail.toLowerCase().includes(surname)));
      return {
        istat: r.Codice_comune_ISTAT,
        ente: r.Denominazione_ente,
        codiceIPA: r.Codice_IPA,
        codiceFiscale: r.Codice_fiscale_ente,
        indirizzo: [r.Indirizzo, r.CAP].filter(Boolean).join(' - '),
        pec: mails.find((m) => m.tipo === 'Pec')?.mail ?? null,
        email: generic?.mail ?? null,
        sito: url(r.Sito_istituzionale),
        social: { facebook: url(r.Url_facebook), twitter: url(r.Url_twitter), youtube: url(r.Url_youtube) },
        responsabile: r.Cognome_responsabile ? { titolo: r.Titolo_responsabile, nome: `${r.Nome_responsabile ?? ''} ${r.Cognome_responsabile}`.trim() } : null,
        aggiornatoIPA: r.Data_aggiornamento,
      };
    })
    .sort((a, b) => a.istat.localeCompare(b.istat));
  const missing = comuni.filter((c) => !items.some((i) => i.istat === c.istat)).map((c) => c.nome);
  if (missing.length) log(`IndicePA: senza corrispondenza: ${missing.join(', ')}`);
  writeJson('comuni.indicepa.json', items, {
    source: 'IndicePA – Indice dei domicili digitali della PA (AgID)',
    license: 'CC BY 4.0',
    url: 'https://indicepa.gov.it/ipa-dati/dataset/enti',
  });
  return items.length;
}
