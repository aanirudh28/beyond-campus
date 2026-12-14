-- ════════════════════════════════════════════════════════════════════
-- v7: alumni referral network + interview debriefs (question bank).
-- Run AFTER sessions-v6.sql. Paste into the Supabase SQL editor, then Run.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- Placed students can opt in to help juniors (referrals / advice) for that offer's company.
alter table placements add column if not exists referrals_open boolean not null default false;
alter table placements add column if not exists help_note text;
alter table placements add column if not exists linkedin text;

-- A cohort student asking an alum for an intro. The alum's email is only shared once they accept.
create table if not exists intro_requests (
  id              uuid primary key default gen_random_uuid(),
  placement_id    uuid not null references placements(id) on delete cascade,
  alum_email      text not null,
  requester_email text not null,
  requester_name  text,
  message         text not null,
  resume_link     text,
  status          text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at      timestamptz not null default now(),
  responded_at    timestamptz
);
create index if not exists idx_intro_alum on intro_requests(alum_email, status);
create index if not exists idx_intro_requester on intro_requests(requester_email, status);
create unique index if not exists uq_intro_pair on intro_requests(placement_id, requester_email);
alter table intro_requests enable row level security;

-- What a real interview asked. Shared anonymously (company-wise) unless the student opts out.
create table if not exists interview_debriefs (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references auth.users(id) on delete set null,
  email          text not null,
  company        text not null,
  company_key    text not null,            -- lower(trim(company)) for matching
  role           text,
  round          text,
  interview_date date,
  questions      text[] not null default '{}',
  difficulty     int check (difficulty between 1 and 5),
  outcome        text not null default 'awaiting' check (outcome in ('awaiting','next_round','offer','rejected')),
  tips           text,
  share          boolean not null default true,
  created_at     timestamptz not null default now()
);
create index if not exists idx_debrief_company on interview_debriefs(company_key, created_at desc);
create index if not exists idx_debrief_email on interview_debriefs(email);
alter table interview_debriefs enable row level security;
-- no policies on either table: only service-role API routes read/write them
