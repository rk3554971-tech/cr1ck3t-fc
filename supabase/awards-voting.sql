-- CR1CK3T FC Awards 2026 voting backend
-- Run this once in Supabase Dashboard -> SQL Editor.
-- The browser never accesses these tables directly; only the Vercel API
-- using the server-side service-role/secret key can read or write them.

create table if not exists public.awards_ballots (
  device_hash text primary key check (char_length(device_hash) = 64),
  ballot_id text not null unique,
  selections jsonb not null check (jsonb_typeof(selections) = 'object'),
  submitted_at timestamptz not null default now()
);

create table if not exists public.awards_vote_rate_limits (
  ip_hash text primary key check (char_length(ip_hash) = 64),
  window_start timestamptz not null default now(),
  attempts integer not null default 0
);

alter table public.awards_ballots enable row level security;
alter table public.awards_vote_rate_limits enable row level security;

revoke all on public.awards_ballots from anon, authenticated;
revoke all on public.awards_vote_rate_limits from anon, authenticated;
grant select, insert on public.awards_ballots to service_role;
grant select, insert, update on public.awards_vote_rate_limits to service_role;

create or replace function public.awards_vote_rate_limit(p_ip_hash text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.awards_vote_rate_limits (ip_hash, window_start, attempts)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update set
    attempts = case
      when public.awards_vote_rate_limits.window_start < now() - interval '1 hour' then 1
      else public.awards_vote_rate_limits.attempts + 1
    end,
    window_start = case
      when public.awards_vote_rate_limits.window_start < now() - interval '1 hour' then now()
      else public.awards_vote_rate_limits.window_start
    end
  returning attempts into v_count;
  return v_count;
end;
$$;

create or replace function public.awards_vote_results()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'totalBallots', (select count(*) from public.awards_ballots),
    'counts', coalesce((
      select jsonb_object_agg(category_id || ':' || contender, votes)
      from (
        select e.key as category_id, pick as contender, count(*) as votes
        from public.awards_ballots b
        cross join lateral jsonb_each(b.selections) e
        cross join lateral jsonb_array_elements_text(e.value) pick
        group by e.key, pick
      ) s
    ), '{}'::jsonb)
  );
$$;

revoke execute on function public.awards_vote_rate_limit(text) from public, anon, authenticated;
revoke execute on function public.awards_vote_results() from public, anon, authenticated;
grant execute on function public.awards_vote_rate_limit(text) to service_role;
grant execute on function public.awards_vote_results() to service_role;
