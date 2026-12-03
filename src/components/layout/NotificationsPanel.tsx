import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useCollection } from '@/services/store';
import { useApp } from '@/state/AppContext';
import { relTime } from '@/lib/util';

function useVisibleNotifications() {
  const all = useCollection('notifications');
  const { comune, user } = useApp();
  const fav = user?.comunePreferito ?? comune;
  return all.filter((n) => n.audience === 'tutti' || !n.comuneIstat || n.comuneIstat === fav).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function useUnreadCount() {
  const list = useVisibleNotifications();
  const { personal } = useApp();
  return list.filter((n) => !personal.readNotifications.includes(n.id)).length;
}

export function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const list = useVisibleNotifications();
  const { personal, markNotificationsRead } = useApp();
  return (
    <div className="absolute right-0 top-12 z-50 w-[min(92vw,22rem)] overflow-hidden rounded-2xl bg-white text-notte-900 shadow-2xl ring-1 ring-slate-200 animate-fade-up" role="dialog" aria-label="Notifiche">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <p className="font-display font-bold">Notifiche</p>
        <button className="inline-flex items-center gap-1 text-xs font-semibold text-elettrico-700" onClick={() => markNotificationsRead(list.map((n) => n.id))}>
          <CheckCheck className="h-4 w-4" /> Segna tutte come lette
        </button>
      </div>
      <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
        {list.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Nessuna notifica.</li>}
        {list.map((n) => {
          const unread = !personal.readNotifications.includes(n.id);
          const inner = (
            <div className="flex gap-3 px-4 py-3 hover:bg-slate-50">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${unread ? 'bg-elettrico-500' : 'bg-transparent'}`} />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="line-clamp-2 text-xs text-slate-600">{n.body}</p>
                <p className="mt-1 text-[11px] text-slate-400">{relTime(n.createdAt)}</p>
              </div>
            </div>
          );
          return (
            <li key={n.id} onClick={() => markNotificationsRead([n.id])}>
              {n.link ? (
                <Link to={n.link} onClick={onClose}>
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </li>
          );
        })}
      </ul>
      <Link to="/profilo#notifiche" onClick={onClose} className="flex items-center justify-center gap-1.5 border-t border-slate-100 px-4 py-3 text-sm font-semibold text-notte-700 hover:bg-slate-50">
        <Bell className="h-4 w-4" /> Preferenze notifiche
      </Link>
    </div>
  );
}
