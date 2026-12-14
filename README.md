# Shaikhs Bakery — Public Site + Admin Panel (Supabase)

## What is here
- **index.html** — public storefront: menu (live from the database), offers, about, contact, order checkout, order tracking. Full SEO metadata and Schema.org Bakery JSON-LD.
- **admin.html** — the full management panel (POS, products, inventory, production, orders, customers, suppliers, reports, content & settings) behind a login gate.
- **supabase/schema.sql** — tables + Row Level Security policies.

## Demo mode (works right now, no setup)
With no Supabase credentials, the site runs on localStorage demo data:
- Admin login: `admin@shaikhsbakery.test` / `demo1234`
- Orders placed on the public site appear in the admin Orders page (same browser).
- Data lives only in that browser — this is clearly labelled "Demo data" in the admin topbar.

## Go live with Supabase (permanent database, any device)
1. Create a free project at https://supabase.com.
2. Open **SQL Editor** and run all of `supabase/schema.sql`.
3. Create an admin user: Authentication → Users → Add user (email + password). Copy the UID and run the `insert into admin_users ...` line at the bottom of schema.sql with that UID.
4. Copy your project URL and **anon public key** (Settings → API) into `js/config.js`.
5. Redeploy. Products, orders, customers and content now persist in PostgreSQL; the admin panel logs in with Supabase Auth; RLS blocks anonymous writes except placing orders.

## Notes
- The anon key is safe to expose — security is enforced by RLS, not by hiding the key.
- Image upload uses the product "Image URL" field; for direct uploads create a public Storage bucket named `product-images` and paste the public URL of each uploaded file.