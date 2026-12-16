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
