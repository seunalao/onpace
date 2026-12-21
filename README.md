# Onpace

A simple goal tracker for individuals and small groups such as a family. Yearly goals become weekly targets and tiny daily habits, and everyone can see if they are on pace.

Stack: Next.js (App Router) with TypeScript and Tailwind CSS, Supabase, Resend, Vercel Hobby.

## Build progress

- [x] Step 1: Next.js app with Tailwind, deployed to Vercel
- [x] Step 2: Supabase sign up and log in with magic links
- [ ] Step 3: Groups and invites
- [ ] Step 4: New goal flow with breakdown maths
- [ ] Step 5: Check-ins and my dashboard
- [ ] Step 6: Goal detail with pace chart and habit grid
- [ ] Step 7: Group overview, member view, cheers, desktop sidebar
- [ ] Step 8: Reminder settings, Resend and the daily job
- [ ] Step 9: Real use for one week, then polish

## Where things live

- `src/app/page.tsx` is the home page.
- `src/app/layout.tsx` wraps every page and loads the Inter font.
- `src/app/signup/page.tsx` and `src/app/login/` are screens 1 and 2.
- `src/app/me/page.tsx` is the signed-in page (a simple placeholder until step 5).
- `src/app/auth/actions.ts` sends the sign-in emails and signs you out.
- `src/app/auth/confirm/route.ts` is where the link in the email lands.
- `src/proxy.ts` runs before every page: it keeps you signed in and sends signed-out people to log in.
- `src/lib/supabase/server.ts` connects to Supabase.
- `supabase/` holds the SQL that creates the database tables, one file per step.
- `src/app/globals.css` holds the design tokens (colours, card radius, shadow). Each colour there becomes a Tailwind class, for example `bg-primary` or `text-onpace`.

## Set up Supabase (one time)

1. Go to supabase.com, sign up (GitHub sign in is easiest) and click **New project**. Name it `onpace`, pick a strong database password (save it in your password manager) and choose the region closest to you (for Nigeria, **West EU (London)** or **Central EU (Frankfurt)**). Free plan.
2. **Create the table.** In the left menu open **SQL Editor**, click **New query**, paste everything from `supabase/001_profiles.sql`, and click **Run**. You should see "Success. No rows returned".
3. **Fix the email links so they work on phones.** Open **Authentication**, then **Emails** (templates). Edit both **Confirm signup** and **Magic link**. In each, replace the link address `{{ .ConfirmationURL }}` with:

   ```
   {{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email
   ```

   Keep the rest of the template and click **Save**. This matters because phones often open email links in a different browser from the one you used to sign up.
4. **Tell Supabase which addresses are allowed.** Open **Authentication**, then **URL Configuration**:
   - **Site URL**: your Vercel address, for example `https://onpace-xxxx.vercel.app`
   - **Redirect URLs**: add these two
     - `http://localhost:3000/**`
     - `https://*.vercel.app/**`
5. **Copy your keys.** Click the **Connect** button at the top of the project (or open **Project Settings**, **API Keys**). You need the **Project URL** and the **Publishable key** (starts with `sb_publishable_`). If you only see an "anon" key, that works too.

### Put the keys in the app

- **On your computer:** copy `.env.example` to a new file called `.env.local` and paste the two values in. This file is never committed, so your keys stay private.
- **On Vercel:** open your project, **Settings**, **Environment Variables**, and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` with the same values. Then open **Deployments** and **Redeploy** the latest one so it picks them up.

### Good to know

Supabase's built-in email sender only allows a few emails an hour on the free plan. That is enough for two people testing, but if you see "Too many emails", wait a while. In step 8 we connect Resend, which lifts this limit.

## Run it on your computer

You need Node.js 20 or newer (download the LTS version from nodejs.org).

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To open it on your phone while it runs on your computer, connect both to the same Wi-Fi and open `http://<your computer's local IP>:3000` on the phone. On a Mac, find the IP in System Settings, Wi-Fi, Details.

## Deploy to Vercel (one time)

1. Go to vercel.com and sign up with your GitHub account (the free Hobby plan).
2. Click **Add New**, then **Project**.
3. Find the `onpace` repository and click **Import**. If it is not listed, click **Adjust GitHub App Permissions** and give Vercel access to it.
4. Leave every setting as it is (Vercel detects Next.js) and click **Deploy**.
5. After about a minute you get a link like `onpace-xxxx.vercel.app`. Open it on your phone.

From then on, every change merged into `main` deploys by itself, and every pull request gets its own preview link.
