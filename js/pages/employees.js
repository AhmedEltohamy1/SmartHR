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
