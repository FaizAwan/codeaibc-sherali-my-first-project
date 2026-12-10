/* ===== Customers: profiles, purchase history, balances, loyalty, birthday reminders ===== */
(function () {
  let query = "";

  function customerForm(c = {}) {
    return `
      <div class="form-grid" id="custForm">
        <div class="full"><label>Full name</label><input name="name" value="${Utils.esc(c.name || "")}" required></div>
        <div><label>Phone</label><input name="phone" value="${Utils.esc(c.phone || "")}"></div>
        <div><label>Email</label><input type="email" name="email" value="${Utils.esc(c.email || "")}"></div>
        <div class="full"><label>Address</label><input name="address" value="${Utils.esc(c.address || "")}"></div>
        <div><label>Birthday</label><input type="date" name="birthday" value="${c.birthday || ""}"></div>
        <div><label>Customer discount %</label><input type="number" step="0.5" min="0" max="100" name="discountPct" value="${c.discountPct ?? 0}"></div>
      </div>`;
  }

  function openCustomer(c) {
    Utils.modal(c ? "Edit customer" : "Add customer", customerForm(c || {}),
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveCust">Save customer</button>`);
    document.getElementById("saveCust").onclick = () => {
      const d = Utils.formData(document.getElementById("custForm"));
      if (!d.name) return Utils.toast("Name is required", "error");
      if (c) {
        Store.update("customers", c.id, d);
        Utils.toast("Customer updated", "success");
      } else {
        Store.add("customers", { ...d, points: 0, outstanding: 0 });
        Utils.toast("Customer added", "success");
      }
      Utils.closeModal();
      Pages.customers();
    };
  }

  function purchasesOf(c) {
    return Store.list("sales")
      .filter((s) => s.customerId === c.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function totalPurchases(c) {
    return Utils.sum(purchasesOf(c).filter((s) => !s.returned), (s) => s.total);
  }

  function collectBalance(c) {
    const max = c.outstanding || 0;
    if (max <= 0) return Utils.toast("No outstanding balance", "error");
    Utils.modal("Collect payment – " + c.name, `
      <div class="form-grid" id="collectForm">
        <div><label>Outstanding balance</label><input value="${Utils.money(max)}" disabled></div>
        <div><label>Amount received</label><input type="number" step="0.01" name="amount" min="0" max="${max}" value="${max}"></div>
        <div class="full"><label>Payment method</label><select name="method"><option>Cash</option><option>Card</option><option>Bank Transfer</option></select></div>
      </div>`,
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-success" id="doCollect">Record payment</button>`);
    document.getElementById("doCollect").onclick = () => {
      const d = Utils.formData(document.getElementById("collectForm"));
      const amt = Math.min(Math.max(Number(d.amount) || 0, 0), max);
      if (!amt) return Utils.toast("Enter an amount", "error");
      Store.update("customers", c.id, { outstanding: Math.round((max - amt) * 100) / 100 });
      Store.add("sales", {
        invoice: "PAY-" + Date.now().toString(36).toUpperCase(), date: new Date().toISOString(),
        items: [], subtotal: amt, discount: 0, tax: 0, total: amt, paid: amt, due: 0,
        method: d.method, customerId: c.id, returned: false, isPayment: true
      });
      Utils.toast("Payment of " + Utils.money(amt) + " recorded", "success");
      Utils.closeModal();
      Pages.customers();
    };
  }

  function redeemPoints(c) {
    const rate = Store.get("loyaltyRate") || 100;
    const points = c.points || 0;
    if (points < 100) return Utils.toast("Need at least 100 points to redeem", "error");
    const value = Math.floor(points / 100) * 100 * (rate / 100) / 10;
    const used = Math.floor(points / 100) * 100;
    Store.update("customers", c.id, { points: points - used });
    Utils.toast(`Redeemed ${used} points for ${Utils.money(value)} off next purchase`, "success");
    Pages.customers();
  }

  function birthdaysSoon() {
    const today = new Date();
    return Store.list("customers").filter((c) => {
      if (!c.birthday) return false;
      const b = new Date(c.birthday);
      const next = new Date(today.getFullYear(), b.getMonth(), b.getDate());
      if (next < new Date(today.getFullYear(), today.getMonth(), today.getDate())) next.setFullYear(today.getFullYear() + 1);
      const diff = Math.round((next - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
      c._nextBirthdayIn = diff;
      return diff <= 30;
    }).sort((a, b) => a._nextBirthdayIn - b._nextBirthdayIn);
  }

  function viewCustomer(c) {
    const purchases = purchasesOf(c);
    const sales = purchases.filter((s) => !s.isPayment);
    Utils.modal(c.name, `
      <div class="grid grid-3" style="margin-bottom:16px">
        <div class="card"><div class="stat-label">Total purchases</div><div class="stat-value">${Utils.money(totalPurchases(c))}</div></div>
        <div class="card"><div class="stat-label">Outstanding</div><div class="stat-value ${c.outstanding > 0 ? "price" : ""}">${Utils.money(c.outstanding)}</div></div>
        <div class="card"><div class="stat-label">Loyalty points</div><div class="stat-value">${c.points || 0}</div></div>
      </div>
      <p><strong>Phone:</strong> ${Utils.esc(c.phone)} · <strong>Email:</strong> ${Utils.esc(c.email)}</p>
      <p><strong>Address:</strong> ${Utils.esc(c.address)} · <strong>Discount:</strong> ${c.discountPct || 0}%</p>
      <div class="card-title" style="margin:14px 0 8px">Purchase history</div>
      <div class="table-wrap"><table>
        <thead><tr><th>Invoice</th><th>Date</th><th>Type</th><th class="num">Amount</th><th>Method</th></tr></thead>
        <tbody>${purchases.slice(0, 30).map((s) => `<tr>
          <td>${Utils.esc(s.invoice)}</td><td>${Utils.dateTimeStr(s.date)}</td>
          <td>${s.isPayment ? `<span class="badge badge-success">Balance payment</span>` : s.returned ? `<span class="badge badge-danger">Returned</span>` : `<span class="badge badge-brown">Sale</span>`}</td>
          <td class="num">${Utils.money(s.total)}</td><td>${Utils.esc(s.method)}</td></tr>`).join("") || `<tr><td colspan="5" class="empty">No purchases yet (${sales.length} sales)</td></tr>`}</tbody>
      </table></div>`, `<button class="btn btn-outline" data-close>Close</button>`, true);
  }

  Pages.customers = function () {
    const content = document.getElementById("content");
    const all = Store.list("customers");
    const list = all.filter((c) => !query || (c.name + c.phone + c.email).toLowerCase().includes(query.toLowerCase()));
    const bdays = birthdaysSoon();
    const owed = Utils.sum(all, (c) => c.outstanding || 0);
    const points = Utils.sum(all, (c) => c.points || 0);

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Customers</h2><div class="muted">${all.length} customers · ${Utils.money(owed)} outstanding · ${points} loyalty points</div></div>
        <button class="btn btn-gold" id="addCust"><i class="fa-solid fa-user-plus"></i> Add customer</button>
      </div>
      ${bdays.length ? `<div class="card" style="margin-bottom:18px">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-cake-candles"></i> Upcoming birthdays (30 days)</div></div>
        ${bdays.map((c) => `<div class="list-item"><div><strong>${Utils.esc(c.name)}</strong><div class="muted" style="font-size:12px">${Utils.esc(c.phone)}</div></div>
          <span class="badge ${c._nextBirthdayIn === 0 ? "badge-success" : "badge-warning"}">${c._nextBirthdayIn === 0 ? "Today!" : "in " + c._nextBirthdayIn + " days"}</span></div>`).join("")}
      </div>` : ""}
      <div class="card">
        <div class="toolbar">
          <div class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="cSearch" placeholder="Search name, phone or email" value="${Utils.esc(query)}"></div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Customer</th><th>Contact</th><th class="num">Total purchases</th><th class="num">Outstanding</th><th class="num">Points</th><th>Discount</th><th></th></tr></thead>
          <tbody>${list.map((c) => `<tr>
            <td><strong>${Utils.esc(c.name)}</strong><div class="muted" style="font-size:12px">${Utils.esc(c.address)}</div></td>
            <td>${Utils.esc(c.phone)}<div class="muted" style="font-size:12px">${Utils.esc(c.email)}</div></td>
            <td class="num price">${Utils.money(totalPurchases(c))}</td>
            <td class="num">${c.outstanding > 0 ? `<span class="badge badge-warning">${Utils.money(c.outstanding)}</span>` : Utils.money(0)}</td>
            <td class="num"><span class="badge badge-brown">${c.points || 0}</span></td>
            <td>${c.discountPct ? c.discountPct + "%" : "-"}</td>
            <td><div class="row-actions">
              <button class="icon-btn btn-sm" data-view="${c.id}" title="Profile"><i class="fa-solid fa-eye"></i></button>
              ${c.outstanding > 0 ? `<button class="btn btn-sm btn-success" data-collect="${c.id}">Collect</button>` : ""}
              ${(c.points || 0) >= 100 ? `<button class="btn btn-sm btn-gold" data-redeem="${c.id}">Redeem</button>` : ""}
              <button class="icon-btn btn-sm" data-edit="${c.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
              <button class="icon-btn btn-sm" data-del="${c.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
            </div></td></tr>`).join("") || `<tr><td colspan="7" class="empty">No customers found</td></tr>`}</tbody>
        </table></div>
      </div>`;

    document.getElementById("addCust").onclick = () => openCustomer(null);
    document.getElementById("cSearch").oninput = (e) => {
      query = e.target.value;
      Pages.customers();
      const el = document.getElementById("cSearch");
      el.focus(); el.setSelectionRange(query.length, query.length);
    };
    content.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => viewCustomer(Store.find("customers", b.dataset.view)));
    content.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openCustomer(Store.find("customers", b.dataset.edit)));
    content.querySelectorAll("[data-collect]").forEach((b) => b.onclick = () => collectBalance(Store.find("customers", b.dataset.collect)));
    content.querySelectorAll("[data-redeem]").forEach((b) => b.onclick = () => redeemPoints(Store.find("customers", b.dataset.redeem)));
    content.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => Utils.confirm("Delete this customer? Their sales history will be kept.", () => {
      Store.remove("customers", b.dataset.del);
      Utils.toast("Customer deleted");
      Pages.customers();
    }));
  };
})();