# Shaikhs Bakery — Admin Dashboard + Shop

## What's inside
- `index.html` — Admin login (default **admin / shaikhs123**) → full admin panel
  (Dashboard, POS, Products, Inventory, Production, Orders, Customers, Suppliers, Reports).
- `shop.html` — Customer-facing storefront; always shows the latest products.
- `js/db.js` — Persistent storage layer: syncs products to Supabase when configured,
  otherwise saves to localStorage (data survives closing the browser / restarting the PC).

## Make storage permanent in the cloud (Supabase, free)
1. Create a project at https://supabase.com
2. Open SQL Editor → paste and run `supabase/schema.sql`
3. Copy Project URL + anon key (Settings → API) into `js/config.js`
4. Reload — the topbar badge changes from "Local" to "Supabase" and every product
   add/edit/delete is saved to the database and appears on `shop.html` everywhere.

## Notes
- The login is a browser-level gate (single admin, credentials in localStorage).
  For real multi-user auth you need a backend — ask if you want one.
- Keep the Supabase anon key only in `js/config.js`; never share your service-role key.