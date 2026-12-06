-- ════════════════════════════════════════════════════════════════════
-- 1:1 SESSIONS — mentors publish slots, cohort members book them.
-- Paste this whole file into the Supabase SQL editor and click Run.
-- Safe to re-run. BEFORE running, edit the two admin emails at the bottom.
-- ════════════════════════════════════════════════════════════════════

-- People who can add/remove mentors and cohort members (founders).
create table if not exists platform_admins (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- Mentors. Added by an admin; the mentor then logs in with this email.
create table if not exists mentors (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  name       text not null,
  title      text,
  photo_url  text,
  meet_link  text,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- Who counts as a cohort member (enrollment happens off-site via Google Form).
create table if not exists cohort_members (
  email      text primary key,
  name       text,
  cohort     text,
  added_by   text,
  created_at timestamptz not null default now()
);

-- A bookable time a mentor is available. 'closed' = removed by the mentor.
create table if not exists mentor_slots (
  id           uuid primary key default gen_random_uuid(),
  mentor_id    uuid not null references mentors(id) on delete cascade,
  starts_at    timestamptz not null,
  duration_min int not null default 45 check (duration_min between 15 and 180),
  status       text not null default 'open' check (status in ('open', 'booked', 'closed')),
  created_at   timestamptz not null default now()
);
create unique index if not exists mentor_slots_one_live_per_time
  on mentor_slots (mentor_id, starts_at) where status <> 'closed';
create index if not exists mentor_slots_open_starts on mentor_slots (starts_at) where status = 'open';

-- A mentee's booking of a slot, plus the mentor's post-session action items.
create table if not exists session_bookings (
  id             uuid primary key default gen_random_uuid(),
  slot_id        uuid not null references mentor_slots(id) on delete cascade,
  mentor_id      uuid not null references mentors(id) on delete cascade,
  mentee_user_id uuid not null,
  mentee_email   text not null,
  mentee_name    text,
  topic          text not null,
  resume_link    text,
  status         text not null default 'booked' check (status in ('booked', 'completed', 'no_show', 'cancelled')),
  cancelled_by   text check (cancelled_by in ('mentee', 'mentor')),
  action_items   text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
-- A slot can only ever have one non-cancelled booking (no double booking).
create unique index if not exists session_bookings_one_live_per_slot
  on session_bookings (slot_id) where status <> 'cancelled';
create index if not exists session_bookings_mentee on session_bookings (lower(mentee_email));
create index if not exists session_bookings_mentor on session_bookings (mentor_id);

-- Locked down: the website reads/writes these only through its own server
-- routes (service role), never directly from the browser.
alter table platform_admins  enable row level security;
alter table mentors          enable row level security;
alter table cohort_members   enable row level security;
alter table mentor_slots     enable row level security;
alter table session_bookings enable row level security;

-- Atomic booking: locks the slot, enforces "one upcoming session per mentee",
-- creates the booking and marks the slot booked — all or nothing.
create or replace function book_mentor_slot(
  p_slot_id uuid, p_user_id uuid, p_email text, p_name text, p_topic text, p_resume text
) returns uuid
language plpgsql
as $$
declare
  s   mentor_slots%rowtype;
  bid uuid;
begin
  select * into s from mentor_slots where id = p_slot_id for update;
  if not found then raise exception 'SLOT_NOT_FOUND'; end if;
  if s.status <> 'open' then raise exception 'SLOT_TAKEN'; end if;
  if s.starts_at <= now() then raise exception 'SLOT_PAST'; end if;
  if not exists (select 1 from mentors m where m.id = s.mentor_id and m.active) then
    raise exception 'SLOT_NOT_FOUND';
  end if;

  -- serialise bookings per mentee so two tabs can't both slip through
  perform pg_advisory_xact_lock(hashtext(lower(p_email)));
  if exists (
    select 1 from session_bookings b
    join mentor_slots x on x.id = b.slot_id
    where lower(b.mentee_email) = lower(p_email)
      and b.status = 'booked'
      and x.starts_at + make_interval(mins => x.duration_min) > now()
  ) then
    raise exception 'HAS_UPCOMING';
  end if;

  insert into session_bookings (slot_id, mentor_id, mentee_user_id, mentee_email, mentee_name, topic, resume_link)
  values (s.id, s.mentor_id, p_user_id, lower(p_email), p_name, p_topic, p_resume)
  returning id into bid;

  update mentor_slots set status = 'booked' where id = s.id;
  return bid;
end;
$$;
revoke execute on function book_mentor_slot(uuid, uuid, text, text, text, text) from public, anon, authenticated;

-- ── EDIT THESE: the login emails of the two founders ─────────────────
insert into platform_admins (email) values
  (lower('ANIRUDH_LOGIN_EMAIL_HERE')),
  (lower('SANYA_LOGIN_EMAIL_HERE'))
on conflict do nothing;
