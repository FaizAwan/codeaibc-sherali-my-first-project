/* ===== App bootstrap: router, theme, navigation, global modal handling ===== */
const App = (() => {
  const routes = {
    dashboard: { title: "Dashboard", render: () => Pages.dashboard() },
    pos: { title: "POS & Sales", render: () => Pages.pos() },
    products: { title: "Products", render: () => Pages.products() },
    inventory: { title: "Inventory", render: () => Pages.inventory() },
    production: { title: "Production", render: () => Pages.production() },
    orders: { title: "Orders", render: () => Pages.orders() },
    customers: { title: "Customers", render: () => Pages.customers() },
    suppliers: { title: "Suppliers", render: () => Pages.suppliers() },
    reports: { title: "Reports", render: () => Pages.reports() }
  };

  // Page module registry (each pages/*.js assigns its functions here)
  window.Pages = window.Pages || {};

  let current = null;

  function currentRoute() {
    const h = location.hash.replace("#", "") || "dashboard";
    return routes[h] ? h : "dashboard";
  }

  function go() {
    const r = currentRoute();
    current = r;
    document.getElementById("pageTitle").textContent = routes[r].title;
    document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === r));
    const content = document.getElementById("content");
    content.innerHTML = "";
    Charts.destroyAll();
    try {
      routes[r].render();
    } catch (err) {
      console.error(err);
      content.innerHTML = `<div class="card"><h3>Something went wrong</h3><p class="muted">${Utils.esc(err.message)}</p></div>`;
    }
    document.getElementById("sidebar").classList.remove("open");
  }

  // Chart registry so charts are destroyed on navigation
  const Charts = {
    list: [],
    make(id, config) {
      const el = document.getElementById(id);
      if (!el || typeof Chart === "undefined") return null;
      const c = new Chart(el, config);
      Charts.list.push(c);
      return c;
    },
    destroyAll() { Charts.list.forEach((c) => c.destroy()); Charts.list = []; }
  };
  window.Charts = Charts;

  function initTheme() {
    const saved = localStorage.getItem("gcbms_theme") || "light";
    applyTheme(saved);
    document.getElementById("themeBtn").onclick = () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("gcbms_theme", next);
      go(); // re-render so charts pick colours
    };
  }
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    document.querySelector("#themeBtn i").className = t === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
    Chart.defaults.color = t === "dark" ? "#d9c7a4" : "#6b5a44";
    Chart.defaults.borderColor = t === "dark" ? "#3d2d1f" : "#ecdfc4";
  }

  function init() {
    initTheme();
    document.getElementById("menuBtn").onclick = () => document.getElementById("sidebar").classList.toggle("open");
    document.getElementById("modalClose").onclick = Utils.closeModal;
    document.getElementById("modalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop" || e.target.hasAttribute("data-close")) Utils.closeModal();
    });
    document.getElementById("resetDataBtn").onclick = () => {
      Utils.confirm("This will erase all data and restore demo data. Continue?", () => {
        Store.reset();
        Utils.toast("Demo data restored", "success");
        go();
      });
    };
    window.addEventListener("hashchange", go);
    if (!location.hash) location.hash = "#dashboard";
    go();
  }

  document.addEventListener("DOMContentLoaded", init);
  return { go, routes };
})();