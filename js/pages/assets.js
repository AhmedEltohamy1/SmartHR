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
