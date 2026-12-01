-- Baseline for a fresh Supabase project and an additive upgrade for the
-- existing profiles and results tables. The legacy RPCs remain available.
begin;

create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    username text not null unique,
    avatar_url text
);

create table if not exists public.results (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles (id) on delete cascade,
    wpm double precision not null,
    accuracy double precision not null,
    language text not null,
    mode text not null,
    duration double precision not null,
    created_at timestamptz not null default now()
);

-- The original schema used an integer duration. Existing decimal columns
-- already support the API and can stay in place.
do $migration$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'public' and table_name = 'results'
          and column_name = 'duration' and data_type in ('smallint', 'integer', 'bigint')
    ) then
        alter table public.results alter column duration type double precision;
    end if;
end;
$migration$;

-- Keep historical rows readable even if they predate these checks.
alter table public.results
    add column if not exists run_id uuid,
    add constraint codertype_valid_result check (
        user_id is not null
        and wpm is not null and wpm between 0 and 1000
        and accuracy is not null and accuracy between 0 and 100
        and duration is not null and duration > 0 and duration < 'Infinity'::double precision
        and language is not null and language in (
            'javascript', 'python', 'java', 'ruby', 'cpp', 'csharp', 'rust', 'swift', 'go'
        )
        and mode is not null and mode in (
            '15s', '30s', '60s', '120s', 'infinite', 'short', 'medium', 'long'
        )
    ) not valid;

create unique index if not exists codertype_results_run
    on public.results (user_id, run_id);
create index if not exists codertype_results_history
    on public.results (user_id, created_at desc, id desc);

alter table public.profiles enable row level security;
alter table public.results enable row level security;

grant select on public.profiles to authenticated;
grant select, insert on public.results to authenticated;

-- Restrictive policies also apply when a project has older permissive policies.
create policy codertype_profiles_read on public.profiles for select to authenticated
    using (id = (select auth.uid()));
create policy codertype_profiles_owner_guard on public.profiles
    as restrictive for all to anon, authenticated
    using (id = (select auth.uid()))
    with check (id = (select auth.uid()));

create policy codertype_results_read on public.results for select to authenticated
    using (user_id = (select auth.uid()));
create policy codertype_results_write on public.results for insert to authenticated
    with check (user_id = (select auth.uid()));
create policy codertype_results_owner_guard on public.results
    as restrictive for all to anon, authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

create function public.codertype_create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
    insert into public.profiles (id, username, avatar_url)
    values (
        new.id,
        coalesce(
            nullif(left(btrim(new.raw_user_meta_data ->> 'username'), 30), ''),
            nullif(left(btrim(new.raw_user_meta_data ->> 'user_name'), 30), ''),
            'user-' || left(replace(gen_random_uuid()::text, '-', ''), 24)
        ),
        new.raw_user_meta_data ->> 'avatar_url'
    )
    on conflict do nothing;

    if not found then
        -- A legacy trigger may have created the profile, or the name may be taken.
        insert into public.profiles (id, username, avatar_url)
        values (
            new.id,
            'user-' || left(replace(gen_random_uuid()::text, '-', ''), 24),
            new.raw_user_meta_data ->> 'avatar_url'
        )
        on conflict (id) do nothing;
    end if;
    return new;
end;
$function$;

revoke all on function public.codertype_create_profile() from public, anon, authenticated;

create trigger zz_codertype_create_profile
    after insert on auth.users
    for each row execute function public.codertype_create_profile();

-- Existing accounts missing a profile can submit results after the upgrade.
insert into public.profiles (id, username)
select u.id, 'user-' || left(replace(gen_random_uuid()::text, '-', ''), 24)
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- Only return the fields intended for the public leaderboard.
create function public.codertype_leaderboard(
    lang text default null,
    mode_filter text default null,
    lim integer default 50
)
returns table (username text, wpm double precision, accuracy double precision, language text, mode text)
language sql
stable
security definer
set search_path = ''
as $function$
    with best as (
        select distinct on (r.user_id)
            r.user_id, r.wpm, r.accuracy, r.language, r.mode, r.created_at, r.id
        from public.results r
        where (lang is null or r.language = lang)
          and (mode_filter is null or r.mode = mode_filter)
          and r.wpm > 0 and r.wpm <= 1000
          and r.accuracy between 50 and 100
          and r.duration between 1 and 300
          and r.language in ('javascript', 'python', 'java', 'ruby', 'cpp', 'csharp', 'rust', 'swift', 'go')
          and r.mode in ('15s', '30s', '60s', '120s', 'infinite', 'short', 'medium', 'long')
        order by r.user_id, r.wpm desc, r.accuracy desc, r.created_at, r.id
    )
    select p.username::text, b.wpm::double precision, b.accuracy::double precision,
           b.language::text, b.mode::text
    from best b
    join public.profiles p on p.id = b.user_id
    order by b.wpm desc, b.accuracy desc, b.created_at, b.id
    limit least(greatest(coalesce(lim, 50), 0), 100);
$function$;

-- SECURITY INVOKER keeps this function subject to the caller's RLS policies.
create function public.codertype_user_stats()
returns table (tests_completed bigint, avg_wpm numeric, best_wpm numeric, avg_accuracy numeric)
language sql
stable
set search_path = ''
as $function$
    select count(*),
           round(avg(r.wpm) filter (where r.wpm between 0 and 1000)::numeric, 2),
           round(max(r.wpm) filter (where r.wpm between 0 and 1000)::numeric, 2),
           round(avg(r.accuracy) filter (where r.accuracy between 0 and 100)::numeric, 2)
    from public.results r
    where r.user_id = (select auth.uid());
$function$;

revoke all on function public.codertype_leaderboard(text, text, integer) from public;
grant execute on function public.codertype_leaderboard(text, text, integer) to anon, authenticated;
revoke all on function public.codertype_user_stats() from public, anon;
grant execute on function public.codertype_user_stats() to authenticated;

commit;
