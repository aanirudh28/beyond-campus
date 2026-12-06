-- ════════════════════════════════════════════════════════════════════
-- 1:1 SESSIONS v3 — mentor allocation + interviewer/recruiter names.
-- Run AFTER sessions-v2.sql. Paste into the Supabase SQL editor → Run.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- Each cohort member is allocated one mentor; they can only book that mentor.
alter table cohort_members add column if not exists mentor_id uuid references mentors(id) on delete set null;
create index if not exists cohort_members_mentor on cohort_members (mentor_id);

-- Mock interviews: who is interviewing + the recruiter who set it up.
alter table session_bookings add column if not exists interviewer_name text;
alter table session_bookings add column if not exists recruiter_name   text;
