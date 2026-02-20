-- VoxYZ Agent World schema for Supabase/PostgreSQL
create extension if not exists pgcrypto;

create table if not exists system_controls (
  id uuid primary key default gen_random_uuid(),
  emergency_stop boolean not null default false,
  paused boolean not null default false,
  max_retry_count integer not null default 5,
  base_backoff_seconds integer not null default 30,
  proposal_ttl_minutes integer not null default 120,
  quarantine_after_minutes integer not null default 720,
  updated_by text not null default 'system',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

insert into system_controls (id, updated_by)
select gen_random_uuid(), 'bootstrap'
where not exists (select 1 from system_controls);

create table if not exists proposals (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  title text not null,
  objective text not null,
  proposer_agent text not null check (proposer_agent in ('Sage','Hector','Scout','Quill','Xalt','Minion')),
  stage text not null default 'proposal' check (stage in ('proposal','approval','mission','execution','evaluation','learning','quarantined','completed','rejected')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','in_progress','failed','completed','quarantined')),
  retry_count integer not null default 0,
  next_retry_at timestamptz,
  last_error text,
  quarantine_reason text,
  approved_by text,
  approved_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_proposals_stage_status on proposals(stage, status);
create index if not exists idx_proposals_next_retry on proposals(next_retry_at);

create table if not exists decisions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  decider_agent text not null check (decider_agent in ('Minion','Sage','Hector')),
  decision text not null check (decision in ('approved','rejected','retry','quarantined')),
  policy_name text not null,
  reason text not null,
  retry_snapshot integer not null default 0,
  regression_penalty numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists missions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  mission_order integer not null,
  assigned_agent text not null check (assigned_agent in ('Scout','Quill','Xalt','Hector')),
  mission_type text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending','running','done','failed','skipped')),
  retry_count integer not null default 0,
  next_retry_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(proposal_id, mission_order)
);

create index if not exists idx_missions_status on missions(status, next_retry_at);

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

create table if not exists memories (
  id uuid primary key default gen_random_uuid(),
  memory_key text not null unique,
  pattern text not null,
  success_count integer not null default 0,
  failure_count integer not null default 0,
  retry_burden integer not null default 0,
  score numeric(10,2) not null default 0,
  last_observed_at timestamptz,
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_proposals_updated_at on proposals;
create trigger trg_proposals_updated_at before update on proposals
for each row execute procedure set_updated_at();

drop trigger if exists trg_missions_updated_at on missions;
create trigger trg_missions_updated_at before update on missions
for each row execute procedure set_updated_at();

drop trigger if exists trg_memories_updated_at on memories;
create trigger trg_memories_updated_at before update on memories
for each row execute procedure set_updated_at();

drop trigger if exists trg_system_controls_updated_at on system_controls;
create trigger trg_system_controls_updated_at before update on system_controls
for each row execute procedure set_updated_at();
