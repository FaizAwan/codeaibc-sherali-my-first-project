// App shell: sidebar, header, global search, user menu, breadcrumbs.
// Included on every protected page. Requires store.js and ui.js first.
(function () {
  'use strict';
  var U = window.CamporaUI, S = window.CamporaStore;

  var NAV = [
    { href: 'dashboard.html', label: 'Dashboard', icon: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>' },
    { href: 'students.html', label: 'Students', icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' },
    { href: 'teachers.html', label: 'Teachers', icon: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1 3 3 6 3s6-2 6-3v-5"/>' },
    { href: 'classes.html', label: 'Classes', icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/>' },
    { href: 'attendance.html', label: 'Attendance', icon: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    { href: 'grades.html', label: 'Grades', icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>' },
    { href: 'fees.html', label: 'Fees', icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>' },
    { href: 'timetable.html', label: 'Timetable', icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
    { href: 'announcements.html', label: 'Announcements', icon: '<path d="M3 11l19-9-9 19-2-8-8-2z"/>' },
    { href: 'settings.html', label: 'Settings', icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>' }
  ];

  var session = S.getSession();
  if (!session) { window.location.replace('login.html'); return; }

  var page = (location.pathname.split('/').pop() || 'index.html');
  var isTeacher = session.role === 'Teacher';
  var isStudent = session.role === 'Student';

  function svg(paths) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + paths + '</svg>';
  }

  function visibleNav() {
    if (isStudent) return NAV.filter(function (n) { return ['dashboard.html','grades.html','fees.html','timetable.html','announcements.html'].indexOf(n.href) >= 0; });
    if (isTeacher) return NAV.filter(function (n) { return n.href !== 'teachers.html' && n.href !== 'fees.html'; });
    return NAV;
  }

  function buildShell() {
    var main = document.querySelector('main.app-main');
    if (!main) return;
    var sidebar = document.createElement('aside');
    sidebar.className = 'sidebar';
    sidebar.id = 'sidebar';
    sidebar.setAttribute('aria-label', 'Main navigation');
    sidebar.innerHTML =
      '<a class="brand" href="dashboard.html"><span class="brand-mark" aria-hidden="true">C</span><span class="brand-name">Campora</span></a>' +
      '<nav aria-label="Modules"><ul class="side-links">' +
      visibleNav().map(function (n) {
        var current = n.href === page ? ' aria-current="page"' : '';
        return '<li><a href="' + n.href + '"' + current + '>' + svg(n.icon) + '<span>' + n.label + '</span></a></li>';
      }).join('') +
      '</ul></nav>';

    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.hidden = true;

    var header = document.createElement('header');
    header.className = 'app-header';
    header.innerHTML =
      '<button class="icon-btn menu-btn" type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">' +
        svg('<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>') +
      '</button>' +
      '<div class="global-search" role="search">' +
        '<label class="sr-only" for="global-search">Search students and teachers</label>' +
        '<input id="global-search" class="input" type="search" placeholder="Search students or teachers" autocomplete="off" aria-controls="global-results" aria-expanded="false">' +
        '<div id="global-results" class="search-results" role="listbox" hidden></div>' +
      '</div>' +
      '<div class="header-actions">' +
        '<button class="icon-btn" type="button" data-theme-toggle aria-label="Toggle dark theme" aria-pressed="false">' +
          svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>') + '</button>' +
        '<div class="user-menu">' +
          '<button type="button" class="user-btn" aria-haspopup="true" aria-expanded="false" aria-controls="user-dropdown">' +
            '<span class="avatar" aria-hidden="true">' + U.esc(session.name.charAt(0)) + '</span>' +
            '<span class="user-name">' + U.esc(session.name) + '</span></button>' +
          '<div id="user-dropdown" class="dropdown" hidden>' +
            '<div class="dropdown-meta">' + U.esc(session.role) + '</div>' +
            '<a href="settings.html">Profile &amp; settings</a>' +
            '<button type="button" data-logout>Log out</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var crumbs = document.getElementById('breadcrumbs');
    var wrap = document.createElement('div');
    wrap.className = 'app-body';
    main.parentNode.insertBefore(wrap, main);
    wrap.appendChild(sidebar);
    wrap.appendChild(scrim);
    var content = document.createElement('div');
    content.className = 'app-content';
    content.appendChild(header);
    content.appendChild(main);
    wrap.appendChild(content);
    if (crumbs) main.insertBefore(crumbs, main.firstChild);

    main.id = main.id || 'main';
    var skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#main';
    skip.textContent = 'Skip to content';
    document.body.insertBefore(skip, document.body.firstChild);

    // Mobile drawer
    var menuBtn = header.querySelector('.menu-btn');
    function setDrawer(open) {
      sidebar.classList.toggle('is-open', open);
      scrim.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) { var first = sidebar.querySelector('a'); if (first) first.focus(); }
    }
    menuBtn.addEventListener('click', function () { setDrawer(!sidebar.classList.contains('is-open')); });
    scrim.addEventListener('click', function () { setDrawer(false); menuBtn.focus(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar.classList.contains('is-open')) { setDrawer(false); menuBtn.focus(); }
    });

    // User menu
    var userBtn = header.querySelector('.user-btn');
    var dropdown = header.querySelector('#user-dropdown');
    userBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = dropdown.hidden;
      dropdown.hidden = !open;
      userBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) {
      if (!dropdown.hidden && !e.target.closest('.user-menu')) { dropdown.hidden = true; userBtn.setAttribute('aria-expanded', 'false'); }
    });
    header.querySelector('[data-logout]').addEventListener('click', function () {
      S.clearSession();
      window.location.href = 'login.html';
    });

    // Global search
    var input = header.querySelector('#global-search');
    var results = header.querySelector('#global-results');
    function renderSearch() {
      var q = input.value.trim().toLowerCase();
      if (!q) { results.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
      var students = S.getAll('students').filter(function (s) {
        return (s.firstName + ' ' + s.lastName + ' ' + s.email).toLowerCase().indexOf(q) >= 0;
      }).slice(0, 5);
      var teachers = S.getAll('teachers').filter(function (t) {
        return (t.name + ' ' + t.email).toLowerCase().indexOf(q) >= 0;
      }).slice(0, 3);
      var html = '';
      students.forEach(function (s) {
        html += '<a role="option" href="students.html?id=' + encodeURIComponent(s.id) + '">' + U.esc(s.firstName + ' ' + s.lastName) + ' <span class="muted">Student</span></a>';
      });
      teachers.forEach(function (t) {
        html += '<a role="option" href="teachers.html?id=' + encodeURIComponent(t.id) + '">' + U.esc(t.name) + ' <span class="muted">Teacher</span></a>';
      });
      results.innerHTML = html || '<div class="search-empty">No matches found</div>';
      results.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    input.addEventListener('input', renderSearch);
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { results.hidden = true; input.value = ''; } });
    document.addEventListener('click', function (e) { if (!e.target.closest('.global-search')) results.hidden = true; });
  }

  // Breadcrumbs for inner pages
  window.CamporaLayout = {
    breadcrumb: function (items) {
      var el = document.getElementById('breadcrumbs');
      if (!el) return;
      el.innerHTML = '<ol class="breadcrumbs">' + items.map(function (it, i) {
        var last = i === items.length - 1;
        var inner = last || !it.href ? '<span aria-current="' + (last ? 'page' : 'false') + '">' + U.esc(it.label) + '</span>'
          : '<a href="' + it.href + '">' + U.esc(it.label) + '</a>';
        return '<li>' + inner + '</li>';
      }).join('') + '</ol>';
    },
    session: session,
    isTeacher: isTeacher,
    isStudent: isStudent
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildShell);
  else buildShell();
})();