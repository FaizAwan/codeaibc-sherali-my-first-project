-- Coffee Shop — Supabase schema (run once in the Supabase SQL editor)
create table if not exists coffee_products (
  id          text primary key,
  name        text not null,
  category    text not null default 'Classic',
  cost_price  numeric not null default 0,
  sell_price  numeric not null default 0,
  description text default '',
  image       text default '',
  barcode     text unique,
  stock       integer not null default 0,
  date_added  date,
  created_at  timestamptz not null default now()
);

alter table coffee_products enable row level security;

drop policy if exists "public read coffee" on coffee_products;
create policy "public read coffee" on coffee_products for select using (true);

drop policy if exists "anon write coffee" on coffee_products;
create policy "anon write coffee" on coffee_products for insert with check (true);

drop policy if exists "anon update coffee" on coffee_products;
create policy "anon update coffee" on coffee_products for update using (true);

drop policy if exists "anon delete coffee" on coffee_products;
create policy "anon delete coffee" on coffee_products using (true);