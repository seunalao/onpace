// A Supabase client with full access, for the daily email job only.
// It uses the SECRET key, so it must never be imported by a page or
// anything that runs in the browser.
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
