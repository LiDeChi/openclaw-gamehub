-- OpenClaw Game Hub (MVP) schema

create extension if not exists pgcrypto;

-- Projects owned by a user
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  repo_url text not null,
  default_branch text not null default 'main',
  created_at timestamptz not null default now()
);

create index if not exists projects_owner_id_idx on public.projects(owner_id);

-- Workers are created by an owner; worker authenticates via a bearer token whose SHA-256 hash is stored here.
create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  token_hash text not null unique,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists workers_owner_id_idx on public.workers(owner_id);

-- Tasks belong to a project and are executed by workers.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued',
  claimed_by_worker_id uuid references public.workers(id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists tasks_project_id_idx on public.tasks(project_id);
create index if not exists tasks_status_created_at_idx on public.tasks(status, created_at);

-- Task runs store execution result and logs.
create table if not exists public.task_runs (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  worker_id uuid not null references public.workers(id) on delete cascade,
  status text not null,
  log_text text not null default '',
  started_at timestamptz,
  finished_at timestamptz
);

create index if not exists task_runs_task_id_idx on public.task_runs(task_id);

-- Artifacts are uploaded to R2 and exposed via a public URL.
create table if not exists public.artifacts (
  id uuid primary key default gen_random_uuid(),
  task_run_id uuid not null references public.task_runs(id) on delete cascade,
  kind text not null,
  r2_key text not null,
  public_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists artifacts_task_run_id_idx on public.artifacts(task_run_id);
