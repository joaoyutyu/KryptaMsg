-- Disable the previous retention job before changing any message data.
do $$
declare
  job record;
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    for job in execute 'select jobid from cron.job where jobname = $1'
      using 'kryptamsg-delete-expired-messages'
    loop
      perform cron.unschedule(job.jobid);
    end loop;
  end if;
end;
$$;

create table if not exists public.email_confirmations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  email text not null,
  token text not null unique,
  purpose text not null check (purpose in ('signup', 'login')),
  confirmed boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists email_confirmations_token_idx on public.email_confirmations(token);
create index if not exists email_confirmations_expires_at_idx on public.email_confirmations(expires_at);

alter table public.email_confirmations enable row level security;

drop policy if exists "Public can verify confirmation tokens" on public.email_confirmations;
drop policy if exists "Users can insert their own email confirmations" on public.email_confirmations;
drop policy if exists "Users can read their own email confirmations" on public.email_confirmations;
drop policy if exists "Users can update their own email confirmations" on public.email_confirmations;

revoke all on table public.email_confirmations from public, anon, authenticated;
grant all on table public.email_confirmations to service_role;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  phone text unique check (phone ~ '^55[0-9]{10,11}$'),
  public_id text,
  public_key text,
  avatar_id text not null default 'fox',
  created_at timestamptz not null default now()
);

alter table public.profiles
  alter column phone drop not null;

alter table public.profiles
  add column if not exists public_id text;

alter table public.profiles
  add column if not exists public_key text;

alter table public.profiles
  add column if not exists avatar_id text;

alter table public.profiles
  add column if not exists active_session_id text,
  add column if not exists session_updated_at timestamptz,
  add column if not exists sync_contacts_enabled boolean not null default true;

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

create table if not exists public.saved_contacts (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  contact_id uuid not null references public.profiles (id) on delete cascade,
  contact_public_id text not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, contact_id),
  check (owner_id <> contact_id)
);

alter table public.saved_contacts enable row level security;
revoke all on public.saved_contacts from public, anon, authenticated;
grant select, insert, update, delete on public.saved_contacts to authenticated;

drop policy if exists "Owners view saved contacts" on public.saved_contacts;
create policy "Owners view saved contacts" on public.saved_contacts
  for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists "Owners insert saved contacts" on public.saved_contacts;
create policy "Owners insert saved contacts" on public.saved_contacts
  for insert to authenticated with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.sync_contacts_enabled)
  );
drop policy if exists "Owners update saved contacts" on public.saved_contacts;
create policy "Owners update saved contacts" on public.saved_contacts
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.sync_contacts_enabled)
  );
drop policy if exists "Owners delete saved contacts" on public.saved_contacts;
create policy "Owners delete saved contacts" on public.saved_contacts
  for delete to authenticated using (owner_id = (select auth.uid()));

create or replace function public.set_saved_contact_public_id()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  select p.public_id into new.contact_public_id from public.profiles p where p.id = new.contact_id;
  if new.contact_public_id is null then
    raise exception 'Contato não encontrado.';
  end if;
  return new;
end;
$$;
revoke all on function public.set_saved_contact_public_id() from public, anon, authenticated;
drop trigger if exists set_saved_contact_public_id on public.saved_contacts;
create trigger set_saved_contact_public_id before insert or update of contact_id, contact_public_id
  on public.saved_contacts for each row execute function public.set_saved_contact_public_id();

create table if not exists public.blocked_users (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.blocked_users enable row level security;
revoke all on public.blocked_users from public, anon, authenticated;
grant select, insert, delete on public.blocked_users to authenticated;

drop policy if exists "Users manage their own blocks" on public.blocked_users;
create policy "Users manage their own blocks" on public.blocked_users
  for all to authenticated
  using (blocker_id = (select auth.uid()))
  with check (blocker_id = (select auth.uid()));

create or replace function public.get_conversation_block_status(conversation_uuid uuid)
returns table (blocked_by_me boolean, blocked_by_contact boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  other_user uuid;
begin
  select case when c.user1_id = auth.uid() then c.user2_id else c.user1_id end
  into other_user
  from public.conversations c
  where c.id = conversation_uuid
    and (c.user1_id = auth.uid() or c.user2_id = auth.uid());
  if auth.uid() is null or other_user is null then
    raise exception 'Conversa não encontrada ou acesso não permitido.';
  end if;
  return query select
    exists (select 1 from public.blocked_users b where b.blocker_id = auth.uid() and b.blocked_id = other_user),
    exists (select 1 from public.blocked_users b where b.blocker_id = other_user and b.blocked_id = auth.uid());
end;
$$;

create or replace function public.list_blocked_contacts()
returns table (id uuid, name text, public_id text, avatar_id text)
language sql
security definer
set search_path = ''
as $$
  select p.id, p.name, p.public_id, p.avatar_id
  from public.blocked_users b join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by p.name, p.id;
$$;

revoke all on function public.get_conversation_block_status(uuid) from public, anon;
revoke all on function public.list_blocked_contacts() from public, anon;
grant execute on function public.get_conversation_block_status(uuid) to authenticated;
grant execute on function public.list_blocked_contacts() to authenticated;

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

alter table public.conversations
  add column if not exists last_message_at timestamptz;

update public.conversations c
set last_message_at = greatest(c.last_message_at, latest.created_at)
from (
  select conversation_id, max(created_at) as created_at
  from public.messages
  group by conversation_id
) latest
where c.id = latest.conversation_id
  and (c.last_message_at is null or latest.created_at > c.last_message_at);

create or replace function public.update_conversation_last_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
  set last_message_at = greatest(last_message_at, new.created_at)
  where id = new.conversation_id;
  return new;
end;
$$;

revoke all on function public.update_conversation_last_message() from public, anon, authenticated;
drop trigger if exists update_conversation_last_message on public.messages;
create trigger update_conversation_last_message
  after insert on public.messages
  for each row execute function public.update_conversation_last_message();

alter table public.conversations replica identity full;
alter table public.messages replica identity full;

alter table public.messages
  add column if not exists iv text;
alter table public.messages
  add column if not exists delivered_at timestamptz;
alter table public.messages
  add column if not exists read_at timestamptz;
alter table public.messages
  add column if not exists sender_saved boolean not null default false;
alter table public.messages
  add column if not exists recipient_saved boolean not null default false;
alter table public.messages
  add column if not exists msg_type text not null default 'text';
alter table public.messages
  add column if not exists audio_path text;
alter table public.messages
  add column if not exists audio_duration_sec integer;
alter table public.messages
  add column if not exists audio_downloaded_at timestamptz;

alter table public.messages drop constraint if exists messages_audio_fields_check;
alter table public.messages add constraint messages_audio_fields_check check (
  (msg_type = 'text' and audio_path is null and audio_duration_sec is null and audio_downloaded_at is null)
  or (msg_type = 'audio' and audio_duration_sec is not null and audio_duration_sec between 1 and 30
      and ((audio_path is not null and audio_path = conversation_id::text || '/' || id::text and audio_downloaded_at is null)
        or (audio_path is null and audio_downloaded_at is not null)))
);

insert into storage.buckets (id, name, public, file_size_limit)
values ('voice-messages', 'voice-messages', false, 524288)
on conflict (id) do update set public = false, file_size_limit = 524288;

drop policy if exists "Voice participants can download" on storage.objects;
create policy "Voice participants can download" on storage.objects for select to authenticated
using (bucket_id = 'voice-messages' and exists (
  select 1 from public.conversations c
  where c.id::text = (storage.foldername(name))[1]
    and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
));
drop policy if exists "Voice senders can upload" on storage.objects;
create policy "Voice senders can upload" on storage.objects for insert to authenticated
with check (bucket_id = 'voice-messages' and exists (
  select 1 from public.messages m where m.audio_path = name
    and m.msg_type = 'audio' and m.sender_id = auth.uid()
));
drop policy if exists "Voice participants can delete" on storage.objects;
create policy "Voice participants can delete" on storage.objects for delete to authenticated
using (bucket_id = 'voice-messages' and exists (
  select 1 from public.conversations c
  where c.id::text = (storage.foldername(name))[1]
    and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
));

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

drop trigger if exists messages_cleanup_expired_after_insert on public.messages;
drop function if exists public.cleanup_expired_messages_after_insert();
drop function if exists public.delete_expired_messages();

create table if not exists public.message_events (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  message_id uuid not null,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  actor_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('delivered', 'read', 'delete')),
  created_at timestamptz not null default now()
);
create index if not exists message_events_recipient_idx
  on public.message_events (recipient_id, created_at);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text := btrim(coalesce(new.raw_user_meta_data ->> 'name', ''));
begin
  if tg_op = 'UPDATE' and exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;
  if new.email is null or btrim(new.email) = '' then
    raise exception 'Novos cadastros exigem um e-mail.';
  end if;

  if new.email_confirmed_at is null then
    return new;
  end if;
  if profile_name = '' then
    profile_name := 'Usuário';
  end if;
  if char_length(profile_name) not between 1 and 60 then
    raise exception 'Nome deve ter entre 1 e 60 caracteres.';
  end if;
  insert into public.profiles (id, name)
  values (new.id, profile_name);
  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.message_events enable row level security;

revoke all on public.profiles from public, anon, authenticated;
revoke all on public.conversations from public, anon, authenticated;
revoke all on public.messages from public, anon, authenticated;
revoke all on public.message_events from public, anon, authenticated;

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant update (name, public_key, avatar_id, active_session_id, session_updated_at, sync_contacts_enabled) on public.profiles to authenticated;
grant select, insert on public.conversations to authenticated;
grant select on public.messages to authenticated;
grant insert (id, conversation_id, sender_id, body, iv, sender_saved, msg_type, audio_path, audio_duration_sec) on public.messages to authenticated;
grant select, delete on public.message_events to authenticated;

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
    and sender_saved
    and not recipient_saved
    and iv is not null
    and body ~ '^[A-Za-z0-9+/]+={0,2}$'
    and (msg_type = 'text' or (msg_type = 'audio' and audio_path = conversation_id::text || '/' || id::text))
    and exists (
      select 1 from public.get_conversation_block_status(messages.conversation_id) s
      where not s.blocked_by_me and not s.blocked_by_contact
    )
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
drop policy if exists "Recipients can view message events" on public.message_events;
create policy "Recipients can view message events" on public.message_events
  for select to authenticated using (recipient_id = (select auth.uid()));
drop policy if exists "Recipients can acknowledge message events" on public.message_events;
create policy "Recipients can acknowledge message events" on public.message_events
  for delete to authenticated using (recipient_id = (select auth.uid()));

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
drop function if exists public.mark_messages_read(uuid);

create or replace function public.acknowledge_message(message_uuid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.messages%rowtype;
begin
  select m.* into item
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  where m.id = message_uuid
    and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
  for update of m;
  if not found then
    -- Retrying after a successful acknowledgement is harmless.
    return;
  end if;

  if item.sender_id = auth.uid() then
    item.sender_saved := true;
  else
    if item.msg_type = 'audio' and item.audio_downloaded_at is null then
      raise exception 'O áudio ainda não foi salvo e removido do armazenamento.';
    end if;
    if not item.recipient_saved then
      insert into public.message_events (conversation_id, message_id, recipient_id, actor_id, kind)
      values (item.conversation_id, item.id, item.sender_id, auth.uid(), 'delivered');
    end if;
    item.recipient_saved := true;
  end if;

  if item.sender_saved and item.recipient_saved then
    delete from public.messages where id = item.id;
  else
    update public.messages
    set sender_saved = item.sender_saved, recipient_saved = item.recipient_saved
    where id = item.id;
  end if;
end;
$$;

create or replace function public.complete_audio_download(message_uuid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.messages%rowtype;
begin
  select m.* into item
  from public.messages m join public.conversations c on c.id = m.conversation_id
  where m.id = message_uuid and m.msg_type = 'audio'
    and m.sender_id <> auth.uid()
    and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
  for update of m;
  if not found then return; end if;
  if item.audio_path is not null and exists (
    select 1 from storage.objects where bucket_id = 'voice-messages' and name = item.audio_path
  ) then
    raise exception 'O arquivo ainda está no armazenamento.';
  end if;
  update public.messages set audio_path = null, audio_downloaded_at = coalesce(audio_downloaded_at, now())
  where id = item.id;
end;
$$;

create or replace function public.send_message_event(conversation_uuid uuid, message_uuid uuid, event_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  other_user uuid;
begin
  if auth.uid() is null or event_kind not in ('delete', 'read') then
    raise exception 'Evento inválido.';
  end if;
  select case when c.user1_id = auth.uid() then c.user2_id else c.user1_id end
    into other_user
  from public.conversations c
  where c.id = conversation_uuid and (c.user1_id = auth.uid() or c.user2_id = auth.uid());
  if other_user is null then
    raise exception 'Conversa não encontrada ou acesso não permitido.';
  end if;
  if event_kind = 'delete' then
    delete from public.messages where id = message_uuid and conversation_id = conversation_uuid;
  end if;
  insert into public.message_events (conversation_id, message_id, recipient_id, actor_id, kind)
  values (conversation_uuid, message_uuid, other_user, auth.uid(), event_kind);
end;
$$;

revoke all on function public.assign_profile_public_id() from public, anon, authenticated;
revoke all on function public.find_profile_by_public_id(text) from public, anon;
revoke all on function public.get_conversation_contact(uuid) from public, anon;
revoke all on function public.acknowledge_message(uuid) from public, anon;
revoke all on function public.complete_audio_download(uuid) from public, anon;
revoke all on function public.send_message_event(uuid, uuid, text) from public, anon;
grant execute on function public.find_profile_by_public_id(text) to authenticated;
grant execute on function public.get_conversation_contact(uuid) to authenticated;
grant execute on function public.acknowledge_message(uuid) to authenticated;
grant execute on function public.complete_audio_download(uuid) to authenticated;
grant execute on function public.send_message_event(uuid, uuid, text) to authenticated;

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
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'message_events'
    ) then
    execute 'alter publication supabase_realtime add table public.message_events';
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
    ) then
    execute 'alter publication supabase_realtime add table public.profiles';
  end if;
end;
$$;
