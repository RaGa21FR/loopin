-- Loopin feature tables and server-side points.
-- Run this file once in the Supabase SQL Editor before testing the new screens.

alter table public.profiles
  add column if not exists points integer not null default 0,
  add column if not exists bio text not null default '',
  add column if not exists profile_theme text not null default 'violet',
  add column if not exists is_private boolean not null default false;

-- Discovery, communities and hangouts only connect users within the same age band.
create or replace function public.loopin_same_age_band(a integer, b integer)
returns boolean
language sql
immutable
as $$
  select
    a is not null
    and b is not null
    and abs(a - b) <= 2
    and (
      (a between 10 and 17 and b between 10 and 17)
      or (a >= 18 and b >= 18)
    );
$$;

-- Points are only changed by trusted database functions, never by profile updates.
revoke update on public.profiles from authenticated;
grant update(username, country, city, age, hobbies, avatar_url, games, bio, profile_theme, is_private)
  on public.profiles to authenticated;

create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;
create policy "Users can view their own blocks" on public.user_blocks
  for select to authenticated using (auth.uid() = blocker_id);
create policy "Users can block others" on public.user_blocks
  for insert to authenticated with check (auth.uid() = blocker_id);
create policy "Users can unblock others" on public.user_blocks
  for delete to authenticated using (auth.uid() = blocker_id);
grant select, insert, delete on public.user_blocks to authenticated;

create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 80),
  details text not null default '' check (char_length(details) <= 1000),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);
alter table public.user_reports enable row level security;
create policy "Users can submit reports" on public.user_reports
  for insert to authenticated with check (auth.uid() = reporter_id);
create policy "Users can view their submitted reports" on public.user_reports
  for select to authenticated using (auth.uid() = reporter_id);
grant select, insert on public.user_reports to authenticated;

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 40),
  description text not null default '' check (char_length(description) <= 500),
  category text not null default 'General',
  created_at timestamptz not null default now()
);
alter table public.communities enable row level security;
create policy "Same-age-group users can browse communities" on public.communities
  for select to authenticated using (exists (
    select 1 from public.profiles owner_profile, public.profiles viewer
    where owner_profile.id = owner_id and viewer.id = auth.uid()
      and public.loopin_same_age_band(owner_profile.age, viewer.age)
  ));
create policy "Users can create communities" on public.communities
  for insert to authenticated with check (auth.uid() = owner_id);
create policy "Owners can update communities" on public.communities
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "Owners can delete communities" on public.communities
  for delete to authenticated using (auth.uid() = owner_id);
grant select, insert, update, delete on public.communities to authenticated;

create table if not exists public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
alter table public.community_members enable row level security;
create policy "Users can view their own community memberships" on public.community_members
  for select to authenticated using (auth.uid() = user_id);
create policy "Same-age-group users can join communities" on public.community_members
  for insert to authenticated with check (
    auth.uid() = user_id and exists (
      select 1 from public.communities c
      join public.profiles owner_profile on owner_profile.id = c.owner_id
      join public.profiles viewer on viewer.id = auth.uid()
      where c.id = community_id
        and public.loopin_same_age_band(owner_profile.age, viewer.age)
    )
  );
create policy "Users can leave communities" on public.community_members
  for delete to authenticated using (auth.uid() = user_id);
grant select, insert, delete on public.community_members to authenticated;

create table if not exists public.hangout_events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 60),
  description text not null default '' check (char_length(description) <= 500),
  starts_at timestamptz not null,
  capacity integer not null default 20 check (capacity between 2 and 100),
  created_at timestamptz not null default now()
);
alter table public.hangout_events enable row level security;
create policy "Same-age-group users can browse hangouts" on public.hangout_events
  for select to authenticated using (exists (
    select 1 from public.profiles owner_profile, public.profiles viewer
    where owner_profile.id = creator_id and viewer.id = auth.uid()
      and public.loopin_same_age_band(owner_profile.age, viewer.age)
  ));
create policy "Users can create hangouts" on public.hangout_events
  for insert to authenticated with check (auth.uid() = creator_id);
create policy "Creators can update hangouts" on public.hangout_events
  for update to authenticated using (auth.uid() = creator_id) with check (auth.uid() = creator_id);
create policy "Creators can delete hangouts" on public.hangout_events
  for delete to authenticated using (auth.uid() = creator_id);
grant select, insert, update, delete on public.hangout_events to authenticated;

create table if not exists public.hangout_attendees (
  event_id uuid not null references public.hangout_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.hangout_attendees enable row level security;
create policy "Users can view their own hangout attendance" on public.hangout_attendees
  for select to authenticated using (auth.uid() = user_id);
create policy "Users can leave hangouts" on public.hangout_attendees
  for delete to authenticated using (auth.uid() = user_id);
-- Joining is handled by join_loopin_hangout(), which checks age band and capacity.
grant select, delete on public.hangout_attendees to authenticated;

create table if not exists public.shop_items (
  id text primary key,
  name text not null,
  description text not null default '',
  price integer not null check (price >= 0),
  theme text not null
);
insert into public.shop_items (id, name, description, price, theme) values
  ('violet', 'Violet glow', 'The classic Loopin look.', 0, 'violet'),
  ('ocean', 'Ocean blue', 'A cool blue profile accent.', 100, 'ocean'),
  ('mint', 'Mint signal', 'A fresh mint profile accent.', 150, 'mint'),
  ('sunset', 'Sunset pulse', 'A warm sunset profile accent.', 200, 'sunset')
on conflict (id) do nothing;
alter table public.shop_items enable row level security;
create policy "Signed-in users can browse shop items" on public.shop_items
  for select to authenticated using (true);
grant select on public.shop_items to authenticated;

create table if not exists public.user_inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.shop_items(id),
  purchased_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.user_inventory enable row level security;
create policy "Users can view their own inventory" on public.user_inventory
  for select to authenticated using (auth.uid() = user_id);
grant select on public.user_inventory to authenticated;

create table if not exists public.daily_point_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  claim_date date not null default (timezone('utc', now()))::date,
  claimed_at timestamptz not null default now(),
  primary key (user_id, claim_date)
);
alter table public.daily_point_claims enable row level security;
create policy "Users can view their own daily claims" on public.daily_point_claims
  for select to authenticated using (auth.uid() = user_id);
grant select on public.daily_point_claims to authenticated;

create or replace function public.claim_daily_loopin_points()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  claimed integer;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  insert into public.daily_point_claims(user_id, claim_date)
  values (auth.uid(), (timezone('utc', now()))::date)
  on conflict do nothing;
  get diagnostics claimed = row_count;
  if claimed = 0 then raise exception 'Daily points already claimed'; end if;
  update public.profiles set points = points + 10 where id = auth.uid();
  return 10;
end;
$$;
revoke all on function public.claim_daily_loopin_points() from public;
grant execute on function public.claim_daily_loopin_points() to authenticated;

create or replace function public.purchase_loopin_item(item_key text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  item_price integer;
  balance integer;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select price into item_price from public.shop_items where id = item_key;
  if item_price is null then raise exception 'Item not found'; end if;
  if exists (select 1 from public.user_inventory where user_id = auth.uid() and item_id = item_key) then
    raise exception 'You already own this item';
  end if;
  update public.profiles set points = points - item_price
    where id = auth.uid() and points >= item_price
    returning points into balance;
  if balance is null then raise exception 'Not enough points'; end if;
  insert into public.user_inventory(user_id, item_id) values (auth.uid(), item_key);
  return balance;
end;
$$;
revoke all on function public.purchase_loopin_item(text) from public;
grant execute on function public.purchase_loopin_item(text) to authenticated;

create or replace function public.get_loopin_matches()
returns table (
  id uuid,
  username text,
  avatar_url text,
  hobbies text[],
  games text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.username, p.avatar_url, p.hobbies, p.games
  from public.profiles p
  join public.profiles me on me.id = auth.uid()
  where auth.uid() is not null
    and p.id <> auth.uid()
    and coalesce(p.is_private, false) = false
    and public.loopin_same_age_band(me.age, p.age)
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by p.username asc
  limit 40;
$$;
revoke all on function public.get_loopin_matches() from public;
grant execute on function public.get_loopin_matches() to authenticated;

create or replace function public.join_loopin_hangout(p_event_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  event_creator uuid;
  event_capacity integer;
  creator_age integer;
  viewer_age integer;
  attendee_count integer;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select creator_id, capacity into event_creator, event_capacity
    from public.hangout_events where id = p_event_id for update;
  if event_creator is null then raise exception 'Hangout not found'; end if;
  select age into creator_age from public.profiles where id = event_creator;
  select age into viewer_age from public.profiles where id = auth.uid();
  if not coalesce(public.loopin_same_age_band(creator_age, viewer_age), false) then
    raise exception 'This hangout is not available in your age group';
  end if;
  if exists (select 1 from public.hangout_attendees where event_id = p_event_id and user_id = auth.uid()) then
    return true;
  end if;
  select count(*) into attendee_count from public.hangout_attendees where event_id = p_event_id;
  if attendee_count >= event_capacity then raise exception 'Hangout is full'; end if;
  insert into public.hangout_attendees(event_id, user_id) values (p_event_id, auth.uid());
  return true;
end;
$$;
revoke all on function public.join_loopin_hangout(uuid) from public;
grant execute on function public.join_loopin_hangout(uuid) to authenticated;
