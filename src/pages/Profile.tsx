import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Bell, CalendarHeart, Download, Heart, LogOut, Megaphone, Settings, Shield, Trash2, User, LayoutDashboard } from 'lucide-react';
import { useApp, deleteUserAccount } from '@/state/AppContext';
import { db, useCollection } from '@/services/store';
import { updateProfile } from '@/services/auth';
import { ROLE_LABELS, isStaff } from '@/services/permissions';
import { COMUNI, comuneName } from '@/data/comuni';
import { BusinessCard, EventCard, PlaceCard } from '@/components/cards';
import { Callout, EmptyState, Field, Modal } from '@/components/ui';
import { StatusPill } from './Reports';
import { cx, fmtDate, uid } from '@/lib/util';

const TABS = [
  { id: 'preferiti', label: 'Preferiti', icon: Heart },
  { id: 'segnalazioni', label: 'Segnalazioni', icon: Megaphone },
  { id: 'notifiche', label: 'Notifiche', icon: Bell },
  { id: 'preferenze', label: 'Preferenze', icon: Settings },
  { id: 'privacy', label: 'Privacy e dati', icon: Shield },
] as const;

export default function Profile() {
  const { user, signOut, personal, prefs, setPrefs, setComune, clearPersonalData } = useApp();
  const nav = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>(() => (location.hash === '#notifiche' ? 'notifiche' : 'preferiti'));
  const [confirmDel, setConfirmDel] = useState(false);
  const events = useCollection('events');
  const places = useCollection('places');
  const businesses = useCollection('businesses');
  const reports = useCollection('reports');
  const dataRequests = useCollection('dataRequests');
  if (!user) return <Navigate to="/accedi" replace state={{ from: '/profilo' }} />;

  const favEvents = events.filter((e) => personal.favEvents.includes(e.id));
  const favPlaces = places.filter((p) => personal.favPlaces.includes(p.id));
  const favBiz = businesses.filter((b) => personal.favBusinesses.includes(b.id));
  const myReports = reports.filter((r) => r.reporter.userId === user.id || personal.myReports.includes(r.code));

  const exportData = () => {
    const data = {
      esportatoIl: new Date().toISOString(),
      profilo: user,
      preferiti: personal,
      segnalazioni: myReports.map(({ photoDataUrl: _p, ...r }) => r),
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'i-miei-dati-tuscia-connect.json';
    a.click();
    db.dataRequests.upsert({ id: uid('dr'), userId: user.id, email: user.email, type: 'esportazione', createdAt: new Date().toISOString(), status: 'completata' });
  };

  return (
    <div className="container-tc max-w-5xl py-6">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-notte-700 to-elettrico-500 font-display text-2xl font-extrabold text-white">{user.name.slice(0, 1).toUpperCase()}</span>
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold">{user.name}</h1>
          <p className="text-sm text-slate-600">
            {user.email} · {ROLE_LABELS[user.role]}
            {user.comunePreferito ? ` · ${comuneName(user.comunePreferito)}` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {isStaff(user.role) && (
            <Link to="/admin" className="btn-primary">
              <LayoutDashboard className="h-4 w-4" /> Gestione
            </Link>
          )}
          <button
            className="btn-outline"
            onClick={() => {
              signOut();
              nav('/');
            }}
          >
            <LogOut className="h-4 w-4" /> Esci
          </button>
        </div>
      </div>

      <div className="no-scrollbar mt-5 flex gap-1 overflow-x-auto" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold', tab === t.id ? 'bg-notte-900 text-white' : 'text-slate-600 hover:bg-white')}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === 'preferiti' && (
          <div className="space-y-8">
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-extrabold">Eventi salvati ({favEvents.length})</h2>
                <Link to="/agenda" className="btn-ghost text-sm">
                  <CalendarHeart className="h-4 w-4" /> La mia agenda
                </Link>
              </div>
              {favEvents.length ? <div className="grid gap-3 md:grid-cols-2">{favEvents.map((e) => <EventCard key={e.id} e={e} horizontal />)}</div> : <EmptyState title="Nessun evento salvato" />}
            </section>
            <section>
              <h2 className="mb-3 text-lg font-extrabold">Luoghi preferiti ({favPlaces.length})</h2>
              {favPlaces.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{favPlaces.map((p) => <PlaceCard key={p.id} p={p} />)}</div> : <EmptyState title="Nessun luogo salvato" />}
            </section>
            <section>
              <h2 className="mb-3 text-lg font-extrabold">Attività preferite ({favBiz.length})</h2>
              {favBiz.length ? <div className="grid gap-3 md:grid-cols-2">{favBiz.map((b) => <BusinessCard key={b.id} b={b} />)}</div> : <EmptyState title="Nessuna attività salvata" />}
            </section>
          </div>
        )}

        {tab === 'segnalazioni' && (
          <section>
            <h2 className="mb-3 text-lg font-extrabold">Cronologia delle segnalazioni</h2>
            {myReports.length ? (
              <ul className="card divide-y divide-slate-100">
                {myReports.map((r) => (
                  <li key={r.id}>
                    <Link to={`/segnalazioni/${r.code}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                      <span className="min-w-0">
                        <span className="font-mono text-xs text-slate-500">{r.code}</span>
                        <span className="block truncate font-semibold">{r.description}</span>
                        <span className="text-xs text-slate-500">
                          {comuneName(r.comuneIstat)} · {fmtDate(r.createdAt)}
                        </span>
                      </span>
                      <StatusPill s={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nessuna segnalazione inviata" action={<Link to="/segnalazioni/nuova" className="btn-primary">Invia una segnalazione</Link>} />
            )}
          </section>
        )}

        {tab === 'notifiche' && (
          <section id="notifiche" className="card space-y-4 p-5">
            <h2 className="text-lg font-extrabold">Notifiche personalizzate</h2>
            <p className="text-sm text-slate-600">Scegli quali aggiornamenti ricevere nel centro notifiche per il tuo Comune.</p>
            {(
              [
                ['avvisi', 'Avvisi e comunicazioni istituzionali'],
                ['eventi', 'Nuovi eventi nel mio Comune'],
                ['segnalazioni', 'Aggiornamenti sulle mie segnalazioni'],
                ['notizie', 'Notizie dal mio Comune'],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                {l}
                <input type="checkbox" className="h-5 w-5 rounded" checked={user.notificationPrefs[k]} onChange={(e) => updateProfile(user.id, { notificationPrefs: { ...user.notificationPrefs, [k]: e.target.checked } })} />
              </label>
            ))}
            <Callout tone="info">Le notifiche push su smartphone ed email richiedono un servizio di invio lato server non ancora configurato: per ora le notifiche sono visibili nel centro notifiche dell'app.</Callout>
          </section>
        )}

        {tab === 'preferenze' && (
          <section className="card space-y-5 p-5">
            <h2 className="text-lg font-extrabold">Preferenze</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome visualizzato" htmlFor="p-name">
                <input id="p-name" className="input" defaultValue={user.name} onBlur={(e) => e.target.value.trim() && updateProfile(user.id, { name: e.target.value.trim() })} />
              </Field>
              <Field label="Comune preferito" htmlFor="p-com">
                <select
                  id="p-com"
                  className="input"
                  value={user.comunePreferito ?? ''}
                  onChange={(e) => {
                    updateProfile(user.id, { comunePreferito: e.target.value || undefined });
                    setComune(e.target.value || null);
                  }}
                >
                  <option value="">Nessuno</option>
                  {COMUNI.map((c) => (
                    <option key={c.istat} value={c.istat}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div>
              <p className="label">Accessibilità</p>
              {(
                [
                  ['largeText', 'Testo più grande'],
                  ['highContrast', 'Contrasto elevato'],
                  ['reduceMotion', 'Riduci animazioni'],
                ] as const
              ).map(([k, l]) => (
                <label key={k} className="mb-2 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                  {l}
                  <input type="checkbox" className="h-5 w-5 rounded" checked={prefs[k]} onChange={(e) => setPrefs({ [k]: e.target.checked })} />
                </label>
              ))}
            </div>
          </section>
        )}

        {tab === 'privacy' && (
          <section className="card space-y-4 p-5">
            <h2 className="text-lg font-extrabold">Privacy e dati personali</h2>
            <p className="text-sm text-slate-600">In base al GDPR puoi accedere ai tuoi dati, esportarli e chiederne la cancellazione.</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn-outline" onClick={exportData}>
                <Download className="h-4 w-4" /> Esporta i miei dati (JSON)
              </button>
              <button className="btn-outline" onClick={() => clearPersonalData()}>
                Cancella preferenze locali
              </button>
              <button className="btn-danger" onClick={() => setConfirmDel(true)} disabled={user.demoAccount}>
                <Trash2 className="h-4 w-4" /> Elimina account
              </button>
            </div>
            {user.demoAccount && <p className="text-xs text-slate-500">Gli account dimostrativi non possono essere eliminati.</p>}
            {dataRequests.filter((d) => d.userId === user.id).length > 0 && (
              <div>
                <p className="label">Richieste registrate</p>
                <ul className="text-sm text-slate-600">
                  {dataRequests
                    .filter((d) => d.userId === user.id)
                    .map((d) => (
                      <li key={d.id}>
                        {fmtDate(d.createdAt)} · {d.type} · {d.status}
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <Link to="/privacy" className="text-sm font-semibold text-elettrico-700 underline">
              Leggi l'informativa privacy
            </Link>
          </section>
        )}
      </div>

      <Modal open={confirmDel} onClose={() => setConfirmDel(false)} title="Eliminare l'account?">
        <p className="text-sm text-slate-600">Verranno eliminati profilo, preferiti e collegamenti con le tue segnalazioni (che resteranno anonime per la gestione del servizio). L'operazione è irreversibile.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-outline" onClick={() => setConfirmDel(false)}>
            Annulla
          </button>
          <button
            className="btn-danger"
            onClick={() => {
              db.dataRequests.upsert({ id: uid('dr'), userId: user.id, email: '[rimossa]', type: 'cancellazione', createdAt: new Date().toISOString(), status: 'completata' });
              deleteUserAccount(user.id);
              signOut();
              nav('/');
            }}
          >
            <User className="h-4 w-4" /> Elimina definitivamente
          </button>
        </div>
      </Modal>
    </div>
  );
}
