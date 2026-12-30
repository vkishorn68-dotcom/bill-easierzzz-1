# Bill Easierzz — Supabase Setup

Firebase has been completely removed. Authentication and database storage now use **Supabase**.

## 1. Create Tables & Row Level Security (RLS)
1. Open your **Supabase Dashboard → SQL Editor**.
2. Paste and run the full contents of [`supabase/schema.sql`](../supabase/schema.sql).
3. This creates `profiles`, `customers`, `projects`, `vehicles`, `operators`, `work_records`, and `bills` with strict owner-only RLS policies (`auth.uid() = user_id`).

## 2. Add Environment Variables
In **Settings → Secrets** (or `.env` locally), set:
- `VITE_SUPABASE_URL` — from **Supabase Dashboard → Project Settings → API**
- `VITE_SUPABASE_ANON_KEY` — the **anon / publishable** key from the same page
- `GEMINI_API_KEY` — for notebook photo scanning

## 3. Enable Real 6-Digit Email Codes (OTP)
1. Go to **Supabase Dashboard → Authentication → Providers → Email** and make sure Email is enabled.
2. Go to **Authentication → Email Templates → Magic Link** (and/or **Confirm signup**) and make sure the email body displays `{{ .Token }}` so users receive a **6-digit code** in their inbox.
3. For reliable delivery to any email address, configure custom SMTP under **Project Settings → Authentication → SMTP Settings** (e.g., Gmail App Password, Resend, or Brevo).

## 4. Enable Sign in with Google
1. Go to **Supabase Dashboard → Authentication → Providers → Google** and toggle it **On**.
2. Paste your Google OAuth **Client ID** and **Client Secret**.
3. Under **Authentication → URL Configuration**, add this app's URL to **Site URL** and **Redirect URLs**.
