import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Info, MapPin, ShieldCheck, Sparkles, X, FlaskConical, Megaphone } from 'lucide-react';
import { SOURCE_KIND } from '@/config/categories';
import { comuneName } from '@/data/comuni';
import { cx } from '@/lib/util';
import type { Source } from '@/types';

export { Artwork } from './Artwork';

export function Badge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold', className)}>{children}</span>;
}

export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <Badge className={cx('bg-terracotta-100 text-terracotta-800 ring-1 ring-terracotta-200', className)}>
      <FlaskConical className="h-3 w-3" aria-hidden /> DEMO
    </Badge>
  );
}

export function SponsoredBadge() {
  return (
    <Badge className="bg-oro-100 text-oro-800 ring-1 ring-oro-200">
      <Megaphone className="h-3 w-3" aria-hidden /> Sponsorizzato
    </Badge>
  );
}

export function SourceBadge({ source }: { source: Source }) {
  const s = SOURCE_KIND[source.kind];
  return (
    <Badge className={s.tone}>
      {source.kind === 'istituzionale' && source.verified && <ShieldCheck className="h-3 w-3" aria-hidden />}
      {s.label}
    </Badge>
  );
}

export function ComuneTag({ istat, className = '' }: { istat: string | null | undefined; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 text-xs font-medium text-slate-500', className)}>
      <MapPin className="h-3.5 w-3.5" aria-hidden />
      {comuneName(istat)}
    </span>
  );
}

export function SectionHeader({ eyebrow, title, to, cta = 'Vedi tutto', children }: { eyebrow?: string; title: string; to?: string; cta?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="text-2xl font-extrabold text-notte-900 sm:text-[1.7rem]">{title}</h2>
        {children}
      </div>
      {to && (
        <Link to={to} className="group hidden shrink-0 items-center gap-1 text-sm font-semibold text-elettrico-700 hover:text-elettrico-800 sm:inline-flex">
          {cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export function MobileMore({ to, label = 'Vedi tutto' }: { to: string; label?: string }) {
  return (
    <Link to={to} className="btn-outline mt-4 w-full sm:hidden">
      {label} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function PageHeader({ eyebrow, title, subtitle, children, icon }: { eyebrow?: string; title: string; subtitle?: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-notte-950 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(31,168,255,.28),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(209,160,51,.18),transparent_50%)]" />
      <div className="container-tc relative py-8 sm:py-12">
        <div className="flex items-start gap-4">
          {icon && <div className="hidden rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 sm:block">{icon}</div>}
          <div className="min-w-0 flex-1">
            {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-elettrico-300">{eyebrow}</p>}
            <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
            {subtitle && <p className="mt-2 max-w-2xl text-base text-notte-100/80">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 rounded-2xl bg-notte-50 p-3 text-notte-500">
        <Sparkles className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-md text-sm text-slate-600">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Callout({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'demo' | 'ok'; title?: string; children: ReactNode }) {
  const tones = {
    info: 'bg-elettrico-50 text-elettrico-900 ring-elettrico-200',
    warn: 'bg-amber-50 text-amber-900 ring-amber-200',
    demo: 'bg-terracotta-50 text-terracotta-900 ring-terracotta-200',
    ok: 'bg-emerald-50 text-emerald-900 ring-emerald-200',
  };
  return (
    <div className={cx('flex gap-3 rounded-2xl p-4 text-sm ring-1', tones[tone])} role="note">
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>
        {title && <p className="mb-0.5 font-semibold">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function FavButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      aria-pressed={active}
      aria-label={active ? `Rimuovi ${label} dai preferiti` : `Aggiungi ${label} ai preferiti`}
      className={cx(
        'grid h-9 w-9 place-items-center rounded-full backdrop-blur transition',
        active ? 'bg-rose-500 text-white' : 'bg-white/90 text-notte-800 hover:bg-white',
      )}
    >
      <Heart className={cx('h-4 w-4', active && 'fill-current')} />
    </button>
  );
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  allLabel = 'Tutti',
  ariaLabel,
}: {
  options: Record<T, string> | [T, string][];
  value: T | 'all';
  onChange: (v: T | 'all') => void;
  allLabel?: string;
  ariaLabel: string;
}) {
  const entries = Array.isArray(options) ? options : (Object.entries(options) as [T, string][]);
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={ariaLabel}>
      <button type="button" className={value === 'all' ? 'chip-on' : 'chip-off'} onClick={() => onChange('all')} aria-pressed={value === 'all'}>
        {allLabel}
      </button>
      {entries.map(([k, l]) => (
        <button key={k} type="button" className={value === k ? 'chip-on' : 'chip-off'} onClick={() => onChange(k)} aria-pressed={value === k}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-notte-950/60 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cx('max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl animate-fade-up sm:rounded-3xl sm:p-7', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button className="btn-ghost h-9 w-9 p-0" onClick={onClose} aria-label="Chiudi">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint, htmlFor }: { label: string; children: ReactNode; hint?: string; htmlFor?: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
