// Dashboard: computes summary figures from the store and renders charts and lists.
(function () {
  'use strict';
  var S = window.CamporaStore, U = window.CamporaUI;
  var session = S.getSession();
  if (!session) return;

  document.getElementById('welcome').textContent = 'Welcome back, ' + session.name + '. Here is your school at a glance.';

  var students = S.getAll('students');
  var attendance = S.getAll('attendance');
  var payments = S.getAll('payments');
  var feeStructures = S.getAll('feeStructures');
  var exams = S.getAll('exams');

  document.getElementById('stat-students').textContent = students.filter(function (s) { return s.status === 'Active'; }).length;

  var today = new Date().toISOString().slice(0, 10);
  var todays = attendance.filter(function (a) { return a.date === today; });
  var pct = todays.length ? Math.round(100 * todays.filter(function (a) { return a.status !== 'absent'; }).length / todays.length) : null;
  document.getElementById('stat-attendance').textContent = pct === null ? 'No data' : pct + '%';

  var totalDue = feeStructures.reduce(function (sum, f) { return sum + f.amount * students.length; }, 0);
  var totalPaid = payments.reduce(function (sum, p) { return sum + p.amount; }, 0);
  var outstanding = Math.max(0, totalDue - totalPaid);
  document.getElementById('stat-fees').textContent = '$' + outstanding.toLocaleString();

  var upcoming = exams.filter(function (e) { return e.date >= today; }).length;
  document.getElementById('stat-exams').textContent = upcoming;

  // Attendance chart: last 7 distinct dates
  var dates = Array.from(new Set(attendance.map(function (a) { return a.date; }))).sort().slice(-7);
  var chart = document.getElementById('attendance-chart');
  chart.innerHTML = dates.map(function (d) {
    var rows = attendance.filter(function (a) { return a.date === d; });
    var present = rows.filter(function (a) { return a.status !== 'absent'; }).length;
    var p = rows.length ? Math.round(100 * present / rows.length) : 0;
    return '<div class="bar" style="height:' + p + '%" title="' + U.esc(d) + ': ' + p + '%">' +
      '<span>' + U.esc(d.slice(5)) + '</span></div>';
  }).join('') || '<p class="muted">No attendance recorded yet.</p>';

  // Recent activity
  var list = document.getElementById('activity-list');
  var items = S.getAll('activity') ? S.getAll('activity').slice(0, 6) : [];
  list.innerHTML = items.length ? items.map(function (a) {
    return '<li><span>' + U.esc(a.text) + '</span><span class="muted">' + U.esc(new Date(a.time).toLocaleString()) + '</span></li>';
  }).join('') : '<li class="muted">No recent activity.</li>';

  if (S.wasRestored && S.wasRestored()) U.toast('Stored data was damaged, so the demo data was restored.', 'warning');
})();