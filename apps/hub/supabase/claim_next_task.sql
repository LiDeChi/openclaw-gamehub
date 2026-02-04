-- Atomic task claim helper for the Hub server.
-- Call using the service role key from server-side code.

create or replace function public.claim_next_task(p_owner_id uuid, p_worker_id uuid)
returns public.tasks
language plpgsql
as $$
declare
  claimed public.tasks;
begin
  with next_task as (
    select t.id
    from public.tasks t
    join public.projects p on p.id = t.project_id
    where p.owner_id = p_owner_id
      and t.status = 'queued'
    order by t.created_at asc
    limit 1
    for update skip locked
  )
  update public.tasks t
  set status = 'claimed',
      claimed_by_worker_id = p_worker_id,
      claimed_at = now()
  where t.id in (select id from next_task)
  returning t.* into claimed;

  return claimed;
end;
$$;
