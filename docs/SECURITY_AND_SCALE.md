# Security and scale readiness

## Protections in the repository

- Runtime database reads and writes use the Supabase client query builder; user values are not assembled into SQL strings.
- User-owned tables have row-level security policies tied to `auth.uid()`. Inserts default ownership from the authenticated identity.
- Dynamic text is HTML-escaped, AI Markdown is sanitized with DOMPurify, and the shared button helper escapes labels and only renders allow-listed attributes.
- The AI Edge Function validates the bearer token, message size, and conversation ownership. Its OpenRouter key remains server-side.
- The AI request limit is now atomic per authenticated account: 12 requests per 60-second window. Its counter table is in a non-exposed `private` schema with no direct client grants. Apply `20261224233000_ai_rate_limit.sql` before deploying the updated function.
- Initial account queries select only fields needed by the interface. This reduces payload size but does not yet provide cursor pagination.

These controls reduce risk; they cannot guarantee that no vulnerability will ever exist.

## Secret handling

The Vite configuration injects only the Supabase project URL and publishable/anon key. Those values are expected to be visible in browser code; authorization must come from RLS, not from hiding the public key. The service-role key and OpenRouter key must only be stored as server-side Supabase secrets. The local `.env` is ignored by Git and must never be committed.

The repository has no production hosting configuration. Set security response headers and a restrictive Content Security Policy at the chosen host; the existing inline theme bootstrap must be accounted for when selecting the script policy. Restrict allowed browser origins for the Edge Function once the production site origin is known. CORS is not a substitute for authentication or RLS.

## Production validation still required

- Apply and verify all migrations on the intended Supabase project; test ownership isolation with at least two authenticated accounts.
- Configure production auth redirect URLs, password requirements, email verification, and signup-abuse controls in the deployed Supabase project.
- Load-test the deployed system in staging with realistic authenticated users and data, ramping to 1,000 simultaneous active users. Monitor database CPU/connections, API and Edge Function latency/errors, provider rate limits, and memory. Confirm capacity against the selected Supabase, hosting, and AI-provider plans.
- The frontend still loads whole account collections for several modules. Explicit projections reduce bytes, but pagination/lazy loading is still needed before supporting accounts with very large histories.

No live migration, production configuration, multi-account RLS test, or 1,000-user load test has been run as part of repository changes. Do not treat the code changes alone as proof of production capacity.
