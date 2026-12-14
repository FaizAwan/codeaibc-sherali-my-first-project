/* ===== Coffee Dashboard: KPIs computed from real product data ===== */
const CoffeeDashboard = (() => {
  const LOW_STOCK_AT = 10;

  function stats() {
    const list = CoffeeStore.list();
    const inventoryValue = list.reduce((a, p) => a + p.costPrice * p.stock, 0);
    const salesValue = list.reduce((a, p) => a + p.sellPrice * p.stock, 0);
    const profit = salesValue - inventoryValue;
    const low = list.filter((p) => p.stock <= LOW_STOCK_AT);
    return {
      count: list.length, inventoryValue, salesValue, profit, low,
      units: list.reduce((a, p) => a + p.stock, 0)
    };
  }

  function render(content) {
    const s = stats();
    const money = (n) => "Rs " + Math.round(n).toLocaleString("en-PK");
    const stat = (icon, cls, label, value, note) => `
      <div class="cf-card"><div class="cf-stat">
        <div class="cf-stat-icon ${cls}"><i class="fa-solid ${icon}"></i></div>
        <div><div class="cf-stat-label">${label}</div><div class="cf-stat-value">${value}</div>
        ${note ? `<div class="cf-stat-note">${note}</div>` : ""}</div>
      </div></div>`;

    content.innerHTML = `
      <div class="cf-section-head">
        <div><h2>Dashboard</h2><div class="muted">Live overview of your coffee inventory</div></div>
        <button class="cf-btn cf-btn-gold" id="dashAdd"><i class="fa-solid fa-plus"></i> Add coffee product</button>
      </div>
      <div class="cf-grid cf-grid-5">
        ${stat("fa-mug-saucer", "bg-coffee", "Coffee Products", s.count, s.units + " units in stock")}
        ${stat("fa-sack-dollar", "bg-gold", "Inventory Value", money(s.inventoryValue), "at cost price")}
        ${stat("fa-cart-shopping", "bg-blue", "Potential Sales", money(s.salesValue), "at selling price")}
        ${stat("fa-arrow-trend-up", "bg-green", "Expected Profit", money(s.profit), "if all stock sells")}
        ${stat("fa-triangle-exclamation", "bg-red", "Low Stock", s.low.length, s.low.map((p) => p.name).join(", ") || "All good")}
      </div>
      <div class="cf-grid cf-grid-2" style="margin-top:18px">
        <div class="cf-card">
          <h3 style="margin-bottom:12px"><i class="fa-solid fa-list-check"></i> Stock levels</h3>
          ${CoffeeStore.list().map((p) => `
            <div class="cf-kv"><span>${p.name}</span>
              <span>${p.stock <= 0 ? '<span class="cf-badge-out">Out of stock</span>'
                : p.stock <= LOW_STOCK_AT ? `<span class="cf-badge-low">${p.stock} left</span>`
                : `<span class="cf-badge-ok">${p.stock} in stock</span>`}</span></div>`).join("") || `<div class="cf-empty">No products yet</div>`}
        </div>
        <div class="cf-card">
          <h3 style="margin-bottom:12px"><i class="fa-solid fa-chart-simple"></i> Profit per cup</h3>
          ${CoffeeStore.list().map((p) => {
            const profit = p.sellPrice - p.costPrice;
            const max = Math.max(...CoffeeStore.list().map((x) => x.sellPrice - x.costPrice), 1);
            const pct = Math.round((profit / max) * 100);
            return `<div class="cf-kv"><span>${p.name}</span>
              <span style="min-width:45%;display:flex;align-items:center;gap:10px">
                <span class="cf-progress" style="flex:1;height:8px;background:var(--cream-2);border-radius:8px;overflow:hidden">
                  <span style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#c9962e,#e6b954)"></span></span>
                <strong>Rs ${profit}</strong></span></div>`;
          }).join("") || `<div class="cf-empty">No products yet</div>`}
        </div>
      </div>`;
    document.getElementById("dashAdd").onclick = () => CoffeeProducts.openForm(null);
  }

  return { render, stats, LOW_STOCK_AT };
})();