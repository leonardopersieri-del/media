-- TUSCIA CONNECT — schema iniziale per Supabase (PostgreSQL)
-- Applicare con: supabase db push  (oppure incollare nel SQL editor del progetto)
--
-- Modello: le tabelle di contenuto hanno colonne indicizzate (id, comune_istat, status)
-- e un campo payload JSONB con l'oggetto completo usato dal frontend (src/types.ts).
-- I dati personali dei segnalanti stanno SOLO in report_private.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profili e ruoli
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('cittadino', 'superadmin', 'redazione', 'eventi', 'attivita', 'segnalazioni');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  role public.app_role not null default 'cittadino',
  comune_preferito text,
  disabled boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.current_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid() and not disabled), 'cittadino'::public.app_role)
$$;

create or replace function public.has_role(roles public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select public.current_role() = any (roles) or public.current_role() = 'superadmin'
$$;

-- Crea il profilo alla registrazione
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
create policy "profilo: lettura propria o superadmin" on public.profiles for select
  using (id = auth.uid() or public.has_role(array['superadmin']::public.app_role[]));
create policy "profilo: modifica propria (senza ruolo)" on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles p where p.id = auth.uid()));
create policy "profilo: gestione superadmin" on public.profiles for update
  using (public.has_role(array['superadmin']::public.app_role[]));

-- ---------------------------------------------------------------------------
-- Tabelle di contenuto (stessa forma)
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['news', 'events', 'places', 'businesses', 'notices'] loop
    execute format($f$
      create table public.%1$I (
        id text primary key,
        comune_istat text,
        status text not null default 'bozza',
        payload jsonb not null,
        updated_at timestamptz not null default now()
      );
      create index on public.%1$I (comune_istat);
      create index on public.%1$I (status);
      alter table public.%1$I enable row level security;
      create policy "pubblicati leggibili da tutti" on public.%1$I for select using (status = 'pubblicato');
    $f$, t);
  end loop;
end $$;

-- Lettura/scrittura staff per ambito
create policy "staff legge" on public.news for select using (public.has_role(array['redazione']::public.app_role[]));
create policy "staff scrive" on public.news for all using (public.has_role(array['redazione']::public.app_role[])) with check (public.has_role(array['redazione']::public.app_role[]));
create policy "staff legge" on public.notices for select using (public.has_role(array['redazione']::public.app_role[]));
create policy "staff scrive" on public.notices for all using (public.has_role(array['redazione']::public.app_role[])) with check (public.has_role(array['redazione']::public.app_role[]));
create policy "staff legge" on public.places for select using (public.has_role(array['redazione']::public.app_role[]));
create policy "staff scrive" on public.places for all using (public.has_role(array['redazione']::public.app_role[])) with check (public.has_role(array['redazione']::public.app_role[]));
create policy "staff legge" on public.events for select using (public.has_role(array['eventi', 'redazione']::public.app_role[]));
create policy "staff scrive" on public.events for all using (public.has_role(array['eventi', 'redazione']::public.app_role[])) with check (public.has_role(array['eventi', 'redazione']::public.app_role[]));
create policy "staff legge" on public.businesses for select using (public.has_role(array['attivita']::public.app_role[]));
create policy "staff scrive" on public.businesses for all using (public.has_role(array['attivita']::public.app_role[])) with check (public.has_role(array['attivita']::public.app_role[]));

-- ---------------------------------------------------------------------------
-- Segnalazioni: parte pubblica senza dati personali + parte riservata
-- ---------------------------------------------------------------------------
create table public.reports (
  id text primary key,
  comune_istat text,
  status text not null default 'ricevuta',
  payload jsonb not null,          -- NON contiene il blocco "reporter"
  created_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);
create index on public.reports (comune_istat);
alter table public.reports enable row level security;
create policy "segnalazioni pubbliche leggibili" on public.reports for select
  using ((payload ->> 'publicVisible')::boolean is true);
create policy "segnalante legge le proprie" on public.reports for select using (created_by = auth.uid());
create policy "chiunque può inviare (stato iniziale)" on public.reports for insert
  with check (status = 'ricevuta');
create policy "operatori gestiscono" on public.reports for all
  using (public.has_role(array['segnalazioni']::public.app_role[]))
  with check (public.has_role(array['segnalazioni']::public.app_role[]));

create table public.report_private (
  report_id text primary key references public.reports (id) on delete cascade,
  reporter jsonb not null,         -- { userId, contactEmail }
  created_by uuid default auth.uid()
);
alter table public.report_private enable row level security;
create policy "inserimento del segnalante" on public.report_private for insert with check (true);
create policy "lettura segnalante" on public.report_private for select using (created_by = auth.uid());
create policy "lettura operatori" on public.report_private for select
  using (public.has_role(array['segnalazioni']::public.app_role[]));

-- Anti-abuso: massimo 5 segnalazioni/ora per utente autenticato
create or replace function public.reports_rate_limit() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and (
    select count(*) from public.reports where created_by = auth.uid() and updated_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Troppe segnalazioni in poco tempo. Riprova più tardi.';
  end if;
  return new;
end $$;
create trigger reports_rate_limit before insert on public.reports for each row execute function public.reports_rate_limit();

-- ---------------------------------------------------------------------------
-- Notifiche, richieste attività, richieste privacy, registro attività
-- ---------------------------------------------------------------------------
create table public.notifications (
  id text primary key, comune_istat text, status text, payload jsonb not null, updated_at timestamptz default now()
);
alter table public.notifications enable row level security;
create policy "notifiche leggibili" on public.notifications for select using (true);
create policy "staff invia" on public.notifications for insert
  with check (public.has_role(array['redazione', 'segnalazioni', 'eventi']::public.app_role[]));

create table public.business_requests (
  id text primary key, comune_istat text, status text, payload jsonb not null, updated_at timestamptz default now()
);
alter table public.business_requests enable row level security;
create policy "chiunque invia" on public.business_requests for insert with check (status = 'in-attesa');
create policy "gestori leggono e decidono" on public.business_requests for all
  using (public.has_role(array['attivita']::public.app_role[]))
  with check (public.has_role(array['attivita']::public.app_role[]));

create table public.data_requests (
  id text primary key, comune_istat text, status text, payload jsonb not null,
  created_by uuid default auth.uid(), updated_at timestamptz default now()
);
alter table public.data_requests enable row level security;
create policy "utente invia e legge le proprie" on public.data_requests for all
  using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "superadmin gestisce" on public.data_requests for all
  using (public.has_role(array['superadmin']::public.app_role[]));

-- Registro append-only: nessuna policy di update/delete
create table public.audit_log (
  id text primary key, comune_istat text, status text, payload jsonb not null,
  actor uuid default auth.uid(), at timestamptz not null default now()
);
alter table public.audit_log enable row level security;
create policy "staff scrive voci" on public.audit_log for insert
  with check (public.current_role() <> 'cittadino');
create policy "superadmin legge" on public.audit_log for select
  using (public.has_role(array['superadmin']::public.app_role[]));

-- ---------------------------------------------------------------------------
-- Storage per le foto delle segnalazioni (privato; URL firmati per gli operatori)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('report-photos', 'report-photos', false)
  on conflict (id) do nothing;
create policy "upload foto segnalazioni" on storage.objects for insert
  with check (bucket_id = 'report-photos');
create policy "operatori leggono foto" on storage.objects for select
  using (bucket_id = 'report-photos' and public.has_role(array['segnalazioni']::public.app_role[]));
