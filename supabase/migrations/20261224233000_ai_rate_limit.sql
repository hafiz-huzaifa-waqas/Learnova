create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.study_assistant_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

alter table private.study_assistant_rate_limits enable row level security;
revoke all on table private.study_assistant_rate_limits from public, anon, authenticated, service_role;

create or replace function public.consume_study_assistant_rate_limit()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_count integer;
begin
  if v_user_id is null then
    return false;
  end if;

  insert into private.study_assistant_rate_limits as rate_limit (
    user_id,
    window_started_at,
    request_count
  )
  values (v_user_id, v_now, 1)
  on conflict (user_id) do update
    set window_started_at = case
          when rate_limit.window_started_at <= v_now - interval '1 minute' then v_now
          else rate_limit.window_started_at
        end,
        request_count = case
          when rate_limit.window_started_at <= v_now - interval '1 minute' then 1
          else rate_limit.request_count + 1
        end
  returning request_count into v_count;

  return v_count <= 12;
end;
$function$;

revoke all on function public.consume_study_assistant_rate_limit() from public, anon, authenticated;
grant execute on function public.consume_study_assistant_rate_limit() to authenticated;
