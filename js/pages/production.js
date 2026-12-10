/* ===== Production: recipes, cost calculation, batches, waste, history ===== */
(function () {
  function recipeCost(r) {
    const ingCost = Utils.sum(r.items, (it) => {
      const ing = Store.find("ingredients", it.ingredientId);
      return ing ? ing.costPerUnit * it.qty : 0;
    });
    return { total: ingCost, perUnit: r.yield ? ingCost / r.yield : 0 };
  }

  function recipeForm(r = {}) {
    const products = Store.list("products");
    const ings = Store.list("ingredients");
    const rows = (r.items && r.items.length ? r.items : [{ ingredientId: "", qty: 0 }]);
    return `
      <div class="form-grid" id="recForm">
        <div><label>Finished product</label><select name="productId">
          ${products.map((p) => `<option value="${p.id}" ${p.id === r.productId ? "selected" : ""}>${Utils.esc(p.name)}</option>`).join("")}</select></div>
        <div><label>Yield (units per batch)</label><input type="number" name="yield" min="1" value="${r.yield ?? 10}"></div>
        <div class="full">
          <label>Ingredients</label>
          <div id="recItems">${rows.map(itemRow(ings)).join("")}</div>
          <button type="button" class="btn btn-outline btn-sm" id="addRecItem" style="margin-top:8px"><i class="fa-solid fa-plus"></i> Add ingredient</button>
        </div>
      </div>`;
  }

  function itemRow(ings) {
    return (it) => `
      <div class="form-grid" style="grid-template-columns:2fr 1fr auto;margin-bottom:8px" data-row>
        <select data-ing>${ings.map((i) => `<option value="${i.id}" ${i.id === it.ingredientId ? "selected" : ""}>${Utils.esc(i.name)} (${Utils.esc(i.unit)})</option>`).join("")}</select>
        <input type="number" step="0.01" data-qty value="${it.qty}">
        <button type="button" class="icon-btn" data-rm><i class="fa-solid fa-xmark"></i></button>
      </div>`;
  }

  function openRecipe(r) {
    Utils.modal(r ? "Edit recipe" : "New recipe", recipeForm(r || {}),
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveRec">Save recipe</button>`, true);
    const ings = Store.list("ingredients");
    const box = document.getElementById("recItems");
    document.getElementById("addRecItem").onclick = () => {
      box.insertAdjacentHTML("beforeend", itemRow(ings)({ ingredientId: ings[0]?.id, qty: 0 }));
      bindRemove();
    };
    function bindRemove() {
      box.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => b.closest("[data-row]").remove());
    }
    bindRemove();
    document.getElementById("saveRec").onclick = () => {
      const productId = document.querySelector("#recForm [name=productId]").value;
      const yieldQty = Number(document.querySelector("#recForm [name=yield]").value) || 1;
      const items = [...box.querySelectorAll("[data-row]")].map((row) => ({
        ingredientId: row.querySelector("[data-ing]").value,
        qty: Number(row.querySelector("[data-qty]").value) || 0
      })).filter((it) => it.qty > 0);
      if (!items.length) return Utils.toast("Add at least one ingredient", "error");
      const existing = Store.list("recipes").find((x) => x.productId === productId && (!r || x.id !== r.id));
      if (existing) return Utils.toast("This product already has a recipe", "error");
      const payload = { productId, yield: yieldQty, items };
      if (r) Store.update("recipes", r.id, payload);
      else Store.add("recipes", payload);
      Utils.toast("Recipe saved", "success");
      Utils.closeModal();
      Pages.production();
    };
  }

  // Run a production batch: deduct ingredients, add finished stock
  function openBatch(recipe) {
    const product = Store.find("products", recipe.productId);
    Utils.modal("New batch – " + product.name, `
      <div class="form-grid" id="batchForm">
        <div><label>Batches to produce</label><input type="number" name="batches" min="1" value="1"></div>
        <div><label>Manufacturing date</label><input type="date" name="mfgDate" value="${Utils.today()}"></div>
        <div><label>Expiry date</label><input type="date" name="expiryDate" value="${(() => { const d = new Date(); d.setDate(d.getDate() + 3); return d.toISOString().slice(0, 10); })()}"></div>
        <div><label>Rejected / wasted units</label><input type="number" name="rejected" min="0" value="0"></div>
        <div class="full muted" id="batchPreview"></div>
      </div>`,
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="runBatch">Run batch</button>`);

    const preview = () => {
      const n = Number(document.querySelector("#batchForm [name=batches]").value) || 1;
      const missing = recipe.items.filter((it) => {
        const ing = Store.find("ingredients", it.ingredientId);
        return !ing || ing.stock < it.qty * n;
      });
      const c = recipeCost(recipe);
      document.getElementById("batchPreview").innerHTML =
        `Will produce <strong>${recipe.yield * n}</strong> units · batch cost ${Utils.money(c.total * n)} · ${missing.length ? `<span class="badge badge-danger">Insufficient: ${missing.map((m) => Utils.esc(Store.find("ingredients", m.ingredientId)?.name || "?")).join(", ")}</span>` : `<span class="badge badge-success">Ingredients available</span>`}`;
      return { n, missing };
    };
    preview();
    document.querySelector("#batchForm [name=batches]").oninput = preview;

    document.getElementById("runBatch").onclick = () => {
      const { n, missing } = preview();
      if (missing.length) return Utils.toast("Not enough ingredients", "error");
      const d = Utils.formData(document.getElementById("batchForm"));
      const rejected = Math.min(Number(d.rejected) || 0, recipe.yield * n);
      const good = recipe.yield * n - rejected;
      recipe.items.forEach((it) => {
        const ing = Store.find("ingredients", it.ingredientId);
        Store.update("ingredients", ing.id, { stock: Math.round((ing.stock - it.qty * n) * 100) / 100 });
        Store.add("stockMoves", { ingredientId: ing.id, type: "adjust", qty: -it.qty * n, date: Utils.today(), note: "Used in batch – " + product.name });
      });
      const cost = recipeCost(recipe).total * n;
      const batch = Store.add("productionBatches", {
        recipeId: recipe.id, productId: product.id, batches: n, produced: recipe.yield * n,
        good, rejected, cost, mfgDate: d.mfgDate, expiryDate: d.expiryDate, createdAt: new Date().toISOString()
      });
      Store.update("products", product.id, {
        stock: product.stock + good, mfgDate: d.mfgDate, expiryDate: d.expiryDate,
        costPrice: Math.round((cost / Math.max(good, 1)) * 100) / 100
      });
      Utils.toast(`Batch done: +${good} ${product.name}`, "success");
      Utils.closeModal();
      Pages.production();
    };
  }

  Pages.production = function () {
    const content = document.getElementById("content");
    const recipes = Store.list("recipes");
    const batches = [...Store.list("productionBatches")].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const totalCost = Utils.sum(batches, (b) => b.cost);
    const totalRejected = Utils.sum(batches, (b) => b.rejected);

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Production</h2><div class="muted">Recipes, batches and yield tracking</div></div>
        <button class="btn btn-gold" id="newRecipe"><i class="fa-solid fa-plus"></i> New recipe</button>
      </div>
      <div class="grid grid-3" style="margin-bottom:18px">
        <div class="card"><div class="stat-label">Batches run</div><div class="stat-value">${batches.length}</div></div>
        <div class="card"><div class="stat-label">Production cost</div><div class="stat-value">${Utils.money(totalCost)}</div></div>
        <div class="card"><div class="stat-label">Rejected / wasted units</div><div class="stat-value">${totalRejected}</div></div>
      </div>
      <div class="card" style="margin-bottom:18px">
        <div class="card-header"><div class="card-title">Recipes</div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Product</th><th class="num">Yield</th><th>Ingredients</th><th class="num">Cost / batch</th><th class="num">Cost / unit</th><th></th></tr></thead>
          <tbody>${recipes.map((r) => {
            const p = Store.find("products", r.productId);
            const c = recipeCost(r);
            return `<tr>
              <td><strong>${p ? Utils.esc(p.name) : "-"}</strong></td>
              <td class="num">${r.yield}</td>
              <td class="muted" style="white-space:normal">${r.items.map((it) => {
                const ing = Store.find("ingredients", it.ingredientId);
                return `${ing ? Utils.esc(ing.name) : "?"} ${Utils.num(it.qty)}${ing ? Utils.esc(ing.unit) : ""}`;
              }).join(", ")}</td>
              <td class="num">${Utils.money(c.total)}</td>
              <td class="num price">${Utils.money(c.perUnit)}</td>
              <td><div class="row-actions">
                <button class="btn btn-sm btn-success" data-run="${r.id}"><i class="fa-solid fa-play"></i> Run batch</button>
                <button class="icon-btn btn-sm" data-edit="${r.id}"><i class="fa-solid fa-pen"></i></button>
                <button class="icon-btn btn-sm" data-del="${r.id}"><i class="fa-solid fa-trash"></i></button>
              </div></td></tr>`;
          }).join("") || `<tr><td colspan="6" class="empty">No recipes yet</td></tr>`}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">Batch history</div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Product</th><th class="num">Batches</th><th class="num">Produced</th><th class="num">Good</th><th class="num">Rejected</th><th class="num">Cost</th><th>Mfg</th><th>Expiry</th></tr></thead>
          <tbody>${batches.map((b) => {
            const p = Store.find("products", b.productId);
            return `<tr><td>${Utils.dateTimeStr(b.createdAt)}</td><td>${p ? Utils.esc(p.name) : "-"}</td>
              <td class="num">${b.batches}</td><td class="num">${b.produced}</td><td class="num">${b.good}</td>
              <td class="num">${b.rejected ? `<span class="badge badge-danger">${b.rejected}</span>` : 0}</td>
              <td class="num">${Utils.money(b.cost)}</td><td>${Utils.dateStr(b.mfgDate)}</td><td>${Utils.expiryBadge(b.expiryDate)}</td></tr>`;
          }).join("") || `<tr><td colspan="9" class="empty">No batches yet</td></tr>`}</tbody>
        </table></div>
      </div>`;

    document.getElementById("newRecipe").onclick = () => openRecipe(null);
    content.querySelectorAll("[data-run]").forEach((b) => b.onclick = () => openBatch(Store.find("recipes", b.dataset.run)));
    content.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openRecipe(Store.find("recipes", b.dataset.edit)));
    content.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => Utils.confirm("Delete this recipe?", () => {
      Store.remove("recipes", b.dataset.del);
      Utils.toast("Recipe deleted");
      Pages.production();
    }));
  };
})();