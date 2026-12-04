import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Newspaper, Search, Share2 } from 'lucide-react';
import { NEWS_CATEGORIES, SOURCE_KIND } from '@/config/categories';
import { Artwork, Callout, ChipGroup, ComuneTag, DemoBadge, EmptyState, PageHeader, SourceBadge } from '@/components/ui';
import { NewsCard } from '@/components/cards';
import { usePublished } from '@/hooks/useContent';
import { useApp } from '@/state/AppContext';
import { comuneName } from '@/data/comuni';
import { fmtDateTime, normalize } from '@/lib/util';
import type { NewsCategory, SourceKind } from '@/types';
import { NotFound } from './Info';

export function NewsList() {
  const { comune } = useApp();
  const [params, setParams] = useSearchParams();
  const cat = (params.get('categoria') as NewsCategory | 'all' | null) || 'all';
  const src = (params.get('fonte') as SourceKind | 'all' | null) || 'all';
  const [q, setQ] = useState('');
  const [onlyComune, setOnlyComune] = useState(false);
  const all = usePublished('news', comune, onlyComune);
  const list = useMemo(
    () =>
      all
        .filter((a) => cat === 'all' || a.category === cat)
        .filter((a) => src === 'all' || a.source.kind === src)
        .filter((a) => !q || normalize(`${a.title} ${a.subtitle}`).includes(normalize(q)))
        .sort((a, b) => (onlyComune || !comune ? b.publishedAt.localeCompare(a.publishedAt) : 0)),
    [all, cat, src, q, onlyComune, comune],
  );
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v === 'all') p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };

  return (
    <>
      <PageHeader eyebrow="Notizie e attualità" title="Notizie dalla provincia" subtitle="Comunicazioni istituzionali, testate giornalistiche, associazioni: ogni notizia dichiara la propria fonte." icon={<Newspaper className="h-7 w-7" />} />
      <div className="container-tc py-6">
        <Callout tone="demo" title="Nessun flusso di notizie reali collegato">
          Le notizie mostrate sono <strong>contenuti DEMO</strong> che illustrano il formato. In produzione arriveranno dalla redazione e da fonti verificate (feed dei Comuni, comunicati stampa, testate con accordo).
        </Callout>
        <div className="mt-5 space-y-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Cerca nelle notizie…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca nelle notizie" />
          </div>
          <ChipGroup ariaLabel="Categoria" options={NEWS_CATEGORIES} value={cat} onChange={(v) => set('categoria', v)} allLabel="Tutte" />
          <ChipGroup
            ariaLabel="Fonte"
            options={Object.fromEntries(Object.entries(SOURCE_KIND).map(([k, v]) => [k, v.label])) as Record<SourceKind, string>}
            value={src}
            onChange={(v) => set('fonte', v)}
            allLabel="Tutte le fonti"
          />
          {comune && (
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyComune} onChange={(e) => setOnlyComune(e.target.checked)} className="h-4 w-4 rounded" />
              Solo {comuneName(comune)} e notizie provinciali
            </label>
          )}
        </div>
        <p className="mt-4 text-sm text-slate-500">{list.length} notizie</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => (
            <NewsCard key={a.id} a={a} />
          ))}
        </div>
        {!list.length && <EmptyState title="Nessuna notizia corrisponde ai filtri" text="Prova a modificare categoria, fonte o ricerca." />}
      </div>
    </>
  );
}

export function NewsDetail() {
  const { id } = useParams();
  const all = usePublished('news');
  const a = all.find((x) => x.id === id);
  if (!a) return <NotFound />;
  const related = all.filter((x) => x.id !== a.id && (x.category === a.category || x.comuneIstat === a.comuneIstat)).slice(0, 3);
  const share = () => {
    const data = { title: a.title, url: location.href };
    if (navigator.share) void navigator.share(data).catch(() => undefined);
    else void navigator.clipboard?.writeText(location.href);
  };
  return (
    <article className="container-tc max-w-4xl py-6">
      <Link to="/notizie" className="btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> Notizie
      </Link>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-elettrico-700">{NEWS_CATEGORIES[a.category]}</span>
        <SourceBadge source={a.source} />
        {a.demo && <DemoBadge />}
      </div>
      <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{a.title}</h1>
      <p className="mt-3 text-lg text-slate-600">{a.subtitle}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
        <time dateTime={a.publishedAt}>{fmtDateTime(a.publishedAt)}</time>
        <ComuneTag istat={a.comuneIstat} />
        <span>Fonte: {a.source.name}</span>
        <button onClick={share} className="inline-flex items-center gap-1 font-semibold text-elettrico-700">
          <Share2 className="h-4 w-4" /> Condividi
        </button>
      </div>
      <div className="mt-6 overflow-hidden rounded-3xl">
        {a.imageUrl ? <img src={a.imageUrl} alt="" className="aspect-[16/8] w-full object-cover" /> : <Artwork seed={a.id} kind="town" className="aspect-[16/8] w-full" label="Illustrazione" />}
        {a.imageCredit && <p className="mt-1 text-xs text-slate-500">{a.imageCredit}</p>}
      </div>
      {a.demo && (
        <div className="mt-6">
          <Callout tone="demo" title="Contenuto dimostrativo">
            Questo articolo non descrive un fatto reale.
          </Callout>
        </div>
      )}
      <div className="prose-tc mt-6 text-[1.05rem]">
        {a.body.split('\n\n').map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {a.source.url ? (
        <a href={a.source.url} target="_blank" rel="noopener noreferrer" className="btn-outline">
          Leggi la pubblicazione originale <ExternalLink className="h-4 w-4" />
        </a>
      ) : (
        <p className="text-sm text-slate-500">Link alla pubblicazione originale non disponibile.</p>
      )}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-extrabold">Potrebbe interessarti</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <NewsCard key={r.id} a={r} compact />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
