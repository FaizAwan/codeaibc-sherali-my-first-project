// Login page logic: validation, demo authentication, role selection, password toggle.
(function () {
  'use strict';
  var S = window.CamporaStore, U = window.CamporaUI;
  var form = document.getElementById('login-form');
  var email = document.getElementById('email');
  var password = document.getElementById('password');
  var submitBtn = document.getElementById('submit-btn');
  var status = document.getElementById('form-status');

  var params = new URLSearchParams(location.search);
  if (S.getSession()) { window.location.replace('dashboard.html'); return; }

  if (params.get('demo') === '1') {
    email.value = 'admin@campora.demo';
    password.value = 'admin123';
  }

  function validateEmail() {
    var v = email.value.trim();
    var msg = !v ? 'Email is required.' : (!U.isEmail(v) ? 'Enter a valid email address.' : '');
    U.setFieldError(email, msg);
    return !msg;
  }
  function validatePassword() {
    var msg = !password.value ? 'Password is required.' : (password.value.length < 6 ? 'Password must be at least 6 characters.' : '');
    U.setFieldError(password, msg);
    return !msg;
  }

  email.addEventListener('blur', validateEmail);
  password.addEventListener('blur', validatePassword);

  document.getElementById('pw-toggle').addEventListener('click', function (e) {
    var show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    e.currentTarget.textContent = show ? 'Hide' : 'Show';
    e.currentTarget.setAttribute('aria-pressed', String(show));
  });

  function login(emailVal, passVal, role) {
    var user = S.getAll('users').find(function (u) {
      return u.email.toLowerCase() === emailVal.toLowerCase() && u.password === passVal;
    });
    if (!user) return null;
    var effectiveRole = role || user.role;
    S.setSession({ id: user.id, name: user.name, email: user.email, role: effectiveRole, at: Date.now() });
    return true;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = validateEmail() & validatePassword();
    if (!ok) { status.className = 'form-status is-error'; status.textContent = 'Please correct the highlighted fields.'; return; }
    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');
    status.className = 'form-status';
    status.textContent = '';
    var role = form.querySelector('input[name="role"]:checked').value;
    setTimeout(function () {
      var result = login(email.value.trim(), password.value, role);
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');
      if (!result) {
        status.className = 'form-status is-error';
        status.textContent = 'Incorrect email or password. Try a demo account.';
        return;
      }
      status.className = 'form-status is-success';
      status.textContent = 'Signed in. Redirecting…';
      window.location.href = 'dashboard.html';
    }, 500);
  });

  document.getElementById('demo-btn').addEventListener('click', function () {
    email.value = 'admin@campora.demo';
    password.value = 'admin123';
    form.querySelector('input[name="role"][value="Administrator"]').checked = true;
    U.setFieldError(email, '');
    U.setFieldError(password, '');
    form.requestSubmit();
  });
})();