-- Close the admin-only tables to the public Supabase key.
-- Run in the Supabase SQL editor ONLY AFTER the admin password fix is live:
-- the old /admin page read these tables from the browser and would show nothing.
-- The website itself uses the service role, which these rules do not affect.
-- Safe to run more than once.

begin;

-- 1. Server-only tables: no browser access at all.
do $$
declare t text; p record;
begin
  foreach t in array array['leads', 'resource_purchases', 'manual_access', 'roast_results'] loop
    execute format('alter table public.%I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- 2. consultation_leads: the "book a call" popup still submits from the browser,
--    so visitors may add a row, but nobody can read, change or delete one.
do $$
declare p record;
begin
  alter table public.consultation_leads enable row level security;
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'consultation_leads' loop
    execute format('drop policy %I on public.consultation_leads', p.policyname);
  end loop;
end $$;
revoke all on public.consultation_leads from anon, authenticated;
grant insert on public.consultation_leads to anon, authenticated;
create policy "visitors can submit a call request" on public.consultation_leads
  for insert to anon, authenticated with check (true);

commit;

-- Check: rls_on should be true for all five, and the only policy is the insert above.
select c.relname as table_name, c.relrowsecurity as rls_on,
       (select string_agg(policyname || ' (' || cmd || ')', ', ') from pg_policies p
         where p.schemaname = 'public' and p.tablename = c.relname) as policies
from pg_class c
where c.relnamespace = 'public'::regnamespace
  and c.relname in ('leads', 'resource_purchases', 'manual_access', 'roast_results', 'consultation_leads')
order by 1;
