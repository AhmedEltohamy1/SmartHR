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
