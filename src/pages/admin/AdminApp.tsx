import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { ArrowLeft, BarChart3, Bell, CalendarDays, ClipboardList, Landmark, LogOut, Megaphone, Newspaper, PlugZap, ShieldCheck, Store, Users, ScrollText, DownloadCloud } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import { can, isStaff, ROLE_LABELS, type Permission } from '@/services/permissions';
import { Logo } from '@/components/layout/Header';
import { cx } from '@/lib/util';
import { CrudPage, type FieldDef } from './CrudPage';
import { ImportContent } from './ImportContent';
import { Dashboard, ReportsAdmin, Moderation, NotificationsAdmin, UsersAdmin, AuditLog, IntegrationsAdmin } from './Panels';
import { BUSINESS_CATEGORIES, EVENT_CATEGORIES, NEWS_CATEGORIES, PLACE_CATEGORIES, SOURCE_KIND } from '@/config/categories';

const SOURCE_OPTS = Object.fromEntries(Object.entries(SOURCE_KIND).map(([k, v]) => [k, v.label]));

const NAV: { to: string; label: string; icon: typeof BarChart3; perm: Permission }[] = [
  { to: '', label: 'Dashboard', icon: BarChart3, perm: 'stats' },
  { to: 'notizie', label: 'Notizie', icon: Newspaper, perm: 'news' },
  { to: 'eventi', label: 'Eventi', icon: CalendarDays, perm: 'events' },
  { to: 'luoghi', label: 'Schede turistiche', icon: Landmark, perm: 'places' },
  { to: 'attivita', label: 'Attività commerciali', icon: Store, perm: 'businesses' },
  { to: 'importa', label: 'Importa contenuti', icon: DownloadCloud, perm: 'import' },
  { to: 'moderazione', label: 'Moderazione e richieste', icon: ShieldCheck, perm: 'moderation' },
  { to: 'segnalazioni', label: 'Segnalazioni', icon: Megaphone, perm: 'reports' },
  { to: 'avvisi', label: 'Avvisi', icon: ClipboardList, perm: 'notices' },
  { to: 'notifiche', label: 'Notifiche', icon: Bell, perm: 'notifications' },
  { to: 'utenti', label: 'Utenti e ruoli', icon: Users, perm: 'users' },
  { to: 'registro', label: 'Registro attività', icon: ScrollText, perm: 'audit' },
  { to: 'integrazioni', label: 'Integrazioni', icon: PlugZap, perm: 'integrations' },
];

const NEWS_FIELDS: FieldDef[] = [
  { path: 'title', label: 'Titolo', type: 'text', required: true, full: true },
  { path: 'subtitle', label: 'Sottotitolo', type: 'text', required: true, full: true },
  { path: 'body', label: 'Testo (paragrafi separati da una riga vuota)', type: 'textarea', required: true },
  { path: 'category', label: 'Categoria', type: 'select', options: NEWS_CATEGORIES },
  { path: 'comuneIstat', label: 'Comune interessato', type: 'comune' },
  { path: 'publishedAt', label: 'Data e ora di pubblicazione', type: 'datetime', required: true },
  { path: 'source.kind', label: 'Tipo di fonte', type: 'select', options: SOURCE_OPTS },
  { path: 'source.name', label: 'Nome della fonte', type: 'text', required: true },
  { path: 'source.url', label: 'Link alla pubblicazione originale', type: 'url' },
  { path: 'source.verified', label: 'Fonte istituzionale verificata', type: 'checkbox' },
  { path: 'imageUrl', label: 'URL immagine (con licenza)', type: 'url' },
  { path: 'imageCredit', label: 'Crediti immagine', type: 'text' },
];
const EVENT_FIELDS: FieldDef[] = [
  { path: 'title', label: 'Titolo', type: 'text', required: true, full: true },
  { path: 'description', label: 'Descrizione', type: 'textarea', required: true },
  { path: 'category', label: 'Categoria', type: 'select', options: EVENT_CATEGORIES },
  { path: 'comuneIstat', label: 'Comune', type: 'comune', required: true },
  { path: 'start', label: 'Inizio', type: 'datetime', required: true },
  { path: 'end', label: 'Fine', type: 'datetime' },
  { path: 'venue', label: 'Luogo', type: 'text', required: true },
  { path: 'address', label: 'Indirizzo', type: 'text' },
  { path: 'organizer', label: 'Organizzatore', type: 'text', required: true },
  { path: 'price.free', label: 'Ingresso gratuito', type: 'checkbox' },
  { path: 'price.label', label: 'Prezzo (se a pagamento)', type: 'text' },
  { path: 'bookingUrl', label: 'Link prenotazione', type: 'url' },
  { path: 'source.kind', label: 'Tipo di fonte', type: 'select', options: SOURCE_OPTS },
  { path: 'source.name', label: 'Fonte', type: 'text', required: true },
  { path: 'recurring', label: 'Ricorrenza (es. “Ogni anno, 3 settembre”)', type: 'text' },
];
const PLACE_FIELDS: FieldDef[] = [
  { path: 'name', label: 'Nome', type: 'text', required: true },
  { path: 'category', label: 'Categoria', type: 'select', options: PLACE_CATEGORIES },
  { path: 'comuneIstat', label: 'Comune', type: 'comune' },
  { path: 'address', label: 'Indirizzo (solo se verificato)', type: 'text' },
  { path: 'summary', label: 'Sintesi', type: 'text', required: true, full: true },
  { path: 'description', label: 'Descrizione', type: 'textarea', required: true },
  { path: 'history', label: 'Storia', type: 'textarea' },
  { path: 'hours', label: 'Orari', type: 'text' },
  { path: 'prices', label: 'Prezzi', type: 'text' },
  { path: 'verifiedInfo', label: 'Orari e prezzi verificati con il gestore', type: 'checkbox' },
  { path: 'officialUrl', label: 'Sito ufficiale', type: 'url' },
  { path: 'tags', label: 'Tag (separati da virgola)', type: 'list' },
];
const BUSINESS_FIELDS: FieldDef[] = [
  { path: 'name', label: 'Nome', type: 'text', required: true },
  { path: 'category', label: 'Categoria', type: 'select', options: BUSINESS_CATEGORIES },
  { path: 'comuneIstat', label: 'Comune', type: 'comune', required: true },
  { path: 'address', label: 'Indirizzo', type: 'text' },
  { path: 'description', label: 'Descrizione', type: 'textarea', required: true },
  { path: 'phone', label: 'Telefono', type: 'text' },
  { path: 'email', label: 'Email', type: 'text' },
  { path: 'website', label: 'Sito web', type: 'url' },
  { path: 'hours', label: 'Orari', type: 'text' },
  { path: 'services', label: 'Servizi (separati da virgola)', type: 'list' },
  { path: 'sponsored', label: 'Contenuto sponsorizzato (etichettato pubblicamente)', type: 'checkbox' },
];
const NOTICE_FIELDS: FieldDef[] = [
  { path: 'title', label: 'Titolo', type: 'text', required: true, full: true },
  { path: 'body', label: 'Testo', type: 'textarea', required: true },
  { path: 'level', label: 'Livello', type: 'select', options: { info: 'Informazione', importante: 'Importante', urgente: 'Urgente' } },
  { path: 'comuneIstat', label: 'Area interessata', type: 'comune' },
  { path: 'validFrom', label: 'Valido dal', type: 'datetime', required: true },
  { path: 'validTo', label: 'Valido fino al', type: 'datetime' },
  { path: 'source.kind', label: 'Tipo di fonte', type: 'select', options: SOURCE_OPTS },
  { path: 'source.name', label: 'Ente emittente', type: 'text', required: true },
  { path: 'source.url', label: 'Link all\'atto ufficiale', type: 'url' },
  { path: 'source.verified', label: 'Fonte istituzionale verificata', type: 'checkbox' },
];

function Guard({ perm, children }: { perm: Permission; children: React.ReactNode }) {
  const { user } = useApp();
  if (!can(user?.role, perm))
    return (
      <div className="card p-8 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-slate-300" />
        <h1 className="mt-3 text-xl font-extrabold">Accesso non autorizzato</h1>
        <p className="mt-1 text-sm text-slate-600">Il tuo ruolo ({ROLE_LABELS[user!.role]}) non consente l'accesso a questa sezione.</p>
      </div>
    );
  return <>{children}</>;
}

export default function AdminApp() {
  const { user, signOut } = useApp();
  if (!user) return <Navigate to="/accedi" replace state={{ from: '/admin' }} />;
  if (!isStaff(user.role))
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center">
        <div>
          <ShieldCheck className="mx-auto h-12 w-12 text-slate-300" />
          <h1 className="mt-3 text-2xl font-extrabold">Area riservata</h1>
          <p className="mt-1 text-slate-600">L'area amministrativa è accessibile solo al personale autorizzato.</p>
          <Link to="/" className="btn-primary mt-5">
            Torna al sito
          </Link>
        </div>
      </div>
    );
  const nav = NAV.filter((n) => can(user.role, n.perm));
  const now = () => new Date().toISOString();
  return (
    <div className="min-h-screen bg-slate-100 lg:flex">
      <aside className="bg-notte-950 text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto">
        <div className="flex items-center justify-between p-4">
          <Link to="/admin">
            <Logo />
          </Link>
        </div>
        <div className="mx-4 mb-3 rounded-xl bg-white/5 p-3 text-xs">
          <p className="font-semibold">{user.name}</p>
          <p className="text-notte-200">{ROLE_LABELS[user.role]}</p>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible" aria-label="Gestione">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to === '' ? '/admin' : `/admin/${n.to}`} end={n.to === ''} className={({ isActive }) => cx('flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium', isActive ? 'bg-white text-notte-900' : 'text-notte-100/80 hover:bg-white/10')}>
              <n.icon className="h-4 w-4" /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden space-y-1 border-t border-white/10 p-3 lg:block">
          <Link to="/" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-notte-100/80 hover:bg-white/10">
            <ArrowLeft className="h-4 w-4" /> Torna al sito
          </Link>
          <button onClick={signOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-notte-100/80 hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Esci
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <Link to="/" className="btn-ghost -ml-3 text-sm">
            <ArrowLeft className="h-4 w-4" /> Sito
          </Link>
          <button onClick={signOut} className="btn-ghost text-sm">
            <LogOut className="h-4 w-4" /> Esci
          </button>
        </div>
        <Routes>
          <Route index element={<Guard perm="stats"><Dashboard /></Guard>} />
          <Route
            path="notizie"
            element={
              <Guard perm="news">
                <CrudPage name="news" title="Notizie" fields={NEWS_FIELDS} titleKey="title" publicUrl={(id) => `/notizie/${id}`} blank={() => ({ title: '', subtitle: '', body: '', category: 'locale', comuneIstat: null, publishedAt: now(), source: { kind: 'redazione', name: 'Redazione Tuscia Connect', verified: false } })} />
              </Guard>
            }
          />
          <Route
            path="eventi"
            element={
              <Guard perm="events">
                <CrudPage name="events" title="Eventi" fields={EVENT_FIELDS} titleKey="title" publicUrl={(id) => `/eventi/${id}`} blank={() => ({ title: '', description: '', category: 'cultura', comuneIstat: '056059', start: now(), venue: '', organizer: '', price: { free: true }, source: { kind: 'redazione', name: 'Redazione Tuscia Connect' } })} />
              </Guard>
            }
          />
          <Route
            path="luoghi"
            element={
              <Guard perm="places">
                <CrudPage name="places" title="Schede turistiche" fields={PLACE_FIELDS} titleKey="name" publicUrl={(id) => `/turismo/luoghi/${id}`} blank={() => ({ name: '', category: 'monumenti', comuneIstat: '056059', summary: '', description: '', history: '', photos: [], tags: [], verifiedInfo: false })} />
              </Guard>
            }
          />
          <Route
            path="attivita"
            element={
              <Guard perm="businesses">
                <CrudPage name="businesses" title="Attività commerciali" fields={BUSINESS_FIELDS} titleKey="name" publicUrl={(id) => `/attivita/${id}`} blank={() => ({ name: '', category: 'ristoranti', comuneIstat: '056059', description: '', services: [], photos: [], sponsored: false, offers: [] })} />
              </Guard>
            }
          />
          <Route
            path="avvisi"
            element={
              <Guard perm="notices">
                <CrudPage name="notices" title="Avvisi istituzionali" fields={NOTICE_FIELDS} titleKey="title" publicUrl={() => '/avvisi'} blank={() => ({ title: '', body: '', level: 'info', comuneIstat: null, validFrom: now(), source: { kind: 'istituzionale', name: '', verified: false } })} />
              </Guard>
            }
          />
          <Route path="importa" element={<Guard perm="import"><ImportContent /></Guard>} />
          <Route path="moderazione" element={<Guard perm="moderation"><Moderation /></Guard>} />
          <Route path="segnalazioni" element={<Guard perm="reports"><ReportsAdmin /></Guard>} />
          <Route path="notifiche" element={<Guard perm="notifications"><NotificationsAdmin /></Guard>} />
          <Route path="utenti" element={<Guard perm="users"><UsersAdmin /></Guard>} />
          <Route path="registro" element={<Guard perm="audit"><AuditLog /></Guard>} />
          <Route path="integrazioni" element={<Guard perm="integrations"><IntegrationsAdmin /></Guard>} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}

