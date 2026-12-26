create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  phone text not null unique check (phone ~ '^55[0-9]{10,11}$'),
  public_id text,
  public_key text,
  avatar_id text not null default 'fox',
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists public_id text;

alter table public.profiles
  add column if not exists public_key text;

alter table public.profiles
  add column if not exists avatar_id text;

update public.profiles
set avatar_id = 'fox'
where avatar_id is null
  or avatar_id not in ('fox', 'owl', 'wolf', 'cat', 'bear', 'panther', 'tiger', 'falcon', 'octopus', 'rabbit');

alter table public.profiles
  alter column avatar_id set default 'fox',
  alter column avatar_id set not null;

alter table public.profiles
  drop constraint if exists profiles_avatar_id_check;
alter table public.profiles
  add constraint profiles_avatar_id_check
  check (avatar_id in ('fox', 'owl', 'wolf', 'cat', 'bear', 'panther', 'tiger', 'falcon', 'octopus', 'rabbit'));

create or replace function public.assign_profile_public_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  character_index integer;
begin
  if new.public_id is null or btrim(new.public_id) = '' then
    loop
      candidate := 'KM-';
      for character_index in 1..6 loop
        candidate := candidate
          || substr(alphabet, floor(random() * length(alphabet))::integer + 1, 1);
      end loop;
      exit when not exists (
        select 1
        from public.profiles p
        where p.public_id = candidate
      );
    end loop;
    new.public_id := candidate;
  end if;
  return new;
end;
$$;

drop trigger if exists assign_profile_public_id on public.profiles;
create trigger assign_profile_public_id
  before insert or update of public_id on public.profiles
  for each row execute function public.assign_profile_public_id();

update public.profiles
set public_id = null
where public_id is null or btrim(public_id) = '';

alter table public.profiles
  drop constraint if exists profiles_public_id_key;
alter table public.profiles
  add constraint profiles_public_id_key unique (public_id);
alter table public.profiles
  alter column public_id set not null;

alter table public.profiles
  drop constraint if exists profiles_public_id_format_check;
alter table public.profiles
  add constraint profiles_public_id_format_check
  check (public_id ~ '^KM-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$');

alter table public.profiles
  drop constraint if exists profiles_public_key_size_check;
alter table public.profiles
  add constraint profiles_public_key_size_check
  check (public_key is null or char_length(public_key) between 1 and 2048);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user1_id uuid not null references auth.users (id) on delete cascade,
  user2_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint conversations_distinct_users check (user1_id < user2_id),
  constraint conversations_unique_pair unique (user1_id, user2_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  iv text,
  delivered_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.conversations replica identity full;
alter table public.messages replica identity full;

alter table public.messages
  add column if not exists iv text;
alter table public.messages
  add column if not exists delivered_at timestamptz;
alter table public.messages
  add column if not exists read_at timestamptz;

alter table public.messages
  drop constraint if exists messages_body_check;
alter table public.messages
  drop constraint if exists messages_body_ciphertext_length_check;
-- 1000 Unicode characters can use 4000 UTF-8 bytes; with the GCM tag, Base64 uses at most 5356 characters.
alter table public.messages
  add constraint messages_body_ciphertext_length_check
  check (char_length(body) between 1 and 5356);

alter table public.messages
  drop constraint if exists messages_iv_base64_check;
alter table public.messages
  add constraint messages_iv_base64_check
  check (iv is null or iv ~ '^[A-Za-z0-9+/]{16}$');

create index if not exists messages_conversation_created_at_idx
  on public.messages (conversation_id, created_at);

create index if not exists messages_created_at_idx
  on public.messages (created_at);

create or replace function public.delete_expired_messages()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.messages
  where created_at < now() - interval '7 days';
end;
$$;

revoke all on function public.delete_expired_messages() from public, anon, authenticated;

create or replace function public.cleanup_expired_messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.delete_expired_messages();
  return null;
end;
$$;

revoke all on function public.cleanup_expired_messages_after_insert() from public, anon, authenticated;

drop trigger if exists messages_cleanup_expired_after_insert on public.messages;
create trigger messages_cleanup_expired_after_insert
  after insert on public.messages
  for each statement
  execute function public.cleanup_expired_messages_after_insert();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text := btrim(coalesce(new.raw_user_meta_data ->> 'name', ''));
  profile_phone text := coalesce(new.raw_user_meta_data ->> 'phone', '');
begin
  if char_length(profile_name) not between 1 and 60 then
    raise exception 'Nome deve ter entre 1 e 60 caracteres.';
  end if;
  if profile_phone !~ '^55[0-9]{10,11}$' then
    raise exception 'Telefone brasileiro inválido.';
  end if;

  insert into public.profiles (id, name, phone)
  values (new.id, profile_name, profile_phone);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

revoke all on public.profiles from public, anon, authenticated;
revoke all on public.conversations from public, anon, authenticated;
revoke all on public.messages from public, anon, authenticated;

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant update (name, public_key, avatar_id) on public.profiles to authenticated;
grant select, insert, delete on public.conversations to authenticated;
grant select on public.messages to authenticated;
grant insert (conversation_id, sender_id, body, iv) on public.messages to authenticated;
grant delete on public.messages to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Users can update their own profile name" on public.profiles;
create policy "Users can update their own profile name"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "Participants can view their conversations" on public.conversations;
create policy "Participants can view their conversations"
  on public.conversations for select to authenticated
  using (
    user1_id = (select auth.uid())
    or user2_id = (select auth.uid())
  );

drop policy if exists "Participants can create their conversations" on public.conversations;
create policy "Participants can create their conversations"
  on public.conversations for insert to authenticated
  with check (
    user1_id < user2_id
    and (
      user1_id = (select auth.uid())
      or user2_id = (select auth.uid())
    )
  );

drop policy if exists "Participants can delete their conversations" on public.conversations;
create policy "Participants can delete their conversations"
  on public.conversations for delete to authenticated
  using (
    user1_id = (select auth.uid())
    or user2_id = (select auth.uid())
  );

drop policy if exists "Participants can view conversation messages" on public.messages;
create policy "Participants can view conversation messages"
  on public.messages for select to authenticated
  using (
    messages.created_at >= now() - interval '7 days'
    and exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (
          c.user1_id = (select auth.uid())
          or c.user2_id = (select auth.uid())
        )
    )
  );

drop policy if exists "Participants can send text messages" on public.messages;
create policy "Participants can send text messages"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and iv is not null
    and body ~ '^[A-Za-z0-9+/]+={0,2}$'
    and exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (
          c.user1_id = (select auth.uid())
          or c.user2_id = (select auth.uid())
        )
    )
  );

drop policy if exists "Participants can delete their sent messages" on public.messages;
create policy "Participants can delete their sent messages"
  on public.messages for delete to authenticated
  using (
    sender_id = (select auth.uid())
    and exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (
          c.user1_id = (select auth.uid())
          or c.user2_id = (select auth.uid())
        )
    )
  );

drop function if exists public.find_profile_by_phone(text);
drop function if exists public.find_profile_by_public_id(text);
create function public.find_profile_by_public_id(public_id_input text)
returns table (id uuid, name text, public_id text, public_key text, avatar_id text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_public_id text := upper(btrim(coalesce(public_id_input, '')));
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;
  if normalized_public_id !~ '^KM-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$' then
    raise exception 'ID público KryptaMsg inválido.';
  end if;

  return query
    select p.id, p.name, p.public_id, p.public_key, p.avatar_id
    from public.profiles p
    where p.public_id = normalized_public_id
      and p.id <> (select auth.uid())
    limit 1;
end;
$$;

drop function if exists public.get_conversation_contact(uuid);
create function public.get_conversation_contact(conversation_uuid uuid)
returns table (id uuid, name text, public_id text, public_key text, avatar_id text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;

  return query
    select p.id, p.name, p.public_id, p.public_key, p.avatar_id
    from public.conversations c
    join public.profiles p
      on p.id = case
        when c.user1_id = (select auth.uid()) then c.user2_id
        else c.user1_id
      end
    where c.id = conversation_uuid
      and (
        c.user1_id = (select auth.uid())
        or c.user2_id = (select auth.uid())
      );
end;
$$;

drop function if exists public.mark_messages_delivered(uuid);
create function public.mark_messages_delivered(conversation_uuid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;
  if not exists (
    select 1
    from public.conversations c
    where c.id = conversation_uuid
      and (
        c.user1_id = (select auth.uid())
        or c.user2_id = (select auth.uid())
      )
  ) then
    raise exception 'Conversa não encontrada ou acesso não permitido.';
  end if;

  update public.messages m
  set delivered_at = coalesce(m.delivered_at, now())
  where m.conversation_id = conversation_uuid
    and m.sender_id <> (select auth.uid())
    and m.delivered_at is null
    and m.created_at >= now() - interval '7 days';
end;
$$;

drop function if exists public.mark_messages_read(uuid);
create function public.mark_messages_read(conversation_uuid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;
  if not exists (
    select 1
    from public.conversations c
    where c.id = conversation_uuid
      and (
        c.user1_id = (select auth.uid())
        or c.user2_id = (select auth.uid())
      )
  ) then
    raise exception 'Conversa não encontrada ou acesso não permitido.';
  end if;

  update public.messages m
  set delivered_at = coalesce(m.delivered_at, now()),
      read_at = coalesce(m.read_at, now())
  where m.conversation_id = conversation_uuid
    and m.sender_id <> (select auth.uid())
    and m.read_at is null
    and m.created_at >= now() - interval '7 days';
end;
$$;

revoke all on function public.assign_profile_public_id() from public, anon, authenticated;
revoke all on function public.find_profile_by_public_id(text) from public, anon;
revoke all on function public.get_conversation_contact(uuid) from public, anon;
revoke all on function public.mark_messages_delivered(uuid) from public, anon;
revoke all on function public.mark_messages_read(uuid) from public, anon;
grant execute on function public.find_profile_by_public_id(text) to authenticated;
grant execute on function public.get_conversation_contact(uuid) to authenticated;
grant execute on function public.mark_messages_delivered(uuid) to authenticated;
grant execute on function public.mark_messages_read(uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'messages'
    )
  then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'conversations'
    )
  then
    execute 'alter publication supabase_realtime add table public.conversations';
  end if;
end;
$$;

do $$
declare
  existing_job_id bigint;
begin
  if exists (
    select 1
    from pg_catalog.pg_extension
    where extname = 'pg_cron'
  ) then
    select jobid
      into existing_job_id
    from cron.job
    where jobname = 'kryptamsg-delete-expired-messages'
      and username = current_user
    order by jobid
    limit 1;

    if existing_job_id is not null then
      perform cron.unschedule(existing_job_id);
    end if;

    perform cron.schedule(
      'kryptamsg-delete-expired-messages',
      '0 * * * *',
      'select public.delete_expired_messages();'
    );
  else
    raise notice 'pg_cron is not enabled. Expired messages are also removed when a new message is inserted, while RLS hides them after seven days.';
  end if;
exception
  when undefined_table or invalid_schema_name or undefined_function or insufficient_privilege then
    raise notice 'Could not schedule pg_cron cleanup: %', sqlerrm;
end;
$$;
