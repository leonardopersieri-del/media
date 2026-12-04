import type { Role } from '@/types';

export type Permission =
  | 'news'
  | 'events'
  | 'places'
  | 'businesses'
  | 'moderation'
  | 'reports'
  | 'notices'
  | 'notifications'
  | 'users'
  | 'stats'
  | 'audit'
  | 'integrations'
  | 'import';

export const ROLE_LABELS: Record<Role, string> = {
  cittadino: 'Cittadino',
  superadmin: 'Super amministratore',
  redazione: 'Redazione',
  eventi: 'Gestore eventi',
  attivita: 'Gestore attività commerciali',
  segnalazioni: 'Operatore segnalazioni',
};

const MATRIX: Record<Role, Permission[]> = {
  cittadino: [],
  superadmin: ['news', 'events', 'places', 'businesses', 'moderation', 'reports', 'notices', 'notifications', 'users', 'stats', 'audit', 'integrations', 'import'],
  redazione: ['news', 'places', 'notices', 'moderation', 'notifications', 'stats', 'import'],
  eventi: ['events', 'stats', 'import'],
  attivita: ['businesses', 'moderation', 'stats'],
  segnalazioni: ['reports', 'stats'],
};

export const can = (role: Role | undefined, p: Permission) => !!role && MATRIX[role].includes(p);
export const isStaff = (role?: Role) => !!role && role !== 'cittadino';
export const permissionsOf = (role: Role) => MATRIX[role];
