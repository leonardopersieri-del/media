import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, Search, User, X, LayoutDashboard, LogIn } from 'lucide-react';
import { MAIN_NAV, QUICK_ACCESS } from '@/config/navigation';
import { ComuneSelector } from './ComuneSelector';
import { NotificationsPanel, useUnreadCount } from './NotificationsPanel';
import { useApp } from '@/state/AppContext';
import { isStaff } from '@/services/permissions';
import { cx } from '@/lib/util';
import { env } from '@/config/env';

export function Logo({ light = true }: { light?: boolean }) {
  const stemma = env.enteLogo ? `${import.meta.env.BASE_URL}${env.enteLogo.replace(/^\//, '')}` : '';
  return (
    <span className="inline-flex items-center gap-2.5">
      {stemma ? (
        <img src={stemma} alt={`Stemma ${env.enteNome}`} className="h-11 w-auto shrink-0 drop-shadow-sm" width={26} height={44} />
      ) : (
        <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden>
          <rect width="64" height="64" rx="16" fill={light ? '#ffffff14' : '#121f4a'} />
          <path d="M12 44c8-10 14-14 20-14s12 4 20 14" stroke="#5079c8" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="22" r="6" fill="#c4a24a" />
          <circle cx="14" cy="44" r="3" fill="#7d9edc" />
          <circle cx="50" cy="44" r="3" fill="#7d9edc" />
        </svg>
      )}
      {stemma && <span className={cx('h-8 w-px shrink-0', light ? 'bg-oro-400/60' : 'bg-oro-500/50')} aria-hidden />}
      <span className={cx('font-display leading-none', light ? 'text-white' : 'text-notte-900')}>
        <span className="block text-[15px] font-extrabold tracking-[0.08em]">TUSCIA CONNECT</span>
        <span className={cx('mt-0.5 hidden text-[10px] font-semibold uppercase tracking-[0.12em] sm:block', light ? 'text-oro-300' : 'text-oro-600')}>Il territorio, finalmente connesso.</span>
      </span>
    </span>
  );
}

export function Header() {
  const { user } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const unread = useUnreadCount();

  useEffect(() => {
    setMenu(false);
    setNotifOpen(false);
  }, [loc.pathname]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) nav(`/cerca?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-oro-500 bg-notte-900 text-white shadow-lg shadow-notte-950/10">
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-notte-900">
        Vai al contenuto
      </a>
      <div className="container-tc flex h-16 items-center gap-3">
        <Link to="/" aria-label="Tuscia Connect — Home" className="shrink-0">
          <Logo />
        </Link>

        <form onSubmit={submit} className="relative ml-4 hidden max-w-md flex-1 md:block" role="search">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-notte-200" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cerca luoghi, eventi, attività, Comuni…"
            aria-label="Ricerca generale"
            className="w-full rounded-xl border border-white/10 bg-white/10 py-2 pl-9 pr-3 text-sm text-white placeholder:text-notte-200/70 focus:border-elettrico-400 focus:bg-white/15 focus:outline-none"
          />
        </form>

        <div className="ml-auto flex items-center gap-1">
          <div className="hidden sm:block">
            <ComuneSelector />
          </div>
          <Link to="/cerca" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10 md:hidden" aria-label="Cerca">
            <Search className="h-5 w-5" />
          </Link>
          <div className="relative">
            <button
              className="relative grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10"
              aria-label={`Notifiche${unread ? `, ${unread} non lette` : ''}`}
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((v) => !v)}
            >
              <Bell className="h-5 w-5" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-terracotta-500 px-1 text-[10px] font-bold">{unread}</span>}
            </button>
            {notifOpen && <NotificationsPanel onClose={() => setNotifOpen(false)} />}
          </div>
          {user && isStaff(user.role) && (
            <Link to="/admin" className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold hover:bg-white/10 lg:inline-flex">
              <LayoutDashboard className="h-4 w-4" /> Gestione
            </Link>
          )}
          <Link
            to={user ? '/profilo' : '/accedi'}
            className="hidden h-10 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold hover:bg-white/10 sm:inline-flex"
            aria-label={user ? 'Il tuo profilo' : 'Accedi'}
          >
            {user ? (
              <span className="grid h-7 w-7 place-items-center rounded-full bg-elettrico-500 text-xs font-bold">{user.name.slice(0, 1).toUpperCase()}</span>
            ) : (
              <LogIn className="h-5 w-5" />
            )}
            <span className="hidden xl:inline">{user ? user.name.split(' ')[0] : 'Accedi'}</span>
          </Link>
          <button className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10 lg:hidden" onClick={() => setMenu(true)} aria-label="Apri menu" aria-expanded={menu}>
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <nav className="hidden border-t border-white/5 lg:block" aria-label="Navigazione principale">
        <div className="container-tc flex h-11 items-center gap-1">
          {MAIN_NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                cx('rounded-lg px-3 py-1.5 text-sm font-medium transition', isActive ? 'bg-white/10 text-white' : 'text-notte-100/80 hover:bg-white/5 hover:text-white')
              }
            >
              {n.label}
            </NavLink>
          ))}
          <NavLink to="/assistente" className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-elettrico-500/15 px-3 py-1.5 text-sm font-semibold text-elettrico-200 ring-1 ring-elettrico-400/30 hover:bg-elettrico-500/25">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-elettrico-300" /> Tuscia AI
          </NavLink>
        </div>
      </nav>

      {menu && (
        <div className="fixed inset-0 z-50 bg-notte-950/70 backdrop-blur-sm lg:hidden" onClick={() => setMenu(false)}>
          <div className="absolute right-0 top-0 h-full w-[86%] max-w-sm overflow-y-auto bg-notte-950 p-5 animate-fade-up" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Menu">
            <div className="mb-6 flex items-center justify-between">
              <Logo />
              <button className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10" onClick={() => setMenu(false)} aria-label="Chiudi menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mb-5 sm:hidden">
              <ComuneSelector variant="hero" />
            </div>
            <ul className="grid grid-cols-1 gap-1">
              {QUICK_ACCESS.map((q) => (
                <li key={q.to}>
                  <Link to={q.to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5">
                    <span className={cx('grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br', q.tone)}>
                      <q.icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold">{q.label}</span>
                  </Link>
                </li>
              ))}
              {[
                ['/comuni', 'I 60 Comuni'],
                ['/avvisi', 'Avvisi istituzionali'],
                ['/attivita/registra', 'Registra la tua attività'],
                ['/integrazioni', 'Stato delle integrazioni'],
                ['/privacy', 'Privacy e consensi'],
              ].map(([to, l]) => (
                <li key={to}>
                  <Link to={to} className="block rounded-xl px-3 py-2.5 text-sm text-notte-100/80 hover:bg-white/5">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-white/10 pt-5">
              <Link to={user ? '/profilo' : '/accedi'} className="btn w-full bg-white text-notte-900">
                <User className="h-4 w-4" /> {user ? 'Il tuo profilo' : 'Accedi o registrati'}
              </Link>
              {user && isStaff(user.role) && (
                <Link to="/admin" className="btn mt-2 w-full bg-white/10 text-white">
                  <LayoutDashboard className="h-4 w-4" /> Pannello di gestione
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
