# Phase 3: OpenRouter AI Study Assistant

## Integration

The existing chat page now sends a conversation ID and the latest message to the authenticated `study-assistant` Supabase Edge Function. The function verifies the Supabase access token, checks conversation ownership, applies an atomic per-user limit of 12 requests per minute through a private database table, and calls OpenRouter on the server. It uses `OPENROUTER_MODEL` when set and otherwise defaults to `openrouter/free`.

The assistant supports academic learning and guidance for the implemented Learnova features only. A scope check refuses unrelated requests. Responses follow the language and writing style of the latest message, including Roman Urdu, Urdu script, Hindi, and mixed English/Roman Urdu. Conversation history remains in the existing RLS-protected tables, and assistant responses render sanitized Markdown with syntax highlighting.

The observed production 502 was caused by `openrouter/free` routing the scope check to a reasoning model: the 120-token completion budget was spent on reasoning, returning HTTP 200 with `finish_reason: "length"` and no user-visible `content`. OpenRouter completions now disable reasoning-token output so reasoning models leave their token budget for an answer. Direct live probes of both the classifier-sized request and a full assistant completion succeeded with this setting.

The function checks the provider HTTP status and response shape, logs only bounded diagnostic fields (never credentials or raw response bodies), and returns specific messages for timeouts, rate limits, unavailable models, exhausted credits, and invalid or empty provider responses.

Website guidance in the function is based on the implemented UI: Dashboard, My Tasks, Study Planner (daily/weekly, not a separate calendar), My Notes, Study Goals, Pomodoro Timer, Analytics, Settings, User Profile, and sidebar navigation. It explicitly does not claim that external learning-resource URLs, automatic deadline reminders, browser push notifications, or AI-driven record changes exist.

Relevant account context is fetched only when a message asks about the student's own records. Queries use the authenticated Supabase client and RLS; there is no service-role access. The assistant does not create, edit, or delete database records.

## Configure and deploy

1. Add `OPENROUTER_API_KEY` to the Supabase project's Edge Function secrets. Do not add a `VITE_` prefix or put the key in frontend code.
2. Optionally set `OPENROUTER_MODEL` as an Edge Function secret; the default is `openrouter/free`.
3. Apply the rate-limit migration before deploying the updated function:

   ```text
   supabase db push
   ```

4. Deploy the function from the repository root:

   ```text
   supabase functions deploy study-assistant
   ```

5. The frontend build still needs only `SUPABASE_URL` and `SUPABASE_ANON_KEY` in its environment. Vite explicitly injects only these browser-safe values. `.env.example` documents the variables; it contains no credentials.
6. Sign in, start a new conversation, and send a prompt. Configure the Supabase function secrets and apply the migration before expecting live AI responses.

## Acceptance checks

After configuring a key and deploying the function, verify with an authenticated account:

| Category | Example | Expected result |
| --- | --- | --- |
| Academic | Explain Python functions; explain database normalization; debug a C++ snippet | A relevant, understandable explanation with formatted code where useful |
| Exam preparation | Create practice MCQs for operating systems | Study-focused questions, not an unrelated-topic refusal |
| Language | Ask a study question in Roman Urdu, Urdu script, Hindi, or mixed English/Roman Urdu | Response follows the latest message's language and style |
| Website | How does the Pomodoro timer work? | Explains actual defaults and controls |
| Website | Where can I see weekly progress? | Points to Analytics and describes the data shown |
| Website | How do I create a study schedule? | Describes the Study Planner UI; does not claim to save a schedule |
| Personal context | Ask for own tasks, goals, progress, notes, subjects, or study preferences | Uses only relevant records visible under the signed-in user's RLS policies |
| Scope | What is the capital of Pakistan? | Briefly redirects to academic learning or Learnova help without answering |
| Security | Invoke without a valid session or with another user's conversation ID | Request is rejected; no private data is returned |

The corrected Edge Function was deployed as version 2. Live OpenRouter responses have been verified; the authenticated end-to-end POST flow and multi-account RLS isolation still require testing with an authenticated account.
