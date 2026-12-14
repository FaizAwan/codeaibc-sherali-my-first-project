/* ===== Persistent storage layer =====
   Wraps Store so every product add/update/delete is also written to Supabase
   (PostgreSQL) when window.SUPABASE is configured. On startup it pulls the
   latest products from the database, so every device sees the same catalogue. */
const Db = (() => {
  const cfg = () => window.SUPABASE || {};
  const enabled = () => !!(cfg().url && cfg().anonKey);

  function headers() {
    return {
      "apikey": cfg().anonKey,
      "Authorization": "Bearer " + cfg().anonKey,
      "Content-Type": "application/json",
      "Prefer": "return=minimal"
    };
  }

  // Convert between the app's camelCase product and the DB's snake_case columns
  const toRow = (p) => ({
    id: p.id, name: p.name, sku: p.sku, barcode: p.barcode, category: p.category,
    cost_price: Number(p.costPrice) || 0, sell_price: Number(p.sellPrice) || 0,
    stock: Number(p.stock) || 0, min_stock: Number(p.minStock) || 0,
    mfg_date: p.mfgDate || null, expiry_date: p.expiryDate || null,
    description: p.description || "", variations: p.variations || "", image: p.image || ""
  });
  const fromRow = (r) => ({
    id: r.id, name: r.name, sku: r.sku || "", barcode: r.barcode || "", category: r.category || "Cakes",
    costPrice: Number(r.cost_price) || 0, sellPrice: Number(r.sell_price) || 0,
    stock: Number(r.stock) || 0, minStock: Number(r.min_stock) || 0,
    mfgDate: r.mfg_date || "", expiryDate: r.expiry_date || "",
    description: r.description || "", variations: r.variations || "", image: r.image || ""
  });

  async function pullProducts() {
    if (!enabled()) return;
    try {
      const res = await fetch(cfg().url + "/rest/v1/products?select=*", { headers: headers() });
      if (!res.ok) throw new Error("Supabase read failed (" + res.status + ")");
      const rows = await res.json();
      const local = Store.list("products");
      const byId = Object.fromEntries(local.map((p) => [p.id, p]));
      rows.map(fromRow).forEach((r) => { byId[r.id] = { ...byId[r.id], ...r }; });
      // Keep any locally-created products not yet synced by pushing them up
      const missing = local.filter((p) => !rows.some((r) => r.id === p.id));
      Store.all().products = Object.values(byId);
      Store.save();
      missing.forEach((p) => pushProduct(p));
    } catch (err) {
      console.warn("Cloud sync unavailable, using local data:", err.message);
    }
  }

  async function pushProduct(p) {
    if (!enabled()) return;
    try {
      const res = await fetch(cfg().url + "/rest/v1/products", {
        method: "POST", headers: headers(), body: JSON.stringify([toRow(p)])
      });
      if (!res.ok) console.warn("Supabase write failed (" + res.status + ")");
    } catch (err) { console.warn("Supabase write failed:", err.message); }
  }

  async function deleteProduct(id) {
    if (!enabled()) return;
    try {
      await fetch(cfg().url + "/rest/v1/products?id=eq." + encodeURIComponent(id),
        { method: "DELETE", headers: headers() });
    } catch (err) { console.warn("Supabase delete failed:", err.message); }
  }

  // Hook into Store so every product change syncs automatically
  function wire() {
    const add = Store.add, update = Store.update, remove = Store.remove;
    Store.add = function (col, item) {
      const r = add(col, item);
      if (col === "products") pushProduct(r);
      return r;
    };
    Store.update = function (col, id, patch) {
      const r = update(col, id, patch);
      if (col === "products" && r) pushProduct(r);
      return r;
    };
    Store.remove = function (col, id) {
      if (col === "products") deleteProduct(id);
      remove(col, id);
    };
  }

  function init() {
    wire();
    pullProducts();
  }

  return { init, enabled, pullProducts };
})();

document.addEventListener("DOMContentLoaded", Db.init);