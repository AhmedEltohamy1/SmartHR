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
