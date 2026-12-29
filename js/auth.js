/**
 * Simple authentication module that stores credentials in localStorage.
 * All passwords are salted SHA‑256 hashes. No plaintext is ever stored.
 */
const Auth = (function () {
  const STORAGE_KEY = 'sb_admin_creds_v2';
  const SESSION_KEY = 'sb_admin_session';

  // Utility to show messages
  function showMessage(type, text) {
    const msgEl = document.getElementById('authMessage');
    msgEl.textContent = text;
    msgEl.className = type === 'error' ? 'error' : 'success';
    msgEl.classList.remove('hidden');
    setTimeout(() => msgEl.classList.add('hidden'), 4000);
  }

  // Hash password with a random salt
  async function hashPassword(password, salt = null) {
    const encoder = new TextEncoder();
    const saltBytes = salt
      ? Uint8Array.from(atob(salt), c => c.charCodeAt(0))
      : crypto.getRandomValues(new Uint8Array(16));
    const data = new Uint8Array([...saltBytes, ...encoder.encode(password)]);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    const saltB64 = btoa(String.fromCharCode(...saltBytes));
    return `${saltB64}:${hashHex}`;
  }

  // Verify password against stored hash
  async function verifyPassword(stored, password) {
    const [saltB64, hashHex] = stored.split(':');
    const computed = await hashPassword(password, saltB64);
    return computed === stored;
  }

  // Sign in existing admin
  async function signIn() {
    const user = document.getElementById('adminUser').value.trim();
    const pass = document.getElementById('adminPass').value;
    if (!user || !pass) {
      showMessage('error', 'Please fill in all fields.');
      return;
    }
    const creds = localStorage.getItem(STORAGE_KEY);
    if (!creds) {
      showMessage('error', 'No admin account found. Create one first.');
      return;
    }
    const [storedUser, storedHash] = creds.split('|');
    if (user !== storedUser) {
      showMessage('error', 'Invalid username or password.');
      return;
    }
    const valid = await verifyPassword(storedHash, pass);
    if (!valid) {
      showMessage('error', 'Invalid username or password.');
      return;
    }
    // Create session token
    localStorage.setItem(SESSION_KEY, btoa(`${user}|${Date.now()}`));
    window.location.href = '../admin/dashboard.html';
  }

  // Create new admin account
  async function createAdmin() {
    const user = document.getElementById('adminUser').value.trim();
    const pass = document.getElementById('adminPass').value;
    if (!user || !pass) {
      showMessage('error', 'Please fill in all fields.');
      return;
    }
    const creds = localStorage.getItem(STORAGE_KEY);
    if (creds) {
      const [existingUser] = creds.split('|');
      if (user === existingUser) {
        showMessage('error', `An admin named ${existingUser} already exists. Use a different username.`);
        return;
      }
    }
    const hashed = await hashPassword(pass);
    localStorage.setItem(STORAGE_KEY, `${user}|${hashed}`);
    // Clear any old sessions
    localStorage.removeItem(SESSION_KEY);
    showMessage('success', 'Admin account created. Redirecting to dashboard...');
    setTimeout(() => {
      window.location.href = '../admin/dashboard.html';
    }, 1500);
  }

  // Public API
  return {
    signIn,
    createAdmin,
    showMessage
  };
})();

/* Attach Create Admin button listener once DOM is ready */
document.addEventListener('DOMContentLoaded', function () {
  const btn = document.getElementById('createAdminBtn');
  if (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      Auth.createAdmin();
    });
  }
});