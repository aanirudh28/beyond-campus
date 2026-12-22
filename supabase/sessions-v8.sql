-- ════════════════════════════════════════════════════════════════════
-- v8: mentor reschedules with student-only slots + "urgent interview" requests.
-- Run AFTER sessions-v7.sql. Paste into the Supabase SQL editor, then Run.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- A slot a mentor opened just for one student (reschedule / urgent interview).
-- NULL = a normal slot anyone allocated to that mentor can book.
alter table mentor_slots add column if not exists reserved_for text;

-- A student with an urgent interview and no slot that works asks their mentor for time.
create table if not exists urgent_requests (
  id                   uuid primary key default gen_random_uuid(),
  mentor_id            uuid references mentors(id) on delete set null,
  email                text not null,
  name                 text,
  company              text not null,
  role                 text not null,
  interviewer_name     text,
  recruiter_name       text,
  interviewer_linkedin text,
  jd_link              text,
  interview_date       text,
  interview_time       text,
  notes                text,
  resume_link          text,
  status               text not null default 'open' check (status in ('open', 'handled')),
  created_at           timestamptz not null default now()
);
create index if not exists idx_urgent_mentor on urgent_requests(mentor_id, status);
create index if not exists idx_urgent_email on urgent_requests(lower(email), status);
alter table urgent_requests enable row level security;

-- Booking: a slot reserved for you can be booked even while you already hold
-- another upcoming session (an urgent mock can't wait for the next 1:1).
create or replace function book_mentor_slot(
  p_slot_id uuid, p_user_id uuid, p_email text, p_name text, p_topic text, p_resume text,
  p_type text, p_company text, p_role text, p_interviewer text, p_jd text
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
  if s.reserved_for is not null and lower(s.reserved_for) <> lower(p_email) then raise exception 'SLOT_NOT_FOUND'; end if;
  if not exists (select 1 from mentors m where m.id = s.mentor_id and m.active) then
    raise exception 'SLOT_NOT_FOUND';
  end if;

  perform pg_advisory_xact_lock(hashtext(lower(p_email)));
  if s.reserved_for is null and exists (
    select 1 from session_bookings b
    join mentor_slots x on x.id = b.slot_id
    where lower(b.mentee_email) = lower(p_email)
      and b.status = 'booked'
      and x.starts_at + make_interval(mins => x.duration_min) > now()
  ) then
    raise exception 'HAS_UPCOMING';
  end if;

  insert into session_bookings (slot_id, mentor_id, mentee_user_id, mentee_email, mentee_name, topic, resume_link,
                                session_type, company, role, interviewer_linkedin, jd_link)
  values (s.id, s.mentor_id, p_user_id, lower(p_email), p_name, p_topic, p_resume,
          p_type, p_company, p_role, p_interviewer, p_jd)
  returning id into bid;

  update mentor_slots set status = 'booked' where id = s.id;
  return bid;
end;
$$;
revoke execute on function book_mentor_slot(uuid, uuid, text, text, text, text, text, text, text, text, text) from public, anon, authenticated;
