-- Shaikhs Bakery — Supabase schema (run once in the Supabase SQL editor)
create table if not exists products (
  id          text primary key,
  name        text not null,
  sku         text default '',
  barcode     text default '',
  category    text not null default 'Cakes',
  cost_price  numeric not null default 0,
  sell_price  numeric not null default 0,
  stock       integer not null default 0,
  min_stock   integer not null default 5,
  mfg_date    date,
  expiry_date date,
  description text default '',
  variations  text default '',
  image       text default '',
  created_at  timestamptz not null default now()
);

-- Public catalogue can be read by anyone; writes use the anon key too.
-- For a production shop, tighten these policies to your needs.
alter table products enable row level security;

drop policy if exists "public read products" on products;
create policy "public read products" on products for select using (true);

drop policy if exists "anon write products" on products;
create policy "anon write products" on products for insert with check (true);

drop policy if exists "anon update products" on products;
create policy "anon update products" on products for update using (true);

drop policy if exists "anon delete products" on products;
create policy "anon delete products" on products using (true);