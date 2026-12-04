import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@/types';
import { db, useCollection } from '@/services/store';
import { currentSessionUserId, ensureDemoAccounts, publicUser, signOut as doSignOut } from '@/services/auth';
import type { AssistantMessage } from '@/services/assistant/types';

interface Personal {
  favEvents: string[];
  favPlaces: string[];
  favBusinesses: string[];
  agenda: string[]; // eventi aggiunti al calendario personale
  readNotifications: string[];
  myReports: string[]; // codici delle segnalazioni inviate da questo dispositivo/utente
}
const EMPTY: Personal = { favEvents: [], favPlaces: [], favBusinesses: [], agenda: [], readNotifications: [], myReports: [] };

export interface Prefs {
  largeText: boolean;
  highContrast: boolean;
  reduceMotion: boolean;
}
export interface Consent {
  decided: boolean;
  location: boolean;
  preferences: boolean; // memorizzazione preferenze personalizzate
  at?: string;
}

type ListKey = 'favEvents' | 'favPlaces' | 'favBusinesses' | 'agenda';

interface Ctx {
  user: User | null;
  setUserId: (id: string | null) => void;
  signOut: () => void;
  comune: string | null;
  setComune: (istat: string | null) => void;
  personal: Personal;
  toggle: (k: ListKey, id: string) => void;
  has: (k: ListKey, id: string) => boolean;
  markNotificationsRead: (ids: string[]) => void;
  addMyReport: (code: string) => void;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  consent: Consent;
  setConsent: (c: Partial<Consent>) => void;
  assistantOpen: boolean;
  setAssistantOpen: (v: boolean) => void;
  assistantHistory: AssistantMessage[];
  setAssistantHistory: (fn: (h: AssistantMessage[]) => AssistantMessage[]) => void;
  clearPersonalData: () => void;
}

const AppCtx = createContext<Ctx | null>(null);

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? { ...fallback, ...JSON.parse(v) } : fallback;
  } catch {
    return fallback;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore */
  }
};

export function AppProvider({ children }: { children: ReactNode }) {
  const users = useCollection('users');
  const [userId, setUserId] = useState<string | null>(() => currentSessionUserId());
  const raw = users.find((u) => u.id === userId);
  const user = useMemo(() => (raw && !raw.disabled ? publicUser(raw) : null), [raw]);

  useEffect(() => {
    void ensureDemoAccounts();
  }, []);

  const [consent, setConsentState] = useState<Consent>(() => read('tc:consent', { decided: false, location: false, preferences: true }));
  const setConsent = (c: Partial<Consent>) => {
    const next = { ...consent, ...c, decided: true, at: new Date().toISOString() };
    setConsentState(next);
    write('tc:consent', next);
  };

  const [comune, setComuneState] = useState<string | null>(() => localStorage.getItem('tc:comune'));
  const setComune = (istat: string | null) => {
    setComuneState(istat);
    if (istat) localStorage.setItem('tc:comune', istat);
    else localStorage.removeItem('tc:comune');
  };
  // Al login, applica il Comune preferito del profilo se l'utente non ne ha scelto uno
  useEffect(() => {
    if (user?.comunePreferito && !comune) setComune(user.comunePreferito);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const pKey = `tc:personal:${user?.id ?? 'ospite'}`;
  const [personal, setPersonal] = useState<Personal>(() => read(pKey, EMPTY));
  useEffect(() => {
    setPersonal(read(pKey, EMPTY));
  }, [pKey]);
  const updatePersonal = useCallback(
    (fn: (p: Personal) => Personal) =>
      setPersonal((p) => {
        const n = fn(p);
        write(pKey, n);
        return n;
      }),
    [pKey],
  );

  const toggle = (k: ListKey, id: string) =>
    updatePersonal((p) => ({ ...p, [k]: p[k].includes(id) ? p[k].filter((x) => x !== id) : [...p[k], id] }));
  const has = (k: ListKey, id: string) => personal[k].includes(id);

  const [prefs, setPrefsState] = useState<Prefs>(() => read('tc:prefs', { largeText: false, highContrast: false, reduceMotion: false }));
  const setPrefs = (p: Partial<Prefs>) => {
    const n = { ...prefs, ...p };
    setPrefsState(n);
    write('tc:prefs', n);
  };
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle('text-lg-mode', prefs.largeText);
    r.classList.toggle('contrast-mode', prefs.highContrast);
    r.classList.toggle('reduce-motion', prefs.reduceMotion);
  }, [prefs]);

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantHistory, setHistory] = useState<AssistantMessage[]>([]);

  const value: Ctx = {
    user,
    setUserId,
    signOut: () => {
      doSignOut();
      setUserId(null);
    },
    comune,
    setComune,
    personal,
    toggle,
    has,
    markNotificationsRead: (ids) => updatePersonal((p) => ({ ...p, readNotifications: Array.from(new Set([...p.readNotifications, ...ids])) })),
    addMyReport: (code) => updatePersonal((p) => ({ ...p, myReports: [code, ...p.myReports] })),
    prefs,
    setPrefs,
    consent,
    setConsent,
    assistantOpen,
    setAssistantOpen,
    assistantHistory,
    setAssistantHistory: (fn) => setHistory(fn),
    clearPersonalData: () => {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('tc:personal:') || ['tc:comune', 'tc:prefs', 'tc:consent'].includes(k))
        .forEach((k) => localStorage.removeItem(k));
      setPersonal(EMPTY);
      setComuneState(null);
      setHistory([]);
    },
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp fuori da AppProvider');
  return c;
}

/** Utility: elimina un utente e i suoi dati personali (diritto alla cancellazione). */
export function deleteUserAccount(userId: string) {
  db.users.remove(userId);
  localStorage.removeItem(`tc:personal:${userId}`);
  db.reports.all().forEach((r) => {
    if (r.reporter.userId === userId) db.reports.upsert({ ...r, reporter: {} });
  });
}
