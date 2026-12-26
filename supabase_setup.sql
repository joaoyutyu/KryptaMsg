create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  phone text not null unique check (phone ~ '^55[0-9]{10,11}$'),
  public_key text,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists public_key text;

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
  created_at timestamptz not null default now()
);

alter table public.messages
  add column if not exists iv text;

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
grant update (name, public_key) on public.profiles to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;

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

drop policy if exists "Participants can view conversation messages" on public.messages;
create policy "Participants can view conversation messages"
  on public.messages for select to authenticated
  using (
    exists (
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

drop function if exists public.find_profile_by_phone(text);
create function public.find_profile_by_phone(phone_input text)
returns table (id uuid, name text, phone text, public_key text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;
  if phone_input !~ '^55[0-9]{10,11}$' then
    raise exception 'Telefone brasileiro inválido.';
  end if;

  return query
    select p.id, p.name, p.phone, p.public_key
    from public.profiles p
    where p.phone = phone_input
      and p.id <> (select auth.uid())
    limit 1;
end;
$$;

drop function if exists public.get_conversation_contact(uuid);
create function public.get_conversation_contact(conversation_uuid uuid)
returns table (id uuid, name text, phone text, public_key text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;

  return query
    select p.id, p.name, p.phone, p.public_key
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

revoke all on function public.find_profile_by_phone(text) from public, anon;
revoke all on function public.get_conversation_contact(uuid) from public, anon;
grant execute on function public.find_profile_by_phone(text) to authenticated;
grant execute on function public.get_conversation_contact(uuid) to authenticated;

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
end;
$$;
