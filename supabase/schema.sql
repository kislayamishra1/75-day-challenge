-- Run this entire file in the Supabase SQL Editor.
create extension if not exists pgcrypto;

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  start_date date not null,
  duration_days integer not null default 75 check (duration_days between 1 and 365),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.challenge_members (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  joined_at timestamptz not null default now(),
  primary key (challenge_id,user_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 100),
  position integer not null default 0
);

create table public.checkins (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  checkin_date date not null,
  completed boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (user_id,task_id,checkin_date)
);

create index checkins_challenge_date_idx on public.checkins(challenge_id,checkin_date);
create index tasks_challenge_idx on public.tasks(challenge_id);

alter table public.challenges enable row level security;
alter table public.challenge_members enable row level security;
alter table public.tasks enable row level security;
alter table public.checkins enable row level security;

-- Challenges are shareable by URL. Authenticated users can create.
create policy "Challenges readable by everyone" on public.challenges for select using (true);
create policy "Authenticated users create challenges" on public.challenges for insert to authenticated with check (auth.uid()=owner_id);
create policy "Owners update challenges" on public.challenges for update to authenticated using (auth.uid()=owner_id) with check (auth.uid()=owner_id);
create policy "Owners delete challenges" on public.challenges for delete to authenticated using (auth.uid()=owner_id);

create policy "Members readable by everyone" on public.challenge_members for select using (true);
create policy "Users join as themselves" on public.challenge_members for insert to authenticated with check (auth.uid()=user_id);
create policy "Users update own membership" on public.challenge_members for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "Users leave themselves" on public.challenge_members for delete to authenticated using (auth.uid()=user_id);

create policy "Tasks readable by everyone" on public.tasks for select using (true);
create policy "Challenge owners create tasks" on public.tasks for insert to authenticated with check (
  exists(select 1 from public.challenges c where c.id=challenge_id and c.owner_id=auth.uid())
);
create policy "Challenge owners update tasks" on public.tasks for update to authenticated using (
  exists(select 1 from public.challenges c where c.id=challenge_id and c.owner_id=auth.uid())
);
create policy "Challenge owners delete tasks" on public.tasks for delete to authenticated using (
  exists(select 1 from public.challenges c where c.id=challenge_id and c.owner_id=auth.uid())
);

create policy "Checkins readable by everyone" on public.checkins for select using (true);
create policy "Members create own checkins" on public.checkins for insert to authenticated with check (
  auth.uid()=user_id and exists(
    select 1 from public.challenge_members m where m.challenge_id=checkins.challenge_id and m.user_id=auth.uid()
  )
);
create policy "Users update own checkins" on public.checkins for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "Users delete own checkins" on public.checkins for delete to authenticated using (auth.uid()=user_id);
