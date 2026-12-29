// Screen 2: Log in.
import { Suspense } from "react";
import { Logo } from "@/components/ui";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-10">
      <Logo />
      <h1 className="mt-16 text-4xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-3 text-lg text-muted">
        Enter your email and we will send you a link to sign in.
      </p>
      {/* Suspense lets the page show while the form reads the address bar. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
