-- ════════════════════════════════════════════════════════════════════
-- 1:1 SESSIONS v2 — session types, mock-interview details, fixed 30 min.
-- Run AFTER sessions-schema.sql. Paste into the Supabase SQL editor → Run.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- Every slot is 30 minutes from now on.
alter table mentor_slots alter column duration_min set default 30;
update mentor_slots set duration_min = 30 where duration_min <> 30 and starts_at > now();

-- What the session is about + interview data captured at booking time.
alter table session_bookings add column if not exists session_type         text;
alter table session_bookings add column if not exists company              text;
alter table session_bookings add column if not exists role                 text;
alter table session_bookings add column if not exists interviewer_linkedin text;
alter table session_bookings add column if not exists jd_link              text;
create index if not exists session_bookings_type on session_bookings (session_type);

-- Booking function now also stores the session type + interview details.
drop function if exists book_mentor_slot(uuid, uuid, text, text, text, text);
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
  if not exists (select 1 from mentors m where m.id = s.mentor_id and m.active) then
    raise exception 'SLOT_NOT_FOUND';
  end if;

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
