-- Run this in your Supabase SQL editor

create table waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz default now()
);

-- Only the service role can insert/read (called from API route, never from browser)
alter table waitlist enable row level security;

create policy "service role only" on waitlist
  for all
  using (auth.role() = 'service_role');
