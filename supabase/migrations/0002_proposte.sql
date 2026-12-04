-- TUSCIA CONNECT — proposte pubbliche di eventi e contenuti importati
-- I contatti di chi propone un evento NON stanno nel payload pubblico dell'evento:
-- sono salvati in submission_private, leggibile solo dallo staff.

alter table public.events add column if not exists created_by uuid default auth.uid();

-- Chiunque può proporre un evento, ma solo in stato "in-moderazione" (mai pubblicato direttamente).
create policy "proposta pubblica" on public.events for insert
  with check (status = 'in-moderazione' and (payload ->> 'status') = 'in-moderazione' and payload -> 'submission' ->> 'channel' = 'modulo');

-- Anti-abuso: 5 proposte/ora per utente autenticato, 60/ora in totale dagli utenti anonimi.
create or replace function public.events_proposal_rate_limit() returns trigger language plpgsql as $$
begin
  if new.status <> 'in-moderazione' or public.current_role() <> 'cittadino' then
    return new;
  end if;
  if auth.uid() is not null and (
    select count(*) from public.events where created_by = auth.uid() and updated_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Troppe proposte in poco tempo. Riprova più tardi.';
  end if;
  if auth.uid() is null and (
    select count(*) from public.events where created_by is null and status = 'in-moderazione' and updated_at > now() - interval '1 hour'
  ) >= 60 then
    raise exception 'Servizio momentaneamente sovraccarico. Riprova più tardi.';
  end if;
  return new;
end $$;
create trigger events_proposal_rate_limit before insert on public.events for each row execute function public.events_proposal_rate_limit();

create table public.submission_private (
  entity text not null,            -- 'events' | 'news'
  item_id text not null,
  contact jsonb not null,          -- { contactName, contactEmail }
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (entity, item_id)
);
alter table public.submission_private enable row level security;
create policy "inserimento del proponente" on public.submission_private for insert with check (true);
create policy "lettura staff" on public.submission_private for select
  using (public.has_role(array['eventi', 'redazione']::public.app_role[]));
create policy "cancellazione staff" on public.submission_private for delete
  using (public.has_role(array['eventi', 'redazione']::public.app_role[]));
