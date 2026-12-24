# Phase 2: Supabase backend integration

## Current status

The frontend uses Supabase Auth and the Supabase Data API. Authenticated records are loaded from Postgres and all supported create, update, and delete actions persist to the signed-in account. The client uses only the project URL and publishable/anon key; Row Level Security is the authorization boundary. The service-role key, database password, and OpenRouter key are not part of the browser build.

At the end of Phase 2, the assistant was deterministic guidance over the signed-in user's records. The Phase 3 OpenRouter integration and deployment requirements are documented in [PHASE3_AI_ASSISTANT.md](./PHASE3_AI_ASSISTANT.md).

## Database

Versioned migrations are in `supabase/migrations/`:

- `20261222120000_phase2_productivity_schema.sql` creates profiles, preferences, subjects, tasks, study sessions, notes, goals, Pomodoro sessions, notifications, chat sessions, and chat messages. It adds constraints, indexes, timestamps, the new-user profile/preferences trigger, and RLS policies.
- `20261222121000_authenticated_owner_defaults.sql` defaults user ownership to `auth.uid()` for authenticated inserts.

All 11 tables were verified with RLS enabled and an owner policy. Chat messages also require their parent conversation to belong to the same authenticated user. Foreign keys prevent assigning another user's subject or task.

## Local development

1. Keep the existing local `.env` file and set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the project URL and publishable/anon key.
2. Run `npm install` and `npm run dev`.
3. Create an account or sign in. Hosted email confirmation is enabled, so new users must confirm through email before signing in.
4. Run `npm run build` for a production bundle. Set the same two browser-safe variables in the deployment build environment.

Vite injects only the two browser-safe variables selected in `vite.config.mjs`. It does not expose other `SUPABASE_*` variables. `npm run verify:bundle` checks the built output against local server-secret values.

Add the local app origin (typically `http://localhost:5173/**`) and the eventual deployed origin to Supabase Dashboard → Authentication → URL Configuration → Redirect URLs. The deployment domain is not known yet, so it has not been added.

## Connected functionality

- Supabase email/password sign-up, sign-in, sign-out, session persistence, and password reset.
- User profiles and default preferences created when Auth creates a user.
- Subjects managed from Settings.
- Persistent tasks, study sessions, notes, goals, preferences, Pomodoro completion records, notifications, and chat conversations/messages.
- Dashboard and analytics are derived from the authenticated user's persisted records. Fresh accounts start empty; mock demonstration records are not copied into real accounts.
- UI errors are surfaced as clear save/load messages; diagnostic details are logged without credential values.

## Remaining limits

- RLS was verified from remote catalog metadata, but isolation with two separate authenticated test accounts has not been exercised. The project currently has no Auth users. Verify this after creating two test accounts.
- Browser sign-up, CRUD, reset email delivery, and responsive layouts need a real authenticated browser session for end-to-end checks. The production build and local HTTP serving have been verified.
- Profile name/program editing, automated deadline reminders, and browser push notifications are not implemented. Notification preferences and records are stored, but the app does not generate scheduled reminders.
- Auth email confirmation is enabled on the hosted project; email delivery depends on the Supabase project's mail configuration.
