-- ============================================================
-- ACQUISITION ATTRIBUTION (Aug 2026)
-- ============================================================
-- Why: three channels launch at once (Monday WhatsApp jobs drop, Instagram
-- Reels, TPO outreach) and nothing on the site records where a person came
-- from. Without this, signups go up and we cannot tell which channel did it.
--
-- Model: FIRST-TOUCH. We store the campaign that first brought someone to the
-- site, not the last page they happened to be on when they converted. A student
-- who arrives from a Reel, browses for a week, then signs up from a Google
-- search should be credited to the Reel — that is the click we paid for in
-- effort. last_* columns keep the most recent touch alongside it so we can see
-- assisted conversions later without a schema change.
--
-- Safe to run more than once.
-- ============================================================

-- ---------- 1. leads (email captures: casebooks, roast, 20years, feed) ----------
alter table public.leads add column if not exists utm_source    text;
alter table public.leads add column if not exists utm_medium    text;
alter table public.leads add column if not exists utm_campaign  text;
alter table public.leads add column if not exists utm_content   text;
alter table public.leads add column if not exists referrer      text;
alter table public.leads add column if not exists landing_path  text;
alter table public.leads add column if not exists last_utm_source text;

create index if not exists leads_utm_source_time_idx
  on public.leads (utm_source, created_at desc);


-- ---------- 2. consultation_leads (the homepage "book a call" form) ----------
alter table public.consultation_leads add column if not exists utm_source   text;
alter table public.consultation_leads add column if not exists utm_medium   text;
alter table public.consultation_leads add column if not exists utm_campaign text;
alter table public.consultation_leads add column if not exists utm_content  text;
alter table public.consultation_leads add column if not exists referrer     text;
alter table public.consultation_leads add column if not exists landing_path text;


-- ---------- 3. signup_attribution (authenticated signups) ----------
-- A separate table rather than columns on tracker_profiles: that row is
-- upserted from four different places (signup, login, OAuth callback, tracker
-- bootstrap) and adding attribution to each would race. This is written once,
-- by whichever of those the user hits first, and never updated after.
create table if not exists public.signup_attribution (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  email         text,
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  utm_content   text,
  referrer      text,
  landing_path  text,
  first_seen_at timestamptz,          -- when they first landed, not when they signed up
  created_at    timestamptz not null default now()
);

create index if not exists signup_attribution_source_time_idx
  on public.signup_attribution (utm_source, created_at desc);

alter table public.signup_attribution enable row level security;

-- Users may write and read only their own row. The admin dashboard reads with
-- the service role, which bypasses RLS.
drop policy if exists "own attribution insert" on public.signup_attribution;
create policy "own attribution insert" on public.signup_attribution
  for insert with check (auth.uid() = user_id);

drop policy if exists "own attribution select" on public.signup_attribution;
create policy "own attribution select" on public.signup_attribution
  for select using (auth.uid() = user_id);


-- ---------- 4. Convenience view: one row per channel ----------
-- Unions the two acquisition surfaces so the admin dashboard can answer
-- "what did each channel actually produce" in a single read.
-- security_invoker: the view obeys the RLS of leads/signup_attribution, so the public
-- anon key can't read lead counts through it. Admin reads it with the service role.
create or replace view public.attribution_rollup with (security_invoker = true) as
  select
    coalesce(nullif(utm_source, ''), 'direct') as source,
    coalesce(nullif(utm_medium, ''), '—')      as medium,
    coalesce(nullif(utm_campaign, ''), '—')    as campaign,
    'lead'::text                               as kind,
    created_at
  from public.leads
  union all
  select
    coalesce(nullif(utm_source, ''), 'direct'),
    coalesce(nullif(utm_medium, ''), '—'),
    coalesce(nullif(utm_campaign, ''), '—'),
    'signup'::text,
    created_at
  from public.signup_attribution;
