/* ===== Customer-facing storefront =====
   Reads the same Store the admin panel writes to, so every product added or
   edited in the Admin Dashboard appears here automatically. */
(function () {
  let query = "";
  let cat = "";

  function card(p) {
    return `
      <article class="shop-card">
        <div class="shop-img">${p.image
          ? `<img src="${Utils.esc(p.image)}" alt="${Utils.esc(p.name)}" loading="lazy">`
          : `<i class="fa-solid fa-cake-candles" aria-hidden="true"></i>`}</div>
        <div class="shop-body">
          <span class="badge badge-brown">${Utils.esc(p.category)}</span>
          <h3>${Utils.esc(p.name)}</h3>
          <p class="muted">${Utils.esc(p.description)}</p>
          <div class="shop-foot-row">
            <span class="price" style="font-size:20px">${Utils.money(p.sellPrice)}</span>
            ${p.stock > 0
              ? `<span class="badge badge-success">In stock</span>`
              : `<span class="badge badge-danger">Sold out</span>`}
          </div>
        </div>
      </article>`;
  }

  function render() {
    const grid = document.getElementById("shopGrid");
    const empty = document.getElementById("shopEmpty");
    const products = Store.list("products").filter((p) =>
      (!cat || p.category === cat) &&
      (!query || (p.name + " " + p.description + " " + p.category).toLowerCase().includes(query.toLowerCase())));
    grid.innerHTML = products.map(card).join("");
    empty.style.display = products.length ? "none" : "block";
  }

  function init() {
    const cats = [...new Set(Store.list("products").map((p) => p.category))];
    const sel = document.getElementById("shopCat");
    cats.forEach((c) => sel.insertAdjacentHTML("beforeend", `<option>${Utils.esc(c)}</option>`));
    sel.onchange = () => { cat = sel.value; render(); };
    document.getElementById("shopSearch").oninput = (e) => { query = e.target.value.toLowerCase(); render(); };
    document.getElementById("yr").textContent = new Date().getFullYear();
    render();
    // Refresh if the admin edits products in another tab
    window.addEventListener("storage", render);
  }

  document.addEventListener("DOMContentLoaded", init);
})();