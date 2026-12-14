/* ===== Coffee Products: CRUD, search, filter, stock, barcodes, details ===== */
const CoffeeProducts = (() => {
  const CATEGORIES = ["Classic", "Specialty", "Cold Coffee", "Seasonal"];
  let query = "";
  let catFilter = "";

  const profit = (p) => p.sellPrice - p.costPrice;
  const margin = (p) => p.sellPrice > 0 ? ((profit(p) / p.sellPrice) * 100) : 0;
  const money = (n) => "Rs " + Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 2 });

  function form(p = {}) {
    return `
      <div class="cf-form-grid" id="cfForm">
        <div><label>Coffee name</label><input name="name" value="${p.name || ""}" required></div>
        <div><label>Category</label><select name="category">
          ${CATEGORIES.map((c) => `<option ${p.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
        <div><label>Cost price (Rs)</label><input type="number" step="0.01" min="0" name="costPrice" value="${p.costPrice ?? 0}"></div>
        <div><label>Selling price (Rs)</label><input type="number" step="0.01" min="0" name="sellPrice" value="${p.sellPrice ?? 0}"></div>
        <div><label>Stock quantity</label><input type="number" min="0" name="stock" value="${p.stock ?? 0}"></div>
        <div><label>Barcode (leave blank to auto-generate)</label><input name="barcode" value="${p.barcode || ""}" placeholder="13-digit EAN-13"></div>
        <div class="full"><label>Image URL</label><input name="image" value="${p.image || ""}" placeholder="https://..."></div>
        <div class="full"><label>Description</label><textarea name="description">${p.description || ""}</textarea></div>
      </div>`;
  }

  function openForm(p) {
    cfModal(p ? "Edit " + p.name : "Add coffee product", form(p || {}),
      `<button class="cf-btn cf-btn-outline" data-close>Cancel</button>
       <button class="cf-btn cf-btn-gold" id="cfSave">${p ? "Save changes" : "Add product"}</button>`);
    document.getElementById("cfSave").onclick = () => {
      const d = cfFormData(document.getElementById("cfForm"));
      if (!d.name.trim()) return cfToast("Coffee name is required", "error");
      if (d.sellPrice <= 0) return cfToast("Selling price must be greater than 0", "error");
      // Unique barcode: auto-generate or validate the entered one
      if (!d.barcode) d.barcode = CoffeeBarcode.generate();
      else if (!/^\d{13}$/.test(d.barcode)) return cfToast("Barcode must be exactly 13 digits", "error");
      else if (CoffeeStore.list().some((x) => x.barcode === d.barcode && (!p || x.id !== p.id)))
        return cfToast("This barcode is already used by another product", "error");
      if (!d.dateAdded) d.dateAdded = new Date().toISOString().slice(0, 10);
      if (p) { CoffeeStore.update(p.id, d); cfToast("Product updated", "success"); }
      else { CoffeeStore.add(d); cfToast("Product added", "success"); }
      cfCloseModal();
      CoffeeApp.refresh();
    };
  }

  function stockModal(p) {
    cfModal("Update stock — " + p.name, `
      <div class="cf-form-grid" id="cfStockForm">
        <div><label>Current stock</label><input value="${p.stock}" disabled></div>
        <div><label>New stock quantity</label><input type="number" min="0" name="stock" value="${p.stock}"></div>
      </div>`,
      `<button class="cf-btn cf-btn-outline" data-close>Cancel</button>
       <button class="cf-btn cf-btn-success" id="cfSaveStock">Update stock</button>`);
    document.getElementById("cfSaveStock").onclick = () => {
      const d = cfFormData(document.getElementById("cfStockForm"));
      if (d.stock < 0) return cfToast("Stock cannot be negative", "error");
      CoffeeStore.update(p.id, { stock: d.stock });
      cfToast("Stock updated to " + d.stock, "success");
      cfCloseModal();
      CoffeeApp.refresh();
    };
  }

  function details(p) {
    cfModal(p.name, `
      <div class="cf-grid cf-grid-2">
        <div>
          <img class="cf-detail-img" src="${p.image || ""}" alt="${p.name} coffee"
               onerror="this.style.display='none'">
          <div class="cf-barcode-box" id="cfPrintArea">
            <div style="font-weight:700;margin-bottom:6px">${p.name} · ${p.category}</div>
            <svg id="cfBarcodeSvg"></svg>
            <div class="cf-barcode-txt">${p.barcode}</div>
          </div>
        </div>
        <div>
          <div class="cf-kv"><span>Product ID</span><strong>${p.id}</strong></div>
          <div class="cf-kv"><span>Category</span><span class="cf-badge-cat">${p.category}</span></div>
          <div class="cf-kv"><span>Cost price</span><strong>${money(p.costPrice)}</strong></div>
          <div class="cf-kv"><span>Selling price</span><strong>${money(p.sellPrice)}</strong></div>
          <div class="cf-kv"><span>Profit</span><strong style="color:var(--success)">${money(profit(p))}</strong></div>
          <div class="cf-kv"><span>Profit margin</span><strong>${margin(p).toFixed(1)}%</strong></div>
          <div class="cf-kv"><span>Stock</span><strong>${p.stock} units</strong></div>
          <div class="cf-kv"><span>Date added</span><strong>${p.dateAdded || "-"}</strong></div>
          <p class="muted" style="margin-top:12px;font-size:14px">${p.description || ""}</p>
        </div>
      </div>`,
      `<button class="cf-btn cf-btn-outline" data-close>Close</button>
       <button class="cf-btn cf-btn-outline" id="cfDownload"><i class="fa-solid fa-download"></i> Download barcode</button>
       <button class="cf-btn cf-btn-gold" id="cfPrint"><i class="fa-solid fa-print"></i> Print barcode</button>`, true);
    CoffeeBarcode.render(document.getElementById("cfBarcodeSvg"), p.barcode);
    document.getElementById("cfDownload").onclick = () => CoffeeBarcode.download(p.barcode, p.name);
    document.getElementById("cfPrint").onclick = () => window.print();
  }

  function card(p) {
    const stockBadge = p.stock <= 0 ? `<span class="cf-badge-out">Out of stock</span>`
      : p.stock <= CoffeeDashboard.LOW_STOCK_AT ? `<span class="cf-badge-low">Low · ${p.stock}</span>`
      : `<span class="cf-badge-ok">${p.stock} in stock</span>`;
    return `
      <article class="cf-pcard">
        <div class="cf-pimg">${p.image
          ? `<img src="${p.image}" alt="${p.name} coffee" loading="lazy" onerror="this.remove()">`
          : `<i class="fa-solid fa-mug-hot"></i>`}</div>
        <div class="cf-pbody">
          <div><span class="cf-badge-cat">${p.category}</span></div>
          <h3>${p.name}</h3>
          <div class="cf-barcode-txt"><i class="fa-solid fa-barcode"></i> ${p.barcode}</div>
          <p class="muted" style="font-size:13px">${p.description || ""}</p>
          <div class="cf-price-row">
            <span class="cf-price">${money(p.sellPrice)}</span>
            <span class="cf-profit">Profit ${money(profit(p))} · ${margin(p).toFixed(0)}%</span>
          </div>
          <div class="cf-price-row" style="font-size:13px">
            <span class="muted">Cost ${money(p.costPrice)}</span>${stockBadge}
          </div>
          <div class="cf-pfoot">
            <button class="cf-icon-btn" data-view="${p.id}" title="View details"><i class="fa-solid fa-eye"></i></button>
            <button class="cf-icon-btn" data-stock="${p.id}" title="Update stock"><i class="fa-solid fa-boxes-stacked"></i></button>
            <button class="cf-icon-btn" data-edit="${p.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="cf-icon-btn" data-del="${p.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>
      </article>`;
  }

  function render(content) {
    const all = CoffeeStore.list();
    const list = all.filter((p) =>
      (!catFilter || p.category === catFilter) &&
      (!query || (p.name + " " + p.barcode).toLowerCase().includes(query.toLowerCase())));

    content.innerHTML = `
      <div class="cf-section-head">
        <div><h2>Coffee Products</h2><div class="muted">${all.length} products · search by name or scan/search by barcode</div></div>
        <button class="cf-btn cf-btn-gold" id="addCoffee"><i class="fa-solid fa-plus"></i> Add coffee product</button>
      </div>
      <div class="cf-card" style="margin-bottom:18px">
        <div class="cf-toolbar">
          <div class="cf-search"><i class="fa-solid fa-magnifying-glass"></i>
            <input id="cfSearch" placeholder="Search by name or barcode (e.g. 8901001000018)" value="${query}"></div>
          <select id="cfCat"><option value="">All categories</option>
            ${CATEGORIES.map((c) => `<option ${catFilter === c ? "selected" : ""}>${c}</option>`).join("")}</select>
        </div>
        <div class="cf-table-wrap">
          <table>
            <thead><tr><th></th><th>Product</th><th>Barcode</th><th>Category</th>
              <th class="num">Cost</th><th class="num">Price</th><th class="num">Profit</th>
              <th class="num">Margin</th><th class="num">Stock</th><th>Added</th><th></th></tr></thead>
            <tbody>${list.map((p) => `<tr>
              <td><div class="cf-pimg" style="width:44px;height:44px;border-radius:10px;font-size:18px">${p.image
                ? `<img src="${p.image}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:10px" onerror="this.remove()">`
                : `<i class="fa-solid fa-mug-hot"></i>`}</div></td>
              <td><strong>${p.name}</strong><div class="muted" style="font-size:12px">ID: ${p.id}</div></td>
              <td class="cf-barcode-txt">${p.barcode}</td>
              <td><span class="cf-badge-cat">${p.category}</span></td>
              <td class="num">${money(p.costPrice)}</td>
              <td class="num cf-price">${money(p.sellPrice)}</td>
              <td class="num" style="color:var(--success);font-weight:700">${money(profit(p))}</td>
              <td class="num">${margin(p).toFixed(1)}%</td>
              <td class="num">${p.stock}</td>
              <td>${p.dateAdded || "-"}</td>
              <td><div class="cf-row-actions">
                <button class="cf-icon-btn" data-view="${p.id}" title="View"><i class="fa-solid fa-eye"></i></button>
                <button class="cf-icon-btn" data-stock="${p.id}" title="Stock"><i class="fa-solid fa-boxes-stacked"></i></button>
                <button class="cf-icon-btn" data-edit="${p.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="cf-icon-btn" data-del="${p.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
              </div></td></tr>`).join("") || `<tr><td colspan="11" class="cf-empty">No coffee products match your search</td></tr>`}</tbody>
          </table>
        </div>
      </div>
      <div class="cf-products">${list.map(card).join("")}</div>`;

    document.getElementById("addCoffee").onclick = () => openForm(null);
    document.getElementById("cfSearch").oninput = (e) => { query = e.target.value; CoffeeApp.refresh("products"); };
    document.getElementById("cfCat").onchange = (e) => { catFilter = e.target.value; CoffeeApp.refresh("products"); };
    content.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => details(CoffeeStore.find(b.dataset.view)));
    content.querySelectorAll("[data-stock]").forEach((b) => b.onclick = () => stockModal(CoffeeStore.find(b.dataset.stock)));
    content.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openForm(CoffeeStore.find(b.dataset.edit)));
    content.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      const p = CoffeeStore.find(b.dataset.del);
      cfModal("Delete product", `<p>Delete <strong>${p.name}</strong> permanently? This cannot be undone.</p>`,
        `<button class="cf-btn cf-btn-outline" data-close>Cancel</button>
         <button class="cf-btn cf-btn-danger" id="cfDelYes">Yes, delete</button>`);
      document.getElementById("cfDelYes").onclick = () => {
        CoffeeStore.remove(p.id);
        cfToast("Product deleted", "success");
        cfCloseModal();
        CoffeeApp.refresh();
      };
    });
  }

  return { render, openForm };
})();