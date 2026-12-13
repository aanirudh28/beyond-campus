-- ════════════════════════════════════════════════════════════════════
-- v5: tickable action items + AI interview prep kits.
-- Run AFTER sessions-v4.sql. Paste into the Supabase SQL editor, then Run.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- Which action-item lines the student has ticked off (stored as the line text).
alter table session_bookings add column if not exists action_done text[] not null default '{}';

-- Allow the new 'interview_prep' AI generation kind (cached prep kits per company + role).
alter table ai_generations drop constraint if exists ai_generations_kind_check;
alter table ai_generations add constraint ai_generations_kind_check
  check (kind in ('extract','cold_email','follow_up','linkedin_dm','weekly_insight','interview_prep'));
