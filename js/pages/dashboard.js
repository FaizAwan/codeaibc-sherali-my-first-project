/* ===== Dashboard: live stats, best sellers, recent transactions, charts ===== */
(function () {
  let period = "monthly";

  function rangeStart(p) {
    const d = new Date();
    if (p === "daily") { d.setHours(0, 0, 0, 0); return d; }
    if (p === "weekly") { d.setDate(d.getDate() - 6); d.setHours(0, 0, 0, 0); return d; }
    if (p === "monthly") { d.setDate(1); d.setHours(0, 0, 0, 0); return d; }
    d.setMonth(0, 1); d.setHours(0, 0, 0, 0); return d; // yearly
  }

  function stats() {
    const sales = Store.list("sales").filter((s) => !s.returned);
    const expenses = Store.list("expenses");
    const todayStr = Utils.today();
    const start = rangeStart(period);

    const salesToday = sales.filter((s) => s.date.slice(0, 10) === todayStr);
    const inPeriod = sales.filter((s) => new Date(s.date) >= start);
    const expInPeriod = expenses.filter((e) => new Date(e.date) >= start);
    const monthStart = rangeStart("monthly");
    const monthRevenue = sales.filter((s) => new Date(s.date) >= monthStart);

    const revenue = Utils.sum(inPeriod, (s) => s.total);
    const expTotal = Utils.sum(expInPeriod, (e) => e.amount);
    const cogs = inPeriod.reduce((a, s) => a + s.items.reduce((b, it) => {
      const p = Store.find("products", it.productId);
      return b + (p ? p.costPrice * it.qty : 0);
    }, 0), 0);

    return {
      todaySales: Utils.sum(salesToday, (s) => s.total),
      monthRevenue: Utils.sum(monthRevenue, (s) => s.total),
      expenses: expTotal,
      netProfit: revenue - cogs - expTotal,
      totalOrders: Store.list("orders").length,
      pendingOrders: Store.list("orders").filter((o) => o.status === "Pending" || o.status === "Preparing").length,
      lowStock: Store.list("products").filter((p) => p.stock <= p.minStock).length
    };
  }

  function bestSellers() {
    const map = {};
    Store.list("sales").filter((s) => !s.returned).forEach((s) => s.items.forEach((it) => {
      map[it.productId] = map[it.productId] || { name: it.name, qty: 0, revenue: 0 };
      map[it.productId].qty += it.qty;
      map[it.productId].revenue += it.subtotal;
    }));
    return Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }

  function chartSeries() {
    const sales = Store.list("sales").filter((s) => !s.returned);
    const expenses = Store.list("expenses");
    const days = period === "yearly" ? 12 : period === "monthly" ? 30 : 7;
    const labels = [], sale = [], profit = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      let from, to;
      if (period === "yearly") {
        from = new Date(d.getFullYear(), d.getMonth() - i, 1);
        to = new Date(d.getFullYear(), d.getMonth() - i + 1, 1);
        labels.push(from.toLocaleDateString("en-IN", { month: "short" }));
      } else {
        from = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
        to = new Date(from.getTime() + 86400000);
        labels.push(from.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }));
      }
      const s = sales.filter((x) => new Date(x.date) >= from && new Date(x.date) < to);
      const rev = Utils.sum(s, (x) => x.total);
      const exp = Utils.sum(expenses.filter((e) => new Date(e.date) >= from && new Date(e.date) < to), (e) => e.amount);
      sale.push(Math.round(rev));
      profit.push(Math.round(rev * 0.35 - exp));
    }
    return { labels, sale, profit };
  }

  Pages.dashboard = function () {
    const s = stats();
    const best = bestSellers();
    const recent = [...Store.list("sales")].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
    const content = document.getElementById("content");

    const card = (icon, cls, label, value, delta) => `
      <div class="card"><div class="stat">
        <div class="stat-icon ${cls}"><i class="fa-solid ${icon}"></i></div>
        <div><div class="stat-label">${label}</div><div class="stat-value">${value}</div>
        ${delta ? `<div class="stat-delta">${delta}</div>` : ""}</div>
      </div></div>`;

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Welcome back 👋</h2><div class="muted">Here is how ${Utils.esc(Store.get("settings").shopName)} is doing.</div></div>
        <div class="toolbar">
          <select id="periodSel" style="min-width:150px">
            <option value="daily">Daily</option><option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
          </select>
        </div>
      </div>
      <div class="grid grid-4">
        ${card("fa-indian-rupee-sign", "bg-gold", "Today's Sales", Utils.money(s.todaySales), "Live")}
        ${card("fa-chart-column", "bg-brown", "Monthly Revenue", Utils.money(s.monthRevenue))}
        ${card("fa-wallet", "bg-danger", "Total Expenses", Utils.money(s.expenses))}
        ${card("fa-sack-dollar", "bg-success", "Net Profit", Utils.money(s.netProfit))}
        ${card("fa-receipt", "bg-info", "Total Orders", s.totalOrders)}
        ${card("fa-hourglass-half", "bg-gold", "Pending Orders", s.pendingOrders)}
        ${card("fa-triangle-exclamation", "bg-danger", "Low-stock Products", s.lowStock)}
        ${card("fa-cake-candles", "bg-brown", "Products", Store.list("products").length)}
      </div>
      <div class="grid grid-2" style="margin-top:18px">
        <div class="card"><div class="card-header"><div class="card-title">Sales &amp; Profit</div></div>
          <div class="chart-box"><canvas id="salesChart"></canvas></div></div>
        <div class="card"><div class="card-header"><div class="card-title">Best-selling Products</div></div>
          ${best.length ? best.map((b, i) => `
            <div class="list-item"><div><strong>${i + 1}. ${Utils.esc(b.name)}</strong><div class="muted" style="font-size:12px">${b.qty} sold</div></div>
            <div class="price">${Utils.money(b.revenue)}</div></div>`).join("") : `<div class="empty">No sales yet</div>`}
        </div>
      </div>
      <div class="card" style="margin-top:18px">
        <div class="card-header"><div class="card-title">Recent Transactions</div>
          <a href="#pos" class="btn btn-outline btn-sm">Open POS</a></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Invoice</th><th>Date</th><th>Method</th><th class="num">Total</th><th>Status</th></tr></thead>
          <tbody>${recent.map((x) => `<tr>
            <td>${Utils.esc(x.invoice)}</td><td>${Utils.dateTimeStr(x.date)}</td><td>${Utils.esc(x.method)}</td>
            <td class="num price">${Utils.money(x.total)}</td>
            <td>${x.returned ? `<span class="badge badge-danger">Returned</span>` : x.due > 0 ? `<span class="badge badge-warning">Partial</span>` : `<span class="badge badge-success">Paid</span>`}</td>
          </tr>`).join("") || `<tr><td colspan="5" class="empty">No transactions</td></tr>`}</tbody>
        </table></div>
      </div>`;

    const sel = document.getElementById("periodSel");
    sel.value = period;
    sel.onchange = () => { period = sel.value; Pages.dashboard(); };

    const series = chartSeries();
    Charts.make("salesChart", {
      type: "line",
      data: {
        labels: series.labels,
        datasets: [
          { label: "Sales", data: series.sale, borderColor: "#d4a017", backgroundColor: "rgba(212,160,23,.18)", fill: true, tension: .35 },
          { label: "Profit", data: series.profit, borderColor: "#6b4423", backgroundColor: "rgba(107,68,35,.12)", fill: true, tension: .35 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });
  };
})();