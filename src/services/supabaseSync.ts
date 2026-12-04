/**
 * Adattatore Supabase (attivo solo se configurato).
 * Schema e policy RLS: supabase/migrations/0001_schema.sql
 * Le tabelle di contenuto hanno colonne indicizzate (id, comune_istat, status) + payload JSONB.
 * I dati del segnalante sono salvati in una tabella separata (report_private) leggibile
 * solo dal segnalante stesso e dagli operatori autorizzati.
 */
import { features, env } from '@/config/env';
import { db, setRemoteWriter, type CollectionName } from './store';
import type { SupabaseClient } from '@supabase/supabase-js';

const TABLES: Partial<Record<CollectionName, string>> = {
  news: 'news',
  events: 'events',
  places: 'places',
  businesses: 'businesses',
  notices: 'notices',
  reports: 'reports',
  notifications: 'notifications',
  audit: 'audit_log',
  businessRequests: 'business_requests',
  dataRequests: 'data_requests',
};

let client: SupabaseClient | null = null;
export async function getSupabase() {
  if (!features.supabase) return null;
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(env.supabaseUrl, env.supabaseAnonKey);
  }
  return client;
}

type Row = { id: string; comune_istat?: string | null; status?: string; payload: unknown };

export async function initSupabaseSync() {
  const sb = await getSupabase();
  if (!sb) return { active: false as const };

  setRemoteWriter({
    async upsert(name, item) {
      const table = TABLES[name];
      if (!table) return;
      const anyItem = item as Record<string, unknown>;
      let payload: Record<string, unknown> = { ...anyItem };
      if (name === 'reports') {
        const { reporter, ...rest } = payload;
        payload = rest;
        await sb.from('report_private').upsert({ report_id: item.id, reporter });
      }
      // Contatti di chi propone un evento: tabella riservata allo staff, mai nel payload pubblico.
      const sub = payload.submission as { contactName?: string; contactEmail?: string } | undefined;
      if (sub && (sub.contactName || sub.contactEmail)) {
        const { contactName, contactEmail, ...publicSub } = sub;
        payload = { ...payload, submission: publicSub };
        await sb.from('submission_private').upsert({ entity: name, item_id: item.id, contact: { contactName, contactEmail } });
      }
      const row: Row = {
        id: item.id,
        comune_istat: (anyItem.comuneIstat as string | null) ?? null,
        status: anyItem.status as string | undefined,
        payload,
      };
      const { error } = await sb.from(table).upsert(row);
      if (error) throw error;
    },
    async remove(name, id) {
      const table = TABLES[name];
      if (!table) return;
      const { error } = await sb.from(table).delete().eq('id', id);
      if (error) throw error;
    },
  });

  const loaded: string[] = [];
  await Promise.all(
    (Object.keys(TABLES) as CollectionName[]).map(async (name) => {
      const { data, error } = await sb.from(TABLES[name]!).select('payload');
      if (error) {
        console.warn(`Supabase: impossibile leggere ${name}`, error.message);
        return;
      }
      if (data && data.length) {
        (db[name] as { replaceAll: (x: unknown[]) => void }).replaceAll(data.map((r) => (r as Row).payload));
        loaded.push(name);
      }
    }),
  );
  // Per lo staff: riaggancia i contatti dei proponenti (la RLS li nega a tutti gli altri).
  const { data: contacts } = await sb.from('submission_private').select('entity, item_id, contact');
  const byId = new Map(((contacts ?? []) as { entity: string; item_id: string; contact: Record<string, string> }[]).filter((c) => c.entity === 'events').map((c) => [c.item_id, c.contact]));
  if (byId.size) db.events.replaceAll(db.events.all().map((x) => (x.submission && byId.has(x.id) ? { ...x, submission: { ...x.submission, ...byId.get(x.id) } } : x)));
  return { active: true as const, loaded };
}
