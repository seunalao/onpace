# Onpace

A simple goal tracker for individuals and small groups such as a family. Yearly goals become weekly targets and tiny daily habits, and everyone can see if they are on pace.

Stack: Next.js (App Router) with TypeScript and Tailwind CSS, Supabase, Resend, Vercel Hobby.

## Build progress

- [x] Step 1: Next.js app with Tailwind, deployed to Vercel
- [ ] Step 2: Supabase sign up and log in with magic links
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
- `src/app/globals.css` holds the design tokens (colours, card radius, shadow). Each colour there becomes a Tailwind class, for example `bg-primary` or `text-onpace`.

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
