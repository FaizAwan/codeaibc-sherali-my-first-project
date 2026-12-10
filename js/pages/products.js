/* ===== Products: CRUD, margins, stock & expiry alerts ===== */
(function () {
  const CATEGORIES = ["Cakes", "Bread", "Biscuits", "Pastries", "Donuts", "Cookies", "Cupcakes", "Snacks", "Beverages", "Custom orders"];
  let query = "", catFilter = "";

  function margin(p) {
    return p.sellPrice > 0 ? ((p.sellPrice - p.costPrice) / p.sellPrice) * 100 : 0;
  }

  function form(p = {}) {
    const opts = CATEGORIES.map((c) => `<option ${p.category === c ? "selected" : ""}>${c}</option>`).join("");
    return `
      <div class="form-grid" id="prodForm">
        <div><label>Product name</label><input name="name" value="${Utils.esc(p.name || "")}" required></div>
        <div><label>Category</label><select name="category">${opts}</select></div>
        <div><label>SKU</label><input name="sku" value="${Utils.esc(p.sku || "")}"></div>
        <div><label>Barcode</label><input name="barcode" value="${Utils.esc(p.barcode || "")}"></div>
        <div><label>Cost price</label><input type="number" step="0.01" name="costPrice" value="${p.costPrice ?? 0}"></div>
        <div><label>Selling price</label><input type="number" step="0.01" name="sellPrice" value="${p.sellPrice ?? 0}"></div>
        <div><label>Stock quantity</label><input type="number" name="stock" value="${p.stock ?? 0}"></div>
        <div><label>Minimum stock alert</label><input type="number" name="minStock" value="${p.minStock ?? 5}"></div>
        <div><label>Manufacturing date</label><input type="date" name="mfgDate" value="${p.mfgDate || Utils.today()}"></div>
        <div><label>Expiry date</label><input type="date" name="expiryDate" value="${p.expiryDate || ""}"></div>
        <div><label>Variations (size, weight, flavor)</label><input name="variations" value="${Utils.esc(p.variations || "")}" placeholder="1 kg, 500 g"></div>
        <div><label>Image URL (optional)</label><input name="image" value="${Utils.esc(p.image || "")}"></div>
        <div class="full"><label>Description</label><textarea name="description">${Utils.esc(p.description || "")}</textarea></div>
      </div>`;
  }

  function openForm(p) {
    const footer = `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveProd">Save product</button>`;
    Utils.modal(p ? "Edit product" : "Add product", form(p || {}), footer, true);
    document.getElementById("saveProd").onclick = () => {
      const data = Utils.formData(document.getElementById("prodForm"));
      if (!data.name) return Utils.toast("Product name is required", "error");
      if (p) {
        Store.update("products", p.id, data);
        Utils.toast("Product updated", "success");
      } else {
        data.sku = data.sku || "SKU-" + Math.floor(Math.random() * 90000 + 10000);
        Store.add("products", { ...data, id: undefined });
        Utils.toast("Product added", "success");
      }
      Utils.closeModal();
      Pages.products();
    };
  }

  function view(p) {
    Utils.modal(p.name, `
      <div class="grid grid-2">
        <div>
          <div class="product-thumb" style="width:100%;height:160px;font-size:48px">${p.image ? `<img src="${Utils.esc(p.image)}" alt="">` : `<i class="fa-solid fa-cake-candles"></i>`}</div>
          <p class="muted" style="margin-top:12px">${Utils.esc(p.description)}</p>
        </div>
        <div>
          <p><strong>Category:</strong> ${p.category}</p>
          <p><strong>SKU:</strong> ${Utils.esc(p.sku)} | <strong>Barcode:</strong> ${Utils.esc(p.barcode)}</p>
          <p><strong>Cost:</strong> ${Utils.money(p.costPrice)} | <strong>Price:</strong> ${Utils.money(p.sellPrice)}</p>
          <p><strong>Profit margin:</strong> ${Utils.num(margin(p), 1)}%</p>
          <p><strong>Stock:</strong> ${p.stock} (min ${p.minStock}) ${Utils.stockBadge(p)}</p>
          <p><strong>Mfg:</strong> ${Utils.dateStr(p.mfgDate)} | <strong>Expiry:</strong> ${Utils.expiryBadge(p.expiryDate)}</p>
          <p><strong>Variations:</strong> ${Utils.esc(p.variations)}</p>
        </div>
      </div>`, `<button class="btn btn-outline" data-close>Close</button>`, true);
  }

  Pages.products = function () {
    const content = document.getElementById("content");
    const all = Store.list("products");
    const list = all.filter((p) =>
      (!catFilter || p.category === catFilter) &&
      (!query || (p.name + p.sku + p.barcode).toLowerCase().includes(query.toLowerCase())));
    const lowCount = all.filter((p) => p.stock <= p.minStock).length;

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Product Catalogue</h2><div class="muted">${all.length} products · ${lowCount} need restocking</div></div>
        <button class="btn btn-gold" id="addProd"><i class="fa-solid fa-plus"></i> Add product</button>
      </div>
      <div class="card">
        <div class="toolbar">
          <div class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="pSearch" placeholder="Search name, SKU or barcode" value="${Utils.esc(query)}"></div>
          <select id="pCat" style="max-width:200px"><option value="">All categories</option>
            ${CATEGORIES.map((c) => `<option ${catFilter === c ? "selected" : ""}>${c}</option>`).join("")}</select>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th></th><th>Product</th><th>Category</th><th>SKU / Barcode</th><th class="num">Cost</th><th class="num">Price</th><th class="num">Margin</th><th>Stock</th><th>Expiry</th><th></th></tr></thead>
          <tbody>${list.map((p) => `<tr>
            <td><div class="product-thumb">${p.image ? `<img src="${Utils.esc(p.image)}" alt="">` : `<i class="fa-solid fa-cake-candles"></i>`}</div></td>
            <td><strong>${Utils.esc(p.name)}</strong><div class="muted" style="font-size:12px">${Utils.esc(p.variations)}</div></td>
            <td><span class="badge badge-brown">${p.category}</span></td>
            <td><div>${Utils.esc(p.sku)}</div><div class="muted" style="font-size:12px">${Utils.esc(p.barcode)}</div></td>
            <td class="num">${Utils.money(p.costPrice)}</td>
            <td class="num price">${Utils.money(p.sellPrice)}</td>
            <td class="num">${Utils.num(margin(p), 1)}%</td>
            <td>${p.stock} ${Utils.stockBadge(p)}</td>
            <td>${Utils.expiryBadge(p.expiryDate)}</td>
            <td><div class="row-actions">
              <button class="icon-btn btn-sm" data-view="${p.id}" title="View"><i class="fa-solid fa-eye"></i></button>
              <button class="icon-btn btn-sm" data-edit="${p.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
              <button class="icon-btn btn-sm" data-del="${p.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
            </div></td></tr>`).join("") || `<tr><td colspan="10" class="empty">No products found</td></tr>`}</tbody>
        </table></div>
      </div>`;

    document.getElementById("addProd").onclick = () => openForm(null);
    document.getElementById("pSearch").oninput = (e) => { query = e.target.value; Pages.products(); const el = document.getElementById("pSearch"); el.focus(); el.setSelectionRange(query.length, query.length); };
    document.getElementById("pCat").onchange = (e) => { catFilter = e.target.value; Pages.products(); };
    content.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => view(Store.find("products", b.dataset.view)));
    content.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openForm(Store.find("products", b.dataset.edit)));
    content.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => Utils.confirm("Delete this product?", () => {
      Store.remove("products", b.dataset.del);
      Utils.toast("Product deleted");
      Pages.products();
    }));
  };
})();