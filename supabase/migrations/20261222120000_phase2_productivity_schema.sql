-- Phase 2: authenticated student data and row-level security.
-- All timestamps are stored as timestamptz; clients render them in the profile timezone.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  program text not null default '',
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_study_duration integer not null default 25 check (preferred_study_duration between 1 and 180),
  preferred_break_duration integer not null default 5 check (preferred_break_duration between 1 and 90),
  long_break_duration integer not null default 15 check (long_break_duration between 1 and 120),
  daily_study_goal_minutes integer not null default 120 check (daily_study_goal_minutes > 0),
  timezone text not null default 'UTC',
  notification_preferences jsonb not null default '{"studyReminders":true,"deadlineAlerts":true,"weeklySummary":false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  description text,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, name)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  title text not null check (length(btrim(title)) between 1 and 200),
  description text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  unique (id, user_id)
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  title text not null check (length(btrim(title)) between 1 and 200),
  description text not null default '',
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_minutes integer generated always as (floor(extract(epoch from (end_at - start_at)) / 60)::integer) stored,
  session_type text not null default 'study' check (session_type in ('study', 'focus', 'short_break', 'long_break')),
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  unique (id, user_id)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  title text not null check (length(btrim(title)) between 1 and 200),
  content text not null default '',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  unique (id, user_id)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200),
  description text not null default '',
  period text not null check (period in ('daily', 'weekly', 'monthly', 'custom')),
  unit text not null default 'hours' check (length(btrim(unit)) between 1 and 40),
  target_value numeric(10,2) not null check (target_value > 0),
  current_value numeric(10,2) not null default 0 check (current_value >= 0),
  start_date date not null default current_date,
  end_date date not null,
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date),
  unique (id, user_id)
);

create table public.pomodoro_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  task_id uuid,
  mode text not null check (mode in ('focus', 'short_break', 'long_break')),
  planned_minutes integer not null check (planned_minutes between 1 and 180),
  actual_minutes integer not null check (actual_minutes between 0 and 180),
  started_at timestamptz not null,
  ended_at timestamptz,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete set null (task_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200),
  message text not null default '',
  notification_type text not null default 'general' check (notification_type in ('deadline', 'study_session', 'goal', 'productivity', 'general')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation' check (length(btrim(title)) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null check (length(content) between 1 and 30000),
  created_at timestamptz not null default now(),
  foreign key (session_id, user_id) references public.chat_sessions(id, user_id) on delete cascade
);

create index subjects_user_idx on public.subjects(user_id);
create index tasks_user_status_due_idx on public.tasks(user_id, status, due_at);
create index tasks_subject_idx on public.tasks(subject_id) where subject_id is not null;
create index study_sessions_user_start_idx on public.study_sessions(user_id, start_at);
create index study_sessions_subject_idx on public.study_sessions(subject_id) where subject_id is not null;
create index notes_user_updated_idx on public.notes(user_id, updated_at desc);
create index notes_subject_idx on public.notes(subject_id) where subject_id is not null;
create index goals_user_period_end_idx on public.goals(user_id, period, end_date);
create index pomodoro_user_started_idx on public.pomodoro_sessions(user_id, started_at desc);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index chat_sessions_user_updated_idx on public.chat_sessions(user_id, updated_at desc);
create index chat_messages_session_created_idx on public.chat_messages(session_id, created_at);

create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger preferences_set_updated_at before update on public.user_preferences for each row execute function public.set_updated_at();
create trigger subjects_set_updated_at before update on public.subjects for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create trigger study_sessions_set_updated_at before update on public.study_sessions for each row execute function public.set_updated_at();
create trigger notes_set_updated_at before update on public.notes for each row execute function public.set_updated_at();
create trigger goals_set_updated_at before update on public.goals for each row execute function public.set_updated_at();
create trigger chat_sessions_set_updated_at before update on public.chat_sessions for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, program)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'program', '')
  )
  on conflict (id) do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.subjects enable row level security;
alter table public.tasks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.notes enable row level security;
alter table public.goals enable row level security;
alter table public.pomodoro_sessions enable row level security;
alter table public.notifications enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

create policy profiles_owner_all on public.profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy preferences_owner_all on public.user_preferences for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy subjects_owner_all on public.subjects for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy tasks_owner_all on public.tasks for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy study_sessions_owner_all on public.study_sessions for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notes_owner_all on public.notes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy goals_owner_all on public.goals for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy pomodoro_sessions_owner_all on public.pomodoro_sessions for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_owner_all on public.notifications for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy chat_sessions_owner_all on public.chat_sessions for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy chat_messages_owner_all on public.chat_messages for all to authenticated
  using (
    user_id = (select auth.uid())
    and exists (select 1 from public.chat_sessions s where s.id = chat_messages.session_id and s.user_id = (select auth.uid()))
  )
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.chat_sessions s where s.id = chat_messages.session_id and s.user_id = (select auth.uid()))
  );

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.subjects to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.study_sessions to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select, insert, update, delete on public.goals to authenticated;
grant select, insert, update, delete on public.pomodoro_sessions to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.chat_sessions to authenticated;
grant select, insert, update, delete on public.chat_messages to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
