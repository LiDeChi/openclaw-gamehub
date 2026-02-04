-- OpenClaw Game Hub (MVP) RLS policies

-- Enable RLS
alter table public.projects enable row level security;
alter table public.workers enable row level security;
alter table public.tasks enable row level security;
alter table public.task_runs enable row level security;
alter table public.artifacts enable row level security;

-- Projects: owner can read/write
create policy if not exists projects_select_own
on public.projects for select
using (auth.uid() = owner_id);

create policy if not exists projects_insert_own
on public.projects for insert
with check (auth.uid() = owner_id);

create policy if not exists projects_update_own
on public.projects for update
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

create policy if not exists projects_delete_own
on public.projects for delete
using (auth.uid() = owner_id);

-- Workers: owner can read/write
create policy if not exists workers_select_own
on public.workers for select
using (auth.uid() = owner_id);

create policy if not exists workers_insert_own
on public.workers for insert
with check (auth.uid() = owner_id);

create policy if not exists workers_update_own
on public.workers for update
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

create policy if not exists workers_delete_own
on public.workers for delete
using (auth.uid() = owner_id);

-- Tasks: owners can see tasks for their projects
create policy if not exists tasks_select_own_projects
on public.tasks for select
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
);

create policy if not exists tasks_insert_own_projects
on public.tasks for insert
with check (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
  and auth.uid() = created_by
);

create policy if not exists tasks_update_own_projects
on public.tasks for update
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
);

create policy if not exists tasks_delete_own_projects
on public.tasks for delete
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
);

-- Task runs: visible if parent task belongs to own projects
create policy if not exists task_runs_select_own
on public.task_runs for select
using (
  exists (
    select 1
    from public.tasks t
    join public.projects p on p.id = t.project_id
    where t.id = task_id
      and p.owner_id = auth.uid()
  )
);

create policy if not exists task_runs_insert_own
on public.task_runs for insert
with check (
  exists (
    select 1
    from public.tasks t
    join public.projects p on p.id = t.project_id
    where t.id = task_id
      and p.owner_id = auth.uid()
  )
);

create policy if not exists task_runs_update_own
on public.task_runs for update
using (
  exists (
    select 1
    from public.tasks t
    join public.projects p on p.id = t.project_id
    where t.id = task_id
      and p.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.tasks t
    join public.projects p on p.id = t.project_id
    where t.id = task_id
      and p.owner_id = auth.uid()
  )
);

-- Artifacts: visible if parent run belongs to own project
create policy if not exists artifacts_select_own
on public.artifacts for select
using (
  exists (
    select 1
    from public.task_runs r
    join public.tasks t on t.id = r.task_id
    join public.projects p on p.id = t.project_id
    where r.id = task_run_id
      and p.owner_id = auth.uid()
  )
);

create policy if not exists artifacts_insert_own
on public.artifacts for insert
with check (
  exists (
    select 1
    from public.task_runs r
    join public.tasks t on t.id = r.task_id
    join public.projects p on p.id = t.project_id
    where r.id = task_run_id
      and p.owner_id = auth.uid()
  )
);

create policy if not exists artifacts_update_own
on public.artifacts for update
using (
  exists (
    select 1
    from public.task_runs r
    join public.tasks t on t.id = r.task_id
    join public.projects p on p.id = t.project_id
    where r.id = task_run_id
      and p.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.task_runs r
    join public.tasks t on t.id = r.task_id
    join public.projects p on p.id = t.project_id
    where r.id = task_run_id
      and p.owner_id = auth.uid()
  )
);

-- (MVP) No delete policies for task_runs/artifacts.
