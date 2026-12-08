// Campora data-access layer. All persistence goes through this module.
// Data lives in localStorage under a single versioned key.
(function (global) {
  'use strict';

  var KEY = 'campora.data.v1';
  var SESSION_KEY = 'campora.session';

  var firstNames = ['Amara','Ben','Chloe','Daniel','Elena','Farid','Grace','Hugo','Isla','Jamal','Keira','Liam','Maya','Noah','Olivia','Pedro','Quinn','Rosa','Sam','Tara','Umar','Vera','Wes','Xena','Yusuf','Zara','Aiden','Bella','Caleb','Diana','Ethan','Fatima','George','Hana','Ivan','Jade','Kofi','Lena','Mateo','Nina'];
  var lastNames = ['Adams','Brooks','Chen','Diaz','Evans','Foster','Garcia','Hughes','Ibrahim','Jones','Khan','Lopez','Morgan','Nguyen','Okafor','Patel','Reyes','Silva','Turner','Usman'];
  var subjectList = [
    { id: 's-math', name: 'Mathematics', code: 'MATH' },
    { id: 's-eng', name: 'English', code: 'ENG' },
    { id: 's-sci', name: 'Science', code: 'SCI' },
    { id: 's-hist', name: 'History', code: 'HIST' },
    { id: 's-art', name: 'Art', code: 'ART' },
    { id: 's-cs', name: 'Computer Science', code: 'CS' }
  ];

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var c = new Date(d); c.setDate(c.getDate() + n); return c; }

  function seed() {
    var today = new Date();
    var teachers = [
      { id: 't1', name: 'Ms. Helen Carter', email: 'h.carter@campora.demo', phone: '555-0101', role: 'Teacher', subjects: ['s-math'], classes: ['c1','c2'] },
      { id: 't2', name: 'Mr. David Osei', email: 'd.osei@campora.demo', phone: '555-0102', role: 'Teacher', subjects: ['s-eng'], classes: ['c1','c3'] },
      { id: 't3', name: 'Dr. Ana Lima', email: 'a.lima@campora.demo', phone: '555-0103', role: 'Teacher', subjects: ['s-sci'], classes: ['c2','c4'] },
      { id: 't4', name: 'Mr. Tom Reid', email: 't.reid@campora.demo', phone: '555-0104', role: 'Teacher', subjects: ['s-hist'], classes: ['c3'] },
      { id: 't5', name: 'Ms. Priya Nair', email: 'p.nair@campora.demo', phone: '555-0105', role: 'Teacher', subjects: ['s-art'], classes: ['c4'] },
      { id: 't6', name: 'Mr. Luis Fernandez', email: 'l.fernandez@campora.demo', phone: '555-0106', role: 'Teacher', subjects: ['s-cs'], classes: ['c5'] },
      { id: 't7', name: 'Ms. Grace Kim', email: 'g.kim@campora.demo', phone: '555-0107', role: 'Staff', subjects: [], classes: [] },
      { id: 't8', name: 'Mr. Samuel Ade', email: 's.ade@campora.demo', phone: '555-0108', role: 'Teacher', subjects: ['s-math','s-cs'], classes: ['c5','c6'] }
    ];
    var classes = [
      { id: 'c1', name: 'Grade 7A', level: 'Grade 7', room: 'Room 101', teacherId: 't1', subjectIds: ['s-math','s-eng'] },
      { id: 'c2', name: 'Grade 7B', level: 'Grade 7', room: 'Room 102', teacherId: 't3', subjectIds: ['s-math','s-sci'] },
      { id: 'c3', name: 'Grade 8A', level: 'Grade 8', room: 'Room 201', teacherId: 't2', subjectIds: ['s-eng','s-hist'] },
      { id: 'c4', name: 'Grade 8B', level: 'Grade 8', room: 'Room 202', teacherId: 't5', subjectIds: ['s-art','s-sci'] },
      { id: 'c5', name: 'Grade 9A', level: 'Grade 9', room: 'Lab 1', teacherId: 't6', subjectIds: ['s-cs','s-math'] },
      { id: 'c6', name: 'Grade 9B', level: 'Grade 9', room: 'Room 301', teacherId: 't8', subjectIds: ['s-math'] }
    ];
    var students = [];
    for (var i = 0; i < 40; i++) {
      var fn = firstNames[i % firstNames.length];
      var ln = lastNames[(i * 3) % lastNames.length];
      students.push({
        id: 'st' + (i + 1),
        firstName: fn,
        lastName: ln,
        email: (fn + '.' + ln + (i + 1) + '@campora.demo').toLowerCase(),
        dob: (2010 + (i % 3)) + '-0' + ((i % 9) + 1) + '-1' + (i % 9),
        classId: classes[i % classes.length].id,
        guardian: 'Guardian ' + ln,
        guardianPhone: '555-02' + pad(i + 10),
        status: i % 13 === 0 ? 'Inactive' : 'Active',
        enrolled: isoDate(addDays(today, -400 + i * 7))
      });
    }
    var attendance = [];
    for (var d = 1; d <= 60; d++) {
      var day = addDays(today, -d);
      if (day.getDay() === 0 || day.getDay() === 6) continue;
      students.forEach(function (st, idx) {
        var r = (idx * 7 + d * 13) % 20;
        var status = r < 16 ? 'present' : (r < 18 ? 'late' : 'absent');
        attendance.push({ id: uid('a'), studentId: st.id, classId: st.classId, date: isoDate(day), status: status });
      });
    }
    var exams = [
      { id: 'e1', name: 'Mid-Term 2025', date: isoDate(addDays(today, -40)) },
      { id: 'e2', name: 'Final 2025', date: isoDate(addDays(today, 45)) }
    ];
    var grades = [];
    students.forEach(function (st, idx) {
      subjectList.forEach(function (sub, sIdx) {
        if ((idx + sIdx) % 3 === 0) return;
        var marks = 45 + ((idx * 11 + sIdx * 17) % 55);
        grades.push({ id: uid('g'), studentId: st.id, subjectId: sub.id, examId: 'e1', marks: marks, max: 100 });
      });
    });
    var feeStructures = [
      { id: 'f1', name: 'Tuition – Term 1', amount: 1200, dueDate: isoDate(addDays(today, -30)) },
      { id: 'f2', name: 'Transport', amount: 300, dueDate: isoDate(addDays(today, 15)) },
      { id: 'f3', name: 'Lab Fee', amount: 150, dueDate: isoDate(addDays(today, 30)) }
    ];
    var payments = [];
    students.forEach(function (st, idx) {
      if (idx % 4 !== 0) {
        payments.push({ id: uid('p'), studentId: st.id, feeId: 'f1', amount: 1200, date: isoDate(addDays(today, -20 + (idx % 10))), method: 'Card', receipt: 'RCT-' + (1000 + idx) });
      } else if (idx % 8 === 0) {
        payments.push({ id: uid('p'), studentId: st.id, feeId: 'f1', amount: 600, date: isoDate(addDays(today, -10)), method: 'Cash', receipt: 'RCT-' + (2000 + idx) });
      }
    });
    var timetable = [];
    var days = ['Mon','Tue','Wed','Thu','Fri'];
    var periods = ['08:30','09:30','10:45','11:45','13:00'];
    classes.forEach(function (c, ci) {
      days.forEach(function (day, di) {
        periods.forEach(function (p, pi) {
          var sub = subjectList.find(function (s) { return s.id === c.subjectIds[(di + pi) % c.subjectIds.length]; });
          timetable.push({ id: uid('tt'), classId: c.id, day: day, period: p, subjectId: sub.id, teacherId: c.teacherId });
        });
      });
    });
    var announcements = [
      { id: 'n1', title: 'Mid-term results published', body: 'Grades for the mid-term examinations are now available in the Grades section.', audience: 'Students & Parents', pinned: true, date: isoDate(addDays(today, -2)) },
      { id: 'n2', title: 'Staff meeting Friday', body: 'All teaching staff meet in the library at 15:00 on Friday.', audience: 'Teachers', pinned: false, date: isoDate(addDays(today, -1)) },
      { id: 'n3', title: 'Fee deadline reminder', body: 'Transport fees are due in two weeks. Please contact the bursar with questions.', audience: 'All', pinned: false, date: isoDate(today) }
    ];
    return {
      version: 1,
      school: { name: 'Campora Demo High School', address: '12 Learning Way, Springfield', logo: '', academicYear: '2025/2026' },
      users: [
        { id: 'u-admin', name: 'Admin User', email: 'admin@campora.demo', password: 'admin123', role: 'Administrator' },
        { id: 'u-teacher', name: 'Helen Carter', email: 'teacher@campora.demo', password: 'teacher123', role: 'Teacher' },
        { id: 'u-student', name: 'Amara Adams', email: 'student@campora.demo', password: 'student123', role: 'Student' }
      ],
      students: students, teachers: teachers, classes: classes, subjects: subjectList,
      attendance: attendance, exams: exams, grades: grades,
      feeStructures: feeStructures, payments: payments,
      timetable: timetable, announcements: announcements,
      activity: [
        { id: uid('act'), text: 'Demo data loaded', time: new Date().toISOString() }
      ]
    };
  }

  function isValidShape(d) {
    return d && typeof d === 'object' && Array.isArray(d.students) && Array.isArray(d.teachers) &&
      Array.isArray(d.classes) && Array.isArray(d.attendance) && Array.isArray(d.grades) &&
      Array.isArray(d.payments) && Array.isArray(d.timetable) && Array.isArray(d.announcements) &&
      Array.isArray(d.users) && d.school && typeof d.school === 'object';
  }

  var state = null;
  var restored = false;

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      // Quota or privacy mode; keep data in memory for this page.
    }
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) { state = seed(); save(); return; }
    try {
      var parsed = JSON.parse(raw);
      if (!isValidShape(parsed)) throw new Error('shape');
      state = parsed;
    } catch (e) {
      state = seed();
      restored = true;
      save();
    }
  }

  function getAll(collection) { return state[collection]; }
  function findById(collection, id) {
    return state[collection].find(function (r) { return r.id === id; }) || null;
  }
  function upsert(collection, record) {
    var list = state[collection];
    var i = list.findIndex(function (r) { return r.id === record.id; });
    if (i >= 0) list[i] = record; else list.push(record);
    logActivity('Saved ' + collection.slice(0, -1) + ' ' + (record.name || record.title || record.firstName || record.id));
    save();
    return record;
  }
  function remove(collection, id) {
    state[collection] = state[collection].filter(function (r) { return r.id !== id; });
    logActivity('Deleted ' + collection.slice(0, -1) + ' record');
    save();
  }
  function logActivity(text) {
    state.activity.unshift({ id: uid('act'), text: text, time: new Date().toISOString() });
    state.activity = state.activity.slice(0, 30);
  }
  function resetDemo() {
    state = seed();
    save();
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }

  // Session helpers (demo auth)
  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  }
  function setSession(s) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }

  load();

  global.CamporaStore = {
    getAll: getAll,
    findById: findById,
    upsert: upsert,
    remove: remove,
    save: save,
    logActivity: logActivity,
    resetDemo: resetDemo,
    wasRestored: function () { return restored; },
    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession,
    getSchool: function () { return state.school; },
    setSchool: function (s) { state.school = s; logActivity('Updated school profile'); save(); },
    subjectName: function (id) {
      var s = subjectList.find(function (x) { return x.id === id; });
      return s ? s.name : '—';
    },
    className: function (id) {
      var c = state.classes.find(function (x) { return x.id === id; });
      return c ? c.name : '—';
    },
    uid: uid
  };
})(window);