/* ==========================================================================
   SmartHR — Core: utils, store, domain logic, UI primitives
   ========================================================================== */
'use strict';

/* ---------------------------- dev error banner --------------------------- */
(function () {
  const show = (msg) => {
    if (window.__dshErrShown === msg) return;
    window.__dshErrShown = msg;
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;inset-inline:0;bottom:0;z-index:9999;background:#B42318;color:#fff;font:600 12px/1.5 monospace;padding:10px 14px;white-space:pre-wrap';
    b.textContent = 'JS ERROR: ' + msg;
    document.body.appendChild(b);
  };
  window.addEventListener('error', (e) => show(e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno));
  window.addEventListener('unhandledrejection', (e) => show('Promise: ' + (e.reason?.message || e.reason)));
})();

/* ------------------------------- DOM utils ------------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

/* --------------------------------- i18n ---------------------------------- */
const LANG_KEY = 'smarthr.lang';
const I18n = {
  lang: 'ar',
  load() { try { const v = localStorage.getItem(LANG_KEY); if (v === 'ar' || v === 'en') this.lang = v; } catch (e) {} },
  save() { try { localStorage.setItem(LANG_KEY, this.lang); } catch (e) {} },
  isEn() { return this.lang === 'en'; },
  set(lang) { this.lang = lang === 'en' ? 'en' : 'ar'; this.save(); this.apply(); },
  toggle() { this.set(this.isEn() ? 'ar' : 'en'); },
  apply() {
    const en = this.isEn();
    document.documentElement.setAttribute('lang', en ? 'en' : 'ar');
    document.documentElement.setAttribute('dir', en ? 'ltr' : 'rtl');
  },
};
function L(ar, en) { return I18n.lang === 'en' ? en : ar; }

/* page registry — declared first so every page script can attach to it */
var Pages = {};

/* --------------------------------- Icons --------------------------------- */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/>',
  plane: '<path d="M10.2 13.8 3.5 7.1a1 1 0 0 1 .3-1.6l1.3-.6a1 1 0 0 1 1 .2l6.2 4.3 4-4a2.6 2.6 0 1 1 3.7 3.7l-4 4 4.3 6.2a1 1 0 0 1 .2 1l-.6 1.3a1 1 0 0 1-1.6.3l-6.7-6.7"/>',
  wallet: '<path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h16v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7"/><circle cx="17" cy="14" r="1.2"/>',
  briefcase: '<rect x="2.5" y="7" width="19" height="13.5" rx="2.5"/><path d="M9 7V5.5A2.5 2.5 0 0 1 11.5 3h1A2.5 2.5 0 0 1 15 5.5V7M2.5 12.5h19"/>',
  chart: '<path d="M3 20h18"/><rect x="5" y="11" width="3.4" height="6" rx="1.2"/><rect x="10.3" y="7" width="3.4" height="10" rx="1.2"/><rect x="15.6" y="4" width="3.4" height="13" rx="1.2"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 8.9 4.6h.1A1.7 1.7 0 0 0 10 3.05V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 8.9v.1a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 21h14"/>',
  filter: '<path d="M4 5h16l-6 7.5V20l-4-2v-5.5Z"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronLeft: '<path d="m14 6-6 6 6 6"/>',
  chevronRight: '<path d="m10 6 6 6-6 6"/>',
  check: '<path d="M4 12.5 9 17.5 20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m14.5 6.5 3 3"/>',
  trash: '<path d="M4 7h16M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M6 7l1 13h10l1-13"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  logout: '<path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  building: '<rect x="4" y="3" width="12" height="18" rx="2"/><path d="M16 9h3a1.5 1.5 0 0 1 1.5 1.5V21H16"/><path d="M8 7h4M8 11h4M8 15h4"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.5 3 7.6 7 9.5 4-1.9 7-5 7-9.5V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  userPlus: '<path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  play: '<path d="M7 4.5v15l13-7.5-13-7.5Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  phone: '<path d="M6.5 3h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5L16 12l4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 6.2 2 2 0 0 1 6 4Z"/>',
  pin: '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17.2v.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.2"/>',
  sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6L15.5 18.5l2.6-.9L19 15Z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  printer: '<path d="M7 8V3h10v5"/><rect x="3.5" y="8" width="17" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-.9 5"/><path d="M20 4v7h-7"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7Z"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2.5"/><path d="M9 4.5V3.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5v1M9 10h6M9 14h6M9 18h4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z"/><path d="M9 21v-7h6v7"/>',
  coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17"/>',
  zap: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-2.5 5 2.5-1.5-7"/>',
  trending: '<path d="m3 17 6-6 4 4 7-8"/><path d="M15 7h5v5"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
  sitemap: '<rect x="9" y="2.5" width="6" height="5" rx="1.5"/><rect x="2.5" y="16.5" width="6" height="5" rx="1.5"/><rect x="15.5" y="16.5" width="6" height="5" rx="1.5"/><path d="M12 7.5v5M5.5 16.5v-2a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  graduation: '<path d="M22 9 12 4.5 2 9l10 4.5L22 9Z"/><path d="M6 11.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.8"/><path d="M22 9v5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  camera: '<path d="M4 8h3l1.5-2.2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.4"/>',
  scan: '<path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3"/><path d="M8 12h8"/>',
  logout: '<path d="M9 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/><path d="M15 8l4 4-4 4M19 12H9"/>',
  key: '<circle cx="8" cy="8" r="4.5"/><path d="m11.5 11.5 8 8M17 17l2-2M19.5 19.5l2-2"/>',
};
function icon(name, cls = '') {
  const p = ICONS[name];
  if (!p) return '';
  return `<svg class="${cls}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}

/* ------------------------------- Formatting ------------------------------ */
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const months = () => (I18n.isEn() ? MONTHS_EN : MONTHS_AR);
const days = () => (I18n.isEn() ? DAYS_EN : DAYS_AR);
const daysShort = () => (I18n.isEn() ? DAYS_SHORT_EN : DAYS_SHORT);

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayISO = () => iso(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const daysInMonth = (d = new Date()) => endOfMonth(d).getDate();
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000) + 1;
const isWeekend = (d) => [5, 6].includes(d.getDay());

const fmtNum = (n, dec = 0) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtMoney = (n, dec = 0) => '\u2066' + fmtNum(n, dec) + L(' ج.م', ' EGP') + '\u2069';
const fmtDate = (s) => { if (!s) return '—'; const d = s instanceof Date ? s : parseISO(s); return `${d.getDate()} ${months()[d.getMonth()]} ${d.getFullYear()}`; };
const fmtDateShort = (s) => { const d = s instanceof Date ? s : parseISO(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
const fmtTime = (mins) => {
  if (mins == null) return '—';
  const h = Math.floor(mins / 60) % 24, m = mins % 60;
  const am = h < 12;
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(m)} ${am ? L('ص', 'AM') : L('م', 'PM')}`;
};
const fmtHours = (mins) => { const h = Math.floor((mins || 0) / 60), m = (mins || 0) % 60; return m ? L(`${h}س ${m}د`, `${h}h ${m}m`) : L(`${h}س`, `${h}h`); };
const timeToMin = (t) => { if (!t) return null; const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const minToTime = (m) => `${pad(Math.floor((m % 1440) / 60))}:${pad(Math.round(m % 60))}`;
function relTime(ts) {
  const diff = Math.round((Date.now() - ts) / 60000);
  if (diff < 1) return L('الآن', 'just now');
  if (diff < 60) return L(`منذ ${diff} دقيقة`, `${diff} min ago`);
  const h = Math.round(diff / 60);
  if (h < 24) return L(`منذ ${h} ساعة`, `${h}h ago`);
  const d = Math.round(h / 24);
  if (d < 30) return L(`منذ ${d} يوم`, `${d}d ago`);
  return fmtDate(new Date(ts));
}

/* --------------------------------- Store --------------------------------- */
const DB_KEY = 'smarthr.db.v4';
const UI_KEY = 'smarthr.ui.v4';
const DB = {
  data: null,
  remote: false,      // true when served by the Node/SQLite backend
  _syncTimer: null,

  /** Local cache (used as offline fallback + instant paint). */
  _readLocal() {
    try { const raw = localStorage.getItem(DB_KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { return null; }
  },
  _cache() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); } catch (e) {}
  },

  /** Probe the backend when the page is served over http(s). */
  async _probe() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return false;
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });
      if (!r.ok) return false;
      this.remote = true;
      return true;
    } catch (e) { return false; }
  },

  async _pull() {
    const r = await fetch('/api/db', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).data;
  },

  async _push() {
    if (!this.remote) return;
    try {
      await fetch('/api/db', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: this.data }),
      });
    } catch (e) { console.warn('[SmartHR] تعذّر مزامنة البيانات مع الخادم:', e.message); }
  },

  /** Bootstrap: prefer server data, fall back to local cache, then seed. */
  async load() {
    const online = await this._probe();
    if (online) {
      try {
        let remoteData = await this._pull();
        if (remoteData && remoteData.employees) {
          this.data = remoteData;
        } else {
          // First run on server: migrate an existing local DB, else seed fresh.
          this.data = this._readLocal() || window.SEED();
          this.ensure();
          await this._push();
        }
      } catch (e) {
        console.warn('[SmartHR] تعذّر الاتصال بالخادم، سيتم استخدام البيانات المحلية.');
        this.data = this._readLocal();
      }
    } else {
      this.data = this._readLocal();
    }
    if (!this.data || !this.data.employees) this.data = window.SEED();
    this.ensure();
    this._cache();          // always keep a local copy for offline / fast reload
    return this.data;
  },

  ensure() {
    const d = this.data;
    d.schedule = d.schedule || {};
    d.payrollRuns = d.payrollRuns || {};
    d.attendanceOverrides = d.attendanceOverrides || {};
    d.notifications = d.notifications || [];
    d.policies = d.policies || {};
    const seed = () => (typeof window.SEED === 'function' ? window.SEED() : {});
    if (!d.assets || !d.assets.length) d.assets = (seed().assets || []);
    if (!d.trainings || !d.trainings.length) d.trainings = (seed().trainings || []);
    if (!d.accounts || !d.accounts.length) d.accounts = (seed().accounts || []);
    // The company manager is part of the base dataset and must exist in older stores too.
    const seedData = seed();
    const mgmtDept = (seedData.departments || []).find((x) => x.id === 'management');
    if (mgmtDept && !(d.departments || []).some((x) => x.id === 'management')) d.departments.push(mgmtDept);
    const ceo = (seedData.employees || []).find((e) => e.latin === 'khaled.abdelrahman');
    if (ceo && !(d.employees || []).some((e) => e.latin === 'khaled.abdelrahman')) d.employees.push(ceo);
    const mgrAcc = (seedData.accounts || []).find((a) => a.email === 'manager@smarthr.co');
    if (mgrAcc && !(d.accounts || []).some((a) => a.email === 'manager@smarthr.co')) d.accounts.push(mgrAcc);
    if (d.policies.geofenceRadius == null) d.policies.geofenceRadius = 300;
    // Branch coordinates used by GPS check-in (meters geofence).
    const coords = { main: [29.9603, 31.2569], giza: [30.0383, 31.2118], alex: [31.2156, 29.9553] };
    (d.branches || []).forEach((b) => {
      if (coords[b.id] && (b.lat == null || b.lng == null)) { b.lat = coords[b.id][0]; b.lng = coords[b.id][1]; }
    });
    // one-time brand migration (Fawry Business -> TechNova)
    if (d.company) {
      if (d.company.name === 'فوري بيزنس') d.company.name = 'TechNova';
      if (d.company.legal && String(d.company.legal).includes('فوري')) d.company.legal = 'TechNova Technology LLC';
    }
    (d.trainings || []).forEach((t) => {
      if (t.provider && String(t.provider).includes('فوري')) t.provider = 'TechNova Academy';
    });
  },

  /** Persist to local cache immediately; push to the server (debounced). */
  save() {
    this._cache();
    if (this.remote) {
      clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(() => this._push(), 350);
    }
  },

  reset() {
    try { localStorage.removeItem(DB_KEY); } catch (e) {}
    this.data = window.SEED();
    this.ensure();
    this.save();
  },
};
const UI = {
  state: { theme: 'light', sidebar: false },
  load() { try { Object.assign(this.state, JSON.parse(localStorage.getItem(UI_KEY) || '{}')); } catch (e) {} },
  save() { try { localStorage.setItem(UI_KEY, JSON.stringify(this.state)); } catch (e) {} },
};

/* --------------------------------- Domain -------------------------------- */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}
function rnd(str, min, max) { return min + Math.floor(hash(str) * (max - min + 1)); }

const AV_COLORS = [
  ['#FFF0E6', '#C2410C'], ['#E9F7F0', '#067647'], ['#E8F1FF', '#175CD3'], ['#FDEDF7', '#C11574'],
  ['#F1EDFE', '#5925DC'], ['#E6F8F5', '#0E9384'], ['#FFF5E6', '#B54708'], ['#EFF1F5', '#344054'],
];
function avStyle(name) {
  const i = Math.abs([...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0)) % AV_COLORS.length;
  return `--av:${AV_COLORS[i][0]};--av-ink:${AV_COLORS[i][1]}`;
}
function initials(name) {
  const parts = String(name).trim().split(/\s+/);
  return (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
}
function avatar(name, size = 36, extra = '') {
  return `<span class="avatar avatar-${size}" style="${avStyle(name)}${extra ? ';' + extra : ''}">${esc(initials(name))}</span>`;
}
function userCell(emp, sub) {
  if (!emp) return '<span class="muted">—</span>';
  return `<div class="user-cell">${avatar(emp.name, 32)}<div class="u-meta"><strong>${esc(emp.name)}</strong><small>${esc(sub ?? emp.jobTitle)}</small></div></div>`;
}

const NAME_EN = {
  dept: { dev: 'Development', design: 'Design', hr: 'Human Resources', sales: 'Sales', finance: 'Finance', marketing: 'Marketing', support: 'Technical Support', ops: 'Operations', management: 'Executive Management' },
  branch: { main: 'Head Office', giza: 'Giza Branch', alex: 'Alexandria Branch', remote: 'Remote Team' },
  shift: { morning: 'Morning Shift', evening: 'Evening Shift', night: 'Night Shift', flex: 'Flexible Shift' },
  leaveType: { annual: 'Annual leave', sick: 'Sick leave', casual: 'Casual leave', unpaid: 'Unpaid leave', maternity: 'Maternity leave' },
  requestType: { permission: 'Exit permit', loan: 'Loan', advance: 'Salary advance', letter: 'Reference letter', trip: 'Business trip' },
  stage: { applied: 'Applied', screening: 'Screening', interview: 'Interview', offer: 'Offer', hired: 'Hired' },
  marital: { 'أعزب': 'Single', 'متزوج': 'Married', 'متزوجة': 'Married', 'مطلق': 'Divorced', 'أرمل': 'Widowed' },
};

const HR = {
  db: () => DB.data,
  emp: (id) => DB.data.employees.find((e) => e.id === id),
  dept: (id) => DB.data.departments.find((d) => d.id === id),
  branch: (id) => DB.data.branches.find((b) => b.id === id),
  shift: (id) => DB.data.shifts.find((s) => s.id === id),
  deptName: (id) => (I18n.isEn() ? (NAME_EN.dept[id] || HR.dept(id)?.name) : HR.dept(id)?.name) || '—',
  branchName: (id) => (I18n.isEn() ? (NAME_EN.branch[id] || HR.branch(id)?.name) : HR.branch(id)?.name) || '—',
  shiftName: (id) => (I18n.isEn() ? (NAME_EN.shift[id] || HR.shift(id)?.name) : HR.shift(id)?.name) || '—',
  leaveTypeName: (id) => (I18n.isEn() ? (NAME_EN.leaveType[id] || DB.data.leaveTypes.find((t) => t.id === id)?.name) : DB.data.leaveTypes.find((t) => t.id === id)?.name) || id,
  requestTypeName: (id) => (I18n.isEn() ? (NAME_EN.requestType[id] || DB.data.requestTypes.find((t) => t.id === id)?.name) : DB.data.requestTypes.find((t) => t.id === id)?.name) || id,
  stageName: (id) => (I18n.isEn() ? (NAME_EN.stage[id] || DB.data.candStages.find((s) => s.id === id)?.name) : DB.data.candStages.find((s) => s.id === id)?.name) || id,
  maritalName: (m) => (I18n.isEn() ? (NAME_EN.marital[m] || m) : m) || '—',
  activeEmployees: () => DB.data.employees.filter((e) => e.status !== 'inactive'),

  /* ---- attendance engine (deterministic demo data + manual overrides) ---- */
  isHoliday(dateStr) { return DB.data.holidays.some((h) => h.date === dateStr); },
  refDay() {
    let d = new Date();
    let guard = 0;
    while ((isWeekend(d) || HR.isHoliday(iso(d))) && guard++ < 14) d = addDays(d, -1);
    return iso(d);
  },
  workday(dateStr) {
    const d = parseISO(dateStr);
    if (isWeekend(d)) return false;
    if (HR.isHoliday(dateStr)) return false;
    return true;
  },
  attendanceFor(empId, dateStr) {
    const key = empId + '|' + dateStr;
    const ov = DB.data.attendanceOverrides[key];
    if (ov) return ov;
    const emp = HR.emp(empId);
    if (!emp || emp.status === 'inactive') return { status: 'off' };
    if (dateStr < emp.joinDate) return { status: 'off' };
    const day = parseISO(dateStr);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    if (day > today) return { status: 'future' };
    if (!HR.workday(dateStr)) return { status: 'weekend' };
    const leave = DB.data.leaves.find((l) => l.employeeId === empId && l.status === 'approved' && dateStr >= l.from && dateStr <= l.to);
    if (leave) return { status: 'leave', note: leave.type };
    const r = hash(key);
    if (day.toDateString() === new Date().toDateString()) return { status: 'pending' };
    if (r < 0.045) return { status: 'absent' };
    const shift = HR.shift(emp.shiftId) || { start: '09:00', end: '17:00', grace: 10 };
    const start = timeToMin(shift.start);
    const lateRoll = hash(key + 'late');
    let inMin = start - rnd(key + 'in', 4, 22);
    let late = 0;
    if (lateRoll < (emp.lateRate ?? 0.16)) { const lateBy = rnd(key + 'lb', 6, 65); inMin = start + lateBy; late = lateBy; }
    const work = rnd(key + 'w', 470, 545);
    let outMin = inMin + work;
    let ot = 0;
    if (hash(key + 'ot') < (emp.otRate ?? 0.14)) { ot = rnd(key + 'oth', 1, 3) * 60; outMin += ot; }
    return {
      status: late > 0 ? 'late' : 'present',
      in: inMin, out: outMin, late, ot,
      minutes: work,
    };
  },
  setAttendance(empId, dateStr, patch) {
    const key = empId + '|' + dateStr;
    const base = HR.attendanceFor(empId, dateStr);
    DB.data.attendanceOverrides[key] = { ...base, ...patch };
    DB.save();
  },
  attendanceSummary(empId, from, to) {
    const out = { present: 0, late: 0, absent: 0, leave: 0, otMin: 0, lateMin: 0, workMin: 0, days: [] };
    let d = parseISO(from);
    const end = parseISO(to);
    while (d <= end) {
      const ds = iso(d);
      const rec = HR.attendanceFor(empId, ds);
      out.days.push({ date: ds, ...rec, dow: d.getDay() });
      if (rec.status === 'present') out.present++;
      else if (rec.status === 'late') { out.present++; out.late++; out.lateMin += rec.late || 0; }
      else if (rec.status === 'absent') out.absent++;
      else if (rec.status === 'leave') out.leave++;
      if (rec.status !== 'off' && rec.status !== 'future' && rec.status !== 'weekend') {
        out.otMin += rec.ot || 0; out.workMin += rec.minutes || 0;
      }
      d = addDays(d, 1);
    }
    return out;
  },
  todayStats(day) {
    const t = day || HR.refDay();
    const emps = HR.activeEmployees();
    const s = { present: 0, late: 0, absent: 0, leave: 0, pending: 0, total: emps.length, expected: 0 };
    emps.forEach((e) => {
      const r = HR.attendanceFor(e.id, t);
      if (r.status === 'present') s.present++;
      else if (r.status === 'late') { s.present++; s.late++; }
      else if (r.status === 'absent') s.absent++;
      else if (r.status === 'leave') s.leave++;
      else if (r.status === 'pending') s.pending++;
    });
    s.expected = s.present + s.absent;
    s.rate = s.expected ? Math.round(((s.present) / s.expected) * 100) : 0;
    return s;
  },
  pendingRequests() {
    const l = DB.data.leaves.filter((x) => x.status === 'pending').length;
    const r = DB.data.requests.filter((x) => x.status === 'pending').length;
    return l + r;
  },

  /* ---------------------------------- payroll ----------------------------- */
  payrollFor(emp, monthKey) {
    const [y, m] = monthKey.split('-').map(Number);
    const from = iso(new Date(y, m - 1, 1));
    const to = iso(new Date(y, m - 1, daysInMonth(new Date(y, m - 1, 1))));
    const sum = HR.attendanceSummary(emp.id, from, to);
    const basic = emp.basic;
    const allowances = (emp.allowances.housing || 0) + (emp.allowances.transport || 0) + (emp.allowances.food || 0) + (emp.allowances.other || 0);
    const dailyRate = basic / 30;
    const hourly = basic / (30 * 8);
    const otPay = Math.round((sum.otMin / 60) * hourly * 1.5);
    const absenceDed = Math.round(sum.absent * dailyRate);
    const lateDed = Math.round((sum.lateMin / 60) * hourly * 0.5);
    const gross = basic + allowances + otPay;
    const insBase = Math.min(basic + (emp.allowances.housing || 0), 12000);
    const insurance = Math.round(insBase * 0.11);
    const taxable = Math.max(0, gross - insurance - 0);
    const tax = Math.round(monthlyTax(taxable));
    const otherDed = (emp.deductions || []).reduce((a, d) => a + d.amount, 0);
    const net = Math.max(0, gross - absenceDed - lateDed - insurance - tax - otherDed);
    return { basic, allowances, otPay, otHours: +(sum.otMin / 60).toFixed(1), absenceDed, lateDed, insurance, tax, otherDed, gross, net, presentDays: sum.present, absentDays: sum.absent, lateMin: sum.lateMin, workDays: sum.present + sum.absent };
  },
};

function monthlyTax(taxable) {
  const brackets = [
    [3333, 0], [4583, 0.10], [5833, 0.15], [16666, 0.20], [33333, 0.225], [Infinity, 0.25],
  ];
  let tax = 0, prev = 0;
  for (const [cap, rate] of brackets) {
    if (taxable > prev) { tax += (Math.min(taxable, cap) - prev) * rate; prev = cap; }
    else break;
  }
  return tax;
}

/* ---------------------------------- UI ----------------------------------- */
function toast(msg, type = 'success') {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `${icon(type === 'error' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, 2800);
}

let modalCleanup = null;
function openModal({ title, sub, body, foot, size = '', onMount, onClose }) {
  modalCleanup = typeof onClose === 'function' ? onClose : null;
  const root = $('#modal-root');
  root.innerHTML = `
    <div class="modal-overlay" data-action="close-modal"></div>
    <div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title || '')}">
      <div class="modal-head">
        <div><h3>${esc(title || '')}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
        <button class="modal-close" data-action="close-modal" aria-label="${L('إغلاق', 'Close')}">${icon('x')}</button>
      </div>
      <div class="modal-body">${body || ''}</div>
      ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
    </div>`;
  root.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (onMount) setTimeout(() => onMount(root), 0);
  const first = root.querySelector('input,select,textarea');
  if (first && window.innerWidth > 720) setTimeout(() => first.focus(), 60);
}
function closeModal() {
  const root = $('#modal-root');
  if (modalCleanup) { try { modalCleanup(); } catch (e) {} modalCleanup = null; }
  root.classList.remove('open');
  root.innerHTML = '';
  document.body.style.overflow = '';
}
function confirmDialog({ title, message, confirmText, danger = true, onConfirm }) {
  openModal({
    title, size: 'narrow',
    body: `<p class="small" style="color:var(--body)">${esc(message)}</p>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cfm-ok">${esc(confirmText || L('تأكيد', 'Confirm'))}</button>`,
    onMount: (root) => { root.querySelector('#cfm-ok').onclick = () => { closeModal(); onConfirm && onConfirm(); }; },
  });
}

function downloadCSV(filename, rows) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast(L('تم تصدير الملف بنجاح', 'File exported successfully'));
}

function statusMeta(status) {
  return {
    active: [L('نشط', 'Active'), 'green'], onleave: [L('في إجازة', 'On leave'), 'blue'], inactive: [L('موقوف', 'Suspended'), 'navy'],
    present: [L('حاضر', 'Present'), 'green'], late: [L('متأخر', 'Late'), 'amber'], absent: [L('غائب', 'Absent'), 'red'],
    leave: [L('إجازة', 'Leave'), 'blue'], weekend: [L('راحة', 'Weekend'), 'navy'], off: ['—', 'navy'], future: ['—', 'navy'], pending: [L('قيد المراجعة', 'Pending'), 'amber'],
    approved: [L('معتمد', 'Approved'), 'green'], rejected: [L('مرفوض', 'Rejected'), 'red'], paid: [L('مدفوع', 'Paid'), 'green'], open: [L('مفتوح', 'Open'), 'blue'],
    closed: [L('مغلق', 'Closed'), 'navy'], draft: [L('مسودة', 'Draft'), 'navy'], done: [L('مكتمل', 'Done'), 'green'], inprogress: [L('جاري', 'In progress'), 'amber'],
  }[status] || [status, 'navy'];
}
function badge(text, tone = 'navy', plain = false) {
  return `<span class="badge ${tone} ${plain ? 'plain' : ''}">${esc(text)}</span>`;
}
function statusBadge(status) { const [t, tone] = statusMeta(status); return badge(t, tone); }

function deltaPill(v, suffix = '%') {
  if (!v) return `<span class="delta flat">0${suffix}</span>`;
  const up = v > 0;
  return `<span class="delta ${up ? 'up' : 'down'}">${icon(up ? 'arrowUp' : 'arrowDown')}${Math.abs(v)}${suffix}</span>`;
}

function pager(total, page, per, action = 'page') {
  const pages = Math.max(1, Math.ceil(total / per));
  let html = '';
  const mk = (p, label, dis, act = true) => `<button ${act ? `data-action="${action}" data-page="${p}"` : ''} ${dis ? 'disabled' : ''} class="${p === page ? 'active' : ''}">${label}</button>`;
  html += mk(page - 1, icon('chevronRight'), page <= 1);
  const around = 1;
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= around) html += mk(p, p, false);
    else if (Math.abs(p - page) === around + 1) html += `<span class="soft" style="padding:0 2px">…</span>`;
  }
  html += mk(page + 1, icon('chevronLeft'), page >= pages);
  return `<div class="table-footer"><span>${L(`${fmtNum(total)} سجل · صفحة ${page} من ${pages}`, `${fmtNum(total)} records · page ${page} of ${pages}`)}</span><div class="pager">${html}</div></div>`;
}

/* ------------------------------ CSV / exports ----------------------------- */
function exportTable(filename, headers, rows) {
  downloadCSV(filename, [headers, ...rows]);
}
