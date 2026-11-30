-- Mirssad family budget — Supabase schema (ready to apply once the project is restored)

create extension if not exists pgcrypto;

create table if not exists public.app_settings (
  id smallint primary key default 1 check (id = 1),
  session_secret text not null,
  push_keys jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.fund_settings (
  id smallint primary key default 1 check (id = 1),
  goal numeric(12, 2) not null check (goal between 1 and 700000),
  monthly_target numeric(12, 2) not null check (monthly_target between 1 and 700000),
  collected_base numeric(12, 2) not null default 0 check (collected_base between 0 and 700000),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  member_id text not null,
  type text not null check (type in ('expense', 'income')),
  amount numeric(12, 2) not null check (amount between 1 and 700000),
  date date not null,
  note_ar text not null default '',
  note_en text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists transactions_date_idx on public.transactions (date desc, created_at desc);

create table if not exists public.family_flow (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contribution', 'withdrawal')),
  destination text not null check (destination in ('fund', 'monthly')),
  member_id text not null,
  amount numeric(12, 2) not null check (amount between 1 and 700000),
  date date not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists family_flow_date_idx on public.family_flow (date desc, created_at desc);

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  keys jsonb not null,
  member_id text not null,
  lang text not null default 'ar' check (lang in ('ar', 'en')),
  created_at timestamptz not null default now()
);

insert into public.app_settings (id, session_secret)
values (1, encode(gen_random_bytes(32), 'hex'))
on conflict (id) do nothing;

insert into public.fund_settings (id, goal, monthly_target, collected_base)
values (1, 450000, 22000, 0)
on conflict (id) do nothing;

alter table public.app_settings enable row level security;
alter table public.fund_settings enable row level security;
alter table public.transactions enable row level security;
alter table public.family_flow enable row level security;
alter table public.push_subscriptions enable row level security;

-- No policies for anon/authenticated: only the server-side service role key can read/write.

alter publication supabase_realtime add table public.transactions;
alter publication supabase_realtime add table public.family_flow;
alter publication supabase_realtime add table public.fund_settings;
