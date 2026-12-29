# Onpace

A simple goal tracker for individuals and small groups such as a family. Yearly goals become weekly targets and tiny daily habits, and everyone can see if they are on pace.

Stack: Next.js (App Router) with TypeScript and Tailwind CSS, Supabase, Gmail (for emails), Vercel Hobby.

## Build progress

- [x] Step 1: Next.js app with Tailwind, deployed to Vercel
- [x] Step 2: Supabase sign up and log in with magic links
- [x] Step 3: Groups and invites
- [x] Step 4: New goal flow with breakdown maths
- [x] Step 5: Check-ins and my dashboard
- [x] Step 6: Goal detail with pace chart and habit grid
- [x] Step 7: Group overview, member view, cheers, desktop sidebar
- [x] Step 8: Reminder settings, emails and the daily job
- [ ] Step 9: Real use for one week, then polish

## Where things live

- `src/app/signup`, `src/app/login`: screens 1 and 2. `src/app/auth/` sends sign-in emails and handles the link.
- `src/app/(app)/`: every signed-in screen. The brackets mean the folder name is not part of the web address.
  - `me/` my dashboard (screen 5), `group/` group overview (screens 4 and 10), `group/setup/` (screen 3)
  - `people/[id]/` member view (screen 6), `goals/new/` (screen 7), `goals/[id]/` goal detail (screen 8)
  - `alerts/`, `settings/` reminders (screen 9)
  - `layout.tsx` the sidebar (desktop) and bottom bar (phone)
  - `actions.ts` every save, tick and invite
- `src/lib/pace.ts`: the maths from section 5 of the brief (plans, catch-up, status, streaks, never miss twice).
- `src/lib/data.ts`: loads everything you are allowed to see.
- `src/app/api/cron/daily/route.ts` and `vercel.json`: the daily reminder email job.
- `supabase/`: the database setup, run once in order.
- `src/app/globals.css`: design tokens. Each colour becomes a Tailwind class, like `bg-primary` or `text-onpace`.

## Choices worth knowing

- One group per person for now. Invited people join automatically when they sign up or log in with the invited email.
- Each goal has one tiny habit stored on the goal itself (not a separate habits table), to keep things simple.
- Each person can turn off "Let my group see my goals" in Settings. The group setting "Members can see each other's goals" must also be on.
- For count goals, ticking a weekly task adds 1 to the count.
- Yearly plans live in `src/lib/plans-2027.ts`. Roadmap items are rows in `milestones` (linked to a goal or general). A roadmap item with a number is a checkpoint: amount and count goals then follow your own curve instead of a straight line (for example Neebo 300 sign-ups by June, 2,000 by December).
- The weekly checklist starts empty every Monday and keeps past weeks as history.
- One email a day at about 6 am Lagos time. Weekly, monthly and quarterly summaries join that email on their day.

## Setup checklist (do these in order)

### 1. A Gmail app password (for all emails)

Supabase's free built-in email only reaches people on your Supabase team, 2 an hour, and locks the templates. So all emails (sign-in links, invites and reminders) go out through your Gmail. It is free, needs no domain, and can email anyone.

1. myaccount.google.com, **Security**: turn on **2-Step Verification**.
2. myaccount.google.com/apppasswords: create one called `Onpace` and copy the 16-letter password. It is not your normal password.

### 2. Supabase (database and sign in)

1. Go to supabase.com, sign up (GitHub sign in is easiest) and click **New project**. Name it `onpace`, set a strong database password (save it in your password manager), pick the closest region (for Nigeria, London or Frankfurt). Free plan.
2. Left menu, **SQL Editor**, **New query**. Paste everything from `supabase/001_profiles.sql`, click **Run**. Then do the same, one at a time and in order, with `002_groups_goals_reminders.sql`, `003_plans.sql` and `004_grants.sql` (the last one lets the app reach its tables; new Supabase projects no longer allow that by default). Each should say "Success. No rows returned".
3. **Authentication**, **Emails**, **Set up SMTP**. Turn on custom SMTP: sender email and username are your Gmail address, sender name `Onpace`, host `smtp.gmail.com`, port `465`, password the app password. Save.
4. Still in **Emails**, open **Confirm signup** and **Magic link**, click **Source**, and replace `{{ .ConfirmationURL }}` in the link with

   ```
   {{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email
   ```

   then save each. This makes the link work even when your phone opens it in a different browser.
5. **Authentication**, **URL Configuration**. Under **Redirect URLs** add `http://localhost:3000/**`. After part 3 you will add your exact Vercel address here too, and set it as **Site URL**. Never use a wildcard like `https://*.vercel.app/**`: anyone can host a site on vercel.app, and the sign-in link would be allowed to go there.
6. **Project Settings**, **API Keys** (or the **Connect** button) and copy three things: the **Project URL**, the **Publishable key** (`sb_publishable_...`) and the **Secret key** (`sb_secret_...`). Keep the secret key private.

### 3. Vercel (hosting and the daily job)

1. Go to vercel.com, sign up with GitHub (Hobby plan), click **Add New**, **Project**, and **Import** the `onpace` repo.
2. Before clicking Deploy, open **Environment Variables** and add:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Publishable key |
   | `SUPABASE_SECRET_KEY` | Supabase Secret key |
   | `GMAIL_USER` | Your Gmail address |
   | `GMAIL_APP_PASSWORD` | The 16-letter Gmail app password |
   | `CRON_SECRET` | Any long random text (mash the keyboard, 30+ characters) |

3. Click **Deploy**. When it finishes, copy your address (for example `https://onpace-xxxx.vercel.app`, shown under **Domains**).
4. Back in Vercel, add one more variable, `APP_URL`, with that address. Then **Deployments**, the latest one, **...**, **Redeploy**.
5. In Supabase, **Authentication**, **URL Configuration**: set **Site URL** to that address, and add it with `/**` at the end under **Redirect URLs** (for example `https://onpace-xxxx.vercel.app/**`).
6. The daily job is set in `vercel.json` and turns on by itself. It runs once a day at 05:00 UTC (6 am in Lagos; Vercel may run it any time within that hour). To test it now: **Settings**, **Cron Jobs**, **Run**.

### 4. Start using it

1. On your phone, open the Vercel address and sign up (choose **Group**).
2. Go to **Settings**, **Create a group**, name it (for example "Family"), and invite your wife's email.
3. She signs up with that same email and lands in the group automatically.
4. Each of you opens **Roadmap** (link on your dashboard, or in the sidebar on a computer) and taps your own plan under "Load my 2027 plan". It adds your goals, checkpoints, quarterly and monthly roadmap, weekly checklist and weekly rhythm to your own tab. Tap **+** to add more goals any time. Tip: in Safari, Share, **Add to Home Screen** makes it feel like an app.

## Run it on your computer

You need Node.js 20 or newer (download the LTS version from nodejs.org).

```bash
npm install
cp .env.example .env.local   # then paste your keys into .env.local
npm run dev
```

Then open http://localhost:3000.
