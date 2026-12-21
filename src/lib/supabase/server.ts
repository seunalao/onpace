// Creates a Supabase client for code that runs on the server
// (pages, server actions and route handlers).
// It reads and writes the sign-in cookies so the server knows who you are.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Pages cannot set cookies. That is fine, because proxy.ts
            // refreshes the session cookies on every request.
          }
        },
      },
    },
  );
}
