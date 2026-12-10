/* ===== Suppliers: contacts and purchase history per supplier ===== */
(function () {
  let query = "";

  function supplierForm(s = {}) {
    return `
      <div class="form-grid" id="supForm">
        <div class="full"><label>Supplier / company name</label><input name="name" value="${Utils.esc(s.name || "")}" required></div>
        <div><label>Contact person</label><input name="contact" value="${Utils.esc(s.contact || "")}"></div>
        <div><label>Phone</label><input name="phone" value="${Utils.esc(s.phone || "")}"></div>
        <div class="full"><label>Email</label><input type="email" name="email" value="${Utils.esc(s.email || "")}"></div>
        <div class="full"><label>Address</label><textarea name="address">${Utils.esc(s.address || "")}</textarea></div>
      </div>`;
  }

  function openSupplier(s) {
    Utils.modal(s ? "Edit supplier" : "Add supplier", supplierForm(s || {}),
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveSup">Save supplier</button>`);
    document.getElementById("saveSup").onclick = () => {
      const d = Utils.formData(document.getElementById("supForm"));
      if (!d.name) return Utils.toast("Supplier name is required", "error");
      if (s) {
        Store.update("suppliers", s.id, d);
        Utils.toast("Supplier updated", "success");
      } else {
        Store.add("suppliers", d);
        Utils.toast("Supplier added", "success");
      }
      Utils.closeModal();
      Pages.suppliers();
    };
  }

  function purchasesOf(s) {
    return Store.list("purchases")
      .filter((p) => p.supplierId === s.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function viewSupplier(s) {
    const purchases = purchasesOf(s);
    const spend = Utils.sum(purchases, (p) => p.total);
    Utils.modal(s.name, `
      <div class="grid grid-3" style="margin-bottom:16px">
        <div class="card"><div class="stat-label">Purchases</div><div class="stat-value">${purchases.length}</div></div>
        <div class="card"><div class="stat-label">Total spend</div><div class="stat-value">${Utils.money(spend)}</div></div>
        <div class="card"><div class="stat-label">Last purchase</div><div class="stat-value" style="font-size:16px">${purchases[0] ? Utils.dateStr(purchases[0].date) : "-"}</div></div>
      </div>
      <p><strong>Contact:</strong> ${Utils.esc(s.contact)} · <strong>Phone:</strong> ${Utils.esc(s.phone)}</p>
      <p><strong>Email:</strong> ${Utils.esc(s.email)}</p>
      <p><strong>Address:</strong> ${Utils.esc(s.address)}</p>
      <div class="card-title" style="margin:14px 0 8px">Purchase history</div>
      <div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Ingredient</th><th>Ref</th><th class="num">Qty</th><th class="num">Unit cost</th><th class="num">Total</th></tr></thead>
        <tbody>${purchases.map((p) => {
          const ing = Store.find("ingredients", p.ingredientId);
          return `<tr><td>${Utils.dateStr(p.date)}</td><td>${ing ? Utils.esc(ing.name) : "-"}</td><td>${Utils.esc(p.ref)}</td>
            <td class="num">${Utils.num(p.qty)}</td><td class="num">${Utils.money(p.unitCost)}</td><td class="num price">${Utils.money(p.total)}</td></tr>`;
        }).join("") || `<tr><td colspan="6" class="empty">No purchases from this supplier yet</td></tr>`}</tbody>
      </table></div>`, `<button class="btn btn-outline" data-close>Close</button>`, true);
  }

  Pages.suppliers = function () {
    const content = document.getElementById("content");
    const all = Store.list("suppliers");
    const list = all.filter((s) => !query || (s.name + s.contact + s.phone).toLowerCase().includes(query.toLowerCase()));
    const totalSpend = Utils.sum(Store.list("purchases"), (p) => p.total);

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Suppliers</h2><div class="muted">${all.length} suppliers · ${Utils.money(totalSpend)} total purchases</div></div>
        <button class="btn btn-gold" id="addSup"><i class="fa-solid fa-plus"></i> Add supplier</button>
      </div>
      <div class="card">
        <div class="toolbar">
          <div class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="sSearch" placeholder="Search supplier, contact or phone" value="${Utils.esc(query)}"></div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Supplier</th><th>Contact</th><th class="num">Purchases</th><th class="num">Total spend</th><th>Last purchase</th><th></th></tr></thead>
          <tbody>${list.map((s) => {
            const p = purchasesOf(s);
            return `<tr>
              <td><strong>${Utils.esc(s.name)}</strong><div class="muted" style="font-size:12px">${Utils.esc(s.address)}</div></td>
              <td>${Utils.esc(s.contact)}<div class="muted" style="font-size:12px">${Utils.esc(s.phone)} · ${Utils.esc(s.email)}</div></td>
              <td class="num">${p.length}</td>
              <td class="num price">${Utils.money(Utils.sum(p, (x) => x.total))}</td>
              <td>${p[0] ? Utils.dateStr(p[0].date) : "-"}</td>
              <td><div class="row-actions">
                <button class="icon-btn btn-sm" data-view="${s.id}" title="History"><i class="fa-solid fa-eye"></i></button>
                <button class="icon-btn btn-sm" data-edit="${s.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="icon-btn btn-sm" data-del="${s.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
              </div></td></tr>`;
          }).join("") || `<tr><td colspan="6" class="empty">No suppliers found</td></tr>`}</tbody>
        </table></div>
      </div>`;

    document.getElementById("addSup").onclick = () => openSupplier(null);
    document.getElementById("sSearch").oninput = (e) => {
      query = e.target.value;
      Pages.suppliers();
      const el = document.getElementById("sSearch");
      el.focus(); el.setSelectionRange(query.length, query.length);
    };
    content.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => viewSupplier(Store.find("suppliers", b.dataset.view)));
    content.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openSupplier(Store.find("suppliers", b.dataset.edit)));
    content.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => Utils.confirm("Delete this supplier? Purchase records will be kept.", () => {
      Store.remove("suppliers", b.dataset.del);
      Utils.toast("Supplier deleted");
      Pages.suppliers();
    }));
  };
})();