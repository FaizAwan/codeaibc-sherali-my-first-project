/* ===== POS & Sales: search, barcode, cart, discount/tax, payments, invoices, returns ===== */
(function () {
  let cart = [];
  let search = "";
  let discount = 0;
  let method = "Cash";
  let customerId = "";
  let paidInput = null;

  function totals() {
    const subtotal = Utils.sum(cart, (l) => l.price * l.qty);
    const discAmt = subtotal * (discount / 100);
    const taxable = subtotal - discAmt;
    const tax = taxable * ((Store.get("settings").taxRate || 0) / 100);
    const total = Math.round((taxable + tax) * 100) / 100;
    return { subtotal, discAmt, tax, total };
  }

  function addToCart(p) {
    if (!p) return Utils.toast("Product not found", "error");
    const line = cart.find((l) => l.productId === p.id);
    const inCart = line ? line.qty : 0;
    if (inCart + 1 > p.stock) return Utils.toast("Not enough stock for " + p.name, "error");
    if (line) line.qty++;
    else cart.push({ productId: p.id, name: p.name, price: p.sellPrice, qty: 1 });
    render();
  }

  function setQty(id, qty) {
    const p = Store.find("products", id);
    const line = cart.find((l) => l.productId === id);
    if (!line) return;
    if (qty <= 0) cart = cart.filter((l) => l.productId !== id);
    else if (p && qty > p.stock) return Utils.toast("Only " + p.stock + " in stock", "error");
    else line.qty = qty;
    render();
  }

  function checkout() {
    if (!cart.length) return Utils.toast("Cart is empty", "error");
    const t = totals();
    const paid = paidInput === null || paidInput === "" ? t.total : Math.min(Number(paidInput), t.total);
    const sale = {
      invoice: "INV-" + (2000 + Store.list("sales").length + 1),
      date: new Date().toISOString(),
      items: cart.map((l) => ({ productId: l.productId, name: l.name, price: l.price, qty: l.qty, subtotal: l.price * l.qty })),
      subtotal: t.subtotal, discount: discount, tax: t.tax, total: t.total,
      paid, due: Math.max(0, t.total - paid), method, customerId: customerId || null, returned: false
    };
    sale.items.forEach((it) => {
      const p = Store.find("products", it.productId);
      if (p) Store.update("products", p.id, { stock: p.stock - it.qty });
    });
    Store.add("sales", sale);
    if (customerId) {
      const c = Store.find("customers", customerId);
      if (c) Store.update("customers", customerId, {
        points: (c.points || 0) + Math.floor(sale.total / (Store.get("loyaltyRate") || 100)),
        outstanding: (c.outstanding || 0) + sale.due
      });
    }
    cart = []; discount = 0; paidInput = null;
    Utils.toast("Sale completed: " + sale.invoice, "success");
    invoice(sale);
    render();
  }

  function invoice(s) {
    const cust = s.customerId ? Store.find("customers", s.customerId) : null;
    const st = Store.get("settings");
    Utils.modal("Invoice " + s.invoice, `
      <div class="invoice" id="printArea">
        <div style="text-align:center"><h2>${Utils.esc(st.shopName)}</h2><div>Fresh baked daily</div>
          <div>${s.invoice} · ${Utils.dateTimeStr(s.date)}</div>${cust ? `<div>Customer: ${Utils.esc(cust.name)}</div>` : ""}</div>
        <hr style="margin:12px 0;border-color:#ecdfc4">
        <table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Amount</th></tr></thead>
        <tbody>${s.items.map((it) => `<tr><td>${Utils.esc(it.name)}</td><td class="num">${it.qty}</td><td class="num">${Utils.money(it.price)}</td><td class="num">${Utils.money(it.subtotal)}</td></tr>`).join("")}</tbody></table>
        <div style="margin-top:12px;text-align:right">
          <div>Subtotal: ${Utils.money(s.subtotal)}</div>
          <div>Discount: ${s.discount}%</div>
          <div>Tax (${st.taxRate}%): ${Utils.money(s.tax)}</div>
          <div class="inv-total">Total: ${Utils.money(s.total)}</div>
          <div>Paid (${s.method}): ${Utils.money(s.paid)}</div>
          <div>Balance due: ${Utils.money(s.due)}</div>
        </div>
        <p style="text-align:center;margin-top:16px">Thank you for your visit!</p>
      </div>`,
      `<button class="btn btn-outline" data-close>Close</button><button class="btn btn-gold" id="printInv"><i class="fa-solid fa-print"></i> Print receipt</button>`);
    document.getElementById("printInv").onclick = () => window.print();
  }

  function returns() {
    const list = Store.list("sales").filter((s) => !s.returned).slice(-30).reverse();
    Utils.modal("Sales returns & refunds", `
      <div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Date</th><th class="num">Total</th><th></th></tr></thead>
      <tbody>${list.map((s) => `<tr><td>${s.invoice}</td><td>${Utils.dateTimeStr(s.date)}</td><td class="num">${Utils.money(s.total)}</td>
      <td><button class="btn btn-danger btn-sm" data-ret="${s.id}">Refund & restock</button></td></tr>`).join("") || `<tr><td colspan="4" class="empty">No sales to refund</td></tr>`}</tbody></table></div>`,
      `<button class="btn btn-outline" data-close>Close</button>`, true);
    document.querySelectorAll("[data-ret]").forEach((b) => b.onclick = () => {
      const s = Store.find("sales", b.dataset.ret);
      s.items.forEach((it) => {
        const p = Store.find("products", it.productId);
        if (p) Store.update("products", p.id, { stock: p.stock + it.qty });
      });
      Store.update("sales", s.id, { returned: true });
      Utils.toast("Refund processed, stock restored", "success");
      Utils.closeModal();
      render();
    });
  }

  function render() {
    const content = document.getElementById("content");
    const products = Store.list("products");
    const q = search.trim().toLowerCase();
    const shown = products.filter((p) => !q || (p.name + p.sku + p.barcode).toLowerCase().includes(q));
    const t = totals();
    const customers = Store.list("customers");
    const today = Store.list("sales").filter((s) => s.date.slice(0, 10) === Utils.today() && !s.returned);

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Point of Sale</h2><div class="muted">Today: ${today.length} sales · ${Utils.money(Utils.sum(today, (s) => s.total))}</div></div>
        <button class="btn btn-outline" id="retBtn"><i class="fa-solid fa-rotate-left"></i> Returns &amp; refunds</button>
      </div>
      <div class="pos-layout">
        <div class="card">
          <div class="toolbar">
            <div class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="posSearch" placeholder="Search product or scan barcode, press Enter" value="${Utils.esc(search)}"></div>
          </div>
          <div class="product-grid">
            ${shown.map((p) => `
              <button class="pos-product ${p.stock <= 0 ? "out" : ""}" data-add="${p.id}">
                <div class="pp-icon"><i class="fa-solid fa-cake-candles"></i></div>
                <div class="pp-name">${Utils.esc(p.name)}</div>
                <div class="pp-meta">${p.category} · ${p.stock} left</div>
                <div class="price" style="margin-top:6px">${Utils.money(p.sellPrice)}</div>
              </button>`).join("") || `<div class="empty">No matching products</div>`}
          </div>
        </div>
        <div class="card cart">
          <div class="card-title" style="margin-bottom:8px"><i class="fa-solid fa-basket-shopping"></i> Cart</div>
          ${cart.length ? cart.map((l) => `
            <div class="cart-line">
              <div><strong>${Utils.esc(l.name)}</strong><div class="muted" style="font-size:12px">${Utils.money(l.price)} each</div></div>
              <div style="text-align:right">
                <div class="qty-ctrl"><button data-dec="${l.productId}">−</button><input type="number" value="${l.qty}" data-qty="${l.productId}" style="width:56px;padding:4px;text-align:center"><button data-inc="${l.productId}">+</button></div>
                <div class="price">${Utils.money(l.price * l.qty)}</div>
              </div>
            </div>`).join("") : `<div class="empty">Cart is empty</div>`}
          <div class="form-grid" style="margin-top:12px;grid-template-columns:1fr 1fr">
            <div><label>Discount %</label><input type="number" id="discIn" min="0" max="100" value="${discount}"></div>
            <div><label>Payment method</label><select id="methodIn">
              ${["Cash", "Card", "Bank Transfer"].map((m) => `<option ${m === method ? "selected" : ""}>${m}</option>`).join("")}</select></div>
            <div class="full"><label>Customer (optional)</label><select id="custIn"><option value="">Walk-in customer</option>
              ${customers.map((c) => `<option value="${c.id}" ${c.id === customerId ? "selected" : ""}>${Utils.esc(c.name)}</option>`).join("")}</select></div>
            <div class="full"><label>Amount paid now (leave blank for full)</label><input type="number" id="paidIn" placeholder="${t.total.toFixed(2)}" value="${paidInput ?? ""}"></div>
          </div>
          <div class="totals">
            <div class="row"><span>Subtotal</span><span>${Utils.money(t.subtotal)}</span></div>
            <div class="row"><span>Discount</span><span>− ${Utils.money(t.discAmt)}</span></div>
            <div class="row"><span>Tax (${Store.get("settings").taxRate}%)</span><span>${Utils.money(t.tax)}</span></div>
            <div class="row grand"><span>Total</span><span>${Utils.money(t.total)}</span></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:14px">
            <button class="btn btn-outline" id="clearCart" style="flex:1">Clear</button>
            <button class="btn btn-gold" id="checkoutBtn" style="flex:2"><i class="fa-solid fa-check"></i> Charge ${Utils.money(t.total)}</button>
          </div>
        </div>
      </div>`;

    const s = document.getElementById("posSearch");
    s.oninput = (e) => { search = e.target.value; render(); document.getElementById("posSearch").focus(); };
    s.onkeydown = (e) => {
      if (e.key === "Enter") {
        const code = s.value.trim();
        const hit = products.find((p) => p.barcode === code || p.sku === code);
        if (hit) { addToCart(hit); search = ""; render(); setTimeout(() => document.getElementById("posSearch").focus(), 0); }
      }
    };
    content.querySelectorAll("[data-add]").forEach((b) => b.onclick = () => addToCart(Store.find("products", b.dataset.add)));
    content.querySelectorAll("[data-inc]").forEach((b) => b.onclick = () => setQty(b.dataset.inc, cart.find((l) => l.productId === b.dataset.inc).qty + 1));
    content.querySelectorAll("[data-dec]").forEach((b) => b.onclick = () => setQty(b.dataset.dec, cart.find((l) => l.productId === b.dataset.dec).qty - 1));
    content.querySelectorAll("[data-qty]").forEach((i) => i.onchange = () => setQty(i.dataset.qty, Number(i.value)));
    document.getElementById("discIn").onchange = (e) => { discount = Math.min(100, Math.max(0, Number(e.target.value) || 0)); render(); };
    document.getElementById("methodIn").onchange = (e) => { method = e.target.value; };
    document.getElementById("custIn").onchange = (e) => { customerId = e.target.value; };
    document.getElementById("paidIn").oninput = (e) => { paidInput = e.target.value; };
    document.getElementById("clearCart").onclick = () => { cart = []; render(); };
    document.getElementById("checkoutBtn").onclick = checkout;
    document.getElementById("retBtn").onclick = returns;
  }

  Pages.pos = function () { render(); };
})();