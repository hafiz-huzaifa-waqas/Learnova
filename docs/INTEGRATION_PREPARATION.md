# Frontend integration preparation (historical pre-Phase 2 review)

> This document records the initial frontend inspection and recommendations. The current Phase 2 implementation and verification status are documented in [PHASE2_BACKEND.md](./PHASE2_BACKEND.md).

This app is a static HTML, CSS, and vanilla JavaScript frontend. It currently loads local mock data and keeps edits in memory. There is no package manifest, build tool, authentication provider, Supabase client, or server API configured.

## Frontend data currently in use

- `user`: display name, initials, and academic program.
- `subjects`: subject names used by task and study session forms.
- `tasks`: title, description, subject, due date, priority, and pending/completed status.
- `sessions`: title, subject, detail, local date, start/end time, duration, and status.
- `notes`: title, subject, content, pinned flag, and update timestamp.
- `goals`: title, weekly/monthly period, unit, target/current values, deadline, and derived progress.
- `weeklyHours`: daily study totals used by the productivity chart.
- `chatSessions`: local conversation id, title, update timestamp, and ordered role/text messages.
- `timer`: focus and break durations plus an in-memory completed-focus count. A durable Pomodoro event record is not yet modeled in mock data.
- `notifications` and `preferences`: local in-app examples and switches.

## Recommended Supabase schema

Use UUID primary keys, `created_at`/`updated_at` timestamps, foreign keys, and indexes on owner/date/status fields. Put `user_id` on every user-owned record. Enable RLS and use `auth.uid()` for every user-facing read and write.

| Table | Suggested fields and relationships |
| --- | --- |
| `profiles` | `id` references `auth.users`, `full_name`, `avatar_url`, `program`, `timezone`, timestamps. |
| `user_preferences` | `user_id` unique, study/break defaults, daily target, notification JSON, timestamps. |
| `subjects` | `id`, `user_id`, name, description, color, timestamps; unique subject name per user if desired. |
| `tasks` | `id`, `user_id`, nullable `subject_id`, title, description, priority, status, nullable `due_at`, `completed_at`, timestamps. |
| `study_sessions` | `id`, `user_id`, nullable `subject_id`, title/detail, `start_at`, `end_at`, duration minutes, session type, status, timestamps. Store absolute `timestamptz` values and render in the profile timezone. |
| `notes` | `id`, `user_id`, nullable `subject_id`, title, content, `is_pinned`, timestamps. |
| `goals` | `id`, `user_id`, title, description, period/type, unit, numeric target/current values, start/end dates, status, timestamps. Calculate progress from stored values. |
| `pomodoro_sessions` | `id`, `user_id`, nullable `subject_id`/`task_id`, mode, planned and actual duration, start/end timestamps, completion status. This records completed focus and break blocks independently of current timer UI state. |
| `chat_sessions` | `id`, `user_id`, title, timestamps. |
| `chat_messages` | `id`, `session_id`, `user_id`, role, content, created timestamp; cascade with the owning chat session and verify both message and session ownership in RLS. |
| `notifications` | `id`, `user_id`, type, title/message, read timestamp, created timestamp. |

Use composite unique keys such as `(id, user_id)` on parent tables where needed, then composite foreign keys for subject/task references. This prevents linking one user's task to another user's subject even when RLS is enabled. Apply RLS policies for select/insert/update/delete on all owned tables. Chat message policies should check that the referenced `chat_sessions.user_id` equals `auth.uid()` as well as the message owner.

## Recommended service interfaces

Keep the current UI independent of Supabase by implementing services behind these operations:

```text
authService: getSession, signUp, signIn, signOut, requestPasswordReset
profileService: getProfile, updateProfile, getPreferences, updatePreferences
subjectService: list, create, update, remove
taskService: list(filters), create, update, setStatus, remove
studySessionService: list(range), create, update, setStatus, remove
noteService: list(filters), create, update, setPinned, remove
goalService: list, create, update, remove
pomodoroService: recordCompletedSession, list(range)
notificationService: list, markRead, markAllRead
chatService: listSessions, getMessages, createSession, renameSession, deleteSession, sendMessage
```

During the initial review, `StudyMateChatService.sendMessage({ message, data })` was a local preview adapter. It has since been replaced with a browser service that sends only the conversation ID and new message to the authenticated `study-assistant` Edge Function. See [PHASE3_AI_ASSISTANT.md](./PHASE3_AI_ASSISTANT.md) for the current integration and deployment instructions.

## OpenRouter backend (current Phase 3 design)

The Supabase Edge Function authenticates the user's Supabase access token, verifies ownership of the requested chat session, reads only relevant account data through the user's RLS-scoped client, and calls OpenRouter server-side. It is an educational assistant and website guide; it has no AI database-write tools and cannot modify student records. The API key and optional model are Edge Function secrets. The function validates request size and fields, applies a per-user rate limit, and returns safe errors for missing configuration, provider failures, and timeouts.

Suggested server-only variables:

```text
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # server only
OPENROUTER_API_KEY=          # server only
OPENROUTER_MODEL=            # server configuration
```

The frontend may use framework-prefixed Supabase URL/anon-key variables when a frontend build system is selected. Never expose the service-role or OpenRouter secret through a public variable. No database tables, backend routes, or service credentials were created as part of this review.

## Verification constraints

Syntax and headless interaction checks can run with the available Node runtime. Production build and real desktop/tablet/mobile browser checks require a browser/build toolchain, neither of which is configured in this static project. CSS includes responsive breakpoints, but these have not been visually measured in browser viewports.
