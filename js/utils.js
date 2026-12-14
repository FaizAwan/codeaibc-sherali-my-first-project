/* ===== Shared helpers ===== */
const Utils = {
  money(n) {
    const c = (Store.get("settings") || {}).currency || "Rs ";
    return c + Number(n || 0).toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  },
  num(n, d = 2) { return Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: d }); },
  today() { return new Date().toISOString().slice(0, 10); },
  dateStr(d) { return d ? new Date(d).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" }) : "-"; },
  dateTimeStr(d) { return d ? new Date(d).toLocaleString("en-PK", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "-"; },
  daysUntil(dateStr) {
    if (!dateStr) return null;
    return Math.ceil((new Date(dateStr) - new Date(Utils.today())) / 86400000);
  },
  esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },
  toast(msg, type = "") {
    const wrap = document.getElementById("toastWrap");
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .4s"; setTimeout(() => el.remove(), 400); }, 2600);
  },
  // Modal helpers
  modal(title, bodyHtml, footerHtml = "", wide = false) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = bodyHtml;
    document.getElementById("modalFooter").innerHTML = footerHtml;
    const m = document.getElementById("modal");
    m.classList.toggle("wide", wide);
    document.getElementById("modalBackdrop").classList.add("open");
  },
  closeModal() { document.getElementById("modalBackdrop").classList.remove("open"); },
  // Read form values in a container into an object
  formData(container) {
    const out = {};
    container.querySelectorAll("[name]").forEach((el) => {
      out[el.name] = el.type === "number" ? Number(el.value) : el.value;
    });
    return out;
  },
  confirm(msg, onYes) {
    Utils.modal("Please confirm", `<p>${Utils.esc(msg)}</p>`,
      `<button class="btn btn-outline" data-close>Cancel</button><button class="btn btn-danger" id="confirmYes">Yes, continue</button>`);
    document.getElementById("confirmYes").onclick = () => { Utils.closeModal(); onYes(); };
  },
  // Average of numbers
  sum(arr, fn) { return arr.reduce((a, x) => a + (fn ? fn(x) : x), 0); },
  // Stock badge
  stockBadge(p) {
    if (p.stock <= 0) return `<span class="badge badge-danger">Out of stock</span>`;
    if (p.stock <= p.minStock) return `<span class="badge badge-warning">Low stock</span>`;
    return `<span class="badge badge-success">In stock</span>`;
  },
  expiryBadge(date) {
    const d = Utils.daysUntil(date);
    if (d === null) return `<span class="muted">-</span>`;
    if (d < 0) return `<span class="badge badge-danger">Expired</span>`;
    if (d <= 3) return `<span class="badge badge-warning">${d}d left</span>`;
    return `<span class="badge badge-info">${Utils.dateStr(date)}</span>`;
  }
};