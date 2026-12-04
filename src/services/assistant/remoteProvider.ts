/**
 * Provider remoto: inoltra la domanda a un endpoint server (es. Supabase Edge Function
 * supabase/functions/assistant) che interroga un modello AI. La chiave del modello resta
 * esclusivamente sul server. Al modello vengono passati SOLO i contenuti della piattaforma
 * pertinenti (grounding), con l'istruzione di non inventare.
 */
import { env } from '@/config/env';
import { comuneName } from '@/data/comuni';
import { buildIndex, detectComune, search } from './retrieval';
import type { AssistantProvider } from './types';

export const remoteProvider: AssistantProvider = {
  id: 'remote',
  label: 'Modello AI collegato tramite server',
  async answer(history, question, ctx) {
    const comune = detectComune(question) ?? ctx.comuneIstat;
    const grounding = search(buildIndex(), question, { comune, limit: 12 });
    const res = await fetch(env.assistantEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        history: history.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        context: { comune: comune ? comuneName(comune) : null, now: ctx.now },
        grounding,
      }),
    });
    if (!res.ok) throw new Error(`Assistente remoto: HTTP ${res.status}`);
    const data = (await res.json()) as { answer: string; sources?: { title: string; url: string }[] };
    return {
      text: data.answer,
      links: (data.sources ?? []).map((s) => ({ label: s.title, to: s.url, external: /^https?:/.test(s.url) })),
      notes: grounding.some((g) => g.demo) ? ['Il contesto fornito al modello include contenuti DEMO.'] : undefined,
    };
  },
};
