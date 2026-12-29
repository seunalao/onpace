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
      global: {
        // Next.js remembers the answer when the same question is asked twice
        // while building one screen. We need the real answer each time (for
        // example right after joining a group). Passing a signal turns that off.
        fetch: (input, init) =>
          fetch(input, { ...init, signal: init?.signal ?? new AbortController().signal }),
      },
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

/**
 * Who is signed in, or null.
 * getClaims checks the signature on the sign-in cookie right here on our
 * server. getUser would ask Supabase over the network on every single tap.
 */
export async function signedInUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.getClaims();
  return data?.claims ? { id: data.claims.sub } : null;
}
