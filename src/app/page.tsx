// The home address. proxy.ts sends people on before this shows:
// signed in -> /me, signed out -> /signup.
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/signup");
}
