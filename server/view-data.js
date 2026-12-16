/* ==========================================================================
   SmartHR - View stored data
   Reads the SQLite database, then writes:
     1) data/smarthr-export.json  -> raw readable JSON
     2) data/data-view.html       -> a nice Arabic RTL page with tables
   Works offline (does NOT need the server running).
   ========================================================================== */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DB_FILE = path.join(__dirname, 'data', 'smarthr.db');
const JSON_FILE = path.join(__dirname, 'data', 'smarthr-export.json');
const HTML_FILE = path.join(__dirname, 'data', 'data-view.html');

if (!fs.existsSync(DB_FILE)) {
  console.error('\n[!] No database found yet. Run start.bat once, then try again.\n');
  process.exit(1);
}

const db = new DatabaseSync(DB_FILE);
db.exec('CREATE TABLE IF NOT EXISTS store (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, updated_at TEXT NOT NULL);');
const row = db.prepare('SELECT data, updated_at FROM store WHERE id = 1').get();

if (!row) {
  console.log('\n[!] The database exists but is empty (no data saved yet).');
  console.log('    Open the site through the server, make any change, then retry.\n');
  process.exit(0);
}

const data = JSON.parse(row.data);
fs.writeFileSync(JSON_FILE, JSON.stringify(data, null, 2), 'utf8');

/* ----------------------------- HTML builder ------------------------------ */
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function cell(v) {
  if (v === null || v === undefined) return '<span class="nul">—</span>';
  if (typeof v === 'boolean') return v ? 'نعم' : 'لا';
  if (typeof v === 'object') return '<code>' + esc(JSON.stringify(v)) + '</code>';
  const s = String(v);
  return esc(s);
}
const AR = {
  employees: 'الموظفون', departments: 'الأقسام', branches: 'الفروع', shifts: 'الورديات',
  leaves: 'الإجازات', requests: 'الطلبات', overtime: 'الأوفرتايم', jobs: 'الوظائف',
  candidates: 'المتقدمون', reviews: 'التقييمات', assets: 'الأصول', trainings: 'التدريب',
  holidays: 'الإجازات الرسمية', notifications: 'الإشعارات', leaveTypes: 'أنواع الإجازات',
  requestTypes: 'أنواع الطلبات', candStages: 'مراحل التوظيف', policies: 'السياسات',
  company: 'بيانات الشركة', session: 'الجلسة', attendanceOverrides: 'تعديلات الحضور',
  schedule: 'الجداول', payrollRuns: 'مسيّرات الرواتب', version: 'إصدار البيانات', refDay: 'يوم المرجع',
};
function title(k) { return AR[k] || k; }

function tableFor(rows) {
  if (!rows.length) return '<p class="empty">لا توجد سجلات</p>';
  if (typeof rows[0] !== 'object') {
    return '<table><thead><tr><th>#</th><th>القيمة</th></tr></thead><tbody>' +
      rows.map((v, i) => `<tr><td>${i + 1}</td><td>${cell(v)}</td></tr>`).join('') +
      '</tbody></table>';
  }
  const cols = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
  const head = cols.map((c) => `<th>${esc(c)}</th>`).join('');
  const body = rows.map((r) => '<tr>' + cols.map((c) => `<td>${cell(r[c])}</td>`).join('') + '</tr>').join('');
  return `<div class="tw"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function sectionsFrom(obj) {
  let out = '';
  for (const key of Object.keys(obj)) {
    const v = obj[key];
    if (Array.isArray(v)) {
      out += `<section><h2>${esc(title(key))} <span class="count">${v.length}</span></h2>${tableFor(v)}</section>`;
    } else if (v && typeof v === 'object') {
      out += `<section><h2>${esc(title(key))}</h2>${tableFor([v])}</section>`;
    }
  }
  return out;
}

const cards = Object.keys(data).map((k) => {
  const v = data[k];
  const n = Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : '—');
  const label = Array.isArray(v) ? 'سجل' : 'حقل';
  return `<a class="card" href="#sec-${esc(k)}"><strong>${esc(title(k))}</strong><span>${n} ${label}</span></a>`;
}).join('');

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SmartHR — البيانات المخزّنة</title>
<style>
  :root{--bg:#f6f7f9;--card:#fff;--ink:#1b2333;--muted:#667085;--line:#e6e9ef;--brand:#f26b21;--soft:#f2f4f7;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font-family:'Cairo','Segoe UI',Tahoma,sans-serif;font-size:14px}
  header{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--line);padding:14px 20px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
  header .logo{width:38px;height:38px;border-radius:11px;background:var(--brand);color:#fff;display:grid;place-items:center;font-weight:800}
  header h1{font-size:17px;margin:0}
  header .meta{color:var(--muted);font-size:12px;margin-top:2px}
  header input{margin-inline-start:auto;padding:9px 13px;border:1px solid var(--line);border-radius:10px;font:inherit;min-width:220px;outline:none}
  header input:focus{border-color:var(--brand)}
  .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;padding:16px 20px 4px}
  .card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:3px;text-decoration:none;color:inherit}
  .card:hover{border-color:var(--brand);box-shadow:0 4px 14px rgba(242,107,33,.08)}
  .card strong{font-size:13px}.card span{color:var(--muted);font-size:11.5px}
  section{padding:14px 20px 4px}
  section h2{font-size:15px;margin:6px 0 10px;display:flex;align-items:center;gap:8px}
  .count{background:var(--soft);color:var(--muted);border-radius:20px;padding:1px 9px;font-size:11px;font-weight:700}
  .tw{overflow:auto;border:1px solid var(--line);border-radius:12px;background:#fff;max-height:70vh}
  table{border-collapse:collapse;width:100%;font-size:12px;white-space:nowrap}
  thead th{position:sticky;top:0;background:#fafbfc;text-align:right;font-weight:800;color:#475467;padding:10px 12px;border-bottom:1px solid var(--line);font-size:11.5px}
  tbody td{padding:9px 12px;border-bottom:1px solid #f1f3f6;vertical-align:top}
  tbody tr:hover{background:#fcfcfd}
  td code{background:var(--soft);padding:1px 5px;border-radius:5px;font-size:11px;color:#475467}
  .nul{color:#c0c5cf}
  .empty{color:var(--muted);background:#fff;border:1px dashed var(--line);border-radius:12px;padding:16px;margin:0}
  footer{padding:20px;color:var(--muted);font-size:11.5px;text-align:center}
</style></head><body>
<header>
  <div class="logo">HR</div>
  <div><h1>SmartHR — البيانات المخزّنة في قاعدة SQLite</h1>
  <div class="meta">آخر تحديث: ${esc(row.updated_at)} · ${esc(DB_FILE)}</div></div>
  <input id="q" type="search" placeholder="ابحث في كل البيانات…">
</header>
<div class="cards">${cards}</div>
<div id="content">${sectionsFrom(data)}</div>
<footer>تم إنشاء هذه الصفحة تلقائيًا من قاعدة البيانات. أعد تشغيل view-data.bat لتحديثها.</footer>
<script>
  const q = document.getElementById('q');
  q.addEventListener('input', () => {
    const term = q.value.trim().toLowerCase();
    document.querySelectorAll('#content section').forEach((sec) => {
      let shown = 0;
      sec.querySelectorAll('tbody tr').forEach((tr) => {
        const ok = !term || tr.textContent.toLowerCase().includes(term);
        tr.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      sec.style.display = (!term || shown > 0) ? '' : 'none';
    });
  });
</script>
</body></html>`;

fs.writeFileSync(HTML_FILE, html, 'utf8');

/* ------------------------------- Console --------------------------------- */
console.log('\n============================================================');
console.log('  SmartHR - data stored in SQLite');
console.log('------------------------------------------------------------');
console.log('  DB file : ' + DB_FILE);
console.log('  Updated : ' + row.updated_at);
console.log('------------------------------------------------------------');
for (const key of Object.keys(data)) {
  const v = data[key];
  let info;
  if (Array.isArray(v)) info = v.length + ' records';
  else if (v && typeof v === 'object') info = Object.keys(v).length + ' keys';
  else info = String(v);
  console.log('  ' + key.padEnd(22) + ' : ' + info);
}
console.log('------------------------------------------------------------');
console.log('  Readable page : ' + HTML_FILE);
console.log('  Raw JSON      : ' + JSON_FILE);
console.log('============================================================\n');
