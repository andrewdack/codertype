-- Account management for /account: rename, test-start counter and a guarded
-- "delete all results". Every function acts only on the caller's own rows.
begin;

alter table public.profiles
    add column if not exists tests_started bigint not null default 0;

-- Usernames: 3-30 chars of letters, digits, "_", "-" or ".", unique ignoring case.
create function public.codertype_set_username(new_username text)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
    uid uuid := (select auth.uid());
    name text := btrim(coalesce(new_username, ''));
begin
    if uid is null then
        raise exception 'not authenticated' using errcode = '42501';
    end if;
    if name !~ '^[A-Za-z0-9_.-]{3,30}$' then
        raise exception 'invalid username' using errcode = '22023';
    end if;
    if exists (
        select 1 from public.profiles p
        where lower(p.username) = lower(name) and p.id <> uid
    ) then
        raise exception 'username taken' using errcode = '23505';
    end if;

    update public.profiles set username = name where id = uid;
    if not found then
        raise exception 'profile not found' using errcode = 'P0002';
    end if;
    return name;
end;
$function$;

-- Called when a test starts so /account can show tests started vs completed.
create function public.codertype_record_test_start()
returns bigint
language sql
security definer
set search_path = ''
as $function$
    update public.profiles
    set tests_started = tests_started + 1
    where id = (select auth.uid())
    returning tests_started;
$function$;

-- Deletes every result of the caller. The leaderboard reads from the same
-- table, so the caller's entries disappear with them.
create function public.codertype_delete_my_results()
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
    uid uuid := (select auth.uid());
    deleted bigint;
begin
    if uid is null then
        raise exception 'not authenticated' using errcode = '42501';
    end if;
    delete from public.results where user_id = uid;
    get diagnostics deleted = row_count;
    return deleted;
end;
$function$;

revoke all on function public.codertype_set_username(text) from public, anon;
revoke all on function public.codertype_record_test_start() from public, anon;
revoke all on function public.codertype_delete_my_results() from public, anon;
grant execute on function public.codertype_set_username(text) to authenticated;
grant execute on function public.codertype_record_test_start() to authenticated;
grant execute on function public.codertype_delete_my_results() to authenticated;

commit;
