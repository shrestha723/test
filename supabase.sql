-- Run once in Supabase > SQL Editor.
-- Everything sensitive is encrypted in the browser before it is stored:
--   people.sealed_to / sealed_from  (sealed with a key that lives only in each private link)
--   events.host_blob                (sealed with the host's secret)
-- The remaining columns (names, wishlists, hint notes) are meant to be visible to the group.

create table if not exists events (
  id text primary key,
  name text not null,
  budget integer not null,
  date text,
  status text not null default 'open',
  host_blob text
);

create table if not exists people (
  event_id text not null references events(id) on delete cascade,
  id text not null,
  name text not null,
  wishlist jsonb not null default '[]',
  sealed_to text not null default '',
  sealed_from text not null default '',
  primary key (event_id, id)
);

create table if not exists msgs (
  id uuid primary key,
  thread text not null,
  dir text not null check (dir in ('hint','reply')),
  text text not null check (char_length(text) <= 500),
  ts bigint not null
);
create index if not exists msgs_thread_idx on msgs(thread, ts);

alter table events enable row level security;
alter table people enable row level security;
alter table msgs   enable row level security;

-- anonymous visitors may read, add and edit, but never delete
create policy "events read"   on events for select to anon using (true);
create policy "events insert" on events for insert to anon with check (true);
create policy "events update" on events for update to anon using (true) with check (true);

create policy "people read"   on people for select to anon using (true);
create policy "people insert" on people for insert to anon with check (true);
create policy "people update" on people for update to anon using (true) with check (true);

create policy "msgs read"   on msgs for select to anon using (true);
create policy "msgs insert" on msgs for insert to anon with check (char_length(text) <= 500);

-- ---- One shared link (claim a name) ----
-- Applied as migration "open_link_claims": events.host_hash, table person_keys (no anon access),
-- and security-definer functions store_keys, claim_person, claimed_ids, release_person.
-- See the Supabase project's migration history for the exact SQL.
