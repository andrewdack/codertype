-- Neutralizes legacy objects superseded by the codertype migration and tightens
-- the schema the original migration could not alter in place.
begin;

-- auth.users triggers cannot be dropped by the migration role (supabase_auth_admin
-- owns the table). Neutralize the legacy handler instead; the trigger still fires
-- but does nothing, and codertype_create_profile owns profile creation.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
    return new;
end;
$function$;

-- Superseded by codertype_leaderboard; revoke rather than drop to avoid taking
-- an exclusive lock while the API may still call it.
revoke all on function public.get_leaderboard(text, text, integer) from public, anon, authenticated;

-- ids always come from auth.users; usernames always come from the trigger.
alter table public.profiles
    alter column id drop default,
    alter column username drop default,
    alter column username set not null,
    add constraint profiles_username_unique unique (username);

-- Results always carry real values; remove the meaningless random user_id
-- default that could attribute rows to nonexistent users.
alter table public.results
    alter column user_id drop default,
    alter column user_id set not null,
    alter column wpm set not null,
    alter column accuracy set not null,
    alter column language set not null,
    alter column mode set not null,
    alter column duration set not null,
    validate constraint codertype_valid_result;

-- Referential integrity the original schema never declared.
alter table public.profiles
    add constraint profiles_id_fkey foreign key (id)
    references auth.users (id) on delete cascade;
alter table public.results
    add constraint results_user_id_fkey foreign key (user_id)
    references public.profiles (id) on delete cascade;

commit;
