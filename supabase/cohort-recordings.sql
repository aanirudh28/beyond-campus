-- COHORT SESSION RECORDINGS: group-session recordings (Loom, YouTube, Drive) shown on the
-- dashboard to members of that cohort. Managed by founders in /mentor → Team → Session recordings.
-- `cohort` matches cohort_members.cohort, ignoring case and spaces ("Cohort 4" = "cohort4").
create table if not exists cohort_recordings (
  id          uuid primary key default gen_random_uuid(),
  cohort      text not null,
  title       text not null,
  url         text not null,
  recorded_on date,
  sort        int not null default 0,
  added_by    text,
  created_at  timestamptz not null default now()
);
create index if not exists cohort_recordings_cohort on cohort_recordings (cohort);

-- Locked down: read and written only through the site's server routes (service role).
alter table cohort_recordings enable row level security;

-- Cohort 4: first two sessions
insert into cohort_recordings (cohort, title, url, sort, added_by) values
  ('Cohort 4', 'Orientation', 'https://www.loom.com/share/2cbe33997ad94c9582469ce3515c544e', 1, 'seed'),
  ('Cohort 4', 'Resume: Fundamentals', 'https://www.loom.com/share/6c9219e27c6f494688c073a32ad31560', 2, 'seed');
