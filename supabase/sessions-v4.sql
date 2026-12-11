-- ════════════════════════════════════════════════════════════════════
-- 1:1 SESSIONS v4 — "repeat every week" for mentors + reminder tracking.
-- Run AFTER sessions-v3.sql. Paste into the Supabase SQL editor → Run.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- When on, the daily 9 AM job copies each day's slots to the same day next week.
alter table mentors add column if not exists repeat_weekly boolean not null default false;

-- Morning-of reminder emails are sent once per booking.
alter table session_bookings add column if not exists reminder_sent_at timestamptz;
