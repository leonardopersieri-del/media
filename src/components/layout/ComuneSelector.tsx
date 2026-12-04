import { useMemo, useState } from 'react';
import { Check, ChevronDown, MapPin, Search } from 'lucide-react';
import { COMUNI, FEATURED_COMUNI, getComune } from '@/data/comuni';
import { useApp } from '@/state/AppContext';
import { Modal } from '@/components/ui';
import { cx, normalize } from '@/lib/util';

export function ComuneSelector({ variant = 'header' }: { variant?: 'header' | 'hero' | 'block' }) {
  const { comune, setComune } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const list = useMemo(() => COMUNI.filter((c) => normalize(c.nome).includes(normalize(q))), [q]);
  const current = getComune(comune);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cx(
          'inline-flex items-center gap-1.5 rounded-xl text-sm font-semibold transition',
          variant === 'header' && 'px-2.5 py-2 text-white/90 hover:bg-white/10',
          variant === 'hero' && 'bg-white/10 px-3 py-2 text-white ring-1 ring-white/20 backdrop-blur hover:bg-white/20',
          variant === 'block' && 'btn-outline w-full justify-between',
        )}
        aria-haspopup="dialog"
        aria-label={`Comune selezionato: ${current?.nome ?? 'Tutta la provincia'}. Cambia Comune`}
      >
        <MapPin className="h-4 w-4 text-elettrico-300" aria-hidden />
        <span className="max-w-[9rem] truncate">{current?.nome ?? 'Tutta la provincia'}</span>
        <ChevronDown className="h-4 w-4 opacity-70" aria-hidden />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Scegli il tuo Comune">
        <p className="mb-3 text-sm text-slate-600">La selezione personalizza homepage, eventi, notizie, meteo e risposte dell'assistente. I 60 Comuni della provincia (dati ISTAT).</p>
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input autoFocus className="input pl-9" placeholder="Cerca un Comune…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca un Comune" />
        </div>
        {!q && (
          <div className="mb-3 flex flex-wrap gap-2">
            {FEATURED_COMUNI.map((id) => (
              <button
                key={id}
                className={comune === id ? 'chip-on' : 'chip-off'}
                onClick={() => {
                  setComune(id);
                  setOpen(false);
                }}
              >
                {getComune(id)?.nome}
              </button>
            ))}
          </div>
        )}
        <ul className="max-h-[45vh] divide-y divide-slate-100 overflow-y-auto rounded-xl ring-1 ring-slate-200">
          <li>
            <button
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold hover:bg-notte-50"
              onClick={() => {
                setComune(null);
                setOpen(false);
              }}
            >
              Tutta la provincia {!comune && <Check className="h-4 w-4 text-elettrico-600" />}
            </button>
          </li>
          {list.map((c) => (
            <li key={c.istat}>
              <button
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-notte-50"
                onClick={() => {
                  setComune(c.istat);
                  setOpen(false);
                  setQ('');
                }}
              >
                <span>
                  {c.nome} <span className="text-xs text-slate-400">· {c.cap[0]}</span>
                </span>
                {comune === c.istat && <Check className="h-4 w-4 text-elettrico-600" />}
              </button>
            </li>
          ))}
          {!list.length && <li className="px-4 py-6 text-center text-sm text-slate-500">Nessun Comune trovato.</li>}
        </ul>
      </Modal>
    </>
  );
}
