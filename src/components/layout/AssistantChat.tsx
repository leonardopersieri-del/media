import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, Info, Loader2, Send, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import { activeProvider, ask, SUGGESTIONS } from '@/services/assistant';
import { comuneName } from '@/data/comuni';
import { cx, uid } from '@/lib/util';

export function AssistantChat({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { comune, assistantHistory: history, setAssistantHistory } = useApp();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [history.length, busy]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    const userMsg = { id: uid('msg'), role: 'user' as const, text: t, at: new Date().toISOString() };
    setAssistantHistory((h) => [...h, userMsg]);
    setQ('');
    setBusy(true);
    try {
      const reply = await ask([...history, userMsg], t, { comuneIstat: comune, now: new Date().toISOString() });
      setAssistantHistory((h) => [...h, reply]);
    } catch (e) {
      setAssistantHistory((h) => [
        ...h,
        { id: uid('msg'), role: 'assistant', text: `Si è verificato un errore: ${(e as Error).message}. Riprova più tardi.`, at: new Date().toISOString() },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cx('flex items-start gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] leading-snug text-slate-600', compact && 'py-2')}>
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-elettrico-600" />
        <p>
          <strong>{activeProvider.label}.</strong> Risposte basate sui contenuti della piattaforma{comune ? `, contestualizzate a ${comuneName(comune)}` : ''}. Se un'informazione non è disponibile, l'assistente lo dichiara.{' '}
          <Link to="/integrazioni" onClick={onNavigate} className="font-semibold text-elettrico-700 underline">
            Dettagli
          </Link>
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
        {history.length === 0 && (
          <div className="animate-fade-up">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-notte-700 to-elettrico-500 text-white">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display font-bold">Ciao, sono Tuscia AI</p>
                <p className="text-sm text-slate-600">Chiedimi di luoghi, eventi, attività e servizi della provincia.</p>
              </div>
            </div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Prova a chiedere</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.slice(0, compact ? 5 : 8).map((s) => (
                <button key={s} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm hover:border-elettrico-300 hover:bg-elettrico-50" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {history.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-notte-900 px-4 py-2.5 text-sm text-white">{m.text}</p>
            </div>
          ) : (
            <div key={m.id} className="flex gap-2.5 animate-fade-up">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-elettrico-50 text-elettrico-700">
                <Bot className="h-4 w-4" />
              </span>
              <div className="min-w-0 max-w-[88%]">
                <div className="rounded-2xl rounded-tl-md bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-slate-200">
                  <p className="whitespace-pre-line leading-relaxed">{m.text}</p>
                  {!!m.links?.length && (
                    <ul className="mt-2.5 space-y-1.5">
                      {m.links.map((l) => (
                        <li key={l.to + l.label}>
                          {l.external ? (
                            <a href={l.to} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 font-medium text-notte-800 hover:bg-elettrico-50">
                              <span className="min-w-0 flex-1 truncate">{l.label}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            </a>
                          ) : (
                            <Link to={l.to} onClick={onNavigate} className="group flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 font-medium text-notte-800 hover:bg-elettrico-50">
                              <span className="min-w-0 flex-1 truncate">{l.label}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {m.notes?.map((n) => (
                  <p key={n} className="mt-1.5 flex items-start gap-1 text-[11px] text-terracotta-700">
                    <Info className="mt-0.5 h-3 w-3 shrink-0" /> {n}
                  </p>
                ))}
              </div>
            </div>
          ),
        )}
        {busy && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Tuscia AI sta cercando…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send(q);
        }}
      >
        {history.length > 0 && (
          <button type="button" className="btn-ghost h-11 w-11 shrink-0 p-0" aria-label="Nuova conversazione" onClick={() => setAssistantHistory(() => [])}>
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        <input className="input h-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Scrivi una domanda…" aria-label="Domanda per Tuscia AI" maxLength={500} />
        <button type="submit" className="btn-accent h-11 w-11 shrink-0 p-0" aria-label="Invia" disabled={!q.trim() || busy}>
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
