import { db } from './store';
import { uid } from '@/lib/util';
import type { User } from '@/types';

/** Registro delle operazioni amministrative rilevanti (append-only lato UI). */
export function logAction(actor: Pick<User, 'email' | 'role'>, action: string, entity: string, entityId?: string, details?: string) {
  db.audit.upsert({
    id: uid('log'),
    at: new Date().toISOString(),
    actor: actor.email,
    role: actor.role,
    action,
    entity,
    entityId,
    details,
  });
}
