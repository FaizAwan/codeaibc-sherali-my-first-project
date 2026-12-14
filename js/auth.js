/* ===== Admin login gate =====
   Simple single-admin sign-in for the dashboard. Credentials live in this
   browser's localStorage (default: admin / shaikhs123). This protects the
   dashboard UI; for real multi-user security a backend is required. */
(function () {
  const SESSION = "sb_admin_session";
  const CREDS = "sb_admin_creds";

  function creds() {
    try { return JSON.parse(localStorage.getItem(CREDS)) || { user: "admin", pass: "shaikhs123" }; }
    catch (e) { return { user: "admin", pass: "shaikhs123" }; }
  }

  const gate = document.getElementById("loginGate");
  const app = document.getElementById("app");

  function unlock() {
    gate.classList.add("hidden");
    app.classList.remove("hidden");
  }

  function locked() {
    app.classList.add("hidden");
    gate.classList.remove("hidden");
    document.getElementById("loginUser").focus();
  }

  function showErr(msg) {
    const el = document.getElementById("loginErr");
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const u = document.getElementById("loginUser").value.trim();
    const p = document.getElementById("loginPass").value;
    const c = creds();
    if (u === c.user && p === c.pass) {
      localStorage.setItem(SESSION, "1");
      unlock();
      Utils.toast("Welcome back, " + u + "!", "success");
    } else {
      showErr("Wrong username or password");
    }
  });

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      localStorage.removeItem(SESSION);
      location.reload();
    };
  }

  if (localStorage.getItem(SESSION)) unlock(); else locked();
})();