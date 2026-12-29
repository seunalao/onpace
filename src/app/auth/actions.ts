"use server";

// Server actions for signing in and out.
// "use server" means this code runs on the server, never in the browser.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error?: string;
  sentTo?: string;
  // What was typed, so the form keeps it after an error.
  name?: string;
  email?: string;
};

// The address of the site the person is using right now,
// for example http://localhost:3000 or https://onpace.vercel.app.
async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

function cleanEmail(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().toLowerCase();
}

function looksLikeEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Turns Supabase errors into plain words.
function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("fetch failed")) {
    return "Could not reach the server. Check your connection and try again.";
  }
  if (m.includes("rate limit") || m.includes("security purposes")) {
    return "Too many emails were sent just now. Please wait a minute and try again.";
  }
  if (m.includes("signups not allowed") || m.includes("user not found")) {
    return "We could not find an account with that email. Create one first.";
  }
  return message;
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = cleanEmail(formData.get("email"));
  const usageMode = formData.get("usage_mode") === "group" ? "group" : "individual";
  const timezone = String(formData.get("timezone") || "Africa/Lagos");

  if (!name) return { error: "Please add your name.", name, email };
  if (!looksLikeEmail(email)) return { error: "Please enter a valid email.", name, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${await siteUrl()}/auth/confirm`,
      // Saved with the new account. A database trigger copies it into profiles.
      data: { name, usage_mode: usageMode, timezone },
    },
  });

  if (error) return { error: friendly(error.message), name, email };
  return { sentTo: email };
}

export async function logIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = cleanEmail(formData.get("email"));
  if (!looksLikeEmail(email)) return { error: "Please enter a valid email.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      // Log in never creates an account. New people use the sign up page.
      shouldCreateUser: false,
      emailRedirectTo: `${await siteUrl()}/auth/confirm`,
    },
  });

  if (error) return { error: friendly(error.message), email };
  return { sentTo: email };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
