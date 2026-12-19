-- TokenWise schema (Neon Postgres). Apply with: npm run db:migrate
-- Idempotent: safe to run more than once.

create table if not exists reports (
  slug        text primary key,
  created_at  timestamptz not null default now(),
  workload    jsonb not null,
  analysis    jsonb not null
);

-- Private lead data. Never joined into public report responses.
create table if not exists leads (
  id            text primary key,
  report_slug   text not null references reports(slug),
  kind          text not null check (kind in ('report', 'price_alert')),
  email         text not null,
  company       text,
  role          text,
  spend_band    text,
  ip_hash       text not null,
  email_status  text not null default 'pending',
  created_at    timestamptz not null default now()
);
create index if not exists leads_report_slug_idx on leads (report_slug);

create table if not exists rate_limits (
  key           text not null,
  window_start  bigint not null,
  count         integer not null,
  primary key (key, window_start)
);

-- One row per UTC day. committed_usd = settled spend + open reservations.
create table if not exists llm_budget (
  day            date primary key,
  committed_usd  numeric(12, 6) not null default 0
);
