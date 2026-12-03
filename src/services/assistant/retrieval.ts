import { db } from '@/services/store';
import { COMUNI, comuneName, getComune, COMUNE_INTRO } from '@/data/comuni';
import { ITINERARIES } from '@/data/places';
import { normalize } from '@/lib/util';
import { PLACE_CATEGORIES, EVENT_CATEGORIES, BUSINESS_CATEGORIES } from '@/config/categories';
import type { GroundingDoc } from './types';

/** Indice testuale semplice su tutti i contenuti pubblicati della piattaforma. */
export function buildIndex(): GroundingDoc[] {
  const docs: GroundingDoc[] = [];
  for (const p of db.places.all().filter((x) => x.status === 'pubblicato'))
    docs.push({
      type: 'luogo',
      id: p.id,
      title: p.name,
      text: `${PLACE_CATEGORIES[p.category]}. ${p.summary} ${p.description} ${p.tags.join(' ')}`,
      url: `/turismo/luoghi/${p.id}`,
      comune: p.comuneIstat ?? undefined,
      demo: p.demo,
    });
  for (const e of db.events.all().filter((x) => x.status === 'pubblicato'))
    docs.push({
      type: 'evento',
      id: e.id,
      title: e.title,
      text: `${EVENT_CATEGORIES[e.category]}. ${e.description} ${e.venue}`,
      url: `/eventi/${e.id}`,
      comune: e.comuneIstat ?? undefined,
      demo: e.demo,
    });
  for (const b of db.businesses.all().filter((x) => x.status === 'pubblicato'))
    docs.push({
      type: 'attivita',
      id: b.id,
      title: b.name,
      text: `${BUSINESS_CATEGORIES[b.category]}. ${b.services.join(', ')}`,
      url: `/attivita/${b.id}`,
      comune: b.comuneIstat ?? undefined,
      demo: b.demo,
    });
  for (const n of db.news.all().filter((x) => x.status === 'pubblicato'))
    docs.push({ type: 'notizia', id: n.id, title: n.title, text: n.subtitle, url: `/notizie/${n.id}`, comune: n.comuneIstat ?? undefined, demo: n.demo });
  for (const it of ITINERARIES)
    docs.push({ type: 'itinerario', id: it.id, title: it.title, text: `${it.tagline}. ${it.description}`, url: `/turismo/itinerari/${it.id}`, demo: false });
  for (const c of COMUNI)
    docs.push({ type: 'comune', id: c.istat, title: c.nome, text: COMUNE_INTRO[c.istat] ?? `Comune della provincia di Viterbo.`, url: `/comuni/${c.slug}`, comune: c.istat, demo: false });
  return docs;
}

const STOP = new Set('a ad al alla allo ai agli alle che chi ci come con cosa da dal dalla dei del della delle di do dove e ed gli ha ho i il in la le lo mi mio ne nel nella o per piu posso quale quali quando questo sono su sul sulla tra un una uno vorrei qui oggi ci sono c e ce'.split(' '));
export const tokens = (s: string) => normalize(s).split(/\s+/).filter((t) => t.length > 2 && !STOP.has(t));

export function search(docs: GroundingDoc[], q: string, opts: { comune?: string | null; types?: GroundingDoc['type'][]; limit?: number } = {}) {
  const qt = tokens(q);
  return docs
    .filter((d) => (!opts.types || opts.types.includes(d.type)) && (!opts.comune || d.comune === opts.comune))
    .map((d) => {
      const title = normalize(d.title);
      const body = normalize(`${d.text} ${d.comune ? comuneName(d.comune) : ''}`);
      let score = 0;
      for (const t of qt) {
        if (title.includes(t)) score += 3;
        if (body.includes(t)) score += 1;
      }
      return { d, score };
    })
    .filter((x) => x.score > 0 || qt.length === 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 6)
    .map((x) => x.d);
}

/** Riconosce un Comune citato nella domanda (nome completo, preferendo i nomi più lunghi). */
export function detectComune(q: string): string | null {
  const n = ` ${normalize(q).replace(/\s+/g, ' ')} `;
  const sorted = [...COMUNI].sort((a, b) => b.nome.length - a.nome.length);
  for (const c of sorted) {
    const name = normalize(c.nome).replace(/\s+/g, ' ').trim();
    if (n.includes(` ${name} `)) return c.istat;
  }
  return null;
}

export const comuneLabel = (istat?: string | null) => getComune(istat)?.nome;
