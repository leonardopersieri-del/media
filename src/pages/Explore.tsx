import { Link } from 'react-router-dom';
import { Compass, Building2, Bell, Store, Shield, Accessibility, Info } from 'lucide-react';
import { QUICK_ACCESS } from '@/config/navigation';
import { PageHeader } from '@/components/ui';
import { cx } from '@/lib/util';

const MORE = [
  { to: '/comuni', label: 'I 60 Comuni', icon: Building2 },
  { to: '/avvisi', label: 'Avvisi istituzionali', icon: Bell },
  { to: '/attivita/registra', label: 'Registra la tua attività', icon: Store },
  { to: '/privacy', label: 'Privacy e consensi', icon: Shield },
  { to: '/accessibilita', label: 'Accessibilità', icon: Accessibility },
  { to: '/integrazioni', label: 'Stato delle integrazioni', icon: Info },
];

export default function Explore() {
  return (
    <>
      <PageHeader eyebrow="Esplora" title="Tutti i servizi" subtitle="Ogni area di Tuscia Connect a portata di tocco." icon={<Compass className="h-7 w-7" />} />
      <div className="container-tc py-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {QUICK_ACCESS.map((q) => (
            <Link key={q.to} to={q.to} className="card card-hover flex items-center gap-3 p-4">
              <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white', q.tone)}>
                <q.icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold">{q.label}</span>
                <span className="block text-xs text-slate-500">{q.description}</span>
              </span>
            </Link>
          ))}
        </div>
        <h2 className="mb-3 mt-8 text-lg font-extrabold">Altro</h2>
        <ul className="card divide-y divide-slate-100">
          {MORE.map((m) => (
            <li key={m.to}>
              <Link to={m.to} className="flex items-center gap-3 px-4 py-3.5 text-sm font-semibold hover:bg-slate-50">
                <m.icon className="h-5 w-5 text-notte-500" /> {m.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
