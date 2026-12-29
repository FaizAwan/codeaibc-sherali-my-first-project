/* ===== Admin authentication =====
   Security model (static site — no server runs in the preview):
   - There are NO default credentials anywhere in the code. On first use,
     the admin creates their own username + password (one-time setup screen).
   - The password is never stored or displayed in plain text: it is salted and
     hashed with SHA-256 (Web Crypto). Only the hash + random salt are saved.
   - Login issues a session token with a 2-hour expiry, kept in sessionStorage.
   - Changing the password bumps a "version" number; sessions carrying an old
     version are rejected, so rotating credentials logs out every session.
   - Auth.require() guards the dashboard and redirects strangers to the login.
   - Password reset (owner forgot it): resetOwnerAccess() deletes ONLY the
     credential + session records. Bakery data (products, sales, customers...)
     lives under a completely separate storage key and is never touched.
   For real server-side auth + multi-user roles, a backend (e.g. Flask +
   PostgreSQL) is required — this browser-side gate is the strongest option
   available for a static deployment. */
const Auth = (() => {
  const CREDS_KEY = "sb_admin_creds_v2";      // { user, salt, hash, version }
  const SESSION_KEY = "sb_admin_session_v2";  // { v, token, exp }
  const SESSION_HOURS = 2;

  // --- hashing helpers -----------------------------------------------------
  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function randomSalt() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function hashPassword(password, salt) {
    // Salted hash (single iteration is the practical limit in-browser; a
    // backend would use bcrypt/argon2 with cost factors)
    return sha256(salt + ":" + password);
  }

  // --- credential storage --------------------------------------------------
  function getCreds() {
    try { return JSON.parse(localStorage.getItem(CREDS_KEY)); } catch (e) { return null; }
  }
  function hasCreds() { return !!(getCreds() && getCreds().hash && getCreds().salt); }

  async function createCreds(user, password) {
    const salt = randomSalt();
    const hash = await hashPassword(password, salt);
    localStorage.setItem(CREDS_KEY, JSON.stringify({ user, salt, hash, version: Date.now() }));
  }

  async function verify(user, password) {
    const c = getCreds();
    if (!c) return false;
    const hash = await hashPassword(password, c.salt);
    return user === c.user && hash === c.hash;
  }

  // Rotating credentials invalidates every existing session (version bump)
  async function changePassword(newPassword) {
    const c = getCreds();
    if (!c) return false;
    const salt = randomSalt();
    const hash = await hashPassword(newPassword, salt);
    localStorage.setItem(CREDS_KEY, JSON.stringify({ user: c.user, salt, hash, version: Date.now() }));
    sessionStorage.removeItem(SESSION_KEY);
    return true;
  }

  // --- owner password reset (forgot password) ------------------------------
  // Removes ONLY the admin credential record and any active session.
  // Bakery data (products, prices, images, sales, customers...) is stored
  // under a different key ("gcbms_v1") and is never touched. After this,
  // the one-time "Create admin account" screen appears so the owner can
  // choose a new strong password. All sessions are invalidated.
  function resetOwnerAccess() {
    localStorage.removeItem(CREDS_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  // --- sessions ------------------------------------------------------------
  function session() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
  }
  function startSession() {
    const c = getCreds();
    const token = randomSalt() + randomSalt();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      v: c.version, token, exp: Date.now() + SESSION_HOURS * 3600000
    }));
  }
  function validSession() {
    const s = session();
    const c = getCreds();
    return !!(s && c && s.v === c.version && s.exp > Date.now());
  }
  function endSession() { sessionStorage.removeItem(SESSION_KEY); }

  // --- page wiring ---------------------------------------------------------
  function showErr(msg) {
    const el = document.getElementById("authErr");
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  // Called from admin/login.html
  function initLogin() {
    // Already signed in on this tab? Go straight to the dashboard.
    if (validSession()) { location.replace("dashboard.html"); return; }

    const setup = !hasCreds();
    document.getElementById("setupFields").classList.toggle("hidden", !setup);
    document.getElementById("loginFields").classList.toggle("hidden", setup);
    document.getElementById("authTitle").textContent = setup ? "Create admin account" : "Staff sign in";
    document.getElementById("authSub").textContent = setup
      ? "First-time setup — choose your admin username and password"
      : "Shaikhs Bakery admin area";
    document.getElementById("authBtnText").textContent = setup ? "Create account" : "Sign in";
    // The "forgot password" escape hatch only makes sense when an account exists
    const forgot = document.getElementById("forgotLink");
    if (forgot) forgot.classList.toggle("hidden", setup);

    document.getElementById("authForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!hasCreds()) {
        const u = document.getElementById("suUser").value.trim();
        const p = document.getElementById("suPass").value;
        const p2 = document.getElementById("suPass2").value;
        if (u.length < 3) return showErr("Username must be at least 3 characters");
        if (p.length < 8) return showErr("Password must be at least 8 characters");
        if (p !== p2) return showErr("Passwords do not match");
        await createCreds(u, p);
        startSession();
        location.replace("dashboard.html");
      } else {
        const u = document.getElementById("loginUser").value.trim();
        const p = document.getElementById("loginPass").value;
        if (await verify(u, p)) {
          startSession();
          location.replace("dashboard.html");
        } else {
          showErr("Wrong username or password");
        }
      }
    });

    // Owner password reset: two explicit confirmations, then the credential
    // record is deleted (bakery data is NOT touched) and setup reappears.
    if (forgot) {
      forgot.addEventListener("click", (e) => {
        e.preventDefault();
        if (!confirm(
          "Reset admin access?\n\n" +
          "This deletes ONLY the saved admin username/password record so you can " +
          "choose a new one. All admin sessions are signed out.\n\n" +
          "Your bakery data (products, prices, images, sales, customers) is NOT deleted."
        )) return;
        if (!confirm("Are you sure? This cannot be undone, and anyone with access to this browser could also do this.")) return;
        resetOwnerAccess();
        // Re-run the login page logic: it now shows the setup screen
        location.reload();
      });
    }
  }

  // --- change password (used on the dashboard by the logged-in owner) ------
  // Verifies the current password, then rotates the salted hash. The version
  // bump invalidates ALL existing sessions everywhere, so a fresh login is
  // required — exactly what you want after credentials may have been exposed.
  function openChangePassword() {
    if (typeof Utils === "undefined") return; // only available on the dashboard
    Utils.modal("Change admin password", `
      <p class="muted" style="margin-bottom:12px">
        Choose a strong, unique password (8+ characters). Changing it signs out
        every active session, including this one — you will log in again with
        the new password.
      </p>
      <div class="form-grid" id="pwForm">
        <div class="full"><label for="pwOld">Current password</label>
          <input id="pwOld" type="password" autocomplete="current-password" required></div>
        <div class="full"><label for="pwNew">New password</label>
          <input id="pwNew" type="password" autocomplete="new-password" minlength="8" required></div>
        <div class="full"><label for="pwNew2">Confirm new password</label>
          <input id="pwNew2" type="password" autocomplete="new-password" minlength="8" required></div>
      </div>`,
      `<button class="btn btn-outline" data-close>Cancel</button>
       <button class="btn btn-gold" id="pwSave">Update password</button>`);
    document.getElementById("pwSave").onclick = async () => {
      const c = getCreds();
      const oldPw = document.getElementById("pwOld").value;
      const newPw = document.getElementById("pwNew").value;
      const newPw2 = document.getElementById("pwNew2").value;
      const oldHash = await hashPassword(oldPw, c.salt);
      if (oldHash !== c.hash) return Utils.toast("Current password is wrong", "error");
      if (newPw.length < 8) return Utils.toast("New password must be at least 8 characters", "error");
      if (newPw === oldPw) return Utils.toast("New password must be different from the current one", "error");
      if (newPw !== newPw2) return Utils.toast("New passwords do not match", "error");
      await changePassword(newPw);
      Utils.toast("Password updated. All sessions signed out — please log in again.", "success");
      setTimeout(() => location.replace("login.html"), 900);
    };
  }

  // Called from admin/dashboard.html — bounces unauthorized visitors
  function require() {
    if (!validSession()) {
      endSession();
      location.replace("login.html");
      return;
    }
    const btn = document.getElementById("logoutBtn");
    if (btn) btn.onclick = () => { endSession(); location.replace("login.html"); };
    const passBtn = document.getElementById("passBtn");
    if (passBtn) passBtn.onclick = openChangePassword;
  }

  return { initLogin, require, hasCreds, changePassword, validSession, openChangePassword, resetOwnerAccess };
})();