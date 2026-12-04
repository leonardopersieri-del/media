import { Bell } from 'lucide-react';
import { usePublished, activeNotices } from '@/hooks/useContent';
import { useApp } from '@/state/AppContext';
import { Callout, ComuneTag, DemoBadge, EmptyState, PageHeader, SourceBadge } from '@/components/ui';
import { fmtDate, cx } from '@/lib/util';

export default function Notices() {
  const { comune } = useApp();
  const all = usePublished('notices', comune);
  const active = activeNotices(all);
  const expired = all.filter((n) => !active.includes(n));
  return (
    <>
      <PageHeader eyebrow="Istituzioni" title="Avvisi e comunicazioni istituzionali" subtitle="Avvisi con ente emittente, periodo di validità e area interessata." icon={<Bell className="h-7 w-7" />} />
      <div className="container-tc max-w-4xl space-y-4 py-6">
        <Callout tone="demo">Gli avvisi presenti sono <strong>DEMO</strong>. In produzione vengono pubblicati solo da operatori autorizzati, con riferimento all'atto o al comunicato ufficiale.</Callout>
        {active.length === 0 && <EmptyState title="Nessun avviso in vigore" />}
        {[...active, ...expired].map((n) => {
          const isExpired = !active.includes(n);
          return (
            <article key={n.id} id={n.id} className={cx('card scroll-mt-32 border-l-4 p-5', n.level === 'urgente' ? 'border-l-rose-500' : n.level === 'importante' ? 'border-l-amber-500' : 'border-l-elettrico-500', isExpired && 'opacity-60')}>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wide">{n.level}</span>
                {n.demo && <DemoBadge />}
                <SourceBadge source={n.source} />
                {isExpired && <span className="text-xs font-semibold text-slate-500">Scaduto</span>}
              </div>
              <h2 className="text-xl font-extrabold">{n.title}</h2>
              <p className="mt-2 text-slate-700">{n.body}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                <ComuneTag istat={n.comuneIstat} />
                <span>Valido dal {fmtDate(n.validFrom)} {n.validTo ? `al ${fmtDate(n.validTo)}` : 'fino a revoca'}</span>
                {n.source.url && <a href={n.source.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Atto ufficiale</a>}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
