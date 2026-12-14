-- ===== Shaikhs Bakery — Supabase schema =====
-- Run this in the Supabase SQL editor (Database → SQL).
-- Tables use { id text primary key, data jsonb } so the vanilla-JS app can
-- sync whole records without per-column migrations.

create table if not exists products (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists customers (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists orders (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists app_data (
  collection text not null,
  id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (collection, id)
);
create table if not exists site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

-- ===== Row Level Security =====
alter table products      enable row level security;
alter table customers     enable row level security;
alter table orders        enable row level security;
alter table app_data      enable row level security;
alter table site_settings enable row level security;
alter table admin_users   enable row level security;

-- Public: read products and settings (the storefront needs these)
create policy "public read products" on products      for select using (true);
create policy "public read settings" on site_settings for select using (true);

-- Public: customers can place orders (insert) and check their status (select)
create policy "public insert orders" on orders for insert with check (true);
create policy "public read orders"   on orders for select using (true);

-- Admin-only: everything else. Authenticated users are treated as admins.
create policy "admin all products"  on products      for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all customers" on customers     for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin update orders" on orders        for update using (auth.role() = 'authenticated');
create policy "admin delete orders" on orders        for delete using (auth.role() = 'authenticated');
create policy "admin all app_data"  on app_data      for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all settings"  on site_settings for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin read admins"   on admin_users   for select using (auth.role() = 'authenticated');

-- ===== Create the first admin =====
-- 1. Authentication → Users → "Add user" (email + password, confirm it).
-- 2. Copy the new user's UID and run:
-- insert into admin_users (id, role) values ('PASTE-USER-UID-HERE', 'admin');