-- 19JutaKerja — Supabase schema (PostgreSQL). Run in Supabase Dashboard > SQL Editor.
-- Free plan, project: https://ysqcdgojkzheulzlzapd.supabase.co (Tokyo).
-- No reward-code tables by design.
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  display_name text,
  city text,
  bio text,
  phone text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists gigs (
  id text primary key,
  title text not null,
  category text not null,
  budget integer not null check (budget > 0),
  city text not null default 'Remote',
  location_type text not null default 'Remote' check (location_type in ('Remote','Di lokasi')),
  gig_type text not null default 'Single' check (gig_type in ('Single','Multi Spot')),
  spots integer not null default 1 check (spots between 1 and 50),
  filled integer not null default 0,
  deadline date,
  description text,
  is_business boolean not null default false,
  business_name text,
  poster_email text,
  created_at date not null default current_date
);
create table if not exists business_gigs (
  id text primary key references gigs(id) on delete cascade,
  business_name text not null,
  total_spots integer not null default 1,
  total_budget integer not null default 0
);
create table if not exists bids (
  id text primary key,
  gig_id text not null references gigs(id) on delete cascade,
  bidder text not null,
  amount integer not null check (amount > 0),
  message text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create table if not exists messages (
  id text primary key,
  gig_id text not null references gigs(id) on delete cascade,
  sender text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create table if not exists wallets (
  id uuid primary key default gen_random_uuid(),
  user_email text not null unique,
  balance integer not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists worker_profiles (
  id text primary key,
  name text not null,
  headline text,
  skills text[] not null default '{}',
  rate integer not null default 0,
  rating numeric not null default 0,
  completed integer not null default 0,
  portfolio text
);
alter table profiles enable row level security;
alter table gigs enable row level security;
alter table business_gigs enable row level security;
alter table bids enable row level security;
alter table messages enable row level security;
alter table wallets enable row level security;
alter table worker_profiles enable row level security;
create policy "public read gigs" on gigs for select using (true);
create policy "public insert gigs" on gigs for insert with check (true);
create policy "public read workers" on worker_profiles for select using (true);
create policy "public read bids" on bids for select using (true);
create policy "public insert bids" on bids for insert with check (true);
create policy "public read messages" on messages for select using (true);
create policy "public insert messages" on messages for insert with check (true);
create policy "public read business gigs" on business_gigs for select using (true);
create policy "public insert business gigs" on business_gigs for insert with check (true);
create policy "public read profiles" on profiles for select using (true);
create policy "public insert profiles" on profiles for insert with check (true);
create policy "public read wallets" on wallets for select using (true);
create policy "public insert wallets" on wallets for insert with check (true);
