---
name: supabase-revive
description: Diagnose and bring back the Beyond Campus Supabase project when it is "unhealthy" or pages like /admin, /mentor, /dashboard, /tracker won't load. Use when the founder says Supabase is down/unhealthy/slow, the site isn't loading data, or asks to restart Supabase.
---

# Revive Supabase (project jpznmvkngoeoeprrckiv)

Root cause so far (Dec 2026): free plan, **Nano** compute (~0.5 GB RAM) needing ~1.3 GB. It swaps, then Postgres + Auth stop answering while Storage stays up. Data size (80 MB) and app queries are NOT the cause; cleaning the DB does nothing. Permanent fix = bigger compute (Supabase Pro / Micro, or self-hosting). Billing changes need the founder; never touch billing.

## 1. Confirm it's really down (from the terminal, ~30 s)
```bash
cd "C:/Users/aanni/OneDrive/Desktop/careerlaunch"
URL=$(grep NEXT_PUBLIC_SUPABASE_URL .env.local | cut -d= -f2- | tr -d '"\r')
KEY=$(grep NEXT_PUBLIC_SUPABASE_ANON_KEY .env.local | cut -d= -f2- | tr -d '"\r')
curl -s -o /dev/null -w "auth %{http_code} %{time_total}s\n" -m 15 "$URL/auth/v1/health" -H "apikey: $KEY"
curl -s -o /dev/null -w "rest %{http_code} %{time_total}s\n" -m 15 "$URL/rest/v1/jobs?select=id&limit=1" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"
curl -s -o /dev/null -w "storage %{http_code} %{time_total}s\n" -m 15 "$URL/storage/v1/version" -H "apikey: $KEY"
```
- `000` after 15 s on auth/rest while storage is 200 = the memory-starved pattern. Go to step 2.
- All 200 and fast = Supabase is fine; look at Vercel / the app instead.
- Also glance at status.supabase.com: if there's a real incident in ap-south-1, restarting won't help; tell the founder and wait.

## 2. Restart the whole project (founder has authorised this: "restart whatever you want")
Use Claude in Chrome (founder is already logged in; never type credentials):
1. `tabs_context_mcp {createIfEmpty:true}` → navigate to
   `https://supabase.com/dashboard/project/jpznmvkngoeoeprrckiv/settings/general`, wait ~15 s.
2. `find` "Restart project button" → scroll to it. Click the main **Restart project** button
   (NOT the arrow's "Fast database reboot": that only restarts Postgres, and Auth is usually stuck too).
3. Modal "Restart project" → click red **Restart**. Page shows "Restarting…".
4. **Close the dashboard tab immediately.** The dashboard fires heavy catalog queries (15–20 s each when starved) and slows recovery.

## 3. Poll until healthy (expect ~6–8 minutes)
```bash
sleep 90; for i in $(seq 1 20); do
 A=$(curl -s -o /dev/null -w "%{http_code} %{time_total}" -m 10 "$URL/auth/v1/health" -H "apikey: $KEY")
 R=$(curl -s -o /dev/null -w "%{http_code} %{time_total}" -m 10 "$URL/rest/v1/jobs?select=id&limit=1" -H "apikey: $KEY" -H "Authorization: Bearer $KEY")
 echo "$(date +%T) auth $A | rest $R"; sleep 15; done
```
Normal sequence seen: `000` timeouts → `521`/`525` (services booting) → auth `200` → rest `503` for a few minutes → rest `200`. Don't panic at 503s; wait. Then check the site: `curl -sL -o /dev/null -w "%{http_code}\n" https://beyond-campus.in/mentor`.

## 4. Report to the founder in plain words
- That it's back (or not), how long it took, and that speed may still be slow (1–10 s per request) because the machine is still too small.
- It will likely recur; restarting is a stopgap. Recommend the compute upgrade again, briefly.
- If two restarts in a row don't bring it back within ~15 min → suggest a Supabase support ticket (dashboard ? → Contact support) with project ref, region ap-south-1, Free/Nano, symptoms and times.

## Don'ts
- Don't click "Run query" in the Supabase Assistant panel, don't change settings, compute or billing.
- Don't keep dashboard tabs open on a struggling project.
- Don't pause the project (free projects can be hard to unpause).
