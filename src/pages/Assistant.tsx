import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bot } from 'lucide-react';
import { AssistantChat } from '@/components/layout/AssistantChat';
import { useApp } from '@/state/AppContext';
import { ask } from '@/services/assistant';
import { uid } from '@/lib/util';

export default function Assistant() {
  const [params, setParams] = useSearchParams();
  const { comune, setAssistantHistory } = useApp();
  const done = useRef(false);
  // Domanda passata via URL (es. dalla homepage)
  useEffect(() => {
    const q = params.get('q');
    if (!q || done.current) return;
    done.current = true;
    setParams({}, { replace: true });
    const userMsg = { id: uid('msg'), role: 'user' as const, text: q, at: new Date().toISOString() };
    setAssistantHistory((h) => [...h, userMsg]);
    void ask([userMsg], q, { comuneIstat: comune, now: new Date().toISOString() }).then((r) => setAssistantHistory((h) => [...h, r]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="container-tc max-w-3xl py-4 sm:py-8">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-notte-800 to-elettrico-500 text-white">
          <Bot className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold">Tuscia AI</h1>
          <p className="text-sm text-slate-600">L'assistente virtuale della provincia. Risponde in italiano, con collegamenti alle pagine pertinenti.</p>
        </div>
      </div>
      <div className="card h-[calc(100dvh-15rem)] min-h-[420px] overflow-hidden lg:h-[calc(100dvh-18rem)]">
        <AssistantChat />
      </div>
    </div>
  );
}
