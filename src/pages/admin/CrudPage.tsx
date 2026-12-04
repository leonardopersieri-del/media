import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db, useCollection, type CollectionName } from '@/services/store';
import { logAction } from '@/services/audit';
import { COMUNI, comuneName } from '@/data/comuni';
import { Badge, DemoBadge, Field, Modal } from '@/components/ui';
import { useApp } from '@/state/AppContext';
import { cx, fmtDateTime, normalize, uid } from '@/lib/util';

export type FieldDef = {
  path: string; // percorso con punti, es. "source.kind"
  label: string;
  type: 'text' | 'textarea' | 'select' | 'datetime' | 'checkbox' | 'comune' | 'list' | 'url';
  options?: Record<string, string>;
  required?: boolean;
  hint?: string;
  full?: boolean;
};

const get = (o: unknown, p: string): unknown => p.split('.').reduce<unknown>((a, k) => (a == null ? a : (a as Record<string, unknown>)[k]), o);
function set<T>(o: T, p: string, v: unknown): T {
  const keys = p.split('.');
  const copy = structuredClone(o) as Record<string, unknown>;
  let cur = copy;
  keys.slice(0, -1).forEach((k) => {
    cur[k] = { ...((cur[k] as object) ?? {}) };
    cur = cur[k] as Record<string, unknown>;
  });
  cur[keys[keys.length - 1]] = v;
  return copy as T;
}
const toLocal = (iso?: string) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export function CrudPage<K extends CollectionName>({
  name,
  title,
  fields,
  titleKey,
  blank,
  publicUrl,
}: {
  name: K;
  title: string;
  fields: FieldDef[];
  titleKey: string;
  blank: () => Record<string, unknown>;
  publicUrl?: (id: string) => string;
}) {
  const items = useCollection(name) as unknown as Record<string, unknown>[];
  const { user } = useApp();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [err, setErr] = useState('');
  const [del, setDel] = useState<Record<string, unknown> | null>(null);

  const list = useMemo(
    () =>
      items
        .filter((i) => status === 'all' || i.status === status)
        .filter((i) => !q || normalize(String(get(i, titleKey) ?? '')).includes(normalize(q)))
        .sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? ''))),
    [items, q, status, titleKey],
  );

  const save = () => {
    setErr('');
    for (const f of fields) if (f.required && !get(editing, f.path) && get(editing, f.path) !== false) return setErr(`Il campo “${f.label}” è obbligatorio.`);
    const now = new Date().toISOString();
    const item: Record<string, unknown> = { ...editing!, updatedAt: now, createdAt: editing!.createdAt ?? now };
    (db[name] as unknown as { upsert: (x: unknown) => void }).upsert(item);
    logAction(user!, isNew ? 'creazione' : 'modifica', name, String(item.id), String(get(item, titleKey)));
    setEditing(null);
  };

  const toggleStatus = (i: Record<string, unknown>) => {
    const next = i.status === 'pubblicato' ? 'bozza' : 'pubblicato';
    (db[name] as unknown as { upsert: (x: unknown) => void }).upsert({ ...i, status: next, updatedAt: new Date().toISOString() });
    logAction(user!, next === 'pubblicato' ? 'pubblicazione' : 'ritiro', name, String(i.id), String(get(i, titleKey)));
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <button
          className="btn-primary"
          onClick={() => {
            setIsNew(true);
            setEditing({ ...blank(), id: uid(name), status: 'bozza', demo: false });
          }}
        >
          <Plus className="h-4 w-4" /> Nuovo
        </button>
      </div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Cerca…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca" />
        </div>
        <select className="input sm:w-52" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Stato">
          <option value="all">Tutti gli stati</option>
          <option value="pubblicato">Pubblicati</option>
          <option value="bozza">Bozze</option>
          <option value="in-moderazione">In moderazione</option>
          <option value="archiviato">Archiviati</option>
        </select>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Titolo</th>
              <th className="px-4 py-3">Comune</th>
              <th className="px-4 py-3">Stato</th>
              <th className="px-4 py-3">Aggiornato</th>
              <th className="px-4 py-3 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((i) => (
              <tr key={String(i.id)} className="hover:bg-slate-50">
                <td className="max-w-xs px-4 py-3">
                  <p className="truncate font-semibold">{String(get(i, titleKey) ?? '—')}</p>
                  {Boolean(i.demo) && <DemoBadge className="mt-0.5" />}
                </td>
                <td className="px-4 py-3 text-slate-600">{comuneName(i.comuneIstat as string | null)}</td>
                <td className="px-4 py-3">
                  <Badge className={cx(i.status === 'pubblicato' ? 'bg-emerald-100 text-emerald-800' : i.status === 'in-moderazione' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700')}>{String(i.status)}</Badge>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{i.updatedAt ? fmtDateTime(String(i.updatedAt)) : '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    {publicUrl && i.status === 'pubblicato' && (
                      <Link to={publicUrl(String(i.id))} target="_blank" className="btn-ghost h-8 w-8 p-0" aria-label="Apri pagina pubblica">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    )}
                    <button className="btn-ghost h-8 w-8 p-0" onClick={() => toggleStatus(i)} aria-label={i.status === 'pubblicato' ? 'Ritira' : 'Pubblica'} title={i.status === 'pubblicato' ? 'Ritira' : 'Pubblica'}>
                      {i.status === 'pubblicato' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      className="btn-ghost h-8 w-8 p-0"
                      onClick={() => {
                        setIsNew(false);
                        setEditing(structuredClone(i));
                      }}
                      aria-label="Modifica"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button className="btn-ghost h-8 w-8 p-0 text-rose-600" onClick={() => setDel(i)} aria-label="Elimina">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  Nessun elemento.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={isNew ? 'Nuovo elemento' : 'Modifica'} wide>
        {editing && (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            {fields.map((f) => {
              const v = get(editing, f.path);
              const id = `f-${f.path}`;
              const onChange = (val: unknown) => setEditing((x) => set(x!, f.path, val));
              const wrap = (el: React.ReactNode) => (
                <div key={f.path} className={cx((f.full || f.type === 'textarea') && 'sm:col-span-2')}>
                  {f.type === 'checkbox' ? (
                    el
                  ) : (
                    <Field label={f.label + (f.required ? ' *' : '')} htmlFor={id} hint={f.hint}>
                      {el}
                    </Field>
                  )}
                </div>
              );
              switch (f.type) {
                case 'textarea':
                  return wrap(<textarea id={id} rows={5} className="input" value={String(v ?? '')} onChange={(e) => onChange(e.target.value)} />);
                case 'select':
                  return wrap(
                    <select id={id} className="input" value={String(v ?? '')} onChange={(e) => onChange(e.target.value)}>
                      {Object.entries(f.options!).map(([k, l]) => (
                        <option key={k} value={k}>
                          {l}
                        </option>
                      ))}
                    </select>,
                  );
                case 'comune':
                  return wrap(
                    <select id={id} className="input" value={String(v ?? '')} onChange={(e) => onChange(e.target.value || null)}>
                      <option value="">Intera provincia</option>
                      {COMUNI.map((c) => (
                        <option key={c.istat} value={c.istat}>
                          {c.nome}
                        </option>
                      ))}
                    </select>,
                  );
                case 'datetime':
                  return wrap(<input id={id} type="datetime-local" className="input" value={toLocal(v as string)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : undefined)} />);
                case 'checkbox':
                  return wrap(
                    <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-3 text-sm">
                      <input type="checkbox" className="h-4 w-4" checked={Boolean(v)} onChange={(e) => onChange(e.target.checked)} /> {f.label}
                    </label>,
                  );
                case 'list':
                  return wrap(<input id={id} className="input" value={Array.isArray(v) ? (v as string[]).join(', ') : ''} onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />);
                case 'url':
                  return wrap(<input id={id} type="url" className="input" value={String(v ?? '')} onChange={(e) => onChange(e.target.value || undefined)} placeholder="https://" />);
                default:
                  return wrap(<input id={id} className="input" value={String(v ?? '')} onChange={(e) => onChange(e.target.value)} />);
              }
            })}
            <div className="sm:col-span-2">
              <Field label="Stato di pubblicazione" htmlFor="f-status">
                <select id="f-status" className="input" value={String(editing.status)} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  <option value="bozza">Bozza</option>
                  <option value="in-moderazione">In moderazione</option>
                  <option value="pubblicato">Pubblicato</option>
                  <option value="archiviato">Archiviato</option>
                </select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" className="h-4 w-4" checked={Boolean(editing.demo)} onChange={(e) => setEditing({ ...editing, demo: e.target.checked })} /> Contenuto dimostrativo (mostra etichetta DEMO)
            </label>
            {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 sm:col-span-2">{err}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-outline" onClick={() => setEditing(null)}>
                Annulla
              </button>
              <button type="submit" className="btn-primary">
                Salva
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!del} onClose={() => setDel(null)} title="Eliminare l'elemento?">
        <p className="text-sm text-slate-600">“{String(get(del, titleKey))}” verrà eliminato definitivamente. L'operazione viene registrata nel registro attività.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-outline" onClick={() => setDel(null)}>
            Annulla
          </button>
          <button
            className="btn-danger"
            onClick={() => {
              (db[name] as unknown as { remove: (id: string) => void }).remove(String(del!.id));
              logAction(user!, 'eliminazione', name, String(del!.id), String(get(del, titleKey)));
              setDel(null);
            }}
          >
            Elimina
          </button>
        </div>
      </Modal>
    </div>
  );
}
