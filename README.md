# 2027 – My Life Planner

Plan Your Life. Build Better Habits. Achieve More.

A mobile-first, installable web app (PWA) for daily planning, habits, goals, health, personal growth and finance.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Row Level Security) · Razorpay (coming)

## Status

| Area | State |
| --- | --- |
| Sign up / log in / reset password / profile | Done |
| Today dashboard (tasks, habits, streaks, goal progress, productivity ring) | Done |
| Daily planner (tasks, priorities, time, notes) | Done |
| Habit tracker (unlimited habits, check-ins, monthly calendar, streaks, % complete) | Done |
| Goals (yearly / monthly / weekly / daily, progress, completion) | Done |
| Health, personal development, finance trackers | Next phase |
| Reports, admin dashboard | Next phase |
| ₹99 Razorpay payment + access gate | Later (price/GST and refund policy are placeholders) |

## Run it

1. Create a Supabase project (region: Mumbai `ap-south-1`).
2. In the Supabase SQL editor, run `supabase/migrations/0001_init.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
4. `npm install` then `npm run dev`, and open http://localhost:3000.

## Privacy

Every table has Row Level Security: a user can only read and write their own rows. Users cannot change their own `has_access` or `is_admin` flags (database trigger).
