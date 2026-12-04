import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Euro, Ticket, AlertTriangle, Info, Bell } from 'lucide-react';
import { Artwork, Badge, ComuneTag, DemoBadge, FavButton, SourceBadge, SponsoredBadge } from '@/components/ui';
import { BUSINESS_CATEGORIES, EVENT_CATEGORIES, NEWS_CATEGORIES, PLACE_CATEGORIES } from '@/config/categories';
import { useApp } from '@/state/AppContext';
import { cx, fmtDateShort, fmtTime, relTime, fmtDate } from '@/lib/util';
import type { Business, EventItem, NewsArticle, Notice, Place } from '@/types';

export function Cover({ seed, kind, url, alt, className, credit }: { seed: string; kind?: string; url?: string; alt: string; className: string; credit?: string }) {
  // Se la foto remota non si carica (rete, link scaduto, pagina che blocca immagini esterne) si usa l'illustrazione.
  const [failed, setFailed] = useState(false);
  return url && !failed ? (
    credit ? (
      <figure className={cx('relative', className)}>
        <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-cover" />
        <figcaption className="absolute right-2 top-2 max-w-[70%] truncate rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white/90">Foto: {credit}</figcaption>
      </figure>
    ) : (
      <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={cx('object-cover', className)} />
    )
  ) : (
    <Artwork seed={seed} kind={kind} className={className} label={`Illustrazione: ${alt}`} />
  );
}

export function NewsCard({ a, compact }: { a: NewsArticle; compact?: boolean }) {
  return (
    <Link to={`/notizie/${a.id}`} className="card card-hover group flex flex-col overflow-hidden">
      {!compact && (
        <div className="relative aspect-[16/9] overflow-hidden">
          <Cover seed={a.id} kind={a.category === 'ambiente' ? 'lake' : 'town'} url={a.imageUrl} alt={a.title} className="h-full w-full transition duration-500 group-hover:scale-[1.03]" />
          <div className="absolute left-3 top-3 flex gap-1.5">{a.demo && <DemoBadge />}</div>
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-elettrico-700">{NEWS_CATEGORIES[a.category]}</span>
          {compact && a.demo && <DemoBadge />}
        </div>
        <h3 className="line-clamp-3 font-display text-[1.05rem] font-bold leading-snug text-notte-900 group-hover:text-notte-700">{a.title}</h3>
        {!compact && <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{a.subtitle}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3">
          <ComuneTag istat={a.comuneIstat} />
          <span className="text-xs text-slate-500">{relTime(a.publishedAt)}</span>
        </div>
        {!compact && (
          <div className="mt-2">
            <SourceBadge source={a.source} />
          </div>
        )}
      </div>
    </Link>
  );
}

export function EventCard({ e, horizontal }: { e: EventItem; horizontal?: boolean }) {
  const { has, toggle } = useApp();
  const d = new Date(e.start);
  return (
    <Link to={`/eventi/${e.id}`} className={cx('card card-hover group relative flex overflow-hidden', horizontal ? 'flex-row' : 'flex-col')}>
      <div className={cx('relative shrink-0 overflow-hidden', horizontal ? 'w-28 sm:w-36' : 'aspect-[16/10]')}>
        <Cover seed={e.id} kind={e.category === 'sport' ? 'forest' : 'town'} url={e.imageUrl} alt={e.title} className="h-full w-full transition duration-500 group-hover:scale-[1.03]" />
        <div className="absolute left-2 top-2 rounded-xl bg-white/95 px-2.5 py-1 text-center shadow">
          <p className="text-[10px] font-bold uppercase text-terracotta-600">{d.toLocaleDateString('it-IT', { month: 'short' })}</p>
          <p className="font-display text-lg font-extrabold leading-none">{d.getDate()}</p>
        </div>
        {!horizontal && (
          <div className="absolute right-2 top-2">
            <FavButton active={has('favEvents', e.id)} onClick={() => toggle('favEvents', e.id)} label={e.title} />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <Badge className="bg-notte-50 text-notte-700">{EVENT_CATEGORIES[e.category]}</Badge>
          {e.demo && <DemoBadge />}
          {e.recurring && <Badge className="bg-oro-100 text-oro-800">Tradizione</Badge>}
        </div>
        <h3 className="line-clamp-2 font-display font-bold leading-snug">{e.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {e.recurring ? e.recurring : `${fmtDateShort(e.start)} · ${fmtTime(e.start)}`}
          </span>
          <ComuneTag istat={e.comuneIstat} />
        </div>
        <div className="mt-auto pt-3 text-xs font-semibold">
          {e.price.free ? (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <Ticket className="h-3.5 w-3.5" /> Ingresso gratuito
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-notte-700">
              <Euro className="h-3.5 w-3.5" /> {e.price.label ?? 'A pagamento'}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function PlaceCard({ p, size = 'md' }: { p: Place; size?: 'md' | 'lg' }) {
  const { has, toggle } = useApp();
  return (
    <Link to={`/turismo/luoghi/${p.id}`} className="card card-hover group relative block overflow-hidden">
      <div className={cx('relative overflow-hidden', size === 'lg' ? 'aspect-[4/5]' : 'aspect-[4/3]')}>
        <Cover seed={p.id} kind={p.category} url={p.photos[0]?.url} alt={p.name} className="h-full w-full transition duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-notte-950/90 via-notte-950/20 to-transparent" />
        <div className="absolute right-3 top-3">
          <FavButton active={has('favPlaces', p.id)} onClick={() => toggle('favPlaces', p.id)} label={p.name} />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-oro-300">{PLACE_CATEGORIES[p.category]}</p>
          <h3 className="mt-0.5 font-display text-lg font-bold leading-tight">{p.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-white/80">{p.summary}</p>
          <ComuneTag istat={p.comuneIstat} className="mt-2 !text-white/80" />
        </div>
        {p.provenance && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-notte-800">da {p.provenance.name}</span>}
      </div>
    </Link>
  );
}

export function BusinessCard({ b }: { b: Business }) {
  const { has, toggle } = useApp();
  return (
    <Link to={`/attivita/${b.id}`} className={cx('card card-hover group flex gap-4 p-3', b.sponsored && 'ring-oro-300')}>
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
        <Cover seed={b.id} kind="town" url={b.photos[0]?.url} alt={b.name} className="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-elettrico-700">{BUSINESS_CATEGORIES[b.category]}</p>
            <h3 className="truncate font-display font-bold">{b.name}</h3>
          </div>
          <FavButton active={has('favBusinesses', b.id)} onClick={() => toggle('favBusinesses', b.id)} label={b.name} />
        </div>
        <ComuneTag istat={b.comuneIstat} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {b.sponsored && <SponsoredBadge />}
          {b.demo && <DemoBadge />}
          {b.provenance && !b.claimedBy && <Badge className="bg-slate-100 text-slate-600">da {b.provenance.name} · non verificata</Badge>}
          {b.services.slice(0, 2).map((s) => (
            <Badge key={s} className="bg-slate-100 text-slate-700">
              {s}
            </Badge>
          ))}
        </div>
      </div>
    </Link>
  );
}

export function NoticeCard({ n }: { n: Notice }) {
  const tone =
    n.level === 'urgente'
      ? { box: 'border-l-rose-500', icon: <AlertTriangle className="h-5 w-5 text-rose-600" />, label: 'Urgente', badge: 'bg-rose-100 text-rose-800' }
      : n.level === 'importante'
        ? { box: 'border-l-amber-500', icon: <Bell className="h-5 w-5 text-amber-600" />, label: 'Importante', badge: 'bg-amber-100 text-amber-800' }
        : { box: 'border-l-elettrico-500', icon: <Info className="h-5 w-5 text-elettrico-600" />, label: 'Informazione', badge: 'bg-elettrico-100 text-elettrico-800' };
  return (
    <Link to={`/avvisi#${n.id}`} className={cx('card card-hover flex gap-3 border-l-4 p-4', tone.box)}>
      <div className="mt-0.5">{tone.icon}</div>
      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <Badge className={tone.badge}>{tone.label}</Badge>
          {n.demo && <DemoBadge />}
        </div>
        <h3 className="font-display font-bold leading-snug">{n.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
          <ComuneTag istat={n.comuneIstat} />
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" /> Valido fino al {n.validTo ? fmtDate(n.validTo) : 'revoca'}
          </span>
        </p>
      </div>
    </Link>
  );
}
