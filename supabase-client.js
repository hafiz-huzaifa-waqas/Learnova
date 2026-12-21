import { createClient } from "@supabase/supabase-js";

window.StudyMateSupabase = createClient(__SUPABASE_URL__, __SUPABASE_PUBLISHABLE_KEY__, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
});
