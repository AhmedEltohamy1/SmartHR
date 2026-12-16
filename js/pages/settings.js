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
