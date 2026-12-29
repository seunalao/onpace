// Runs before every page request.
// 1. Keeps the Supabase sign-in fresh (it refreshes the cookies when needed).
// 2. Sends people to the right place:
//    signed out and asking for a private page -> /login
//    signed in and on the home, sign up or log in page -> /me
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/signup", "/login", "/auth", "/api/cron"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Checks the sign-in. Keep this call right here, before any other logic.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  const path = request.nextUrl.pathname;

  // If a sign-in link lands on the home page instead of /auth/confirm
  // (Supabase does this when the link address is not on its allow list),
  // pass it on to /auth/confirm so sign in still works.
  if (path === "/" && request.nextUrl.searchParams.has("token_hash")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/confirm";
    return NextResponse.redirect(url);
  }
  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));

  if (!signedIn && !isPublic) {
    // The home page sends new visitors to sign up, everything else to log in.
    return redirectTo(request, response, path === "/" ? "/signup" : "/login");
  }
  if (signedIn && (path === "/" || path === "/signup" || path === "/login")) {
    return redirectTo(request, response, "/me");
  }

  return response;
}

// A redirect that keeps any refreshed sign-in cookies.
function redirectTo(request: NextRequest, response: NextResponse, path: string) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  // Skip images, fonts and other static files. The manifest is skipped too, so
  // phones can read the app's name and icon before anyone signs in.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
