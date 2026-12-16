/* ==========================================================================
   SmartHR — App shell: navigation, router, search, notifications
   ========================================================================== */
'use strict';

const NAV = [
  { group: 'القائمة الرئيسية', groupEn: 'Main', items: [
    { id: 'dashboard', label: 'لوحة التحكم', labelEn: 'Dashboard', icon: 'dashboard' },
  ]},
  { group: 'الموظفون', groupEn: 'Employees', items: [
    { id: 'employees', label: 'الموظفين', labelEn: 'Employees', icon: 'users' },
    { id: 'orgchart', label: 'الهيكل التنظيمي', labelEn: 'Organization Chart', icon: 'sitemap' },
    { id: 'documents', label: 'المستندات والعقود', labelEn: 'Documents & Contracts', icon: 'folder' },
    { id: 'assets', label: 'العهد والأصول', labelEn: 'Assets & Custody', icon: 'box' },
  ]},
  { group: 'العمليات', groupEn: 'Operations', items: [
    { id: 'attendance', label: 'الحضور والانصراف', labelEn: 'Attendance', icon: 'clock' },
    { id: 'shifts', label: 'الورديات والجداول', labelEn: 'Shifts & Schedules', icon: 'calendar' },
    { id: 'leaves', label: 'الإجازات', labelEn: 'Leaves', icon: 'plane', badge: 'leaves' },
    { id: 'requests', label: 'طلبات الموظفين', labelEn: 'Employee Requests', icon: 'clipboard', badge: 'requests' },
    { id: 'payroll', label: 'المرتبات', labelEn: 'Payroll', icon: 'wallet' },
  ]},
  { group: 'الإدارة', groupEn: 'Management', items: [
    { id: 'recruitment', label: 'التوظيف', labelEn: 'Recruitment', icon: 'briefcase' },
    { id: 'performance', label: 'الأداء والتقييم', labelEn: 'Performance', icon: 'target' },
    { id: 'training', label: 'التدريب والتطوير', labelEn: 'Training & Development', icon: 'graduation' },
    { id: 'reports', label: 'التقارير والتحليلات', labelEn: 'Reports & Analytics', icon: 'chart' },
    { id: 'settings', label: 'الإعدادات', labelEn: 'Settings', icon: 'settings' },
  ]},
  { group: 'الحساب', groupEn: 'Account', items: [
    { id: 'portal', label: 'بوابة الموظف', labelEn: 'Employee Portal', icon: 'phone' },
  ]},
];

const NAV_LABELS = {
  dashboard: ['لوحة التحكم', 'Dashboard'], employees: ['الموظفين', 'Employees'],
  orgchart: ['الهيكل التنظيمي', 'Organization Chart'], documents: ['المستندات والعقود', 'Documents & Contracts'],
  assets: ['العهد والأصول', 'Assets & Custody'], attendance: ['الحضور والانصراف', 'Attendance'],
  shifts: ['الورديات والجداول', 'Shifts & Schedules'], leaves: ['الإجازات', 'Leaves'],
  requests: ['طلبات الموظفين', 'Employee Requests'], payroll: ['المرتبات', 'Payroll'],
  recruitment: ['التوظيف', 'Recruitment'], performance: ['الأداء والتقييم', 'Performance'],
  training: ['التدريب والتطوير', 'Training & Development'], reports: ['التقارير والتحليلات', 'Reports & Analytics'],
  settings: ['الإعدادات', 'Settings'], portal: ['بوابة الموظف', 'Employee Portal'], login: ['تسجيل الدخول', 'Sign in'],
  signup: ['إنشاء حساب', 'Create account'],
};
const routeTitle = (id) => J(NAV_LABELS[id] || [id, id]);
function J(pair) { return I18n.isEn() ? pair[1] : pair[0]; }

/** Pages that only HR accounts may open. Employees are redirected away from them. */
const HR_ONLY_ROUTES = ['employees', 'orgchart', 'documents', 'assets', 'shifts', 'payroll', 'recruitment', 'performance', 'training', 'reports', 'settings'];

const ROUTES = {
  dashboard: { title: 'لوحة التحكم', page: () => Pages.dashboard },
  employees: { title: 'الموظفين', page: () => Pages.employees },
  orgchart: { title: 'الهيكل التنظيمي', page: () => Pages.orgchart },
  documents: { title: 'المستندات والعقود', page: () => Pages.documents },
  assets: { title: 'العهد والأصول', page: () => Pages.assets },
  attendance: { title: 'الحضور والانصراف', page: () => Pages.attendance },
  shifts: { title: 'الورديات والجداول', page: () => Pages.shifts },
  leaves: { title: 'الإجازات', page: () => Pages.leaves },
  requests: { title: 'طلبات الموظفين', page: () => Pages.requests },
  payroll: { title: 'المرتبات', page: () => Pages.payroll },
  recruitment: { title: 'التوظيف', page: () => Pages.recruitment },
  performance: { title: 'الأداء والتقييم', page: () => Pages.performance },
  training: { title: 'التدريب والتطوير', page: () => Pages.training },
  reports: { title: 'التقارير والتحليلات', page: () => Pages.reports },
  settings: { title: 'الإعدادات', page: () => Pages.settings },
  portal: { title: 'بوابة الموظف', page: () => Pages.portal },
  login: { title: 'تسجيل الدخول', page: () => Pages.login },
  signup: { title: 'إنشاء حساب', page: () => Pages.signup },
};

const App = {
  route: 'dashboard',
  params: [],

  async init() {
    UI.load();
    I18n.load();
    const urlLang = new URLSearchParams(location.search).get('lang');
    if (urlLang === 'en' || urlLang === 'ar') { I18n.lang = urlLang; I18n.save(); }
    I18n.apply();
    this.applyTheme();
    this.applyStatic();
    const view = document.getElementById('view');
    if (view) view.innerHTML = `<div class="boot-loading">${L('جارٍ تحميل البيانات…', 'Loading data…')}</div>`;
    await DB.load();
    this.buildNav();
    this.bind();
    this.updateNotifBadge();
    if (!location.hash) location.replace('#/dashboard');
    this.render();
    if (DB.remote) document.documentElement.setAttribute('data-backend', 'live');
  },

  /* Translate static markup (index.html) marked with data-en / data-en-ph. */
  applyStatic() {
    const en = I18n.isEn();
    document.querySelectorAll('[data-en]').forEach((el) => {
      if (!el.dataset.ar) el.dataset.ar = el.textContent;
      el.textContent = en ? el.dataset.en : el.dataset.ar;
    });
    document.querySelectorAll('[data-en-ph]').forEach((el) => {
      if (!el.dataset.arPh) el.dataset.arPh = el.getAttribute('placeholder') || '';
      el.setAttribute('placeholder', en ? el.dataset.enPh : el.dataset.arPh);
    });
    document.querySelectorAll('[data-en-title]').forEach((el) => {
      if (!el.dataset.arTitle) el.dataset.arTitle = el.getAttribute('title') || '';
      el.setAttribute('title', en ? el.dataset.enTitle : el.dataset.arTitle);
    });
    document.querySelectorAll('[data-en-aria]').forEach((el) => {
      if (!el.dataset.arAria) el.dataset.arAria = el.getAttribute('aria-label') || '';
      el.setAttribute('aria-label', en ? el.dataset.enAria : el.dataset.arAria);
    });
    const btn = document.getElementById('lang-btn');
    if (btn) btn.querySelector('.lang-code').textContent = en ? 'ع' : 'EN';
    if (btn) {
      btn.setAttribute('aria-label', en ? 'التبديل إلى العربية' : 'Switch to English');
      btn.setAttribute('title', en ? 'التبديل إلى العربية' : 'Switch to English');
    }
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', en
      ? 'SmartHR — an integrated HR management system: attendance, shifts, leaves, payroll, requests, and reports.'
      : 'SmartHR — نظام متكامل لإدارة الموارد البشرية: الحضور والانصراف، الورديات، الإجازات، المرتبات، الطلبات والتقارير.');
  },
  applyLanguage() {
    I18n.apply();
    this.applyStatic();
    const d = $('#user-dropdown');
    if (d) { d.removeAttribute('data-ready'); d.classList.remove('open'); d.innerHTML = ''; }
    this.render();
    if ($('#notif-drawer')?.classList.contains('open')) this.renderNotif();
  },
  toggleLanguage() { I18n.toggle(); this.applyLanguage(); },
  setLanguage(lang) {
    const next = lang === 'en' ? 'en' : 'ar';
    if (I18n.lang === next) return;
    I18n.set(next);
    this.applyLanguage();
  },

  applyTheme() {
    document.documentElement.setAttribute('data-theme', UI.state.theme || 'light');
  },
  toggleTheme() {
    UI.state.theme = UI.state.theme === 'dark' ? 'light' : 'dark';
    UI.save(); this.applyTheme();
  },

  buildNav() {
    const canManage = Auth.canManage();
    const me = Auth.employee();
    const mine = (arr) => arr.filter((x) => me && x.employeeId === me.id);
    const pend = (canManage ? HR.db().leaves : mine(HR.db().leaves)).filter((l) => l.status === 'pending').length;
    const pendR = (canManage ? HR.db().requests : mine(HR.db().requests)).filter((l) => l.status === 'pending').length;
    $('#nav').innerHTML = NAV.map((g) => {
      const items = g.items.filter((it) => canManage || !HR_ONLY_ROUTES.includes(it.id));
      if (!items.length) return '';
      return `
      <div class="nav-group">
        <div class="nav-title">${esc(I18n.isEn() ? g.groupEn : g.group)}</div>
        ${items.map((it) => {
          let b = '';
          if (it.badge === 'leaves' && pend) b = `<span class="nav-badge">${pend}</span>`;
          if (it.badge === 'requests' && pendR) b = `<span class="nav-badge">${pendR}</span>`;
          return `<a class="nav-item" href="#/${it.id}" data-nav="${it.id}">${icon(it.icon)}<span>${esc(I18n.isEn() ? it.labelEn : it.label)}</span>${b}</a>`;
        }).join('')}
      </div>`;
    }).join('');
  },

  parse() {
    const raw = (location.hash || '#/dashboard').replace(/^#\/?/, '');
    const [route, ...params] = raw.split('/');
    return { route: ROUTES[route] ? route : 'dashboard', params };
  },

  render() {
    const { route, params } = this.parse();
    this.route = route; this.params = params;
    let meta = ROUTES[route];
    let page = meta.page();
    const isAuth = route === 'login' || route === 'signup';

    // Auth guard: the workspace requires a signed-in account.
    if (!isAuth && !Auth.current()) {
      location.replace('#/login');
      return;
    }

    // Role guard: administration pages are for the company manager and HR only.
    // Employees may open their own profile page (read-only) and nothing else here.
    const me = Auth.employee();
    const selfProfile = route === 'employees' && params[0] && me && params[0] === me.id;
    if (!isAuth && Auth.current() && !Auth.canManage() && HR_ONLY_ROUTES.includes(route) && !selfProfile) {
      toast(L('هذه الصفحة متاحة لمدير الشركة وموظفي الموارد البشرية فقط', 'This page is available to the company manager and HR staff only'), 'error');
      location.replace('#/dashboard');
      return;
    }

    document.body.classList.toggle('is-auth', isAuth);

    document.querySelectorAll('.nav-item').forEach((a) => {
      const id = a.dataset.nav;
      const active = id === route || (route === 'employees' && id === 'employees');
      a.classList.toggle('active', active);
    });

    const titles = routeTitle(route);
    $('#crumbs').innerHTML = isAuth ? '' : `
      <a class="c-link" href="#/dashboard">${L('الرئيسية', 'Home')}</a>
      <span class="c-sep">/</span>
      <span class="c-now">${titles || ''}</span>`;

    const view = $('#view');
    try {
      view.innerHTML = page.render(params) || '';
      if (page.mount) page.mount(view, params);
    } catch (err) {
      view.innerHTML = `<div class="card"><h3 style="margin-bottom:6px">${L('تعذّر عرض الصفحة', 'Unable to render page')}</h3><p class="small muted">${esc(err.message)}</p></div>`;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.title = `${titles || 'SmartHR'} — SmartHR`;
    this.applyUser();
    this.closeOverlays();
    this.buildNav();
  },

  /** Reflect the signed-in account in the topbar. */
  applyUser() {
    const s = Auth.current();
    if (!s) return;
    const emp = s.employeeId ? HR.emp(s.employeeId) : null;
    const name = (emp && emp.name) || s.name || s.email;
    const role = s.role === 'manager' ? L('مدير الشركة', 'Company Manager')
      : s.role === 'hr' ? L('موظف الموارد البشرية', 'HR staff')
        : L('موظف', 'Employee');
    const av = $('#user-avatar');
    if (av) av.textContent = initials(name);
    const nm = $('#user-name');
    if (nm) nm.textContent = name;
    const rl = $('#user-role');
    if (rl) rl.textContent = role;
    const em = $('#user-email');
    if (em) em.textContent = s.email;
    // Rebuild the account dropdown if a different account signed in.
    const dd = $('#user-dropdown');
    if (dd && dd.dataset.email !== s.email) { dd.removeAttribute('data-ready'); dd.dataset.email = s.email; dd.classList.remove('open'); }
  },

  refresh() { this.render(); },

  go(hash) { location.hash = hash; },

  bind() {
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-action]');
      if (!t) return;
      const a = t.dataset.action;
      if (a === 'toggle-theme') this.toggleTheme();
      else if (a === 'toggle-language') this.toggleLanguage();
      else if (a === 'set-lang') this.setLanguage(t.dataset.lang);
      else if (a === 'toggle-sidebar') this.toggleSidebar();
      else if (a === 'close-sidebar') this.toggleSidebar(false);
      else if (a === 'toggle-notifications') this.toggleNotif();
      else if (a === 'toggle-user-menu') this.toggleUserMenu();
      else if (a === 'open-search') this.openPalette();
      else if (a === 'close-search') this.closePalette();
      else if (a === 'close-overlays') this.closeOverlays();
      else if (a === 'close-modal') closeModal();
      else if (a === 'mark-all-read') this.markAllRead();
      else if (a === 'logout') { Auth.signOut(); this.closeOverlays(); this.go('#/login'); }
      else if (a === 'login-demo') { this.go('#/dashboard'); }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.openPalette(); }
      if (e.key === 'Escape') { this.closePalette(); this.closeOverlays(); closeModal(); }
      if (e.key === 'Enter' && $('#palette')?.classList.contains('open')) { this.pickPalette(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if ($('#palette')?.classList.contains('open')) { e.preventDefault(); this.movePalette(e.key === 'ArrowDown' ? 1 : -1); }
      }
    });

    window.addEventListener('hashchange', () => this.render());

    // close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#user-menu')) $('#user-dropdown')?.classList.remove('open');
    });
  },

  toggleSidebar(force) {
    const sb = $('#sidebar');
    const open = force === undefined ? !sb.classList.contains('open') : force;
    sb.classList.toggle('open', open);
    this.scrim(open && window.innerWidth <= 1024);
  },
  scrim(show) {
    const s = $('.scrim');
    if (s) s.hidden = !show;
  },
  closeOverlays() {
    $('#notif-drawer')?.classList.remove('open');
    $('#user-dropdown')?.classList.remove('open');
    this.scrim(false);
    if (window.innerWidth <= 1024) $('#sidebar')?.classList.remove('open');
    this.closePalette();
  },

  toggleUserMenu() {
    const d = $('#user-dropdown');
    if (!d.dataset.ready) {
      const s = Auth.current();
      const canManage = Auth.canManage();
      const profileLink = s && s.employeeId ? '#/employees/' + s.employeeId : '#/portal';
      d.innerHTML = `
        <div class="dd-user"><strong>${esc((s && s.name) || '')}</strong><span>${esc((s && s.email) || '')}</span></div>
        <button data-go="${profileLink}">${icon('users')} ${L('ملفي الشخصي', 'My profile')}</button>
        <button data-go="#/portal">${icon('phone')} ${L('بوابة الموظف', 'Employee portal')}</button>
        ${canManage ? `<button data-go="#/settings">${icon('settings')} ${L('إعدادات النظام', 'System settings')}</button>` : ''}
        <hr>
        <button data-action="logout">${icon('logout')} ${L('تسجيل الخروج', 'Sign out')}</button>`;
      d.dataset.ready = '1';
      d.addEventListener('click', (e) => {
        const b = e.target.closest('[data-go]');
        if (b) { this.go(b.dataset.go); this.closeOverlays(); }
      });
    }
    d.classList.toggle('open');
  },

  /* --------------------------- notifications --------------------------- */
  notifSeenKey() {
    const me = Auth.employee();
    return 'smarthr.seen.' + (me ? me.id : 'anon');
  },
  notifSeen() {
    try { return new Set(JSON.parse(localStorage.getItem(this.notifSeenKey()) || '[]')); } catch (e) { return new Set(); }
  },
  notifSeenSave(set) {
    try { localStorage.setItem(this.notifSeenKey(), JSON.stringify([...set].slice(-300))); } catch (e) {}
  },
  /** Personal notification feed for a regular employee (never company-wide data). */
  myNotifications() {
    const me = Auth.employee();
    if (!me) return [];
    const seen = this.notifSeen();
    const st = (s) => s === 'pending' ? L('بانتظار الاعتماد', 'Awaiting approval')
      : s === 'approved' ? L('تم الاعتماد', 'Approved') : L('مرفوض', 'Rejected');
    const items = [];
    DB.data.leaves.filter((l) => l.employeeId === me.id).forEach((l) => items.push({
      id: 'lv_' + l.id, title: L('طلب إجازة — ' + HR.leaveTypeName(l.type), 'Leave request — ' + HR.leaveTypeName(l.type)),
      body: L(`${l.days} أيام · ${st(l.status)}`, `${l.days} days · ${st(l.status)}`),
      icon: 'plane', ts: l.createdAt || Date.now(), to: '#/leaves',
    }));
    DB.data.requests.filter((r) => r.employeeId === me.id).forEach((r) => items.push({
      id: 'rq_' + r.id, title: L('طلب — ' + HR.requestTypeName(r.type), 'Request — ' + HR.requestTypeName(r.type)),
      body: L(`الحالة: ${st(r.status)}`, `Status: ${st(r.status)}`),
      icon: 'clipboard', ts: r.createdAt || Date.now(), to: '#/requests',
    }));
    (DB.data.overtime || []).filter((o) => o.employeeId === me.id).forEach((o) => items.push({
      id: 'ot_' + o.id, title: L('أوفر تايم', 'Overtime'),
      body: L(`${o.hours} ساعة · ${st(o.status)}`, `${o.hours} hours · ${st(o.status)}`),
      icon: 'timer', ts: o.createdAt || Date.now(), to: '#/attendance',
    }));
    return items.sort((a, b) => b.ts - a.ts).map((x) => ({ ...x, read: seen.has(x.id) }));
  },
  toggleNotif() {
    const dr = $('#notif-drawer');
    const open = !dr.classList.contains('open');
    if (open) this.renderNotif();
    dr.classList.toggle('open', open);
    this.scrim(open);
  },
  renderNotif() {
    const canManage = Auth.canManage();
    const items = canManage ? DB.data.notifications : this.myNotifications();
    const colors = { plane: ['#EAF2FF', '#175CD3'], wallet: ['#F1EDFE', '#5925DC'], timer: ['#FFF5E6', '#B54708'], card: ['#E7F8EF', '#067647'], clock: ['#FEECEA', '#B42318'], info: ['#F2F4F7', '#475467'], clipboard: ['#F1EDFE', '#5925DC'] };
    $('#notif-drawer').innerHTML = `
      <div class="drawer-head">
        <h3>${L('الإشعارات', 'Notifications')}</h3>
        <div class="row" style="gap:6px">
          <button class="btn btn-xs btn-soft" data-action="mark-all-read">${L('تحديد الكل كمقروء', 'Mark all read')}</button>
          <button class="icon-btn" style="width:32px;height:32px" data-action="toggle-notifications">${icon('x')}</button>
        </div>
      </div>
      <div class="drawer-body">
        ${items.length ? items.map((n) => {
          const c = colors[n.icon] || ['#F2F4F7', '#475467'];
          return `<button class="notif ${n.read ? '' : 'unread'}" data-go="${n.to}" ${n.id ? `data-nid="${n.id}"` : ''} style="width:100%;text-align:start">
            <span class="n-ico" style="background:${c[0]};color:${c[1]}">${icon(n.icon)}</span>
            <span class="n-body"><strong>${esc(n.title)}</strong><span>${esc(n.body)}</span><div class="n-time">${relTime(n.ts)}</div></span>
          </button>`;
        }).join('') : `<div class="empty">${L('لا توجد إشعارات', 'No notifications')}</div>`}
      </div>`;
    $$('#notif-drawer [data-go]').forEach((b) => b.addEventListener('click', () => {
      if (!canManage && b.dataset.nid) {
        const seen = this.notifSeen(); seen.add(b.dataset.nid); this.notifSeenSave(seen); this.updateNotifBadge();
      }
      this.go(b.dataset.go); this.closeOverlays();
    }));
  },
  markAllRead() {
    if (Auth.canManage()) {
      DB.data.notifications.forEach((n) => (n.read = true));
      DB.save();
    } else {
      const seen = this.notifSeen();
      this.myNotifications().forEach((n) => seen.add(n.id));
      this.notifSeenSave(seen);
    }
    this.updateNotifBadge(); this.renderNotif(); this.buildNav();
    toast(L('تم تحديد كل الإشعارات كمقروءة', 'All notifications marked as read'));
  },
  updateNotifBadge() {
    const unread = Auth.canManage()
      ? DB.data.notifications.filter((n) => !n.read).length
      : this.myNotifications().filter((n) => !n.read).length;
    const dot = $('#notif-dot');
    if (dot) dot.style.display = unread ? 'block' : 'none';
  },

  /* ------------------------------- palette ------------------------------ */
  openPalette() {
    const p = $('#palette');
    p.classList.add('open');
    p.setAttribute('aria-hidden', 'false');
    p.innerHTML = `
      <div class="p-overlay" data-action="close-search"></div>
      <div class="palette-box">
        <div class="palette-input">${icon('search')}<input id="p-input" placeholder="${L('ابحث عن موظف، صفحة، أو إجراء…', 'Search employees, pages, or actions…')}" autocomplete="off" /><kbd style="font-size:10px;color:var(--soft)">ESC</kbd></div>
        <div class="palette-results" id="p-results"></div>
      </div>`;
    const input = $('#p-input');
    input.addEventListener('input', () => this.searchPalette(input.value));
    input.focus();
    this.searchPalette('');
  },
  closePalette() {
    const p = $('#palette');
    if (!p) return;
    p.classList.remove('open');
    p.setAttribute('aria-hidden', 'true');
    p.innerHTML = '';
  },
  palIndex: 0,
  palItems: [],
  searchPalette(q) {
    q = (q || '').trim();
    const canManage = Auth.canManage();
    const me = Auth.employee();
    const items = [];
    NAV.flatMap((g) => g.items).filter((it) => canManage || !HR_ONLY_ROUTES.includes(it.id)).forEach((it) => {
      const lbl = I18n.isEn() ? it.labelEn : it.label;
      if (!q || lbl.toLowerCase().includes(q.toLowerCase())) items.push({ label: lbl, kind: L('صفحة', 'Page'), icon: it.icon, go: '#/' + it.id });
    });
    // Only administrators can search the employee directory; others search themselves only.
    if (canManage) {
      DB.data.employees.forEach((e) => {
        if (items.length > 24) return;
        if (!q || e.name.includes(q) || e.jobTitle.toLowerCase().includes(q.toLowerCase()) || e.code.includes(q)) {
          items.push({ label: e.name + ' — ' + e.jobTitle, kind: L('موظف', 'Employee'), icon: 'users', go: '#/employees/' + e.id });
        }
      });
    } else if (me && (!q || me.name.includes(q) || me.code.includes(q))) {
      items.push({ label: me.name + ' — ' + me.jobTitle, kind: L('ملفي', 'My profile'), icon: 'users', go: '#/employees/' + me.id });
    }
    this.palItems = items.slice(0, 12);
    this.palIndex = 0;
    $('#p-results').innerHTML = this.palItems.length ? this.palItems.map((it, i) => `
        <button class="p-item ${i === 0 ? 'sel' : ''}" data-i="${i}">${icon(it.icon)}<span>${esc(it.label)}</span><span class="p-kind">${it.kind}</span></button>`).join('')
      : `<div class="p-empty">${L('لا توجد نتائج مطابقة', 'No matching results')}</div>`;
    $$('#p-results .p-item').forEach((b) => b.addEventListener('click', () => { this.go(this.palItems[+b.dataset.i].go); this.closePalette(); }));
  },
  movePalette(dir) {
    if (!this.palItems.length) return;
    this.palIndex = (this.palIndex + dir + this.palItems.length) % this.palItems.length;
    $$('#p-results .p-item').forEach((b, i) => b.classList.toggle('sel', i === this.palIndex));
  },
  pickPalette() {
    const it = this.palItems[this.palIndex];
    if (it) { this.go(it.go); this.closePalette(); }
  },
};

/* --------------------------- shared page helpers -------------------------- */
function pageHead(title, sub, actions = '') {
  return `<div class="page-head">
    <div><h1>${esc(title)}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    <div class="head-actions">${actions}</div>
  </div>`;
}
function kpiCard({ label, value, unit, icon: ic, color, bg, delta, deltaLabel, link, spark, go }) {
  return `<div class="kpi">
    <div class="kpi-top">
      <span class="kpi-ico" style="background:${bg};color:${color}">${icon(ic)}</span>
      ${delta != null ? deltaPill(delta) : ''}
    </div>
    <div class="kpi-label">${esc(label)}</div>
    <div class="kpi-value">${value}${unit ? `<small>${unit}</small>` : ''}</div>
    <div class="kpi-foot">
      <span class="tiny muted">${esc(deltaLabel || '')}</span>
      ${spark ? Chart.spark(spark, { color }) : (link ? `<a class="kpi-link" href="${go || '#'}">${link} ←</a>` : '')}
    </div>
  </div>`;
}

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
