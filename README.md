<<<<<<< HEAD
# ghost-os
Ghost dev 101+ operating system 
=======
# GHOST-OS

**Your Business. Your System. Your Ghost Mode.**

GHOST-OS is a private multi-user workspace for developers and freelancers. It uses React + Vite (JavaScript only), pure CSS, Supabase Auth, Postgres, Row Level Security and Supabase Storage.

## Requirements

- Node.js 18+
- A Supabase project
- Google/GitHub OAuth provider credentials if you want social login

## 1. Install

```bash
npm install
```

## 2. Configure environment

Copy `.env.example` to `.env` if you use the example file, or edit the supplied `.env`:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Paste the Project URL and anon/public key from Supabase → Project Settings → API. These are public client credentials protected by your database RLS policies. Never put a service-role key in a Vite environment variable.

Restart Vite after editing `.env`:

```bash
npm run dev
```

## 3. Create the database

1. Open Supabase → SQL Editor.
2. Paste the complete contents of `supabase/schema.sql`.
3. Run the script.
4. Confirm the tables and RLS policies were created.

The signup trigger creates the user's profile and six default goals. Other modules start empty; no fake clients, transactions or projects are inserted.

## 4. Configure authentication

In Supabase → Authentication → Providers:

- Enable Email.
- Enable Google and configure its OAuth client in the Google Cloud Console.
- Enable GitHub and configure its OAuth app.
- Set your Site URL and allowed redirect URLs. For local development, allow `http://localhost:5173/**`; add your deployed Vercel/Netlify domain.

Google/GitHub client IDs and secrets belong in the Supabase provider configuration, not in frontend `.env` files. GHOST-OS does not need a `VITE_GOOGLE_CLIENT_ID`.

## 5. Run and build

```bash
npm run dev
npm run build
npm run preview
```

Deploy the repository to Vercel or Netlify. Add the same two Vite environment variables in the hosting provider's environment settings.

## Included modules

- Authentication: email/password, Google OAuth and GitHub OAuth.
- Dashboard: live counts, earned this month, project balances, daily tasks and goals.
- Clients: CRUD, search, status filters and WhatsApp follow-up.
- Projects: CRUD, client links, progress, price/paid/balance and PDF invoice.
- Money: income/expense transactions and linked clients/projects.
- Tasks: CRUD, due dates, priority and completion.
- Portfolio: private portfolio-entry management and public published-only profile.
- Goals: default Canada and career goals plus editable progress.
- Notes: searchable notes, pinning and deletion.
- Birthdays: contacts and WhatsApp message action.
- Settings: profile, currency, theme preference, password update and export.
- Public routes: `/u/:username` and `/u/:username/request`.
- Offline queue: IndexedDB queues mutations made while offline and attempts to sync when the browser reconnects. Offline cached read views are not yet implemented.

## Security model

- Private tables have RLS policies scoped to `auth.uid()`.
- A user cannot query another user's private records through the Supabase client.
- Public portfolio data is exposed only through `get_public_portfolio()`, which returns a narrow set of public fields and published entries.
- Public client enquiries use `submit_client_request()`, which validates the username and creates a private New client for the matching workspace.
- Portfolio image storage is private and owner-folder scoped.
- Never disable RLS and never expose a service-role key in frontend code.

## Important production hardening

Before opening public registration broadly:

1. Add CAPTCHA/rate limiting to public request submissions (prefer an Edge Function or API gateway).
2. Configure email confirmation and password recovery templates.
3. Deploy `supabase/functions/delete-account/index.js` as the `delete-account` Edge Function and set `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` as server-side secrets. Wire the Settings delete action to this function only after testing it.
4. Deploy `supabase/functions/process-reminders/index.js` and schedule it daily using Supabase Cron or an external scheduler. Set a strong `REMINDER_CRON_SECRET` and send it as the `x-cron-secret` header. It creates in-app notifications for task/project deadlines, outstanding project balances and birthdays at 7, 3 and 0 days. WhatsApp sending remains a user-initiated action; automated WhatsApp delivery requires a provider and consent.
5. Add an image upload control for portfolio entries using the private `portfolio-assets` bucket before publishing image-heavy case studies.
6. Test all RLS policies using two separate test accounts before production.

## Data model

The SQL creates `profiles`, `clients`, `projects`, `transactions`, `tasks`, `goals`, `portfolio_entries`, `notes`, `birthdays`, `notifications`, `activity_logs` and `client_requests`.

## Notes on scope

This is the complete application foundation with working authentication, Supabase-backed CRUD for the main modules, owner-isolated tables, public portfolio/request RPCs, PDF invoices and export. Automated reminders, account deletion, image-upload UI and robust background sync require server-side deployment/configuration and are documented rather than represented as finished features.
>>>>>>> b5b007a (Fix auth callback loop + ready for Vercel)
