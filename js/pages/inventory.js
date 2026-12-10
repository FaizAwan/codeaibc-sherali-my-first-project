/* ===== Inventory: ingredients, purchases, adjustments, waste, alerts ===== */
(function () {
  let tab = "stock";

  function ingredientForm(i = {}) {
    return `
      <div class="form-grid" id="ingForm">
        <div class="full"><label>Ingredient name</label><input name="name" value="${Utils.esc(i.name || "")}" required></div>
        <div><label>Unit (kg, ltr, pcs)</label><input name="unit" value="${Utils.esc(i.unit || "kg")}"></div>
        <div><label>Cost per unit</label><input type="number" step="0.01" name="costPerUnit" value="${i.costPerUnit ?? 0}"></div>
        <div><label>Current stock</label><input type="number" step="0.01" name="stock" value="${i.stock ?? 0}"></div>
        <div><label>Minimum stock alert</label><input type="number" step="0.01" name="minStock" value="${i.minStock ?? 0}"></div>
        <div class="full"><label>Expiry date</label><input type="date" name="expiryDate" value="${i.expiryDate || ""}"></div>
      </div>`;
  }

  function openIngredient(i) {
    Utils.modal(i ? "Edit ingredient" : "Add ingredient", ingredientForm(i || {}),
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveIng">Save</button>`);
    document.getElementById("saveIng").onclick = () => {
      const data = Utils.formData(document.getElementById("ingForm"));
      if (!data.name) return Utils.toast("Name is required", "error");
      if (i) Store.update("ingredients", i.id, data);
      else Store.add("ingredients", data);
      Utils.toast("Ingredient saved", "success");
      Utils.closeModal();
      Pages.inventory();
    };
  }

  // Generic stock movement (adjustment, damage/waste, purchase receiving)
  function openMove(ing, kind) {
    const titles = { adjust: "Stock adjustment", waste: "Record damaged / wasted", receive: "Receive stock" };
    const suppliers = Store.list("suppliers");
    const supplierField = kind === "receive"
      ? `<div class="full"><label>Supplier</label><select name="supplierId">${suppliers.map((s) => `<option value="${s.id}">${Utils.esc(s.name)}</option>`).join("")}</select></div>
         <div><label>Unit cost</label><input type="number" step="0.01" name="unitCost" value="${ing.costPerUnit}"></div>
         <div><label>Invoice ref</label><input name="ref" placeholder="PO-123"></div>`
      : "";
    const qtyLabel = kind === "adjust" ? "Quantity (use negative to reduce)" : "Quantity";
    Utils.modal(titles[kind] + " – " + ing.name, `
      <div class="form-grid" id="moveForm">
        <div><label>${qtyLabel}</label><input type="number" step="0.01" name="qty" value="${kind === "adjust" ? 0 : 1}"></div>
        <div><label>Date</label><input type="date" name="date" value="${Utils.today()}"></div>
        ${supplierField}
        <div class="full"><label>Reason / note</label><input name="note" placeholder="${kind === "waste" ? "Expired, dropped, spoiled..." : ""}"></div>
      </div>`,
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveMove">Save</button>`);
    document.getElementById("saveMove").onclick = () => {
      const d = Utils.formData(document.getElementById("moveForm"));
      let qty = Number(d.qty);
      if (!qty) return Utils.toast("Enter a quantity", "error");
      if (kind === "waste") qty = -Math.abs(qty);
      const fresh = Store.find("ingredients", ing.id);
      if (fresh.stock + qty < 0) return Utils.toast("Not enough stock", "error");
      Store.update("ingredients", ing.id, {
        stock: Math.round((fresh.stock + qty) * 100) / 100,
        costPerUnit: kind === "receive" && d.unitCost ? Number(d.unitCost) : fresh.costPerUnit
      });
      Store.add("stockMoves", { ingredientId: ing.id, type: kind, qty, date: d.date, note: d.note || "", ref: d.ref || "" });
      if (kind === "receive") {
        Store.add("purchases", {
          date: d.date, supplierId: d.supplierId, ingredientId: ing.id,
          qty: Math.abs(qty), unitCost: Number(d.unitCost) || 0,
          total: Math.abs(qty) * (Number(d.unitCost) || 0), ref: d.ref || ""
        });
      }
      Utils.toast("Stock updated", "success");
      Utils.closeModal();
      Pages.inventory();
    };
  }

  function stockTab() {
    const ings = Store.list("ingredients");
    const low = ings.filter((i) => i.stock <= i.minStock);
    const expiring = ings.filter((i) => { const d = Utils.daysUntil(i.expiryDate); return d !== null && d <= 7; });
    const value = Utils.sum(ings, (i) => i.stock * i.costPerUnit);
    return `
      <div class="grid grid-3" style="margin-bottom:18px">
        <div class="card"><div class="stat-label">Stock value</div><div class="stat-value">${Utils.money(value)}</div></div>
        <div class="card"><div class="stat-label">Low-stock ingredients</div><div class="stat-value">${low.length}</div>
          <div class="muted" style="font-size:12px">${low.map((i) => Utils.esc(i.name)).join(", ") || "None"}</div></div>
        <div class="card"><div class="stat-label">Expiring within 7 days</div><div class="stat-value">${expiring.length}</div>
          <div class="muted" style="font-size:12px">${expiring.map((i) => Utils.esc(i.name)).join(", ") || "None"}</div></div>
      </div>
      <div class="card"><div class="table-wrap"><table>
        <thead><tr><th>Ingredient</th><th class="num">Stock</th><th class="num">Min</th><th class="num">Cost/unit</th><th>Expiry</th><th>Status</th><th></th></tr></thead>
        <tbody>${ings.map((i) => `<tr>
          <td><strong>${Utils.esc(i.name)}</strong></td>
          <td class="num">${Utils.num(i.stock)} ${Utils.esc(i.unit)}</td>
          <td class="num">${Utils.num(i.minStock)}</td>
          <td class="num">${Utils.money(i.costPerUnit)}</td>
          <td>${Utils.expiryBadge(i.expiryDate)}</td>
          <td>${i.stock <= i.minStock ? `<span class="badge badge-warning">Low stock</span>` : `<span class="badge badge-success">OK</span>`}</td>
          <td><div class="row-actions">
            <button class="btn btn-sm btn-success" data-recv="${i.id}">Receive</button>
            <button class="btn btn-sm btn-outline" data-adj="${i.id}">Adjust</button>
            <button class="btn btn-sm btn-danger" data-waste="${i.id}">Waste</button>
            <button class="icon-btn btn-sm" data-edit="${i.id}"><i class="fa-solid fa-pen"></i></button>
            <button class="icon-btn btn-sm" data-del="${i.id}"><i class="fa-solid fa-trash"></i></button>
          </div></td></tr>`).join("") || `<tr><td colspan="7" class="empty">No ingredients</td></tr>`}</tbody>
      </table></div></div>`;
  }

  function purchasesTab() {
    const rows = [...Store.list("purchases")].sort((a, b) => new Date(b.date) - new Date(a.date));
    return `<div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Ingredient</th><th>Supplier</th><th>Ref</th><th class="num">Qty</th><th class="num">Unit cost</th><th class="num">Total</th></tr></thead>
      <tbody>${rows.map((p) => {
        const ing = Store.find("ingredients", p.ingredientId);
        const sup = Store.find("suppliers", p.supplierId);
        return `<tr><td>${Utils.dateStr(p.date)}</td><td>${ing ? Utils.esc(ing.name) : "-"}</td><td>${sup ? Utils.esc(sup.name) : "-"}</td>
          <td>${Utils.esc(p.ref)}</td><td class="num">${Utils.num(p.qty)}</td><td class="num">${Utils.money(p.unitCost)}</td><td class="num price">${Utils.money(p.total)}</td></tr>`;
      }).join("") || `<tr><td colspan="7" class="empty">No purchases yet</td></tr>`}</tbody>
    </table></div></div>`;
  }

  function movesTab() {
    const rows = [...Store.list("stockMoves")].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 100);
    const label = { adjust: "Adjustment", waste: "Damaged / Wasted", receive: "Received" };
    return `<div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Ingredient</th><th>Type</th><th class="num">Qty</th><th>Note</th></tr></thead>
      <tbody>${rows.map((m) => {
        const ing = Store.find("ingredients", m.ingredientId);
        return `<tr><td>${Utils.dateStr(m.date)}</td><td>${ing ? Utils.esc(ing.name) : "-"}</td>
          <td><span class="badge ${m.type === "waste" ? "badge-danger" : m.type === "receive" ? "badge-success" : "badge-brown"}">${label[m.type]}</span></td>
          <td class="num">${m.qty > 0 ? "+" : ""}${Utils.num(m.qty)}</td><td>${Utils.esc(m.note)}</td></tr>`;
      }).join("") || `<tr><td colspan="5" class="empty">No movements</td></tr>`}</tbody>
    </table></div></div>`;
  }

  function suppliersTab() {
    const sups = Store.list("suppliers");
    return `<div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Supplier</th><th>Contact</th><th class="num">Purchases</th><th class="num">Total spend</th><th>Last purchase</th></tr></thead>
      <tbody>${sups.map((s) => {
        const p = Store.list("purchases").filter((x) => x.supplierId === s.id);
        const last = p.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        return `<tr><td><strong>${Utils.esc(s.name)}</strong></td><td>${Utils.esc(s.contact)}</td>
          <td class="num">${p.length}</td><td class="num price">${Utils.money(Utils.sum(p, (x) => x.total))}</td>
          <td>${last ? Utils.dateStr(last.date) : "-"}</td></tr>`;
      }).join("") || `<tr><td colspan="5" class="empty">No suppliers</td></tr>`}</tbody>
    </table></div></div>`;
  }

  Pages.inventory = function () {
    const content = document.getElementById("content");
    const tabs = { stock: "Stock & Ingredients", purchases: "Purchases", moves: "Movements & Waste", suppliers: "Supplier History" };
    const body = { stock: stockTab, purchases: purchasesTab, moves: movesTab, suppliers: suppliersTab }[tab]();

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Inventory</h2><div class="muted">Raw materials, ingredients and stock movements</div></div>
        <button class="btn btn-gold" id="addIng"><i class="fa-solid fa-plus"></i> Add ingredient</button>
      </div>
      <div class="toolbar">${Object.entries(tabs).map(([k, v]) =>
        `<button class="btn ${tab === k ? "btn-gold" : "btn-outline"} btn-sm" data-tab="${k}">${v}</button>`).join("")}</div>
      ${body}`;

    document.getElementById("addIng").onclick = () => openIngredient(null);
    content.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { tab = b.dataset.tab; Pages.inventory(); });
    content.querySelectorAll("[data-recv]").forEach((b) => b.onclick = () => openMove(Store.find("ingredients", b.dataset.recv), "receive"));
    content.querySelectorAll("[data-adj]").forEach((b) => b.onclick = () => openMove(Store.find("ingredients", b.dataset.adj), "adjust"));
    content.querySelectorAll("[data-waste]").forEach((b) => b.onclick = () => openMove(Store.find("ingredients", b.dataset.waste), "waste"));
    content.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openIngredient(Store.find("ingredients", b.dataset.edit)));
    content.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => Utils.confirm("Delete this ingredient?", () => {
      Store.remove("ingredients", b.dataset.del);
      Utils.toast("Ingredient deleted");
      Pages.inventory();
    }));
  };
})();