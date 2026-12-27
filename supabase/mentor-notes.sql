-- MENTOR NOTES: one private running note per mentor per student, written in /mentor.
-- Safe to run twice. Adds one new table and touches nothing else.
create table if not exists mentor_notes (
  mentor_id     uuid not null references mentors(id) on delete cascade,
  student_email text not null,
  body          text not null default '',
  -- goes up by 1 on every save, so an old tab can never overwrite newer notes
  rev           int not null default 1,
  updated_at    timestamptz not null default now(),
  primary key (mentor_id, student_email)
);
create index if not exists mentor_notes_student on mentor_notes (student_email);

-- Locked down: read and written only through the site's server routes (service role).
alter table mentor_notes enable row level security;
