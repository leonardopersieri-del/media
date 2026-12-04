import { features } from '@/config/env';
import { localProvider } from './localProvider';
import { remoteProvider } from './remoteProvider';
import type { AssistantContext, AssistantMessage } from './types';
import { uid } from '@/lib/util';

export * from './types';

export const activeProvider = features.remoteAssistant ? remoteProvider : localProvider;

export async function ask(history: AssistantMessage[], question: string, ctx: AssistantContext): Promise<AssistantMessage> {
  const base = { id: uid('msg'), role: 'assistant' as const, at: new Date().toISOString() };
  try {
    const r = await activeProvider.answer(history, question, ctx);
    return { ...base, ...r, provider: activeProvider.id };
  } catch (e) {
    if (activeProvider.id === 'remote') {
      // Fallback trasparente sul motore locale
      const r = await localProvider.answer(history, question, ctx);
      return { ...base, ...r, provider: 'local', notes: [...(r.notes ?? []), `Servizio AI remoto non raggiungibile (${(e as Error).message}): risposta dal motore locale.`] };
    }
    throw e;
  }
}

export const SUGGESTIONS = [
  'Cosa posso visitare oggi a Viterbo?',
  'Quali eventi ci sono questo fine settimana?',
  'Dove posso mangiare a Bolsena?',
  'Quali musei sono aperti?',
  'Come raggiungo Tarquinia?',
  'Quali servizi offre il mio Comune?',
  'Quali manifestazioni sono previste nella provincia?',
  'Dove trovo informazioni sulla raccolta differenziata?',
];
