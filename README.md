# Shaikhs Bakery — Customer Site + Secure Admin

## Pages
- `index.html` — **Public homepage** (root URL): customer-facing bakery site with
  category chips (Cakes, Breads, Pastries, Cookies, Beverages), search and live product
  grid. No login required.
- `admin/login.html` — Admin login. **No default credentials exist.** On first visit
  you create the admin username and password (one-time setup). The password is salted
  + SHA-256 hashed; it is never stored or shown in plain text.
- `admin/dashboard.html` — Protected admin panel (Dashboard, POS, Products, Inventory,
  Production, Orders, Customers, Suppliers, Reports). Unauthenticated visitors are
  redirected to the login page.
- `shop.html` — kept only as a redirect to `index.html` for old links.
- `coffee.html` — Coffee Shop Manager (unchanged).

## Sessions
- Login creates a session token (2-hour expiry) in `sessionStorage`.
- Changing/rotating credentials invalidates every existing session immediately.
- Logout (topbar button) ends the session.

## Important security note
This is a **static front-end** deployment: no server code runs in the preview, so the
auth gate is browser-side (the strongest possible here). For true server-side
authentication, multi-user roles and protected APIs, a backend (e.g. Flask +
PostgreSQL) is needed — ask and it can be added.

## Optional cloud storage (Supabase)
1. Create a project at https://supabase.com
2. Run `supabase/schema.sql` (and `supabase/coffee-schema.sql`) in the SQL editor
3. Paste Project URL + anon key into `js/config.js`
4. The topbar badge changes from "Local" to "Supabase" and products sync to the cloud.