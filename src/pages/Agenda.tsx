import { Link } from 'react-router-dom';
import { CalendarHeart, Download, Trash2 } from 'lucide-react';
import { useCollection } from '@/services/store';
import { useApp } from '@/state/AppContext';
import { EventCard } from '@/components/cards';
import { EmptyState, PageHeader, Callout } from '@/components/ui';
import { downloadICS } from '@/lib/ics';
import { sortByStart } from '@/hooks/useContent';

export default function Agenda() {
  const { personal, toggle, user } = useApp();
  const events = useCollection('events');
  const agenda = events.filter((e) => personal.agenda.includes(e.id)).sort(sortByStart);
  const favs = events.filter((e) => personal.favEvents.includes(e.id) && !personal.agenda.includes(e.id)).sort(sortByStart);
  const now = Date.now();
  const upcoming = agenda.filter((e) => new Date(e.end ?? e.start).getTime() >= now);
  const past = agenda.filter((e) => new Date(e.end ?? e.start).getTime() < now);

  return (
    <>
      <PageHeader eyebrow="Agenda personale" title="La mia agenda" subtitle="Gli eventi che hai aggiunto al tuo calendario e quelli salvati nei preferiti." icon={<CalendarHeart className="h-7 w-7" />}>
        {agenda.length > 0 && (
          <button className="btn bg-white text-notte-900" onClick={() => downloadICS(agenda, 'agenda-tuscia-connect.ics')}>
            <Download className="h-4 w-4" /> Esporta tutto (.ics)
          </button>
        )}
      </PageHeader>
      <div className="container-tc space-y-8 py-6">
        {!user && (
          <Callout tone="info">
            Stai usando la piattaforma senza registrazione: l'agenda è salvata solo su questo dispositivo. <Link to="/accedi" className="font-semibold underline">Accedi</Link> per associarla al tuo profilo.
          </Callout>
        )}
        <section>
          <h2 className="mb-3 text-xl font-extrabold">Prossimi appuntamenti ({upcoming.length})</h2>
          {upcoming.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {upcoming.map((e) => (
                <div key={e.id} className="relative">
                  <EventCard e={e} horizontal />
                  <button className="absolute bottom-3 right-3 rounded-lg bg-white p-2 text-slate-500 shadow ring-1 ring-slate-200 hover:text-rose-600" onClick={() => toggle('agenda', e.id)} aria-label={`Rimuovi ${e.title} dall'agenda`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="La tua agenda è vuota" text="Apri un evento e tocca “Aggiungi alla mia agenda”." action={<Link to="/eventi" className="btn-primary">Scopri gli eventi</Link>} />
          )}
        </section>
        {favs.length > 0 && (
          <section>
            <h2 className="mb-3 text-xl font-extrabold">Eventi preferiti</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {favs.map((e) => (
                <EventCard key={e.id} e={e} horizontal />
              ))}
            </div>
          </section>
        )}
        {past.length > 0 && (
          <section>
            <h2 className="mb-3 text-xl font-extrabold text-slate-500">Eventi passati</h2>
            <div className="grid gap-3 opacity-70 md:grid-cols-2">
              {past.map((e) => (
                <EventCard key={e.id} e={e} horizontal />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
