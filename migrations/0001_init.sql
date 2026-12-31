-- Sooda initial schema.
-- The Go backend owns all reads and writes. The browser never talks to this database directly.
-- Row Level Security is a second layer for Supabase's anon/authenticated roles.

create table if not exists public.waitlist (
  id bigserial primary key,
  email text not null,
  created_at timestamptz not null default now(),
  constraint waitlist_email_unique unique (email)
);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  market text not null check (market in ('option', 'stock', 'fund', 'commodity')),
  symbol text not null check (char_length(symbol) between 1 and 32),
  condition text not null check (condition in ('above', 'below')),
  threshold numeric(20, 4) not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists alerts_user_created_idx on public.alerts (user_id, created_at desc);

create table if not exists public.watchlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  market text not null check (market in ('option', 'stock', 'fund', 'commodity')),
  symbol text not null check (char_length(symbol) between 1 and 32),
  created_at timestamptz not null default now(),
  constraint watchlist_unique unique (user_id, market, symbol)
);

create table if not exists public.saved_filters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null check (char_length(name) between 1 and 120),
  market text check (market in ('option', 'stock', 'fund', 'commodity')),
  logic text not null default 'and' check (logic in ('and', 'or')),
  rules jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists saved_filters_user_created_idx on public.saved_filters (user_id, created_at desc);

alter table public.waitlist enable row level security;
alter table public.alerts enable row level security;
alter table public.watchlist_items enable row level security;
alter table public.saved_filters enable row level security;

do $$
declare
  tbl text;
begin
  -- The waitlist has no browser-facing policies. Only the backend connection can use it.
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.waitlist from anon, authenticated';
  end if;

  -- Ownership policies are added only where Supabase Auth (auth.uid()) exists.
  if exists (select 1 from pg_namespace where nspname = 'auth') then
    foreach tbl in array array['alerts', 'watchlist_items', 'saved_filters'] loop
      execute format('revoke all on table public.%I from anon', tbl);
      execute format('grant select, insert, update, delete on table public.%I to authenticated', tbl);
      execute format('drop policy if exists %I on public.%I', tbl || '_owner', tbl);
      execute format(
        'create policy %I on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
        tbl || '_owner', tbl
      );
    end loop;
  end if;
end $$;
