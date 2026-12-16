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
