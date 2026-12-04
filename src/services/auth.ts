/**
 * Autenticazione.
 * PROTOTIPO: account salvati nel browser con password sottoposta a hash SHA-256 + salt.
 * Questo NON è un sistema di sicurezza reale (il controllo avviene nel client).
 * In produzione: Supabase Auth (email+password, magic link, SPID/CIE tramite provider OIDC)
 * e autorizzazioni applicate lato database con Row Level Security (vedi supabase/migrations).
 */
import { db } from './store';
import { sha256, uid } from '@/lib/util';
import type { Role, User } from '@/types';

const SESSION_KEY = 'tc:session';

export const DEMO_ACCOUNTS: { email: string; name: string; role: Role }[] = [
  { email: 'superadmin@demo.tusciaconnect.it', name: 'Super amministratore (demo)', role: 'superadmin' },
  { email: 'redazione@demo.tusciaconnect.it', name: 'Redazione (demo)', role: 'redazione' },
  { email: 'eventi@demo.tusciaconnect.it', name: 'Gestore eventi (demo)', role: 'eventi' },
  { email: 'attivita@demo.tusciaconnect.it', name: 'Gestore attività (demo)', role: 'attivita' },
  { email: 'segnalazioni@demo.tusciaconnect.it', name: 'Operatore segnalazioni (demo)', role: 'segnalazioni' },
  { email: 'cittadino@demo.tusciaconnect.it', name: 'Cittadino (demo)', role: 'cittadino' },
];
export const DEMO_PASSWORD = 'demo-tuscia';

const defaultPrefs = { eventi: true, avvisi: true, segnalazioni: true, notizie: false };

export async function ensureDemoAccounts() {
  for (const a of DEMO_ACCOUNTS) {
    if (db.users.all().some((u) => u.email === a.email)) continue;
    const salt = uid('salt');
    db.users.upsert({
      id: uid('usr'),
      email: a.email,
      name: a.name,
      role: a.role,
      createdAt: new Date().toISOString(),
      demoAccount: true,
      notificationPrefs: defaultPrefs,
      salt,
      passwordHash: await sha256(salt + DEMO_PASSWORD),
    });
  }
}

export const publicUser = (u: User & { passwordHash?: string; salt?: string }): User => {
  const { passwordHash: _p, salt: _s, ...rest } = u;
  return rest;
};

export function currentSessionUserId(): string | null {
  return sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
}

export async function signIn(email: string, password: string, remember: boolean): Promise<User> {
  const u = db.users.all().find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u || !u.salt || (await sha256(u.salt + password)) !== u.passwordHash) throw new Error('Credenziali non valide.');
  if (u.disabled) throw new Error('Account disabilitato. Contatta l\'amministratore.');
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, u.id);
  return publicUser(u);
}

export async function signUp(data: { email: string; name: string; password: string; comunePreferito?: string }): Promise<User> {
  const email = data.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Indirizzo email non valido.');
  if (data.password.length < 8) throw new Error('La password deve contenere almeno 8 caratteri.');
  if (db.users.all().some((u) => u.email === email)) throw new Error('Esiste già un account con questa email.');
  const salt = uid('salt');
  const user = {
    id: uid('usr'),
    email,
    name: data.name.trim() || email.split('@')[0],
    role: 'cittadino' as Role,
    comunePreferito: data.comunePreferito,
    createdAt: new Date().toISOString(),
    notificationPrefs: defaultPrefs,
    salt,
    passwordHash: await sha256(salt + data.password),
  };
  db.users.upsert(user);
  sessionStorage.setItem(SESSION_KEY, user.id);
  return publicUser(user);
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
}

export function updateProfile(id: string, patch: Partial<User>) {
  const u = db.users.get(id);
  if (u) db.users.upsert({ ...u, ...patch, id: u.id, role: patch.role ?? u.role });
}
