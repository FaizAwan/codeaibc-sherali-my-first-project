/* ===== Orders: walk-in, online, custom cake, advance booking, status tracking ===== */
(function () {
  const STATUSES = ["Pending", "Preparing", "Ready", "Delivered", "Cancelled"];
  const TYPES = ["Walk-in", "Online", "Custom Cake", "Advance Booking"];
  let statusFilter = "";

  function statusBadge(s) {
    const map = { Pending: "badge-warning", Preparing: "badge-info", Ready: "badge-brown", Delivered: "badge-success", Cancelled: "badge-danger" };
    return `<span class="badge ${map[s] || "badge-brown"}">${s}</span>`;
  }

  function nextNumber() {
    return "ORD-" + (1001 + Store.list("orders").length);
  }

  function form(o = {}) {
    const customers = Store.list("customers");
    return `
      <div class="form-grid" id="ordForm">
        <div><label>Order type</label><select name="type">
          ${TYPES.map((t) => `<option ${o.type === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div><label>Status</label><select name="status">
          ${STATUSES.map((s) => `<option ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
        <div><label>Customer (existing)</label><select name="customerId"><option value="">New / walk-in customer</option>
          ${customers.map((c) => `<option value="${c.id}" ${c.id === o.customerId ? "selected" : ""}>${Utils.esc(c.name)}</option>`).join("")}</select></div>
        <div><label>Customer name</label><input name="customerName" value="${Utils.esc(o.customerName || "")}"></div>
        <div><label>Phone</label><input name="phone" value="${Utils.esc(o.phone || "")}"></div>
        <div><label>Channel</label><input name="channel" value="${Utils.esc(o.channel || "Walk-in")}"></div>
        <div><label>Delivery / pickup date</label><input type="date" name="deliveryDate" value="${o.deliveryDate || Utils.today()}"></div>
        <div><label>Delivery / pickup time</label><input type="time" name="deliveryTime" value="${o.deliveryTime || "10:00"}"></div>
        <div><label>Order total</label><input type="number" step="0.01" name="total" value="${o.total ?? 0}"></div>
        <div><label>Advance paid</label><input type="number" step="0.01" name="advance" value="${o.advance ?? 0}"></div>
        <div class="full"><label>Order description</label><textarea name="description">${Utils.esc(o.description || "")}</textarea></div>
        <div class="full"><label>Special instructions</label><textarea name="instructions">${Utils.esc(o.instructions || "")}</textarea></div>
      </div>`;
  }

  function openOrder(o) {
    Utils.modal(o ? "Edit order " + o.number : "New order", form(o || {}),
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveOrd">Save order</button>`, true);
    document.getElementById("saveOrd").onclick = () => {
      const d = Utils.formData(document.getElementById("ordForm"));
      if (!d.customerName && !d.customerId) return Utils.toast("Customer name is required", "error");
      if (d.customerId) {
        const c = Store.find("customers", d.customerId);
        if (c) { d.customerName = c.name; d.phone = d.phone || c.phone; }
      }
      d.total = Number(d.total) || 0;
      d.advance = Math.min(Number(d.advance) || 0, d.total);
      if (o) Store.update("orders", o.id, d);
      else Store.add("orders", { ...d, number: nextNumber(), createdAt: new Date().toISOString() });
      Utils.toast("Order saved", "success");
      Utils.closeModal();
      Pages.orders();
    };
  }

  function view(o) {
    const balance = Math.max(0, o.total - o.advance);
    const steps = STATUSES.slice(0, 4);
    const idx = steps.indexOf(o.status);
    Utils.modal(o.number + " · " + Utils.esc(o.customerName), `
      <div class="grid grid-2">
        <div>
          <p><strong>Type:</strong> ${o.type} · <strong>Channel:</strong> ${Utils.esc(o.channel)}</p>
          <p><strong>Phone:</strong> ${Utils.esc(o.phone)}</p>
          <p><strong>Delivery:</strong> ${Utils.dateStr(o.deliveryDate)} at ${Utils.esc(o.deliveryTime)}</p>
          <p><strong>Description:</strong> ${Utils.esc(o.description)}</p>
          <p><strong>Instructions:</strong> ${Utils.esc(o.instructions) || "-"}</p>
        </div>
        <div>
          <p><strong>Total:</strong> ${Utils.money(o.total)}</p>
          <p><strong>Advance:</strong> ${Utils.money(o.advance)}</p>
          <p><strong>Balance due:</strong> <span class="price">${Utils.money(balance)}</span></p>
          <p><strong>Status:</strong> ${statusBadge(o.status)}</p>
          <div style="margin-top:14px">
            ${steps.map((s, i) => `<div class="list-item"><span>${s}</span><span>${i <= idx ? `<i class="fa-solid fa-circle-check" style="color:var(--success)"></i>` : `<i class="fa-regular fa-circle muted"></i>`}</span></div>`).join("")}
          </div>
        </div>
      </div>`, `<button class="btn btn-outline" data-close>Close</button>`, true);
  }

  Pages.orders = function () {
    const content = document.getElementById("content");
    const all = Store.list("orders");
    const list = [...all]
      .filter((o) => !statusFilter || o.status === statusFilter)
      .sort((a, b) => new Date(a.deliveryDate + "T" + a.deliveryTime) - new Date(b.deliveryDate + "T" + b.deliveryTime));
    const today = Utils.today();
    const counts = STATUSES.reduce((a, s) => ({ ...a, [s]: all.filter((o) => o.status === s).length }), {});
    const dueToday = all.filter((o) => o.deliveryDate === today && o.status !== "Cancelled" && o.status !== "Delivered");

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Orders</h2><div class="muted">${dueToday.length} due today · ${counts.Pending} pending</div></div>
        <button class="btn btn-gold" id="newOrder"><i class="fa-solid fa-plus"></i> New order</button>
      </div>
      <div class="grid grid-4" style="margin-bottom:18px">
        ${STATUSES.slice(0, 4).map((s) => `<div class="card" style="cursor:pointer" data-filter="${s}"><div class="stat-label">${s}</div><div class="stat-value">${counts[s]}</div></div>`).join("")}
      </div>
      <div class="card">
        <div class="toolbar">
          <select id="ordFilter" style="max-width:220px"><option value="">All statuses</option>
            ${STATUSES.map((s) => `<option ${statusFilter === s ? "selected" : ""}>${s}</option>`).join("")}</select>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Type</th><th>Delivery</th><th class="num">Total</th><th class="num">Balance</th><th>Status</th><th></th></tr></thead>
          <tbody>${list.map((o) => {
            const bal = Math.max(0, o.total - o.advance);
            return `<tr>
              <td><strong>${o.number}</strong></td>
              <td>${Utils.esc(o.customerName)}<div class="muted" style="font-size:12px">${Utils.esc(o.phone)}</div></td>
              <td><span class="badge badge-brown">${o.type}</span></td>
              <td>${Utils.dateStr(o.deliveryDate)} <span class="muted">${Utils.esc(o.deliveryTime)}</span></td>
              <td class="num">${Utils.money(o.total)}</td>
              <td class="num ${bal > 0 ? "price" : ""}">${Utils.money(bal)}</td>
              <td>
                <select data-status="${o.id}" style="width:auto;padding:6px 8px">
                  ${STATUSES.map((s) => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </td>
              <td><div class="row-actions">
                <button class="icon-btn btn-sm" data-view="${o.id}" title="Track"><i class="fa-solid fa-eye"></i></button>
                <button class="icon-btn btn-sm" data-edit="${o.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="icon-btn btn-sm" data-del="${o.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
              </div></td></tr>`;
          }).join("") || `<tr><td colspan="8" class="empty">No orders</td></tr>`}</tbody>
        </table></div>
      </div>`;

    document.getElementById("newOrder").onclick = () => openOrder(null);
    document.getElementById("ordFilter").onchange = (e) => { statusFilter = e.target.value; Pages.orders(); };
    content.querySelectorAll("[data-filter]").forEach((c) => c.onclick = () => { statusFilter = c.dataset.filter; Pages.orders(); });
    content.querySelectorAll("[data-status]").forEach((s) => s.onchange = () => {
      Store.update("orders", s.dataset.status, { status: s.value });
      Utils.toast("Status set to " + s.value, "success");
      Pages.orders();
    });
    content.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => view(Store.find("orders", b.dataset.view)));
    content.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openOrder(Store.find("orders", b.dataset.edit)));
    content.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => Utils.confirm("Delete this order?", () => {
      Store.remove("orders", b.dataset.del);
      Utils.toast("Order deleted");
      Pages.orders();
    }));
  };
})();