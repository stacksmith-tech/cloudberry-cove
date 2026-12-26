-- Cloudberry Cove — Phase 3, 4, 6 & 7 Supabase Schema, RLS, Realtime & Atomic RPC
-- Run this in the Supabase SQL Editor for your project.

create extension if not exists pgcrypto;

-- 1. Rooms
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Cloudberry Cove',
  created_at timestamptz not null default now()
);

-- 2. Room Members (maps auth.users to a shared room with role 'player' | 'partner')
create table if not exists public.room_members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('player', 'partner')),
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index if not exists idx_room_members_user_id on public.room_members (user_id);

-- 3. Player State (one shared progression row per room)
create table if not exists public.player_state (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  stars integer not null default 95 check (stars >= 0),
  pearls integer not null default 18 check (pearls >= 0),
  level integer not null default 1 check (level >= 1),
  hearts integer not null default 2 check (hearts >= 0 and hearts <= 5),
  daily_cycle_progress integer not null default 1 check (daily_cycle_progress >= 1 and daily_cycle_progress <= 3),
  total_completed integer not null default 1 check (total_completed >= 0),
  active_island text not null default 'cloudberry-cove',
  unlocked_islands jsonb not null default '["cloudberry-cove"]'::jsonb,
  unlocked_items jsonb not null default '["cloud-post-hat","cloud-post-top"]'::jsonb,
  equipped jsonb not null default '{"hat":"cloud-post-hat","top":"cloud-post-top","bottom":null,"accessory":null}'::jsonb,
  partner_equipped jsonb not null default '{"hat":null,"top":"cloud-post-top","bottom":null,"accessory":null}'::jsonb,
  bag_items jsonb not null default '[]'::jsonb,
  cottage_state jsonb not null default '{"placed":{"rug":{"itemId":"rug-berry-patch","rotation":0},"bed":{"itemId":"bed-cloudberry","rotation":0},"table":{"itemId":"table-cream-tea","rotation":0},"lamp":{"itemId":"lamp-berry-glow","rotation":0}},"unlockedFurnitureIds":["rug-berry-patch","bed-cloudberry","table-cream-tea","lamp-berry-glow"],"lampOn":true}'::jsonb,
  mailbox_notes jsonb not null default '[{"id":"mail-welcome-cottage","fromName":"Cloud Post","note":"Welcome to your cozy cottage! Tap the door to decorate inside and claim these starter pearls.","pearlsGift":5,"furnitureGiftId":"plushie-cloud","createdAt":1,"claimed":false}]'::jsonb,
  world_state jsonb not null default '{"gardenPlots":[{"plotIndex":0,"seedId":"cloudberry-rose","stage":1,"lastWateredAt":0},{"plotIndex":1,"seedId":null,"stage":0,"lastWateredAt":0},{"plotIndex":2,"seedId":null,"stage":0,"lastWateredAt":0}],"unlockedIslets":[],"foragedDate":"","foragedSpotIds":[],"weather":"sunny","fishCaughtCount":0,"treatsCraftedCount":0}'::jsonb,
  partner_mode boolean not null default true,
  partner_name text not null default 'Mochi',
  updated_at timestamptz not null default now()
);

-- Phase 4 idempotent migrations for existing databases
alter table public.player_state
  add column if not exists cottage_state jsonb not null default '{"placed":{"rug":{"itemId":"rug-berry-patch","rotation":0},"bed":{"itemId":"bed-cloudberry","rotation":0},"table":{"itemId":"table-cream-tea","rotation":0},"lamp":{"itemId":"lamp-berry-glow","rotation":0}},"unlockedFurnitureIds":["rug-berry-patch","bed-cloudberry","table-cream-tea","lamp-berry-glow"],"lampOn":true}'::jsonb;

alter table public.player_state
  add column if not exists mailbox_notes jsonb not null default '[{"id":"mail-welcome-cottage","fromName":"Cloud Post","note":"Welcome to your cozy cottage! Tap the door to decorate inside and claim these starter pearls.","pearlsGift":5,"furnitureGiftId":"plushie-cloud","createdAt":1,"claimed":false}]'::jsonb;

-- Phase 6 idempotent migrations for existing databases
alter table public.player_state
  add column if not exists partner_equipped jsonb not null default '{"hat":null,"top":"cloud-post-top","bottom":null,"accessory":null}'::jsonb;

-- Phase 7 idempotent migrations for existing databases
alter table public.player_state
  add column if not exists world_state jsonb not null default '{"gardenPlots":[{"plotIndex":0,"seedId":"cloudberry-rose","stage":1,"lastWateredAt":0},{"plotIndex":1,"seedId":null,"stage":0,"lastWateredAt":0},{"plotIndex":2,"seedId":null,"stage":0,"lastWateredAt":0}],"unlockedIslets":[],"foragedDate":"","foragedSpotIds":[],"weather":"sunny","fishCaughtCount":0,"treatsCraftedCount":0}'::jsonb;

-- 4. Quests (active & completed quests for a room)
create table if not exists public.quests (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  title text not null,
  category text not null default 'Life',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  pace text not null default 'today' check (pace in ('gentle', 'today', 'anytime')),
  star_reward integer not null default 10 check (star_reward >= 0),
  pearl_reward integer not null default 5 check (pearl_reward >= 0),
  completed boolean not null default false,
  passed boolean not null default false,
  partner_only boolean not null default false,
  created_by text not null default 'player' check (created_by in ('player', 'partner')),
  assigned_to text not null default 'both' check (assigned_to in ('player', 'partner', 'both')),
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.quests
  add column if not exists assigned_to text not null default 'both' check (assigned_to in ('player', 'partner', 'both'));

create index if not exists idx_quests_room_completed_created
  on public.quests (room_id, completed, created_at desc);

-- 4b. Room Messages (Phase 6 live hangout chat per room)
create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_role text not null check (sender_role in ('player', 'partner')),
  sender_name text not null,
  text text not null,
  emote text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_room_messages_room_created
  on public.room_messages (room_id, created_at desc);

-- Ensure Realtime DELETE payloads include old row id + room_id
alter table public.quests replica identity full;
alter table public.player_state replica identity full;
alter table public.room_messages replica identity full;

-- 5. Membership helper (non-recursive RLS check)
create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.room_members rm
    where rm.room_id = p_room_id
      and rm.user_id = auth.uid()
  );
$$;

-- 6. Row Level Security
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.player_state enable row level security;
alter table public.quests enable row level security;
alter table public.room_messages enable row level security;

drop policy if exists "rooms_select_member" on public.rooms;
create policy "rooms_select_member"
  on public.rooms
  for select
  to authenticated
  using (public.is_room_member(id));

drop policy if exists "room_members_select_self" on public.room_members;
create policy "room_members_select_self"
  on public.room_members
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "player_state_select_member" on public.player_state;
create policy "player_state_select_member"
  on public.player_state
  for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "player_state_insert_member" on public.player_state;
create policy "player_state_insert_member"
  on public.player_state
  for insert
  to authenticated
  with check (public.is_room_member(room_id));

drop policy if exists "player_state_update_member" on public.player_state;
create policy "player_state_update_member"
  on public.player_state
  for update
  to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

drop policy if exists "quests_select_member" on public.quests;
create policy "quests_select_member"
  on public.quests
  for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "quests_insert_member" on public.quests;
create policy "quests_insert_member"
  on public.quests
  for insert
  to authenticated
  with check (public.is_room_member(room_id));

drop policy if exists "quests_update_member" on public.quests;
create policy "quests_update_member"
  on public.quests
  for update
  to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

drop policy if exists "quests_delete_member" on public.quests;
create policy "quests_delete_member"
  on public.quests
  for delete
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "room_messages_select_member" on public.room_messages;
create policy "room_messages_select_member"
  on public.room_messages
  for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "room_messages_insert_member" on public.room_messages;
create policy "room_messages_insert_member"
  on public.room_messages
  for insert
  to authenticated
  with check (public.is_room_member(room_id));

-- 7. Realtime Publication
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'quests'
  ) then
    alter publication supabase_realtime add table public.quests;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'player_state'
  ) then
    alter publication supabase_realtime add table public.player_state;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'room_messages'
  ) then
    alter publication supabase_realtime add table public.room_messages;
  end if;
end $$;

-- 8. Atomic Quest Completion RPC (row-locked so rewards can never be double-claimed)
create or replace function public.complete_quest(p_quest_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quest public.quests%rowtype;
  v_state public.player_state%rowtype;
  v_caller_role text;
  v_next_hearts_raw integer;
  v_leveled_up boolean;
  v_next_level integer;
  v_next_hearts integer;
  v_level_bonus_pearls integer;
  v_next_cycle integer;
  v_earned_stars integer;
  v_earned_pearls integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  -- Lock the quest row first so concurrent taps serialize cleanly
  select *
  into v_quest
  from public.quests
  where id = p_quest_id
  for update;

  if not found then
    raise exception 'Quest not found';
  end if;

  -- Enforce room membership and resolve caller role
  select rm.role
  into v_caller_role
  from public.room_members rm
  where rm.room_id = v_quest.room_id
    and rm.user_id = auth.uid()
  limit 1;

  if v_caller_role is null then
    raise exception 'Not authorized for this room';
  end if;

  -- Enforce strict per-account quest isolation (cannot complete another account's quest)
  if coalesce(v_quest.assigned_to, 'both') <> 'both'
     and v_quest.assigned_to <> v_caller_role then
    raise exception 'Not authorized to complete another player''s quest';
  end if;

  -- Lock the room's player_state row
  select *
  into v_state
  from public.player_state
  where room_id = v_quest.room_id
  for update;

  if not found then
    insert into public.player_state (room_id)
    values (v_quest.room_id)
    returning * into v_state;
  end if;

  -- Idempotent guard: already completed quests never award rewards twice
  if v_quest.completed then
    return jsonb_build_object(
      'already_completed', true,
      'leveled_up', false,
      'earned_stars', 0,
      'earned_pearls', 0,
      'quest', to_jsonb(v_quest),
      'player_state', to_jsonb(v_state)
    );
  end if;

  v_next_hearts_raw := v_state.hearts + 1;
  v_leveled_up := v_next_hearts_raw >= 5;
  v_next_level := case when v_leveled_up then v_state.level + 1 else v_state.level end;
  v_next_hearts := case when v_leveled_up then 0 else v_next_hearts_raw end;
  v_level_bonus_pearls := case when v_leveled_up then 3 else 0 end;
  v_next_cycle := case when v_state.daily_cycle_progress + 1 > 3 then 1 else v_state.daily_cycle_progress + 1 end;

  v_earned_stars := greatest(0, v_quest.star_reward);
  v_earned_pearls := greatest(0, v_quest.pearl_reward) + v_level_bonus_pearls;

  update public.quests
  set completed = true,
      passed = false,
      completed_at = now(),
      updated_at = now()
  where id = v_quest.id
  returning * into v_quest;

  update public.player_state
  set stars = v_state.stars + v_earned_stars,
      pearls = v_state.pearls + v_earned_pearls,
      level = v_next_level,
      hearts = v_next_hearts,
      daily_cycle_progress = v_next_cycle,
      total_completed = v_state.total_completed + 1,
      updated_at = now()
  where room_id = v_quest.room_id
  returning * into v_state;

  return jsonb_build_object(
    'already_completed', false,
    'leveled_up', v_leveled_up,
    'earned_stars', v_earned_stars,
    'earned_pearls', v_earned_pearls,
    'quest', to_jsonb(v_quest),
    'player_state', to_jsonb(v_state)
  );
end;
$$;

grant execute on function public.complete_quest(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Optional Initial Room Bootstrap Example (run after creating 2 Auth users):
--
-- with new_room as (
--   insert into public.rooms (name) values ('Cloudberry Cove') returning id
-- )
-- insert into public.room_members (room_id, user_id, role)
-- select id, '<PLAYER_USER_UUID>'::uuid, 'player' from new_room
-- union all
-- select id, '<PARTNER_USER_UUID>'::uuid, 'partner' from new_room;
--
-- insert into public.player_state (room_id)
-- select id from public.rooms limit 1
-- on conflict (room_id) do nothing;
-- ---------------------------------------------------------------------------
