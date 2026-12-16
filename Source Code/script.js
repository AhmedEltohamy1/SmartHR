/* ==========================================================================
   SmartHR — consolidated application script
   Build order: 22 source files, concatenated in dependency order.
   ========================================================================== */

/* ============================== js/core.js ============================== */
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

/* ============================== js/charts.js ============================== */
/* ==========================================================================
   SmartHR — Lightweight SVG charts (no dependencies)
   ========================================================================== */
'use strict';

const Chart = {
  /* Donut with center label */
  donut(data, { size = 190, thickness = 22, center, sub, gap = 2.2 } = {}) {
    const total = data.reduce((a, d) => a + d.value, 0) || 1;
    const r = size / 2 - thickness / 2;
    const c = size / 2;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const segs = data.map((d) => {
      const frac = d.value / total;
      const len = Math.max(0, frac * circ - gap);
      const s = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${thickness}"
        stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" stroke-linecap="round"
        transform="rotate(-90 ${c} ${c})"><title>${esc(d.label)}: ${d.value}</title></circle>`;
      offset += frac * circ;
      return s;
    }).join('');
    return `<div class="donut-wrap" style="width:${size}px;max-width:100%">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img">
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line-2)" stroke-width="${thickness}"/>
        ${segs}
      </svg>
      ${center != null ? `<div class="donut-center"><strong>${center}</strong><span>${esc(sub || '')}</span></div>` : ''}
    </div>`;
  },

  /* Horizontal bars with labels on the right (RTL) */
  barsH(items, { max, height = 9, gap = 13, showValue = true } = {}) {
    const m = max || Math.max(...items.map((i) => i.value), 1);
    const rows = items.map((it) => {
      const w = Math.max(2, (it.value / m) * 100);
      return `<div style="margin-bottom:${gap}px">
        <div class="bar-row">
          <span class="bar-label">${esc(it.label)}</span>
          ${showValue ? `<span class="bar-val">${fmtNum(it.value)}</span>` : ''}
        </div>
        <div class="progress" style="height:${height}px">
          <span style="width:${w}%;background:${it.color || 'var(--brand)'}"></span>
        </div>
      </div>`;
    }).join('');
    return `<div class="chart" style="width:100%">${rows}</div>`;
  },

  /* Vertical bars */
  barsV(labels, values, { height = 160, color = 'var(--brand)', color2 = null, suffix = '', showGrid = true } = {}) {
    const w = Math.max(280, labels.length * 46);
    const max = Math.max(...values, 1) * 1.15;
    const pad = 26, top = 14;
    const bw = (w - pad * 2) / labels.length;
    const grid = [0, .25, .5, .75, 1].map((f) => {
      const y = top + (height - top - 22) * (1 - f);
      return `${showGrid ? `<line class="grid-line" x1="${pad}" x2="${w - pad}" y1="${y}" y2="${y}"/>` : ''}`;
    }).join('');
    const bars = values.map((v, i) => {
      const h = Math.max(2, ((height - top - 22) * v) / max);
      const x = pad + i * bw + bw * 0.22;
      const y = height - 22 - h;
      return `<rect x="${x}" y="${y}" width="${bw * 0.56}" height="${h}" rx="5" fill="${color2 && i === values.length - 1 ? color2 : color}">
        <title>${esc(labels[i])}: ${fmtNum(v)}${suffix}</title></rect>
        <text class="c-label" x="${x + bw * 0.28}" y="${height - 6}" text-anchor="middle">${esc(labels[i])}</text>`;
    }).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" style="width:100%;height:${height}px">${grid}${bars}</svg>`;
  },

  /* Multi-series line / area chart */
  lines(labels, series, { height = 200, smooth = true, area = true, suffix = '' } = {}) {
    const w = Math.max(320, labels.length * 54);
    const padL = 8, padR = 8, padT = 14, padB = 26;
    const all = series.flatMap((s) => s.values);
    let max = Math.max(...all, 1) * 1.06;
    let min = Math.min(...all, 0);
    if (max - min < max * 0.18) min = Math.max(0, min - max * 0.12);
    max *= 1.02;
    const innerH = height - padT - padB;
    const stepX = labels.length > 1 ? (w - padL - padR) / (labels.length - 1) : 0;
    const pts = (vals) => vals.map((v, i) => [padL + i * stepX, padT + innerH - ((v - min) / (max - min || 1)) * innerH]);
    const path = (p) => {
      if (!smooth) return p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
      let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1], [x1, y1] = p[i];
        const cx = (x0 + x1) / 2;
        d += ` C${cx.toFixed(1)},${y0.toFixed(1)} ${cx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
      }
      return d;
    };
    const grid = [0, .5, 1].map((f) => {
      const y = padT + innerH * f;
      return `<line class="grid-line" x1="0" x2="${w}" y1="${y}" y2="${y}"/>`;
    }).join('');
    const areas = area ? series.map((s) => {
      const p = pts(s.values);
      return `<path d="${path(p)} L${p[p.length - 1][0].toFixed(1)},${padT + innerH} L${p[0][0].toFixed(1)},${padT + innerH} Z" fill="${s.color}" opacity=".08"/>`;
    }).join('') : '';
    const lines = series.map((s) => {
      const p = pts(s.values);
      return `<path d="${path(p)}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        ${p.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="var(--card)" stroke="${s.color}" stroke-width="2"><title>${esc(labels[i])}: ${fmtNum(s.values[i])}${suffix}</title></circle>`).join('')}`;
    }).join('');
    const xlab = labels.map((l, i) => `<text class="c-label" x="${(padL + i * stepX).toFixed(1)}" y="${height - 7}" text-anchor="middle">${esc(l)}</text>`).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" style="width:100%;height:${height}px">${grid}${areas}${lines}${xlab}</svg>`;
  },

  /* Stacked horizontal bar (single row) */
  stacked(segments, { height = 26, radius = 8 } = {}) {
    const total = segments.reduce((a, s) => a + s.value, 0) || 1;
    return `<div style="display:flex;height:${height}px;border-radius:${radius}px;overflow:hidden;background:var(--line-2)">
      ${segments.map((s) => `<div style="width:${(s.value / total) * 100}%;background:${s.color}" title="${esc(s.label)}: ${fmtNum(s.value)}"></div>`).join('')}
    </div>`;
  },

  /* Circular progress ring */
  ring(percent, { size = 76, stroke = 8, color = 'var(--brand)', label = '', sub = '' } = {}) {
    const r = (size - stroke) / 2, c = size / 2, circ = 2 * Math.PI * r;
    const len = (Math.min(100, percent) / 100) * circ;
    return `<div style="position:relative;display:inline-grid;place-items:center;width:${size}px;height:${size}px">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line-2)" stroke-width="${stroke}"/>
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
          stroke-dasharray="${len} ${circ - len}" transform="rotate(-90 ${c} ${c})"/>
      </svg>
      <div style="position:absolute;text-align:center;line-height:1.15">
        <strong style="display:block;font-size:${size / 4.4}px;color:var(--ink);font-weight:800">${label || percent + '%'}</strong>
        ${sub ? `<span style="font-size:9px;color:var(--muted)">${esc(sub)}</span>` : ''}
      </div>
    </div>`;
  },

  /* Tiny spark bars for KPI cards */
  spark(values, { color = 'var(--brand)', height = 26, width = 58 } = {}) {
    const max = Math.max(...values, 1);
    const bw = width / values.length;
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">
      ${values.map((v, i) => {
        const h = Math.max(3, (v / max) * height);
        return `<rect x="${(i * bw + 1).toFixed(1)}" y="${(height - h).toFixed(1)}" width="${(bw - 2.4).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${color}" opacity="${0.35 + (i / values.length) * 0.65}"/>`;
      }).join('')}
    </svg>`;
  },

  /* Heat map: rows = weeks x days */
  heat(values, { rows = 5, cols = 7, cell = 14, gap = 3 } = {}) {
    const w = cols * (cell + gap), h = rows * (cell + gap);
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px" class="chart">
      ${values.map((v, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const op = 0.12 + v * 0.88;
        return `<rect x="${c * (cell + gap)}" y="${r * (cell + gap)}" width="${cell}" height="${cell}" rx="4" fill="var(--brand)" opacity="${op.toFixed(2)}"><title>${v}</title></rect>`;
      }).join('')}
    </svg>`;
  },
};

/* ============================== js/data.js ============================== */
/* ==========================================================================
   SmartHR — Demo dataset (seeded once into localStorage)
   ========================================================================== */
'use strict';

const DEPARTMENTS = [
  { id: 'dev', name: 'التطوير', color: '#F26B21' },
  { id: 'design', name: 'التصميم', color: '#7A5AF8' },
  { id: 'hr', name: 'الموارد البشرية', color: '#12B76A' },
  { id: 'sales', name: 'المبيعات', color: '#2E90FA' },
  { id: 'finance', name: 'المالية', color: '#15B79E' },
  { id: 'marketing', name: 'التسويق', color: '#EE46BC' },
  { id: 'support', name: 'الدعم الفني', color: '#F79009' },
  { id: 'ops', name: 'التشغيل', color: '#667085' },
  { id: 'management', name: 'الإدارة العليا', color: '#101828' },
];

const BRANCHES = [
  { id: 'main', name: 'المقر الرئيسي', city: 'المعادي، القاهرة', address: 'برج النيل، شارع 90، المعادي', phone: '02 2525 8080', lat: 29.9603, lng: 31.2569, managerId: null },
  { id: 'giza', name: 'فرع الجيزة', city: 'الدقي، الجيزة', address: 'شارع التحرير، الدقي', phone: '02 3336 4141', lat: 30.0383, lng: 31.2118, managerId: null },
  { id: 'alex', name: 'فرع الإسكندرية', city: 'سموحة، الإسكندرية', address: 'برج سموحة بلازا، الدور 5', phone: '03 4242 9090', lat: 31.2156, lng: 29.9553, managerId: null },
  { id: 'remote', name: 'فريق أونلاين', city: 'عن بُعد', address: 'فريق يعمل من المنزل', phone: '—', lat: null, lng: null, managerId: null },
];

const SHIFTS = [
  { id: 'morning', name: 'الوردية الصباحية', start: '09:00', end: '17:00', grace: 10, color: '#F26B21' },
  { id: 'evening', name: 'الوردية المسائية', start: '14:00', end: '22:00', grace: 10, color: '#7A5AF8' },
  { id: 'night', name: 'الوردية الليلية', start: '22:00', end: '06:00', grace: 15, color: '#2E90FA' },
  { id: 'flex', name: 'دوام مرن', start: '10:00', end: '18:00', grace: 30, color: '#12B76A' },
];

const LEAVE_TYPES = [
  { id: 'annual', name: 'إجازة سنوية', color: '#12B76A', paid: true, defaultDays: 21 },
  { id: 'sick', name: 'إجازة مرضية', color: '#2E90FA', paid: true, defaultDays: 14 },
  { id: 'casual', name: 'إجازة عارضة', color: '#F79009', paid: true, defaultDays: 7 },
  { id: 'unpaid', name: 'إجازة بدون راتب', color: '#667085', paid: false, defaultDays: 0 },
  { id: 'maternity', name: 'إجازة وضع', color: '#EE46BC', paid: true, defaultDays: 90 },
];

const REQUEST_TYPES = [
  { id: 'permission', name: 'إذن خروج', icon: 'clock', color: '#F79009' },
  { id: 'loan', name: 'سلفة', icon: 'wallet', color: '#2E90FA' },
  { id: 'advance', name: 'سحب من الراتب', icon: 'card', color: '#7A5AF8' },
  { id: 'letter', name: 'خطاب تعريف', icon: 'file', color: '#12B76A' },
  { id: 'trip', name: 'مهمة عمل', icon: 'pin', color: '#EE46BC' },
];

const CAND_STAGES = [
  { id: 'applied', name: 'تم التقديم', color: '#667085' },
  { id: 'screening', name: 'فرز', color: '#2E90FA' },
  { id: 'interview', name: 'مقابلة', color: '#F79009' },
  { id: 'offer', name: 'عرض عمل', color: '#7A5AF8' },
  { id: 'hired', name: 'تم التعيين', color: '#12B76A' },
];

/* name, latin, job, dept, branch, shift, type, status, join, basic, gender */
const EMP_ROWS = [
  ['منة الله ياسر', 'menna.yasser', 'مديرة الموارد البشرية', 'hr', 'main', 'morning', 'full', 'active', '2019-03-04', 32000, 'f'],
  ['أحمد سيد عبد الله', 'ahmed.sayed', 'Senior Frontend Developer', 'dev', 'main', 'flex', 'full', 'active', '2020-08-16', 26000, 'm'],
  ['محمود حسن علي', 'mahmoud.hassan', 'Backend Developer', 'dev', 'main', 'morning', 'full', 'active', '2021-01-10', 22000, 'm'],
  ['مصطفى كمال', 'mostafa.kamal', 'UI/UX Designer', 'design', 'main', 'flex', 'full', 'active', '2021-06-01', 19000, 'm'],
  ['سارة أحمد فؤاد', 'sara.ahmed', 'HR Specialist', 'hr', 'main', 'morning', 'full', 'active', '2022-02-20', 14000, 'f'],
  ['كريم فؤاد', 'karim.fouad', 'Sales Executive', 'sales', 'giza', 'morning', 'full', 'active', '2022-04-11', 15000, 'm'],
  ['عمر خالد', 'omar.khaled', 'Accountant', 'finance', 'main', 'morning', 'full', 'active', '2020-11-02', 17000, 'm'],
  ['ياسمين عادل', 'yasmin.adel', 'Marketing Specialist', 'marketing', 'main', 'flex', 'full', 'active', '2023-01-15', 15000, 'f'],
  ['طارق منير', 'tarek.mounir', 'Operations Manager', 'ops', 'main', 'morning', 'full', 'active', '2019-09-08', 28000, 'm'],
  ['هشام صلاح', 'hisham.salah', 'Customer Support Agent', 'support', 'alex', 'evening', 'full', 'active', '2023-05-07', 11000, 'm'],
  ['دينا وليد', 'dina.walid', 'Payroll Specialist', 'hr', 'main', 'morning', 'full', 'active', '2021-10-19', 16000, 'f'],
  ['يوسف عمرو', 'youssef.amr', 'Product Manager', 'dev', 'main', 'flex', 'full', 'active', '2020-02-23', 30000, 'm'],
  ['نهى سمير', 'noha.samir', 'Recruiter', 'hr', 'main', 'morning', 'full', 'active', '2023-08-13', 13000, 'f'],
  ['زياد شريف', 'ziad.sherif', 'DevOps Engineer', 'dev', 'remote', 'flex', 'full', 'active', '2021-12-05', 27000, 'm'],
  ['مي عبد الرحمن', 'mai.abdelrahman', 'Graphic Designer', 'design', 'main', 'flex', 'part', 'active', '2023-03-27', 9000, 'f'],
  ['حسام الدين محمد', 'hossam.mohamed', 'Sales Manager', 'sales', 'main', 'morning', 'full', 'active', '2019-07-14', 24000, 'm'],
  ['رنا طارق', 'rana.tarek', 'Content Creator', 'marketing', 'remote', 'flex', 'full', 'active', '2026-02-09', 12000, 'f'],
  ['علياء محمود', 'alia.mahmoud', 'Finance Manager', 'finance', 'main', 'morning', 'full', 'active', '2018-05-21', 26000, 'f'],
  ['نورهان علاء', 'nourhan.alaa', 'Customer Support Agent', 'support', 'giza', 'evening', 'full', 'active', '2026-05-18', 10500, 'f'],
  ['شادي نبيل', 'shady.nabil', 'Operations Specialist', 'ops', 'alex', 'morning', 'full', 'active', '2022-09-18', 12000, 'm'],
  ['فاطمة الزهراء سامي', 'fatma.samy', 'Compliance Officer', 'finance', 'main', 'morning', 'full', 'active', '2021-04-06', 18000, 'f'],
  ['عمرو سامي', 'amr.samy', 'Mobile Developer', 'dev', 'main', 'morning', 'full', 'active', '2022-11-27', 24000, 'm'],
  ['سلمى أنور', 'salma.anwar', 'Talent Acquisition', 'hr', 'main', 'flex', 'full', 'onleave', '2026-09-07', 13000, 'f'],
  ['محمد إبراهيم', 'mohamed.ibrahim', 'QA Engineer', 'dev', 'giza', 'morning', 'full', 'active', '2021-08-30', 18000, 'm'],
  ['هبة الله سامي', 'heba.samy', 'Office Manager', 'ops', 'main', 'morning', 'full', 'active', '2020-10-12', 10000, 'f'],
  ['علي حسن', 'ali.hassan', 'Admin & Logistics', 'ops', 'main', 'morning', 'contract', 'active', '2023-11-01', 8000, 'm'],
  ['خالد عبد الرحمن', 'khaled.abdelrahman', 'المدير التنفيذي', 'management', 'main', 'morning', 'full', 'active', '2017-01-15', 60000, 'm'],
];

const MANAGERS = {
  hr: 'emp_1', dev: 'emp_12', design: 'emp_4', sales: 'emp_16', finance: 'emp_18',
  marketing: 'emp_8', support: 'emp_9', ops: 'emp_9',
};

function SEED() {
  const today = new Date();
  const ref = (() => { let d = new Date(today); while ([5, 6].includes(d.getDay())) d = addDays(d, -1); return d; })();
  const refISO = iso(ref);

  const employees = EMP_ROWS.map((r, i) => {
    const [name, latin, jobTitle, dept, branch, shift, type, status, join, basic, gender] = r;
    const n = i + 1;
    const id = 'emp_' + n;
    const phone = '01' + rnd(latin + 'ph', 0, 2) + rnd(latin + 'p', 10000000, 99999999);
    return {
      id,
      code: 'EMP-' + String(1000 + n),
      name, latin, jobTitle,
      deptId: dept, branchId: branch, shiftId: shift,
      type, status, joinDate: join,
      basic,
      allowances: {
        housing: Math.round(basic * 0.12 / 50) * 50,
        transport: type === 'remote' ? 0 : 800,
        food: 600,
        other: jobTitle.includes('Manager') || jobTitle.includes('Senior') ? 1000 : 0,
      },
      deductions: [],
      phone, email: latin + '@smarthr.co',
      nationalId: '2' + rnd(latin + 'nid', 80, 99) + rnd(latin + 'nid2', 10000000, 99999999) + rnd(latin + 'nid3', 100, 999),
      birthDate: `${rnd(latin + 'b', 1985, 2000)}-${pad(rnd(latin + 'bm', 1, 12))}-${pad(rnd(latin + 'bd', 1, 28))}`,
      gender, marital: hash(latin + 'm') > 0.55 ? 'متزوج' : 'أعزب',
      address: ['المعادي، القاهرة', 'الدقي، الجيزة', 'سموحة، الإسكندرية', 'مدينة نصر، القاهرة', '6 أكتوبر، الجيزة'][i % 5],
      emergency: { name: 'أسرة ' + name.split(' ')[0], phone: '01' + rnd(latin + 'em', 0, 2) + rnd(latin + 'em2', 10000000, 99999999), relation: i % 2 ? 'زوج/ة' : 'أخ/ت' },
      bank: { name: ['البنك الأهلي المصري', 'بنك مصر', 'بنك CIB', 'بنك QNB'][i % 4], iban: 'EG' + rnd(latin + 'ib', 10, 99) + ' 0019 0005 0000 0000 ' + String(1000 + i) },
      managerId: MANAGERS[dept] && MANAGERS[dept] !== id ? MANAGERS[dept] : null,
      lateRate: +(0.08 + hash(latin + 'lr') * 0.22).toFixed(2),
      otRate: +(0.06 + hash(latin + 'or') * 0.22).toFixed(2),
      leaveBalances: { annual: 21, sick: 14, casual: 7, unpaid: 0, maternity: 90 },
      docs: [
        { name: 'عقد العمل.pdf', date: join, size: '420 KB', type: 'contract' },
        { name: 'بطاقة الرقم القومي.jpg', date: join, size: '1.2 MB', type: 'id' },
        { name: 'شهادة المؤهل.pdf', date: join, size: '680 KB', type: 'cert' },
      ],
      createdAt: Date.now() - (30 - i) * 86400000,
    };
  });

  const byLatin = (l) => employees.find((e) => e.latin === l).id;
  BRANCHES[0].managerId = byLatin('tarek.mounir');
  BRANCHES[1].managerId = byLatin('hossam.mohamed');
  BRANCHES[2].managerId = byLatin('shady.nabil');
  BRANCHES[3].managerId = byLatin('ziad.sherif');

  const d = (offset) => iso(addDays(ref, offset));

  const leaves = [
    { id: 'lv_1', employeeId: byLatin('salma.anwar'), type: 'annual', from: d(-12), to: d(2), days: 13, reason: 'إجازة سنوية مع الأسرة', status: 'approved', createdAt: Date.now() - 15 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'lv_2', employeeId: byLatin('ahmed.sayed'), type: 'sick', from: d(-2), to: d(-1), days: 2, reason: 'نزلة برد وارتفاع في الحرارة', status: 'approved', createdAt: Date.now() - 3 * 864e5, decidedBy: 'سارة أحمد فؤاد' },
    { id: 'lv_3', employeeId: byLatin('mai.abdelrahman'), type: 'annual', from: d(3), to: d(5), days: 3, reason: 'سفر قصير', status: 'pending', createdAt: Date.now() - 2 * 864e5 },
    { id: 'lv_4', employeeId: byLatin('karim.fouad'), type: 'casual', from: d(1), to: d(1), days: 1, reason: 'ظرف عائلي', status: 'pending', createdAt: Date.now() - 8 * 36e5 },
    { id: 'lv_5', employeeId: byLatin('nourhan.alaa'), type: 'annual', from: d(-20), to: d(-16), days: 5, reason: 'إجازة سنوية', status: 'approved', createdAt: Date.now() - 22 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'lv_6', employeeId: byLatin('mohamed.ibrahim'), type: 'unpaid', from: d(6), to: d(8), days: 3, reason: 'أسباب شخصية', status: 'rejected', createdAt: Date.now() - 4 * 864e5 },
    { id: 'lv_7', employeeId: byLatin('rana.tarek'), type: 'annual', from: d(0), to: d(0), days: 1, reason: 'إنهاء إجراءات شخصية', status: 'approved', createdAt: Date.now() - 26 * 36e5, decidedBy: 'سارة أحمد فؤاد' },
    { id: 'lv_8', employeeId: byLatin('amr.samy'), type: 'sick', from: d(4), to: d(4), days: 1, reason: 'موعد طبي', status: 'pending', createdAt: Date.now() - 5 * 36e5 },
  ];

  const requests = [
    { id: 'rq_1', employeeId: byLatin('mostafa.kamal'), type: 'permission', title: 'إذن خروج ساعتين', from: d(0), detail: 'مراجعة طبية الساعة 4 العصر', status: 'pending', createdAt: Date.now() - 2 * 36e5, amount: null },
    { id: 'rq_2', employeeId: byLatin('hisham.salah'), type: 'loan', title: 'سلفة 8,000 ج.م', from: d(-1), detail: 'تُسدد على 4 أقساط شهرية', status: 'pending', createdAt: Date.now() - 20 * 36e5, amount: 8000 },
    { id: 'rq_3', employeeId: byLatin('mai.abdelrahman'), type: 'advance', title: 'سحب من الراتب 3,000 ج.م', from: d(-1), detail: 'سحب مبكر من راتب الشهر', status: 'pending', createdAt: Date.now() - 9 * 36e5, amount: 3000 },
    { id: 'rq_4', employeeId: byLatin('ziad.sherif'), type: 'letter', title: 'خطاب تعريف بالراتب', from: d(-2), detail: 'مطلوب للسفارة', status: 'approved', createdAt: Date.now() - 3 * 864e5, amount: null, decidedBy: 'سارة أحمد فؤاد' },
    { id: 'rq_5', employeeId: byLatin('karim.fouad'), type: 'trip', title: 'مهمة عمل - الإسكندرية', from: d(2), detail: 'زيارة عميل لمدة يومين', status: 'pending', createdAt: Date.now() - 30 * 36e5, amount: null },
    { id: 'rq_6', employeeId: byLatin('sara.ahmed'), type: 'permission', title: 'إذن تأخير صباحي', from: d(-3), detail: 'ظرف عائلي', status: 'approved', createdAt: Date.now() - 4 * 864e5, amount: null, decidedBy: 'منة الله ياسر' },
    { id: 'rq_7', employeeId: byLatin('omar.khaled'), type: 'advance', title: 'سحب من الراتب 5,000 ج.م', from: d(-6), detail: 'مصاريف دراسية', status: 'approved', createdAt: Date.now() - 7 * 864e5, amount: 5000, decidedBy: 'علياء محمود' },
    { id: 'rq_8', employeeId: byLatin('noha.samir'), type: 'letter', title: 'خطاب خبرة', from: d(-4), detail: 'مطلوب لجهة خارجية', status: 'rejected', createdAt: Date.now() - 5 * 864e5 },
    { id: 'rq_9', employeeId: byLatin('shady.nabil'), type: 'loan', title: 'سلفة 5,000 ج.م', from: d(-9), detail: 'سداد على 5 أقساط', status: 'approved', createdAt: Date.now() - 10 * 864e5, amount: 5000, decidedBy: 'منة الله ياسر' },
    { id: 'rq_10', employeeId: byLatin('yasmin.adel'), type: 'permission', title: 'إذن خروج 3 ساعات', from: d(1), detail: 'إنهاء إجراءات بنكية', status: 'pending', createdAt: Date.now() - 50 * 6e4, amount: null },
  ];

  const overtime = [
    { id: 'ot_1', employeeId: byLatin('ziad.sherif'), date: d(-1), hours: 3, rate: 1.5, reason: 'إطلاق نسخة الإنتاج', status: 'pending', createdAt: Date.now() - 20 * 36e5 },
    { id: 'ot_2', employeeId: byLatin('amr.samy'), date: d(-2), hours: 2, rate: 1.5, reason: 'مراجعة إصدار التطبيق', status: 'approved', createdAt: Date.now() - 2 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'ot_3', employeeId: byLatin('hisham.salah'), date: d(-1), hours: 4, rate: 1.5, reason: 'تغطية وردية مسائية', status: 'pending', createdAt: Date.now() - 18 * 36e5 },
    { id: 'ot_4', employeeId: byLatin('mohamed.ibrahim'), date: d(-3), hours: 2.5, rate: 1.5, reason: 'اختبارات تسليم', status: 'approved', createdAt: Date.now() - 3 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'ot_5', employeeId: byLatin('rana.tarek'), date: d(-4), hours: 1.5, rate: 1.5, reason: 'حملة تسويقية', status: 'rejected', createdAt: Date.now() - 4 * 864e5 },
    { id: 'ot_6', employeeId: byLatin('shady.nabil'), date: d(-2), hours: 2, rate: 1.75, reason: 'جرد مخزون', status: 'approved', createdAt: Date.now() - 2 * 864e5, decidedBy: 'طارق منير' },
    { id: 'ot_7', employeeId: byLatin('mostafa.kamal'), date: d(0), hours: 3, rate: 1.5, reason: 'تسليم تصميم حملة', status: 'pending', createdAt: Date.now() - 3 * 36e5 },
  ];

  const jobs = [
    { id: 'job_1', title: 'Senior Backend Engineer', deptId: 'dev', branchId: 'main', type: 'full', status: 'open', openings: 2, applicants: 34, createdAt: d(-24), desc: 'خبرة 5+ سنوات في Node.js وقواعد البيانات.' },
    { id: 'job_2', title: 'Product Designer', deptId: 'design', branchId: 'main', type: 'full', status: 'open', openings: 1, applicants: 21, createdAt: d(-16), desc: 'تصميم تجارب استخدام لمنتجات SaaS.' },
    { id: 'job_3', title: 'Payroll Specialist', deptId: 'hr', branchId: 'main', type: 'full', status: 'open', openings: 1, applicants: 12, createdAt: d(-9), desc: 'خبرة في حساب المرتبات والتأمينات.' },
    { id: 'job_4', title: 'Sales Executive - Alexandria', deptId: 'sales', branchId: 'alex', type: 'full', status: 'open', openings: 3, applicants: 18, createdAt: d(-5), desc: 'استهداف عملاء الشركات بفرع الإسكندرية.' },
    { id: 'job_5', title: 'Customer Support (Night)', deptId: 'support', branchId: 'remote', type: 'part', status: 'closed', openings: 1, applicants: 27, createdAt: d(-40), desc: 'تغطية وردية ليلية للدعم الفني.' },
  ];

  const candNames = ['يوسف الشريف', 'نادية فتحي', 'أيمن رشاد', 'هند مصطفى', 'خالد عبد العزيز', 'ريم صبري', 'مروان عادل', 'جنى حسام', 'أمير طلعت', 'لمياء إبراهيم', 'سيف الدين', 'دعاء محمد'];
  const candidates = candNames.map((name, i) => ({
    id: 'cand_' + (i + 1),
    name,
    jobId: jobs[i % 4].id,
    stage: ['applied', 'screening', 'interview', 'interview', 'offer', 'hired', 'applied', 'screening', 'interview', 'offer', 'applied', 'screening'][i],
    email: name.split(' ')[0].toLowerCase().replace(/[^\w]/, '') + '_' + (i + 1) + '@mail.com',
    phone: '01' + rnd(name, 0, 2) + rnd(name + 'p', 10000000, 99999999),
    exp: 2 + (i % 8),
    rating: 3 + (i % 3),
    appliedAt: Date.now() - (i + 1) * 2 * 864e5,
    note: ['خبرة قوية في المجال', 'سيرة ذاتية مناسبة', 'انطباع جيد في الفرز', 'مقابلة فنية قوية'][i % 4],
  }));

  const reviews = employees.slice(0, 14).map((e, i) => ({
    id: 'rv_' + (i + 1),
    employeeId: e.id,
    cycle: 'Q4 2026',
    rating: +(3.2 + hash(e.id + 'rv') * 1.6).toFixed(1),
    goals: [
      { title: 'تحقيق أهداف الأداء الربعية', progress: rnd(e.id + 'g1', 45, 100) },
      { title: 'تطوير المهارات المهنية', progress: rnd(e.id + 'g2', 35, 100) },
      { title: 'الالتزام بمواعيد التسليم', progress: rnd(e.id + 'g3', 55, 100) },
    ],
    status: i < 6 ? 'closed' : 'inprogress',
    reviewer: 'منة الله ياسر',
    date: d(-(i + 2) * 3),
  }));

  const holidays = [
    { date: '2026-01-07', name: 'عيد الميلاد المجيد' },
    { date: '2026-01-25', name: 'عيد الشرطة' },
    { date: '2026-03-20', name: 'عيد الأم' },
    { date: '2026-04-25', name: 'عيد تحرير سيناء' },
    { date: '2026-05-01', name: 'عيد العمال' },
    { date: '2026-06-30', name: 'ثورة 30 يونيو' },
    { date: '2026-07-23', name: 'عيد الثورة' },
    { date: '2026-10-06', name: 'عيد القوات المسلحة' },
    { date: '2026-12-25', name: 'إجازة نهاية العام' },
    { date: '2027-01-01', name: 'رأس السنة الميلادية' },
  ];

  const notifications = [
    { id: 'n_1', title: 'طلب إجازة جديد من مي عبد الرحمن', body: '3 أيام إجازة سنوية بانتظار موافقتك', icon: 'plane', color: '#2E90FA', ts: Date.now() - 12 * 6e4, read: false, to: '#/leaves' },
    { id: 'n_2', title: 'طلب سلفة من هشام صلاح', body: 'سلفة بقيمة 8,000 ج.م على 4 أقساط', icon: 'wallet', color: '#7A5AF8', ts: Date.now() - 46 * 6e4, read: false, to: '#/requests' },
    { id: 'n_3', title: 'ساعة إضافية بانتظار الاعتماد', body: 'زياد شريف — 3 ساعات أمس', icon: 'timer', color: '#F79009', ts: Date.now() - 2 * 36e5, read: false, to: '#/attendance' },
    { id: 'n_4', title: 'تم صرف مرتبات نوفمبر', body: '26 موظف · إجمالي 612,400 ج.م', icon: 'card', color: '#12B76A', ts: Date.now() - 26 * 36e5, read: true, to: '#/payroll' },
    { id: 'n_5', title: '3 موظفين متأخرين اليوم', body: 'راجع سجل الحضور والانصراف', icon: 'clock', color: '#F04438', ts: Date.now() - 5 * 36e5, read: true, to: '#/attendance' },
    { id: 'n_6', title: 'تذكير: تقفيل الرواتب', body: 'آخر موعد لتعديلات الشهر 28 ديسمبر', icon: 'info', color: '#667085', ts: Date.now() - 2 * 864e5, read: true, to: '#/payroll' },
  ];

  const assets = [
    { id: 'asset_1', name: 'لابتوب MacBook Pro 14"', type: 'laptop', serial: 'MBP-2024-0417', employeeId: byLatin('ahmed.sayed'), assigned: d(-220), status: 'assigned', condition: 'ممتاز', value: 92000 },
    { id: 'asset_2', name: 'لابتوب Dell XPS 15', type: 'laptop', serial: 'DLL-2023-1180', employeeId: byLatin('mahmoud.hassan'), assigned: d(-160), status: 'assigned', condition: 'جيد', value: 58000 },
    { id: 'asset_3', name: 'شاشة LG UltraWide 34"', type: 'monitor', serial: 'LG-34W-0109', employeeId: byLatin('mostafa.kamal'), assigned: d(-90), status: 'assigned', condition: 'جيد', value: 21000 },
    { id: 'asset_4', name: 'آيفون 15 — خط عمل', type: 'phone', serial: 'IPH-15-2231', employeeId: byLatin('karim.fouad'), assigned: d(-140), status: 'assigned', condition: 'ممتاز', value: 65000 },
    { id: 'asset_5', name: 'لابتوب Lenovo ThinkPad', type: 'laptop', serial: 'LNV-T14-0092', employeeId: null, assigned: null, status: 'available', condition: 'ممتاز', value: 34000 },
    { id: 'asset_6', name: 'كرسي مكتبي طبي', type: 'furniture', serial: 'CHR-ERG-3310', employeeId: byLatin('sara.ahmed'), assigned: d(-300), status: 'assigned', condition: 'جيد', value: 8500 },
    { id: 'asset_7', name: 'ماوس ولوحة مفاتيح لاسلكية', type: 'accessory', serial: 'KB-MX-7781', employeeId: byLatin('youssef.amr'), assigned: d(-70), status: 'assigned', condition: 'جيد', value: 3200 },
    { id: 'asset_8', name: 'شاشة Samsung 27"', type: 'monitor', serial: 'SM-27-4402', employeeId: null, assigned: null, status: 'maintenance', condition: 'يحتاج صيانة', value: 9000 },
    { id: 'asset_9', name: 'لابتوب HP EliteBook', type: 'laptop', serial: 'HP-EB-5501', employeeId: byLatin('dina.walid'), assigned: d(-200), status: 'assigned', condition: 'جيد', value: 46000 },
    { id: 'asset_10', name: 'جهاز iPad Pro 11"', type: 'tablet', serial: 'IPD-11-3320', employeeId: byLatin('mai.abdelrahman'), assigned: d(-60), status: 'assigned', condition: 'ممتاز', value: 43000 },
  ];

  const trainings = [
    { id: 'tr_1', title: 'أساسيات إدارة الوقت والإنتاجية', provider: 'TechNova Academy', mode: 'online', deptId: 'all', start: d(4), end: d(6), hours: 6, seats: 40, enrolled: [byLatin('ahmed.sayed'), byLatin('sara.ahmed'), byLatin('mai.abdelrahman'), byLatin('rana.tarek')], status: 'upcoming' },
    { id: 'tr_2', title: 'أمن المعلومات وحماية البيانات', provider: 'IT Security Team', mode: 'online', deptId: 'dev', start: d(1), end: d(2), hours: 4, seats: 25, enrolled: [byLatin('mahmoud.hassan'), byLatin('ziad.sherif'), byLatin('amr.samy'), byLatin('mohamed.ibrahim')], status: 'ongoing' },
    { id: 'tr_3', title: 'مهارات القيادة وإدارة الفرق', provider: 'منصة إدراك', mode: 'onsite', deptId: 'all', start: d(-20), end: d(-18), hours: 12, seats: 20, enrolled: [byLatin('tarek.mounir'), byLatin('hossam.mohamed'), byLatin('alia.mahmoud'), byLatin('menna.yasser')], status: 'completed' },
    { id: 'tr_4', title: 'خدمة العملاء الاحترافية', provider: 'CX Academy', mode: 'online', deptId: 'support', start: d(9), end: d(10), hours: 5, seats: 30, enrolled: [byLatin('hisham.salah'), byLatin('nourhan.alaa')], status: 'upcoming' },
    { id: 'tr_5', title: 'أساسيات المحاسبة الضريبية', provider: 'نقابة التجاريين', mode: 'onsite', deptId: 'finance', start: d(-5), end: d(-3), hours: 8, seats: 15, enrolled: [byLatin('omar.khaled'), byLatin('fatma.samy'), byLatin('alia.mahmoud')], status: 'completed' },
  ];

  const policies = {
    workDays: [0, 1, 2, 3, 4],
    workStart: '09:00',
    workEnd: '17:00',
    graceMinutes: 10,
    overtimeRate: 1.5,
    nightOvertimeRate: 1.75,
    insuranceEmployee: 11,
    insuranceEmployer: 18.75,
    annualLeaveDays: 21,
    sickLeaveDays: 14,
    maxLoanPercent: 30,
    gpsRequired: true,
    selfieRequired: false,
    geofenceRadius: 300,
    approvalLevels: 1,
  };

  const accounts = [
    { id: 'usr_khaled', name: 'خالد عبد الرحمن', email: 'manager@smarthr.co', employeeId: byLatin('khaled.abdelrahman'), role: 'manager', demoPass: 'demo1234', createdAt: Date.now() - 300 * 864e5 },
    { id: 'usr_menna', name: 'منة الله ياسر', email: 'menna@smarthr.co', employeeId: byLatin('menna.yasser'), role: 'hr', demoPass: 'demo1234', createdAt: Date.now() - 210 * 864e5 },
    { id: 'usr_sara', name: 'سارة أحمد فؤاد', email: 'sara.ahmed@smarthr.co', employeeId: byLatin('sara.ahmed'), role: 'hr', demoPass: 'demo1234', createdAt: Date.now() - 120 * 864e5 },
    { id: 'usr_ahmed', name: 'أحمد سيد عبد الله', email: 'ahmed.sayed@smarthr.co', employeeId: byLatin('ahmed.sayed'), role: 'employee', demoPass: 'demo1234', createdAt: Date.now() - 90 * 864e5 },
  ];

  return {
    version: 4,
    company: {
      name: 'TechNova', brand: 'SmartHR', legal: 'TechNova Technology LLC',
      taxId: '512-884-993', address: 'برج النيل، شارع 90، المعادي، القاهرة',
      phone: '02 2525 8080', email: 'hr@smarthr.co', website: 'smarthr.co',
      currency: 'EGP', fiscalStart: 1,
    },
    branches: BRANCHES,
    departments: DEPARTMENTS,
    shifts: SHIFTS,
    employees,
    accounts,
    leaves,
    requests,
    overtime,
    jobs,
    candidates,
    reviews,
    assets,
    trainings,
    holidays,
    notifications,
    policies,
    attendanceOverrides: {},
    schedule: {},
    payrollRuns: {},
    leaveTypes: LEAVE_TYPES,
    requestTypes: REQUEST_TYPES,
    candStages: CAND_STAGES,
    refDay: refISO,
    session: { loginAt: Date.now(), employeeId: 'emp_1', name: 'منة الله ياسر', role: 'HR Manager' },
  };
}

/* ============================== js/auth.js ============================== */
/* ==========================================================================
   SmartHR — Accounts, password hashing and session (demo-grade auth)
   --------------------------------------------------------------------------
   NOTE: This is a client-side demo. Even though passwords are salted and
   SHA-256 hashed, a production system must authenticate on a server and
   never ship the account list (or hashes) to the browser.
   ========================================================================== */
'use strict';

const SESSION_KEY = 'smarthr.session.v1';

const Auth = {
  _material(pass, email) {
    return 'smarthr::' + String(email || '').trim().toLowerCase() + '|' + String(pass == null ? '' : pass);
  },

  /** Salted SHA-256 (Web Crypto). Falls back to FNV-1a outside secure contexts. */
  async hash(pass, email) {
    const text = this._material(pass, email);
    try {
      if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fall through */ }
    let h1 = 2166136261, h2 = 5381;
    for (let i = 0; i < text.length; i++) {
      h1 ^= text.charCodeAt(i); h1 = Math.imul(h1, 16777619);
      h2 = Math.imul(h2, 33) ^ text.charCodeAt(i);
    }
    return 'fnv' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  },

  accounts() {
    if (!DB.data.accounts) DB.data.accounts = [];
    return DB.data.accounts;
  },

  byEmail(email) {
    const key = String(email || '').trim().toLowerCase();
    if (!key) return null;
    return this.accounts().find((a) => String(a.email || '').toLowerCase() === key) || null;
  },

  /** Verify credentials. Returns { account } or { error: 'notfound'|'badpass'|'disabled' }. */
  async verify(email, pass) {
    const acc = this.byEmail(email);
    if (!acc) return { error: 'notfound' };
    if (acc.disabled) return { error: 'disabled' };
    if (acc.passHash) {
      const h = await this.hash(pass, acc.email);
      if (h !== acc.passHash) return { error: 'badpass' };
    } else if (acc.demoPass && String(pass) === acc.demoPass) {
      // Upgrade a seeded demo account to a stored hash on first successful login.
      acc.passHash = await this.hash(pass, acc.email);
      delete acc.demoPass;
      acc.lastLogin = Date.now();
      DB.save();
      return { account: acc };
    } else {
      return { error: 'badpass' };
    }
    acc.lastLogin = Date.now();
    DB.save();
    return { account: acc };
  },

  /* ------------------------------- session ------------------------------- */
  current() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
    if (!s) return null;
    // The account may have been removed or its employee profile deleted.
    const acc = this.byEmail(s.email);
    if (!acc || (acc.employeeId && !HR.emp(acc.employeeId))) {
      this.signOut();
      return null;
    }
    // Keep the cached session in sync with the linked profile and its role.
    if (acc.employeeId) {
      const emp = HR.emp(acc.employeeId);
      const role = acc.role || s.role;
      const name = (emp && emp.name) || acc.name || s.name;
      if (s.employeeId !== acc.employeeId || s.role !== role || s.name !== name) {
        s = { ...s, employeeId: acc.employeeId, role, name };
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
      }
    }
    return s;
  },
  employee() {
    const s = this.current();
    return s && s.employeeId ? HR.emp(s.employeeId) : null;
  },
  /** HR staff only (approvals and employee administration). */
  isHr() { const s = this.current(); return !!s && s.role === 'hr'; },
  /** The company manager has the same full access as HR. */
  isManager() { const s = this.current(); return !!s && s.role === 'manager'; },
  /** True for the two privileged roles: company manager and HR staff. */
  canManage() {
    const s = this.current();
    return !!s && (s.role === 'hr' || s.role === 'manager');
  },
  signIn(acc) {
    const emp = HR.emp(acc.employeeId);
    const session = {
      email: acc.email,
      employeeId: acc.employeeId || null,
      role: acc.role || 'employee',
      name: (emp && emp.name) || acc.name || acc.email,
      at: Date.now(),
    };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) {}
    return session;
  },
  signOut() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  },

  async setPassword(email, pass) {
    const acc = this.byEmail(email);
    if (!acc) return { error: 'notfound' };
    acc.passHash = await this.hash(pass, acc.email);
    delete acc.demoPass;
    acc.updatedAt = Date.now();
    DB.save();
    return { account: acc };
  },

  /* ------------------------------ register ------------------------------- */
  _nextCode() {
    let max = 1000;
    DB.data.employees.forEach((e) => {
      const n = parseInt(String(e.code || '').replace(/\D/g, ''), 10);
      if (n > max) max = n;
    });
    return 'EMP-' + (max + 1);
  },

  _newEmployee({ name, email, deptId, jobTitle, code }) {
    const tpl = DB.data.employees.find((e) => e.id === 'emp_1') || DB.data.employees[0];
    const emp = JSON.parse(JSON.stringify(tpl || {}));
    const latin = String(email.split('@')[0] || '').replace(/[^a-z0-9.]/gi, '').toLowerCase() || 'new.employee';
    Object.assign(emp, {
      id: uid('emp'),
      code: code || this._nextCode(),
      name,
      latin,
      email: email.toLowerCase(),
      jobTitle: jobTitle || (I18n.isEn() ? 'Employee' : 'موظف'),
      deptId: deptId || 'ops',
      branchId: 'main',
      shiftId: 'morning',
      type: 'full',
      status: 'active',
      joinDate: todayISO(),
      basic: 10000,
      allowances: { housing: 1200, transport: 800, food: 600, other: 0 },
      deductions: [],
      phone: '—',
      nationalId: '2' + String(Date.now()).slice(-13) + '01',
      birthDate: '1998-01-01',
      gender: 'm',
      marital: 'أعزب',
      address: 'القاهرة',
      emergency: { name: '—', phone: '—', relation: '—' },
      bank: { name: '—', iban: '—' },
      managerId: null,
      leaveBalances: { annual: 21, sick: 14, casual: 7, unpaid: 0, maternity: 90 },
      docs: [],
      createdAt: Date.now(),
    });
    DB.data.employees.push(emp);
    return emp;
  },

  /** Create an account. Returns { account } or { error: 'exists'|'linked'|'nouser'|'disabled' }. */
  async create({ name, email, password, code, deptId, jobTitle, role }) {
    const mail = String(email || '').trim().toLowerCase();
    if (this.byEmail(mail)) return { error: 'exists' };

    const norm = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const cleanCode = String(code || '').trim().toLowerCase();
    const typedCode = String(code || '').trim().toUpperCase();
    let emp = null;
    let created = false;
    if (cleanCode) {
      emp = DB.data.employees.find((e) =>
        String(e.code || '').toLowerCase() === cleanCode ||
        String(e.email || '').toLowerCase() === mail ||
        String(e.email || '').toLowerCase() === cleanCode);
      // Unknown code → treat it as the code of a brand-new employee profile.
      if (!emp) {
        if (DB.data.employees.some((e) => String(e.code || '').toUpperCase() === typedCode)) return { error: 'nouser' };
        emp = this._newEmployee({
          name, email: mail, code: typedCode,
          deptId: role === 'hr' ? 'hr' : deptId, jobTitle,
        });
        created = true;
      }
    } else {
      emp = DB.data.employees.find((e) => String(e.email || '').toLowerCase() === mail) || null;
    }
    if (emp && !created) {
      // Never attach a new account to someone else's profile: the entered name
      // or the employee's own email must match the record.
      const nameOk = norm(emp.name) === norm(name) || norm(emp.latin) === norm(name);
      const mailOk = String(emp.email || '').toLowerCase() === mail;
      if (!nameOk && !mailOk) return { error: 'mismatch', employeeName: emp.name, employeeCode: emp.code };
    }
    if (emp && this.accounts().some((a) => a.employeeId === emp.id)) return { error: 'linked' };
    if (emp && emp.status === 'inactive') return { error: 'disabled' };

    if (!emp) emp = this._newEmployee({ name, email: mail, deptId: role === 'hr' ? 'hr' : deptId, jobTitle });
    if (role === 'hr') { emp.jobTitle = jobTitle || emp.jobTitle || 'HR Specialist'; }

    const acc = {
      id: uid('usr'),
      name: emp.name,
      email: mail,
      employeeId: emp.id,
      role: role === 'hr' ? 'hr' : 'employee',
      passHash: await this.hash(password, mail),
      createdAt: Date.now(),
    };
    this.accounts().push(acc);
    DB.save();
    return { account: acc };
  },
};

/* ============================== js/pages/dashboard.js ============================== */
/* ==========================================================================
   SmartHR — Dashboard (template-aligned admin overview)
   ========================================================================== */
'use strict';

Pages.dashboard = {
  title: 'لوحة التحكم',
  render() {
    const db = HR.db();
    const day = HR.refDay();
    const stats = HR.todayStats(day);
    const emps = HR.activeEmployees();
    const pendingL = db.leaves.filter((l) => l.status === 'pending').length;
    const pendingR = db.requests.filter((r) => r.status === 'pending').length;
    const monthKey = todayISO().slice(0, 7);
    const ot = emps.reduce((a, e) => a + HR.attendanceSummary(e.id, monthKey + '-01', day).otMin, 0);
    const payroll = emps.reduce((a, e) => a + HR.payrollFor(e, monthKey).net, 0);
    const lastMonth = (() => { const d = new Date(); d.setMonth(d.getMonth() - 1); return iso(d).slice(0, 7); })();
    const payrollPrev = emps.reduce((a, e) => a + HR.payrollFor(e, lastMonth).net, 0);

    /* Signed-in user: the dashboard must greet the actual account, never a fixed demo name. */
    const me = (typeof Auth !== 'undefined' && Auth.employee && Auth.employee()) || null;
    const isHrUser = (typeof Auth !== 'undefined' && Auth.canManage) ? Auth.canManage() : true;
    const meName = (me && me.name) || L('منة الله ياسر', 'Menna Allah Yasser');
    const meFirst = meName.split(' ')[0];
    const meRec = me ? HR.attendanceFor(me.id, day) : null;
    const myPending = me
      ? db.leaves.filter((l) => l.employeeId === me.id && l.status === 'pending').length
        + db.requests.filter((r) => r.employeeId === me.id && r.status === 'pending').length
      : 0;
    const myAnnualLeft = me
      ? Math.max(0, ((me.leaveBalances && me.leaveBalances.annual) || 21)
        - db.leaves.filter((l) => l.employeeId === me.id && l.type === 'annual' && l.status === 'approved')
          .reduce((a, l) => a + (l.days || 0), 0))
      : 0;
    const mySummary = me ? HR.attendanceSummary(me.id, monthKey + '-01', day) : null;
    const myStatus = !meRec ? L('—', '—')
      : meRec.status === 'leave' ? L('إجازة', 'On leave')
        : meRec.in != null ? (meRec.out != null ? L('مكتمل', 'Complete') : L('حاضر', 'Present'))
          : meRec.status === 'weekend' ? L('راحة', 'Weekend') : L('لم يسجّل', 'Not yet');

    const openJobs = db.jobs.filter((j) => j.status === 'open').length;
    const hired = db.candidates.filter((c) => c.stage === 'hired').length;
    const newHires = db.employees.filter((e) => e.joinDate >= iso(addDays(new Date(), -30))).length;

    const byDept = db.departments
      .map((d) => ({ label: HR.deptName(d.id), value: emps.filter((e) => e.deptId === d.id).length, color: d.color }))
      .sort((a, b) => b.value - a.value);

    const clocked = emps
      .map((e) => ({ e, r: HR.attendanceFor(e.id, day) }))
      .filter((x) => x.r.in != null)
      .sort((a, b) => b.r.in - a.r.in);

    const lateList = emps
      .map((e) => ({ e, r: HR.attendanceFor(e.id, day) }))
      .filter((x) => x.r.status === 'late')
      .sort((a, b) => (b.r.late || 0) - (a.r.late || 0));

    const top = db.employees
      .map((e) => { const rv = db.reviews.find((r) => r.employeeId === e.id); return { e, rating: rv ? rv.rating : 0, goal: rv ? Math.round(rv.goals.reduce((a, g) => a + g.progress, 0) / rv.goals.length) : 0 }; })
      .filter((x) => x.rating > 0)
      .sort((a, b) => b.rating - a.rating);

    // last 7 working days attendance %
    const workDays = [];
    let cur = parseISO(day);
    while (workDays.length < 7) {
      if (HR.workday(iso(cur))) workDays.unshift(iso(cur));
      cur = addDays(cur, -1);
    }
    const series = workDays.map((ds) => {
      const recs = emps.map((e) => HR.attendanceFor(e.id, ds));
      const exp = recs.filter((r) => ['present', 'late', 'absent'].includes(r.status)).length || 1;
      const pres = recs.filter((r) => ['present', 'late'].includes(r.status)).length;
      return Math.round((pres / exp) * 100);
    });

    const statusCounts = {
      full: emps.filter((e) => e.type === 'full' && e.branchId !== 'remote').length,
      part: emps.filter((e) => e.type === 'part').length,
      contract: emps.filter((e) => e.type === 'contract').length,
      remote: emps.filter((e) => e.branchId === 'remote').length,
    };

    const kpisTop = isHrUser ? [
      kpiCard({ label: L('نسبة الحضور اليوم', 'Attendance today'), value: stats.rate + '%', icon: 'clock', color: '#12B76A', bg: 'var(--green-bg)', delta: 2.4, deltaLabel: L('مقارنة بالأمس', 'vs. yesterday'), spark: series.slice(-6) }),
      kpiCard({ label: L('إجمالي الموظفين', 'Total employees'), value: emps.length, unit: L('موظف', 'employees'), icon: 'users', color: '#2E90FA', bg: 'var(--blue-bg)', delta: 4.8, deltaLabel: L(`${newHires} تعيينات هذا الشهر`, `${newHires} hires this month`), spark: [12, 14, 13, 16, 18, 20, 22] }),
      kpiCard({ label: L('طلبات بانتظار الاعتماد', 'Requests awaiting approval'), value: pendingL + pendingR, unit: L('طلب', 'requests'), icon: 'clipboard', color: '#EE46BC', bg: 'var(--pink-bg)', deltaLabel: L(`${pendingL} إجازة · ${pendingR} طلب`, `${pendingL} leave · ${pendingR} request`), link: L('عرض الطلبات', 'View requests'), go: '#/requests' }),
      kpiCard({ label: L('وظائف مفتوحة', 'Open positions'), value: openJobs, unit: L('وظيفة', 'jobs'), icon: 'briefcase', color: '#7A5AF8', bg: 'var(--purple-bg)', deltaLabel: L(`${db.candidates.length} متقدم`, `${db.candidates.length} candidates`), link: L('إدارة التوظيف', 'Manage recruitment'), go: '#/recruitment' }),
    ].join('') : [
      kpiCard({ label: L('حضوري اليوم', 'My attendance today'), value: myStatus, icon: 'clock', color: '#12B76A', bg: 'var(--green-bg)', deltaLabel: meRec && meRec.in != null ? L(`دخول ${fmtTime(meRec.in)}`, `In ${fmtTime(meRec.in)}`) : L('لم يتم تسجيل الحضور بعد', 'No clock-in yet'), link: L('تسجيل الحضور', 'Clock in'), go: '#/portal' }),
      kpiCard({ label: L('طلباتي المعلّقة', 'My pending requests'), value: myPending, unit: L('طلب', 'requests'), icon: 'clipboard', color: '#EE46BC', bg: 'var(--pink-bg)', deltaLabel: L('بانتظار الاعتماد', 'Awaiting approval'), link: L('عرض طلباتي', 'View my requests'), go: '#/requests' }),
      kpiCard({ label: L('رصيد إجازاتي', 'My leave balance'), value: myAnnualLeft, unit: L('يوم', 'days'), icon: 'plane', color: '#7A5AF8', bg: 'var(--purple-bg)', deltaLabel: L('إجازة سنوية متبقية', 'Annual leave remaining'), link: L('عرض الإجازات', 'View leaves'), go: '#/leaves' }),
      kpiCard({ label: L('أيام حضوري هذا الشهر', 'My days this month'), value: mySummary ? mySummary.present : 0, unit: L('يوم', 'days'), icon: 'calendar', color: '#2E90FA', bg: 'var(--blue-bg)', deltaLabel: L(`تأخير ${mySummary ? mySummary.lateMin : 0} دقيقة`, `${mySummary ? mySummary.lateMin : 0} late minutes`), spark: series.slice(-6) }),
    ].join('');

    const kpisBottom = isHrUser ? [
      kpiCard({ label: L('تكلفة الرواتب (الشهر)', 'Payroll cost (month)'), value: fmtNum(Math.round(payroll / 1000)), unit: L('ألف ج.م', 'K EGP'), icon: 'wallet', color: '#15B79E', bg: 'var(--teal-bg)', delta: payrollPrev ? +(((payroll - payrollPrev) / payrollPrev) * 100).toFixed(1) : 0, deltaLabel: L('مقارنة بالشهر السابق', 'vs. last month'), link: L('المرتبات', 'Payroll'), go: '#/payroll' }),
      kpiCard({ label: L('ساعات إضافية (الشهر)', 'Overtime (month)'), value: Math.round(ot / 60), unit: L('ساعة', 'hours'), icon: 'timer', color: '#F79009', bg: 'var(--amber-bg)', deltaLabel: L('بانتظار الاعتماد', 'Pending approval'), link: L('الأوفر تايم', 'Overtime'), go: '#/attendance' }),
      kpiCard({ label: L('متقدمون للوظائف', 'Job candidates'), value: db.candidates.length, unit: L('متقدم', 'candidates'), icon: 'userPlus', color: '#2E90FA', bg: 'var(--blue-bg)', deltaLabel: L(`${hired} تم تعيينهم هذا الربع`, `${hired} hired this quarter`), link: L('عرض المتقدمين', 'View candidates'), go: '#/recruitment' }),
      kpiCard({ label: L('تعيينات جديدة', 'New hires'), value: newHires, unit: L('موظف', 'employees'), icon: 'award', color: '#12B76A', bg: 'var(--green-bg)', deltaLabel: L('خلال آخر 30 يوم', 'In the last 30 days'), link: L('ملف الموظفين', 'Employee records'), go: '#/employees' }),
    ].join('') : [
      kpiCard({ label: L('صافي راتبي (الشهر)', 'My net pay (month)'), value: me ? fmtNum(Math.round(HR.payrollFor(me, monthKey).net)) : '—', unit: L('ج.م', 'EGP'), icon: 'wallet', color: '#15B79E', bg: 'var(--teal-bg)', deltaLabel: L('حتى تاريخ اليوم', 'To date'), link: L('بوابة الموظف', 'Employee portal'), go: '#/portal' }),
      kpiCard({ label: L('ساعات إضافية (الشهر)', 'My overtime (month)'), value: mySummary ? +(mySummary.otMin / 60).toFixed(1) : 0, unit: L('ساعة', 'hours'), icon: 'timer', color: '#F79009', bg: 'var(--amber-bg)', deltaLabel: L('تحتاج اعتماد المدير', 'Needs manager approval'), link: L('سجل الحضور', 'Attendance log'), go: '#/attendance' }),
      kpiCard({ label: L('أيام غيابي هذا الشهر', 'My absence this month'), value: mySummary ? mySummary.absent : 0, unit: L('يوم', 'days'), icon: 'alert', color: '#F04438', bg: 'var(--red-bg)', deltaLabel: L('خلال الشهر الحالي', 'This month'), link: L('عرض السجل', 'View records'), go: '#/attendance' }),
      kpiCard({ label: L('ملفي الوظيفي', 'My profile'), value: me ? esc(me.code) : '—', icon: 'users', color: '#12B76A', bg: 'var(--green-bg)', deltaLabel: L('بياناتي ومستنداتي', 'My data and documents'), link: L('فتح البوابة', 'Open portal'), go: '#/portal' }),
    ].join('');

    const upcoming = db.holidays.filter((h) => h.date >= day).slice(0, 3);
    const birthdays = db.employees
      .map((e) => ({ e, md: e.birthDate.slice(5) }))
      .filter((x) => { const m = todayISO().slice(5); return x.md >= m; })
      .sort((a, b) => a.md.localeCompare(b.md)).slice(0, 2);

    const legend = [
      { label: L('حاضر', 'Present'), value: stats.present - stats.late, color: '#12B76A' },
      { label: L('متأخر', 'Late'), value: stats.late, color: '#F79009' },
      { label: L('غائب', 'Absent'), value: stats.absent, color: '#F04438' },
      { label: L('إجازة', 'Leave'), value: stats.leave, color: '#2E90FA' },
    ];
    const topPerformer = top[0];

    return `
    ${pageHead(L('لوحة التحكم', 'Dashboard'), L('نظرة سريعة على فريقك، الحضور، والطلبات المعلّقة', 'A quick look at your team, attendance, and pending requests'), isHrUser ? `
      <select class="select" style="width:auto;height:38px" id="dash-year">
        <option>${new Date().getFullYear()}</option>
        <option>${new Date().getFullYear() + 1}</option>
      </select>
      <button class="btn btn-ghost" data-action="dash-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" data-go="#/requests">${icon('plus')} ${L('إضافة طلب', 'New request')}</button>` : `
      <button class="btn btn-ghost" data-action="dash-export">${icon('download')} ${L('تصدير سجلي', 'Export my record')}</button>
      <button class="btn btn-primary" data-go="#/requests">${icon('plus')} ${L('طلب جديد', 'New request')}</button>`)}

    <div class="welcome-banner">
      ${avatar(meName, 56)}
      <div class="welcome-text">
        <h2>${L(`أهلاً بعودتك، ${meFirst} 👋`, `Welcome back, ${meFirst} 👋`)}</h2>
        ${isHrUser
          ? `<p>${L(`لديك <strong class="text-brand">${pendingL + pendingR} طلبات</strong> بانتظار الاعتماد، و${stats.late} موظف متأخر اليوم. يوم عمل موفّق!`, `You have <strong class="text-brand">${pendingL + pendingR} requests</strong> awaiting approval, and ${stats.late} employees late today. Have a productive day!`)}</p>`
          : `<p>${meRec && meRec.in != null
            ? L(`حضورك اليوم مسجّل الساعة <strong class="text-brand">${fmtTime(meRec.in)}</strong>${meRec.out != null ? ` · الانصراف ${fmtTime(meRec.out)}` : ''}. لديك <strong class="text-brand">${myAnnualLeft} يوم</strong> إجازة سنوية متبقية.`, `You clocked in at <strong class="text-brand">${fmtTime(meRec.in)}</strong>${meRec.out != null ? ` · out ${fmtTime(meRec.out)}` : ''}. You have <strong class="text-brand">${myAnnualLeft} days</strong> of annual leave left.`)
            : L(`لم تسجّل حضورك اليوم بعد — سجّله الآن بالـ GPS أو بصمة الوجه. لديك <strong class="text-brand">${myAnnualLeft} يوم</strong> إجازة سنوية متبقية.`, `You have not clocked in today — use GPS or Face ID. You have <strong class="text-brand">${myAnnualLeft} days</strong> of annual leave left.`)}</p>`}
      </div>
      <div class="welcome-actions">
        ${isHrUser
          ? `<button class="btn btn-dark" data-action="dash-schedule">${icon('calendar')} ${L('إضافة جدول', 'Add schedule')}</button>
             <button class="btn btn-primary" data-go="#/requests">${icon('clipboard')} ${L('إضافة طلب', 'New request')}</button>`
          : `<button class="btn btn-dark" data-action="dash-clock">${icon('pin')} ${L('تسجيل الحضور', 'Clock in')}</button>
             <button class="btn btn-primary" data-go="#/portal">${icon('phone')} ${L('بوابة الموظف', 'Employee portal')}</button>`}
      </div>
    </div>

    <div class="kpi-grid">${kpisTop}</div>
    <div class="kpi-grid mt-2">${kpisBottom}</div>

    ${isHrUser ? `<div class="grid g-dash3 mt-3">
      <div class="stack">
        <div class="card">
          <div class="card-head"><div><h3>${L('حالة الموظفين', 'Employee status')}</h3><span class="hint">${L(`${emps.length} موظف على رأس العمل`, `${emps.length} active employees`)}</span></div><a class="card-link" href="#/employees">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
          ${Chart.stacked([
            { label: L('دوام كامل', 'Full-time'), value: statusCounts.full, color: '#F26B21' },
            { label: L('دوام جزئي', 'Part-time'), value: statusCounts.part, color: '#7A5AF8' },
            { label: L('بعقد', 'Contract'), value: statusCounts.contract, color: '#F79009' },
            { label: L('عن بُعد', 'Remote'), value: statusCounts.remote, color: '#15B79E' },
          ], { height: 14 })}
          <div class="grid g-2 mt-3" style="gap:10px">
            <div class="mini-stat"><span>${L('دوام كامل', 'Full-time')}</span><strong>${statusCounts.full}<small> ${L('موظف', 'emp.')}</small></strong></div>
            <div class="mini-stat"><span>${L('دوام جزئي', 'Part-time')}</span><strong>${statusCounts.part}<small> ${L('موظف', 'emp.')}</small></strong></div>
            <div class="mini-stat"><span>${L('بعقد', 'Contract')}</span><strong>${statusCounts.contract}<small> ${L('موظف', 'emp.')}</small></strong></div>
            <div class="mini-stat"><span>${L('عن بُعد', 'Remote')}</span><strong>${statusCounts.remote}<small> ${L('موظف', 'emp.')}</small></strong></div>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>${L('أفضل الموظفين أداءً', 'Top performers')}</h3><a class="card-link" href="#/performance">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
          ${topPerformer ? `<div class="performer">
            ${avatar(topPerformer.e.name, 52)}
            <div style="flex:1;min-width:0">
              <strong>${esc(topPerformer.e.name)}</strong>
              <span>${esc(topPerformer.e.jobTitle)}</span>
            </div>
            <div class="performer-score">${topPerformer.rating.toFixed(1)}<small>/5</small></div>
          </div>` : `<div class="empty">${L('لا توجد تقييمات بعد', 'No reviews yet')}</div>`}
          ${top.slice(1, 4).map((t) => `
            <div class="list-row">
              ${avatar(t.e.name, 32)}
              <div class="l-main"><strong>${esc(t.e.name)}</strong><span>${esc(t.e.jobTitle)}</span></div>
              <div class="l-end" style="min-width:64px"><strong style="color:var(--brand)">${t.rating.toFixed(1)}/5</strong>
                <div class="progress" style="height:4px;margin-top:4px"><span style="width:${(t.rating / 5) * 100}%;background:var(--brand)"></span></div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head"><div><h3>${L('نظرة عامة على الحضور', 'Attendance overview')}</h3><span class="hint">${fmtDate(day)}</span></div><a class="card-link" href="#/attendance">${L('التفاصيل', 'Details')} ${icon('arrowLeft')}</a></div>
          <div style="display:grid;place-items:center;padding:4px 0 2px">
            ${Chart.donut(legend, { size: 176, thickness: 22, center: stats.total, sub: L('إجمالي الفريق', 'Total team') })}
          </div>
          <div class="att-stat-list">
            ${legend.map((l) => `<div class="att-stat"><span class="legend-dot" style="background:${l.color}"></span><span>${l.label}</span><strong>${l.value}</strong><span class="tiny soft">${stats.total ? Math.round((l.value / stats.total) * 100) : 0}%</span></div>`).join('')}
          </div>
          <div class="divider"></div>
          <div class="row between"><span class="small muted">${L('متوسط الأسبوع', 'Weekly average')}</span><strong class="small">${Math.round(series.reduce((a, b) => a + b, 0) / series.length)}%</strong></div>
        </div>

        <div class="card">
          <div class="card-head"><div><h3>${L('تسجيل الحضور', 'Clock-in log')}</h3><span class="hint">Clock-In / Out</span></div><a class="card-link" href="#/attendance">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
          ${clocked.slice(0, 5).map(({ e, r }) => `
            <div class="clock-row">
              ${avatar(e.name, 34)}
              <div class="l-main"><strong>${esc(e.name)}</strong><span>${esc(HR.shiftName(e.shiftId))}</span></div>
              <div class="clock-times">
                <span class="time-pill in">${icon('arrowDown')} ${fmtTime(r.in)}</span>
                <span class="time-pill out">${icon('arrowUp')} ${r.out != null ? fmtTime(r.out) : '—'}</span>
              </div>
            </div>`).join('') || `<div class="empty">${L('لا يوجد حضور مسجّل اليوم', 'No clock-ins recorded today')}</div>`}
          <div class="divider"></div>
          <div class="row between"><span class="small muted">${L('لم يسجّلوا بعد', 'Not clocked in yet')}</span><span class="badge amber">${L(`${stats.pending} موظف`, `${stats.pending} employees`)}</span></div>
        </div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${L('الموظفون حسب القسم', 'Employees by department')}</h3><span class="hint">${L(`${db.departments.length} أقسام`, `${db.departments.length} departments`)}</span></div>
          ${Chart.barsH(byDept, { max: Math.max(...byDept.map((d) => d.value)), height: 8, gap: 10 })}
        </div>

        <div class="card">
          <div class="card-head"><div><h3>${L('المتأخرون اليوم', 'Late today')}</h3><span class="hint">${L(`${lateList.length} موظف`, `${lateList.length} employees`)}</span></div><a class="card-link" href="#/attendance">${L('الكل', 'All')}</a></div>
          ${lateList.slice(0, 4).map(({ e, r }) => `
            <div class="list-row">
              ${avatar(e.name, 32)}
              <div class="l-main"><strong>${esc(e.name)}</strong><span>${esc(e.jobTitle)}</span></div>
              <span class="badge red">${L(`${r.late} د`, `${r.late} min`)}</span>
            </div>`).join('') || `<div class="empty">${L('لا يوجد متأخرون اليوم 🎉', 'No one is late today 🎉')}</div>`}
        </div>

        <div class="card">
          <div class="card-head"><h3>${L('قادم في التقويم', 'Upcoming calendar')}</h3><span class="hint">${L(`${db.holidays.length} إجازة رسمية`, `${db.holidays.length} public holidays`)}</span></div>
          ${upcoming.map((h) => `
            <div class="list-row">
              <span class="s-ico" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--brand-50);color:var(--brand-700)">${icon('calendar')}</span>
              <div class="l-main"><strong>${esc(h.name)}</strong><span>${fmtDate(h.date)}</span></div>
              <span class="badge brand plain">${days()[parseISO(h.date).getDay()]}</span>
            </div>`).join('')}
          ${birthdays.length ? '<div class="divider"></div>' : ''}
          ${birthdays.map((b) => `
            <div class="list-row">
              ${avatar(b.e.name, 30)}
              <div class="l-main"><strong>${esc(b.e.name)}</strong><span>${L('عيد ميلاد', 'Birthday')} · ${fmtDate('2026-' + b.md)}</span></div>
              <span class="badge pink plain">🎂</span>
            </div>`).join('')}
        </div>
      </div>
    </div>` : employeeHome(me)}`;
  },
  mount(root) {
    const canManage = Auth.canManage();
    const exp = root.querySelector('[data-action="dash-export"]');
    if (exp) exp.onclick = () => {
      if (!canManage) {
        const me = Auth.employee();
        if (!me) return;
        const until = todayISO();
        const from = iso(addDays(new Date(), -30));
        const sum = HR.attendanceSummary(me.id, from, until);
        const rows = sum.days.filter((d) => d.status !== 'future').map((d) => [d.date, days()[parseISO(d.date).getDay()], d.in != null ? minToTime(d.in) : '', d.out != null ? minToTime(d.out) : '', d.minutes || 0, d.late || 0, d.ot || 0, statusMeta(d.status)[0]]);
        exportTable('my-attendance.csv', [L('التاريخ', 'Date'), L('اليوم', 'Day'), L('الحضور', 'Clock-in'), L('الانصراف', 'Clock-out'), L('دقائق العمل', 'Work minutes'), L('تأخير', 'Late'), L('إضافي', 'Overtime'), L('الحالة', 'Status')], rows);
        return;
      }
      const rows = [[L('الموظف', 'Employee'), L('القسم', 'Department'), L('الفرع', 'Branch'), L('الحالة', 'Status'), L('المرتب الأساسي', 'Basic salary')]];
      DB.data.employees.forEach((e) => rows.push([e.name, HR.deptName(e.deptId), HR.branchName(e.branchId), e.status, e.basic]));
      exportTable('employees.csv', rows[0], rows.slice(1));
    };
    const slip = root.querySelector('#dash-slip');
    if (slip) slip.onclick = () => { const me = Auth.employee(); if (me) payslipModal(me.id); };
    const sch = root.querySelector('[data-action="dash-schedule"]');
    if (sch) sch.onclick = () => { toast(L('تم فتح جدول الورديات — اختر الموظف والوردية', 'Shift schedule opened — choose an employee and shift')); App.go('#/shifts'); };
    const clk = root.querySelector('[data-action="dash-clock"]');
    if (clk) clk.onclick = () => { const m = Auth.employee(); if (m) openCheckinGPS(m.id); else App.go('#/portal'); };
    $$('[data-go]', root).forEach((b) => b.addEventListener('click', () => App.go(b.dataset.go)));
  },
};

/* Personal dashboard for regular employees: their own data only, never company-wide. */
function employeeHome(me) {
  if (!me) return '';
  const day = HR.refDay();
  const monthKey = todayISO().slice(0, 7);
  const sum = HR.attendanceSummary(me.id, monthKey + '-01', day);
  const pay = HR.payrollFor(me, monthKey);
  const myLeaves = DB.data.leaves.filter((l) => l.employeeId === me.id);
  const myReqs = DB.data.requests.filter((r) => r.employeeId === me.id);
  const used = (t) => myLeaves.filter((l) => l.type === t && l.status === 'approved').reduce((a, l) => a + l.days, 0);
  const types = DB.data.leaveTypes.filter((t) => t.defaultDays > 0);
  const annual = Math.max(0, ((me.leaveBalances && me.leaveBalances.annual) || 21) - used('annual'));
  const log = sum.days.filter((d) => d.status !== 'weekend' && d.status !== 'future').slice(-7).reverse();
  const recent = [
    ...myLeaves.map((l) => ({ title: L('إجازة ' + HR.leaveTypeName(l.type), HR.leaveTypeName(l.type) + ' leave'), status: l.status, date: l.from, icon: 'plane' })),
    ...myReqs.map((r) => ({ title: L('طلب ' + HR.requestTypeName(r.type), HR.requestTypeName(r.type) + ' request'), status: r.status, date: r.from, icon: 'clipboard' })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
  const upcoming = DB.data.holidays.filter((h) => h.date >= day).slice(0, 4);
  const myOt = sum.otMin;

  return `
  <div class="grid g-dash3 mt-3">
    <div class="stack">
      <div class="card">
        <div class="card-head"><div><h3>${L('سجل حضوري', 'My attendance log')}</h3><span class="hint">${L('آخر 7 أيام عمل', 'Last 7 working days')}</span></div><a class="card-link" href="#/attendance">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${L('التاريخ', 'Date')}</th><th>${L('حضور', 'In')}</th><th>${L('انصراف', 'Out')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
          <tbody>${log.length ? log.map((d) => `<tr>
            <td class="nums">${fmtDate(d.date)}</td>
            <td class="nums">${fmtTime(d.in)}</td>
            <td class="nums">${fmtTime(d.out)}</td>
            <td>${statusBadge(d.status)}</td>
          </tr>`).join('') : `<tr><td colspan="4" class="empty">${L('لا توجد سجلات بعد', 'No records yet')}</td></tr>`}</tbody>
        </table></div>
        <div style="padding:12px 18px;border-top:1px solid var(--line-2)" class="row between">
          <span class="tiny muted">${L(`هذا الشهر: ${sum.present} حضور · ${sum.absent} غياب · ${sum.lateMin} دقيقة تأخير`, `This month: ${sum.present} present · ${sum.absent} absent · ${sum.lateMin} late min`)}</span>
          <a class="btn btn-xs btn-soft" href="#/portal">${icon('pin')} ${L('تسجيل الحضور', 'Clock in')}</a>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>${L('رصيد إجازاتي', 'My leave balance')}</h3><a class="card-link" href="#/leaves">${L('طلب إجازة', 'Request leave')} ${icon('arrowLeft')}</a></div>
        ${types.map((t) => {
          const ent = me.leaveBalances[t.id] ?? t.defaultDays;
          const u = used(t.id);
          const rem = Math.max(0, ent - u);
          return `<div style="margin-bottom:11px">
            <div class="bar-row"><span class="bar-label">${esc(HR.leaveTypeName(t.id))}</span><span class="bar-val">${L(`${rem} / ${ent} يوم`, `${rem} / ${ent} days`)}</span></div>
            <div class="progress" style="height:6px"><span style="width:${ent ? Math.max(0, Math.min(100, (rem / ent) * 100)) : 0}%;background:${t.color}"></span></div>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="stack">
      <div class="card">
        <div class="card-head"><div><h3>${L('طلباتي الأخيرة', 'My recent requests')}</h3><span class="hint">${L(`رصيدك ${annual} يوم سنوي`, `${annual} annual days left`)}</span></div><a class="card-link" href="#/requests">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
        ${recent.length ? recent.map((x) => `<div class="list-row">
          <span class="s-ico" style="background:var(--line-2);color:var(--muted)">${icon(x.icon)}</span>
          <div class="l-main"><strong>${esc(x.title)}</strong><span>${fmtDate(x.date)}</span></div>${statusBadge(x.status)}
        </div>`).join('') : `<div class="empty">${L('لا توجد طلبات بعد — ابدأ بطلب إجازة', 'No requests yet — start with a leave request')}</div>`}
        <div style="padding:0 18px 14px"><a class="btn btn-ghost btn-sm" href="#/leaves" style="width:100%">${icon('plus')} ${L('طلب إجازة جديدة', 'New leave request')}</a></div>
      </div>

      <div class="card">
        <div class="card-head"><div><h3>${L('قسيمة راتبي', 'My payslip')}</h3><span class="hint">${L(months()[+monthKey.slice(5) - 1] + ' ' + monthKey.slice(0, 4), months()[+monthKey.slice(5) - 1] + ' ' + monthKey.slice(0, 4))}</span></div>${badge(L('شهري', 'Monthly'), 'brand', true)}</div>
        ${[[L('الأساسي', 'Basic'), pay.basic], [L('البدلات', 'Allowances'), pay.allowances], [L('أوفر تايم', 'Overtime'), pay.otPay], [L('خصومات', 'Deductions'), -(pay.absenceDed + pay.lateDed + pay.insurance + pay.tax)]].map(([k, v]) => `
          <div class="row between" style="padding:5px 0;font-size:12.5px"><span class="muted">${k}</span><strong class="nums" style="color:${v < 0 ? 'var(--red)' : 'var(--ink)'}">${v < 0 ? '−' : ''}${fmtMoney(Math.abs(v))}</strong></div>`).join('')}
        <div class="divider"></div>
        <div class="row between"><strong>${L('الصافي المستحق', 'Net payable')}</strong><strong style="font-size:18px;color:var(--green)">${fmtMoney(pay.net)}</strong></div>
        <button class="btn btn-ghost btn-sm mt-2" style="width:100%" id="dash-slip">${icon('file')} ${L('عرض القسيمة كاملة', 'View full payslip')}</button>
      </div>
    </div>

    <div class="stack">
      <div class="card">
        <div class="card-head"><h3>${L('ملخص الشهر', 'This month')}</h3><span class="hint">${L('أرقامك الشخصية', 'Your own numbers')}</span></div>
        <div class="grid g-2" style="gap:10px">
          <div class="mini-stat"><span>${L('أيام حضور', 'Days present')}</span><strong>${sum.present}<small> ${L('يوم', 'days')}</small></strong></div>
          <div class="mini-stat"><span>${L('أيام غياب', 'Days absent')}</span><strong>${sum.absent}<small> ${L('يوم', 'days')}</small></strong></div>
          <div class="mini-stat"><span>${L('دقائق تأخير', 'Late minutes')}</span><strong>${sum.lateMin}<small> ${L('دقيقة', 'min')}</small></strong></div>
          <div class="mini-stat"><span>${L('ساعات إضافية', 'Overtime')}</span><strong>${Math.round(myOt / 60)}<small> ${L('ساعة', 'hours')}</small></strong></div>
        </div>
        <div class="divider"></div>
        <div class="row between"><span class="small muted">${L('طلبات بانتظار الاعتماد', 'Requests awaiting approval')}</span><span class="badge amber">${myLeaves.filter((l) => l.status === 'pending').length + myReqs.filter((r) => r.status === 'pending').length}</span></div>
      </div>

      <div class="card">
        <div class="card-head"><h3>${L('الإجازات الرسمية القادمة', 'Upcoming public holidays')}</h3></div>
        ${upcoming.length ? upcoming.map((h) => `<div class="list-row">
          <span class="s-ico" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--brand-50);color:var(--brand-700)">${icon('calendar')}</span>
          <div class="l-main"><strong>${esc(h.name)}</strong><span>${fmtDate(h.date)}</span></div>
          <span class="badge brand plain">${days()[parseISO(h.date).getDay()]}</span>
        </div>`).join('') : `<div class="empty">${L('لا توجد إجازات قادمة', 'No upcoming holidays')}</div>`}
      </div>
    </div>
  </div>`;
}

/* ============================== js/pages/employees.js ============================== */
/* ==========================================================================
   SmartHR — Employees (directory + profile)
   ========================================================================== */
'use strict';

const empState = { q: '', dept: '', branch: '', status: '', page: 1, per: 8, view: 'table' };

function empFiltered() {
  const q = empState.q.trim().toLowerCase();
  return DB.data.employees.filter((e) => {
    if (q && !(e.name.toLowerCase().includes(q) || e.code.toLowerCase().includes(q) || e.jobTitle.toLowerCase().includes(q) || e.email.includes(q))) return false;
    if (empState.dept && e.deptId !== empState.dept) return false;
    if (empState.branch && e.branchId !== empState.branch) return false;
    if (empState.status && e.status !== empState.status) return false;
    return true;
  });
}

function empTypeLabel(t) {
  return { full: L('دوام كامل', 'Full-time'), part: L('دوام جزئي', 'Part-time'), contract: L('بعقد', 'Contract'), remote: L('عن بُعد', 'Remote') }[t] || t;
}

function employeesTable() {
  const list = empFiltered();
  const pages = Math.max(1, Math.ceil(list.length / empState.per));
  if (empState.page > pages) empState.page = pages;
  const start = (empState.page - 1) * empState.per;
  const rows = list.slice(start, start + empState.per);
  if (!rows.length) return `<div class="empty">${icon('users')}${L('لا يوجد موظفون مطابقون للفلاتر الحالية', 'No employees match the current filters')}</div>`;
  return `<div class="table-wrap"><table class="table">
    <thead><tr>
      <th>${L('الموظف', 'Employee')}</th><th>${L('القسم', 'Department')}</th><th>${L('الفرع', 'Branch')}</th><th>${L('نوع الدوام', 'Employment')}</th><th>${L('الحالة', 'Status')}</th><th>${L('المرتب الأساسي', 'Basic salary')}</th><th>${L('تاريخ التعيين', 'Join date')}</th><th style="text-align:end">${L('إجراءات', 'Actions')}</th>
    </tr></thead>
    <tbody>${rows.map((e) => `<tr class="clickable" data-emp="${e.id}">
      <td>${userCell(e, e.code + ' · ' + e.jobTitle)}</td>
      <td><span class="badge plain" style="background:${HR.dept(e.deptId)?.color}1A;color:${HR.dept(e.deptId)?.color}">${esc(HR.deptName(e.deptId))}</span></td>
      <td class="t-muted">${esc(HR.branchName(e.branchId))}</td>
      <td class="t-muted">${esc(empTypeLabel(e.type))}</td>
      <td>${statusBadge(e.status)}</td>
      <td class="num">${fmtMoney(e.basic)}</td>
      <td class="t-muted nums">${fmtDate(e.joinDate)}</td>
      <td><div class="actions" onclick="event.stopPropagation()">
        <button class="btn btn-xs btn-ghost" data-edit-emp="${e.id}">${icon('edit')} ${L('تعديل', 'Edit')}</button>
        <button class="btn btn-xs btn-ghost btn-icon-only" data-del-emp="${e.id}" title="${L('حذف', 'Delete')}">${icon('trash')}</button>
      </div></td>
    </tr>`).join('')}</tbody>
  </table></div>
  ${pager(list.length, empState.page, empState.per, 'emp-page')}`;
}

function empForm(e) {
  const isNew = !e;
  e = e || { name: '', jobTitle: '', deptId: 'dev', branchId: 'main', shiftId: 'morning', type: 'full', status: 'active', basic: 12000, phone: '', email: '', joinDate: todayISO(), allowances: { housing: 0, transport: 800, food: 600, other: 0 } };
  const opt = (arr, v, f = 'name') => arr.map((x) => `<option value="${x.id}" ${x.id === v ? 'selected' : ''}>${esc(f === 'name' ? (arr === DB.data.departments ? HR.deptName(x.id) : arr === DB.data.branches ? HR.branchName(x.id) : arr === DB.data.shifts ? HR.shiftName(x.id) : x.name) : x[f])}</option>`).join('');
  return `<form id="emp-form" class="form-grid">
    <div class="field"><label>${L('الاسم بالكامل', 'Full name')}</label><input class="input" name="name" required value="${esc(e.name)}" placeholder="${L('مثال: أحمد محمد علي', 'e.g. Ahmed Mohamed Ali')}"></div>
    <div class="field"><label>${L('المسمى الوظيفي', 'Job title')}</label><input class="input" name="jobTitle" required value="${esc(e.jobTitle)}" placeholder="${L('مثال: Frontend Developer', 'e.g. Frontend Developer')}"></div>
    <div class="field"><label>${L('القسم', 'Department')}</label><select class="select" name="deptId">${opt(DB.data.departments, e.deptId)}</select></div>
    <div class="field"><label>${L('الفرع', 'Branch')}</label><select class="select" name="branchId">${opt(DB.data.branches, e.branchId)}</select></div>
    <div class="field"><label>${L('الوردية', 'Shift')}</label><select class="select" name="shiftId">${opt(DB.data.shifts, e.shiftId)}</select></div>
    <div class="field"><label>${L('نوع الدوام', 'Employment type')}</label><select class="select" name="type">
      ${['full', 'part', 'contract', 'remote'].map((t) => `<option value="${t}" ${e.type === t ? 'selected' : ''}>${empTypeLabel(t)}</option>`).join('')}
    </select></div>
    <div class="field"><label>${L('الحالة', 'Status')}</label><select class="select" name="status">
      <option value="active" ${e.status === 'active' ? 'selected' : ''}>${L('نشط', 'Active')}</option>
      <option value="onleave" ${e.status === 'onleave' ? 'selected' : ''}>${L('في إجازة', 'On leave')}</option>
      <option value="inactive" ${e.status === 'inactive' ? 'selected' : ''}>${L('موقوف', 'Suspended')}</option>
    </select></div>
    <div class="field"><label>${L('تاريخ التعيين', 'Join date')}</label><input class="input" type="date" name="joinDate" value="${e.joinDate}"></div>
    <div class="field"><label>${L('المرتب الأساسي (ج.م)', 'Basic salary (EGP)')}</label><input class="input" type="number" name="basic" min="0" step="100" value="${e.basic}"></div>
    <div class="field"><label>${L('رقم الموبايل', 'Mobile number')}</label><input class="input" name="phone" value="${esc(e.phone)}" placeholder="01000000000"></div>
    <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" value="${esc(e.email)}" placeholder="name@smarthr.co"></div>
    <div class="field"><label>${L('بدل السكن', 'Housing allowance')}</label><input class="input" type="number" name="housing" value="${e.allowances.housing || 0}"></div>
    <div class="field"><label>${L('بدل المواصلات', 'Transport allowance')}</label><input class="input" type="number" name="transport" value="${e.allowances.transport || 0}"></div>
    <div class="field"><label>${L('بدل الطعام', 'Food allowance')}</label><input class="input" type="number" name="food" value="${e.allowances.food || 0}"></div>
    <div class="field"><label>${L('بدلات أخرى', 'Other allowances')}</label><input class="input" type="number" name="other" value="${e.allowances.other || 0}"></div>
  </form>`;
}

Pages.employees = {
  title: 'الموظفين',
  render(params) {
    if (!Auth.canManage() && !(params && params[0])) {
      const me = Auth.employee();
      return me ? employeeProfile(me.id) : `<div class="empty">${L('لا يوجد ملف موظف مرتبط بحسابك', 'No employee profile is linked to your account')}</div>`;
    }
    if (params && params[0]) return employeeProfile(params[0]);
    const all = DB.data.employees;
    const active = all.filter((e) => e.status === 'active').length;
    const onleave = all.filter((e) => e.status === 'onleave').length;
    const avg = Math.round(all.reduce((a, e) => a + e.basic, 0) / all.length);
    return `
    ${pageHead(L('الموظفين', 'Employees'), L(`إدارة بيانات ${all.length} موظف موزعين على ${DB.data.branches.length} فروع و${DB.data.departments.length} أقسام`, `Managing ${all.length} employees across ${DB.data.branches.length} branches and ${DB.data.departments.length} departments`), `
      <button class="btn btn-ghost" id="emp-export">${icon('download')} ${L('تصدير Excel', 'Export Excel')}</button>
      <button class="btn btn-primary" id="emp-add">${icon('userPlus')} ${L('إضافة موظف', 'Add employee')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي الموظفين', 'Total employees')}</span>${icon('users', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${all.length}</div><span class="tiny text-green">${L('+3 هذا الشهر', '+3 this month')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('على رأس العمل', 'Active')}</span>${icon('check', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${active}</div><span class="tiny muted">${L(`${Math.round((active / all.length) * 100)}% من الفريق`, `${Math.round((active / all.length) * 100)}% of the team`)}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('في إجازة', 'On leave')}</span>${icon('plane', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${onleave}</div><span class="tiny muted">${L('إجازات معتمدة', 'Approved leaves')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط المرتب الأساسي', 'Average basic salary')}</span>${icon('wallet', 'text-teal')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(avg)}</div><span class="tiny muted">${L('شهريًا', 'per month')}</span></div>
    </div>

    <div class="card flush">
      <div style="padding:16px 18px">
        <div class="toolbar" style="margin-bottom:0">
          <div class="input-group" style="flex:1;min-width:240px">${icon('search')}<input class="input" id="emp-q" placeholder="${L('ابحث بالاسم، الكود، المسمى الوظيفي…', 'Search by name, code, or job title…')}" value="${esc(empState.q)}"></div>
          <select class="select" id="emp-dept" style="width:auto;min-width:150px">
            <option value="">${L('كل الأقسام', 'All departments')}</option>
            ${DB.data.departments.map((d) => `<option value="${d.id}" ${empState.dept === d.id ? 'selected' : ''}>${esc(HR.deptName(d.id))}</option>`).join('')}
          </select>
          <select class="select" id="emp-branch" style="width:auto;min-width:150px">
            <option value="">${L('كل الفروع', 'All branches')}</option>
            ${DB.data.branches.map((b) => `<option value="${b.id}" ${empState.branch === b.id ? 'selected' : ''}>${esc(HR.branchName(b.id))}</option>`).join('')}
          </select>
          <select class="select" id="emp-status" style="width:auto;min-width:130px">
            <option value="">${L('كل الحالات', 'All statuses')}</option>
            <option value="active" ${empState.status === 'active' ? 'selected' : ''}>${L('نشط', 'Active')}</option>
            <option value="onleave" ${empState.status === 'onleave' ? 'selected' : ''}>${L('في إجازة', 'On leave')}</option>
            <option value="inactive" ${empState.status === 'inactive' ? 'selected' : ''}>${L('موقوف', 'Suspended')}</option>
          </select>
        </div>
      </div>
      <div id="emp-table">${employeesTable()}</div>
    </div>`;
  },
  mount(root) {
    const refresh = () => { $('#emp-table').innerHTML = employeesTable(); bindRows(); };
    const bindRows = () => {
      $$('#emp-table [data-emp]').forEach((tr) => tr.addEventListener('click', () => App.go('#/employees/' + tr.dataset.emp)));
      $$('#emp-table [data-edit-emp]').forEach((b) => b.onclick = () => openEmpModal(DB.data.employees.find((e) => e.id === b.dataset.editEmp)));
      $$('#emp-table [data-del-emp]').forEach((b) => b.onclick = () => {
        const e = DB.data.employees.find((x) => x.id === b.dataset.delEmp);
        confirmDialog({ title: L('حذف موظف', 'Delete employee'), message: L(`هل تريد حذف ${e.name} نهائيًا؟ سيتم حذف كل سجلاته المرتبطة.`, `Delete ${e.name} permanently? All related records will be removed.`), confirmText: L('حذف', 'Delete'), onConfirm: () => { DB.data.employees = DB.data.employees.filter((x) => x.id !== e.id); DB.save(); toast(L('تم حذف الموظف', 'Employee deleted')); App.refresh(); } });
      });
      $$('#emp-table [data-action="emp-page"]').forEach((b) => b.onclick = () => { empState.page = +b.dataset.page; refresh(); });
    };
    bindRows();
    $('#emp-q').oninput = (e) => { empState.q = e.target.value; empState.page = 1; refresh(); };
    ['dept', 'branch', 'status'].forEach((k) => {
      $('#emp-' + k).onchange = (e) => { empState[k] = e.target.value; empState.page = 1; refresh(); };
    });
    $('#emp-add').onclick = () => openEmpModal(null);
    $('#emp-export').onclick = () => {
      const rows = empFiltered().map((e) => [e.code, e.name, e.jobTitle, HR.deptName(e.deptId), HR.branchName(e.branchId), empTypeLabel(e.type), statusMeta(e.status)[0], e.basic, e.joinDate]);
      exportTable('employees.csv', [L('الكود', 'Code'), L('الاسم', 'Name'), L('المسمى', 'Title'), L('القسم', 'Department'), L('الفرع', 'Branch'), L('نوع الدوام', 'Employment'), L('الحالة', 'Status'), L('المرتب', 'Salary'), L('تاريخ التعيين', 'Join date')], rows);
    };
  },
};

function openEmpModal(e) {
  const isNew = !e;
  openModal({
    title: isNew ? L('إضافة موظف جديد', 'Add new employee') : L('تعديل بيانات الموظف', 'Edit employee'),
    sub: isNew ? L('أدخل البيانات الأساسية — يمكنك استكمال الملف لاحقًا', 'Enter the basic details — you can complete the profile later') : e.code + ' · ' + e.name,
    size: 'wide',
    body: empForm(e),
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn btn-primary" id="emp-save">${isNew ? L('إضافة الموظف', 'Add employee') : L('حفظ التعديلات', 'Save changes')}</button>`,
    onMount: (root) => {
      root.querySelector('#emp-save').onclick = () => {
        const f = root.querySelector('#emp-form');
        if (!f.reportValidity()) return;
        const fd = new FormData(f);
        const data = Object.fromEntries(fd.entries());
        const patch = {
          name: data.name, jobTitle: data.jobTitle, deptId: data.deptId, branchId: data.branchId, shiftId: data.shiftId,
          type: data.type, status: data.status, joinDate: data.joinDate, basic: +data.basic, phone: data.phone, email: data.email,
          allowances: { housing: +data.housing, transport: +data.transport, food: +data.food, other: +data.other },
        };
        if (isNew) {
          const n = DB.data.employees.length + 1;
          DB.data.employees.push({
            id: 'emp_' + Date.now().toString(36), code: 'EMP-' + (1000 + n), latin: (data.email || 'user').split('@')[0],
            name: patch.name, jobTitle: patch.jobTitle, deptId: patch.deptId, branchId: patch.branchId, shiftId: patch.shiftId,
            type: patch.type, status: patch.status, joinDate: patch.joinDate, basic: patch.basic, allowances: patch.allowances,
            deductions: [], phone: patch.phone, email: patch.email, nationalId: '', birthDate: '1995-01-01', gender: 'm', marital: 'أعزب',
            address: '—', emergency: { name: '—', phone: '—', relation: '—' }, bank: { name: '—', iban: '—' }, managerId: null,
            lateRate: 0.15, otRate: 0.12, leaveBalances: { annual: 21, sick: 14, casual: 7, unpaid: 0, maternity: 90 },
            docs: [], createdAt: Date.now(),
          });
          toast(L('تمت إضافة الموظف بنجاح', 'Employee added successfully'));
        } else {
          Object.assign(e, patch, { allowances: { ...e.allowances, ...patch.allowances } });
          toast(L('تم حفظ التعديلات', 'Changes saved'));
        }
        DB.save(); closeModal(); App.refresh();
      };
    },
  });
}

/* ------------------------------- profile -------------------------------- */
function employeeProfile(id) {
  const e = HR.emp(id);
  if (!e) return `<div class="empty">${L('الموظف غير موجود', 'Employee not found')}</div>`;
  const selfOnly = !Auth.canManage();
  const from = iso(addDays(new Date(), -30));
  const sum = HR.attendanceSummary(e.id, from, todayISO());
  const myLeaves = DB.data.leaves.filter((l) => l.employeeId === e.id);
  const approvedLeaves = myLeaves.filter((l) => l.status === 'approved');
  const myReq = DB.data.requests.filter((r) => r.employeeId === e.id);
  const used = (t) => approvedLeaves.filter((l) => l.type === t).reduce((a, l) => a + l.days, 0);
  const pay = HR.payrollFor(e, todayISO().slice(0, 7));
  const mgr = e.managerId ? HR.emp(e.managerId) : null;
  const monthList = [];
  for (let i = 0; i < 6; i++) { const d = new Date(); d.setMonth(d.getMonth() - i); monthList.push(iso(d).slice(0, 7)); }

  return `
  <div class="row between mb-2" style="flex-wrap:wrap;gap:8px">
    <a class="btn btn-ghost btn-sm" href="${selfOnly ? '#/portal' : '#/employees'}">${icon('arrowRight')} ${L(selfOnly ? 'رجوع للبوابة' : 'رجوع للقائمة', selfOnly ? 'Back to portal' : 'Back to list')}</a>
    <div class="row" style="gap:6px">
      <button class="btn btn-ghost btn-sm" id="pr-print">${icon('printer')} ${L('طباعة الملف', 'Print profile')}</button>
      ${selfOnly ? '' : `<button class="btn btn-ghost btn-sm" id="pr-edit">${icon('edit')} ${L('تعديل', 'Edit')}</button>`}
      <button class="btn btn-primary btn-sm" id="pr-leave">${icon('plane')} ${L('طلب إجازة', 'Request leave')}</button>
    </div>
  </div>

  <div class="profile-hero mb-3">
    ${avatar(e.name, 84)}
    <div class="p-main">
      <h2>${esc(e.name)} ${statusBadge(e.status)}</h2>
      <div class="p-sub">${esc(e.jobTitle)} · ${esc(HR.deptName(e.deptId))} · ${esc(HR.branchName(e.branchId))}</div>
      <div class="p-tags">
        <span class="badge navy plain">${e.code}</span>
        <span class="badge purple plain">${empTypeLabel(e.type)}</span>
        <span class="badge brand plain">${esc(HR.shiftName(e.shiftId))}</span>
        <span class="badge plain">${icon('calendar')} ${L('تعيين', 'Joined')} ${fmtDate(e.joinDate)}</span>
      </div>
    </div>
    <div class="p-actions">
      <div class="mini-stat" style="min-width:96px"><span>${L('الحضور 30 يوم', 'Attendance 30d')}</span><strong>${sum.present}<small> ${L('يوم', 'days')}</small></strong></div>
      <div class="mini-stat" style="min-width:96px"><span>${L('ساعات إضافية', 'Overtime')}</span><strong>${Math.round(sum.otMin / 60)}<small> ${L('ساعة', 'hours')}</small></strong></div>
      <div class="mini-stat" style="min-width:96px"><span>${L('صافي الراتب', 'Net salary')}</span><strong style="font-size:13px">${fmtMoney(pay.net)}</strong></div>
    </div>
  </div>

  <div class="tabs" id="pr-tabs">
    <button class="tab active" data-tab="overview">${L('نظرة عامة', 'Overview')}</button>
    <button class="tab" data-tab="attendance">${L('الحضور والانصراف', 'Attendance')}</button>
    <button class="tab" data-tab="leaves">${L('الإجازات', 'Leaves')}</button>
    <button class="tab" data-tab="payroll">${L('المرتبات', 'Payroll')}</button>
    <button class="tab" data-tab="docs">${L('المستندات', 'Documents')}</button>
    <button class="tab" data-tab="requests">${L('الطلبات', 'Requests')}</button>
  </div>

  <div class="tabpane" data-pane="overview">
    <div class="grid g-2">
      <div class="card">
        <div class="card-head"><h3>${L('البيانات الشخصية', 'Personal details')}</h3></div>
        <dl class="kv">
          <div><dt>${L('الرقم القومي', 'National ID')}</dt><dd class="nums">${esc(e.nationalId || '—')}</dd></div>
          <div><dt>${L('تاريخ الميلاد', 'Date of birth')}</dt><dd>${fmtDate(e.birthDate)}</dd></div>
          <div><dt>${L('الجنس', 'Gender')}</dt><dd>${e.gender === 'f' ? L('أنثى', 'Female') : L('ذكر', 'Male')}</dd></div>
          <div><dt>${L('الحالة الاجتماعية', 'Marital status')}</dt><dd>${esc(HR.maritalName(e.marital))}</dd></div>
          <div><dt>${L('العنوان', 'Address')}</dt><dd>${esc(e.address)}</dd></div>
          <div><dt>${L('المدير المباشر', 'Direct manager')}</dt><dd>${mgr ? esc(mgr.name) : '—'}</dd></div>
        </dl>
        <div class="divider"></div>
        <div class="card-head"><h3>${L('بيانات التواصل', 'Contact details')}</h3></div>
        <dl class="kv">
          <div><dt>${L('الموبايل', 'Mobile')}</dt><dd class="nums">${esc(e.phone)}</dd></div>
          <div><dt>${L('البريد الإلكتروني', 'Email')}</dt><dd style="direction:ltr;text-align:start">${esc(e.email)}</dd></div>
          <div><dt>${L('جهة اتصال للطوارئ', 'Emergency contact')}</dt><dd>${esc(e.emergency.name)} (${esc(e.emergency.relation)})</dd></div>
          <div><dt>${L('هاتف الطوارئ', 'Emergency phone')}</dt><dd class="nums">${esc(e.emergency.phone)}</dd></div>
        </dl>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${L('البيانات الوظيفية', 'Job details')}</h3></div>
          <dl class="kv">
            <div><dt>${L('المسمى الوظيفي', 'Job title')}</dt><dd>${esc(e.jobTitle)}</dd></div>
            <div><dt>${L('القسم', 'Department')}</dt><dd>${esc(HR.deptName(e.deptId))}</dd></div>
            <div><dt>${L('الفرع', 'Branch')}</dt><dd>${esc(HR.branchName(e.branchId))}</dd></div>
            <div><dt>${L('الوردية', 'Shift')}</dt><dd>${esc(HR.shiftName(e.shiftId))}</dd></div>
            <div><dt>${L('المرتب الأساسي', 'Basic salary')}</dt><dd>${fmtMoney(e.basic)}</dd></div>
            <div><dt>${L('إجمالي البدلات', 'Total allowances')}</dt><dd>${fmtMoney(pay.allowances)}</dd></div>
            <div><dt>${L('البنك', 'Bank')}</dt><dd>${esc(e.bank.name)}</dd></div>
            <div><dt>IBAN</dt><dd style="direction:ltr;text-align:start;font-size:11px">${esc(e.bank.iban)}</dd></div>
          </dl>
        </div>
        <div class="card">
          <div class="card-head"><h3>${L('أرصدة الإجازات', 'Leave balances')}</h3><a class="card-link" href="#/leaves">${L('إدارة', 'Manage')}</a></div>
          ${DB.data.leaveTypes.map((t) => {
            const ent = e.leaveBalances[t.id] ?? t.defaultDays;
            const u = used(t.id);
            const pct = ent ? Math.min(100, Math.round((u / ent) * 100)) : 0;
            return `<div style="margin-bottom:11px">
              <div class="bar-row"><span class="bar-label">${esc(HR.leaveTypeName(t.id))}</span><span class="bar-val">${L(`${u} / ${ent} يوم`, `${u} / ${ent} days`)}</span></div>
              <div class="progress" style="height:6px"><span style="width:${pct}%;background:${t.color}"></span></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  </div>

  <div class="tabpane hidden" data-pane="attendance">
    <div class="grid g-4 mb-3">
      <div class="mini-stat"><span>${L('أيام حضور', 'Days present')}</span><strong>${sum.present}<small> ${L('يوم', 'days')}</small></strong></div>
      <div class="mini-stat"><span>${L('أيام غياب', 'Days absent')}</span><strong>${sum.absent}<small> ${L('يوم', 'days')}</small></strong></div>
      <div class="mini-stat"><span>${L('دقائق تأخير', 'Late minutes')}</span><strong>${sum.lateMin}<small> ${L('دقيقة', 'min')}</small></strong></div>
      <div class="mini-stat"><span>${L('ساعات إضافية', 'Overtime')}</span><strong>${Math.round(sum.otMin / 60)}<small> ${L('ساعة', 'hours')}</small></strong></div>
    </div>
    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 0"><h3>${L('سجل آخر 30 يوم', 'Last 30 days log')}</h3><a class="card-link" href="#/attendance">${L('السجل الكامل', 'Full log')}</a></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('التاريخ', 'Date')}</th><th>${L('اليوم', 'Day')}</th><th>${L('الحضور', 'Clock-in')}</th><th>${L('الانصراف', 'Clock-out')}</th><th>${L('ساعات العمل', 'Work hours')}</th><th>${L('التأخير', 'Late')}</th><th>${L('إضافي', 'Overtime')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
        <tbody>${sum.days.filter((d) => d.status !== 'weekend' && d.status !== 'future').slice(-14).reverse().map((d) => `
          <tr><td class="nums">${fmtDate(d.date)}</td><td class="t-muted">${days()[parseISO(d.date).getDay()]}</td>
          <td class="nums">${fmtTime(d.in)}</td><td class="nums">${fmtTime(d.out)}</td>
          <td class="nums">${fmtHours(d.minutes)}</td><td class="nums ${d.late ? 'text-red' : 't-muted'}">${d.late ? L(`${d.late} د`, `${d.late} m`) : '—'}</td>
          <td class="nums">${d.ot ? fmtHours(d.ot) : '—'}</td><td>${statusBadge(d.status)}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>
  </div>

  <div class="tabpane hidden" data-pane="leaves">
    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('طلبات الإجازات', 'Leave requests')}</h3><span class="hint">${L(`${myLeaves.length} طلب`, `${myLeaves.length} requests`)}</span></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('النوع', 'Type')}</th><th>${L('من', 'From')}</th><th>${L('إلى', 'To')}</th><th>${L('الأيام', 'Days')}</th><th>${L('السبب', 'Reason')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
        <tbody>${myLeaves.length ? myLeaves.map((l) => {
          return `<tr><td class="t-strong">${esc(HR.leaveTypeName(l.type))}</td><td class="nums">${fmtDate(l.from)}</td><td class="nums">${fmtDate(l.to)}</td><td class="num">${l.days}</td><td class="t-muted">${esc(l.reason)}</td><td>${statusBadge(l.status)}</td></tr>`;
        }).join('') : `<tr><td colspan="6" class="empty">${L('لا توجد إجازات مسجلة', 'No leaves recorded')}</td></tr>`}</tbody>
      </table></div>
    </div>
  </div>

  <div class="tabpane hidden" data-pane="payroll">
    <div class="grid g-2">
      <div class="card">
        <div class="card-head"><h3>${L('قسيمة الراتب', 'Payslip')} — ${months()[new Date().getMonth()]} ${new Date().getFullYear()}</h3><span class="badge green">${L('محسوبة', 'Calculated')}</span></div>
        ${[[L('المرتب الأساسي', 'Basic salary'), pay.basic], [L('البدلات', 'Allowances'), pay.allowances], [L('الأوفر تايم', 'Overtime') + ' (' + L(`${pay.otHours} ساعة`, `${pay.otHours} hours`) + ')', pay.otPay], [L('خصم الغياب', 'Absence deduction'), -pay.absenceDed], [L('خصم التأخير', 'Late deduction'), -pay.lateDed], [L('التأمينات الاجتماعية', 'Social insurance'), -pay.insurance], [L('ضريبة الدخل', 'Income tax'), -pay.tax]].map(([k, v]) => `
          <div class="row between" style="padding:5px 0;font-size:12.5px"><span class="muted">${k}</span><strong class="nums" style="color:${v < 0 ? 'var(--red)' : 'var(--ink)'}">${v < 0 ? '−' : ''}${fmtMoney(Math.abs(v))}</strong></div>`).join('')}
        <div class="divider"></div>
        <div class="row between"><strong>${L('الصافي المستحق', 'Net payable')}</strong><strong style="font-size:18px;color:var(--green)">${fmtMoney(pay.net)}</strong></div>
        <button class="btn btn-ghost mt-2" style="width:100%" id="pr-pay">${icon('printer')} ${L('طباعة القسيمة', 'Print payslip')}</button>
      </div>
      <div class="card">
        <div class="card-head"><h3>${L('آخر 6 أشهر', 'Last 6 months')}</h3></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${L('الشهر', 'Month')}</th><th>${L('الأساسي', 'Basic')}</th><th>${L('الصافي', 'Net')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
          <tbody>${monthList.map((m) => {
            const p = HR.payrollFor(e, m);
            const label = months()[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
            return `<tr><td class="t-strong">${label}</td><td class="nums">${fmtMoney(p.basic)}</td><td class="num">${fmtMoney(p.net)}</td><td>${badge(L('مدفوع', 'Paid'), 'green')}</td></tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>
    </div>
  </div>

  <div class="tabpane hidden" data-pane="docs">
    <div class="card">
      <div class="card-head"><h3>${L('مستندات الموظف', 'Employee documents')}</h3>${selfOnly ? '' : `<button class="btn btn-sm btn-ghost" id="pr-upload">${icon('upload')} ${L('رفع مستند', 'Upload document')}</button>`}</div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('المستند', 'Document')}</th><th>${L('النوع', 'Type')}</th><th>${L('تاريخ الإضافة', 'Added on')}</th><th>${L('الحجم', 'Size')}</th><th></th></tr></thead>
        <tbody>${e.docs.map((d) => `<tr><td class="t-strong">${esc(d.name)}</td><td class="t-muted">${d.type === 'contract' ? L('عقد', 'Contract') : d.type === 'id' ? L('هوية', 'ID') : L('شهادة', 'Certificate')}</td><td class="nums">${fmtDate(d.date)}</td><td class="t-muted">${d.size}</td><td style="text-align:end"><button class="btn btn-xs btn-ghost">${icon('download')} ${L('تحميل', 'Download')}</button></td></tr>`).join('')}</tbody>
      </table></div>
    </div>
  </div>

  <div class="tabpane hidden" data-pane="requests">
    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('طلبات الموظف', 'Employee requests')}</h3></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الطلب', 'Request')}</th><th>${L('النوع', 'Type')}</th><th>${L('التاريخ', 'Date')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
        <tbody>${myReq.length ? myReq.map((r) => `<tr><td class="t-strong">${esc(r.title)}</td><td class="t-muted">${esc(HR.requestTypeName(r.type))}</td><td class="nums">${fmtDate(r.from)}</td><td>${statusBadge(r.status)}</td></tr>`).join('') : `<tr><td colspan="4" class="empty">${L('لا توجد طلبات', 'No requests')}</td></tr>`}</tbody>
      </table></div>
    </div>
  </div>`;
}

Pages.employees_page = {};

/* profile mount is handled by the same page module */
const _empMount = Pages.employees.mount;
Pages.employees.mount = function (root, params) {
  if (!(params && params[0])) { _empMount.call(this, root, params); return; }
  const id = params[0];
  const e = HR.emp(id);
  if (!e) return;
  if ($('#pr-edit')) $('#pr-edit').onclick = () => openEmpModal(e);
  $('#pr-print').onclick = () => window.print();
  $('#pr-leave').onclick = () => { App.go('#/leaves'); };
  $$('#pr-tabs .tab').forEach((t) => t.onclick = () => {
    $$('#pr-tabs .tab').forEach((x) => x.classList.toggle('active', x === t));
    $$('.tabpane').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== t.dataset.tab));
  });
  $('#pr-pay').onclick = () => window.print();
  if ($('#pr-upload')) $('#pr-upload').onclick = () => toast(L('تم فتح نافذة رفع المستند (تجريبي)', 'Upload dialog opened (demo)'));
};

/* ============================== js/pages/orgchart.js ============================== */
/* ==========================================================================
   SmartHR — Organization chart (departments & reporting lines)
   ========================================================================== */
'use strict';

function deptManager(deptId) {
  const list = DB.data.employees.filter((e) => e.deptId === deptId && e.status !== 'inactive');
  return list.find((e) => /Manager|مدير|Head|Lead/i.test(e.jobTitle)) || list[0] || null;
}

Pages.orgchart = {
  title: 'الهيكل التنظيمي',
  render() {
    const db = DB.data;
    const emps = HR.activeEmployees();
    const heads = db.departments.map((d) => deptManager(d.id)).filter(Boolean);
    const avg = emps.length ? (emps.length / db.departments.length).toFixed(1) : 0;

    const deptCards = db.departments.map((d) => {
      const list = emps.filter((e) => e.deptId === d.id);
      const mgr = deptManager(d.id);
      const shown = list.slice(0, 6);
      return `<div class="org-dept" style="border-top:3px solid ${d.color}">
        <div class="org-dept-head">
          <span class="org-dot" style="background:${d.color}1A;color:${d.color}">${icon('layers')}</span>
          <div style="min-width:0"><strong>${esc(HR.deptName(d.id))}</strong><span>${L(`${list.length} موظف`, `${list.length} employees`)}</span></div>
          <span class="badge plain" style="background:${d.color}1A;color:${d.color}">${mgr ? L('مدير', 'Manager') : L('بدون مدير', 'No manager')}</span>
        </div>
        ${mgr ? `<div class="org-manager">
          ${avatar(mgr.name, 40)}
          <div style="min-width:0"><strong>${esc(mgr.name)}</strong><span>${esc(mgr.jobTitle)}</span></div>
          <span class="org-crown" title="${L('مدير القسم', 'Department manager')}">${icon('award')}</span>
        </div>` : `<div class="tiny muted" style="padding:8px 0">${L('لا يوجد مدير معيّن', 'No manager assigned')}</div>`}
        <div class="org-members">
          <div class="avatar-group">${shown.map((e) => avatar(e.name, 28)).join('')}${list.length > 6 ? `<span class="avatar avatar-28" style="background:var(--line-2);color:var(--muted)">+${list.length - 6}</span>` : ''}</div>
          <a class="card-link" href="#/employees">${L('عرض الفريق', 'View team')} ${icon('arrowLeft')}</a>
        </div>
      </div>`;
    }).join('');

    return `
    ${pageHead(L('الهيكل التنظيمي', 'Org Chart'), L(`هيكل ${db.departments.length} أقسام و${emps.length} موظف — المديرون وخطوط الإشراف في مكان واحد`, `A structure of ${db.departments.length} departments and ${emps.length} employees — managers and reporting lines in one place`), `
      <button class="btn btn-ghost" id="org-export">${icon('download')} ${L('تصدير الهيكل', 'Export chart')}</button>
      <a class="btn btn-primary" href="#/employees">${icon('users')} ${L('إدارة الفريق', 'Manage team')}</a>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('عدد الأقسام', 'Departments')}</span>${icon('sitemap', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${db.departments.length}</div><span class="tiny muted">${L('قسم تشغيلي', 'operational departments')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('المديرون', 'Managers')}</span>${icon('award', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${heads.length}</div><span class="tiny muted">${L('مدير قسم', 'department managers')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي الموظفين', 'Total employees')}</span>${icon('users', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${emps.length}</div><span class="tiny muted">${L('على رأس العمل', 'active on the job')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط حجم القسم', 'Average department size')}</span>${icon('layers', 'text-purple')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avg}</div><span class="tiny muted">${L('موظف / قسم', 'employees / department')}</span></div>
    </div>

    <div class="org-root card">
      <div class="brand-logo" style="width:52px;height:52px;border-radius:15px">${icon('building')}</div>
      <div style="flex:1;min-width:0">
        <h2 style="font-size:18px;font-weight:800">${esc(db.company.name)}</h2>
        <p class="small muted">${esc(db.company.legal)} · ${L(`${emps.length} موظف`, `${emps.length} employees`)} · ${L(`${db.branches.length} فروع`, `${db.branches.length} branches`)}</p>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <span class="badge brand plain">${L('الإدارة العليا', 'Executive management')}</span>
        <span class="badge navy plain">${L(`${db.departments.length} أقسام`, `${db.departments.length} departments`)}</span>
      </div>
    </div>

    <div class="org-grid">${deptCards}</div>`;
  },
  mount() {
    $('#org-export').onclick = () => {
      const rows = DB.data.departments.map((d) => {
        const list = DB.data.employees.filter((e) => e.deptId === d.id);
        const mgr = deptManager(d.id);
        return [HR.deptName(d.id), mgr ? mgr.name : '—', list.length, list.map((e) => e.name).join(' | ')];
      });
      exportTable('org-chart.csv', [L('القسم', 'Department'), L('المدير', 'Manager'), L('عدد الموظفين', 'Employees'), L('أعضاء الفريق', 'Team members')], rows);
    };
  },
};

/* ============================== js/pages/documents.js ============================== */
/* ==========================================================================
   SmartHR — Documents & contracts center
   ========================================================================== */
'use strict';

const docState = { q: '', type: '', status: '' };
const DOC_TYPE_KEYS = ['contract', 'id', 'cert', 'other'];

function docTypeName(k) {
  return {
    contract: L('عقد عمل', 'Employment contract'),
    id: L('هوية / إقامة', 'ID / residency'),
    cert: L('شهادة', 'Certificate'),
    other: L('مستند آخر', 'Other document'),
  }[k] || k;
}

function docStatusName(s) {
  return s === 'expired' ? L('منتهي', 'Expired') : s === 'expiring' ? L('قرب الانتهاء', 'Expiring soon') : L('ساري', 'Valid');
}

function docRecords() {
  const out = [];
  DB.data.employees.forEach((e) => (e.docs || []).forEach((d, i) => {
    const expiry = d.expiry || iso(addDays(new Date(), rnd(e.id + d.name + 'exp', -30, 500)));
    const daysLeft = Math.round((parseISO(expiry) - new Date()) / 864e5);
    const status = daysLeft < 0 ? 'expired' : daysLeft <= 60 ? 'expiring' : 'valid';
    out.push({ key: e.id + '_' + i, emp: e, name: d.name, type: d.type || 'other', issued: d.date, expiry, size: d.size || '—', daysLeft, status });
  }));
  return out.sort((a, b) => a.daysLeft - b.daysLeft);
}

function docFiltered() {
  const q = docState.q.trim();
  return docRecords().filter((d) => {
    if (q && !(d.emp.name.includes(q) || d.name.includes(q) || d.emp.code.includes(q))) return false;
    if (docState.type && d.type !== docState.type) return false;
    if (docState.status && d.status !== docState.status) return false;
    return true;
  });
}

Pages.documents = {
  title: 'المستندات والعقود',
  render() {
    const all = docRecords();
    const valid = all.filter((d) => d.status === 'valid').length;
    const expiring = all.filter((d) => d.status === 'expiring').length;
    const expired = all.filter((d) => d.status === 'expired').length;
    const list = docFiltered();

    return `
    ${pageHead(L('المستندات والعقود', 'Documents & Contracts'), L('أرشيف موحّد لعقود الموظفين والهويات والشهادات مع تنبيهات الانتهاء', 'A unified archive of employee contracts, IDs, and certificates with expiry alerts'), `
      <button class="btn btn-ghost" id="doc-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" id="doc-add">${icon('upload')} ${L('رفع مستند', 'Upload document')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي المستندات', 'Total documents')}</span>${icon('folder', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${all.length}</div><span class="tiny muted">${L('لكل الموظفين', 'for all employees')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('سارية', 'Valid')}</span>${icon('check', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--green)">${valid}</div><span class="tiny muted">${L('صالحة حاليًا', 'currently valid')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('قرب الانتهاء', 'Expiring soon')}</span>${icon('clock', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--amber)">${expiring}</div><span class="tiny muted">${L('خلال 60 يومًا', 'within 60 days')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('منتهية', 'Expired')}</span>${icon('alert', 'text-red')}</div><div style="font-size:24px;font-weight:800;color:var(--red)">${expired}</div><span class="tiny muted">${L('تحتاج تجديد عاجل', 'need urgent renewal')}</span></div>
    </div>

    <div class="card flush">
      <div style="padding:15px 18px">
        <div class="toolbar" style="margin:0">
          <div class="input-group" style="flex:1;min-width:220px">${icon('search')}<input class="input" id="doc-q" placeholder="${L('ابحث باسم الموظف أو المستند…', 'Search by employee or document name…')}" value="${esc(docState.q)}"></div>
          <select class="select" id="doc-type" style="width:auto;min-width:150px">
            <option value="">${L('كل الأنواع', 'All types')}</option>
            ${DOC_TYPE_KEYS.map((k) => `<option value="${k}" ${docState.type === k ? 'selected' : ''}>${esc(docTypeName(k))}</option>`).join('')}
          </select>
          <select class="select" id="doc-status" style="width:auto;min-width:150px">
            <option value="">${L('كل الحالات', 'All statuses')}</option>
            <option value="valid" ${docState.status === 'valid' ? 'selected' : ''}>${L('ساري', 'Valid')}</option>
            <option value="expiring" ${docState.status === 'expiring' ? 'selected' : ''}>${L('قرب الانتهاء', 'Expiring soon')}</option>
            <option value="expired" ${docState.status === 'expired' ? 'selected' : ''}>${L('منتهي', 'Expired')}</option>
          </select>
        </div>
      </div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('المستند', 'Document')}</th><th>${L('الموظف', 'Employee')}</th><th>${L('النوع', 'Type')}</th><th>${L('تاريخ الإصدار', 'Issue date')}</th><th>${L('تاريخ الانتهاء', 'Expiry date')}</th><th>${L('الحجم', 'Size')}</th><th>${L('الحالة', 'Status')}</th><th style="text-align:end">${L('إجراءات', 'Actions')}</th></tr></thead>
        <tbody id="doc-body">${docRows(list)}</tbody>
      </table></div>
    </div>`;
  },
  mount() {
    const refresh = () => { $('#doc-body').innerHTML = docRows(docFiltered()); bind(); };
    const bind = () => {
      $$('[data-doc-renew]').forEach((b) => b.onclick = () => {
        const [empId, idx] = b.dataset.docRenew.split('_');
        const e = HR.emp(empId);
        if (!e || !e.docs[+idx]) return;
        e.docs[+idx].date = todayISO();
        e.docs[+idx].expiry = iso(addDays(new Date(), 365));
        DB.save(); toast(L('تم تجديد المستند لمدة سنة', 'Document renewed for one year')); App.refresh();
      });
      $$('[data-doc-dl]').forEach((b) => b.onclick = () => toast(L('جارٍ تنزيل المستند (نسخة تجريبية)', 'Downloading document (demo)')));
    };
    bind();
    $('#doc-q').oninput = (e) => { docState.q = e.target.value; refresh(); };
    $('#doc-type').onchange = (e) => { docState.type = e.target.value; refresh(); };
    $('#doc-status').onchange = (e) => { docState.status = e.target.value; refresh(); };
    $('#doc-add').onclick = () => docModal();
    $('#doc-export').onclick = () => {
      const rows = docFiltered().map((d) => [d.emp.name, d.emp.code, d.name, docTypeName(d.type), d.issued, d.expiry, docStatusName(d.status)]);
      exportTable('documents.csv', [L('الموظف', 'Employee'), L('الكود', 'Code'), L('المستند', 'Document'), L('النوع', 'Type'), L('الإصدار', 'Issued'), L('الانتهاء', 'Expiry'), L('الحالة', 'Status')], rows);
    };
  },
};

function docRows(list) {
  if (!list.length) return `<tr><td colspan="8" class="empty">${icon('folder')}${L('لا توجد مستندات مطابقة', 'No matching documents')}</td></tr>`;
  return list.map((d) => {
    const tone = d.status === 'expired' ? 'red' : d.status === 'expiring' ? 'amber' : 'green';
    const label = docStatusName(d.status);
    return `<tr>
      <td><div class="row" style="gap:8px"><span class="doc-ico">${icon('file')}</span><strong class="small">${esc(d.name)}</strong></div></td>
      <td>${userCell(d.emp, d.emp.code)}</td>
      <td><span class="badge plain navy">${esc(docTypeName(d.type))}</span></td>
      <td class="nums t-muted">${fmtDate(d.issued)}</td>
      <td class="nums ${d.status === 'expired' ? 'text-red' : d.status === 'expiring' ? 'text-amber' : ''}">${fmtDate(d.expiry)}</td>
      <td class="t-muted">${esc(d.size)}</td>
      <td>${badge(label, tone)}</td>
      <td><div class="actions">
        <button class="btn btn-xs btn-ghost btn-icon-only" data-doc-dl title="${L('تحميل', 'Download')}">${icon('download')}</button>
        <button class="btn btn-xs btn-soft" data-doc-renew="${d.key}">${L('تجديد', 'Renew')}</button>
      </div></td>
    </tr>`;
  }).join('');
}

function docModal() {
  const emps = HR.activeEmployees();
  openModal({
    title: L('رفع مستند جديد', 'Upload new document'), sub: L('أضف مستندًا لملف الموظف — يمكنك التجديد لاحقًا', 'Add a document to the employee file — you can renew it later'),
    body: `<form id="doc-form" class="form-grid">
      <div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="employeeId">${emps.map((e) => `<option value="${e.id}">${esc(e.name)} — ${esc(e.code)}</option>`).join('')}</select></div>
      <div class="field full"><label>${L('اسم المستند', 'Document name')}</label><input class="input" name="name" required placeholder="${L('مثال: عقد العمل 2026', 'e.g. Employment contract 2026')}"></div>
      <div class="field"><label>${L('النوع', 'Type')}</label><select class="select" name="type">${DOC_TYPE_KEYS.map((k) => `<option value="${k}">${esc(docTypeName(k))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('تاريخ الإصدار', 'Issue date')}</label><input class="input" type="date" name="date" value="${todayISO()}"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="doc-save">${L('رفع المستند', 'Upload document')}</button>`,
    onMount: (r) => {
      r.querySelector('#doc-save').onclick = () => {
        const f = r.querySelector('#doc-form'); if (!f.reportValidity()) return;
        const fd = new FormData(f);
        const e = HR.emp(fd.get('employeeId'));
        e.docs = e.docs || [];
        e.docs.push({ name: fd.get('name'), type: fd.get('type'), date: fd.get('date'), expiry: iso(addDays(parseISO(fd.get('date')), 365)), size: '—' });
        DB.save(); closeModal(); toast(L('تم رفع المستند', 'Document uploaded')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/assets.js ============================== */
/* ==========================================================================
   SmartHR — Assets & custody (العهد والأصول)
   ========================================================================== */
'use strict';

const assetState = { q: '', type: '', status: '' };
const ASSET_TYPE_KEYS = ['laptop', 'monitor', 'phone', 'tablet', 'furniture', 'accessory', 'other'];
const ASSET_STATUS_KEYS = ['assigned', 'available', 'maintenance'];

function assetTypeName(k) {
  return {
    laptop: L('لابتوب', 'Laptop'), monitor: L('شاشة', 'Monitor'), phone: L('هاتف', 'Phone'),
    tablet: L('تابلت', 'Tablet'), furniture: L('أثاث', 'Furniture'), accessory: L('ملحقات', 'Accessories'),
    other: L('أخرى', 'Other'),
  }[k] || k;
}

function assetStatusName(k) {
  return { assigned: L('مُسلّم', 'Assigned'), available: L('متاح', 'Available'), maintenance: L('صيانة', 'Maintenance') }[k] || k;
}

function assetFiltered() {
  const q = assetState.q.trim();
  return DB.data.assets.filter((a) => {
    const emp = a.employeeId ? HR.emp(a.employeeId) : null;
    if (q && !(a.name.includes(q) || a.serial.includes(q) || (emp && emp.name.includes(q)))) return false;
    if (assetState.type && a.type !== assetState.type) return false;
    if (assetState.status && a.status !== assetState.status) return false;
    return true;
  });
}

Pages.assets = {
  title: 'العهد والأصول',
  render() {
    const all = DB.data.assets;
    const assigned = all.filter((a) => a.status === 'assigned').length;
    const available = all.filter((a) => a.status === 'available').length;
    const maint = all.filter((a) => a.status === 'maintenance').length;
    const totalValue = all.reduce((s, a) => s + (a.value || 0), 0);
    const list = assetFiltered();

    return `
    ${pageHead(L('العهد والأصول', 'Assets & Custody'), L('تتبّع الأجهزة والعهد المسلّمة للموظفين وقيمتها وحالتها', 'Track devices and assets assigned to employees, their value, and condition'), `
      <button class="btn btn-ghost" id="as-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" id="as-add">${icon('plus')} ${L('أصل جديد', 'New asset')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي الأصول', 'Total assets')}</span>${icon('box', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${all.length}</div><span class="tiny muted">${L(`${fmtMoney(totalValue)} قيمة تقديرية`, `${fmtMoney(totalValue)} estimated value`)}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('مُسلّمة للموظفين', 'Assigned to employees')}</span>${icon('users', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${assigned}</div><span class="tiny muted">${L('عهد حالية', 'current custody')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متاحة', 'Available')}</span>${icon('check', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--green)">${available}</div><span class="tiny muted">${L('جاهزة للتسليم', 'ready to hand over')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('في الصيانة', 'Under maintenance')}</span>${icon('refresh', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--amber)">${maint}</div><span class="tiny muted">${L('تحتاج متابعة', 'need follow-up')}</span></div>
    </div>

    <div class="card flush">
      <div style="padding:15px 18px">
        <div class="toolbar" style="margin:0">
          <div class="input-group" style="flex:1;min-width:220px">${icon('search')}<input class="input" id="as-q" placeholder="${L('ابحث بالاسم، السيريال، أو الموظف…', 'Search by name, serial, or employee…')}" value="${esc(assetState.q)}"></div>
          <select class="select" id="as-type" style="width:auto;min-width:140px">
            <option value="">${L('كل الأنواع', 'All types')}</option>
            ${ASSET_TYPE_KEYS.map((k) => `<option value="${k}" ${assetState.type === k ? 'selected' : ''}>${esc(assetTypeName(k))}</option>`).join('')}
          </select>
          <select class="select" id="as-status" style="width:auto;min-width:140px">
            <option value="">${L('كل الحالات', 'All statuses')}</option>
            ${ASSET_STATUS_KEYS.map((k) => `<option value="${k}" ${assetState.status === k ? 'selected' : ''}>${esc(assetStatusName(k))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الأصل', 'Asset')}</th><th>${L('النوع', 'Type')}</th><th>${L('الرقم التسلسلي', 'Serial number')}</th><th>${L('المُسلَّم إلى', 'Assigned to')}</th><th>${L('تاريخ التسليم', 'Assignment date')}</th><th>${L('الحالة', 'Status')}</th><th>${L('القيمة', 'Value')}</th><th style="text-align:end">${L('إجراءات', 'Actions')}</th></tr></thead>
        <tbody id="as-body">${assetRows(list)}</tbody>
      </table></div>
    </div>`;
  },
  mount() {
    const refresh = () => { $('#as-body').innerHTML = assetRows(assetFiltered()); bind(); };
    const bind = () => {
      $$('[data-as-assign]').forEach((b) => b.onclick = () => assignModal(b.dataset.asAssign));
      $$('[data-as-return]').forEach((b) => b.onclick = () => {
        const a = DB.data.assets.find((x) => x.id === b.dataset.asReturn);
        const emp = a.employeeId ? HR.emp(a.employeeId) : null;
        confirmDialog({ title: L('إرجاع الأصل', 'Return asset'), message: L(`سيتم إرجاع «${a.name}» من ${emp ? emp.name : 'الموظف'} إلى المخزن.`, `“${a.name}” will be returned from ${emp ? emp.name : 'the employee'} to inventory.`), confirmText: L('إرجاع', 'Return'), danger: false, onConfirm: () => {
          a.employeeId = null; a.assigned = null; a.status = 'available'; DB.save(); toast(L('تم إرجاع الأصل للمخزن', 'Asset returned to inventory')); App.refresh();
        } });
      });
      $$('[data-as-fix]').forEach((b) => b.onclick = () => {
        const a = DB.data.assets.find((x) => x.id === b.dataset.asFix);
        a.status = 'available'; a.condition = L('ممتاز', 'Excellent'); DB.save(); toast(L('تم إنهاء الصيانة وتجهيز الأصل', 'Maintenance finished and asset prepared')); App.refresh();
      });
    };
    bind();
    $('#as-q').oninput = (e) => { assetState.q = e.target.value; refresh(); };
    $('#as-type').onchange = (e) => { assetState.type = e.target.value; refresh(); };
    $('#as-status').onchange = (e) => { assetState.status = e.target.value; refresh(); };
    $('#as-add').onclick = () => assetModal();
    $('#as-export').onclick = () => {
      const rows = assetFiltered().map((a) => [a.name, assetTypeName(a.type), a.serial, a.employeeId ? HR.emp(a.employeeId).name : '—', a.assigned || '—', assetStatusName(a.status), a.condition, a.value]);
      exportTable('assets.csv', [L('الأصل', 'Asset'), L('النوع', 'Type'), L('السيريال', 'Serial'), L('الموظف', 'Employee'), L('تاريخ التسليم', 'Assignment date'), L('الحالة', 'Status'), L('الحالة الفنية', 'Condition'), L('القيمة', 'Value')], rows);
    };
  },
};

function assetRows(list) {
  if (!list.length) return `<tr><td colspan="8" class="empty">${icon('box')}${L('لا توجد أصول مطابقة', 'No matching assets')}</td></tr>`;
  return list.map((a) => {
    const emp = a.employeeId ? HR.emp(a.employeeId) : null;
    const tone = a.status === 'assigned' ? 'blue' : a.status === 'available' ? 'green' : 'amber';
    return `<tr>
      <td><div class="row" style="gap:8px"><span class="doc-ico">${icon('box')}</span><div><strong class="small">${esc(a.name)}</strong><div class="tiny muted">${esc(a.condition)}</div></div></div></td>
      <td class="t-muted">${esc(assetTypeName(a.type))}</td>
      <td class="nums t-muted" style="direction:ltr;text-align:start">${esc(a.serial)}</td>
      <td>${emp ? userCell(emp, emp.code) : '<span class="muted">—</span>'}</td>
      <td class="nums t-muted">${a.assigned ? fmtDate(a.assigned) : '—'}</td>
      <td>${badge(assetStatusName(a.status), tone)}</td>
      <td class="num">${fmtMoney(a.value)}</td>
      <td><div class="actions">
        ${a.status === 'assigned' ? `<button class="btn btn-xs btn-ghost" data-as-return="${a.id}">${L('إرجاع', 'Return')}</button>` : ''}
        ${a.status === 'available' ? `<button class="btn btn-xs btn-soft" data-as-assign="${a.id}">${L('تعيين', 'Assign')}</button>` : ''}
        ${a.status === 'maintenance' ? `<button class="btn btn-xs btn-soft" data-as-fix="${a.id}">${L('إنهاء الصيانة', 'Finish maintenance')}</button>` : ''}
      </div></td>
    </tr>`;
  }).join('');
}

function assignModal(assetId) {
  const a = DB.data.assets.find((x) => x.id === assetId);
  const emps = HR.activeEmployees();
  openModal({
    title: L('تعيين أصل لموظف', 'Assign asset to employee'), sub: a.name + ' · ' + a.serial, size: 'narrow',
    body: `<form id="asg-form" class="form-grid">
      <div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="employeeId">${emps.map((e) => `<option value="${e.id}">${esc(e.name)} — ${esc(e.code)}</option>`).join('')}</select></div>
      <div class="field full"><label>${L('تاريخ التسليم', 'Assignment date')}</label><input class="input" type="date" name="date" value="${todayISO()}"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="asg-save">${L('تعيين', 'Assign')}</button>`,
    onMount: (r) => {
      r.querySelector('#asg-save').onclick = () => {
        const fd = new FormData(r.querySelector('#asg-form'));
        a.employeeId = fd.get('employeeId'); a.assigned = fd.get('date'); a.status = 'assigned';
        DB.save(); closeModal(); toast(L('تم تعيين الأصل للموظف', 'Asset assigned to the employee')); App.refresh();
      };
    },
  });
}

function assetModal() {
  openModal({
    title: L('إضافة أصل جديد', 'Add new asset'), sub: L('سجّل جهازًا أو عهدة في مخزن الشركة', 'Register a device or asset in the company inventory'),
    body: `<form id="asset-form" class="form-grid">
      <div class="field full"><label>${L('اسم الأصل', 'Asset name')}</label><input class="input" name="name" required placeholder="${L('مثال: لابتوب Dell XPS', 'e.g. Dell XPS laptop')}"></div>
      <div class="field"><label>${L('النوع', 'Type')}</label><select class="select" name="type">${ASSET_TYPE_KEYS.map((k) => `<option value="${k}">${esc(assetTypeName(k))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('الرقم التسلسلي', 'Serial number')}</label><input class="input" name="serial" placeholder="SN-0000"></div>
      <div class="field"><label>${L('القيمة (ج.م)', 'Value (EGP)')}</label><input class="input" type="number" name="value" min="0" step="100" value="10000"></div>
      <div class="field"><label>${L('الحالة الفنية', 'Condition')}</label><input class="input" name="condition" value="${L('ممتاز', 'Excellent')}"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="asset-save">${L('إضافة', 'Add')}</button>`,
    onMount: (r) => {
      r.querySelector('#asset-save').onclick = () => {
        const f = r.querySelector('#asset-form'); if (!f.reportValidity()) return;
        const fd = new FormData(f);
        DB.data.assets.push({ id: uid('asset'), name: fd.get('name'), type: fd.get('type'), serial: fd.get('serial') || '—', employeeId: null, assigned: null, status: 'available', condition: fd.get('condition') || L('جيد', 'Good'), value: +fd.get('value') || 0 });
        DB.save(); closeModal(); toast(L('تمت إضافة الأصل', 'Asset added')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/attendance.js ============================== */
/* ==========================================================================
   SmartHR — Attendance: daily log + monthly sheet
   ========================================================================== */
'use strict';

const attState = { day: null, branch: '', q: '', tab: 'daily', month: null, dept: '' };

function attDay() { return attState.day || HR.refDay(); }
function attMonth() { return attState.month || todayISO().slice(0, 7); }

/** Employees visible on this page: everyone for HR, only the signed-in employee otherwise. */
function attEmployees() {
  if (Auth.canManage()) return HR.activeEmployees();
  const me = Auth.employee();
  return me ? [me] : [];
}

Pages.attendance = {
  title: 'الحضور والانصراف',
  render() {
    const day = attDay();
    const db = DB.data;
    const emps = attEmployees().filter((e) => (!attState.branch || e.branchId === attState.branch));
    const recs = emps.map((e) => ({ e, r: HR.attendanceFor(e.id, day) }));
    const flat = recs.map((x) => x.r);
    const cnt = (s) => flat.filter((r) => r.status === s).length;
    const present = flat.filter((r) => ['present', 'late'].includes(r.status)).length;
    const expected = present + cnt('absent');
    const rate = expected ? Math.round((present / expected) * 100) : 0;
    const otMin = flat.reduce((a, r) => a + (r.ot || 0), 0);

    return `
    ${pageHead(L('الحضور والانصراف', 'Attendance'), Auth.canManage()
      ? L(`متابعة ${emps.length} موظف · ${fmtDate(day)} · ${days()[parseISO(day).getDay()]}`, `Tracking ${emps.length} employees · ${fmtDate(day)} · ${days()[parseISO(day).getDay()]}`)
      : L(`سجل حضورك الشخصي · ${fmtDate(day)} · ${days()[parseISO(day).getDay()]}`, `Your personal attendance · ${fmtDate(day)} · ${days()[parseISO(day).getDay()]}`), `
      <button class="btn btn-ghost" id="att-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-soft" id="att-face">${icon('camera')} ${L('بصمة الوجه', 'Face ID')}</button>
      <button class="btn btn-soft" id="att-gps">${icon('pin')} ${L('حضور GPS', 'GPS clock-in')}</button>
      ${Auth.canManage() ? `<button class="btn btn-primary" id="att-manual">${icon('plus')} ${L('تسجيل حضور يدوي', 'Manual clock-in')}</button>` : ''}`)}

    <div class="tabs" id="att-tabs">
      <button class="tab ${attState.tab === 'daily' ? 'active' : ''}" data-tab="daily">${L('السجل اليومي', 'Daily log')}</button>
      <button class="tab ${attState.tab === 'monthly' ? 'active' : ''}" data-tab="monthly">${L('كشف الشهر', 'Monthly sheet')}</button>
      <button class="tab ${attState.tab === 'overtime' ? 'active' : ''}" data-tab="overtime">${L('الأوفر تايم', 'Overtime')}</button>
    </div>

    <div id="att-pane">${attState.tab === 'daily' ? attDaily() : attState.tab === 'monthly' ? attMonthly() : attOvertime()}</div>`;
  },
  mount(root) {
    $$('#att-tabs .tab').forEach((t) => t.onclick = () => { attState.tab = t.dataset.tab; App.refresh(); });
    const bindDaily = () => {
      $('#att-date') && ($('#att-date').onchange = (e) => { attState.day = e.target.value; App.refresh(); });
      $('#att-branch') && ($('#att-branch').onchange = (e) => { attState.branch = e.target.value; App.refresh(); });
      $('#att-q') && ($('#att-q').oninput = (e) => { attState.q = e.target.value; $('#att-body').innerHTML = attRows(); bindRowActions(); });
      bindRowActions();
    };
    const bindRowActions = () => {
      $$('[data-att-now]').forEach((b) => b.onclick = () => {
        const id = b.dataset.attNow;
        const now = new Date();
        const mins = now.getHours() * 60 + now.getMinutes();
        const r = HR.attendanceFor(id, attDay());
        if (r.in == null) HR.setAttendance(id, attDay(), { status: 'present', in: mins, out: null, minutes: 0, late: 0, ot: 0 });
        else HR.setAttendance(id, attDay(), { out: mins, minutes: Math.max(0, mins - r.in) });
        toast(L('تم تحديث سجل الحضور', 'Attendance record updated'));
        App.refresh();
      });
      $$('[data-att-edit]').forEach((b) => b.onclick = () => openAttModal(b.dataset.attEdit, attDay()));
    };
    bindDaily();
    $$('[data-ot-ok]').forEach((b) => b.onclick = () => {
      if (!Auth.canManage()) return;
      const o = DB.data.overtime.find((x) => x.id === b.dataset.otOk);
      o.status = 'approved'; o.decidedBy = (Auth.current() && Auth.current().name) || '—'; DB.save(); toast(L('تم اعتماد الأوفر تايم', 'Overtime approved')); App.refresh();
    });
    $$('[data-ot-no]').forEach((b) => b.onclick = () => {
      if (!Auth.canManage()) return;
      const o = DB.data.overtime.find((x) => x.id === b.dataset.otNo);
      o.status = 'rejected'; o.decidedBy = (Auth.current() && Auth.current().name) || '—'; DB.save(); toast(L('تم رفض الطلب', 'Request rejected')); App.refresh();
    });

    if (attState.tab === 'monthly') {
      $('#att-month') && ($('#att-month').onchange = (e) => { attState.month = e.target.value; App.refresh(); });
      $('#att-mbranch') && ($('#att-mbranch').onchange = (e) => { attState.branch = e.target.value; App.refresh(); });
    }
    $('#att-export').onclick = () => {
      if (attState.tab === 'monthly') {
        const [y, m] = attMonth().split('-').map(Number);
        const nDays = daysInMonth(new Date(y, m - 1, 1));
        const head = [L('الموظف', 'Employee'), ...Array.from({ length: nDays }, (_, i) => i + 1), L('حضور', 'Present'), L('غياب', 'Absent'), L('تأخير', 'Late')];
        const rows = attEmployees().map((e) => {
          const cells = [];
          let p = 0, a = 0, l = 0;
          for (let d = 1; d <= nDays; d++) {
            const ds = `${attMonth()}-${pad(d)}`;
            const r = HR.attendanceFor(e.id, ds);
            const code = { present: 'P', late: 'L', absent: 'A', leave: 'V', weekend: 'W' }[r.status] || '';
            if (code === 'P' || code === 'L') p++; if (code === 'A') a++; if (code === 'L') l++;
            cells.push(code);
          }
          return [e.name, ...cells, p, a, l];
        });
        exportTable(`attendance-${attMonth()}.csv`, head, rows);
      } else {
        const day = attDay();
        const rows = attEmployees().map((e) => { const r = HR.attendanceFor(e.id, day); return [e.code, e.name, HR.deptName(e.deptId), r.in != null ? minToTime(r.in) : '', r.out != null ? minToTime(r.out) : '', r.late || 0, r.ot || 0, statusMeta(r.status)[0]]; });
        exportTable(`attendance-${day}.csv`, [L('الكود', 'Code'), L('الموظف', 'Employee'), L('القسم', 'Department'), L('الحضور', 'Clock-in'), L('الانصراف', 'Clock-out'), L('تأخير (د)', 'Late (min)'), L('إضافي (د)', 'Overtime (min)'), L('الحالة', 'Status')], rows);
      }
    };
    $('#att-manual') && ($('#att-manual').onclick = () => openAttModal(null, attDay()));
    $('#att-gps').onclick = () => openCheckinGPS(Auth.employee() ? Auth.employee().id : null);
    $('#att-face').onclick = () => openCheckinFace(Auth.employee() ? Auth.employee().id : null);
  },
};

function attRows() {
  const day = attDay();
  const q = attState.q.trim();
  let emps = attEmployees().filter((e) => (!attState.branch || e.branchId === attState.branch));
  if (q) emps = emps.filter((e) => e.name.includes(q) || e.code.includes(q));
  if (!emps.length) return `<tr><td colspan="9" class="empty">${L('لا يوجد موظفون مطابقون', 'No matching employees')}</td></tr>`;
  return emps.map((e) => {
    const r = HR.attendanceFor(e.id, day);
    const pending = r.status === 'pending' || r.status === 'weekend' || r.in == null;
    const methodTag = r.method === 'gps' ? `<span class="ck-tag">${icon('pin')} GPS</span>`
      : r.method === 'face' ? `<span class="ck-tag">${icon('camera')} ${L('بصمة', 'Face')}</span>` : '';
    return `<tr>
      <td>${userCell(e, HR.deptName(e.deptId))}</td>
      <td class="t-muted">${esc(HR.branchName(e.branchId))}</td>
      <td class="nums">${fmtTime(r.in)} ${methodTag}</td>
      <td class="nums">${fmtTime(r.out)}</td>
      <td class="nums">${r.minutes ? fmtHours(r.minutes) : '—'}</td>
      <td class="nums ${r.late ? 'text-red' : 't-muted'}">${r.late ? L(`${r.late} د`, `${r.late} m`) : '—'}</td>
      <td class="nums">${r.ot ? fmtHours(r.ot) : '—'}</td>
      <td>${statusBadge(r.status)}</td>
      <td><div class="actions">
        ${Auth.canManage() ? `<button class="btn btn-xs btn-soft" data-att-now="${e.id}">${r.in == null ? L('تسجيل حضور', 'Clock in') : r.out == null ? L('تسجيل انصراف', 'Clock out') : L('تحديث', 'Update')}</button>
        <button class="btn btn-xs btn-ghost btn-icon-only" data-att-edit="${e.id}" title="${L('تعديل', 'Edit')}">${icon('edit')}</button>`
          : r.in == null ? `<span class="tiny muted">${L('لم تسجّل بعد', 'Not yet')}</span>` : `<span class="tiny muted">${L('مسجّل', 'Recorded')}</span>`}
      </div></td>
    </tr>`;
  }).join('');
}

function attDaily() {
  const day = attDay();
  const emps = attEmployees().filter((e) => (!attState.branch || e.branchId === attState.branch));
  const flat = emps.map((e) => HR.attendanceFor(e.id, day));
  const cnt = (s) => flat.filter((r) => r.status === s).length;
  const present = flat.filter((r) => ['present', 'late'].includes(r.status)).length;
  const expected = present + cnt('absent');
  const rate = expected ? Math.round((present / expected) * 100) : 0;
  return `
  <div class="grid g-4 mb-3">
    <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('نسبة الحضور', 'Attendance rate')}</span>${icon('clock', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${rate}%</div><span class="tiny muted">${L(`${present} من ${expected} متوقع`, `${present} of ${expected} expected`)}</span></div>
    <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متأخرون', 'Late')}</span>${icon('alert', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cnt('late')}</div><span class="tiny muted">${L('متوسط التأخير', 'Average late')} ${flat.filter(r=>r.late).length ? Math.round(flat.reduce((a,r)=>a+(r.late||0),0)/flat.filter(r=>r.late).length) : 0} ${L('دقيقة', 'min')}</span></div>
    <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('غياب', 'Absence')}</span>${icon('ban', 'text-red')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cnt('absent')}</div><span class="tiny muted">${L('بدون إذن مسبق', 'Without prior permission')}</span></div>
    <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('ساعات إضافية', 'Overtime')}</span>${icon('timer', 'text-purple')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${Math.round(flat.reduce((a, r) => a + (r.ot || 0), 0) / 60)}</div><span class="tiny muted">${L('ساعة اليوم', 'hours today')}</span></div>
  </div>

  <div class="card flush">
    <div style="padding:15px 18px">
      <div class="toolbar" style="margin:0">
        <input type="date" class="input" id="att-date" value="${day}" style="width:auto;min-width:160px">
        ${Auth.canManage() ? `<select class="select" id="att-branch" style="width:auto;min-width:160px">
          <option value="">${L('كل الفروع', 'All branches')}</option>
          ${DB.data.branches.map((b) => `<option value="${b.id}" ${attState.branch === b.id ? 'selected' : ''}>${esc(HR.branchName(b.id))}</option>`).join('')}
        </select>
        <div class="input-group" style="flex:1;min-width:200px">${icon('search')}<input class="input" id="att-q" placeholder="${L('ابحث عن موظف…', 'Search employees…')}" value="${esc(attState.q)}"></div>` : ''}
        <div class="att-legend">
          <span class="att-dot"><i style="background:#12B76A"></i> ${L('حاضر', 'Present')}</span>
          <span class="att-dot"><i style="background:#F79009"></i> ${L('متأخر', 'Late')}</span>
          <span class="att-dot"><i style="background:#F04438"></i> ${L('غائب', 'Absent')}</span>
          <span class="att-dot"><i style="background:#2E90FA"></i> ${L('إجازة', 'Leave')}</span>
        </div>
      </div>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('الفرع', 'Branch')}</th><th>${L('الحضور', 'Clock-in')}</th><th>${L('الانصراف', 'Clock-out')}</th><th>${L('ساعات العمل', 'Work hours')}</th><th>${L('التأخير', 'Late')}</th><th>${L('إضافي', 'Overtime')}</th><th>${L('الحالة', 'Status')}</th><th style="text-align:end">${L('إجراءات', 'Actions')}</th></tr></thead>
      <tbody id="att-body">${attRows()}</tbody>
    </table></div>
  </div>`;
}

function attMonthly() {
  const monthKey = attMonth();
  const [y, m] = monthKey.split('-').map(Number);
  const nDays = daysInMonth(new Date(y, m - 1, 1));
  let emps = attEmployees().filter((e) => (!attState.branch || e.branchId === attState.branch));
  return `
  <div class="card flush">
    <div style="padding:15px 18px">
      <div class="toolbar between" style="margin:0">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input type="month" class="input" id="att-month" value="${monthKey}" style="width:auto;min-width:160px">
          ${Auth.canManage() ? `<select class="select" id="att-mbranch" style="width:auto;min-width:160px">
            <option value="">${L('كل الفروع', 'All branches')}</option>
            ${DB.data.branches.map((b) => `<option value="${b.id}" ${attState.branch === b.id ? 'selected' : ''}>${esc(HR.branchName(b.id))}</option>`).join('')}
          </select>` : ''}
        </div>
        <div class="att-legend">
          <span class="att-dot"><i style="background:#12B76A"></i> ${L('حاضر', 'Present')}</span>
          <span class="att-dot"><i style="background:#F79009"></i> ${L('متأخر', 'Late')}</span>
          <span class="att-dot"><i style="background:#F04438"></i> ${L('غائب', 'Absent')}</span>
          <span class="att-dot"><i style="background:#2E90FA"></i> ${L('إجازة', 'Leave')}</span>
          <span class="att-dot"><i style="background:#667085"></i> ${L('إجازة رسمية', 'Public holiday')}</span>
        </div>
      </div>
    </div>
    <div class="table-wrap" style="padding-bottom:6px">
      <table class="matrix">
        <thead><tr><th class="name">${L('الموظف', 'Employee')}</th>${Array.from({ length: nDays }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>${L('حضور', 'P')}</th><th>${L('غياب', 'A')}</th><th>${L('تأخير', 'L')}</th></tr></thead>
        <tbody>${emps.map((e) => {
          let p = 0, a = 0, l = 0, lmin = 0;
          const tds = Array.from({ length: nDays }, (_, i) => {
            const ds = `${monthKey}-${pad(i + 1)}`;
            const r = HR.attendanceFor(e.id, ds);
            if (['present', 'late'].includes(r.status)) p++;
            if (r.status === 'absent') a++;
            if (r.status === 'late') { l++; lmin += r.late || 0; }
            return `<td class="${{ present: 'P', late: 'L', absent: 'A', leave: 'V', weekend: 'W' }[r.status] || ''}" title="${fmtDate(ds)}">${r.status === 'weekend' ? '' : ({ present: 'P', late: 'L', absent: 'A', leave: 'V' }[r.status] || '')}</td>`;
          }).join('');
          return `<tr><td class="name">${esc(e.name)}</td>${tds}<td class="total">${p}</td><td class="total">${a}</td><td class="total">${l}</td></tr>`;
        }).join('')}</tbody>
      </table>
    </div>
  </div>`;
}

function attOvertime() {
  const isHr = Auth.canManage();
  const me = Auth.employee();
  const list = isHr ? DB.data.overtime : DB.data.overtime.filter((o) => me && o.employeeId === me.id);
  const pending = list.filter((o) => o.status === 'pending');
  const totalHours = list.filter((o) => o.status === 'approved').reduce((a, o) => a + o.hours, 0);
  return `
  <div class="grid g-3 mb-3">
    <div class="card" style="padding:15px"><span class="small muted">${L('ساعات معتمدة', 'Approved hours')}</span><div style="font-size:24px;font-weight:800;color:var(--ink)">${totalHours} <small style="font-size:12px;color:var(--muted)">${L('ساعة', 'hours')}</small></div></div>
    <div class="card" style="padding:15px"><span class="small muted">${L('بانتظار الاعتماد', 'Awaiting approval')}</span><div style="font-size:24px;font-weight:800;color:var(--amber)">${pending.length} <small style="font-size:12px;color:var(--muted)">${L('طلب', 'requests')}</small></div></div>
    <div class="card" style="padding:15px"><span class="small muted">${L('تقدير التكلفة', 'Estimated cost')}</span><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(Math.round(list.filter(o=>o.status==='approved').reduce((a,o)=>{const e=HR.emp(o.employeeId);return a + o.hours*(e.basic/(30*8))*o.rate;},0)))}</div></div>
  </div>
  <div class="card flush">
    <div class="card-head" style="padding:16px 18px 12px"><h3>${L('طلبات الأوفر تايم', 'Overtime requests')}</h3><span class="hint">${L(`${list.length} طلب`, `${list.length} requests`)}</span></div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('التاريخ', 'Date')}</th><th>${L('الساعات', 'Hours')}</th><th>${L('المعدل', 'Rate')}</th><th>${L('السبب', 'Reason')}</th><th>${L('الحالة', 'Status')}</th><th style="text-align:end">${L('إجراء', 'Action')}</th></tr></thead>
      <tbody>${list.map((o) => {
        const e = HR.emp(o.employeeId);
        return `<tr><td>${userCell(e)}</td><td class="nums">${fmtDate(o.date)}</td><td class="num">${o.hours}</td><td class="t-muted">${o.rate}×</td><td class="t-muted">${esc(o.reason)}</td><td>${statusBadge(o.status)}</td>
        <td><div class="actions">${isHr && o.status === 'pending' ? `
          <button class="btn btn-xs btn-soft" data-ot-ok="${o.id}">${L('اعتماد', 'Approve')}</button>
          <button class="btn btn-xs btn-ghost" data-ot-no="${o.id}">${L('رفض', 'Reject')}</button>` : `<span class="tiny muted">${esc(o.decidedBy || '—')}</span>`}</div></td></tr>`;
      }).join('')}</tbody>
    </table></div>
  </div>`;
}

function openAttModal(empId, day) {
  if (!Auth.canManage()) return;
  const emps = HR.activeEmployees();
  const e = empId ? HR.emp(empId) : emps[0];
  const r = HR.attendanceFor(e.id, day);
  openModal({
    title: L('تسجيل حضور يدوي', 'Manual clock-in'),
    sub: L('تعديل سجل الحضور والانصراف', 'Edit attendance record'),
    body: `<form id="att-form" class="form-grid">
      <div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="empId">${emps.map((x) => `<option value="${x.id}" ${x.id === e.id ? 'selected' : ''}>${esc(x.name)} — ${esc(x.code)}</option>`).join('')}</select></div>
      <div class="field"><label>${L('التاريخ', 'Date')}</label><input class="input" type="date" name="date" value="${day}" max="${todayISO()}"></div>
      <div class="field"><label>${L('الحالة', 'Status')}</label><select class="select" name="status">
        <option value="present" ${r.status === 'present' ? 'selected' : ''}>${L('حاضر', 'Present')}</option>
        <option value="late" ${r.status === 'late' ? 'selected' : ''}>${L('متأخر', 'Late')}</option>
        <option value="absent" ${r.status === 'absent' ? 'selected' : ''}>${L('غائب', 'Absent')}</option>
        <option value="leave" ${r.status === 'leave' ? 'selected' : ''}>${L('إجازة', 'Leave')}</option>
      </select></div>
      <div class="field"><label>${L('وقت الحضور', 'Clock-in time')}</label><input class="input" type="time" name="in" value="${r.in != null ? minToTime(r.in) : '09:00'}"></div>
      <div class="field"><label>${L('وقت الانصراف', 'Clock-out time')}</label><input class="input" type="time" name="out" value="${r.out != null ? minToTime(r.out) : '17:00'}"></div>
      <div class="field"><label>${L('دقائق إضافية (أوفر تايم)', 'Extra minutes (overtime)')}</label><input class="input" type="number" name="ot" min="0" step="15" value="${r.ot || 0}"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="att-save">${L('حفظ', 'Save')}</button>`,
    onMount: (root) => {
      root.querySelector('#att-save').onclick = () => {
        const f = root.querySelector('#att-form');
        const fd = new FormData(f);
        const emp = fd.get('empId');
        const inM = timeToMin(fd.get('in')), outM = timeToMin(fd.get('out'));
        const status = fd.get('status');
        const shift = HR.shift(HR.emp(emp).shiftId);
        const late = status === 'late' ? Math.max(0, inM - timeToMin(shift.start)) : 0;
        HR.setAttendance(emp, fd.get('date'), {
          status, in: status === 'absent' || status === 'leave' ? null : inM,
          out: status === 'absent' || status === 'leave' ? null : outM,
          late, ot: +fd.get('ot') || 0, minutes: inM != null && outM != null ? Math.max(0, outM - inM) : 0,
        });
        closeModal(); toast(L('تم حفظ سجل الحضور', 'Attendance record saved')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/checkin.js ============================== */
/* ==========================================================================
   SmartHR — GPS & face-ID self check-in (demo flows)
   --------------------------------------------------------------------------
   GPS uses the browser Geolocation API and the branch coordinates stored in
   the dataset; the allowed radius comes from policies.geofenceRadius.
   Face verification uses the camera for a live preview and then SIMULATES
   the match (no image is stored, nothing is uploaded). Both flows write a
   real attendance record (attendanceOverrides) marked with its method.
   ========================================================================== */
'use strict';

let faceStream = null;
let faceTimers = [];
let faceScanning = false;

/* -------------------------------- helpers -------------------------------- */
function checkinStage(empId) {
  const rec = HR.attendanceFor(empId, todayISO());
  if (rec.in == null) return 'in';
  if (rec.out == null) return 'out';
  return 'done';
}

function checkinMeta(empId) {
  const stage = checkinStage(empId);
  return {
    stage,
    action: stage === 'in' ? L('تسجيل حضور', 'Clock in') : stage === 'out' ? L('تسجيل انصراف', 'Clock out') : L('مكتمل', 'Complete'),
  };
}

function defaultCheckinEmployee() {
  const me = Auth.employee();
  if (me && me.status !== 'inactive') return me.id;
  const list = HR.activeEmployees();
  return list.length ? list[0].id : null;
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function fmtDistance(m) {
  if (m == null || !isFinite(m)) return '—';
  return m < 1000 ? `${Math.round(m)} ${L('متر', 'm')}` : `${(m / 1000).toFixed(2)} ${L('كم', 'km')}`;
}

function recordCheckin(empId, method, meta) {
  const today = todayISO();
  const rec = HR.attendanceFor(empId, today);
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const emp = HR.emp(empId);
  const shift = HR.shift(emp.shiftId) || { start: '09:00' };
  const stamp = now.toISOString();
  if (rec.in == null) {
    const late = Math.max(0, mins - timeToMin(shift.start));
    HR.setAttendance(empId, today, {
      status: late > 0 ? 'late' : 'present',
      in: mins, out: null, late, ot: 0, minutes: 0,
      method, checkin: meta, checkinAt: stamp,
    });
    return 'in';
  }
  HR.setAttendance(empId, today, {
    out: mins,
    minutes: Math.max(0, mins - rec.in),
    method: rec.method || method,
    checkoutMethod: method,
    checkout: meta,
    checkoutAt: stamp,
  });
  return 'out';
}

function employeeField(emps, selected) {
  if (!Auth.canManage() && Auth.employee() && emps.some((e) => e.id === Auth.employee().id)) {
    const me = Auth.employee();
    return `<div class="field full"><label>${L('الموظف', 'Employee')}</label>
      <div class="input" style="display:flex;align-items:center;gap:8px;background:var(--card-2)">${avatar(me.name, 26)} <strong class="small">${esc(me.name)}</strong><span class="tiny muted">${esc(me.code)}</span></div></div>`;
  }
  return `<div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="empId" id="ck-emp">
    ${emps.map((x) => `<option value="${x.id}" ${x.id === selected ? 'selected' : ''}>${esc(x.name)} — ${esc(x.code)}</option>`).join('')}
  </select></div>`;
}

function empIdFrom(root) {
  const sel = root.querySelector('#ck-emp');
  return sel ? sel.value : defaultCheckinEmployee();
}

/* ---------------------------------- GPS ---------------------------------- */
function openCheckinGPS(empId) {
  const me = Auth.employee();
  const canManage = Auth.canManage();
  if (!canManage) empId = me ? me.id : null;
  const emps = canManage ? HR.activeEmployees() : [me].filter(Boolean);
  const selected = empId || defaultCheckinEmployee();
  if (!selected) { toast(L('لا يوجد موظفون نشطون', 'No active employees'), 'error'); return; }
  const radius = Number(DB.data.policies.geofenceRadius) || 300;
  let locked = null;

  openModal({
    title: L('تسجيل الحضور بالـ GPS', 'GPS clock-in'),
    sub: L('يتم التحقق من موقعك مقابل نطاق الفرع قبل تسجيل الحضور', 'Your location is checked against the branch geofence before clocking in'),
    body: `
      <form class="form-grid" id="gps-form">${employeeField(emps, selected)}</form>
      <div class="gps-panel" id="gps-panel">
        <div class="gps-icon">${icon('pin')}</div>
        <div>
          <strong class="small">${L('لم يتم تحديد الموقع بعد', 'Location not detected yet')}</strong>
          <div class="tiny muted">${L(`النطاق المسموح ${radius} متر حول مقر الموظف`, `Allowed radius is ${radius} m around the employee's branch`)}</div>
        </div>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn-soft" id="gps-locate" type="button">${icon('target')} ${L('تحديد موقعي', 'Detect my location')}</button>
        <button class="btn btn-ghost" id="gps-sim" type="button">${icon('sparkles')} ${L('محاكاة موقع الفرع', 'Simulate branch location')}</button>
      </div>
      <div class="ck-note">${icon('info')} <span>${L('التجربة تحتاج إذن الموقع من المتصفح. زر «محاكاة» مفيد لتجربة النظام بدون التواجد في الفرع.', 'The browser will ask for location permission. Use “Simulate” to try the flow without being at the branch.')}</span></div>`,
    size: 'narrow',
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn btn-primary" id="gps-confirm" disabled>${L('تأكيد الحضور', 'Confirm')}</button>`,
    onMount: (root) => {
      const panel = root.querySelector('#gps-panel');
      const confirm = root.querySelector('#gps-confirm');
      const selectedEmp = () => HR.emp(empIdFrom(root));

      const paint = (tone, title, lines) => {
        panel.className = 'gps-panel ' + tone;
        panel.innerHTML = `<div class="gps-icon">${icon(tone === 'ok' ? 'check' : tone === 'bad' ? 'alert' : 'pin')}</div>
          <div><strong class="small">${title}</strong>${lines.map((x) => `<div class="tiny muted">${x}</div>`).join('')}</div>`;
      };

      const syncLabel = () => {
        const emp = selectedEmp();
        if (!emp) return;
        const stage = checkinStage(emp.id);
        confirm.disabled = locked == null || stage === 'done';
        confirm.textContent = stage === 'done' ? L('مكتمل اليوم', 'Already complete today')
          : stage === 'out' ? L('تأكيد الانصراف', 'Confirm clock-out') : L('تأكيد الحضور', 'Confirm clock-in');
      };

      const verify = (lat, lng, accuracy, simulated) => {
        const emp = selectedEmp();
        const branch = DB.data.branches.find((b) => b.id === emp.branchId);
        const stage = checkinStage(emp.id);
        if (stage === 'done') {
          paint('bad', L('تم تسجيل الحضور والانصراف اليوم', 'Attendance already completed today'), [L('لا يمكن تسجيل حركة جديدة اليوم لهذا الموظف', 'No new punch is allowed for this employee today')]);
          locked = null; syncLabel(); return;
        }
        if (!branch || branch.lat == null) {
          paint('ok', L('فرع الموظف بدون نطاق GPS', 'Employee branch has no GPS geofence'),
            [L('الدوام عن بُعد — سيتم تسجيل الحضور بدون فحص الموقع', 'Remote work — attendance is recorded without a location check')]);
          locked = { lat, lng, accuracy, branchId: branch ? branch.id : null, distance: null, simulated };
          syncLabel(); return;
        }
        if (!DB.data.policies.gpsRequired) {
          paint('ok', L('سياسة الـ GPS غير مفعّلة', 'GPS policy is turned off'),
            [L('سيتم تسجيل الحضور بدون فحص نطاق الفرع', 'Attendance will be recorded without a geofence check')]);
          locked = { lat, lng, accuracy, branchId: branch.id, distance: null, simulated };
          syncLabel(); return;
        }
        const dist = haversine(lat, lng, branch.lat, branch.lng);
        const ok = dist <= radius;
        paint(ok ? 'ok' : 'bad',
          ok ? L('أنت داخل نطاق الفرع ✓', 'You are inside the branch geofence ✓') : L('أنت خارج نطاق الفرع', 'You are outside the branch geofence'),
          [
            `${L('الفرع', 'Branch')}: ${esc(HR.branchName(branch.id))} · ${L('المسافة', 'Distance')}: <strong>${fmtDistance(dist)}</strong>`,
            `${L('إحداثياتك', 'Your coordinates')}: ${lat.toFixed(5)}, ${lng.toFixed(5)} · ±${Math.round(accuracy || 0)} ${L('متر', 'm')}`,
            simulated ? L('محاكاة تجريبية لموقع الفرع', 'Simulated branch position') : L(`النطاق المسموح ${radius} متر`, `Allowed radius ${radius} m`),
          ]);
        locked = ok ? { lat, lng, accuracy, branchId: branch.id, distance: Math.round(dist), simulated } : null;
        syncLabel();
      };

      root.querySelector('#gps-locate').onclick = () => {
        if (!navigator.geolocation) {
          paint('bad', L('المتصفح لا يدعم تحديد الموقع', 'Geolocation is not supported by this browser'),
            [L('استخدم زر المحاكاة لتجربة التسجيل', 'Use the simulate button to try the flow')]);
          return;
        }
        paint('idle', L('جارٍ تحديد موقعك…', 'Detecting your location…'), [L('وافق على طلب إذن الموقع من المتصفح', 'Approve the browser location permission')]);
        confirm.disabled = true;
        navigator.geolocation.getCurrentPosition(
          (pos) => verify(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, false),
          (err) => {
            const denied = err && err.code === 1;
            paint('bad', denied ? L('تم رفض إذن الموقع', 'Location permission denied') : L('تعذّر تحديد الموقع', 'Could not detect your location'),
              [denied ? L('اسمح بالوصول للموقع من إعدادات المتصفح ثم أعد المحاولة', 'Allow location access in the browser settings and try again')
                : L('جرّب مرة أخرى أو استخدم زر المحاكاة', 'Try again or use the simulate button')]);
            confirm.disabled = true;
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
        );
      };

      root.querySelector('#gps-sim').onclick = () => {
        const emp = selectedEmp();
        const branch = DB.data.branches.find((b) => b.id === emp.branchId && b.lat != null) || DB.data.branches.find((b) => b.lat != null);
        if (!branch) { toast(L('لا يوجد فرع بإحداثيات', 'No branch with coordinates'), 'error'); return; }
        const jitter = (Math.random() - 0.5) * 0.0002;
        verify(branch.lat + jitter, branch.lng + jitter, 12, true);
      };

      if (root.querySelector('#ck-emp')) root.querySelector('#ck-emp').onchange = () => { locked = null; syncLabel(); };

      confirm.onclick = () => {
        if (!locked) return;
        const emp = selectedEmp();
        const res = recordCheckin(emp.id, 'gps', locked);
        closeModal();
        toast(res === 'out'
          ? L('تم تسجيل الانصراف بالموقع بنجاح', 'Clocked out with location successfully')
          : L('تم تسجيل الحضور بالموقع بنجاح', 'Clocked in with location successfully'));
        App.refresh();
      };
      syncLabel();
    },
  });
}

/* --------------------------------- Face ---------------------------------- */
function stopFaceCamera() {
  faceTimers.forEach((t) => clearTimeout(t));
  faceTimers = [];
  faceScanning = false;
  if (faceStream) {
    faceStream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
    faceStream = null;
  }
}

function openCheckinFace(empId) {
  const me = Auth.employee();
  const canManage = Auth.canManage();
  if (!canManage) empId = me ? me.id : null;
  const emps = canManage ? HR.activeEmployees() : [me].filter(Boolean);
  const selected = empId || defaultCheckinEmployee();
  if (!selected) { toast(L('لا يوجد موظفون نشطون', 'No active employees'), 'error'); return; }
  let verified = null;
  let cameraOk = false;

  openModal({
    title: L('تسجيل الحضور ببصمة الوجه', 'Face ID clock-in'),
    sub: L('وجّه وجهك للكاميرا ثم أكّد التحقق', 'Look at the camera, then confirm the verification'),
    body: `
      <form class="form-grid" id="face-form">${employeeField(emps, selected)}</form>
      <div class="face-stage" id="face-stage">
        <video id="face-video" autoplay playsinline muted></video>
        <canvas id="face-canvas" width="320" height="240"></canvas>
        <div class="face-frame"></div>
        <div class="face-scanline"></div>
        <div class="face-badge" id="face-badge">${icon('camera')} <span>${L('الكاميرا متوقفة', 'Camera idle')}</span></div>
      </div>
      <div class="face-status" id="face-status"><span class="dot"></span><span>${L('اضغط «بدء التحقق» لتشغيل الكاميرا', 'Press “Start verification” to turn on the camera')}</span></div>
      <div class="ck-note">${icon('shield')} <span>${L('نسخة تجريبية: يتم عرض الكاميرا حيًا وتُحاكى مطابقة البصمة — لا يتم حفظ أو رفع أي صورة.', 'Demo: the camera preview is live and the match is simulated — no photo is stored or uploaded.')}</span></div>`,
    size: 'narrow',
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn btn-soft" id="face-scan" type="button">${icon('scan')} ${L('بدء التحقق', 'Start verification')}</button>
           <button class="btn btn-primary" id="face-confirm" disabled>${L('تأكيد الحضور', 'Confirm')}</button>`,
    onClose: stopFaceCamera,
    onMount: (root) => {
      const video = root.querySelector('#face-video');
      const canvas = root.querySelector('#face-canvas');
      const stage = root.querySelector('#face-stage');
      const badge = root.querySelector('#face-badge span');
      const status = root.querySelector('#face-status span:last-child');
      const confirm = root.querySelector('#face-confirm');
      const selectedEmp = () => HR.emp(empIdFrom(root));

      const setStatus = (text, tone) => {
        status.textContent = text;
        root.querySelector('#face-status').className = 'face-status ' + (tone || '');
      };
      const syncLabel = () => {
        const emp = selectedEmp();
        if (!emp) return;
        const s = checkinStage(emp.id);
        confirm.disabled = !verified || s === 'done';
        confirm.textContent = s === 'done' ? L('مكتمل اليوم', 'Already complete today')
          : s === 'out' ? L('تأكيد الانصراف', 'Confirm clock-out') : L('تأكيد الحضور', 'Confirm clock-in');
      };

      const finish = (confidence) => {
        faceScanning = false;
        verified = { confidence, simulated: !cameraOk };
        stage.classList.add('verified');
        stage.classList.remove('scanning');
        badge.textContent = L('تم التحقق من الوجه', 'Face verified');
        setStatus(L(`تمت المطابقة بثقة ${confidence}% — يمكنك التأكيد الآن`, `Matched with ${confidence}% confidence — you can confirm now`), 'ok');
        syncLabel();
      };

      const capture = () => {
        const ctx = canvas.getContext('2d');
        if (cameraOk && video.videoWidth) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        } else {
          // Demo mode without a camera: draw an avatar placeholder instead of a blank frame.
          const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
          g.addColorStop(0, '#1E293B'); g.addColorStop(1, '#0F172A');
          ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#F26B21'; ctx.beginPath(); ctx.arc(canvas.width / 2, 96, 42, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 40px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(initials(selectedEmp().name), canvas.width / 2, 96);
          ctx.font = '600 16px Cairo, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.75)';
          ctx.fillText(L('معاينة تجريبية', 'Demo preview'), canvas.width / 2, 168);
        }
        stage.classList.add('has-shot');
        const conf = (94 + hash(selectedEmp().id + todayISO()) * 5).toFixed(1);
        finish(conf);
      };

      const runScan = () => {
        if (faceScanning) return;
        const emp = selectedEmp();
        if (!emp) return;
        if (checkinStage(emp.id) === 'done') {
          setStatus(L('تم تسجيل الحضور والانصراف اليوم لهذا الموظف', 'Attendance already completed today for this employee'), 'bad');
          return;
        }
        faceScanning = true;
        verified = null;
        confirm.disabled = true;
        stage.classList.add('scanning');
        stage.classList.remove('verified', 'has-shot');
        badge.textContent = L('جارٍ المسح…', 'Scanning…');
        setStatus(L('جارٍ اكتشاف الوجه…', 'Detecting face…'), 'busy');
        faceTimers.push(setTimeout(() => setStatus(L('تحليل ملامح الوجه…', 'Analysing facial features…'), 'busy'), 650));
        faceTimers.push(setTimeout(() => setStatus(L('مطابقة البصمة مع الملف…', 'Matching against the profile…'), 'busy'), 1350));
        faceTimers.push(setTimeout(capture, 2100));
      };

      const startCamera = async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setStatus(L('الكاميرا غير متاحة — سيتم استخدام الوضع التجريبي', 'Camera unavailable — demo mode will be used'), 'busy');
          cameraOk = false;
          return;
        }
        try {
          faceStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480 }, audio: false });
          cameraOk = true;
          video.srcObject = faceStream;
          await video.play().catch(() => {});
          stage.classList.add('live');
          badge.textContent = L('الكاميرا تعمل', 'Camera live');
          setStatus(L('الكاميرا جاهزة — اضغط «بدء التحقق»', 'Camera ready — press “Start verification”'), '');
        } catch (e) {
          cameraOk = false;
          stage.classList.remove('live');
          badge.textContent = L('بدون كاميرا', 'No camera');
          setStatus(L('تم رفض إذن الكاميرا أو لا توجد كاميرا — سيعمل التحقق في الوضع التجريبي', 'Camera permission denied or no camera — verification will run in demo mode'), 'busy');
        }
      };

      root.querySelector('#face-scan').onclick = () => { runScan(); };
      if (root.querySelector('#ck-emp')) root.querySelector('#ck-emp').onchange = () => { verified = null; stage.classList.remove('verified', 'has-shot'); syncLabel(); };

      confirm.onclick = () => {
        if (!verified) return;
        const emp = selectedEmp();
        const res = recordCheckin(emp.id, 'face', { confidence: verified.confidence, simulated: verified.simulated });
        closeModal();
        toast(res === 'out'
          ? L('تم تسجيل الانصراف ببصمة الوجه بنجاح', 'Clocked out with Face ID successfully')
          : L('تم تسجيل الحضور ببصمة الوجه بنجاح', 'Clocked in with Face ID successfully'));
        App.refresh();
      };

      startCamera().then(() => syncLabel());
    },
  });
}

/* ============================== js/pages/shifts.js ============================== */
/* ==========================================================================
   SmartHR — Shifts & weekly schedule
   ========================================================================== */
'use strict';

const shiftState = { branch: '', week: 0 };

Pages.shifts = {
  title: 'الورديات والجداول',
  render() {
    const db = DB.data;
    const start = addDays(parseISO(HR.refDay()), shiftState.week * 7 - 2);
    const weekDays = Array.from({ length: 7 }, (_, i) => iso(addDays(start, i)));
    let emps = HR.activeEmployees().filter((e) => (!shiftState.branch || e.branchId === shiftState.branch));

    const shiftCards = db.shifts.map((s) => {
      const count = HR.activeEmployees().filter((e) => e.shiftId === s.id).length;
      return `<div class="card" style="padding:16px;border-top:3px solid ${s.color}">
        <div class="row between"><strong style="font-size:14px">${esc(HR.shiftName(s.id))}</strong><span class="badge plain" style="background:${s.color}1A;color:${s.color}">${L(`${count} موظف`, `${count} employees`)}</span></div>
        <div class="row" style="gap:6px;margin-top:8px;font-size:20px;font-weight:800;color:var(--ink)">${s.start}<span class="soft" style="font-size:13px">→</span>${s.end}</div>
        <div class="tiny muted" style="margin-top:2px">${L(`سماح ${s.grace} دقيقة`, `${s.grace}-min grace`)} · ${count ? Math.round(count / HR.activeEmployees().length * 100) : 0}% ${L('من الفريق', 'of the team')}</div>
        <div class="progress mt-2" style="height:5px"><span style="width:${count ? (count / HR.activeEmployees().length) * 100 : 0}%;background:${s.color}"></span></div>
      </div>`;
    }).join('');

    const weekCells = emps.map((e) => {
      const tds = weekDays.map((d) => {
        const key = e.id + '|' + d;
        const sid = (db.schedule || {})[key] || e.shiftId;
        const s = HR.shift(sid) || { start: '—', end: '—', color: '#667085' };
        const isWeekend = !HR.workday(d);
        return `<td style="padding:4px 6px;${isWeekend ? 'background:var(--card-2)' : ''}">
          <button class="chip" data-assign="${e.id}" data-day="${d}" style="width:100%;justify-content:center;height:28px;font-size:10px;border-color:${s.color}44;background:${s.color}0F;color:${s.color}">
            ${isWeekend ? L('راحة', 'Off') : s.start + ' - ' + s.end}
          </button></td>`;
      }).join('');
      return `<tr><td class="name" style="min-width:180px">${userCell(e, HR.deptName(e.deptId))}</td>${tds}</tr>`;
    }).join('');

    return `
    ${pageHead(L('الورديات والجداول', 'Shifts & Schedules'), L('خطط ورديات الفريق، وزّع الشيفتات، وتابع التغطية اليومية', 'Plan team shifts, assign schedules, and track daily coverage'), `
      <button class="btn btn-ghost" id="sh-add-shift">${icon('plus')} ${L('وردية جديدة', 'New shift')}</button>
      <button class="btn btn-primary" id="sh-assign">${icon('calendar')} ${L('تعيين وردية', 'Assign shift')}</button>`)}

    <div class="grid g-4 mb-3">${shiftCards}</div>

    <div class="card flush">
      <div style="padding:15px 18px">
        <div class="toolbar between" style="margin:0">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button class="btn btn-xs btn-ghost" id="sh-prev">${icon('chevronRight')} ${L('الأسبوع السابق', 'Previous week')}</button>
            <strong class="small">${fmtDate(weekDays[0])} — ${fmtDate(weekDays[6])}</strong>
            <button class="btn btn-xs btn-ghost" id="sh-next">${L('الأسبوع التالي', 'Next week')} ${icon('chevronLeft')}</button>
          </div>
          <select class="select" id="sh-branch" style="width:auto;min-width:160px">
            <option value="">${L('كل الفروع', 'All branches')}</option>
            ${db.branches.map((b) => `<option value="${b.id}" ${shiftState.branch === b.id ? 'selected' : ''}>${esc(HR.branchName(b.id))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الموظف', 'Employee')}</th>${weekDays.map((d) => `<th style="text-align:center">${daysShort()[parseISO(d).getDay()]}<br><span style="font-weight:600;color:var(--soft)">${fmtDateShort(d)}</span></th>`).join('')}</tr></thead>
        <tbody>${weekCells}</tbody>
      </table></div>
    </div>`;
  },
  mount(root) {
    $('#sh-branch').onchange = (e) => { shiftState.branch = e.target.value; App.refresh(); };
    $('#sh-prev').onclick = () => { shiftState.week--; App.refresh(); };
    $('#sh-next').onclick = () => { shiftState.week++; App.refresh(); };
    $('#sh-assign').onclick = () => shiftModal();
    $$('[data-assign]').forEach((b) => b.onclick = () => shiftModal(b.dataset.assign, b.dataset.day));
    $('#sh-add-shift').onclick = () => {
      openModal({
        title: L('إضافة وردية جديدة', 'Add a new shift'), size: 'narrow',
        body: `<form id="sh-form" class="form-grid">
          <div class="field full"><label>${L('اسم الوردية', 'Shift name')}</label><input class="input" name="name" required placeholder="${L('مثال: وردية صباحية', 'e.g. Morning shift')}"></div>
          <div class="field"><label>${L('البداية', 'Start')}</label><input class="input" type="time" name="start" value="09:00"></div>
          <div class="field"><label>${L('النهاية', 'End')}</label><input class="input" type="time" name="end" value="17:00"></div>
          <div class="field"><label>${L('دقائق السماح', 'Grace minutes')}</label><input class="input" type="number" name="grace" value="10"></div>
          <div class="field"><label>${L('اللون', 'Color')}</label><input class="input" type="color" name="color" value="#F26B21" style="padding:4px"></div>
        </form>`,
        foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="sh-save">${L('إضافة', 'Add')}</button>`,
        onMount: (r) => {
          r.querySelector('#sh-save').onclick = () => {
            const fd = new FormData(r.querySelector('#sh-form'));
            if (!fd.get('name')) return;
            DB.data.shifts.push({ id: uid('sh'), name: fd.get('name'), start: fd.get('start'), end: fd.get('end'), grace: +fd.get('grace') || 0, color: fd.get('color') });
            DB.save(); closeModal(); toast(L('تمت إضافة الوردية', 'Shift added')); App.refresh();
          };
        },
      });
    };
  },
};

function shiftModal(empId, day) {
  const emps = HR.activeEmployees();
  const e = empId ? HR.emp(empId) : emps[0];
  const d = day || HR.refDay();
  openModal({
    title: L('تعيين وردية', 'Assign shift'),
    sub: L('اختر الموظف واليوم والوردية', 'Choose the employee, day, and shift'),
    size: 'narrow',
    body: `<form id="as-form" class="form-grid">
      <div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="emp">${emps.map((x) => `<option value="${x.id}" ${x.id === e.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
      <div class="field full"><label>${L('التاريخ', 'Date')}</label><input class="input" type="date" name="date" value="${d}"></div>
      <div class="field full"><label>${L('الوردية', 'Shift')}</label><select class="select" name="shift">${DB.data.shifts.map((s) => `<option value="${s.id}" ${s.id === e.shiftId ? 'selected' : ''}>${esc(HR.shiftName(s.id))} (${s.start} - ${s.end})</option>`).join('')}</select></div>
      <div class="field full"><label class="check"><input type="checkbox" name="recurring" checked> ${L('تطبيق على كل أيام الأسبوع', 'Apply to all days of the week')}</label></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="as-save">${L('تعيين', 'Assign')}</button>`,
    onMount: (r) => {
      r.querySelector('#as-save').onclick = () => {
        const fd = new FormData(r.querySelector('#as-form'));
        const emp = fd.get('emp'), date = fd.get('date'), sid = fd.get('shift');
        const target = HR.emp(emp);
        if (fd.get('recurring')) {
          target.shiftId = sid;
        } else {
          DB.data.schedule[emp + '|' + date] = sid;
        }
        DB.save(); closeModal(); toast(L('تم تعيين الوردية', 'Shift assigned')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/leaves.js ============================== */
/* ==========================================================================
   SmartHR — Leaves (requests, balances, types)
   ========================================================================== */
'use strict';

const leaveState = { tab: 'requests', status: '', type: '', q: '', page: 1 };

function leaveUsed(empId, type) {
  return DB.data.leaves.filter((l) => l.employeeId === empId && l.type === type && l.status === 'approved').reduce((a, l) => a + l.days, 0);
}

Pages.leaves = {
  title: 'الإجازات',
  render() {
    const isHr = Auth.canManage();
    const me = Auth.employee();
    const scope = (arr) => (isHr ? arr : arr.filter((l) => me && l.employeeId === me.id));
    const pending = scope(DB.data.leaves).filter((l) => l.status === 'pending');
    const approved = scope(DB.data.leaves).filter((l) => l.status === 'approved');
    const totalDays = approved.reduce((a, l) => a + l.days, 0);
    const emps = isHr ? HR.activeEmployees() : [me].filter(Boolean);
    const avgLeft = emps.length ? Math.round(emps.reduce((a, e) => a + (e.leaveBalances.annual - leaveUsed(e.id, 'annual')), 0) / emps.length) : 0;

    return `
    ${pageHead(L('الإجازات', 'Leaves'), isHr ? L('إدارة طلبات الإجازة، الأرصدة، وسياسات الإجازات', 'Manage leave requests, balances, and leave policies') : L('طلباتك وأرصدتك، وتقديم طلب إجازة جديد', 'Your requests and balances, and submit a new leave request'), `
      <button class="btn btn-ghost" id="lv-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" id="lv-new">${icon('plus')} ${L('طلب إجازة', 'Request leave')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('بانتظار الاعتماد', 'Awaiting approval')}</span>${icon('clock', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${pending.length}</div><span class="tiny muted">${L('طلبات تحتاج قرار', 'Requests needing a decision')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجازات معتمدة', 'Approved leaves')}</span>${icon('check', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${approved.length}</div><span class="tiny muted">${L('خلال الشهر', 'This month')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي الأيام', 'Total days')}</span>${icon('calendar', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${totalDays}</div><span class="tiny muted">${L('يوم إجازة مستخدم', 'Leave days used')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L(isHr ? 'متوسط الرصيد المتبقي' : 'رصيدك المتبقي', isHr ? 'Average remaining balance' : 'Your remaining balance')}</span>${icon('plane', 'text-purple')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avgLeft}</div><span class="tiny muted">${L(isHr ? 'يوم سنوي للموظف' : 'يوم إجازة سنوية متبقي', isHr ? 'annual days per employee' : 'annual days remaining')}</span></div>
    </div>

    <div class="tabs" id="lv-tabs">
      <button class="tab ${leaveState.tab === 'requests' ? 'active' : ''}" data-tab="requests">${L('الطلبات', 'Requests')}</button>
      <button class="tab ${leaveState.tab === 'balances' ? 'active' : ''}" data-tab="balances">${L('الأرصدة', 'Balances')}</button>
      <button class="tab ${leaveState.tab === 'types' ? 'active' : ''}" data-tab="types">${L('أنواع الإجازات', 'Leave types')}</button>
    </div>

    <div id="lv-pane">${leaveState.tab === 'requests' ? lvRequests() : leaveState.tab === 'balances' ? lvBalances() : lvTypes()}</div>`;
  },
  mount(root) {
    const isHr = Auth.canManage();
    const me = Auth.employee();
    const decider = (Auth.current() && Auth.current().name) || '—';
    $$('#lv-tabs .tab').forEach((t) => t.onclick = () => { leaveState.tab = t.dataset.tab; App.refresh(); });
    $('#lv-new').onclick = () => leaveModal();
    $('#lv-status') && ($('#lv-status').onchange = (e) => { leaveState.status = e.target.value; App.refresh(); });
    $('#lv-type') && ($('#lv-type').onchange = (e) => { leaveState.type = e.target.value; App.refresh(); });
    $('#lv-export').onclick = () => {
      const src = isHr ? DB.data.leaves : DB.data.leaves.filter((l) => me && l.employeeId === me.id);
      const rows = src.map((l) => [HR.emp(l.employeeId)?.name, HR.leaveTypeName(l.type), l.from, l.to, l.days, l.reason, statusMeta(l.status)[0]]);
      exportTable('leaves.csv', [L('الموظف', 'Employee'), L('النوع', 'Type'), L('من', 'From'), L('إلى', 'To'), L('الأيام', 'Days'), L('السبب', 'Reason'), L('الحالة', 'Status')], rows);
    };
    $$('[data-lv-ok]').forEach((b) => b.onclick = () => {
      if (!isHr) return;
      const l = DB.data.leaves.find((x) => x.id === b.dataset.lvOk);
      const ent = HR.emp(l.employeeId).leaveBalances[l.type] ?? 0;
      if (l.type !== 'unpaid' && leaveUsed(l.employeeId, l.type) + l.days > ent) { toast(L('رصيد الإجازة غير كافٍ', 'Insufficient leave balance'), 'error'); return; }
      l.status = 'approved'; l.decidedBy = decider; DB.save(); toast(L('تم اعتماد الإجازة', 'Leave approved')); App.refresh();
    });
    $$('[data-lv-no]').forEach((b) => b.onclick = () => {
      if (!isHr) return;
      const l = DB.data.leaves.find((x) => x.id === b.dataset.lvNo);
      l.status = 'rejected'; l.decidedBy = decider; DB.save(); toast(L('تم رفض الطلب', 'Request rejected')); App.refresh();
    });
    $$('[data-lv-view]').forEach((b) => b.onclick = () => {
      const l = DB.data.leaves.find((x) => x.id === b.dataset.lvView);
      const e = HR.emp(l.employeeId);
      openModal({
        title: L('تفاصيل طلب الإجازة', 'Leave request details'), sub: e.name + ' · ' + e.code,
        body: `<dl class="kv">
          <div><dt>${L('نوع الإجازة', 'Leave type')}</dt><dd>${esc(HR.leaveTypeName(l.type))}</dd></div>
          <div><dt>${L('عدد الأيام', 'Number of days')}</dt><dd>${L(`${l.days} يوم`, `${l.days} days`)}</dd></div>
          <div><dt>${L('من', 'From')}</dt><dd>${fmtDate(l.from)}</dd></div>
          <div><dt>${L('إلى', 'To')}</dt><dd>${fmtDate(l.to)}</dd></div>
          <div><dt>${L('الرصيد المتبقي', 'Remaining balance')}</dt><dd>${L(`${Math.max(0, (e.leaveBalances[l.type] ?? 0) - leaveUsed(e.id, l.type))} يوم`, `${Math.max(0, (e.leaveBalances[l.type] ?? 0) - leaveUsed(e.id, l.type))} days`)}</dd></div>
          <div><dt>${L('الحالة', 'Status')}</dt><dd>${statusBadge(l.status)}</dd></div>
          <div style="grid-column:1/-1"><dt>${L('السبب', 'Reason')}</dt><dd style="font-weight:600">${esc(l.reason)}</dd></div>
        </dl>`,
        foot: isHr && l.status === 'pending' ? `<button class="btn btn-ghost" data-action="close-modal">${L('إغلاق', 'Close')}</button>
          <button class="btn btn-danger" data-lv-no="${l.id}">${L('رفض', 'Reject')}</button>
          <button class="btn btn-primary" data-lv-ok="${l.id}">${L('اعتماد', 'Approve')}</button>` : `<button class="btn btn-ghost" data-action="close-modal">${L('إغلاق', 'Close')}</button>`,
        onMount: (r) => {
          r.querySelectorAll('[data-lv-ok]').forEach((b) => b.onclick = () => { if (!isHr) return; const x = DB.data.leaves.find((y) => y.id === b.dataset.lvOk); x.status = 'approved'; x.decidedBy = decider; DB.save(); closeModal(); toast(L('تم اعتماد الإجازة', 'Leave approved')); App.refresh(); });
          r.querySelectorAll('[data-lv-no]').forEach((b) => b.onclick = () => { if (!isHr) return; const x = DB.data.leaves.find((y) => y.id === b.dataset.lvNo); x.status = 'rejected'; x.decidedBy = decider; DB.save(); closeModal(); toast(L('تم رفض الطلب', 'Request rejected')); App.refresh(); });
        },
      });
    });
  },
};

function lvRequests() {
  const isHr = Auth.canManage();
  const me = Auth.employee();
  let list = DB.data.leaves.slice().sort((a, b) => b.createdAt - a.createdAt);
  if (!isHr) list = list.filter((l) => me && l.employeeId === me.id);
  if (leaveState.status) list = list.filter((l) => l.status === leaveState.status);
  if (leaveState.type) list = list.filter((l) => l.type === leaveState.type);
  return `<div class="card flush">
    <div style="padding:15px 18px">
      <div class="toolbar" style="margin:0">
        <select class="select" id="lv-status" style="width:auto;min-width:150px">
          <option value="">${L('كل الحالات', 'All statuses')}</option>
          <option value="pending" ${leaveState.status === 'pending' ? 'selected' : ''}>${L('قيد المراجعة', 'Pending')}</option>
          <option value="approved" ${leaveState.status === 'approved' ? 'selected' : ''}>${L('معتمد', 'Approved')}</option>
          <option value="rejected" ${leaveState.status === 'rejected' ? 'selected' : ''}>${L('مرفوض', 'Rejected')}</option>
        </select>
        <select class="select" id="lv-type" style="width:auto;min-width:150px">
          <option value="">${L('كل الأنواع', 'All types')}</option>
          ${DB.data.leaveTypes.map((t) => `<option value="${t.id}" ${leaveState.type === t.id ? 'selected' : ''}>${esc(HR.leaveTypeName(t.id))}</option>`).join('')}
        </select>
        <div class="spacer"></div>
        <span class="small muted">${L(`${list.length} طلب`, `${list.length} requests`)}</span>
      </div>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('النوع', 'Type')}</th><th>${L('المدة', 'Period')}</th><th>${L('الأيام', 'Days')}</th><th>${L('السبب', 'Reason')}</th><th>${L('الحالة', 'Status')}</th><th style="text-align:end">${L('إجراءات', 'Actions')}</th></tr></thead>
      <tbody>${list.map((l) => {
        const e = HR.emp(l.employeeId);
        const t = DB.data.leaveTypes.find((x) => x.id === l.type);
        return `<tr>
          <td>${userCell(e)}</td>
          <td><span class="badge plain" style="background:${t.color}1A;color:${t.color}">${esc(HR.leaveTypeName(l.type))}</span></td>
          <td class="nums t-muted">${fmtDateShort(l.from)} — ${fmtDateShort(l.to)}</td>
          <td class="num">${l.days}</td>
          <td class="t-muted" style="max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l.reason)}</td>
          <td>${statusBadge(l.status)}</td>
          <td><div class="actions">
            <button class="btn btn-xs btn-ghost btn-icon-only" data-lv-view="${l.id}" title="${L('تفاصيل', 'Details')}">${icon('eye')}</button>
            ${isHr && l.status === 'pending' ? `<button class="btn btn-xs btn-soft" data-lv-ok="${l.id}">${L('اعتماد', 'Approve')}</button>
            <button class="btn btn-xs btn-ghost" data-lv-no="${l.id}">${L('رفض', 'Reject')}</button>` : (l.decidedBy ? `<span class="tiny muted">${esc(l.decidedBy)}</span>` : '')}
          </div></td></tr>`;
      }).join('')}</tbody>
    </table></div>
  </div>`;
}

function lvBalances() {
  const types = DB.data.leaveTypes.filter((t) => t.defaultDays > 0);
  const me = Auth.employee();
  const list = Auth.canManage() ? HR.activeEmployees() : [me].filter(Boolean);
  return `<div class="card flush">
    <div class="card-head" style="padding:16px 18px 12px"><h3>${L(Auth.canManage() ? 'أرصدة الإجازات' : 'رصيد إجازاتك', Auth.canManage() ? 'Leave balances' : 'Your leave balance')}</h3><span class="hint">${L('الرصيد المتبقي لكل موظف', 'Remaining balance per employee')}</span></div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>${L('الموظف', 'Employee')}</th>${types.map((t) => `<th>${esc(HR.leaveTypeName(t.id))}</th>`).join('')}</tr></thead>
      <tbody>${list.map((e) => `<tr>
        <td>${userCell(e, e.code)}</td>
        ${types.map((t) => {
          const ent = e.leaveBalances[t.id] ?? t.defaultDays;
          const u = leaveUsed(e.id, t.id);
          const rem = Math.max(0, ent - u);
          return `<td><div class="row" style="gap:6px"><strong class="nums" style="font-size:12px">${rem}</strong><span class="tiny soft">/${ent}</span>
            <div class="progress" style="width:54px;height:4px"><span style="width:${ent ? (rem / ent) * 100 : 0}%;background:${t.color}"></span></div></div></td>`;
        }).join('')}
      </tr>`).join('')}</tbody>
    </table></div>
  </div>`;
}

function lvTypes() {
  const me = Auth.employee();
  const scoped = Auth.canManage() ? DB.data.leaves : DB.data.leaves.filter((l) => me && l.employeeId === me.id);
  const empCount = Auth.canManage() ? HR.activeEmployees().length : 1;
  return `<div class="grid g-3">${DB.data.leaveTypes.map((t) => {
    const used = scoped.filter((l) => l.type === t.id && l.status === 'approved').reduce((a, l) => a + l.days, 0);
    return `<div class="card" style="border-top:3px solid ${t.color}">
      <div class="row between"><strong>${esc(HR.leaveTypeName(t.id))}</strong>${t.paid ? badge(L('مدفوعة', 'Paid'), 'green', true) : badge(L('بدون راتب', 'Unpaid'), 'navy', true)}</div>
      <div style="font-size:26px;font-weight:800;color:var(--ink);margin-top:8px">${t.defaultDays}<small style="font-size:12px;color:var(--muted)"> ${L('يوم/سنة', 'days/year')}</small></div>
      <div class="tiny muted">${L(`${used} يوم مستخدم هذا العام`, `${used} days used this year`)}</div>
      <div class="progress mt-2"><span style="width:${t.defaultDays ? Math.min(100, (used / (t.defaultDays * empCount)) * 100) : 0}%;background:${t.color}"></span></div>
    </div>`;
  }).join('')}</div>`;
}

function leaveModal() {
  const emps = HR.activeEmployees();
  const isHr = Auth.canManage();
  const me = Auth.employee();
  const empField = isHr
    ? `<div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="employeeId">${emps.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select></div>`
    : `<div class="field full"><label>${L('الموظف', 'Employee')}</label><div class="input" style="display:flex;align-items:center;gap:8px;background:var(--card-2)">${me ? avatar(me.name, 26) : ''}<strong class="small">${esc(me ? me.name : '')}</strong><span class="tiny muted">${esc(me ? me.code : '')}</span></div><input type="hidden" name="employeeId" value="${esc(me ? me.id : '')}"></div>`;
  openModal({
    title: L('طلب إجازة جديد', 'New leave request'), sub: L('سيتم خصم الأيام من رصيد الموظف بعد الاعتماد', 'Days will be deducted from the employee balance after approval'),
    body: `<form id="lv-form" class="form-grid">
      ${empField}
      <div class="field"><label>${L('نوع الإجازة', 'Leave type')}</label><select class="select" name="type">${DB.data.leaveTypes.map((t) => `<option value="${t.id}">${esc(HR.leaveTypeName(t.id))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('الأيام', 'Days')}</label><input class="input" id="lv-days" readonly value="1"></div>
      <div class="field"><label>${L('من تاريخ', 'From date')}</label><input class="input" type="date" name="from" value="${todayISO()}"></div>
      <div class="field"><label>${L('إلى تاريخ', 'To date')}</label><input class="input" type="date" name="to" value="${todayISO()}"></div>
      <div class="field full"><label>${L('السبب', 'Reason')}</label><textarea class="input" name="reason" placeholder="${L('اذكر سبب الإجازة…', 'Enter the reason for leave…')}"></textarea></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="lv-save">${L('إرسال الطلب', 'Submit request')}</button>`,
    onMount: (r) => {
      const from = r.querySelector('[name=from]'), to = r.querySelector('[name=to]'), daysEl = r.querySelector('#lv-days');
      const calc = () => { const n = Math.max(1, daysBetween(from.value, to.value)); daysEl.value = n; };
      from.onchange = () => { if (to.value < from.value) to.value = from.value; calc(); };
      to.onchange = calc; calc();
      r.querySelector('#lv-save').onclick = () => {
        const fd = new FormData(r.querySelector('#lv-form'));
        const fromV = fd.get('from'), toV = fd.get('to');
        if (toV < fromV) { toast(L('تاريخ النهاية قبل البداية', 'End date is before start date'), 'error'); return; }
        DB.data.leaves.unshift({
          id: uid('lv'), employeeId: fd.get('employeeId'), type: fd.get('type'), from: fromV, to: toV,
          days: daysBetween(fromV, toV), reason: fd.get('reason') || '—', status: 'pending', createdAt: Date.now(),
        });
        DB.save(); closeModal(); toast(L('تم إرسال طلب الإجازة', 'Leave request submitted')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/requests.js ============================== */
/* ==========================================================================
   SmartHR — Employee requests (permissions, loans, advances, letters, trips)
   ========================================================================== */
'use strict';

const reqState = { type: '', status: '', q: '' };

Pages.requests = {
  title: 'طلبات الموظفين',
  render() {
    const isHr = Auth.canManage();
    const me = Auth.employee();
    const all = (isHr ? DB.data.requests : DB.data.requests.filter((r) => me && r.employeeId === me.id));
    const pending = all.filter((r) => r.status === 'pending');
    const types = DB.data.requestTypes;
    let list = all.slice().sort((a, b) => b.createdAt - a.createdAt);
    if (reqState.type) list = list.filter((r) => r.type === reqState.type);
    if (reqState.status) list = list.filter((r) => r.status === reqState.status);
    if (reqState.q) list = list.filter((r) => HR.emp(r.employeeId)?.name.includes(reqState.q));
    const requested = pending.reduce((a, r) => a + (r.amount || 0), 0);
    const topType = types.slice().sort((a, b) => all.filter(r=>r.type===b.id).length - all.filter(r=>r.type===a.id).length)[0];

    return `
    ${pageHead(L('طلبات الموظفين', 'Employee Requests'), isHr ? L('صندوق موحّد لكل الطلبات: أذونات، سلف، سحب من الراتب، خطابات، ومهام عمل', 'One inbox for all requests: permissions, loans, salary advances, letters, and business trips') : L('طلباتك: أذونات، سلف، خطابات، ومهام عمل — والحالة لحظة بلحظة', 'Your requests: permissions, loans, letters, and trips — with live status'), `
      <button class="btn btn-ghost" id="rq-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" id="rq-new">${icon('plus')} ${L('طلب جديد', 'New request')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('بانتظار الاعتماد', 'Awaiting approval')}</span>${icon('clock', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${pending.length}</div><span class="tiny muted">${L('طلب في الانتظار', 'requests pending')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('قيمة السلف المعلقة', 'Pending loan value')}</span>${icon('wallet', 'text-blue')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(requested)}</div><span class="tiny muted">${L('تحتاج موافقة مالية', 'Needs finance approval')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('معتمدة هذا الشهر', 'Approved this month')}</span>${icon('check', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${all.filter(r=>r.status==='approved').length}</div><span class="tiny muted">${L('تمت الموافقة عليها', 'Approved')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('أكثر الطلبات تكرارًا', 'Most frequent request')}</span>${icon('chart', 'text-purple')}</div><div style="font-size:15px;font-weight:800;color:var(--ink);margin-top:4px">${topType ? esc(HR.requestTypeName(topType.id)) : '—'}</div><span class="tiny muted">${L(`${all.filter(r=>r.type==='loan').length} طلب سلفة`, `${all.filter(r=>r.type==='loan').length} loan requests`)}</span></div>
    </div>

    <div class="card flush">
      <div style="padding:15px 18px">
        <div class="pill-tabs" style="margin-bottom:10px">
          <button class="chip ${reqState.type === '' ? 'active' : ''}" data-rtype="">${L('كل الطلبات', 'All requests')} <span class="soft">${all.length}</span></button>
          ${types.map((t) => `<button class="chip ${reqState.type === t.id ? 'active' : ''}" data-rtype="${t.id}">${esc(HR.requestTypeName(t.id))} <span class="soft">${all.filter(r=>r.type===t.id).length}</span></button>`).join('')}
        </div>
        <div class="toolbar" style="margin:0">
          <div class="input-group" style="flex:1;min-width:200px">${icon('search')}<input class="input" id="rq-q" placeholder="${L('ابحث باسم الموظف…', 'Search by employee name…')}" value="${esc(reqState.q)}"></div>
          <select class="select" id="rq-status" style="width:auto;min-width:150px">
            <option value="">${L('كل الحالات', 'All statuses')}</option>
            <option value="pending" ${reqState.status === 'pending' ? 'selected' : ''}>${L('قيد المراجعة', 'Pending')}</option>
            <option value="approved" ${reqState.status === 'approved' ? 'selected' : ''}>${L('معتمد', 'Approved')}</option>
            <option value="rejected" ${reqState.status === 'rejected' ? 'selected' : ''}>${L('مرفوض', 'Rejected')}</option>
          </select>
        </div>
      </div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('الطلب', 'Request')}</th><th>${L('النوع', 'Type')}</th><th>${L('التاريخ', 'Date')}</th><th>${L('القيمة', 'Value')}</th><th>${L('الحالة', 'Status')}</th><th style="text-align:end">${L('إجراءات', 'Actions')}</th></tr></thead>
        <tbody>${list.length ? list.map((r) => {
          const e = HR.emp(r.employeeId);
          const t = DB.data.requestTypes.find((x) => x.id === r.type);
          return `<tr>
            <td>${userCell(e)}</td>
            <td><strong class="small">${esc(r.title)}</strong><div class="tiny muted">${esc(r.detail)}</div></td>
            <td><span class="badge plain" style="background:${t.color}1A;color:${t.color}">${esc(HR.requestTypeName(r.type))}</span></td>
            <td class="nums t-muted">${fmtDate(r.from)}</td>
            <td class="nums">${r.amount ? fmtMoney(r.amount) : '—'}</td>
            <td>${statusBadge(r.status)}</td>
            <td><div class="actions">${isHr && r.status === 'pending' ? `
              <button class="btn btn-xs btn-soft" data-rq-ok="${r.id}">${L('اعتماد', 'Approve')}</button>
              <button class="btn btn-xs btn-ghost" data-rq-no="${r.id}">${L('رفض', 'Reject')}</button>` : `<span class="tiny muted">${esc(r.decidedBy || '—')}</span>`}</div></td>
          </tr>`;
        }).join('') : `<tr><td colspan="7" class="empty">${icon('clipboard')}${L('لا توجد طلبات مطابقة', 'No matching requests')}</td></tr>`}</tbody>
      </table></div>
    </div>`;
  },
  mount() {
    const isHr = Auth.canManage();
    const me = Auth.employee();
    const decider = (Auth.current() && Auth.current().name) || '—';
    $('#rq-new').onclick = () => requestModal();
    $('#rq-export').onclick = () => {
      const src = isHr ? DB.data.requests : DB.data.requests.filter((r) => me && r.employeeId === me.id);
      const rows = src.map((r) => [HR.emp(r.employeeId)?.name, r.title, HR.requestTypeName(r.type), r.from, r.amount || '', statusMeta(r.status)[0]]);
      exportTable('requests.csv', [L('الموظف', 'Employee'), L('الطلب', 'Request'), L('النوع', 'Type'), L('التاريخ', 'Date'), L('القيمة', 'Value'), L('الحالة', 'Status')], rows);
    };
    $$('[data-rtype]').forEach((b) => b.onclick = () => { reqState.type = b.dataset.rtype; App.refresh(); });
    $('#rq-status').onchange = (e) => { reqState.status = e.target.value; App.refresh(); };
    $('#rq-q').oninput = (e) => {
      reqState.q = e.target.value;
      const pos = e.target.selectionStart;
      App.refresh();
      const q = $('#rq-q');
      if (q) { q.focus(); q.setSelectionRange(pos, pos); }
    };
    $$('[data-rq-ok]').forEach((b) => b.onclick = () => {
      if (!isHr) return;
      const r = DB.data.requests.find((x) => x.id === b.dataset.rqOk);
      r.status = 'approved'; r.decidedBy = decider; DB.save(); toast(L('تم اعتماد الطلب', 'Request approved')); App.refresh();
    });
    $$('[data-rq-no]').forEach((b) => b.onclick = () => {
      if (!isHr) return;
      const r = DB.data.requests.find((x) => x.id === b.dataset.rqNo);
      r.status = 'rejected'; r.decidedBy = decider; DB.save(); toast(L('تم رفض الطلب', 'Request rejected')); App.refresh();
    });
  },
};

function requestModal() {
  const emps = HR.activeEmployees();
  const isHr = Auth.canManage();
  const me = Auth.employee();
  const empField = isHr
    ? `<div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="employeeId">${emps.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select></div>`
    : `<div class="field full"><label>${L('الموظف', 'Employee')}</label><div class="input" style="display:flex;align-items:center;gap:8px;background:var(--card-2)">${me ? avatar(me.name, 26) : ''}<strong class="small">${esc(me ? me.name : '')}</strong><span class="tiny muted">${esc(me ? me.code : '')}</span></div><input type="hidden" name="employeeId" value="${esc(me ? me.id : '')}"></div>`;
  openModal({
    title: L('طلب جديد', 'New request'),
    sub: isHr ? L('أنشئ طلبًا نيابة عن الموظف', 'Create a request on behalf of an employee') : L('أرسل طلبك وسيصل مباشرة إلى الموارد البشرية', 'Submit your request and it goes straight to HR'),
    body: `<form id="rq-form" class="form-grid">
      ${empField}
      <div class="field"><label>${L('نوع الطلب', 'Request type')}</label><select class="select" name="type" id="rq-type">${DB.data.requestTypes.map((t) => `<option value="${t.id}">${esc(HR.requestTypeName(t.id))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('التاريخ', 'Date')}</label><input class="input" type="date" name="from" value="${todayISO()}"></div>
      <div class="field full"><label>${L('العنوان', 'Title')}</label><input class="input" name="title" placeholder="${L('مثال: إذن خروج ساعتين', 'e.g. Two-hour exit permit')}"></div>
      <div class="field" id="rq-amount-field"><label>${L('القيمة (ج.م)', 'Value (EGP)')}</label><input class="input" type="number" name="amount" min="0" step="100" value="0"></div>
      <div class="field"><label>${L('ملاحظات', 'Notes')}</label><input class="input" name="detail" placeholder="${L('تفاصيل إضافية', 'Additional details')}"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="rq-save">${L('إرسال', 'Send')}</button>`,
    onMount: (r) => {
      const typeSel = r.querySelector('#rq-type');
      const amountField = r.querySelector('#rq-amount-field');
      const sync = () => { amountField.style.display = ['loan', 'advance'].includes(typeSel.value) ? '' : 'none'; };
      typeSel.onchange = sync; sync();
      r.querySelector('#rq-save').onclick = () => {
        const fd = new FormData(r.querySelector('#rq-form'));
        const t = DB.data.requestTypes.find((x) => x.id === fd.get('type'));
        DB.data.requests.unshift({
          id: uid('rq'), employeeId: fd.get('employeeId'), type: fd.get('type'),
          title: fd.get('title') || HR.requestTypeName(t.id), from: fd.get('from'), detail: fd.get('detail') || '—',
          status: 'pending', createdAt: Date.now(), amount: ['loan', 'advance'].includes(fd.get('type')) ? +fd.get('amount') || 0 : null,
        });
        DB.save(); closeModal(); toast(L('تم إرسال الطلب', 'Request submitted')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/payroll.js ============================== */
/* ==========================================================================
   SmartHR — Payroll
   ========================================================================== */
'use strict';

const payState = { month: null, dept: '', status: '' };

function payMonth() { return payState.month || todayISO().slice(0, 7); }

function payrollLines(monthKey) {
  return HR.activeEmployees().map((e) => ({ emp: e, ...HR.payrollFor(e, monthKey) }));
}

Pages.payroll = {
  title: 'المرتبات',
  render() {
    const monthKey = payMonth();
    const run = DB.data.payrollRuns[monthKey];
    const status = run?.status || 'draft';
    let lines = payrollLines(monthKey);
    if (payState.dept) lines = lines.filter((l) => l.emp.deptId === payState.dept);

    const total = (k) => lines.reduce((a, l) => a + l[k], 0);
    const gross = total('gross'), net = total('net'), ins = total('insurance'), tax = total('tax'), ot = total('otPay');
    const byDept = DB.data.departments.map((d) => ({ label: HR.deptName(d.id), value: payrollLines(monthKey).filter((l) => l.emp.deptId === d.id).reduce((a, l) => a + l.net, 0), color: d.color })).sort((a, b) => b.value - a.value);

    return `
    ${pageHead(L('المرتبات', 'Payroll'), L(`تقفيل مرتبات الشهر: ${months()[+monthKey.slice(5) - 1]} ${monthKey.slice(0, 4)} · ${lines.length} موظف`, `Monthly payroll: ${months()[+monthKey.slice(5) - 1]} ${monthKey.slice(0, 4)} · ${lines.length} employees`), `
      <input type="month" class="input" id="pay-month" value="${monthKey}" style="width:auto;height:38px">
      <button class="btn btn-ghost" id="pay-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      ${status === 'paid'
        ? `<button class="btn btn-ghost" id="pay-back">${icon('refresh')} ${L('إرجاع لمسودة', 'Revert to draft')}</button>`
        : run
          ? `<button class="btn btn-ghost" id="pay-run">${icon('refresh')} ${L('تحديث المسير', 'Refresh run')}</button><button class="btn btn-primary" id="pay-pay">${icon('check')} ${L('اعتماد وصرف', 'Approve & pay')}</button>`
          : `<button class="btn btn-primary" id="pay-run">${icon('play')} ${L('تشغيل الرواتب', 'Run payroll')}</button>`}`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي المستحقات', 'Gross pay')}</span>${icon('wallet', 'text-brand')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(gross)}</div><span class="tiny muted">${L('أساسي + بدلات + إضافي', 'Basic + allowances + overtime')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('صافي المستحق', 'Net payable')}</span>${icon('check', 'text-green')}</div><div style="font-size:20px;font-weight:800;color:var(--green)">${fmtMoney(net)}</div><span class="tiny muted">${status === 'paid' ? L('تم الصرف', 'Paid') : L('جاهز للصرف', 'Ready to pay')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('تأمينات اجتماعية', 'Social insurance')}</span>${icon('shield', 'text-blue')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(ins)}</div><span class="tiny muted">${L('حصة الموظف 11%', 'Employee share 11%')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('ضريبة الدخل', 'Income tax')}</span>${icon('file', 'text-purple')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(tax)}</div><span class="tiny muted">${L('مخصومة من الأجور', 'Deducted from wages')}</span></div>
    </div>

    <div class="grid g-pay">
      <div class="card flush">
        <div style="padding:15px 18px">
          <div class="toolbar" style="margin:0">
            <select class="select" id="pay-dept" style="width:auto;min-width:160px">
              <option value="">${L('كل الأقسام', 'All departments')}</option>
              ${DB.data.departments.map((d) => `<option value="${d.id}" ${payState.dept === d.id ? 'selected' : ''}>${esc(HR.deptName(d.id))}</option>`).join('')}
            </select>
            <div class="spacer"></div>
            <span class="badge ${status === 'paid' ? 'green' : 'amber'}">${status === 'paid' ? L('تم الصرف', 'Paid') : run ? L('مسودة جاهزة', 'Draft ready') : L('لم يتم التشغيل', 'Not run yet')}</span>
            <span class="badge plain navy">${L('أوفر تايم', 'Overtime')} ${fmtMoney(ot)}</span>
          </div>
        </div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('الأساسي', 'Basic')}</th><th>${L('البدلات', 'Allowances')}</th><th>${L('إضافي', 'Overtime')}</th><th>${L('خصومات', 'Deductions')}</th><th>${L('تأمينات', 'Insurance')}</th><th>${L('ضريبة', 'Tax')}</th><th>${L('الصافي', 'Net')}</th><th></th></tr></thead>
          <tbody>${lines.map((l) => `<tr>
            <td>${userCell(l.emp, l.emp.code)}</td>
            <td class="nums">${fmtNum(l.basic)}</td>
            <td class="nums t-muted">${fmtNum(l.allowances)}</td>
            <td class="nums t-muted">${l.otPay ? fmtNum(l.otPay) : '—'}</td>
            <td class="nums ${l.absenceDed + l.lateDed ? 'text-red' : 't-muted'}">${l.absenceDed + l.lateDed ? fmtNum(l.absenceDed + l.lateDed) : '—'}</td>
            <td class="nums t-muted">${fmtNum(l.insurance)}</td>
            <td class="nums t-muted">${fmtNum(l.tax)}</td>
            <td class="num" style="color:var(--green)">${fmtNum(l.net)}</td>
            <td><button class="btn btn-xs btn-ghost" data-slip="${l.emp.id}">${icon('file')} ${L('قسيمة', 'Payslip')}</button></td>
          </tr>`).join('')}</tbody>
          <tfoot><tr style="background:var(--card-2)"><td class="t-strong">${L('الإجمالي', 'Total')} (${lines.length})</td><td class="nums">${fmtNum(lines.reduce((a,l)=>a+l.basic,0))}</td><td class="nums">${fmtNum(lines.reduce((a,l)=>a+l.allowances,0))}</td><td class="nums">${fmtNum(ot)}</td><td class="nums">${fmtNum(lines.reduce((a,l)=>a+l.absenceDed+l.lateDed,0))}</td><td class="nums">${fmtNum(ins)}</td><td class="nums">${fmtNum(tax)}</td><td class="num" style="color:var(--green)">${fmtNum(net)}</td><td></td></tr></tfoot>
        </table></div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${L('توزيع التكلفة', 'Cost breakdown')}</h3><span class="hint">${L('حسب القسم', 'By department')}</span></div>
          ${Chart.donut(byDept.map((d) => ({ label: d.label, value: d.value, color: d.color })), { size: 160, thickness: 18, center: fmtNum(Math.round(net / 1000)) + 'K', sub: L('صافي الشهر', 'Monthly net') })}
          <div class="legend" style="justify-content:center">${byDept.slice(0, 4).map((d) => `<span class="legend-item"><i class="legend-dot" style="background:${d.color}"></i>${esc(d.label)}</span>`).join('')}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${L('ملخص المسير', 'Run summary')}</h3></div>
          ${[[L('عدد الموظفين', 'Employees'), lines.length], [L('متوسط الصافي', 'Average net'), fmtMoney(Math.round(net / (lines.length || 1)))], [L('إجمالي البدلات', 'Total allowances'), fmtMoney(total('allowances'))], [L('إجمالي الأوفر تايم', 'Total overtime'), fmtMoney(ot)], [L('إجمالي الخصومات', 'Total deductions'), fmtMoney(total('absenceDed') + total('lateDed'))]].map(([k, v]) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line-2)"><span class="small muted">${k}</span><strong class="small nums">${v}</strong></div>`).join('')}
          ${run ? `<div class="tiny soft mt-2">${L('تم الإنشاء', 'Created')} ${relTime(run.createdAt)} ${L('بواسطة', 'by')} ${esc(run.by || '—')}</div>` : `<div class="tiny soft mt-2">${L('لم يتم تشغيل مسير هذا الشهر بعد', 'Payroll has not been run for this month yet')}</div>`}
        </div>
      </div>
    </div>`;
  },
  mount() {
    $('#pay-month').onchange = (e) => { payState.month = e.target.value; App.refresh(); };
    $('#pay-dept').onchange = (e) => { payState.dept = e.target.value; App.refresh(); };
    $('#pay-export').onclick = () => {
      const monthKey = payMonth();
      const rows = payrollLines(monthKey).map((l) => [l.emp.code, l.emp.name, HR.deptName(l.emp.deptId), l.basic, l.allowances, l.otPay, l.absenceDed + l.lateDed, l.insurance, l.tax, l.net]);
      exportTable(`payroll-${monthKey}.csv`, [L('الكود', 'Code'), L('الموظف', 'Employee'), L('القسم', 'Department'), L('الأساسي', 'Basic'), L('البدلات', 'Allowances'), L('أوفر تايم', 'Overtime'), L('خصومات', 'Deductions'), L('تأمينات', 'Insurance'), L('ضريبة', 'Tax'), L('الصافي', 'Net')], rows);
    };
    const runBtn = $('#pay-run');
    if (runBtn) runBtn.onclick = () => {
      const monthKey = payMonth();
      DB.data.payrollRuns[monthKey] = { status: 'draft', createdAt: Date.now(), by: (Auth.current() && Auth.current().name) || '—', lines: payrollLines(monthKey).map((l) => ({ empId: l.emp.id, net: l.net, gross: l.gross })) };
      DB.save(); toast(L('تم تشغيل مسير الرواتب — راجع الأرقام قبل الاعتماد', 'Payroll run created — review the numbers before approving')); App.refresh();
    };
    const backBtn = $('#pay-back');
    if (backBtn) backBtn.onclick = () => { DB.data.payrollRuns[payMonth()].status = 'draft'; DB.save(); toast(L('تم إرجاع المسير لمسودة', 'Payroll reverted to draft')); App.refresh(); };
    const payBtn = $('#pay-pay');
    if (payBtn) payBtn.onclick = () => {
      const run = DB.data.payrollRuns[payMonth()];
      run.status = 'paid'; run.paidAt = Date.now();
      DB.save(); toast(L('تم اعتماد المسير وصرف الرواتب', 'Payroll approved and salaries paid')); App.refresh();
    };
    $$('[data-slip]').forEach((b) => b.onclick = () => payslipModal(b.dataset.slip));
  },
};

function payslipModal(empId) {
  const e = HR.emp(empId);
  const monthKey = payMonth();
  const p = HR.payrollFor(e, monthKey);
  const rows = [
    [L('المرتب الأساسي', 'Basic salary'), p.basic, 0],
    [L('بدل سكن', 'Housing allowance'), e.allowances.housing, 0],
    [L('بدل مواصلات', 'Transport allowance'), e.allowances.transport, 0],
    [L('بدل طعام', 'Food allowance'), e.allowances.food, 0],
    [L('بدلات أخرى', 'Other allowances'), e.allowances.other, 0],
    [L('أوفر تايم', 'Overtime') + ' (' + L(`${p.otHours} ساعة`, `${p.otHours} hours`) + ')', p.otPay, 0],
    [L('خصم غياب', 'Absence deduction') + ' (' + L(`${p.absentDays} يوم`, `${p.absentDays} days`) + ')', 0, p.absenceDed],
    [L('خصم تأخير', 'Late deduction') + ' (' + L(`${p.lateMin} دقيقة`, `${p.lateMin} min`) + ')', 0, p.lateDed],
    [L('تأمينات اجتماعية', 'Social insurance'), 0, p.insurance],
    [L('ضريبة دخل', 'Income tax'), 0, p.tax],
    [L('خصومات أخرى', 'Other deductions'), 0, p.otherDed],
  ];
  const totalAdd = rows.reduce((a, r) => a + r[1], 0);
  const totalSub = rows.reduce((a, r) => a + r[2], 0);
  openModal({
    title: L('قسيمة راتب', 'Payslip'),
    sub: `${months()[+monthKey.slice(5) - 1]} ${monthKey.slice(0, 4)} · ${e.name}`,
    size: 'wide',
    body: `<div class="card" style="box-shadow:none;border:1px solid var(--line)">
      <div class="row between" style="align-items:flex-start;flex-wrap:wrap;gap:12px">
        <div class="row" style="gap:10px">
          <div class="brand-logo" style="width:40px;height:40px;border-radius:11px">${icon('layers')}</div>
          <div><strong style="font-size:15px;color:var(--ink)">${esc(DB.data.company.name)}</strong><div class="tiny muted">${esc(DB.data.company.address)}</div></div>
        </div>
        <div style="text-align:end"><strong style="color:var(--ink)">${L('قسيمة راتب', 'Payslip')}</strong><div class="tiny muted">${e.code} · ${fmtDate(todayISO())}</div></div>
      </div>
      <div class="divider"></div>
      <div class="grid g-3" style="gap:12px">
        <div><div class="tiny muted">${L('الموظف', 'Employee')}</div><strong class="small">${esc(e.name)}</strong></div>
        <div><div class="tiny muted">${L('المسمى', 'Title')}</div><strong class="small">${esc(e.jobTitle)}</strong></div>
        <div><div class="tiny muted">${L('القسم', 'Department')}</div><strong class="small">${esc(HR.deptName(e.deptId))}</strong></div>
        <div><div class="tiny muted">${L('أيام الحضور', 'Days present')}</div><strong class="small">${L(`${p.presentDays} يوم`, `${p.presentDays} days`)}</strong></div>
        <div><div class="tiny muted">${L('أيام الغياب', 'Days absent')}</div><strong class="small">${L(`${p.absentDays} يوم`, `${p.absentDays} days`)}</strong></div>
        <div><div class="tiny muted">${L('ساعات إضافية', 'Overtime hours')}</div><strong class="small">${L(`${p.otHours} ساعة`, `${p.otHours} hours`)}</strong></div>
      </div>
      <div class="divider"></div>
      <table class="table">
        <thead><tr><th>${L('البند', 'Item')}</th><th>${L('الإضافات', 'Earnings')}</th><th>${L('الخصومات', 'Deductions')}</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td class="t-muted">${r[0]}</td><td class="nums">${r[1] ? fmtMoney(r[1]) : '—'}</td><td class="nums ${r[2] ? 'text-red' : ''}">${r[2] ? fmtMoney(r[2]) : '—'}</td></tr>`).join('')}
        <tr style="background:var(--card-2)"><td class="t-strong">${L('الإجمالي', 'Total')}</td><td class="num">${fmtMoney(totalAdd)}</td><td class="num">${fmtMoney(totalSub)}</td></tr></tbody>
      </table>
      <div class="row between mt-2" style="background:var(--green-bg);padding:12px 14px;border-radius:11px">
        <strong style="color:#067647">${L('صافي المستحق', 'Net payable')}</strong>
        <strong style="color:#067647;font-size:20px">${fmtMoney(p.net)}</strong>
      </div>
    </div>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إغلاق', 'Close')}</button>
      <button class="btn btn-primary" onclick="window.print()">${icon('printer')} ${L('طباعة', 'Print')}</button>`,
  });
}

/* ============================== js/pages/recruitment.js ============================== */
/* ==========================================================================
   SmartHR — Recruitment (jobs + candidate pipeline)
   ========================================================================== */
'use strict';

const recState = { view: 'pipeline', job: '' };

Pages.recruitment = {
  title: 'التوظيف',
  render() {
    const jobs = DB.data.jobs;
    const open = jobs.filter((j) => j.status === 'open');
    const cands = DB.data.candidates;
    const hired = cands.filter((c) => c.stage === 'hired').length;

    const jobCards = jobs.map((j) => `
      <div class="card" style="padding:16px">
        <div class="row between" style="align-items:flex-start">
          <div>
            <strong style="font-size:13.5px;color:var(--ink)">${esc(j.title)}</strong>
            <div class="tiny muted">${esc(HR.deptName(j.deptId))} · ${esc(HR.branchName(j.branchId))}</div>
          </div>
          ${j.status === 'open' ? badge(L('مفتوح', 'Open'), 'green') : badge(L('مغلق', 'Closed'), 'navy')}
        </div>
        <div class="row between mt-2">
          <div><div class="tiny soft">${L('عدد الشواغر', 'Openings')}</div><strong class="small">${j.openings}</strong></div>
          <div><div class="tiny soft">${L('متقدمون', 'Candidates')}</div><strong class="small">${cands.filter((c) => c.jobId === j.id).length}</strong></div>
          <div><div class="tiny soft">${L('نُشر', 'Posted')}</div><strong class="small">${fmtDateShort(j.createdAt)}</strong></div>
        </div>
        <div class="progress mt-2"><span style="width:${Math.min(100, (cands.filter((c) => c.jobId === j.id).length / (j.openings * 12)) * 100)}%"></span></div>
        <button class="btn btn-xs btn-ghost mt-2" style="width:100%" data-job="${j.id}">${icon('users')} ${L('عرض المتقدمين', 'View candidates')}</button>
      </div>`).join('');

    const pipeline = DB.data.candStages.map((s) => {
      const list = cands.filter((c) => c.stage === s.id);
      return `<div class="k-col">
        <div class="k-col-head"><span>${esc(HR.stageName(s.id))}</span><span class="k-count">${list.length}</span></div>
        ${list.map((c) => {
          const job = jobs.find((j) => j.id === c.jobId);
          return `<div class="k-card">
            <div class="row" style="gap:8px">${avatar(c.name, 28)}<div style="min-width:0"><strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</strong><span>${esc(job?.title || '')}</span></div></div>
            <div class="row between mt-1"><span class="tiny muted">${L(`${c.exp} سنة خبرة`, `${c.exp} yrs experience`)}</span><span class="tiny" style="color:var(--amber)">${'★'.repeat(c.rating)}</span></div>
            <div class="k-foot">
              <select class="select" style="height:26px;font-size:10px;padding:0 6px;padding-inline-end:22px" data-stage-sel="${c.id}">
                ${DB.data.candStages.map((x) => `<option value="${x.id}" ${x.id === c.stage ? 'selected' : ''}>${esc(HR.stageName(x.id))}</option>`).join('')}
              </select>
              <button class="btn btn-xs btn-ghost btn-icon-only" data-cand="${c.id}" title="${L('تفاصيل', 'Details')}">${icon('eye')}</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
    }).join('');

    return `
    ${pageHead(L('التوظيف', 'Recruitment'), L(`${open.length} وظيفة مفتوحة · ${cands.length} متقدم · ${hired} تعيين هذا الربع`, `${open.length} open jobs · ${cands.length} candidates · ${hired} hires this quarter`), `
      <button class="btn btn-ghost" id="rec-job">${icon('plus')} ${L('وظيفة جديدة', 'New job')}</button>
      <button class="btn btn-primary" id="rec-cand">${icon('userPlus')} ${L('إضافة متقدم', 'Add candidate')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('وظائف مفتوحة', 'Open jobs')}</span>${icon('briefcase', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${open.length}</div><span class="tiny muted">${L(`${open.reduce((a, j) => a + j.openings, 0)} شاغر وظيفي`, `${open.reduce((a, j) => a + j.openings, 0)} openings`)}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي المتقدمين', 'Total candidates')}</span>${icon('users', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cands.length}</div><span class="tiny text-green">${L('+12 هذا الأسبوع', '+12 this week')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('مقابلات جارية', 'Interviews in progress')}</span>${icon('calendar', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cands.filter((c) => c.stage === 'interview').length}</div><span class="tiny muted">${L('بانتظار التقييم', 'Awaiting evaluation')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('عروض عمل', 'Job offers')}</span>${icon('award', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cands.filter((c) => c.stage === 'offer').length}</div><span class="tiny muted">${L(`${hired} تم تعيينهم`, `${hired} hired`)}</span></div>
    </div>

    <div class="grid g-4 mb-3">${jobCards}</div>

    <div class="card">
      <div class="card-head">
        <div><h3>${L('مسار المتقدمين', 'Candidate pipeline')}</h3><span class="hint">${L('اسحب أو غيّر المرحلة من القائمة', 'Change the stage from the dropdown')}</span></div>
        <span class="badge brand plain">${recState.job ? esc(jobs.find((j) => j.id === recState.job)?.title) : L('كل الوظائف', 'All jobs')}</span>
      </div>
      <div class="kanban">${pipeline}</div>
    </div>`;
  },
  mount() {
    $('#rec-cand').onclick = () => candidateModal();
    $('#rec-job').onclick = () => jobModal();
    $$('[data-stage-sel]').forEach((s) => s.onchange = () => {
      const c = DB.data.candidates.find((x) => x.id === s.dataset.stageSel);
      c.stage = s.value; DB.save();
      toast(L('تم نقل المتقدم إلى ', 'Candidate moved to ') + HR.stageName(s.value)); App.refresh();
    });
    $$('[data-cand]').forEach((b) => b.onclick = () => candidateModal(b.dataset.cand));
    $$('[data-job]').forEach((b) => b.onclick = () => { toast(L('عرض متقدمي: ', 'Viewing candidates for: ') + DB.data.jobs.find((j) => j.id === b.dataset.job).title); });
  },
};

function jobModal() {
  openModal({
    title: L('إضافة وظيفة', 'Add job'), sub: L('انشر شاغرًا وظيفيًا جديدًا', 'Publish a new job opening'),
    body: `<form id="job-form" class="form-grid">
      <div class="field full"><label>${L('المسمى الوظيفي', 'Job title')}</label><input class="input" name="title" required placeholder="${L('مثال: Senior Backend Engineer', 'e.g. Senior Backend Engineer')}"></div>
      <div class="field"><label>${L('القسم', 'Department')}</label><select class="select" name="deptId">${DB.data.departments.map((d) => `<option value="${d.id}">${esc(HR.deptName(d.id))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('الفرع', 'Branch')}</label><select class="select" name="branchId">${DB.data.branches.map((b) => `<option value="${b.id}">${esc(HR.branchName(b.id))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('عدد الشواغر', 'Openings')}</label><input class="input" type="number" name="openings" value="1" min="1"></div>
      <div class="field"><label>${L('نوع الدوام', 'Employment type')}</label><select class="select" name="type"><option value="full">${L('دوام كامل', 'Full-time')}</option><option value="part">${L('دوام جزئي', 'Part-time')}</option></select></div>
      <div class="field full"><label>${L('الوصف', 'Description')}</label><textarea class="input" name="desc" placeholder="${L('المهام والمتطلبات…', 'Responsibilities and requirements…')}"></textarea></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="job-save">${L('نشر الوظيفة', 'Publish job')}</button>`,
    onMount: (r) => {
      r.querySelector('#job-save').onclick = () => {
        const f = r.querySelector('#job-form'); if (!f.reportValidity()) return;
        const fd = new FormData(f);
        DB.data.jobs.unshift({ id: uid('job'), title: fd.get('title'), deptId: fd.get('deptId'), branchId: fd.get('branchId'), type: fd.get('type'), status: 'open', openings: +fd.get('openings') || 1, applicants: 0, createdAt: todayISO(), desc: fd.get('desc') || '' });
        DB.save(); closeModal(); toast(L('تم نشر الوظيفة', 'Job published')); App.refresh();
      };
    },
  });
}

function candidateModal(id) {
  const c = id ? DB.data.candidates.find((x) => x.id === id) : null;
  if (c) {
    openModal({
      title: c.name, sub: DB.data.jobs.find((j) => j.id === c.jobId)?.title,
      body: `<div class="row" style="gap:14px;margin-bottom:14px">${avatar(c.name, 56)}
        <div><div class="small muted">${esc(c.email)}</div><div class="small muted">${esc(c.phone)}</div>
        <div class="row mt-1" style="gap:6px">${badge(L(`${c.exp} سنوات خبرة`, `${c.exp} years experience`), 'blue', true)}${badge('★ '.repeat(1) + c.rating, 'amber', true)}</div></div></div>
      <dl class="kv">
        <div><dt>${L('المرحلة الحالية', 'Current stage')}</dt><dd>${esc(HR.stageName(c.stage))}</dd></div>
        <div><dt>${L('تاريخ التقديم', 'Applied on')}</dt><dd>${fmtDate(new Date(c.appliedAt))}</dd></div>
        <div><dt>${L('المصدر', 'Source')}</dt><dd>LinkedIn</dd></div>
        <div><dt>${L('الملاحظات', 'Notes')}</dt><dd style="font-weight:600">${esc(c.note)}</dd></div>
      </dl>`,
      foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إغلاق', 'Close')}</button><button class="btn btn-danger" id="cand-del">${L('حذف', 'Delete')}</button><button class="btn btn-primary" id="cand-next">${L('المرحلة التالية', 'Next stage')}</button>`,
      onMount: (r) => {
        r.querySelector('#cand-del').onclick = () => { DB.data.candidates = DB.data.candidates.filter((x) => x.id !== c.id); DB.save(); closeModal(); toast(L('تم حذف المتقدم', 'Candidate deleted')); App.refresh(); };
        r.querySelector('#cand-next').onclick = () => {
          const idx = DB.data.candStages.findIndex((s) => s.id === c.stage);
          c.stage = DB.data.candStages[Math.min(DB.data.candStages.length - 1, idx + 1)].id;
          DB.save(); closeModal(); toast(L('تم تحديث المرحلة', 'Stage updated')); App.refresh();
        };
      },
    });
    return;
  }
  openModal({
    title: L('إضافة متقدم', 'Add candidate'), sub: L('أضف مرشحًا لوظيفة مفتوحة', 'Add a candidate to an open job'),
    body: `<form id="cand-form" class="form-grid">
      <div class="field full"><label>${L('الاسم', 'Name')}</label><input class="input" name="name" required></div>
      <div class="field"><label>${L('الوظيفة', 'Job')}</label><select class="select" name="jobId">${DB.data.jobs.filter((j) => j.status === 'open').map((j) => `<option value="${j.id}">${esc(j.title)}</option>`).join('')}</select></div>
      <div class="field"><label>${L('سنوات الخبرة', 'Years of experience')}</label><input class="input" type="number" name="exp" value="3" min="0"></div>
      <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" required></div>
      <div class="field"><label>${L('الموبايل', 'Mobile')}</label><input class="input" name="phone" placeholder="01000000000"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="cand-save">${L('إضافة', 'Add')}</button>`,
    onMount: (r) => {
      r.querySelector('#cand-save').onclick = () => {
        const f = r.querySelector('#cand-form'); if (!f.reportValidity()) return;
        const fd = new FormData(f);
        DB.data.candidates.unshift({ id: uid('cand'), name: fd.get('name'), jobId: fd.get('jobId'), stage: 'applied', email: fd.get('email'), phone: fd.get('phone') || '—', exp: +fd.get('exp') || 0, rating: 3, appliedAt: Date.now(), note: L('متقدم جديد', 'New candidate') });
        DB.save(); closeModal(); toast(L('تمت إضافة المتقدم', 'Candidate added')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/performance.js ============================== */
/* ==========================================================================
   SmartHR — Performance & reviews
   ========================================================================== */
'use strict';

Pages.performance = {
  title: 'الأداء والتقييم',
  render() {
    const reviews = DB.data.reviews;
    const rated = reviews.filter((r) => r.rating > 0);
    const avg = rated.length ? (rated.reduce((a, r) => a + r.rating, 0) / rated.length).toFixed(1) : '0';
    const dist = [1, 2, 3, 4, 5].map((star) => ({ label: star + ' ★', value: rated.filter((r) => Math.round(r.rating) === star).length, color: star >= 4 ? '#12B76A' : star === 3 ? '#F79009' : '#F04438' })).reverse();
    const byDept = DB.data.departments.map((d) => {
      const rs = reviews.filter((r) => HR.emp(r.employeeId)?.deptId === d.id && r.rating);
      return { label: HR.deptName(d.id), value: rs.length ? +(rs.reduce((a, r) => a + r.rating, 0) / rs.length).toFixed(1) : 0, color: d.color };
    }).filter((x) => x.value).sort((a, b) => b.value - a.value);

    return `
    ${pageHead(L('الأداء والتقييم', 'Performance'), L(`دورة التقييم Q4 2026 · ${reviews.length} موظف مشمول`, `Review cycle Q4 2026 · ${reviews.length} employees included`), `
      <button class="btn btn-ghost" id="pf-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" id="pf-cycle">${icon('target')} ${L('دورة تقييم جديدة', 'New review cycle')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط التقييم', 'Average rating')}</span>${icon('award', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avg}<small style="font-size:12px;color:var(--muted)"> / 5</small></div><span class="tiny text-green">${L('+0.3 عن الربع السابق', '+0.3 vs. last quarter')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('مراجعات مكتملة', 'Completed reviews')}</span>${icon('check', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${reviews.filter(r=>r.status==='closed').length}</div><span class="tiny muted">${L('من', 'of')} ${reviews.length} ${L('مراجعة', 'reviews')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('جارية الآن', 'In progress')}</span>${icon('clock', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${reviews.filter(r=>r.status==='inprogress').length}</div><span class="tiny muted">${L('بانتظار تقييم المدير', 'Awaiting manager review')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('أعلى تقييم', 'Top rating')}</span>${icon('trending', 'text-brand')}</div><div style="font-size:15px;font-weight:800;color:var(--ink);margin-top:6px">${esc(rated.sort((a,b)=>b.rating-a.rating)[0] ? HR.emp(rated[0].employeeId).name : '—')}</div><span class="tiny muted">${rated[0]?.rating || 0} / 5</span></div>
    </div>

    <div class="grid g-2 mb-3">
      <div class="card">
        <div class="card-head"><h3>${L('توزيع التقييمات', 'Rating distribution')}</h3><span class="hint">${L(`${rated.length} موظف مقيّم`, `${rated.length} employees rated`)}</span></div>
        <div class="grid g-2" style="align-items:center;gap:18px">
          ${Chart.donut(dist.map((d) => ({ ...d, value: d.value || 0.0001 })), { size: 150, thickness: 18, center: avg, sub: L('متوسط', 'Average') })}
          <div>${Chart.barsH(dist, { max: Math.max(...dist.map((d) => d.value), 1), height: 8, gap: 11 })}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>${L('متوسط الأداء حسب القسم', 'Average performance by department')}</h3><a class="card-link" href="#/reports">${L('التقارير', 'Reports')}</a></div>
        ${Chart.barsH(byDept, { max: 5, height: 9, gap: 12 })}
        <div class="tiny muted mt-2">${L('المقياس من 5 — بناءً على تقييمات Q4 2026', 'Scale out of 5 — based on Q4 2026 reviews')}</div>
      </div>
    </div>

    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('مراجعات الموظفين', 'Employee reviews')}</h3><span class="hint">${L('اضغط على مراجعة لتعديل الأهداف', 'Click a review to edit goals')}</span></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('الدورة', 'Cycle')}</th><th>${L('التقييم', 'Rating')}</th><th>${L('تقدم الأهداف', 'Goal progress')}</th><th>${L('المقيّم', 'Reviewer')}</th><th>${L('الحالة', 'Status')}</th><th></th></tr></thead>
        <tbody>${reviews.map((r) => {
          const e = HR.emp(r.employeeId);
          const goals = Math.round(r.goals.reduce((a, g) => a + g.progress, 0) / r.goals.length);
          return `<tr class="clickable" data-review="${r.id}">
            <td>${userCell(e, e.code)}</td>
            <td class="t-muted">${esc(r.cycle)}</td>
            <td><div class="row" style="gap:6px"><strong class="nums">${r.rating.toFixed(1)}</strong><span class="tiny" style="color:var(--amber)">${'★'.repeat(Math.round(r.rating))}</span></div></td>
            <td><div class="row" style="gap:8px"><div class="progress" style="width:80px;height:5px"><span style="width:${goals}%;background:${goals > 75 ? 'var(--green)' : goals > 50 ? 'var(--amber)' : 'var(--red)'}"></span></div><span class="tiny muted">${goals}%</span></div></td>
            <td class="t-muted">${esc(r.reviewer)}</td>
            <td>${statusBadge(r.status)}</td>
            <td><button class="btn btn-xs btn-ghost">${icon('eye')} ${L('عرض', 'View')}</button></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
    </div>`;
  },
  mount(root) {
    $('#pf-export').onclick = () => {
      const rows = DB.data.reviews.map((r) => [HR.emp(r.employeeId)?.name, r.cycle, r.rating, r.goals.map((g) => g.title + ': ' + g.progress + '%').join(' | '), statusMeta(r.status)[0]]);
      exportTable('performance.csv', [L('الموظف', 'Employee'), L('الدورة', 'Cycle'), L('التقييم', 'Rating'), L('الأهداف', 'Goals'), L('الحالة', 'Status')], rows);
    };
    $('#pf-cycle').onclick = () => toast(L('تم إنشاء دورة تقييم جديدة Q1 2027 وإشعار المديرين', 'A new Q1 2027 review cycle was created and managers notified'));
    $$('[data-review]').forEach((tr) => tr.onclick = () => reviewModal(tr.dataset.review));
  },
};

function reviewModal(id) {
  const r = DB.data.reviews.find((x) => x.id === id);
  const e = HR.emp(r.employeeId);
  openModal({
    title: L('مراجعة أداء', 'Performance review') + ' — ' + e.name,
    sub: r.cycle + ' · ' + L('المقيّم: ', 'Reviewer: ') + r.reviewer,
    size: 'wide',
    body: `<div class="row between mb-2"><div class="row" style="gap:10px">${avatar(e.name, 44)}<div><strong style="color:var(--ink)">${esc(e.jobTitle)}</strong><div class="tiny muted">${esc(HR.deptName(e.deptId))}</div></div></div>${statusBadge(r.status)}</div>
    <form id="rv-form">
      <div class="field mb-2"><label>${L('التقييم العام (من 5)', 'Overall rating (out of 5)')}</label><input class="input" type="number" name="rating" min="1" max="5" step="0.1" value="${r.rating}" style="max-width:120px"></div>
      <div class="section-title">${L('الأهداف', 'Goals')}</div>
      ${r.goals.map((g, i) => `<div class="card" style="padding:12px;box-shadow:none;margin-bottom:8px">
        <div class="row between mb-1"><strong class="small">${esc(g.title)}</strong><span class="badge plain brand">${g.progress}%</span></div>
        <input type="range" min="0" max="100" step="5" value="${g.progress}" name="goal_${i}" style="width:100%;accent-color:var(--brand)">
      </div>`).join('')}
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="rv-save">${L('حفظ المراجعة', 'Save review')}</button>`,
    onMount: (root) => {
      root.querySelectorAll('input[type=range]').forEach((inp) => inp.oninput = () => {
        inp.closest('.card').querySelector('.badge').textContent = inp.value + '%';
      });
      root.querySelector('#rv-save').onclick = () => {
        const form = root.querySelector('#rv-form');
        r.rating = Math.min(5, Math.max(1, +form.querySelector('[name=rating]').value || r.rating));
        r.goals.forEach((g, i) => { g.progress = +form.querySelector(`[name=goal_${i}]`).value; });
        r.status = 'closed';
        DB.save(); closeModal(); toast(L('تم حفظ المراجعة', 'Review saved')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/training.js ============================== */
/* ==========================================================================
   SmartHR — Training & development
   ========================================================================== */
'use strict';

function trainStatus(id) { return { upcoming: [L('قادمة', 'Upcoming'), 'blue'], ongoing: [L('جارية', 'Ongoing'), 'amber'], completed: [L('مكتملة', 'Completed'), 'green'] }[id] || [id, 'navy']; }
function trainMode(id) { return { online: L('أونلاين', 'Online'), onsite: L('حضوري', 'On-site') }[id] || id; }

function trainStatus(id) { return { upcoming: [L('قادمة', 'Upcoming'), 'blue'], ongoing: [L('جارية', 'Ongoing'), 'amber'], completed: [L('مكتملة', 'Completed'), 'green'] }[id] || [id, 'navy']; }
function trainMode(id) { return { online: L('أونلاين', 'Online'), onsite: L('حضوري', 'On-site') }[id] || id; }

Pages.training = {
  title: 'التدريب والتطوير',
  render() {
    const db = DB.data;
    const all = db.trainings;
    const upcoming = all.filter((t) => t.status === 'upcoming').length;
    const ongoing = all.filter((t) => t.status === 'ongoing').length;
    const totalEnrolled = all.reduce((s, t) => s + (t.enrolled || []).length, 0);

    const cards = all.map((t) => {
      const enrolled = (t.enrolled || []).length;
      const pct = Math.min(100, Math.round((enrolled / t.seats) * 100));
      const [label, tone] = trainStatus(t.status);
      const dept = t.deptId === 'all' ? L('كل الأقسام', 'All departments') : HR.deptName(t.deptId);
      return `<div class="card train-card">
        <div class="row between" style="align-items:flex-start">
          <span class="train-ico" style="background:var(--brand-50);color:var(--brand)">${icon('graduation')}</span>
          ${badge(label, tone)}
        </div>
        <strong class="train-title">${esc(t.title)}</strong>
        <div class="tiny muted">${esc(t.provider)} · ${trainMode(t.mode)}</div>
        <div class="train-meta">
          <span>${icon('calendar')} ${fmtDateShort(t.start)} — ${fmtDateShort(t.end)}</span>
          <span>${icon('clock')} ${L(`${t.hours} ساعة`, `${t.hours} hours`)}</span>
          <span>${icon('layers')} ${esc(dept)}</span>
        </div>
        <div class="row between" style="margin-top:12px"><span class="tiny muted">${L('المسجّلون', 'Enrolled')}</span><strong class="small">${enrolled} / ${t.seats}</strong></div>
        <div class="progress" style="height:6px;margin-top:4px"><span style="width:${pct}%;background:var(--brand)"></span></div>
        <div class="row between" style="margin-top:10px">
          <div class="avatar-group">${(t.enrolled || []).slice(0, 5).map((id) => HR.emp(id) ? avatar(HR.emp(id).name, 24) : '').join('')}</div>
          <button class="btn btn-xs btn-soft" data-train-enroll="${t.id}">${icon('userPlus')} ${L('تسجيل موظف', 'Enroll employee')}</button>
        </div>
      </div>`;
    }).join('');

    return `
    ${pageHead(L('التدريب والتطوير', 'Training & Development'), L('برامج تدريبية لرفع كفاءة الفريق ومتابعة التسجيل والإنجاز', 'Training programs to upskill the team and track enrollment and completion'), `
      <button class="btn btn-ghost" id="tr-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" id="tr-add">${icon('plus')} ${L('برنامج جديد', 'New program')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي البرامج', 'Total programs')}</span>${icon('graduation', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${all.length}</div><span class="tiny muted">${L('برنامج تدريبي', 'training programs')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('برامج قادمة', 'Upcoming programs')}</span>${icon('calendar', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${upcoming}</div><span class="tiny muted">${L('بانتظار البدء', 'Waiting to start')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('جارية الآن', 'Ongoing')}</span>${icon('play', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${ongoing}</div><span class="tiny muted">${L('قيد التنفيذ', 'In progress')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي المسجّلين', 'Total enrolled')}</span>${icon('users', 'text-purple')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${totalEnrolled}</div><span class="tiny muted">${L('مقعد تدريبي', 'training seats')}</span></div>
    </div>

    <div class="grid g-3">${cards}</div>`;
  },
  mount() {
    $$('[data-train-enroll]').forEach((b) => b.onclick = () => enrollModal(b.dataset.trainEnroll));
    $('#tr-add').onclick = () => trainingModal();
    $('#tr-export').onclick = () => {
      const rows = DB.data.trainings.map((t) => [t.title, t.provider, trainMode(t.mode), t.deptId === 'all' ? L('كل الأقسام', 'All departments') : HR.deptName(t.deptId), t.start, t.end, t.hours, (t.enrolled || []).length, t.seats, trainStatus(t.status)[0]]);
      exportTable('training.csv', [L('البرنامج', 'Program'), L('المقدم', 'Provider'), L('النمط', 'Mode'), L('القسم', 'Department'), L('من', 'From'), L('إلى', 'To'), L('الساعات', 'Hours'), L('المسجلون', 'Enrolled'), L('المقاعد', 'Seats'), L('الحالة', 'Status')], rows);
    };
  },
};

function enrollModal(id) {
  const t = DB.data.trainings.find((x) => x.id === id);
  const enrolled = t.enrolled || [];
  const available = HR.activeEmployees().filter((e) => !enrolled.includes(e.id));
  openModal({
    title: L('تسجيل في البرنامج', 'Enroll in program'), sub: t.title + ' · ' + enrolled.length + '/' + t.seats,
    size: 'narrow',
    body: available.length ? `<form id="enr-form" class="form-grid">
      <div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="employeeId">${available.map((e) => `<option value="${e.id}">${esc(e.name)} — ${esc(e.code)}</option>`).join('')}</select></div>
    </form>` : `<div class="empty">${icon('check')}${L('كل الموظفين مسجّلون بالفعل', 'All employees are already enrolled')}</div>`,
    foot: available.length ? `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="enr-save">${L('تسجيل', 'Enroll')}</button>` : `<button class="btn btn-ghost" data-action="close-modal">${L('إغلاق', 'Close')}</button>`,
    onMount: (r) => {
      const btn = r.querySelector('#enr-save');
      if (btn) btn.onclick = () => {
        const fd = new FormData(r.querySelector('#enr-form'));
        t.enrolled = t.enrolled || [];
        t.enrolled.push(fd.get('employeeId'));
        DB.save(); closeModal(); toast(L('تم تسجيل الموظف في البرنامج', 'Employee enrolled in the program')); App.refresh();
      };
    },
  });
}

function trainingModal() {
  openModal({
    title: L('برنامج تدريبي جديد', 'New training program'), sub: L('أضف برنامجًا وحدّد المقاعد والفترة', 'Add a program and set seats and dates'),
    body: `<form id="tr-form" class="form-grid">
      <div class="field full"><label>${L('اسم البرنامج', 'Program name')}</label><input class="input" name="title" required placeholder="${L('مثال: مهارات القيادة', 'e.g. Leadership skills')}"></div>
      <div class="field"><label>${L('المقدم', 'Provider')}</label><input class="input" name="provider" placeholder="${L('اسم الجهة', 'Provider name')}"></div>
      <div class="field"><label>${L('النمط', 'Mode')}</label><select class="select" name="mode"><option value="online">${L('أونلاين', 'Online')}</option><option value="onsite">${L('حضوري', 'On-site')}</option></select></div>
      <div class="field"><label>${L('القسم', 'Department')}</label><select class="select" name="deptId"><option value="all">${L('كل الأقسام', 'All departments')}</option>${DB.data.departments.map((d) => `<option value="${d.id}">${esc(HR.deptName(d.id))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('الساعات', 'Hours')}</label><input class="input" type="number" name="hours" value="4" min="1"></div>
      <div class="field"><label>${L('المقاعد', 'Seats')}</label><input class="input" type="number" name="seats" value="20" min="1"></div>
      <div class="field"><label>${L('من تاريخ', 'From date')}</label><input class="input" type="date" name="start" value="${todayISO()}"></div>
      <div class="field"><label>${L('إلى تاريخ', 'To date')}</label><input class="input" type="date" name="end" value="${todayISO()}"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="tr-save">${L('إضافة', 'Add')}</button>`,
    onMount: (r) => {
      r.querySelector('#tr-save').onclick = () => {
        const f = r.querySelector('#tr-form'); if (!f.reportValidity()) return;
        const fd = new FormData(f);
        DB.data.trainings.unshift({ id: uid('tr'), title: fd.get('title'), provider: fd.get('provider') || '—', mode: fd.get('mode'), deptId: fd.get('deptId'), start: fd.get('start'), end: fd.get('end'), hours: +fd.get('hours') || 0, seats: +fd.get('seats') || 1, enrolled: [], status: 'upcoming' });
        DB.save(); closeModal(); toast(L('تمت إضافة البرنامج', 'Program added')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/reports.js ============================== */
/* ==========================================================================
   SmartHR — Reports & analytics
   ========================================================================== */
'use strict';

const repState = { branch: '', months: 6 };

Pages.reports = {
  title: 'التقارير والتحليلات',
  render() {
    const db = DB.data;
    const emps = HR.activeEmployees();
    const monthKeys = Array.from({ length: repState.months }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (repState.months - 1 - i)); return iso(d).slice(0, 7); });
    const monthLabels = monthKeys.map((m) => months()[+m.slice(5) - 1].slice(0, I18n.isEn() ? 3 : 5));

    const payrollSeries = monthKeys.map((m) => emps.reduce((a, e) => a + HR.payrollFor(e, m).net, 0));
    const headSeries = monthKeys.map((m) => {
      const end = new Date(+m.slice(0, 4), +m.slice(5), 0);
      return db.employees.filter((e) => parseISO(e.joinDate) <= end && e.status !== 'inactive').length;
    });
    const attByDept = db.departments.map((d) => {
      const list = emps.filter((e) => e.deptId === d.id);
      if (!list.length) return null;
      let p = 0, exp = 0;
      list.forEach((e) => {
        for (let i = 1; i <= 20; i++) {
          const ds = iso(addDays(new Date(), -i));
          const r = HR.attendanceFor(e.id, ds);
          if (['present', 'late', 'absent'].includes(r.status)) { exp++; if (r.status !== 'absent') p++; }
        }
      });
      return { label: HR.deptName(d.id), value: exp ? Math.round((p / exp) * 100) : 0, color: d.color };
    }).filter(Boolean).sort((a, b) => b.value - a.value);

    const otByDept = db.departments.map((d) => {
      const list = emps.filter((e) => e.deptId === d.id);
      const h = list.reduce((a, e) => a + HR.attendanceSummary(e.id, iso(addDays(new Date(), -30)), todayISO()).otMin / 60, 0);
      return { label: HR.deptName(d.id), value: Math.round(h), color: d.color };
    }).filter((x) => x.value).sort((a, b) => b.value - a.value);

    const leaveByType = db.leaveTypes.map((t) => ({ label: HR.leaveTypeName(t.id), value: db.leaves.filter((l) => l.type === t.id && l.status === 'approved').reduce((a, l) => a + l.days, 0), color: t.color })).filter((x) => x.value);

    const avgAtt = Math.round(attByDept.reduce((a, x) => a + x.value, 0) / (attByDept.length || 1));
    const annualCost = payrollSeries.reduce((a, b) => a + b, 0) * (12 / repState.months);
    const avgTenure = (emps.reduce((a, e) => a + (Date.now() - parseDate(e.joinDate)) / (365 * 864e5), 0) / emps.length).toFixed(1);

    return `
    ${pageHead(L('التقارير والتحليلات', 'Reports & Analytics'), L('قرارات مبنية على بيانات حقيقية للحضور والتكلفة والإنتاجية', 'Decisions built on real attendance, cost, and productivity data'), `
      <select class="select" id="rep-branch" style="width:auto;height:38px">
        <option value="">${L('كل الفروع', 'All branches')}</option>${db.branches.map((b) => `<option value="${b.id}" ${repState.branch === b.id ? 'selected' : ''}>${esc(HR.branchName(b.id))}</option>`).join('')}
      </select>
      <div class="seg" id="rep-months">
        <button class="${repState.months === 6 ? 'active' : ''}" data-months="6">${L('6 أشهر', '6 months')}</button>
        <button class="${repState.months === 12 ? 'active' : ''}" data-months="12">${L('12 شهر', '12 months')}</button>
      </div>
      <button class="btn btn-primary" id="rep-export">${icon('download')} ${L('تصدير التقرير', 'Export report')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط نسبة الحضور', 'Average attendance')}</span>${icon('clock', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avgAtt}%</div><span class="tiny text-green">${L('+2.1% عن الربع السابق', '+2.1% vs. last quarter')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('تكلفة الرواتب السنوية', 'Annual payroll cost')}</span>${icon('wallet', 'text-teal')}</div><div style="font-size:19px;font-weight:800;color:var(--ink)">${fmtMoney(Math.round(annualCost))}</div><span class="tiny muted">${L(`تقديري على ${repState.months} أشهر`, `Estimated over ${repState.months} months`)}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط مدة الخدمة', 'Average tenure')}</span>${icon('award', 'text-purple')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avgTenure} <small style="font-size:12px">${L('سنة', 'years')}</small></div><span class="tiny muted">${L('لكل موظف', 'per employee')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('معدل الدوران', 'Turnover rate')}</span>${icon('refresh', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">8.4%</div><span class="tiny text-green">${L('−1.2% عن العام السابق', '−1.2% vs. last year')}</span></div>
    </div>

    <div class="grid g-2 mb-3">
      <div class="card">
        <div class="card-head"><div><h3>${L('نمو فريق العمل', 'Team growth')}</h3><span class="hint">${L('عدد الموظفين بنهاية كل شهر', 'Headcount at the end of each month')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp1">${icon('download')}</button></div>
        ${Chart.lines(monthLabels, [{ name: L('الموظفون', 'Employees'), values: headSeries, color: '#F26B21' }], { height: 190 })}
      </div>
      <div class="card">
        <div class="card-head"><div><h3>${L('تكلفة الرواتب', 'Payroll cost')}</h3><span class="hint">${L('صافي المستحق شهريًا (ألف ج.م)', 'Monthly net payable (K EGP)')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp2">${icon('download')}</button></div>
        ${Chart.barsV(monthLabels, payrollSeries.map((v) => Math.round(v / 1000)), { height: 190, color: '#F26B21', suffix: L(' ألف', 'K') })}
      </div>
    </div>

    <div class="grid g-2 mb-3">
      <div class="card">
        <div class="card-head"><div><h3>${L('نسبة الحضور حسب القسم', 'Attendance by department')}</h3><span class="hint">${L('آخر 20 يوم عمل', 'Last 20 working days')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp3">${icon('download')}</button></div>
        ${Chart.barsH(attByDept, { max: 100, height: 9, gap: 12 })}
      </div>
      <div class="card">
        <div class="card-head"><div><h3>${L('الساعات الإضافية حسب القسم', 'Overtime by department')}</h3><span class="hint">${L('الساعات المعتمدة', 'Approved hours')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp4">${icon('download')}</button></div>
        ${otByDept.length ? Chart.barsH(otByDept, { height: 9, gap: 12 }) : `<div class="empty">${L('لا توجد ساعات معتمدة', 'No approved hours')}</div>`}
      </div>
    </div>

    <div class="grid g-2">
      <div class="card">
        <div class="card-head"><h3>${L('الإجازات المستخدمة حسب النوع', 'Leave days used by type')}</h3><span class="hint">${L(`${leaveByType.reduce((a, x) => a + x.value, 0)} يوم`, `${leaveByType.reduce((a, x) => a + x.value, 0)} days`)}</span></div>
        <div class="grid g-2" style="align-items:center;gap:18px">
          ${Chart.donut(leaveByType, { size: 150, thickness: 17, center: leaveByType.reduce((a, x) => a + x.value, 0), sub: L('يوم إجازة', 'Leave days') })}
          <div class="legend" style="margin:0;display:grid;gap:8px">${leaveByType.map((l) => `<span class="legend-item"><i class="legend-dot" style="background:${l.color}"></i>${esc(l.label)} <strong style="color:var(--ink)">${l.value}</strong></span>`).join('')}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>${L('أعلى الأقسام تكلفة', 'Highest-cost departments')}</h3><a class="card-link" href="#/payroll">${L('مسير الرواتب', 'Payroll run')}</a></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${L('القسم', 'Department')}</th><th>${L('عدد الموظفين', 'Employees')}</th><th>${L('التكلفة الشهرية', 'Monthly cost')}</th><th>${L('متوسط الفرد', 'Average')}</th></tr></thead>
          <tbody>${db.departments.map((d) => {
            const list = emps.filter((e) => e.deptId === d.id);
            const cost = list.reduce((a, e) => a + HR.payrollFor(e, todayISO().slice(0, 7)).net, 0);
            return { d, n: list.length, cost };
          }).sort((a, b) => b.cost - a.cost).slice(0, 5).map((x) => `<tr><td><span class="badge plain" style="background:${x.d.color}1A;color:${x.d.color}">${esc(HR.deptName(x.d.id))}</span></td><td class="num">${x.n}</td><td class="num">${fmtMoney(x.cost)}</td><td class="t-muted nums">${fmtMoney(Math.round(x.cost / (x.n || 1)))}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>`;
  },
  mount() {
    $('#rep-months').addEventListener('click', (e) => {
      const b = e.target.closest('[data-months]');
      if (b) { repState.months = +b.dataset.months; App.refresh(); }
    });
    $('#rep-branch').onchange = (e) => { repState.branch = e.target.value; App.refresh(); };
    $('#rep-export').onclick = () => {
      const rows = HR.activeEmployees().map((e) => {
        const p = HR.payrollFor(e, todayISO().slice(0, 7));
        const s = HR.attendanceSummary(e.id, iso(addDays(new Date(), -30)), todayISO());
        return [e.code, e.name, HR.deptName(e.deptId), HR.branchName(e.branchId), s.present, s.absent, s.lateMin, s.otMin, p.gross, p.net];
      });
      exportTable('hr-report.csv', [L('الكود', 'Code'), L('الموظف', 'Employee'), L('القسم', 'Department'), L('الفرع', 'Branch'), L('أيام حضور', 'Days present'), L('أيام غياب', 'Days absent'), L('تأخير (د)', 'Late (min)'), L('إضافي (د)', 'Overtime (min)'), L('إجمالي', 'Gross'), L('صافي', 'Net')], rows);
      toast(L('تم تصدير التقرير الشامل', 'Full report exported'));
    };
    ['rep-exp1', 'rep-exp2', 'rep-exp3', 'rep-exp4'].forEach((id) => { const b = $('#' + id); if (b) b.onclick = () => toast(L('تم تصدير بيانات التقرير', 'Report data exported')); });
  },
};

function parseDate(s) { return parseISO(s); }

/* ============================== js/pages/settings.js ============================== */
/* ==========================================================================
   SmartHR — Settings
   ========================================================================== */
'use strict';

const setState = { tab: 'company' };

Pages.settings = {
  title: 'الإعدادات',
  render() {
    const db = DB.data;
    const tabs = [
      ['company', L('بيانات الشركة', 'Company profile'), 'building'], ['branches', L('الفروع', 'Branches'), 'pin'], ['departments', L('الأقسام', 'Departments'), 'layers'],
      ['shifts', L('الورديات', 'Shifts'), 'clock'], ['holidays', L('الإجازات الرسمية', 'Public holidays'), 'calendar'], ['policies', L('السياسات', 'Policies'), 'shield'],
      ['roles', L('الأدوار والصلاحيات', 'Roles & permissions'), 'users'], ['data', L('البيانات', 'Data'), 'refresh'],
    ];
    return `
    ${pageHead(L('الإعدادات', 'Settings'), L('تهيئة النظام: الشركة، الفروع، الأقسام، السياسات، والصلاحيات', 'Configure the system: company, branches, departments, policies, and permissions'))}
    <div class="grid g-set">
      <div class="card" style="padding:8px">
        ${tabs.map(([id, label, ic]) => `<button class="nav-item ${setState.tab === id ? 'active' : ''}" data-set-tab="${id}" style="width:100%;margin-bottom:2px">${icon(ic)}<span>${label}</span></button>`).join('')}
      </div>
      <div id="set-pane">${setPane()}</div>
    </div>`;
  },
  mount() {
    $$('[data-set-tab]').forEach((b) => b.onclick = () => { setState.tab = b.dataset.setTab; App.refresh(); });
    bindSetPane();
  },
};

function setPane() {
  const db = DB.data;
  if (setState.tab === 'company') return `
    <div class="card">
      <div class="card-head"><h3>${L('بيانات الشركة', 'Company profile')}</h3><span class="hint">${L('تظهر في القسائم والتقارير', 'Shown on payslips and reports')}</span></div>
      <form id="co-form" class="form-grid">
        <div class="field"><label>${L('اسم الشركة التجاري', 'Trade name')}</label><input class="input" name="name" value="${esc(db.company.name)}"></div>
        <div class="field"><label>${L('الاسم القانوني', 'Legal name')}</label><input class="input" name="legal" value="${esc(db.company.legal)}"></div>
        <div class="field"><label>${L('البطاقة الضريبية', 'Tax ID')}</label><input class="input" name="taxId" value="${esc(db.company.taxId)}"></div>
        <div class="field"><label>${L('الهاتف', 'Phone')}</label><input class="input" name="phone" value="${esc(db.company.phone)}"></div>
        <div class="field full"><label>${L('العنوان', 'Address')}</label><input class="input" name="address" value="${esc(db.company.address)}"></div>
        <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" name="email" value="${esc(db.company.email)}"></div>
        <div class="field"><label>${L('الموقع الإلكتروني', 'Website')}</label><input class="input" name="website" value="${esc(db.company.website)}"></div>
      </form>
      <div class="divider"></div>
      <button class="btn btn-primary" id="co-save">${icon('check')} ${L('حفظ التغييرات', 'Save changes')}</button>
    </div>`;

  if (setState.tab === 'branches') return `
    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('الفروع', 'Branches')}</h3><button class="btn btn-sm btn-primary" id="br-add">${icon('plus')} ${L('فرع جديد', 'New branch')}</button></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الفرع', 'Branch')}</th><th>${L('المدينة', 'City')}</th><th>${L('العنوان', 'Address')}</th><th>${L('المدير', 'Manager')}</th><th>${L('الموظفون', 'Employees')}</th><th></th></tr></thead>
        <tbody>${db.branches.map((b) => `<tr>
          <td class="t-strong">${esc(HR.branchName(b.id))}</td><td class="t-muted">${esc(b.city)}</td><td class="t-muted">${esc(b.address)}</td>
          <td>${b.managerId ? userCell(HR.emp(b.managerId), L('مدير الفرع', 'Branch manager')) : '—'}</td>
          <td class="num">${db.employees.filter((e) => e.branchId === b.id).length}</td>
          <td style="text-align:end"><button class="btn btn-xs btn-ghost" data-br-edit="${b.id}">${icon('edit')}</button></td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;

  if (setState.tab === 'departments') return `
    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('الأقسام', 'Departments')}</h3><button class="btn btn-sm btn-primary" id="dp-add">${icon('plus')} ${L('قسم جديد', 'New department')}</button></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('القسم', 'Department')}</th><th>${L('مدير القسم', 'Department manager')}</th><th>${L('عدد الموظفين', 'Employees')}</th><th>${L('متوسط الراتب', 'Average salary')}</th><th></th></tr></thead>
        <tbody>${db.departments.map((d) => {
          const list = db.employees.filter((e) => e.deptId === d.id);
          return `<tr><td><span class="badge plain" style="background:${d.color}1A;color:${d.color}">${esc(HR.deptName(d.id))}</span></td>
            <td>${list[0]?.managerId ? esc(HR.emp(list[0].managerId)?.name) : '—'}</td>
            <td class="num">${list.length}</td><td class="nums">${fmtMoney(Math.round(list.reduce((a, e) => a + e.basic, 0) / (list.length || 1)))}</td>
            <td style="text-align:end"><button class="btn btn-xs btn-ghost" data-dp-edit="${d.id}">${icon('edit')}</button></td></tr>`;
        }).join('')}</tbody>
      </table></div>
    </div>`;

  if (setState.tab === 'shifts') return `
    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('الورديات', 'Shifts')}</h3><button class="btn btn-sm btn-primary" id="sh-add2">${icon('plus')} ${L('وردية جديدة', 'New shift')}</button></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الوردية', 'Shift')}</th><th>${L('وقت البداية', 'Start time')}</th><th>${L('وقت النهاية', 'End time')}</th><th>${L('دقائق السماح', 'Grace minutes')}</th><th>${L('عدد الموظفين', 'Employees')}</th></tr></thead>
        <tbody>${db.shifts.map((s) => `<tr><td><span class="badge plain" style="background:${s.color}1A;color:${s.color}">${esc(HR.shiftName(s.id))}</span></td>
          <td class="nums">${s.start}</td><td class="nums">${s.end}</td><td class="num">${s.grace}</td>
          <td class="num">${db.employees.filter((e) => e.shiftId === s.id).length}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>`;

  if (setState.tab === 'holidays') return `
    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('الإجازات الرسمية', 'Public holidays')}</h3><button class="btn btn-sm btn-primary" id="ho-add">${icon('plus')} ${L('إضافة', 'Add')}</button></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('المناسبة', 'Occasion')}</th><th>${L('التاريخ', 'Date')}</th><th>${L('اليوم', 'Day')}</th><th></th></tr></thead>
        <tbody>${db.holidays.slice().sort((a, b) => a.date.localeCompare(b.date)).map((h) => `<tr>
          <td class="t-strong">${esc(h.name)}</td><td class="nums">${fmtDate(h.date)}</td><td class="t-muted">${days()[parseISO(h.date).getDay()]}</td>
          <td style="text-align:end"><button class="btn btn-xs btn-ghost" data-ho-del="${h.date}">${icon('trash')}</button></td></tr>`).join('')}</tbody>
      </table></div>
    </div>`;

  if (setState.tab === 'policies') return `
    <div class="card">
      <div class="card-head"><h3>${L('سياسات العمل', 'Work policies')}</h3><span class="hint">${L('تُطبق على الحضور والمرتبات', 'Applied to attendance and payroll')}</span></div>
      <form id="po-form" class="form-grid">
        <div class="field"><label>${L('بداية الدوام الرسمي', 'Official start time')}</label><input class="input" type="time" name="workStart" value="${db.policies.workStart}"></div>
        <div class="field"><label>${L('نهاية الدوام الرسمي', 'Official end time')}</label><input class="input" type="time" name="workEnd" value="${db.policies.workEnd}"></div>
        <div class="field"><label>${L('دقائق السماح للتأخير', 'Late grace minutes')}</label><input class="input" type="number" name="graceMinutes" value="${db.policies.graceMinutes}"></div>
        <div class="field"><label>${L('معامل الأوفر تايم', 'Overtime multiplier')}</label><input class="input" type="number" step="0.25" name="overtimeRate" value="${db.policies.overtimeRate}"></div>
        <div class="field"><label>${L('تأمينات — حصة الموظف %', 'Insurance — employee share %')}</label><input class="input" type="number" step="0.25" name="insuranceEmployee" value="${db.policies.insuranceEmployee}"></div>
        <div class="field"><label>${L('تأمينات — حصة الشركة %', 'Insurance — employer share %')}</label><input class="input" type="number" step="0.25" name="insuranceEmployer" value="${db.policies.insuranceEmployer}"></div>
        <div class="field"><label>${L('رصيد الإجازة السنوية', 'Annual leave balance')}</label><input class="input" type="number" name="annualLeaveDays" value="${db.policies.annualLeaveDays}"></div>
        <div class="field"><label>${L('حد السلفة من الراتب %', 'Salary advance limit %')}</label><input class="input" type="number" name="maxLoanPercent" value="${db.policies.maxLoanPercent}"></div>
        <div class="field"><label>${L('نطاق الـ GPS المسموح (متر)', 'GPS geofence radius (meters)')}</label><input class="input" type="number" min="50" step="50" name="geofenceRadius" value="${db.policies.geofenceRadius || 300}"></div>
      </form>
      <div class="divider"></div>
      <div class="row between" style="padding:6px 0"><div><strong class="small">${L('إلزام تحديد الموقع (GPS)', 'Require GPS location')}</strong><div class="tiny muted">${L('عند تسجيل الحضور من التطبيق', 'When clocking in from the app')}</div></div>
        <button class="switch ${db.policies.gpsRequired ? 'on' : ''}" data-switch="gpsRequired"></button></div>
      <div class="row between" style="padding:6px 0"><div><strong class="small">${L('إلزام صورة السيلفي', 'Require a selfie')}</strong><div class="tiny muted">${L('للتحقق من هوية الموظف', 'To verify employee identity')}</div></div>
        <button class="switch ${db.policies.selfieRequired ? 'on' : ''}" data-switch="selfieRequired"></button></div>
      <div class="ck-note">${icon('info')} <span>${L('يمكن تجربة الحضور بالـ GPS أو بصمة الوجه من صفحة «الحضور والانصراف» أو من بوابة الموظف.', 'You can try GPS or Face ID check-in from the Attendance page or the Employee Portal.')}</span></div>
      <div class="divider"></div>
      <button class="btn btn-primary" id="po-save">${icon('check')} ${L('حفظ السياسات', 'Save policies')}</button>
    </div>`;

  if (setState.tab === 'roles') {
    const perms = [L('عرض', 'View'), L('إضافة', 'Add'), L('تعديل', 'Edit'), L('حذف', 'Delete'), L('اعتماد', 'Approve')];
    const roles = [
      [L('مدير الشركة', 'Company manager'), L('صلاحيات كاملة على النظام', 'Full access to the system'), [1, 1, 1, 1, 1]],
      [L('موظف الموارد البشرية', 'HR staff'), L('إدارة الموظفين والاعتمادات والمرتبات', 'Employees, approvals, and payroll'), [1, 1, 1, 1, 1]],
      [L('موظف', 'Employee'), L('بياناته الشخصية فقط: حضوره، إجازاته، طلباته، وراتبه', 'Own data only: attendance, leaves, requests, and pay'), [1, 1, 0, 0, 0]],
    ];
    return `<div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('الأدوار والصلاحيات', 'Roles & permissions')}</h3><span class="hint">${L('مطبّقة فعليًا على صفحات النظام', 'Applied across the system')}</span></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الدور', 'Role')}</th>${perms.map((p) => `<th style="text-align:center">${p}</th>`).join('')}</tr></thead>
        <tbody>${roles.map(([r, d, on]) => `<tr><td><strong class="small">${r}</strong><div class="tiny muted">${d}</div></td>
          ${perms.map((p, j) => `<td style="text-align:center"><span class="switch ${on[j] ? 'on' : ''}" aria-disabled="true"></span></td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
      <div style="padding:12px 18px"><div class="ck-note">${icon('shield')} <span>${L('مدير الشركة وموظفو HR فقط يمكنهم فتح صفحات الموظفين والمرتبات والتقارير والإعدادات واعتماد الطلبات. الموظف يرى بياناته الشخصية فقط ولا يستطيع رؤية رواتب أو بيانات زملائه.', 'Only the company manager and HR staff can open employee administration, payroll, reports, settings, and approve requests. Employees see their own data only and cannot access colleagues’ salaries or records.')}</span></div></div>
    </div>`;
  }

  return `<div class="card">
    <div class="card-head"><h3>${L('إدارة البيانات', 'Data management')}</h3></div>
    <div class="stat-row"><span class="s-ico" style="background:var(--blue-bg);color:var(--blue)">${icon('download')}</span>
      <div class="s-text"><strong>${L('تصدير نسخة احتياطية', 'Export a backup')}</strong><span>${L('كل بيانات النظام كملف JSON', 'All system data as a JSON file')}</span></div>
      <button class="btn btn-sm btn-ghost" id="dt-backup">${L('تصدير', 'Export')}</button></div>
    <div class="stat-row"><span class="s-ico" style="background:var(--amber-bg);color:var(--amber)">${icon('refresh')}</span>
      <div class="s-text"><strong>${L('إعادة تعيين البيانات التجريبية', 'Reset demo data')}</strong><span>${L('استعادة البيانات الافتراضية — سيتم فقدان التعديلات', 'Restore default data — your changes will be lost')}</span></div>
      <button class="btn btn-sm btn-danger" id="dt-reset">${L('إعادة تعيين', 'Reset')}</button></div>
    <div class="stat-row"><span class="s-ico" style="background:var(--line-2);color:var(--muted)">${icon('info')}</span>
      <div class="s-text"><strong>${L('الإصدار', 'Version')}</strong><span>SmartHR v4.0 · ${L('بيانات تجريبية محلية', 'local demo data')}</span></div><span class="badge navy">v4.0</span></div>
  </div>`;
}

function bindSetPane() {
  const db = DB.data;
  const co = $('#co-save');
  if (co) co.onclick = () => {
    const fd = new FormData($('#co-form'));
    Object.assign(db.company, Object.fromEntries(fd.entries()));
    DB.save(); toast(L('تم حفظ بيانات الشركة', 'Company profile saved')); App.refresh();
  };
  const po = $('#po-save');
  if (po) po.onclick = () => {
    const fd = new FormData($('#po-form'));
    Object.entries(Object.fromEntries(fd.entries())).forEach(([k, v]) => { db.policies[k] = isNaN(+v) ? v : +v; });
    DB.save(); toast(L('تم حفظ السياسات', 'Policies saved')); App.refresh();
  };
  $$('[data-switch]').forEach((b) => b.onclick = () => {
    const k = b.dataset.switch;
    db.policies[k] = !db.policies[k]; b.classList.toggle('on'); DB.save(); toast(L('تم تحديث السياسة', 'Policy updated'));
  });
  $$('[data-perm]').forEach((b) => b.onclick = () => { b.classList.toggle('on'); toast(L('تم تحديث الصلاحية (تجريبي)', 'Permission updated (demo)')); });

  $('#br-add') && ($('#br-add').onclick = () => branchModal());
  $$('[data-br-edit]').forEach((b) => b.onclick = () => branchModal(b.dataset.brEdit));
  $('#dp-add') && ($('#dp-add').onclick = () => deptModal());
  $$('[data-dp-edit]').forEach((b) => b.onclick = () => deptModal(b.dataset.dpEdit));
  $('#ho-add') && ($('#ho-add').onclick = () => holidayModal());
  $$('[data-ho-del]').forEach((b) => b.onclick = () => {
    db.holidays = db.holidays.filter((h) => h.date !== b.dataset.hoDel); DB.save(); toast(L('تم حذف الإجازة', 'Holiday deleted')); App.refresh();
  });
  $('#sh-add2') && ($('#sh-add2').onclick = () => {
    openModal({
      title: L('إضافة وردية', 'Add shift'), size: 'narrow',
      body: `<form id="sh2-form" class="form-grid">
        <div class="field full"><label>${L('اسم الوردية', 'Shift name')}</label><input class="input" name="name" required></div>
        <div class="field"><label>${L('البداية', 'Start')}</label><input class="input" type="time" name="start" value="09:00"></div>
        <div class="field"><label>${L('النهاية', 'End')}</label><input class="input" type="time" name="end" value="17:00"></div>
        <div class="field"><label>${L('السماح (دقيقة)', 'Grace (minutes)')}</label><input class="input" type="number" name="grace" value="10"></div>
        <div class="field"><label>${L('اللون', 'Color')}</label><input class="input" type="color" name="color" value="#F26B21" style="padding:4px"></div>
      </form>`,
      foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="sh2-save">${L('إضافة', 'Add')}</button>`,
      onMount: (r) => {
        r.querySelector('#sh2-save').onclick = () => {
          const fd = new FormData(r.querySelector('#sh2-form'));
          if (!fd.get('name')) return;
          db.shifts.push({ id: uid('sh'), name: fd.get('name'), start: fd.get('start'), end: fd.get('end'), grace: +fd.get('grace'), color: fd.get('color') });
          DB.save(); closeModal(); toast(L('تمت إضافة الوردية', 'Shift added')); App.refresh();
        };
      },
    });
  });
  $('#dt-backup') && ($('#dt-backup').onclick = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'smarthr-backup.json'; a.click();
    toast(L('تم تصدير النسخة الاحتياطية', 'Backup exported'));
  });
  $('#dt-reset') && ($('#dt-reset').onclick = () => confirmDialog({
    title: L('إعادة تعيين البيانات', 'Reset data'), message: L('سيتم حذف كل التعديلات واستعادة البيانات التجريبية. هل أنت متأكد؟', 'All changes will be deleted and demo data restored. Are you sure?'), confirmText: L('إعادة تعيين', 'Reset'),
    onConfirm: () => { DB.reset(); toast(L('تمت إعادة تعيين البيانات', 'Data reset')); App.refresh(); },
  }));
}

function branchModal(id) {
  const b = id ? DB.data.branches.find((x) => x.id === id) : { name: '', city: '', address: '', phone: '', managerId: '' };
  openModal({
    title: b.id ? L('تعديل فرع', 'Edit branch') : L('فرع جديد', 'New branch'),
    body: `<form id="br-form" class="form-grid">
      <div class="field full"><label>${L('اسم الفرع', 'Branch name')}</label><input class="input" name="name" value="${esc(b.name)}" required></div>
      <div class="field"><label>${L('المدينة', 'City')}</label><input class="input" name="city" value="${esc(b.city)}"></div>
      <div class="field"><label>${L('الهاتف', 'Phone')}</label><input class="input" name="phone" value="${esc(b.phone)}"></div>
      <div class="field full"><label>${L('العنوان', 'Address')}</label><input class="input" name="address" value="${esc(b.address)}"></div>
      <div class="field full"><label>${L('مدير الفرع', 'Branch manager')}</label><select class="select" name="managerId"><option value="">—</option>${DB.data.employees.map((e) => `<option value="${e.id}" ${e.id === b.managerId ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="br-save">${L('حفظ', 'Save')}</button>`,
    onMount: (r) => {
      r.querySelector('#br-save').onclick = () => {
        const fd = new FormData(r.querySelector('#br-form'));
        const data = Object.fromEntries(fd.entries());
        if (b.id) Object.assign(b, data);
        else DB.data.branches.push({ id: uid('br'), ...data });
        DB.save(); closeModal(); toast(L('تم حفظ الفرع', 'Branch saved')); App.refresh();
      };
    },
  });
}

function deptModal(id) {
  const d = id ? DB.data.departments.find((x) => x.id === id) : { name: '', color: '#F26B21' };
  openModal({
    title: d.id ? L('تعديل قسم', 'Edit department') : L('قسم جديد', 'New department'), size: 'narrow',
    body: `<form id="dp-form" class="form-grid">
      <div class="field full"><label>${L('اسم القسم', 'Department name')}</label><input class="input" name="name" value="${esc(d.name)}" required></div>
      <div class="field full"><label>${L('اللون', 'Color')}</label><input class="input" type="color" name="color" value="${d.color}" style="padding:4px"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="dp-save">${L('حفظ', 'Save')}</button>`,
    onMount: (r) => {
      r.querySelector('#dp-save').onclick = () => {
        const fd = new FormData(r.querySelector('#dp-form'));
        if (!fd.get('name')) return;
        if (d.id) Object.assign(d, { name: fd.get('name'), color: fd.get('color') });
        else DB.data.departments.push({ id: uid('dp'), name: fd.get('name'), color: fd.get('color') });
        DB.save(); closeModal(); toast(L('تم حفظ القسم', 'Department saved')); App.refresh();
      };
    },
  });
}

function holidayModal() {
  openModal({
    title: L('إضافة إجازة رسمية', 'Add public holiday'), size: 'narrow',
    body: `<form id="ho-form" class="form-grid">
      <div class="field full"><label>${L('المناسبة', 'Occasion')}</label><input class="input" name="name" required></div>
      <div class="field full"><label>${L('التاريخ', 'Date')}</label><input class="input" type="date" name="date" value="${todayISO()}"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="ho-save">${L('إضافة', 'Add')}</button>`,
    onMount: (r) => {
      r.querySelector('#ho-save').onclick = () => {
        const fd = new FormData(r.querySelector('#ho-form'));
        if (!fd.get('name')) return;
        DB.data.holidays.push({ name: fd.get('name'), date: fd.get('date') });
        DB.save(); closeModal(); toast(L('تمت إضافة الإجازة', 'Holiday added')); App.refresh();
      };
    },
  });
}

/* ============================== js/pages/portal.js ============================== */
/* ==========================================================================
   SmartHR — Employee self-service portal (ESS) + login
   ========================================================================== */
'use strict';

let portalTimer = null;

Pages.portal = {
  title: 'بوابة الموظف',
  render() {
    const me = Auth.employee();
    if (!me) return `<div class="card"><div class="empty">${L('لا يوجد ملف موظف مرتبط بهذا الحساب. تواصل مع الموارد البشرية.', 'No employee profile is linked to this account. Contact HR.')}</div></div>`;
    const sum = HR.attendanceSummary(me.id, iso(addDays(new Date(), -30)), todayISO());
    const pay = HR.payrollFor(me, todayISO().slice(0, 7));
    const annual = me.leaveBalances.annual - DB.data.leaves.filter((l) => l.employeeId === me.id && l.type === 'annual' && l.status === 'approved').reduce((a, l) => a + l.days, 0);
    const myReqCount = DB.data.requests.filter((r) => r.employeeId === me.id).length + DB.data.leaves.filter((l) => l.employeeId === me.id).length;
    const now = new Date();
    const clock = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    return `
    ${pageHead(L('بوابة الموظف', 'Employee Portal'), Auth.canManage()
      ? L('تطبيق الموبايل الذي يستخدمه فريقك لتسجيل الحضور وتقديم الطلبات ومتابعة الراتب', 'The mobile app your team uses to clock in, submit requests, and track pay')
      : L('بوابتك الشخصية: سجّل حضورك، تابع رصيد إجازاتك وطلباتك، واعرف تفاصيل راتبك', 'Your personal self-service: clock in, track your leave balance and requests, and view your pay details'), `
      ${Auth.canManage() ? `<button class="btn btn-ghost" id="pt-link">${icon('send')} ${L('إرسال رابط التطبيق', 'Send app link')}</button>` : ''}
      <button class="btn btn-ghost" id="pt-slip">${icon('file')} ${L('قسيمة راتبي', 'My payslip')}</button>
      <button class="btn btn-primary" id="pt-preview">${icon('play')} ${L('معاينة تفاعلية', 'Interactive preview')}</button>`)}

    <div class="portal-wrap">
      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${L('كل ما يحتاجه الموظف في مكان واحد', 'Everything an employee needs, in one place')}</h3><span class="badge green">Self-Service</span></div>
          <div class="grid g-2" style="gap:14px">
            ${[
              ['clock', L('تسجيل الحضور والانصراف', 'Clock in & out'), L('من الموبايل بالـ GPS أو بصمة الوجه، مع احتساب التأخير والأوفر تايم تلقائيًا.', 'From mobile via GPS or face ID, with automatic late and overtime calculation.')],
              ['plane', L('طلب إجازة أو إذن', 'Request leave or permission'), L('يرسل الطلب ويشوف رصيده المتبقي، ويستلم إشعار الموافقة فورًا.', 'Submit the request, see your remaining balance, and get instant approval notifications.')],
              ['wallet', L('قسيمة الراتب', 'Payslip'), L('يقدر يراجع تفاصيل راتبه وخصوماته وأوفر تايمه من غير ما يسأل HR.', 'Review salary details, deductions, and overtime without asking HR.')],
              ['clipboard', L('طلبات وسلف', 'Requests & advances'), L('سلفة، سحب من الراتب، خطاب تعريف — كلها بخطوات بسيطة وتتبع واضح.', 'Advances, salary withdrawals, reference letters — all simple and fully trackable.')],
            ].map(([ic, t, d]) => `<div class="row" style="align-items:flex-start;gap:10px">
              <span class="kpi-ico" style="background:var(--brand-50);color:var(--brand)">${icon(ic)}</span>
              <div><strong class="small">${t}</strong><div class="tiny muted" style="margin-top:2px">${d}</div></div>
            </div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${L('ملخص الموظف', 'Employee summary')} — ${esc(me.name)}</h3><a class="card-link" href="#/employees/${me.id}">${L('الملف', 'Profile')} ${icon('arrowLeft')}</a></div>
          <div class="grid g-3" style="gap:12px">
            <div class="mini-stat"><span>${L('الحضور (30 يوم)', 'Attendance (30 days)')}</span><strong>${sum.present} <small>${L('يوم', 'days')}</small></strong></div>
            <div class="mini-stat"><span>${L('رصيد الإجازات', 'Leave balance')}</span><strong>${annual} <small>${L('يوم', 'days')}</small></strong></div>
            <div class="mini-stat"><span>${L('صافي الراتب', 'Net salary')}</span><strong style="font-size:14px">${fmtMoney(pay.net)}</strong></div>
          </div>
          <div class="divider"></div>
          <div class="row between"><span class="small muted">${L('طلباتي الأخيرة', 'My recent requests')}</span><span class="badge brand plain">${L(`${myReqCount} طلب`, `${myReqCount} ${myReqCount === 1 ? 'request' : 'requests'}`)}</span></div>
          ${[...DB.data.leaves.filter((l) => l.employeeId === me.id).map((l) => ({ t: L('إجازة', 'Leave'), s: l.status, d: l.from })), ...DB.data.requests.filter((r) => r.employeeId === me.id).map((r) => ({ t: r.title, s: r.status, d: r.from }))].slice(0, 3).map((x) => `
            <div class="list-row"><span class="s-ico" style="background:var(--line-2);color:var(--muted)">${icon('file')}</span>
              <div class="l-main"><strong>${esc(x.t)}</strong><span>${fmtDate(x.d)}</span></div>${statusBadge(x.s)}</div>`).join('')}
        </div>
      </div>

      <div>
        <div class="phone">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="p-hello">
              <span class="avatar avatar-36" style="${avStyle(me.name)}">${esc(initials(me.name))}</span>
              <div style="flex:1"><strong>${L('صباح الخير', 'Good morning')}، ${esc(me.name.split(' ')[0])} 👋</strong><span>${esc(HR.deptName(me.deptId))} · ${esc(HR.branchName(me.branchId))}</span></div>
              ${icon('bell', 'text-muted')}
            </div>
            <div class="p-clock">
              <div class="t" id="p-time">${clock}</div>
              <div class="s">${days()[now.getDay()]} · ${L('لم تسجّل الحضور بعد', 'Not clocked in yet')}</div>
              <div class="p-check-row">
                <button id="p-check">${icon('pin')} ${L('حضور GPS', 'GPS clock-in')}</button>
                <button id="p-face" class="ghost" title="${L('بصمة الوجه', 'Face ID')}">${icon('camera')}</button>
              </div>
            </div>
            <div class="p-grid">
              <div class="p-tile"><span>${L('رصيد الإجازات', 'Leave balance')}</span><strong>${L(`${annual} يوم`, `${annual} days`)}</strong><small>${L('متاح', 'Available')}</small></div>
              <div class="p-tile"><span>${L('صافي الراتب', 'Net salary')}</span><strong>${fmtNum(pay.net / 1000)}K</strong><small>${L('ديسمبر', 'December')}</small></div>
              <div class="p-tile"><span>${L('أيام الحضور', 'Days present')}</span><strong>${sum.present}</strong><small>${L('آخر 30 يوم', 'Last 30 days')}</small></div>
              <div class="p-tile"><span>${L('ساعات إضافية', 'Overtime')}</span><strong>${Math.round(sum.otMin / 60)}</strong><small>${L('هذا الشهر', 'This month')}</small></div>
            </div>
            <div class="p-card">
              <div class="row between" style="margin-bottom:4px"><strong style="font-size:11px;color:#101828">${L('طلباتي', 'My requests')}</strong><span style="font-size:9px;color:#F26B21;font-weight:700">${L('عرض الكل', 'View all')}</span></div>
              ${[[L('إجازة سنوية', 'Annual leave'), L('3 أيام · قيد المراجعة', '3 days · Pending'), 'plane', '#EAF2FF', '#175CD3'], [L('قسيمة راتب نوفمبر', 'November payslip'), L('جاهزة للتحميل', 'Ready to download'), 'file', '#E7F8EF', '#067647'], [L('إذن خروج', 'Exit permit'), L('تمت الموافقة', 'Approved'), 'clock', '#FFF5E6', '#B54708']].map(([t, s, ic, bg, col]) => `
                <div class="p-row"><span class="p-ico" style="background:${bg};color:${col}">${icon(ic)}</span>
                  <div class="p-txt"><strong>${t}</strong><span>${s}</span></div>
                  ${icon('chevronLeft', 'text-soft')}</div>`).join('')}
            </div>
            <div class="p-tabbar">
              <div class="active">${icon('home')} ${L('الرئيسية', 'Home')}</div>
              <div>${icon('clock')} ${L('الحضور', 'Attendance')}</div>
              <div>${icon('plane')} ${L('الإجازات', 'Leaves')}</div>
              <div>${icon('users')} ${L('حسابي', 'Account')}</div>
            </div>
          </div>
        </div>
        <div class="center tiny muted mt-2">${L('معاينة تطبيق الموظف — تعمل على iOS و Android و الويب', 'Employee app preview — works on iOS, Android, and the web')}</div>
      </div>
    </div>`;
  },
  mount() {
    if (portalTimer) clearInterval(portalTimer);
    portalTimer = setInterval(() => {
      const el = $('#p-time');
      if (!el) { clearInterval(portalTimer); return; }
      const n = new Date();
      el.textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
    }, 15000);
    const me = Auth.employee();
    if (!me) return;
    const btn = $('#p-check');
    if (btn) btn.onclick = () => openCheckinGPS(me.id);
    const fbtn = $('#p-face');
    if (fbtn) fbtn.onclick = () => openCheckinFace(me.id);
    if ($('#pt-link')) $('#pt-link').onclick = () => toast(L('تم إرسال رابط التطبيق لكل الموظفين عبر SMS', 'The app link was sent to all employees via SMS'));
    if ($('#pt-slip')) $('#pt-slip').onclick = () => payslipModal(me.id);
    $('#pt-preview').onclick = () => toast(L('المعاينة التفاعلية — جرّب زر تسجيل الحضور', 'Interactive preview — try the clock-in button'));
  },
};

/* ------------------------------- login ---------------------------------- */
/* Decorative animated hero: aurora blobs + fine flowing wave ribbons. */
function heroWaves() {
  const ribbon = (count, gap, amp, top) => {
    let out = '';
    for (let i = 0; i < count; i++) {
      const y = top + i * gap;
      const a = amp * (1 - i / (count * 1.8));
      out += `<path d="M-140 ${y} C 80 ${y - a}, 240 ${y + a * .85}, 430 ${y - a * .3} S 700 ${y + a * .9}, 1040 ${y - a * .5}" />`;
    }
    return out;
  };
  return `<div class="login-visual" aria-hidden="true">
    <span class="aurora a1"></span><span class="aurora a2"></span><span class="aurora a3"></span>
    <svg class="hero-waves" viewBox="0 0 900 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="waveGradA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ff7d9c" stop-opacity=".9" />
          <stop offset=".45" stop-color="#c06bff" stop-opacity=".55" />
          <stop offset="1" stop-color="#7d8bff" stop-opacity=".12" />
        </linearGradient>
        <linearGradient id="waveGradB" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#9f8bff" stop-opacity=".5" />
          <stop offset=".55" stop-color="#ff7aa8" stop-opacity=".3" />
          <stop offset="1" stop-color="#ffffff" stop-opacity=".06" />
        </linearGradient>
      </defs>
      <g class="wave-group wave-a" stroke="url(#waveGradA)" stroke-width="1">${ribbon(30, 22, 92, 60)}</g>
      <g class="wave-group wave-b" stroke="url(#waveGradB)" stroke-width="1">${ribbon(24, 28, 72, 30)}</g>
    </svg>
  </div>`;
}

/* Split a sentence into animated word spans (word-by-word reveal). */
function splitWords(text, base = 0) {
  return String(text).split(/\s+/).filter(Boolean)
    .map((w, i) => `<span class="w"><i style="--i:${base + i}">${esc(w)}</i></span>`).join(' ');
}

function authShell(formHtml) {
  const headline = L('كل شغل الـ HR في نظام واحد — من أي مكان', 'All your HR work in one system — from anywhere');
  const en = I18n.isEn();
  return `<div class="login-wrap">
    <div class="login-side">
      ${heroWaves()}
      <div class="login-brand">
        <div class="brand-logo" style="background:rgba(255,255,255,.18);box-shadow:none;backdrop-filter:blur(6px)">${icon('layers')}</div>
        <div><div style="font-weight:800;font-size:18px;color:#fff">SmartHR</div><div style="font-size:11px;color:rgba(255,255,255,.75)">by TechNova</div></div>
      </div>
      <div class="login-copy">
        <h1 class="login-headline">${splitWords(headline)}</h1>
        <p class="login-lead">${L('حضور وانصراف، ورديات، إجازات، سلف، ومرتبات تتقفل بضغطة زرار. فريقك يقدّم طلباته من الموبايل، وإنت توافق من مكانك.', 'Attendance, shifts, leaves, advances, and payroll closed with one click. Your team submits requests from mobile, and you approve from anywhere.')}</p>
        <div class="login-bullets">
          <div>${icon('check')} ${L('حضور تلقائي بالـ GPS وبصمة الوجه', 'Automatic attendance via GPS and face ID')}</div>
          <div>${icon('check')} ${L('تقفيل مرتبات الشهر في دقائق بدل أيام', 'Close monthly payroll in minutes, not days')}</div>
          <div>${icon('check')} ${L('تقارير فورية لكل فرع وقسم', 'Instant reports for every branch and department')}</div>
        </div>
      </div>
      <div class="login-foot">
        <div class="login-credit">${L('تم تصميم الموقع <strong>By Ahmed Eltohamy</strong>', 'Website designed by <strong>Ahmed Eltohamy</strong>')}</div>
        <div class="login-rights">© 2026 TechNova · ${L('جميع الحقوق محفوظة', 'All rights reserved')}</div>
      </div>
    </div>
    <div class="login-form-wrap">
      <div class="login-card">
        <div class="auth-lang" role="group" aria-label="${L('اختيار اللغة', 'Language')}">
          <button type="button" class="auth-lang-opt ${en ? '' : 'active'}" data-action="set-lang" data-lang="ar" lang="ar" aria-pressed="${!en}">${icon('globe')} عربي</button>
          <button type="button" class="auth-lang-opt ${en ? 'active' : ''}" data-action="set-lang" data-lang="en" lang="en" aria-pressed="${en}">${icon('globe')} English</button>
        </div>
        ${formHtml}
      </div>
    </div>
  </div>`;
}

function authError(root, msg) {
  const box = root.querySelector('.auth-err');
  if (!box) { toast(msg, 'error'); return; }
  box.textContent = msg;
  box.hidden = false;
}

Pages.login = {
  title: 'تسجيل الدخول',
  render() {
    return authShell(`
      <h2>${L('أهلاً بعودتك', 'Welcome back')}</h2>
      <div class="muted">${L('سجّل الدخول لإدارة فريقك', 'Sign in to manage your team')}</div>

      <div class="auth-demo">
        <div class="auth-demo-title">${icon('key')} ${L('بيانات تجريبية جاهزة — اضغط لملء الحقول', 'Demo credentials — click to fill the form')}</div>
        <button type="button" class="auth-chip" data-fill="manager@smarthr.co">
          <span class="auth-tag">${L('مدير', 'Manager')}</span>
          <span><strong>manager@smarthr.co</strong><small>demo1234</small></span>
        </button>
        <button type="button" class="auth-chip" data-fill="menna@smarthr.co">
          <span class="auth-tag">HR</span>
          <span><strong>menna@smarthr.co</strong><small>demo1234</small></span>
        </button>
        <button type="button" class="auth-chip" data-fill="ahmed.sayed@smarthr.co">
          <span class="auth-tag alt">${L('موظف', 'Employee')}</span>
          <span><strong>ahmed.sayed@smarthr.co</strong><small>demo1234</small></span>
        </button>
      </div>

      <form id="login-form" autocomplete="on">
        <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" value="menna@smarthr.co" placeholder="name@smarthr.co" required></div>
        <div class="field"><label>${L('كلمة المرور', 'Password')} <button type="button" class="link tiny pw-toggle" id="pw-eye">${L('عرض', 'Show')}</button></label><input class="input" type="password" name="pass" value="demo1234" required></div>
        <div class="auth-err" hidden></div>
        <div class="row between"><label class="check"><input type="checkbox" checked> ${L('تذكرني', 'Remember me')}</label><a class="link tiny" href="#" id="forgot-link">${L('نسيت كلمة المرور؟', 'Forgot password?')}</a></div>
        <button class="btn btn-primary" style="height:42px;width:100%" type="submit" id="login-btn">${L('تسجيل الدخول', 'Sign in')}</button>
      </form>

      <div class="auth-switch">${L('ليس لديك حساب؟', 'No account yet?')} <a class="link" href="#/signup">${L('إنشاء حساب جديد', 'Create a new account')}</a></div>
      <div class="auth-secure">
        <span class="secure-ico">${icon('shield')}</span>
        <span class="secure-text">${L('تسجيل دخول آمن · SSO متاح للشركات', 'Secure sign-in · SSO available for enterprises')}</span>
      </div>`);
  },
  mount(root) {
    const form = root.querySelector('#login-form');
    const email = form.querySelector('[name=email]');
    const pass = form.querySelector('[name=pass]');
    const btn = root.querySelector('#login-btn');
    const eye = root.querySelector('#pw-eye');

    root.querySelectorAll('[data-fill]').forEach((b) => b.onclick = () => {
      email.value = b.dataset.fill;
      pass.value = 'demo1234';
      pass.focus();
      const box = root.querySelector('.auth-err');
      if (box) box.hidden = true;
    });

    eye.onclick = () => {
      const show = pass.type === 'password';
      pass.type = show ? 'text' : 'password';
      eye.textContent = show ? L('إخفاء', 'Hide') : L('عرض', 'Show');
    };

    root.querySelector('#forgot-link').onclick = (e) => { e.preventDefault(); forgotModal(email.value); };

    form.onsubmit = async (e) => {
      e.preventDefault();
      const box = root.querySelector('.auth-err');
      if (box) box.hidden = true;
      btn.disabled = true;
      btn.textContent = L('جارٍ التحقق…', 'Verifying…');
      const res = await Auth.verify(email.value, pass.value);
      btn.disabled = false;
      btn.textContent = L('تسجيل الدخول', 'Sign in');
      if (res.error) {
        authError(root, res.error === 'notfound'
          ? L('لا يوجد حساب بهذا البريد الإلكتروني — أنشئ حسابًا جديدًا.', 'No account with this email — create a new account.')
          : res.error === 'disabled'
            ? L('هذا الحساب موقوف. تواصل مع مسؤول الموارد البشرية.', 'This account is disabled. Contact your HR administrator.')
            : L('كلمة المرور غير صحيحة. حاول مرة أخرى.', 'Incorrect password. Please try again.'));
        return;
      }
      Auth.signIn(res.account);
      toast(L('تم تسجيل الدخول بنجاح', 'Signed in successfully'));
      App.go('#/dashboard');
    };
  },
};

function forgotModal(prefill) {
  openModal({
    title: L('إعادة تعيين كلمة المرور', 'Reset password'),
    sub: L('أدخل بريدك ثم اختر كلمة مرور جديدة (نسخة تجريبية بدون بريد فعلي)', 'Enter your email, then choose a new password (demo — no real email is sent)'),
    size: 'narrow',
    body: `<form id="forgot-form" class="form-grid">
      <div class="field full"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" value="${esc(prefill || '')}" required placeholder="name@smarthr.co"></div>
      <div class="field full" id="pw-fields" hidden><label>${L('كلمة المرور الجديدة', 'New password')}</label><input class="input" type="password" name="pass" minlength="6" placeholder="${L('6 أحرف على الأقل', 'At least 6 characters')}">
        <div class="tiny muted" style="margin-top:5px">${L('كلمة المرور التجريبية الحالية لكل الحسابات: demo1234', 'Current demo password for all accounts: demo1234')}</div></div>
      <div class="auth-err" hidden></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn btn-primary" id="forgot-next">${L('متابعة', 'Continue')}</button>`,
    onMount: (root) => {
      const form = root.querySelector('#forgot-form');
      const next = root.querySelector('#forgot-next');
      const fields = root.querySelector('#pw-fields');
      const err = root.querySelector('.auth-err');
      const fail = (m) => { err.textContent = m; err.hidden = false; };
      next.onclick = async () => {
        err.hidden = true;
        const fd = new FormData(form);
        const email = fd.get('email');
        const acc = Auth.byEmail(email);
        if (!acc) { fail(L('لا يوجد حساب بهذا البريد. تأكد من البريد أو أنشئ حسابًا جديدًا.', 'No account with this email. Check the address or create a new account.')); return; }
        if (fields.hidden) {
          fields.hidden = false;
          next.textContent = L('حفظ كلمة المرور', 'Save password');
          form.querySelector('[name=pass]').focus();
          return;
        }
        const p = fd.get('pass');
        if (!p || String(p).length < 6) { fail(L('كلمة المرور يجب أن تكون 6 أحرف على الأقل.', 'Password must be at least 6 characters.')); return; }
        await Auth.setPassword(email, p);
        closeModal();
        toast(L('تم تحديث كلمة المرور — يمكنك تسجيل الدخول الآن', 'Password updated — you can sign in now'));
      };
    },
  });
}

/* ------------------------------- signup --------------------------------- */
Pages.signup = {
  title: 'إنشاء حساب',
  render() {
    const depts = DB.data.departments;
    return authShell(`
      <h2>${L('إنشاء حساب جديد', 'Create a new account')}</h2>
      <div class="muted">${L('سجّل حسابك للدخول على النظام — موظف HR أو موظف بالشركة', 'Register to access the system — as an HR member or an employee')}</div>

      <form id="signup-form">
        <div class="field"><label>${L('الاسم الكامل', 'Full name')}</label><input class="input" name="name" required placeholder="${L('مثال: محمد أحمد', 'e.g. Mohamed Ahmed')}"></div>
        <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" required placeholder="name@smarthr.co"></div>
        <div class="auth-grid">
          <div class="field"><label>${L('كود الموظف (اختياري)', 'Employee code (optional)')}</label><input class="input" name="code" placeholder="EMP-1001"></div>
          <div class="field"><label>${L('نوع الحساب', 'Account type')}</label><select class="select" name="role">
            <option value="employee">${L('موظف', 'Employee')}</option>
            <option value="hr">${L('موظف HR', 'HR member')}</option>
          </select></div>
        </div>
        <div class="auth-grid">
          <div class="field"><label>${L('القسم', 'Department')}</label><select class="select" name="deptId">
            ${depts.map((d) => `<option value="${d.id}">${esc(HR.deptName(d.id))}</option>`).join('')}
          </select></div>
          <div class="field"><label>${L('المسمى الوظيفي', 'Job title')}</label><input class="input" name="jobTitle" placeholder="${L('اختياري', 'Optional')}"></div>
        </div>
        <div class="auth-grid">
          <div class="field"><label>${L('كلمة المرور', 'Password')}</label><input class="input" type="password" name="pass" minlength="6" required placeholder="${L('6 أحرف على الأقل', 'At least 6 characters')}"></div>
          <div class="field"><label>${L('تأكيد كلمة المرور', 'Confirm password')}</label><input class="input" type="password" name="pass2" minlength="6" required></div>
        </div>
        <div class="auth-err" hidden></div>
        <div class="ck-note">${icon('info')} <span>${L('معك كود موظف من HR؟ أدخله لربط الحساب بملفك. لو الكود غير موجود سيُنشأ ملف موظف جديد بنفس الكود. ولو الكود يخص موظفًا آخر سيُرفض لحماية بياناته — اتركه فارغًا لإنشاء ملف باسمك.', 'Have an employee code from HR? Enter it to link your profile. A new code creates a new profile with that code. A code that belongs to another employee is rejected to protect their data — leave it empty to create your own profile.')}</span></div>
        <button class="btn btn-primary" style="height:42px;width:100%" type="submit" id="signup-btn">${L('إنشاء الحساب والدخول', 'Create account & sign in')}</button>
      </form>

      <div class="auth-switch">${L('لديك حساب بالفعل؟', 'Already have an account?')} <a class="link" href="#/login">${L('تسجيل الدخول', 'Sign in')}</a></div>`);
  },
  mount(root) {
    const form = root.querySelector('#signup-form');
    const btn = root.querySelector('#signup-btn');
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const pass = String(fd.get('pass') || '');
      if (pass.length < 6) { authError(root, L('كلمة المرور يجب أن تكون 6 أحرف على الأقل.', 'Password must be at least 6 characters.')); return; }
      if (pass !== fd.get('pass2')) { authError(root, L('كلمتا المرور غير متطابقتين.', 'Passwords do not match.')); return; }
      const box = root.querySelector('.auth-err');
      if (box) box.hidden = true;
      btn.disabled = true;
      btn.textContent = L('جارٍ إنشاء الحساب…', 'Creating account…');
      const res = await Auth.create({
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        password: pass,
        code: String(fd.get('code') || '').trim(),
        deptId: fd.get('deptId'),
        jobTitle: String(fd.get('jobTitle') || '').trim(),
        role: fd.get('role'),
      });
      btn.disabled = false;
      btn.textContent = L('إنشاء الحساب والدخول', 'Create account & sign in');
      if (res.error) {
        authError(root, res.error === 'exists' ? L('هذا البريد مستخدم بالفعل — سجّل الدخول بدلًا من ذلك.', 'This email is already registered — sign in instead.')
          : res.error === 'linked' ? L('هذا الموظف مرتبط بحساب بالفعل — استخدم «نسيت كلمة المرور».', 'This employee already has an account — use “Forgot password”.')
            : res.error === 'mismatch' ? L(`الكود ${res.employeeCode} مسجّل باسم «${res.employeeName}» وليس اسمك. اترك كود الموظف فارغًا لإنشاء ملف جديد باسمك.`, `Code ${res.employeeCode} belongs to “${res.employeeName}”, not you. Leave the employee code empty to create a new profile.`)
              : res.error === 'nouser' ? L('تعذّر استخدام هذا الكود — جرّب كودًا آخر أو اتركه فارغًا لإنشاء ملف جديد.', 'This code cannot be used — try another one or leave it empty to create a new profile.')
                : res.error === 'disabled' ? L('ملف الموظف موقوف ولا يمكن ربط حساب به.', 'This employee profile is disabled.')
                  : L('تعذّر إنشاء الحساب. حاول مرة أخرى.', 'Could not create the account. Please try again.'));
        return;
      }
      Auth.signIn(res.account);
      toast(L('تم إنشاء الحساب وتسجيل الدخول', 'Account created and signed in'));
      App.go('#/dashboard');
    };
  },
};

/* ============================== js/app.js ============================== */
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
