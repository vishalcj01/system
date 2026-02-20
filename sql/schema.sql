create extension if not exists pgcrypto;

create table if not exists system_controls (
  id uuid primary key default gen_random_uuid(),
  emergency_stop boolean not null default false,
  paused boolean not null default false,
  max_retry_count integer not null default 5,
  base_backoff_seconds integer not null default 30,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
insert into system_controls (id) select gen_random_uuid() where not exists (select 1 from system_controls);

create table if not exists proposals (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  title text not null,
  objective text not null,
  proposer_agent text not null check (proposer_agent in ('Minion','Sage','Scout','Quill','Xalt','Hector')),
  stage text not null default 'proposal' check (stage in ('proposal','approval','mission','execution','evaluation','learning','completed','rejected','quarantined')),
  status text not null default 'pending' check (status in ('pending','in_progress','approved','rejected','completed','quarantined')),
  retry_count integer not null default 0,
  next_retry_at timestamptz,
  quarantine_reason text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists missions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  mission_order integer not null,
  assigned_agent text not null check (assigned_agent in ('Scout','Quill','Xalt','Hector')),
  mission_type text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending','running','done','failed')),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (proposal_id, mission_order)
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid references proposals(id) on delete set null,
  mission_id uuid references missions(id) on delete set null,
  event_type text not null,
  actor_agent text not null,
  stage text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists decisions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  decider_agent text not null,
  decision text not null,
  policy_name text not null,
  reason text not null,
  retry_snapshot integer not null default 0,
  regression_penalty numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists memories (
  id uuid primary key default gen_random_uuid(),
  memory_key text not null unique,
  pattern text not null,
  success_count integer not null default 0,
  failure_count integer not null default 0,
  retry_burden integer not null default 0,
  score numeric(10,2) not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists policy_metrics (
  id uuid primary key default gen_random_uuid(),
  policy_name text not null,
  metric_date date not null default current_date,
  approvals integer not null default 0,
  rejections integer not null default 0,
  retries integer not null default 0,
  quarantined integer not null default 0,
  avg_retries numeric(10,2) not null default 0,
  updated_at timestamptz not null default now(),
  unique(policy_name, metric_date)
);

create table if not exists system_health (
  id uuid primary key default gen_random_uuid(),
  worker_id text not null,
  component text not null,
  status text not null check (status in ('ok','warn','critical')),
  detail text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists worker_locks (
  lock_key text primary key,
  owner_worker_id text not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
