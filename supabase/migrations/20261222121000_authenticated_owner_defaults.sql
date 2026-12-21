-- Populate ownership from the authenticated JWT for browser inserts.
-- RLS WITH CHECK policies remain the authorization boundary.
alter table public.user_preferences alter column user_id set default auth.uid();
alter table public.subjects alter column user_id set default auth.uid();
alter table public.tasks alter column user_id set default auth.uid();
alter table public.study_sessions alter column user_id set default auth.uid();
alter table public.notes alter column user_id set default auth.uid();
alter table public.goals alter column user_id set default auth.uid();
alter table public.pomodoro_sessions alter column user_id set default auth.uid();
alter table public.notifications alter column user_id set default auth.uid();
alter table public.chat_sessions alter column user_id set default auth.uid();
alter table public.chat_messages alter column user_id set default auth.uid();
