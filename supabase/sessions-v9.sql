-- ════════════════════════════════════════════════════════════════════
-- v9: a student can have a second mentor.
-- Run AFTER sessions-v8.sql. Paste into the Supabase SQL editor, then Run.
-- Safe to re-run. Then pick the second mentor in /mentor → Students.
-- ════════════════════════════════════════════════════════════════════

-- mentor_id stays the main mentor. Both can see the student and be booked by them.
alter table cohort_members add column if not exists co_mentor_id uuid references mentors(id) on delete set null;
create index if not exists cohort_members_co_mentor on cohort_members (co_mentor_id);
notify pgrst, 'reload schema';
