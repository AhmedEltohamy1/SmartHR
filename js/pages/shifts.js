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
