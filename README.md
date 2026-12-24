# Learnova

Learnova is a student productivity workspace built with vanilla JavaScript modules, Vite, and Supabase.

## Project layout

- `src/` — browser application code.
  - `app.js` — routes, rendering, and interaction handlers.
  - `main.js` — browser entry point; keep its imports ordered because modules register shared `window.StudyMate*` services.
  - `styles.css` — application styles.
  - `components/` — shared UI components.
  - `data/` — retained sample/mock data.
  - `services/` — Supabase client, data access, and AI chat service.
  - `state/` — chat state.
  - `ui/` — chat presentation and Markdown rendering.
- `supabase/` — local Supabase configuration, migrations, and Edge Functions.
- `docs/` — phase and security/deployment documentation.
- `scripts/` — development and verification utilities.
- `tests/` — focused automated tests.
- `reference/` — visual reference material.

## Development

1. Install dependencies with `npm install`.
2. Configure the browser-safe Supabase URL and publishable/anon key in `.env`.
3. Start the Vite server with `npm run dev`.
4. Create a production build with `npm run build`.
5. Run the focused security tests with `node --test tests/security.test.mjs`.

Keep service-role and OpenRouter credentials in server-side Supabase secrets, never in browser-exposed environment variables.
