/* ===== Coffee App shell: tabs, modal/toast helpers, boot ===== */
const CoffeeApp = (() => {
  let tab = "dashboard";

  function refresh(keepTab) {
    if (keepTab) tab = keepTab;
    const content = document.getElementById("cfContent");
    document.querySelectorAll(".cf-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    if (tab === "dashboard") CoffeeDashboard.render(content);
    else CoffeeProducts.render(content);
  }

  function init() {
    document.querySelectorAll(".cf-tab").forEach((b) => b.onclick = () => { tab = b.dataset.tab; refresh(); });
    document.getElementById("cfModalClose").onclick = cfCloseModal;
    document.getElementById("cfModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "cfModalBackdrop" || e.target.hasAttribute("data-close")) cfCloseModal();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") cfCloseModal(); });
    // Cloud badge
    const badge = document.getElementById("cfSyncBadge");
    if (CoffeeStore.cloudOn()) {
      badge.className = "cf-badge cloud";
      badge.innerHTML = '<i class="fa-solid fa-cloud"></i> Supabase';
    }
    refresh();
    CoffeeStore.pull(); // load cloud products if configured
  }

  document.addEventListener("DOMContentLoaded", init);
  return { refresh };
})();

/* Shared modal / toast / form helpers for the coffee app */
function cfModal(title, bodyHtml, footerHtml = "") {
  document.getElementById("cfModalTitle").textContent = title;
  document.getElementById("cfModalBody").innerHTML = bodyHtml;
  document.getElementById("cfModalFoot").innerHTML = footerHtml;
  document.getElementById("cfModalBackdrop").classList.add("open");
}
function cfCloseModal() { document.getElementById("cfModalBackdrop").classList.remove("open"); }
function cfToast(msg, type = "") {
  const el = document.createElement("div");
  el.className = "cf-toast " + type;
  el.textContent = msg;
  document.getElementById("cfToastWrap").appendChild(el);
  setTimeout(() => el.remove(), 2800);
}
function cfFormData(container) {
  const out = {};
  container.querySelectorAll("[name]").forEach((el) => {
    out[el.name] = el.type === "number" ? Number(el.value) : el.value;
  });
  return out;
}