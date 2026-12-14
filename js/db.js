/* ===== Db: Supabase REST adapter with localStorage demo fallback =====
   - enabled(): true when config.js has a URL + anon key.
   - pull(): fetch every collection from Supabase (used by Store on start).
   - push(op, collection, item): mirror a local write to Supabase.
   - signIn/signOut/getUser: Supabase Auth (email + password).
   Tables use shape { id, data jsonb } so the existing synchronous Store API
   keeps working unchanged. */
const Db = (() => {
  const cfg = window.SUPABASE_CONFIG || { url: "", key: "" };
  const TOKEN_KEY = "sb_access_token";
  const token = () => sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || "";

  const enabled = () => !!(cfg.url && cfg.key);

  // Collections stored in dedicated tables vs the generic app_data table
  const DEDICATED = ["products", "customers", "orders"];
  const COLLECTIONS = [
    "products", "ingredients", "suppliers", "recipes", "customers", "orders",
    "sales", "productionBatches", "stockMoves", "expenses", "purchases"
  ];

  function headers() {
    const h = {
      "apikey": cfg.key,
      "Authorization": "Bearer " + (token() || cfg.key),
      "Content-Type": "application/json"
    };
    return h;
  }

  function tableFor(col) { return DEDICATED.includes(col) ? col : "app_data"; }

  function rowToItem(col, r) {
    return r.data ? { id: r.id, ...r.data } : r;
  }
  function itemToRow(col, item) {
    const { id, ...data } = item;
    const row = { id: String(id), data };
    if (!DEDICATED.includes(col)) row.collection = col;
    return row;
  }

  async function pull() {
    if (!enabled()) return null;
    const out = {};
    try {
      for (const col of COLLECTIONS) {
        const t = tableFor(col);
        const url = t === "app_data"
          ? `${cfg.url}/rest/v1/app_data?select=*&collection=eq.${col}`
          : `${cfg.url}/rest/v1/${t}?select=*`;
        const res = await fetch(url, { headers: headers() });
        if (!res.ok) throw new Error("Pull failed: " + col + " (" + res.status + ")");
        const rows = await res.json();
        out[col] = rows.map((r) => rowToItem(col, r));
      }
      // site settings (key/value)
      const res = await fetch(`${cfg.url}/rest/v1/site_settings?select=*`, { headers: headers() });
      if (res.ok) {
        const rows = await res.json();
        out.settings = {};
        rows.forEach((r) => { out.settings[r.key] = r.value; });
      }
      return out;
    } catch (err) {
      console.warn("Supabase pull failed, using local data:", err.message);
      return null;
    }
  }

  async function push(op, col, item) {
    if (!enabled()) return;
    try {
      const t = tableFor(col);
      let url = `${cfg.url}/rest/v1/${t}`;
      let opts = { headers: headers() };
      if (op === "remove") {
        url += t === "app_data" ? `?collection=eq.${col}&id=eq.${item.id}` : `?id=eq.${item.id}`;
        opts.method = "DELETE";
      } else {
        url += "?on_conflict=id";
        opts.method = "POST";
        opts.headers = { ...opts.headers, Prefer: "resolution=merge-duplicates,return=minimal" };
        opts.body = JSON.stringify(itemToRow(col, item));
      }
      const res = await fetch(url, opts);
      if (!res.ok) console.warn("Supabase push failed:", col, res.status);
    } catch (err) {
      console.warn("Supabase push error:", err.message);
    }
  }

  async function pushSettings(settings) {
    if (!enabled()) return;
    try {
      const rows = Object.entries(settings).map(([key, value]) => ({ key, value }));
      await fetch(`${cfg.url}/rest/v1/site_settings?on_conflict=key`, {
        method: "POST",
        headers: { ...headers(), Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(rows)
      });
    } catch (err) { console.warn("Settings push failed:", err.message); }
  }

  /* ---- Auth ---- */
  async function signIn(email, password) {
    if (!enabled()) {
      // Demo mode: single documented credential, session only
      if (email === "admin@shaikhsbakery.test" && password === "demo1234") {
        sessionStorage.setItem("demo_admin", "1");
        return { ok: true, demo: true };
      }
      return { ok: false, error: "Wrong email or password (demo: admin@shaikhsbakery.test / demo1234)" };
    }
    try {
      const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { "apikey": cfg.key, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error_description || data.msg || "Login failed" };
      sessionStorage.setItem(TOKEN_KEY, data.access_token);
      localStorage.setItem(TOKEN_KEY, data.refresh_token);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, error: "Network error: " + err.message };
    }
  }

  async function getUser() {
    if (!enabled()) return sessionStorage.getItem("demo_admin") ? { demo: true } : null;
    if (!token()) return null;
    try {
      const res = await fetch(`${cfg.url}/auth/v1/user`, { headers: headers() });
      return res.ok ? await res.json() : null;
    } catch { return null; }
  }

  async function signOut() {
    sessionStorage.removeItem("demo_admin");
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    if (enabled()) {
      try { await fetch(`${cfg.url}/auth/v1/logout`, { method: "POST", headers: headers() }); } catch {}
    }
  }

  return { enabled, pull, push, pushSettings, signIn, signOut, getUser, COLLECTIONS };
})();
window.Db = Db;