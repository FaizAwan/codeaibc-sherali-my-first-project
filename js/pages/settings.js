/* ===== Settings & Content: shop details, homepage content, social links ===== */
(function () {
  Pages.settings = function () {
    const content = document.getElementById("content");
    const s = Store.get("settings");
    const c = Store.get("site") || {};

    content.innerHTML = `
      <div class="section-head">
        <div><h2>Content &amp; Settings</h2><div class="muted">Everything here appears on the public website</div></div>
        ${Db.enabled()
          ? `<span class="badge badge-success"><i class="fa-solid fa-database"></i> Supabase connected</span>`
          : `<span class="badge badge-warning"><i class="fa-solid fa-triangle-exclamation"></i> Demo mode — data stays in this browser</span>`}
      </div>
      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Shop settings</div></div>
          <div class="form-grid" id="shopForm">
            <div class="full"><label>Shop name</label><input name="shopName" value="${Utils.esc(s.shopName)}"></div>
            <div><label>Currency symbol</label><input name="currency" value="${Utils.esc(s.currency)}"></div>
            <div><label>Tax rate %</label><input type="number" step="0.5" name="taxRate" value="${s.taxRate}"></div>
          </div>
          <button class="btn btn-gold" id="saveShop" style="margin-top:12px"><i class="fa-solid fa-floppy-disk"></i> Save shop settings</button>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Homepage content</div></div>
          <div class="form-grid" id="siteForm">
            <div class="full"><label>Announcement bar</label><input name="announcement" value="${Utils.esc(c.announcement || "")}"></div>
            <div class="full"><label>Special offer text</label><input name="offer" value="${Utils.esc(c.offer || "")}"></div>
            <div class="full"><label>About us</label><textarea name="about">${Utils.esc(c.about || "")}</textarea></div>
            <div><label>Phone</label><input name="phone" value="${Utils.esc(c.phone || "")}"></div>
            <div><label>Opening hours</label><input name="hours" value="${Utils.esc(c.hours || "")}"></div>
            <div class="full"><label>Address</label><input name="address" value="${Utils.esc(c.address || "")}"></div>
            <div><label>Instagram URL</label><input name="instagram" value="${Utils.esc(c.instagram || "")}"></div>
            <div><label>Facebook URL</label><input name="facebook" value="${Utils.esc(c.facebook || "")}"></div>
            <div class="full"><label>WhatsApp URL</label><input name="whatsapp" value="${Utils.esc(c.whatsapp || "")}"></div>
          </div>
          <button class="btn btn-gold" id="saveSite" style="margin-top:12px"><i class="fa-solid fa-floppy-disk"></i> Save website content</button>
        </div>
      </div>`;

    document.getElementById("saveShop").onclick = () => {
      const d = Utils.formData(document.getElementById("shopForm"));
      Store.setSettings({ shopName: d.shopName, currency: d.currency, taxRate: Number(d.taxRate) || 0 });
      Utils.toast("Shop settings saved", "success");
    };
    document.getElementById("saveSite").onclick = () => {
      const d = Utils.formData(document.getElementById("siteForm"));
      Store.setSite(d);
      Utils.toast("Website content saved — refresh the public site to see it", "success");
    };
  };
})();