-- Firm forums (/hiring/[firm]/forum): cohort-only questions and answers.
-- Paste into the Supabase SQL editor once. Only the service role touches this
-- table (RLS on, no policies), via app/api/hiring/route.ts.

create table if not exists public.hiring_posts (
  id uuid primary key default gen_random_uuid(),
  firm text not null,
  parent_id uuid references public.hiring_posts(id) on delete cascade,
  author_email text not null,
  author_name text,
  author_role text not null default 'member' check (author_role in ('team', 'mentor', 'member')),
  body text not null check (char_length(body) between 2 and 4000),
  pinned boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists hiring_posts_firm_idx on public.hiring_posts (firm, created_at desc);
create index if not exists hiring_posts_parent_idx on public.hiring_posts (parent_id);

alter table public.hiring_posts enable row level security;
