/* ===== Reports: sales, expenses, profit by period, category mix, CSV export ===== */
(function () {
  let period = "monthly";

  function rangeStart(p) {
    const d = new Date();
    if (p === "daily") { d.setHours(0, 0, 0, 0); return d; }
    if (p === "weekly") { d.setDate(d.getDate() - 6); d.setHours(0, 0, 0, 0); return d; }
    if (p === "monthly") { d.setDate(1); d.setHours(0, 0, 0, 0); return d; }
    d.setMonth(0, 1); d.setHours(0, 0, 0, 0); return d;
  }

  function summary(from) {
    const sales = Store.list("sales").filter((s) => !s.returned && !s.isPayment && new Date(s.date) >= from);
    const returns = Store.list("sales").filter((s) => s.returned && new Date(s.date) >= from);
    const expenses = Store.list("expenses").filter((e) => new Date(e.date) >= from);
    const revenue = Utils.sum(sales, (s) => s.total);
    const tax = Utils.sum(sales, (s) => s.tax);
    const refunds = Utils.sum(returns, (s) => s.total);
    const cogs = sales.reduce((a, s) => a + s.items.reduce((b, it) => {
      const p = Store.find("products", it.productId);
      return b + (p ? p.costPrice * it.qty : 0);
    }, 0), 0);
    const expTotal = Utils.sum(expenses, (e) => e.amount);
    const grossProfit = revenue - refunds - cogs;
    return {
      sales, returns, expenses, revenue, tax, refunds, cogs, expTotal,
      grossProfit, netProfit: grossProfit - expTotal,
      count: sales.length,
      avg: sales.length ? revenue / sales.length : 0
    };
  }

  function byCategory(from) {
    const map = {};
    Store.list("sales").filter((s) => !s.returned && !s.isPayment && new Date(s.date) >= from).forEach((s) =>
      s.items.forEach((it) => {
        const p = Store.find("products", it.productId);
        const cat = p ? p.category : "Other";
        map[cat] = (map[cat] || 0) + it.subtotal;
      }));
    return map;
  }

  function byPaymentMethod(from) {
    const map = {};
    Store.list("sales").filter((s) => !s.returned && new Date(s.date) >= from).forEach((s) => {
      map[s.method] = (map[s.method] || 0) + s.total;
    });
    return map;
  }

  function exportCsv(sum, from) {
    const rows = [["Section", "Item", "Amount"]];
    rows.push(["Summary", "Period start", Utils.dateStr(from)]);
    rows.push(["Summary", "Revenue", sum.revenue.toFixed(2)]);
    rows.push(["Summary", "Refunds", sum.refunds.toFixed(2)]);
    rows.push(["Summary", "Tax collected", sum.tax.toFixed(2)]);
    rows.push(["Summary", "Cost of goods", sum.cogs.toFixed(2)]);
    rows.push(["Summary", "Expenses", sum.expTotal.toFixed(2)]);
    rows.push(["Summary", "Net profit", sum.netProfit.toFixed(2)]);
    sum.sales.forEach((s) => rows.push(["Sale", s.invoice + " " + Utils.dateTimeStr(s.date), s.total.toFixed(2)]));
    sum.expenses.forEach((e) => rows.push(["Expense", e.category + " " + e.date + " " + e.note, e.amount.toFixed(2)]));
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bakery-report-${period}-${Utils.today()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    Utils.toast("Report exported", "success");
  }

  function openExpense() {
    Utils.modal("Record expense", `
      <div class="form-grid" id="expForm">
        <div><label>Category</label><select name="category">
          ${["Rent", "Electricity", "Wages", "Gas", "Packaging", "Marketing", "Repairs", "Other"].map((c) => `<option>${c}</option>`).join("")}</select></div>
        <div><label>Amount</label><input type="number" step="0.01" name="amount" value="0"></div>
        <div><label>Date</label><input type="date" name="date" value="${Utils.today()}"></div>
        <div><label>Note</label><input name="note"></div>
      </div>`,
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-gold" id="saveExp">Save expense</button>`);
    document.getElementById("saveExp").onclick = () => {
      const d = Utils.formData(document.getElementById("expForm"));
      if (!d.amount || d.amount <= 0) return Utils.toast("Enter a valid amount", "error");
      Store.add("expenses", d);
      Utils.toast("Expense recorded", "success");
      Utils.closeModal();
      Pages.reports();
    };
  }

  Pages.reports = function () {
    const content = document.getElementById("content");
    const from = rangeStart(period);
    const s = summary(from);
    const cats = byCategory(from);
    const methods = byPaymentMethod(from);
    const topSales = [...s.sales].sort((a, b) => b.total - a.total).slice(0, 8);

    const row = (label, value, cls = "") =>
      `<div class="list-item"><span>${label}</span><span class="${cls}">${value}</span></div>`;

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Financial Reports</h2><div class="muted">Period from ${Utils.dateStr(from)} to today</div></div>
        <div class="toolbar" style="margin:0">
          <select id="repPeriod" style="min-width:150px">
            <option value="daily">Daily</option><option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
          </select>
          <button class="btn btn-outline" id="addExp"><i class="fa-solid fa-plus"></i> Expense</button>
          <button class="btn btn-gold" id="exportCsv"><i class="fa-solid fa-file-csv"></i> Export CSV</button>
        </div>
      </div>
      <div class="grid grid-4" style="margin-bottom:18px">
        <div class="card"><div class="stat-label">Revenue</div><div class="stat-value">${Utils.money(s.revenue)}</div>
          <div class="muted" style="font-size:12px">${s.count} sales · avg ${Utils.money(s.avg)}</div></div>
        <div class="card"><div class="stat-label">Refunds</div><div class="stat-value">${Utils.money(s.refunds)}</div>
          <div class="muted" style="font-size:12px">${s.returns.length} returns</div></div>
        <div class="card"><div class="stat-label">Expenses</div><div class="stat-value">${Utils.money(s.expTotal)}</div></div>
        <div class="card"><div class="stat-label">Net profit</div>
          <div class="stat-value ${s.netProfit < 0 ? "" : "price"}" style="color:${s.netProfit < 0 ? "var(--danger)" : ""}">${Utils.money(s.netProfit)}</div>
          <div class="muted" style="font-size:12px">after COGS &amp; expenses</div></div>
      </div>
      <div class="grid grid-2" style="margin-bottom:18px">
        <div class="card"><div class="card-header"><div class="card-title">Profit &amp; loss</div></div>
          ${row("Revenue", Utils.money(s.revenue))}
          ${row("Less: refunds", "− " + Utils.money(s.refunds))}
          ${row("Less: cost of goods sold", "− " + Utils.money(s.cogs))}
          ${row("<strong>Gross profit</strong>", "<strong>" + Utils.money(s.grossProfit) + "</strong>")}
          ${row("Less: operating expenses", "− " + Utils.money(s.expTotal))}
          ${row("<strong>Net profit</strong>", "<strong>" + Utils.money(s.netProfit) + "</strong>")}
          ${row("Tax collected (payable)", Utils.money(s.tax), "muted")}
        </div>
        <div class="card"><div class="card-header"><div class="card-title">Sales by category</div></div>
          <div class="chart-box" style="height:260px"><canvas id="catChart"></canvas></div></div>
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="card-header"><div class="card-title">Payment methods</div></div>
          <div class="chart-box" style="height:240px"><canvas id="methodChart"></canvas></div></div>
        <div class="card"><div class="card-header"><div class="card-title">Largest sales</div></div>
          <div class="table-wrap"><table>
            <thead><tr><th>Invoice</th><th>Date</th><th class="num">Total</th></tr></thead>
            <tbody>${topSales.map((x) => `<tr><td>${Utils.esc(x.invoice)}</td><td>${Utils.dateTimeStr(x.date)}</td><td class="num price">${Utils.money(x.total)}</td></tr>`).join("") || `<tr><td colspan="3" class="empty">No sales in this period</td></tr>`}</tbody>
          </table></div></div>
      </div>
      <div class="card" style="margin-top:18px">
        <div class="card-header"><div class="card-title">Recent expenses</div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Category</th><th>Note</th><th class="num">Amount</th></tr></thead>
          <tbody>${[...s.expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10).map((e) => `<tr>
            <td>${Utils.dateStr(e.date)}</td><td><span class="badge badge-brown">${Utils.esc(e.category)}</span></td>
            <td>${Utils.esc(e.note)}</td><td class="num">${Utils.money(e.amount)}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">No expenses in this period</td></tr>`}</tbody>
        </table></div>
      </div>`;

    const sel = document.getElementById("repPeriod");
    sel.value = period;
    sel.onchange = () => { period = sel.value; Pages.reports(); };
    document.getElementById("addExp").onclick = openExpense;
    document.getElementById("exportCsv").onclick = () => exportCsv(s, from);

    const palette = ["#d4a017", "#6b4423", "#8b5a2b", "#e8b948", "#3c9d5d", "#3d7fbf", "#c74a3c", "#b07d0e"];
    Charts.make("catChart", {
      type: "doughnut",
      data: { labels: Object.keys(cats), datasets: [{ data: Object.values(cats).map(Math.round), backgroundColor: palette }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "right" } } }
    });
    Charts.make("methodChart", {
      type: "bar",
      data: { labels: Object.keys(methods), datasets: [{ label: "Amount", data: Object.values(methods).map(Math.round), backgroundColor: "#d4a017", borderRadius: 8 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });
  };
})();