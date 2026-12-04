import {
  Newspaper,
  CalendarDays,
  Landmark,
  Store,
  Map,
  CloudSun,
  Megaphone,
  CalendarHeart,
  Bot,
  type LucideIcon,
} from 'lucide-react';

export interface QuickAccess {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
  tone: string; // classi colore icona
}

/** I nove accessi rapidi della homepage. */
export const QUICK_ACCESS: QuickAccess[] = [
  { to: '/notizie', label: 'Notizie', description: 'Attualità dai Comuni', icon: Newspaper, tone: 'from-notte-700 to-notte-900' },
  { to: '/eventi', label: 'Eventi', description: 'Calendario e filtri', icon: CalendarDays, tone: 'from-terracotta-400 to-terracotta-600' },
  { to: '/turismo', label: 'Turismo', description: 'Luoghi e itinerari', icon: Landmark, tone: 'from-oro-400 to-oro-600' },
  { to: '/attivita', label: 'Attività locali', description: 'Negozi e servizi', icon: Store, tone: 'from-emerald-500 to-emerald-700' },
  { to: '/mappa', label: 'Mappa', description: 'Tutta la provincia', icon: Map, tone: 'from-elettrico-400 to-elettrico-600' },
  { to: '/meteo', label: 'Meteo e allerte', description: 'Previsioni locali', icon: CloudSun, tone: 'from-sky-400 to-sky-600' },
  { to: '/segnalazioni', label: 'Segnalazioni', description: 'Segnala un problema', icon: Megaphone, tone: 'from-rose-400 to-rose-600' },
  { to: '/agenda', label: 'Agenda', description: 'Il tuo calendario', icon: CalendarHeart, tone: 'from-violet-400 to-violet-600' },
  { to: '/assistente', label: 'Assistente AI', description: 'Chiedi a Tuscia AI', icon: Bot, tone: 'from-notte-500 to-elettrico-500' },
];

export const MAIN_NAV = [
  { to: '/notizie', label: 'Notizie' },
  { to: '/eventi', label: 'Eventi' },
  { to: '/turismo', label: 'Turismo' },
  { to: '/attivita', label: 'Attività' },
  { to: '/mappa', label: 'Mappa' },
  { to: '/comuni', label: 'Comuni' },
  { to: '/meteo', label: 'Meteo' },
  { to: '/segnalazioni', label: 'Segnalazioni' },
];
