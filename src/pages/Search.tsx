import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, Sparkles, ChevronRight } from 'lucide-react';
import { buildIndex, detectComune, search } from '@/services/assistant/retrieval';
import { useCollection } from '@/services/store';
import { comuneName } from '@/data/comuni';
import { Badge, DemoBadge, EmptyState } from '@/components/ui';
import { useApp } from '@/state/AppContext';
import type { GroundingDoc } from '@/services/assistant/types';

const TYPE_LABEL: Record<GroundingDoc['type'], string> = { luogo: 'Luogo', evento: 'Evento', attivita: 'Attività', notizia: 'Notizia', avviso: 'Avviso', comune: 'Comune', itinerario: 'Itinerario' };

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [input, setInput] = useState(q);
  useEffect(() => {
    setInput(q);
  }, [q]);
  const { setAssistantOpen } = useApp();
  // Ricostruisce l'indice quando cambiano i contenuti
  const deps = [useCollection('places'), useCollection('events'), useCollection('businesses'), useCollection('news')];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const index = useMemo(() => buildIndex(), deps);
  const results = useMemo(() => {
    if (!q.trim()) return [];
    const c = detectComune(q);
    const hits = search(index, q, { limit: 40 });
    return c ? [...hits.filter((h) => h.comune === c), ...hits.filter((h) => h.comune !== c)] : hits;
  }, [q, index]);
  const groups = useMemo(() => {
    const m = new Map<string, GroundingDoc[]>();
    results.forEach((r) => m.set(r.type, [...(m.get(r.type) ?? []), r]));
    return [...m.entries()];
  }, [results]);

  return (
    <div className="container-tc max-w-4xl py-6">
      <h1 className="mb-3 font-display text-2xl font-extrabold">Cerca nella Tuscia</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setParams(input.trim() ? { q: input.trim() } : {});
        }}
        role="search"
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input autoFocus className="input h-12 pl-10 text-base" placeholder="Cerca in tutta la piattaforma…" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Cerca" />
        </div>
        <button className="btn-primary h-12">Cerca</button>
      </form>
      {q && (
        <p className="mt-4 text-sm text-slate-500">
          {results.length} risultati per “{q}”
        </p>
      )}
      <div className="mt-4 space-y-6">
        {groups.map(([type, items]) => (
          <section key={type}>
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">{TYPE_LABEL[type as GroundingDoc['type']]}</h2>
            <ul className="card divide-y divide-slate-100">
              {items.map((r) => (
                <li key={r.type + r.id}>
                  <Link to={r.url} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-semibold">
                        {r.title} {r.demo && <DemoBadge />}
                      </p>
                      <p className="line-clamp-1 text-sm text-slate-500">{r.text}</p>
                    </div>
                    {r.comune && r.type !== 'comune' && <Badge className="hidden bg-slate-100 text-slate-600 sm:inline-flex">{comuneName(r.comune)}</Badge>}
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {q && !results.length && (
          <EmptyState
            title="Nessun risultato"
            text="Prova con altre parole o chiedi all'assistente."
            action={
              <button className="btn-primary" onClick={() => setAssistantOpen(true)}>
                <Sparkles className="h-4 w-4" /> Chiedi a Tuscia AI
              </button>
            }
          />
        )}
        {!q && <p className="text-sm text-slate-500">Cerca luoghi, eventi, attività, notizie, itinerari e Comuni.</p>}
      </div>
    </div>
  );
}
