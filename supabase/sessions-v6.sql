-- ════════════════════════════════════════════════════════════════════
-- v6: quiet-student nudges, mock interview scores, placement reports.
-- Run AFTER sessions-v5.sql. Paste into the Supabase SQL editor, then Run.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- When we last emailed a quiet student (max one nudge a week).
alter table cohort_members add column if not exists nudged_at timestamptz;

-- Mentor's 1-5 scores for mock / case / guesstimate sessions:
-- {"communication":4,"structure":3,"problem_solving":4,"confidence":3}
alter table session_bookings add column if not exists scores jsonb;

-- Offers students report from their dashboard. Founders approve before
-- anything appears publicly on /results (and only if the student agreed).
create table if not exists placements (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  email         text not null,
  name          text,
  company       text not null,
  role          text,
  ctc_lpa       numeric(6,2),
  quote         text,
  show_publicly boolean not null default false,
  approved      boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists idx_placements_email on placements(email);
create index if not exists idx_placements_public on placements(approved, show_publicly, created_at desc);
alter table placements enable row level security;
-- no policies: only service-role API routes read/write this table
