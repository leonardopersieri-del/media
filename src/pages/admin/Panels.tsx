import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Send, AlertTriangle, RotateCcw, Download, Eye, EyeOff } from 'lucide-react';
import { db, useCollection, resetAllData } from '@/services/store';
import { logAction } from '@/services/audit';
import { pushNotification } from '@/services/notifications';
import { ROLE_LABELS, permissionsOf } from '@/services/permissions';
import { useApp } from '@/state/AppContext';
import { BUSINESS_CATEGORIES, REPORT_CATEGORIES, REPORT_STATUS } from '@/config/categories';
import { COMUNI, comuneName } from '@/data/comuni';
import { Badge, Callout, DemoBadge, Field, Modal, Stat } from '@/components/ui';
import { StatusPill } from '../Reports';
import { cx, fmtDateTime, uid } from '@/lib/util';
import type { Report, ReportStatus, Role } from '@/types';
import { Integrations } from '../Info';

function Bars({ data, color = 'bg-elettrico-500' }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-2 text-sm">
          <span className="truncate text-slate-600">{d.label}</span>
          <span className="h-2.5 rounded-full bg-slate-100">
            <span className={cx('block h-full rounded-full', color)} style={{ width: `${(d.value / max) * 100}%` }} />
          </span>
          <span className="text-right font-semibold tabular-nums">{d.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function Dashboard() {
  const { user } = useApp();
  const news = useCollection('news');
  const events = useCollection('events');
  const places = useCollection('places');
  const biz = useCollection('businesses');
  const reports = useCollection('reports');
  const users = useCollection('users');
  const requests = useCollection('businessRequests');
  const audit = useCollection('audit');
  const openReports = reports.filter((r) => !['risolta', 'non-competenza'].includes(r.status));
  const byStatus = (Object.keys(REPORT_STATUS) as ReportStatus[]).map((s) => ({ label: REPORT_STATUS[s].label, value: reports.filter((r) => r.status === s).length }));
  const byComune = useMemo(() => {
    const m = new Map<string, number>();
    [...news, ...events, ...places, ...biz].forEach((x) => x.comuneIstat && m.set(x.comuneIstat, (m.get(x.comuneIstat) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ label: comuneName(k), value: v }));
  }, [news, events, places, biz]);
  const coverage = new Set([...news, ...events, ...places, ...biz].map((x) => x.comuneIstat).filter(Boolean)).size;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Dashboard</h1>
        <p className="text-sm text-slate-600">
          Benvenuto, {user!.name}. Permessi: {permissionsOf(user!.role).join(', ')}.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Notizie" value={news.length} hint={`${news.filter((n) => n.status === 'pubblicato').length} pubblicate`} />
        <Stat label="Eventi" value={events.length} hint={`${events.filter((e) => new Date(e.end ?? e.start) > new Date()).length} futuri`} />
        <Stat label="Luoghi" value={places.length} />
        <Stat label="Attività" value={biz.length} hint={`${biz.filter((b) => b.sponsored).length} sponsorizzate`} />
        <Stat label="Segnalazioni aperte" value={openReports.length} hint={`${reports.length} totali`} />
        <Stat label="Richieste attività" value={requests.filter((r) => r.status === 'in-attesa').length} hint="in attesa" />
        <Stat label="Utenti registrati" value={users.filter((u) => !u.demoAccount).length} hint={`+ ${users.filter((u) => u.demoAccount).length} account demo`} />
        <Stat label="Copertura Comuni" value={`${coverage}/60`} hint="con almeno un contenuto" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-display font-bold">Segnalazioni per stato</h2>
          <Bars data={byStatus} color="bg-rose-500" />
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-display font-bold">Contenuti per Comune (top 8)</h2>
          <Bars data={byComune} />
        </section>
      </div>
      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display font-bold">Attività recenti</h2>
          <Link to="/admin/registro" className="text-sm font-semibold text-elettrico-700">
            Registro completo
          </Link>
        </div>
        <ul className="divide-y divide-slate-100 text-sm">
          {audit.slice(0, 8).map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span>
                <strong>{a.action}</strong> · {a.entity} {a.details && <span className="text-slate-500">“{a.details}”</span>}
              </span>
              <span className="text-xs text-slate-500">
                {a.actor} · {fmtDateTime(a.at)}
              </span>
            </li>
          ))}
          {!audit.length && <li className="py-4 text-slate-500">Nessuna attività registrata.</li>}
        </ul>
      </section>
      <p className="text-xs text-slate-500">Le statistiche di utilizzo (visite, ricerche) richiedono un sistema di analisi rispettoso della privacy lato server (es. installazione self-hosted), non ancora configurato.</p>
    </div>
  );
}

export function ReportsAdmin() {
  const reports = useCollection('reports');
  const { user } = useApp();
  const [status, setStatus] = useState<ReportStatus | 'all'>('all');
  const [comune, setComune] = useState('');
  const [sel, setSel] = useState<Report | null>(null);
  const [next, setNext] = useState<ReportStatus>('in-verifica');
  const [note, setNote] = useState('');
  const [publicNote, setPublicNote] = useState(true);
  const [channel, setChannel] = useState('');
  const [confirmFwd, setConfirmFwd] = useState(false);
  const [err, setErr] = useState('');
  const list = reports
    .filter((r) => status === 'all' || r.status === status)
    .filter((r) => !comune || r.comuneIstat === comune)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const current = sel ? reports.find((r) => r.id === sel.id) ?? sel : null;

  const apply = () => {
    if (!current) return;
    setErr('');
    if (next === 'inoltrata' && (!confirmFwd || channel.trim().length < 3))
      return setErr('Per impostare “Inoltrata” indica il canale ufficiale usato (es. PEC al protocollo del Comune) e conferma la trasmissione.');
    const entry = {
      at: new Date().toISOString(),
      status: next,
      note: [note.trim(), next === 'inoltrata' ? `Canale: ${channel.trim()}` : ''].filter(Boolean).join(' — ') || undefined,
      by: ROLE_LABELS[user!.role],
      publicNote,
    };
    db.reports.upsert({ ...current, status: next, timeline: [...current.timeline, entry] });
    logAction(user!, `stato segnalazione → ${REPORT_STATUS[next].label}`, 'reports', current.id, current.code);
    pushNotification({ title: `Segnalazione ${current.code}`, body: `Nuovo stato: ${REPORT_STATUS[next].label}`, link: `/segnalazioni/${current.code}`, audience: 'comune', comuneIstat: current.comuneIstat, kind: 'segnalazione' });
    setNote('');
    setChannel('');
    setConfirmFwd(false);
  };

  return (
    <div>
      <h1 className="mb-1 text-2xl font-extrabold">Gestione segnalazioni</h1>
      <p className="mb-4 text-sm text-slate-600">I dati di contatto dei segnalanti sono visibili solo in questa area e ogni cambio di stato è registrato.</p>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <select className="input sm:w-60" value={status} onChange={(e) => setStatus(e.target.value as ReportStatus | 'all')} aria-label="Stato">
          <option value="all">Tutti gli stati</option>
          {(Object.keys(REPORT_STATUS) as ReportStatus[]).map((s) => (
            <option key={s} value={s}>
              {REPORT_STATUS[s].label}
            </option>
          ))}
        </select>
        <select className="input sm:w-60" value={comune} onChange={(e) => setComune(e.target.value)} aria-label="Comune">
          <option value="">Tutti i Comuni</option>
          {COMUNI.map((c) => (
            <option key={c.istat} value={c.istat}>
              {c.nome}
            </option>
          ))}
        </select>
      </div>
      <div className="card divide-y divide-slate-100">
        {list.map((r) => (
          <button key={r.id} onClick={() => { setSel(r); setNext(r.status === 'ricevuta' ? 'in-verifica' : r.status); setErr(''); }} className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
            <span className="min-w-0">
              <span className="font-mono text-xs text-slate-500">{r.code}</span> {r.demo && <DemoBadge />} {!r.publicVisible && <Badge className="bg-slate-100 text-slate-600">Riservata</Badge>}
              <span className="block truncate font-semibold">{r.description}</span>
              <span className="text-xs text-slate-500">
                {REPORT_CATEGORIES[r.category]} · {comuneName(r.comuneIstat)} · {fmtDateTime(r.createdAt)}
              </span>
            </span>
            <StatusPill s={r.status} />
          </button>
        ))}
        {!list.length && <p className="px-4 py-10 text-center text-slate-500">Nessuna segnalazione.</p>}
      </div>

      <Modal open={!!current} onClose={() => setSel(null)} title={`Segnalazione ${current?.code ?? ''}`} wide>
        {current && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3 text-sm">
              <StatusPill s={current.status} />
              <p className="font-semibold">{current.description}</p>
              <p className="text-slate-600">
                {REPORT_CATEGORIES[current.category]} · {comuneName(current.comuneIstat)}
                {current.address ? ` · ${current.address}` : ''}
              </p>
              {current.position && (
                <a className="text-elettrico-700 underline" href={`https://www.openstreetmap.org/?mlat=${current.position.lat}&mlon=${current.position.lng}#map=18/${current.position.lat}/${current.position.lng}`} target="_blank" rel="noopener noreferrer">
                  Apri posizione ({current.position.lat.toFixed(5)}, {current.position.lng.toFixed(5)})
                </a>
              )}
              {current.photoDataUrl && <img src={current.photoDataUrl} alt="Foto allegata" className="max-h-48 rounded-xl" />}
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-semibold">Dati riservati del segnalante</p>
                <p>Email: {current.reporter.contactEmail ?? 'non fornita'} · Utente registrato: {current.reporter.userId ? 'sì' : 'no'}</p>
              </div>
              <button
                className="btn-outline text-xs"
                onClick={() => {
                  db.reports.upsert({ ...current, publicVisible: !current.publicVisible });
                  logAction(user!, current.publicVisible ? 'segnalazione resa riservata' : 'segnalazione resa pubblica', 'reports', current.id, current.code);
                }}
              >
                {current.publicVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {current.publicVisible ? 'Rendi riservata' : 'Rendi pubblica'}
              </button>
              <div>
                <p className="label">Cronologia</p>
                <ol className="space-y-2 border-l-2 border-slate-200 pl-3">
                  {current.timeline.map((t, i) => (
                    <li key={i} className="text-xs">
                      <StatusPill s={t.status} /> <span className="text-slate-500">{fmtDateTime(t.at)} · {t.by}</span>
                      {t.note && <p className="mt-0.5 text-slate-600">{t.note}</p>}
                      {!t.publicNote && <p className="text-[10px] text-slate-400">nota interna</p>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="space-y-3">
              <Field label="Nuovo stato" htmlFor="rs-next">
                <select id="rs-next" className="input" value={next} onChange={(e) => setNext(e.target.value as ReportStatus)}>
                  {(Object.keys(REPORT_STATUS) as ReportStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {REPORT_STATUS[s].label}
                    </option>
                  ))}
                </select>
              </Field>
              {next === 'inoltrata' && (
                <div className="space-y-2 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200">
                  <p className="flex gap-1.5 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 shrink-0" /> Imposta questo stato solo dopo aver trasmesso davvero la segnalazione all'ente.
                  </p>
                  <Field label="Canale di inoltro verificato" htmlFor="rs-ch">
                    <input id="rs-ch" className="input" value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="es. PEC al protocollo, prot. n. …" />
                  </Field>
                  <label className="flex items-start gap-2 text-xs">
                    <input type="checkbox" className="mt-0.5 h-4 w-4" checked={confirmFwd} onChange={(e) => setConfirmFwd(e.target.checked)} /> Confermo di aver trasmesso la segnalazione all'ente competente tramite il canale indicato.
                  </label>
                </div>
              )}
              <Field label="Nota" htmlFor="rs-note">
                <textarea id="rs-note" rows={3} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4" checked={publicNote} onChange={(e) => setPublicNote(e.target.checked)} /> Nota visibile al cittadino
              </label>
              {err && <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">{err}</p>}
              <button className="btn-primary w-full" onClick={apply}>
                Aggiorna stato
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function Moderation() {
  const { user } = useApp();
  const requests = useCollection('businessRequests');
  const news = useCollection('news');
  const events = useCollection('events');
  const biz = useCollection('businesses');
  const pending = [
    ...news.filter((x) => x.status === 'in-moderazione').map((x) => ({ kind: 'news' as const, id: x.id, title: x.title, href: '/admin/notizie' })),
    ...events.filter((x) => x.status === 'in-moderazione').map((x) => ({ kind: 'events' as const, id: x.id, title: x.title, href: x.submission ? '/admin/importa' : '/admin/eventi' })),
    ...biz.filter((x) => x.status === 'in-moderazione').map((x) => ({ kind: 'businesses' as const, id: x.id, title: x.name, href: '/admin/attivita' })),
  ];
  const decide = (id: string, approve: boolean) => {
    const r = requests.find((x) => x.id === id)!;
    db.businessRequests.upsert({ ...r, status: approve ? 'approvata' : 'respinta' });
    if (approve && r.type === 'nuova') {
      const now = new Date().toISOString();
      db.businesses.upsert({
        id: uid('biz'),
        name: r.businessName,
        category: r.category,
        comuneIstat: r.comuneIstat,
        description: r.message,
        services: [],
        photos: [],
        sponsored: false,
        offers: [],
        demo: false,
        status: 'bozza',
        createdAt: now,
        updatedAt: now,
      });
    }
    if (approve && r.type === 'rivendicazione' && r.businessId) {
      const b = db.businesses.get(r.businessId);
      if (b) db.businesses.upsert({ ...b, claimedBy: r.contactEmail, updatedAt: new Date().toISOString() });
    }
    logAction(user!, approve ? 'richiesta approvata' : 'richiesta respinta', 'businessRequests', r.id, r.businessName);
  };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Moderazione e richieste</h1>
      <section>
        <h2 className="mb-2 font-display text-lg font-bold">Richieste delle attività</h2>
        <div className="card divide-y divide-slate-100">
          {requests.map((r) => (
            <div key={r.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0 text-sm">
                <p className="font-semibold">
                  {r.businessName} <Badge className="bg-notte-50 text-notte-700">{r.type}</Badge> {r.sponsoredRequested && <Badge className="bg-oro-100 text-oro-800">interesse sponsorizzazione</Badge>}
                </p>
                <p className="text-slate-600">
                  {BUSINESS_CATEGORIES[r.category]} · {comuneName(r.comuneIstat)} · {fmtDateTime(r.createdAt)}
                </p>
                <p className="mt-1 text-slate-700">{r.message}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Referente: {r.contactName} · {r.contactEmail}
                </p>
              </div>
              {r.status === 'in-attesa' ? (
                <div className="flex gap-2">
                  <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => decide(r.id, true)}>
                    <Check className="h-4 w-4" /> Approva
                  </button>
                  <button className="btn-outline" onClick={() => decide(r.id, false)}>
                    <X className="h-4 w-4" /> Respingi
                  </button>
                </div>
              ) : (
                <Badge className={r.status === 'approvata' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}>{r.status}</Badge>
              )}
            </div>
          ))}
          {!requests.length && <p className="p-6 text-center text-sm text-slate-500">Nessuna richiesta. Le attività possono inviarle da “Registra la tua attività”.</p>}
        </div>
        <p className="mt-2 text-xs text-slate-500">Le nuove attività approvate vengono create come bozza da completare e pubblicare.</p>
      </section>
      <section>
        <h2 className="mb-2 font-display text-lg font-bold">Contenuti in moderazione</h2>
        <div className="card divide-y divide-slate-100">
          {pending.map((p) => (
            <Link key={p.kind + p.id} to={p.href} className="flex justify-between gap-3 p-4 text-sm hover:bg-slate-50">
              <span className="font-semibold">{p.title}</span>
              <Badge className="bg-amber-100 text-amber-800">{p.kind}</Badge>
            </Link>
          ))}
          {!pending.length && <p className="p-6 text-center text-sm text-slate-500">Nessun contenuto in attesa di moderazione.</p>}
        </div>
      </section>
    </div>
  );
}

export function NotificationsAdmin() {
  const { user } = useApp();
  const list = useCollection('notifications');
  const [f, setF] = useState({ title: '', body: '', link: '', comuneIstat: '', kind: 'avviso' as const });
  const [ok, setOk] = useState(false);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h1 className="mb-4 text-2xl font-extrabold">Invia notifica</h1>
        <form
          className="card space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            pushNotification({ title: f.title.trim(), body: f.body.trim(), link: f.link.trim() || undefined, audience: f.comuneIstat ? 'comune' : 'tutti', comuneIstat: f.comuneIstat || null, kind: f.kind });
            logAction(user!, 'invio notifica', 'notifications', undefined, f.title);
            setF({ ...f, title: '', body: '', link: '' });
            setOk(true);
            setTimeout(() => setOk(false), 3000);
          }}
        >
          <Field label="Titolo" htmlFor="n-t">
            <input id="n-t" required maxLength={80} className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          </Field>
          <Field label="Messaggio" htmlFor="n-b">
            <textarea id="n-b" required maxLength={240} rows={3} className="input" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
          </Field>
          <Field label="Collegamento interno (facoltativo)" htmlFor="n-l" hint="Es. /avvisi oppure /eventi/…">
            <input id="n-l" className="input" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
          </Field>
          <Field label="Destinatari" htmlFor="n-c">
            <select id="n-c" className="input" value={f.comuneIstat} onChange={(e) => setF({ ...f, comuneIstat: e.target.value })}>
              <option value="">Tutti gli utenti</option>
              {COMUNI.map((c) => (
                <option key={c.istat} value={c.istat}>
                  Utenti di {c.nome}
                </option>
              ))}
            </select>
          </Field>
          <button className="btn-primary">
            <Send className="h-4 w-4" /> Invia
          </button>
          {ok && <Callout tone="ok">Notifica pubblicata nel centro notifiche.</Callout>}
          <p className="text-xs text-slate-500">Recapito via push/email non configurato: la notifica compare nel centro notifiche dell'app.</p>
        </form>
      </section>
      <section>
        <h2 className="mb-4 font-display text-lg font-bold">Notifiche inviate</h2>
        <ul className="card divide-y divide-slate-100">
          {list.map((n) => (
            <li key={n.id} className="p-4 text-sm">
              <p className="font-semibold">{n.title}</p>
              <p className="text-slate-600">{n.body}</p>
              <p className="text-xs text-slate-500">
                {fmtDateTime(n.createdAt)} · {n.audience === 'tutti' ? 'Tutti' : comuneName(n.comuneIstat)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function UsersAdmin() {
  const { user } = useApp();
  const users = useCollection('users');
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Utenti e ruoli</h1>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Utente</th>
              <th className="px-4 py-3">Ruolo</th>
              <th className="px-4 py-3">Comune</th>
              <th className="px-4 py-3">Stato</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-xs text-slate-500">
                    {u.email} {u.demoAccount && '· demo'}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <select
                    className="input py-1.5"
                    value={u.role}
                    disabled={u.id === user!.id}
                    aria-label={`Ruolo di ${u.email}`}
                    onChange={(e) => {
                      db.users.upsert({ ...u, role: e.target.value as Role });
                      logAction(user!, `cambio ruolo → ${ROLE_LABELS[e.target.value as Role]}`, 'users', u.id, u.email);
                    }}
                  >
                    {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-slate-600">{u.comunePreferito ? comuneName(u.comunePreferito) : '—'}</td>
                <td className="px-4 py-3">
                  <button
                    className={u.disabled ? 'btn-outline py-1.5 text-xs' : 'btn-ghost py-1.5 text-xs text-rose-600'}
                    disabled={u.id === user!.id}
                    onClick={() => {
                      db.users.upsert({ ...u, disabled: !u.disabled });
                      logAction(user!, u.disabled ? 'riattivazione utente' : 'disattivazione utente', 'users', u.id, u.email);
                    }}
                  >
                    {u.disabled ? 'Riattiva' : 'Disattiva'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AuditLog() {
  const audit = useCollection('audit');
  const [q, setQ] = useState('');
  const list = audit.filter((a) => !q || `${a.actor} ${a.action} ${a.entity} ${a.details ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const exportCsv = () => {
    const rows = [['data', 'operatore', 'ruolo', 'azione', 'entita', 'id', 'dettagli'], ...list.map((a) => [a.at, a.actor, a.role, a.action, a.entity, a.entityId ?? '', a.details ?? ''])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const el = document.createElement('a');
    el.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    el.download = 'registro-attivita.csv';
    el.click();
  };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Registro delle attività</h1>
        <button className="btn-outline" onClick={exportCsv}>
          <Download className="h-4 w-4" /> Esporta CSV
        </button>
      </div>
      <input className="input mb-3 max-w-md" placeholder="Filtra per operatore, azione, contenuto…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filtra registro" />
      <div className="card divide-y divide-slate-100 text-sm">
        {list.map((a) => (
          <div key={a.id} className="flex flex-wrap justify-between gap-2 px-4 py-3">
            <span>
              <strong>{a.action}</strong> · {a.entity}
              {a.details && <span className="text-slate-500"> — {a.details}</span>}
            </span>
            <span className="text-xs text-slate-500">
              {a.actor} ({ROLE_LABELS[a.role]}) · {fmtDateTime(a.at)}
            </span>
          </div>
        ))}
        {!list.length && <p className="px-4 py-10 text-center text-slate-500">Nessuna voce.</p>}
      </div>
      <p className="mt-2 text-xs text-slate-500">In produzione il registro è append-only lato database (vedi policy RLS in supabase/migrations).</p>
    </div>
  );
}

export function IntegrationsAdmin() {
  const { user } = useApp();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="space-y-6">
      <div className="-mx-4 sm:-mx-6 lg:-mx-8">
        <Integrations />
      </div>
      <section className="card p-5">
        <h2 className="font-display text-lg font-bold">Dati del prototipo</h2>
        <p className="mt-1 text-sm text-slate-600">Ripristina i contenuti dimostrativi iniziali (gli account non vengono toccati).</p>
        <button className="btn-outline mt-3" onClick={() => setConfirm(true)}>
          <RotateCcw className="h-4 w-4" /> Ripristina dati demo
        </button>
      </section>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Ripristinare i dati demo?">
        <p className="text-sm text-slate-600">Tutte le modifiche a notizie, eventi, luoghi, attività, avvisi e segnalazioni salvate in questo browser verranno sostituite.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-outline" onClick={() => setConfirm(false)}>
            Annulla
          </button>
          <button
            className="btn-danger"
            onClick={() => {
              resetAllData();
              logAction(user!, 'ripristino dati demo', 'sistema');
              setConfirm(false);
            }}
          >
            Ripristina
          </button>
        </div>
      </Modal>
    </div>
  );
}
