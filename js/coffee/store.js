/* ===== Coffee Shop data store =====
   Persists to localStorage (survives refresh / browser close / PC restart).
   When window.SUPABASE is configured in js/config.js, every change is also
   synced to the "coffee_products" table (see supabase/coffee-schema.sql). */
const CoffeeStore = (() => {
  const KEY = "coffee_shop_v1";
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function seed() {
    // The 5 required coffee products, each with its own image and unique barcode
    return [
      { id: "cf1", name: "Espresso", category: "Classic", costPrice: 40, sellPrice: 120,
        description: "A bold, concentrated shot of rich crema-topped coffee — the heart of every café menu.",
        image: "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=600&q=80",
        barcode: "8901001000018", stock: 60, dateAdded: "2025-01-05" },
      { id: "cf2", name: "Cappuccino", category: "Classic", costPrice: 55, sellPrice: 180,
        description: "Equal parts espresso, steamed milk and velvety foam, dusted with cocoa powder.",
        image: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600&q=80",
        barcode: "8901001000025", stock: 45, dateAdded: "2025-01-05" },
      { id: "cf3", name: "Latte", category: "Specialty", costPrice: 60, sellPrice: 200,
        description: "Smooth espresso with generous steamed milk and a thin layer of latte art foam.",
        image: "https://images.unsplash.com/photo-1561047029-3000c68339ca?w=600&q=80",
        barcode: "8901001000032", stock: 50, dateAdded: "2025-01-06" },
      { id: "cf4", name: "Americano", category: "Classic", costPrice: 35, sellPrice: 150,
        description: "Espresso lengthened with hot water for a clean, full-bodied black coffee.",
        image: "https://images.unsplash.com/photo-1551030173-122aabc4489c?w=600&q=80",
        barcode: "8901001000049", stock: 8, dateAdded: "2025-01-06" },
      { id: "cf5", name: "Mocha", category: "Specialty", costPrice: 70, sellPrice: 230,
        description: "Espresso blended with dark chocolate and steamed milk, topped with whipped cream.",
        image: "https://images.unsplash.com/photo-1578314675249-a6919f11cd8c?w=600&q=80",
        barcode: "8901001000056", stock: 30, dateAdded: "2025-01-07" }
    ];
  }

  let items = load();
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* corrupted data -> reseed */ }
    const s = seed();
    localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(items)); }

  /* ---- Optional Supabase sync (same pattern as the bakery's db.js) ---- */
  const cfg = () => window.SUPABASE || {};
  const cloudOn = () => !!(cfg().url && cfg().anonKey);
  const toRow = (p) => ({
    id: p.id, name: p.name, category: p.category,
    cost_price: Number(p.costPrice) || 0, sell_price: Number(p.sellPrice) || 0,
    description: p.description || "", image: p.image || "",
    barcode: p.barcode || "", stock: Number(p.stock) || 0, date_added: p.dateAdded || null
  });
  async function push(p) {
    if (!cloudOn()) return;
    try {
      const res = await fetch(cfg().url + "/rest/v1/coffee_products", {
        method: "POST",
        headers: { "apikey": cfg().anonKey, "Authorization": "Bearer " + cfg().anonKey,
                   "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates" },
        body: JSON.stringify([toRow(p)])
      });
      if (!res.ok) console.warn("Supabase write failed (" + res.status + ")");
    } catch (err) { console.warn("Supabase offline, saved locally:", err.message); }
  }
  async function pull() {
    if (!cloudOn()) return;
    try {
      const res = await fetch(cfg().url + "/rest/v1/coffee_products?select=*",
        { headers: { "apikey": cfg().anonKey, "Authorization": "Bearer " + cfg().anonKey } });
      if (!res.ok) return;
      const rows = await res.json();
      rows.forEach((r) => {
        const mapped = {
          id: r.id, name: r.name, category: r.category || "Classic",
          costPrice: Number(r.cost_price) || 0, sellPrice: Number(r.sell_price) || 0,
          description: r.description || "", image: r.image || "",
          barcode: r.barcode || "", stock: Number(r.stock) || 0, dateAdded: r.date_added || ""
        };
        const i = items.findIndex((x) => x.id === mapped.id);
        if (i >= 0) items[i] = { ...items[i], ...mapped }; else items.push(mapped);
      });
      save();
      if (window.CoffeeApp) window.CoffeeApp.refresh();
    } catch (err) { console.warn("Supabase read failed:", err.message); }
  }
  async function cloudDelete(id) {
    if (!cloudOn()) return;
    try {
      await fetch(cfg().url + "/rest/v1/coffee_products?id=eq." + encodeURIComponent(id),
        { method: "DELETE", headers: { "apikey": cfg().anonKey, "Authorization": "Bearer " + cfg().anonKey } });
    } catch (err) { console.warn("Supabase delete failed:", err.message); }
  }

  return {
    uid,
    list: () => items,
    find: (id) => items.find((p) => p.id === id),
    add(p) { p.id = p.id || uid(); items.push(p); save(); push(p); return p; },
    update(id, patch) {
      const i = items.findIndex((x) => x.id === id);
      if (i < 0) return null;
      items[i] = { ...items[i], ...patch }; save(); push(items[i]);
      return items[i];
    },
    remove(id) { items = items.filter((x) => x.id !== id); save(); cloudDelete(id); },
    cloudOn, pull
  };
})();