// Shared skeleton UI. Each feature adds its own /js/fN-*.js file that registers a section.
const App = {
  me: null,
  authMode: 'stub',
  refreshers: [],
  esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  fmt: (d) => new Date(d).toLocaleString([], { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
  toast(msg, ok = true) {
    const el = document.createElement('div');
    el.textContent = msg;
    if (!ok) el.className = 'err';
    document.getElementById('toast').appendChild(el);
    setTimeout(() => el.remove(), 4500);
  },
  async api(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('token');
    if (token) headers.Authorization = `Bearer ${token}`;
    headers['x-user-email'] = localStorage.getItem('stubUser') || 'ali@gym.com'; // used only by the stub login
    const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
    return data;
  },
  // wraps an action: shows success/error toast and refreshes every section
  async run(fn, okMsg) {
    try {
      const r = await fn();
      if (okMsg) App.toast(typeof okMsg === 'function' ? okMsg(r) : okMsg);
      await App.refresh();
      return r;
    } catch (e) {
      App.toast(e.message, false);
    }
  },
  section(title, tag, id) {
    const s = document.createElement('section');
    if (id) s.id = id;
    s.innerHTML = `<div class="tag">${tag}</div><h2>${title}</h2><div class="body"></div>`;
    document.getElementById('app').appendChild(s);
    return s.querySelector('.body');
  },
  onRefresh(fn) { App.refreshers.push(fn); },
  async refresh() {
    try {
      const r = await App.api('GET', '/api/me');
      App.me = r.user;
      App.authMode = r.authMode;
    } catch (e) {
      App.me = null;
    }
    document.getElementById('whoami').textContent = App.me ? `${App.me.name} · ${App.me.email} · ${App.me.role}` : 'Not logged in';
    document.getElementById('stub-bar').style.display = App.authMode === 'stub' ? '' : 'none';
    for (const fn of App.refreshers) {
      try { await fn(); } catch (e) { /* section shows its own state */ }
    }
  },
};

/* ---------- skeleton sections (read only) ---------- */
const plansBox = App.section('Plans', 'SKELETON');
const classesBox = App.section('Upcoming classes', 'SKELETON');
const memBox = App.section('My memberships', 'SKELETON');
const bookBox = App.section('My bookings', 'SKELETON');

App.onRefresh(async () => {
  const plans = await App.api('GET', '/api/plans');
  App.plans = plans;
  plansBox.innerHTML = plans.length ? `<table><tr><th>Plan</th><th>Days</th><th>Price</th></tr>${plans.map((p) => `<tr><td>${App.esc(p.name)}</td><td>${p.duration_days}</td><td>৳${p.price}</td></tr>`).join('')}</table>` : '<p class="muted">No plans</p>';
});
App.onRefresh(async () => {
  const classes = await App.api('GET', '/api/classes');
  App.classes = classes;
  classesBox.innerHTML = classes.length ? `<table><tr><th>Class</th><th>Trainer</th><th>Starts</th><th>Seats</th></tr>${classes.map((c) => `<tr><td>${App.esc(c.title)}</td><td>${App.esc(c.trainer)}</td><td>${App.fmt(c.start_at)}</td><td>${c.booked_count}/${c.capacity}</td></tr>`).join('')}</table>` : '<p class="muted">No upcoming classes</p>';
});
App.onRefresh(async () => {
  if (!App.me) { memBox.innerHTML = '<p class="muted">Log in to see memberships</p>'; return; }
  const list = await App.api('GET', '/api/me/memberships');
  memBox.innerHTML = list.length ? `<table><tr><th>Plan</th><th>Start</th><th>End</th><th></th></tr>${list.map((m) => `<tr><td>${App.esc(m.plan?.name)}</td><td>${m.start_date}</td><td>${m.end_date}</td><td><span class="badge ${m.status}">${m.status}</span></td></tr>`).join('')}</table>` : '<p class="muted">No memberships</p>';
});
App.onRefresh(async () => {
  if (!App.me) { bookBox.innerHTML = '<p class="muted">Log in to see bookings</p>'; App.bookings = []; return; }
  const list = await App.api('GET', '/api/me/bookings');
  App.bookings = list;
  bookBox.innerHTML = list.length ? `<table><tr><th>Class</th><th>Starts</th><th>Status</th></tr>${list.map((b) => `<tr><td>${App.esc(b.class?.title)}</td><td>${b.class ? App.fmt(b.class.start_at) : ''}</td><td><span class="badge ${b.status}">${b.status}</span></td></tr>`).join('')}</table>` : '<p class="muted">No bookings</p>';
});

/* ---------- stub user switcher ---------- */
const stubSel = document.getElementById('stub-user');
stubSel.value = localStorage.getItem('stubUser') || 'ali@gym.com';
stubSel.onchange = () => { localStorage.setItem('stubUser', stubSel.value); App.refresh(); };

/* ---------- load feature scripts that exist (missing ones are skipped) ---------- */
const FEATURES = ['f1-auth', 'f2-password', 'f3-admin', 'f4-membership', 'f5-booking', 'f6-cancel'];
(async () => {
  for (const f of FEATURES) {
    await new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = `/js/${f}.js`;
      s.onload = resolve;
      s.onerror = resolve; // feature not merged yet
      document.body.appendChild(s);
    });
  }
  App.refresh();
})();
