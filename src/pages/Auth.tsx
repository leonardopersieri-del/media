import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, UserPlus, KeyRound } from 'lucide-react';
import { signIn, signUp, DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/services/auth';
import { ROLE_LABELS, isStaff } from '@/services/permissions';
import { useApp } from '@/state/AppContext';
import { COMUNI } from '@/data/comuni';
import { Callout, Field } from '@/components/ui';
import { features } from '@/config/env';

function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="container-tc grid max-w-5xl gap-6 py-8 lg:grid-cols-2 lg:py-14">
      <div className="hidden flex-col justify-center rounded-4xl bg-gradient-to-br from-notte-900 via-notte-800 to-elettrico-700 p-10 text-white lg:flex">
        <h2 className="text-3xl font-extrabold">Il territorio, finalmente connesso.</h2>
        <p className="mt-3 text-notte-100/85">Con un profilo salvi eventi, luoghi e attività, ricevi notifiche sul tuo Comune e segui le tue segnalazioni da qualsiasi dispositivo.</p>
        <p className="mt-6 text-sm text-notte-100/70">Puoi usare Tuscia Connect anche senza registrazione.</p>
      </div>
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function Login() {
  const { setUserId } = useApp();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async (e: string, p: string) => {
    setErr('');
    setBusy(true);
    try {
      const u = await signIn(e, p, remember);
      setUserId(u.id);
      nav(loc.state?.from ?? (isStaff(u.role) ? '/admin' : '/profilo'), { replace: true });
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthCard title="Accedi" subtitle="Bentornato su Tuscia Connect.">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void go(email, pwd);
        }}
      >
        <Field label="Email" htmlFor="l-mail">
          <input id="l-mail" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" htmlFor="l-pwd">
          <input id="l-pwd" type="password" required autoComplete="current-password" className="input" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 rounded" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Ricordami su questo dispositivo
        </label>
        {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          <LogIn className="h-4 w-4" /> Accedi
        </button>
        <p className="text-center text-sm text-slate-600">
          Non hai un account?{' '}
          <Link to="/registrati" className="font-semibold text-elettrico-700">
            Registrati
          </Link>
        </p>
      </form>
      <div className="mt-6 border-t border-slate-100 pt-5">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-bold">
          <KeyRound className="h-4 w-4" /> Account dimostrativi
        </p>
        <p className="mb-3 text-xs text-slate-500">
          Per provare i diversi livelli di autorizzazione. Password: <code className="rounded bg-slate-100 px-1">{DEMO_PASSWORD}</code>
        </p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button key={a.email} className="rounded-xl border border-slate-200 px-3 py-2 text-left text-xs hover:border-elettrico-300 hover:bg-elettrico-50" onClick={() => void go(a.email, DEMO_PASSWORD)} disabled={busy}>
              <span className="block font-semibold">{ROLE_LABELS[a.role]}</span>
              <span className="text-slate-500">{a.email}</span>
            </button>
          ))}
        </div>
        {!features.supabase && (
          <div className="mt-4">
            <Callout tone="warn">Autenticazione in modalità prototipo: gli account sono salvati in questo browser. In produzione si usa Supabase Auth con controlli di accesso lato server (e, per la PA, SPID/CIE).</Callout>
          </div>
        )}
      </div>
    </AuthCard>
  );
}

export function Register() {
  const { setUserId, comune } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', comunePreferito: comune ?? '', privacy: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <AuthCard title="Crea il tuo profilo" subtitle="Ti chiediamo solo i dati indispensabili.">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr('');
          setBusy(true);
          try {
            const u = await signUp({ ...f, comunePreferito: f.comunePreferito || undefined });
            setUserId(u.id);
            nav('/profilo', { replace: true });
          } catch (x) {
            setErr((x as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Nome (facoltativo)" htmlFor="r-name">
          <input id="r-name" className="input" autoComplete="given-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} />
        </Field>
        <Field label="Email" htmlFor="r-email">
          <input id="r-email" type="email" required className="input" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </Field>
        <Field label="Password" htmlFor="r-pwd" hint="Almeno 8 caratteri.">
          <input id="r-pwd" type="password" required minLength={8} className="input" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </Field>
        <Field label="Comune preferito (facoltativo)" htmlFor="r-com">
          <select id="r-com" className="input" value={f.comunePreferito} onChange={(e) => setF({ ...f, comunePreferito: e.target.value })}>
            <option value="">Nessuno</option>
            {COMUNI.map((c) => (
              <option key={c.istat} value={c.istat}>
                {c.nome}
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" required className="mt-0.5 h-4 w-4 rounded" checked={f.privacy} onChange={(e) => setF({ ...f, privacy: e.target.checked })} />
          <span>
            Ho letto l'<Link to="/privacy" className="font-semibold underline">informativa privacy</Link>.
          </span>
        </label>
        {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          <UserPlus className="h-4 w-4" /> Crea profilo
        </button>
        <p className="text-center text-sm text-slate-600">
          Hai già un account?{' '}
          <Link to="/accedi" className="font-semibold text-elettrico-700">
            Accedi
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
