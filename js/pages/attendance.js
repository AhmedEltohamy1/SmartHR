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
