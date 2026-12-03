import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Bot, Compass, CalendarDays, Home, Megaphone, User, X, Loader2, Cookie } from 'lucide-react';
import { Header, Logo } from './Header';
import { AssistantChat } from './AssistantChat';
import { useApp } from '@/state/AppContext';
import { cx } from '@/lib/util';

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-slate-500" role="status">
      <Loader2 className="h-6 w-6 animate-spin" />
      <span className="sr-only">Caricamento…</span>
    </div>
  );
}

function BottomNav() {
  const { user } = useApp();
  const items = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/esplora', label: 'Esplora', icon: Compass },
    { to: '/eventi', label: 'Eventi', icon: CalendarDays },
    { to: '/segnalazioni', label: 'Segnala', icon: Megaphone },
    { to: user ? '/profilo' : '/accedi', label: 'Profilo', icon: User },
  ];
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden" aria-label="Navigazione mobile">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((i) => (
          <li key={i.label}>
            <NavLink
              to={i.to}
              end={i.end}
              className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold transition', isActive ? 'text-notte-900' : 'text-slate-500')}
            >
              {({ isActive }) => (
                <>
                  <span className={cx('grid h-8 w-12 place-items-center rounded-full transition', isActive && 'bg-notte-900 text-white')}>
                    <i.icon className="h-5 w-5" />
                  </span>
                  {i.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function AssistantDock() {
  const { assistantOpen, setAssistantOpen } = useApp();
  const loc = useLocation();
  if (loc.pathname.startsWith('/assistente') || loc.pathname.startsWith('/admin')) return null;
  return (
    <>
      {!assistantOpen && (
        <button
          onClick={() => setAssistantOpen(true)}
          className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-notte-800 to-elettrico-600 py-3 pl-3 pr-4 text-sm font-bold text-white shadow-glow transition hover:scale-[1.03] lg:bottom-6 lg:right-6"
          aria-label="Apri l'assistente Tuscia AI"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15">
            <Bot className="h-4 w-4" />
          </span>
          Tuscia AI
        </button>
      )}
      {assistantOpen && (
        <div className="fixed inset-0 z-[55] flex items-end bg-notte-950/40 backdrop-blur-[2px] sm:inset-auto sm:bottom-6 sm:right-6 sm:bg-transparent sm:backdrop-blur-0" onClick={() => setAssistantOpen(false)}>
          <div
            className="flex h-[85vh] w-full flex-col overflow-hidden rounded-t-3xl bg-slate-50 shadow-2xl ring-1 ring-slate-200 animate-fade-up sm:h-[640px] sm:w-[400px] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Assistente Tuscia AI"
          >
            <div className="flex items-center justify-between bg-notte-950 px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-notte-600 to-elettrico-500">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display font-bold leading-tight">Tuscia AI</p>
                  <Link to="/assistente" onClick={() => setAssistantOpen(false)} className="text-[11px] text-elettrico-200 underline">
                    Apri a schermo intero
                  </Link>
                </div>
              </div>
              <button className="grid h-9 w-9 place-items-center rounded-xl hover:bg-white/10" onClick={() => setAssistantOpen(false)} aria-label="Chiudi assistente">
                <X className="h-5 w-5" />
              </button>
            </div>
            <AssistantChat compact onNavigate={() => setAssistantOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

function ConsentBanner() {
  const { consent, setConsent } = useApp();
  if (consent.decided) return null;
  return (
    <div className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-2xl rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 animate-fade-up lg:bottom-6" role="dialog" aria-label="Preferenze privacy">
      <div className="flex gap-3">
        <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-oro-600" />
        <div className="text-sm">
          <p className="font-semibold">La tua privacy</p>
          <p className="mt-1 text-slate-600">
            Tuscia Connect usa solo archiviazione tecnica nel tuo browser (preferenze, Comune scelto, preferiti). Nessun cookie di profilazione o di terze parti a fini pubblicitari. La posizione viene richiesta solo quando la usi.{' '}
            <Link to="/privacy" className="font-semibold text-elettrico-700 underline">
              Informativa
            </Link>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => setConsent({ preferences: true })}>
              Accetta e continua
            </button>
            <button className="btn-outline" onClick={() => setConsent({ preferences: false })}>
              Solo strettamente necessari
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-16 bg-notte-950 pb-24 text-notte-100 lg:pb-0">
      <div className="container-tc grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 text-sm text-notte-200/80">Piattaforma digitale integrata per la Provincia di Viterbo. Prototipo funzionante: i contenuti contrassegnati come DEMO sono dimostrativi.</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">Esplora</p>
          <ul className="space-y-2 text-sm">
            {[
              ['/notizie', 'Notizie'],
              ['/eventi', 'Eventi'],
              ['/turismo', 'Turismo'],
              ['/attivita', 'Attività locali'],
              ['/mappa', 'Mappa'],
              ['/comuni', 'Comuni'],
            ].map(([to, l]) => (
              <li key={to}>
                <Link to={to} className="hover:text-white">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">Servizi</p>
          <ul className="space-y-2 text-sm">
            {[
              ['/meteo', 'Meteo e allerte'],
              ['/segnalazioni', 'Segnalazioni'],
              ['/avvisi', 'Avvisi istituzionali'],
              ['/assistente', 'Assistente Tuscia AI'],
              ['/attivita/registra', 'Registra la tua attività'],
            ].map(([to, l]) => (
              <li key={to}>
                <Link to={to} className="hover:text-white">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">Trasparenza</p>
          <ul className="space-y-2 text-sm">
            {[
              ['/privacy', 'Privacy e consensi'],
              ['/accessibilita', 'Accessibilità'],
              ['/fonti', 'Fonti dei dati e crediti'],
              ['/integrazioni', 'Stato delle integrazioni'],
            ].map(([to, l]) => (
              <li key={to}>
                <Link to={to} className="hover:text-white">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-tc flex flex-col gap-2 py-5 text-xs text-notte-200/70 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Tuscia Connect · Progetto in fase prototipale.</p>
          <p>Cartografia © OpenStreetMap contributors · Confini ISTAT CC BY 3.0 · Meteo Open-Meteo CC BY 4.0</p>
        </div>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function Shell() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Header />
      <main id="contenuto" className="flex-1 pb-20 lg:pb-0">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <BottomNav />
      <AssistantDock />
      <ConsentBanner />
    </div>
  );
}
