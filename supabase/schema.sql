-- =====================================================================
--  Secret Santa – BTS NDRC 2026 · Schéma Supabase
--  À exécuter UNE fois dans Supabase > SQL Editor > New query > Run.
--  Le script est idempotent : on peut le relancer sans casser les données.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.participants (
  id                 smallint primary key,
  name               text        not null unique,
  role               text        not null check (role in ('prof', 'eleve')),
  code_hash          text,                    -- HMAC-SHA256 du code (jamais le code en clair)
  code_generated_at  timestamptz,
  viewed_at          timestamptz,             -- 1re consultation du résultat
  failed_attempts    integer     not null default 0,
  locked_until       timestamptz
);

-- Connexion par e-mail (ajout idempotent : fonctionne aussi sur une base déjà créée)
alter table public.participants add column if not exists email          text;
alter table public.participants add column if not exists otp_hash       text;        -- code reçu par mail (empreinte)
alter table public.participants add column if not exists otp_expires_at timestamptz;
alter table public.participants add column if not exists otp_sent_at    timestamptz;
alter table public.participants add column if not exists session_epoch  timestamptz not null default now();
alter table public.participants add column if not exists otp_email      text;        -- adresse en attente de validation
-- Une même adresse ne peut pas être associée à deux prénoms.
create unique index if not exists participants_email_unique on public.participants (email);

create table if not exists public.assignments (
  giver_id     smallint primary key references public.participants(id) on delete cascade,
  receiver_id  smallint not null unique references public.participants(id) on delete cascade,
  created_at   timestamptz not null default now(),
  constraint no_self_gift check (giver_id <> receiver_id)
);

create table if not exists public.settings (
  id                     boolean primary key default true check (id), -- une seule ligne
  budget_eur             numeric(6,2) not null default 10 check (budget_eur > 0),
  exchange_at            timestamptz  not null default '2026-12-18 10:00:00+01',
  draw_done_at           timestamptz,
  admin_failed_attempts  integer      not null default 0,
  admin_locked_until     timestamptz
);

insert into public.settings (id) values (true) on conflict (id) do nothing;

insert into public.participants (id, name, role) values
  (1, 'Mathilde', 'prof'),
  (2, 'Océane',   'prof'),
  (3, 'Claire',   'prof'),
  (4, 'Max',      'eleve'),
  (5, 'Clém',     'eleve'),
  (6, 'Assou',    'eleve')
on conflict (id) do nothing;

-- ---------- Sécurité : aucune lecture possible depuis le navigateur ----
-- RLS activé SANS aucune policy => les clés "anon"/"publishable" ne voient rien.
-- Seul le serveur Next.js (clé secrète / service_role) accède aux données.

alter table public.participants enable row level security;
alter table public.assignments  enable row level security;
alter table public.settings     enable row level security;

revoke all on public.participants, public.assignments, public.settings from anon, authenticated;

-- ---------- Tirage atomique (une seule fois) ---------------------------

create or replace function public.save_draw(pairs jsonb)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  already timestamptz;
  done_at timestamptz := now();
begin
  -- Verrou sur la ligne de réglages : deux tirages simultanés sont impossibles.
  select draw_done_at into already from settings where id for update;
  if already is not null then
    raise exception 'DRAW_ALREADY_DONE';
  end if;

  insert into assignments (giver_id, receiver_id)
  select (p->>'giver')::smallint, (p->>'receiver')::smallint
  from jsonb_array_elements(pairs) as p;

  -- Garde-fous : tout le monde offre et reçoit, et toujours prof <-> élève.
  if (select count(*) from assignments) <> (select count(*) from participants) then
    raise exception 'INCOMPLETE_DRAW';
  end if;

  if exists (
    select 1
    from assignments a
    join participants g on g.id = a.giver_id
    join participants r on r.id = a.receiver_id
    where g.role = r.role
  ) then
    raise exception 'INVALID_DRAW';
  end if;

  update settings set draw_done_at = done_at where id;
  return done_at;
end;
$$;

create or replace function public.reset_draw()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform 1 from settings where id for update;
  delete from assignments where true;
  update participants set viewed_at = null where true;
  update settings set draw_done_at = null where id;
end;
$$;

revoke execute on function public.save_draw(jsonb) from public, anon, authenticated;
revoke execute on function public.reset_draw()     from public, anon, authenticated;
grant  execute on function public.save_draw(jsonb) to service_role;
grant  execute on function public.reset_draw()     to service_role;
