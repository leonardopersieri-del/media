import { db } from './store';
import { uid } from '@/lib/util';
import type { AppNotification } from '@/types';

/**
 * Notifiche in-app (prototipo). L'invio push/email richiede un servizio server
 * (es. Web Push con chiavi VAPID su Edge Function, o provider email) non ancora configurato.
 */
export function pushNotification(n: Omit<AppNotification, 'id' | 'createdAt'>) {
  db.notifications.upsert({ ...n, id: uid('ntf'), createdAt: new Date().toISOString() });
}
