-- Paginated, time-framed leaderboard plus the caller's own rank.
-- Additive: codertype_leaderboard keeps working for older clients.
begin;

create index if not exists codertype_results_recent
    on public.results (created_at desc);

-- Start of the current board window in UTC; null means all time.
create or replace function public.codertype_leaderboard_since(timeframe text)
returns timestamptz
language sql
stable
set search_path = ''
as $function$
    select case timeframe
        when 'daily' then date_trunc('day', now() at time zone 'utc') at time zone 'utc'
        when 'weekly' then date_trunc('week', now() at time zone 'utc') at time zone 'utc'
        else null
    end;
$function$;

-- Best eligible result per user for the filters, ranked. Internal helper:
-- not executable by API roles, only through the definer functions below.
create or replace function public.codertype_leaderboard_ranked(
    lang text,
    mode_filter text,
    timeframe text
)
returns table (
    user_id uuid,
    rank bigint,
    username text,
    wpm double precision,
    accuracy double precision,
    language text,
    mode text,
    created_at timestamptz,
    total bigint
)
language sql
stable
set search_path = ''
as $function$
    with best as (
        select distinct on (r.user_id)
            r.user_id, r.wpm, r.accuracy, r.language, r.mode, r.created_at, r.id
        from public.results r
        where (lang is null or r.language = lang)
          and (mode_filter is null or r.mode = mode_filter)
          and (public.codertype_leaderboard_since(timeframe) is null
               or r.created_at >= public.codertype_leaderboard_since(timeframe))
          and r.wpm > 0 and r.wpm <= 1000
          and r.accuracy between 50 and 100
          and r.duration between 1 and 300
          and r.language in ('javascript', 'python', 'java', 'ruby', 'cpp', 'csharp', 'rust', 'swift', 'go')
          and r.mode in ('15s', '30s', '60s', '120s', 'infinite', 'short', 'medium', 'long')
        order by r.user_id, r.wpm desc, r.accuracy desc, r.created_at, r.id
    )
    select b.user_id,
           row_number() over (order by b.wpm desc, b.accuracy desc, b.created_at, b.id),
           p.username::text, b.wpm::double precision, b.accuracy::double precision,
           b.language::text, b.mode::text, b.created_at,
           count(*) over ()
    from best b
    join public.profiles p on p.id = b.user_id;
$function$;

-- Public page of the board. Never exposes user ids.
create or replace function public.codertype_leaderboard_page(
    lang text default null,
    mode_filter text default null,
    timeframe text default 'all',
    lim integer default 50,
    off integer default 0
)
returns table (
    rank bigint,
    username text,
    wpm double precision,
    accuracy double precision,
    language text,
    mode text,
    created_at timestamptz,
    total bigint
)
language sql
stable
security definer
set search_path = ''
as $function$
    select r.rank, r.username, r.wpm, r.accuracy, r.language, r.mode, r.created_at, r.total
    from public.codertype_leaderboard_ranked(lang, mode_filter, timeframe) r
    order by r.rank
    offset greatest(coalesce(off, 0), 0)
    limit least(greatest(coalesce(lim, 50), 0), 100);
$function$;

-- The signed-in caller's own entry on the board, if any.
create or replace function public.codertype_leaderboard_rank(
    lang text default null,
    mode_filter text default null,
    timeframe text default 'all'
)
returns table (
    rank bigint,
    username text,
    wpm double precision,
    accuracy double precision,
    language text,
    mode text,
    created_at timestamptz,
    total bigint
)
language sql
stable
security definer
set search_path = ''
as $function$
    select r.rank, r.username, r.wpm, r.accuracy, r.language, r.mode, r.created_at, r.total
    from public.codertype_leaderboard_ranked(lang, mode_filter, timeframe) r
    where r.user_id = (select auth.uid());
$function$;

revoke all on function public.codertype_leaderboard_since(text) from public;
grant execute on function public.codertype_leaderboard_since(text) to anon, authenticated;
revoke all on function public.codertype_leaderboard_ranked(text, text, text) from public, anon, authenticated;
revoke all on function public.codertype_leaderboard_page(text, text, text, integer, integer) from public;
grant execute on function public.codertype_leaderboard_page(text, text, text, integer, integer) to anon, authenticated;
revoke all on function public.codertype_leaderboard_rank(text, text, text) from public, anon;
grant execute on function public.codertype_leaderboard_rank(text, text, text) to authenticated;

commit;
