/* ==========================================================================
   SmartHR — Dashboard (template-aligned admin overview)
   ========================================================================== */
'use strict';

Pages.dashboard = {
  title: 'لوحة التحكم',
  render() {
    const db = HR.db();
    const day = HR.refDay();
    const stats = HR.todayStats(day);
    const emps = HR.activeEmployees();
    const pendingL = db.leaves.filter((l) => l.status === 'pending').length;
    const pendingR = db.requests.filter((r) => r.status === 'pending').length;
    const monthKey = todayISO().slice(0, 7);
    const ot = emps.reduce((a, e) => a + HR.attendanceSummary(e.id, monthKey + '-01', day).otMin, 0);
    const payroll = emps.reduce((a, e) => a + HR.payrollFor(e, monthKey).net, 0);
    const lastMonth = (() => { const d = new Date(); d.setMonth(d.getMonth() - 1); return iso(d).slice(0, 7); })();
    const payrollPrev = emps.reduce((a, e) => a + HR.payrollFor(e, lastMonth).net, 0);

    /* Signed-in user: the dashboard must greet the actual account, never a fixed demo name. */
    const me = (typeof Auth !== 'undefined' && Auth.employee && Auth.employee()) || null;
    const isHrUser = (typeof Auth !== 'undefined' && Auth.canManage) ? Auth.canManage() : true;
    const meName = (me && me.name) || L('منة الله ياسر', 'Menna Allah Yasser');
    const meFirst = meName.split(' ')[0];
    const meRec = me ? HR.attendanceFor(me.id, day) : null;
    const myPending = me
      ? db.leaves.filter((l) => l.employeeId === me.id && l.status === 'pending').length
        + db.requests.filter((r) => r.employeeId === me.id && r.status === 'pending').length
      : 0;
    const myAnnualLeft = me
      ? Math.max(0, ((me.leaveBalances && me.leaveBalances.annual) || 21)
        - db.leaves.filter((l) => l.employeeId === me.id && l.type === 'annual' && l.status === 'approved')
          .reduce((a, l) => a + (l.days || 0), 0))
      : 0;
    const mySummary = me ? HR.attendanceSummary(me.id, monthKey + '-01', day) : null;
    const myStatus = !meRec ? L('—', '—')
      : meRec.status === 'leave' ? L('إجازة', 'On leave')
        : meRec.in != null ? (meRec.out != null ? L('مكتمل', 'Complete') : L('حاضر', 'Present'))
          : meRec.status === 'weekend' ? L('راحة', 'Weekend') : L('لم يسجّل', 'Not yet');

    const openJobs = db.jobs.filter((j) => j.status === 'open').length;
    const hired = db.candidates.filter((c) => c.stage === 'hired').length;
    const newHires = db.employees.filter((e) => e.joinDate >= iso(addDays(new Date(), -30))).length;

    const byDept = db.departments
      .map((d) => ({ label: HR.deptName(d.id), value: emps.filter((e) => e.deptId === d.id).length, color: d.color }))
      .sort((a, b) => b.value - a.value);

    const clocked = emps
      .map((e) => ({ e, r: HR.attendanceFor(e.id, day) }))
      .filter((x) => x.r.in != null)
      .sort((a, b) => b.r.in - a.r.in);

    const lateList = emps
      .map((e) => ({ e, r: HR.attendanceFor(e.id, day) }))
      .filter((x) => x.r.status === 'late')
      .sort((a, b) => (b.r.late || 0) - (a.r.late || 0));

    const top = db.employees
      .map((e) => { const rv = db.reviews.find((r) => r.employeeId === e.id); return { e, rating: rv ? rv.rating : 0, goal: rv ? Math.round(rv.goals.reduce((a, g) => a + g.progress, 0) / rv.goals.length) : 0 }; })
      .filter((x) => x.rating > 0)
      .sort((a, b) => b.rating - a.rating);

    // last 7 working days attendance %
    const workDays = [];
    let cur = parseISO(day);
    while (workDays.length < 7) {
      if (HR.workday(iso(cur))) workDays.unshift(iso(cur));
      cur = addDays(cur, -1);
    }
    const series = workDays.map((ds) => {
      const recs = emps.map((e) => HR.attendanceFor(e.id, ds));
      const exp = recs.filter((r) => ['present', 'late', 'absent'].includes(r.status)).length || 1;
      const pres = recs.filter((r) => ['present', 'late'].includes(r.status)).length;
      return Math.round((pres / exp) * 100);
    });

    const statusCounts = {
      full: emps.filter((e) => e.type === 'full' && e.branchId !== 'remote').length,
      part: emps.filter((e) => e.type === 'part').length,
      contract: emps.filter((e) => e.type === 'contract').length,
      remote: emps.filter((e) => e.branchId === 'remote').length,
    };

    const kpisTop = isHrUser ? [
      kpiCard({ label: L('نسبة الحضور اليوم', 'Attendance today'), value: stats.rate + '%', icon: 'clock', color: '#12B76A', bg: 'var(--green-bg)', delta: 2.4, deltaLabel: L('مقارنة بالأمس', 'vs. yesterday'), spark: series.slice(-6) }),
      kpiCard({ label: L('إجمالي الموظفين', 'Total employees'), value: emps.length, unit: L('موظف', 'employees'), icon: 'users', color: '#2E90FA', bg: 'var(--blue-bg)', delta: 4.8, deltaLabel: L(`${newHires} تعيينات هذا الشهر`, `${newHires} hires this month`), spark: [12, 14, 13, 16, 18, 20, 22] }),
      kpiCard({ label: L('طلبات بانتظار الاعتماد', 'Requests awaiting approval'), value: pendingL + pendingR, unit: L('طلب', 'requests'), icon: 'clipboard', color: '#EE46BC', bg: 'var(--pink-bg)', deltaLabel: L(`${pendingL} إجازة · ${pendingR} طلب`, `${pendingL} leave · ${pendingR} request`), link: L('عرض الطلبات', 'View requests'), go: '#/requests' }),
      kpiCard({ label: L('وظائف مفتوحة', 'Open positions'), value: openJobs, unit: L('وظيفة', 'jobs'), icon: 'briefcase', color: '#7A5AF8', bg: 'var(--purple-bg)', deltaLabel: L(`${db.candidates.length} متقدم`, `${db.candidates.length} candidates`), link: L('إدارة التوظيف', 'Manage recruitment'), go: '#/recruitment' }),
    ].join('') : [
      kpiCard({ label: L('حضوري اليوم', 'My attendance today'), value: myStatus, icon: 'clock', color: '#12B76A', bg: 'var(--green-bg)', deltaLabel: meRec && meRec.in != null ? L(`دخول ${fmtTime(meRec.in)}`, `In ${fmtTime(meRec.in)}`) : L('لم يتم تسجيل الحضور بعد', 'No clock-in yet'), link: L('تسجيل الحضور', 'Clock in'), go: '#/portal' }),
      kpiCard({ label: L('طلباتي المعلّقة', 'My pending requests'), value: myPending, unit: L('طلب', 'requests'), icon: 'clipboard', color: '#EE46BC', bg: 'var(--pink-bg)', deltaLabel: L('بانتظار الاعتماد', 'Awaiting approval'), link: L('عرض طلباتي', 'View my requests'), go: '#/requests' }),
      kpiCard({ label: L('رصيد إجازاتي', 'My leave balance'), value: myAnnualLeft, unit: L('يوم', 'days'), icon: 'plane', color: '#7A5AF8', bg: 'var(--purple-bg)', deltaLabel: L('إجازة سنوية متبقية', 'Annual leave remaining'), link: L('عرض الإجازات', 'View leaves'), go: '#/leaves' }),
      kpiCard({ label: L('أيام حضوري هذا الشهر', 'My days this month'), value: mySummary ? mySummary.present : 0, unit: L('يوم', 'days'), icon: 'calendar', color: '#2E90FA', bg: 'var(--blue-bg)', deltaLabel: L(`تأخير ${mySummary ? mySummary.lateMin : 0} دقيقة`, `${mySummary ? mySummary.lateMin : 0} late minutes`), spark: series.slice(-6) }),
    ].join('');

    const kpisBottom = isHrUser ? [
      kpiCard({ label: L('تكلفة الرواتب (الشهر)', 'Payroll cost (month)'), value: fmtNum(Math.round(payroll / 1000)), unit: L('ألف ج.م', 'K EGP'), icon: 'wallet', color: '#15B79E', bg: 'var(--teal-bg)', delta: payrollPrev ? +(((payroll - payrollPrev) / payrollPrev) * 100).toFixed(1) : 0, deltaLabel: L('مقارنة بالشهر السابق', 'vs. last month'), link: L('المرتبات', 'Payroll'), go: '#/payroll' }),
      kpiCard({ label: L('ساعات إضافية (الشهر)', 'Overtime (month)'), value: Math.round(ot / 60), unit: L('ساعة', 'hours'), icon: 'timer', color: '#F79009', bg: 'var(--amber-bg)', deltaLabel: L('بانتظار الاعتماد', 'Pending approval'), link: L('الأوفر تايم', 'Overtime'), go: '#/attendance' }),
      kpiCard({ label: L('متقدمون للوظائف', 'Job candidates'), value: db.candidates.length, unit: L('متقدم', 'candidates'), icon: 'userPlus', color: '#2E90FA', bg: 'var(--blue-bg)', deltaLabel: L(`${hired} تم تعيينهم هذا الربع`, `${hired} hired this quarter`), link: L('عرض المتقدمين', 'View candidates'), go: '#/recruitment' }),
      kpiCard({ label: L('تعيينات جديدة', 'New hires'), value: newHires, unit: L('موظف', 'employees'), icon: 'award', color: '#12B76A', bg: 'var(--green-bg)', deltaLabel: L('خلال آخر 30 يوم', 'In the last 30 days'), link: L('ملف الموظفين', 'Employee records'), go: '#/employees' }),
    ].join('') : [
      kpiCard({ label: L('صافي راتبي (الشهر)', 'My net pay (month)'), value: me ? fmtNum(Math.round(HR.payrollFor(me, monthKey).net)) : '—', unit: L('ج.م', 'EGP'), icon: 'wallet', color: '#15B79E', bg: 'var(--teal-bg)', deltaLabel: L('حتى تاريخ اليوم', 'To date'), link: L('بوابة الموظف', 'Employee portal'), go: '#/portal' }),
      kpiCard({ label: L('ساعات إضافية (الشهر)', 'My overtime (month)'), value: mySummary ? +(mySummary.otMin / 60).toFixed(1) : 0, unit: L('ساعة', 'hours'), icon: 'timer', color: '#F79009', bg: 'var(--amber-bg)', deltaLabel: L('تحتاج اعتماد المدير', 'Needs manager approval'), link: L('سجل الحضور', 'Attendance log'), go: '#/attendance' }),
      kpiCard({ label: L('أيام غيابي هذا الشهر', 'My absence this month'), value: mySummary ? mySummary.absent : 0, unit: L('يوم', 'days'), icon: 'alert', color: '#F04438', bg: 'var(--red-bg)', deltaLabel: L('خلال الشهر الحالي', 'This month'), link: L('عرض السجل', 'View records'), go: '#/attendance' }),
      kpiCard({ label: L('ملفي الوظيفي', 'My profile'), value: me ? esc(me.code) : '—', icon: 'users', color: '#12B76A', bg: 'var(--green-bg)', deltaLabel: L('بياناتي ومستنداتي', 'My data and documents'), link: L('فتح البوابة', 'Open portal'), go: '#/portal' }),
    ].join('');

    const upcoming = db.holidays.filter((h) => h.date >= day).slice(0, 3);
    const birthdays = db.employees
      .map((e) => ({ e, md: e.birthDate.slice(5) }))
      .filter((x) => { const m = todayISO().slice(5); return x.md >= m; })
      .sort((a, b) => a.md.localeCompare(b.md)).slice(0, 2);

    const legend = [
      { label: L('حاضر', 'Present'), value: stats.present - stats.late, color: '#12B76A' },
      { label: L('متأخر', 'Late'), value: stats.late, color: '#F79009' },
      { label: L('غائب', 'Absent'), value: stats.absent, color: '#F04438' },
      { label: L('إجازة', 'Leave'), value: stats.leave, color: '#2E90FA' },
    ];
    const topPerformer = top[0];

    return `
    ${pageHead(L('لوحة التحكم', 'Dashboard'), L('نظرة سريعة على فريقك، الحضور، والطلبات المعلّقة', 'A quick look at your team, attendance, and pending requests'), isHrUser ? `
      <select class="select" style="width:auto;height:38px" id="dash-year">
        <option>${new Date().getFullYear()}</option>
        <option>${new Date().getFullYear() + 1}</option>
      </select>
      <button class="btn btn-ghost" data-action="dash-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" data-go="#/requests">${icon('plus')} ${L('إضافة طلب', 'New request')}</button>` : `
      <button class="btn btn-ghost" data-action="dash-export">${icon('download')} ${L('تصدير سجلي', 'Export my record')}</button>
      <button class="btn btn-primary" data-go="#/requests">${icon('plus')} ${L('طلب جديد', 'New request')}</button>`)}

    <div class="welcome-banner">
      ${avatar(meName, 56)}
      <div class="welcome-text">
        <h2>${L(`أهلاً بعودتك، ${meFirst} 👋`, `Welcome back, ${meFirst} 👋`)}</h2>
        ${isHrUser
          ? `<p>${L(`لديك <strong class="text-brand">${pendingL + pendingR} طلبات</strong> بانتظار الاعتماد، و${stats.late} موظف متأخر اليوم. يوم عمل موفّق!`, `You have <strong class="text-brand">${pendingL + pendingR} requests</strong> awaiting approval, and ${stats.late} employees late today. Have a productive day!`)}</p>`
          : `<p>${meRec && meRec.in != null
            ? L(`حضورك اليوم مسجّل الساعة <strong class="text-brand">${fmtTime(meRec.in)}</strong>${meRec.out != null ? ` · الانصراف ${fmtTime(meRec.out)}` : ''}. لديك <strong class="text-brand">${myAnnualLeft} يوم</strong> إجازة سنوية متبقية.`, `You clocked in at <strong class="text-brand">${fmtTime(meRec.in)}</strong>${meRec.out != null ? ` · out ${fmtTime(meRec.out)}` : ''}. You have <strong class="text-brand">${myAnnualLeft} days</strong> of annual leave left.`)
            : L(`لم تسجّل حضورك اليوم بعد — سجّله الآن بالـ GPS أو بصمة الوجه. لديك <strong class="text-brand">${myAnnualLeft} يوم</strong> إجازة سنوية متبقية.`, `You have not clocked in today — use GPS or Face ID. You have <strong class="text-brand">${myAnnualLeft} days</strong> of annual leave left.`)}</p>`}
      </div>
      <div class="welcome-actions">
        ${isHrUser
          ? `<button class="btn btn-dark" data-action="dash-schedule">${icon('calendar')} ${L('إضافة جدول', 'Add schedule')}</button>
             <button class="btn btn-primary" data-go="#/requests">${icon('clipboard')} ${L('إضافة طلب', 'New request')}</button>`
          : `<button class="btn btn-dark" data-action="dash-clock">${icon('pin')} ${L('تسجيل الحضور', 'Clock in')}</button>
             <button class="btn btn-primary" data-go="#/portal">${icon('phone')} ${L('بوابة الموظف', 'Employee portal')}</button>`}
      </div>
    </div>

    <div class="kpi-grid">${kpisTop}</div>
    <div class="kpi-grid mt-2">${kpisBottom}</div>

    ${isHrUser ? `<div class="grid g-dash3 mt-3">
      <div class="stack">
        <div class="card">
          <div class="card-head"><div><h3>${L('حالة الموظفين', 'Employee status')}</h3><span class="hint">${L(`${emps.length} موظف على رأس العمل`, `${emps.length} active employees`)}</span></div><a class="card-link" href="#/employees">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
          ${Chart.stacked([
            { label: L('دوام كامل', 'Full-time'), value: statusCounts.full, color: '#F26B21' },
            { label: L('دوام جزئي', 'Part-time'), value: statusCounts.part, color: '#7A5AF8' },
            { label: L('بعقد', 'Contract'), value: statusCounts.contract, color: '#F79009' },
            { label: L('عن بُعد', 'Remote'), value: statusCounts.remote, color: '#15B79E' },
          ], { height: 14 })}
          <div class="grid g-2 mt-3" style="gap:10px">
            <div class="mini-stat"><span>${L('دوام كامل', 'Full-time')}</span><strong>${statusCounts.full}<small> ${L('موظف', 'emp.')}</small></strong></div>
            <div class="mini-stat"><span>${L('دوام جزئي', 'Part-time')}</span><strong>${statusCounts.part}<small> ${L('موظف', 'emp.')}</small></strong></div>
            <div class="mini-stat"><span>${L('بعقد', 'Contract')}</span><strong>${statusCounts.contract}<small> ${L('موظف', 'emp.')}</small></strong></div>
            <div class="mini-stat"><span>${L('عن بُعد', 'Remote')}</span><strong>${statusCounts.remote}<small> ${L('موظف', 'emp.')}</small></strong></div>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>${L('أفضل الموظفين أداءً', 'Top performers')}</h3><a class="card-link" href="#/performance">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
          ${topPerformer ? `<div class="performer">
            ${avatar(topPerformer.e.name, 52)}
            <div style="flex:1;min-width:0">
              <strong>${esc(topPerformer.e.name)}</strong>
              <span>${esc(topPerformer.e.jobTitle)}</span>
            </div>
            <div class="performer-score">${topPerformer.rating.toFixed(1)}<small>/5</small></div>
          </div>` : `<div class="empty">${L('لا توجد تقييمات بعد', 'No reviews yet')}</div>`}
          ${top.slice(1, 4).map((t) => `
            <div class="list-row">
              ${avatar(t.e.name, 32)}
              <div class="l-main"><strong>${esc(t.e.name)}</strong><span>${esc(t.e.jobTitle)}</span></div>
              <div class="l-end" style="min-width:64px"><strong style="color:var(--brand)">${t.rating.toFixed(1)}/5</strong>
                <div class="progress" style="height:4px;margin-top:4px"><span style="width:${(t.rating / 5) * 100}%;background:var(--brand)"></span></div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head"><div><h3>${L('نظرة عامة على الحضور', 'Attendance overview')}</h3><span class="hint">${fmtDate(day)}</span></div><a class="card-link" href="#/attendance">${L('التفاصيل', 'Details')} ${icon('arrowLeft')}</a></div>
          <div style="display:grid;place-items:center;padding:4px 0 2px">
            ${Chart.donut(legend, { size: 176, thickness: 22, center: stats.total, sub: L('إجمالي الفريق', 'Total team') })}
          </div>
          <div class="att-stat-list">
            ${legend.map((l) => `<div class="att-stat"><span class="legend-dot" style="background:${l.color}"></span><span>${l.label}</span><strong>${l.value}</strong><span class="tiny soft">${stats.total ? Math.round((l.value / stats.total) * 100) : 0}%</span></div>`).join('')}
          </div>
          <div class="divider"></div>
          <div class="row between"><span class="small muted">${L('متوسط الأسبوع', 'Weekly average')}</span><strong class="small">${Math.round(series.reduce((a, b) => a + b, 0) / series.length)}%</strong></div>
        </div>

        <div class="card">
          <div class="card-head"><div><h3>${L('تسجيل الحضور', 'Clock-in log')}</h3><span class="hint">Clock-In / Out</span></div><a class="card-link" href="#/attendance">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
          ${clocked.slice(0, 5).map(({ e, r }) => `
            <div class="clock-row">
              ${avatar(e.name, 34)}
              <div class="l-main"><strong>${esc(e.name)}</strong><span>${esc(HR.shiftName(e.shiftId))}</span></div>
              <div class="clock-times">
                <span class="time-pill in">${icon('arrowDown')} ${fmtTime(r.in)}</span>
                <span class="time-pill out">${icon('arrowUp')} ${r.out != null ? fmtTime(r.out) : '—'}</span>
              </div>
            </div>`).join('') || `<div class="empty">${L('لا يوجد حضور مسجّل اليوم', 'No clock-ins recorded today')}</div>`}
          <div class="divider"></div>
          <div class="row between"><span class="small muted">${L('لم يسجّلوا بعد', 'Not clocked in yet')}</span><span class="badge amber">${L(`${stats.pending} موظف`, `${stats.pending} employees`)}</span></div>
        </div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${L('الموظفون حسب القسم', 'Employees by department')}</h3><span class="hint">${L(`${db.departments.length} أقسام`, `${db.departments.length} departments`)}</span></div>
          ${Chart.barsH(byDept, { max: Math.max(...byDept.map((d) => d.value)), height: 8, gap: 10 })}
        </div>

        <div class="card">
          <div class="card-head"><div><h3>${L('المتأخرون اليوم', 'Late today')}</h3><span class="hint">${L(`${lateList.length} موظف`, `${lateList.length} employees`)}</span></div><a class="card-link" href="#/attendance">${L('الكل', 'All')}</a></div>
          ${lateList.slice(0, 4).map(({ e, r }) => `
            <div class="list-row">
              ${avatar(e.name, 32)}
              <div class="l-main"><strong>${esc(e.name)}</strong><span>${esc(e.jobTitle)}</span></div>
              <span class="badge red">${L(`${r.late} د`, `${r.late} min`)}</span>
            </div>`).join('') || `<div class="empty">${L('لا يوجد متأخرون اليوم 🎉', 'No one is late today 🎉')}</div>`}
        </div>

        <div class="card">
          <div class="card-head"><h3>${L('قادم في التقويم', 'Upcoming calendar')}</h3><span class="hint">${L(`${db.holidays.length} إجازة رسمية`, `${db.holidays.length} public holidays`)}</span></div>
          ${upcoming.map((h) => `
            <div class="list-row">
              <span class="s-ico" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--brand-50);color:var(--brand-700)">${icon('calendar')}</span>
              <div class="l-main"><strong>${esc(h.name)}</strong><span>${fmtDate(h.date)}</span></div>
              <span class="badge brand plain">${days()[parseISO(h.date).getDay()]}</span>
            </div>`).join('')}
          ${birthdays.length ? '<div class="divider"></div>' : ''}
          ${birthdays.map((b) => `
            <div class="list-row">
              ${avatar(b.e.name, 30)}
              <div class="l-main"><strong>${esc(b.e.name)}</strong><span>${L('عيد ميلاد', 'Birthday')} · ${fmtDate('2026-' + b.md)}</span></div>
              <span class="badge pink plain">🎂</span>
            </div>`).join('')}
        </div>
      </div>
    </div>` : employeeHome(me)}`;
  },
  mount(root) {
    const canManage = Auth.canManage();
    const exp = root.querySelector('[data-action="dash-export"]');
    if (exp) exp.onclick = () => {
      if (!canManage) {
        const me = Auth.employee();
        if (!me) return;
        const until = todayISO();
        const from = iso(addDays(new Date(), -30));
        const sum = HR.attendanceSummary(me.id, from, until);
        const rows = sum.days.filter((d) => d.status !== 'future').map((d) => [d.date, days()[parseISO(d.date).getDay()], d.in != null ? minToTime(d.in) : '', d.out != null ? minToTime(d.out) : '', d.minutes || 0, d.late || 0, d.ot || 0, statusMeta(d.status)[0]]);
        exportTable('my-attendance.csv', [L('التاريخ', 'Date'), L('اليوم', 'Day'), L('الحضور', 'Clock-in'), L('الانصراف', 'Clock-out'), L('دقائق العمل', 'Work minutes'), L('تأخير', 'Late'), L('إضافي', 'Overtime'), L('الحالة', 'Status')], rows);
        return;
      }
      const rows = [[L('الموظف', 'Employee'), L('القسم', 'Department'), L('الفرع', 'Branch'), L('الحالة', 'Status'), L('المرتب الأساسي', 'Basic salary')]];
      DB.data.employees.forEach((e) => rows.push([e.name, HR.deptName(e.deptId), HR.branchName(e.branchId), e.status, e.basic]));
      exportTable('employees.csv', rows[0], rows.slice(1));
    };
    const slip = root.querySelector('#dash-slip');
    if (slip) slip.onclick = () => { const me = Auth.employee(); if (me) payslipModal(me.id); };
    const sch = root.querySelector('[data-action="dash-schedule"]');
    if (sch) sch.onclick = () => { toast(L('تم فتح جدول الورديات — اختر الموظف والوردية', 'Shift schedule opened — choose an employee and shift')); App.go('#/shifts'); };
    const clk = root.querySelector('[data-action="dash-clock"]');
    if (clk) clk.onclick = () => { const m = Auth.employee(); if (m) openCheckinGPS(m.id); else App.go('#/portal'); };
    $$('[data-go]', root).forEach((b) => b.addEventListener('click', () => App.go(b.dataset.go)));
  },
};

/* Personal dashboard for regular employees: their own data only, never company-wide. */
function employeeHome(me) {
  if (!me) return '';
  const day = HR.refDay();
  const monthKey = todayISO().slice(0, 7);
  const sum = HR.attendanceSummary(me.id, monthKey + '-01', day);
  const pay = HR.payrollFor(me, monthKey);
  const myLeaves = DB.data.leaves.filter((l) => l.employeeId === me.id);
  const myReqs = DB.data.requests.filter((r) => r.employeeId === me.id);
  const used = (t) => myLeaves.filter((l) => l.type === t && l.status === 'approved').reduce((a, l) => a + l.days, 0);
  const types = DB.data.leaveTypes.filter((t) => t.defaultDays > 0);
  const annual = Math.max(0, ((me.leaveBalances && me.leaveBalances.annual) || 21) - used('annual'));
  const log = sum.days.filter((d) => d.status !== 'weekend' && d.status !== 'future').slice(-7).reverse();
  const recent = [
    ...myLeaves.map((l) => ({ title: L('إجازة ' + HR.leaveTypeName(l.type), HR.leaveTypeName(l.type) + ' leave'), status: l.status, date: l.from, icon: 'plane' })),
    ...myReqs.map((r) => ({ title: L('طلب ' + HR.requestTypeName(r.type), HR.requestTypeName(r.type) + ' request'), status: r.status, date: r.from, icon: 'clipboard' })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
  const upcoming = DB.data.holidays.filter((h) => h.date >= day).slice(0, 4);
  const myOt = sum.otMin;

  return `
  <div class="grid g-dash3 mt-3">
    <div class="stack">
      <div class="card">
        <div class="card-head"><div><h3>${L('سجل حضوري', 'My attendance log')}</h3><span class="hint">${L('آخر 7 أيام عمل', 'Last 7 working days')}</span></div><a class="card-link" href="#/attendance">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${L('التاريخ', 'Date')}</th><th>${L('حضور', 'In')}</th><th>${L('انصراف', 'Out')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
          <tbody>${log.length ? log.map((d) => `<tr>
            <td class="nums">${fmtDate(d.date)}</td>
            <td class="nums">${fmtTime(d.in)}</td>
            <td class="nums">${fmtTime(d.out)}</td>
            <td>${statusBadge(d.status)}</td>
          </tr>`).join('') : `<tr><td colspan="4" class="empty">${L('لا توجد سجلات بعد', 'No records yet')}</td></tr>`}</tbody>
        </table></div>
        <div style="padding:12px 18px;border-top:1px solid var(--line-2)" class="row between">
          <span class="tiny muted">${L(`هذا الشهر: ${sum.present} حضور · ${sum.absent} غياب · ${sum.lateMin} دقيقة تأخير`, `This month: ${sum.present} present · ${sum.absent} absent · ${sum.lateMin} late min`)}</span>
          <a class="btn btn-xs btn-soft" href="#/portal">${icon('pin')} ${L('تسجيل الحضور', 'Clock in')}</a>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>${L('رصيد إجازاتي', 'My leave balance')}</h3><a class="card-link" href="#/leaves">${L('طلب إجازة', 'Request leave')} ${icon('arrowLeft')}</a></div>
        ${types.map((t) => {
          const ent = me.leaveBalances[t.id] ?? t.defaultDays;
          const u = used(t.id);
          const rem = Math.max(0, ent - u);
          return `<div style="margin-bottom:11px">
            <div class="bar-row"><span class="bar-label">${esc(HR.leaveTypeName(t.id))}</span><span class="bar-val">${L(`${rem} / ${ent} يوم`, `${rem} / ${ent} days`)}</span></div>
            <div class="progress" style="height:6px"><span style="width:${ent ? Math.max(0, Math.min(100, (rem / ent) * 100)) : 0}%;background:${t.color}"></span></div>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="stack">
      <div class="card">
        <div class="card-head"><div><h3>${L('طلباتي الأخيرة', 'My recent requests')}</h3><span class="hint">${L(`رصيدك ${annual} يوم سنوي`, `${annual} annual days left`)}</span></div><a class="card-link" href="#/requests">${L('الكل', 'All')} ${icon('arrowLeft')}</a></div>
        ${recent.length ? recent.map((x) => `<div class="list-row">
          <span class="s-ico" style="background:var(--line-2);color:var(--muted)">${icon(x.icon)}</span>
          <div class="l-main"><strong>${esc(x.title)}</strong><span>${fmtDate(x.date)}</span></div>${statusBadge(x.status)}
        </div>`).join('') : `<div class="empty">${L('لا توجد طلبات بعد — ابدأ بطلب إجازة', 'No requests yet — start with a leave request')}</div>`}
        <div style="padding:0 18px 14px"><a class="btn btn-ghost btn-sm" href="#/leaves" style="width:100%">${icon('plus')} ${L('طلب إجازة جديدة', 'New leave request')}</a></div>
      </div>

      <div class="card">
        <div class="card-head"><div><h3>${L('قسيمة راتبي', 'My payslip')}</h3><span class="hint">${L(months()[+monthKey.slice(5) - 1] + ' ' + monthKey.slice(0, 4), months()[+monthKey.slice(5) - 1] + ' ' + monthKey.slice(0, 4))}</span></div>${badge(L('شهري', 'Monthly'), 'brand', true)}</div>
        ${[[L('الأساسي', 'Basic'), pay.basic], [L('البدلات', 'Allowances'), pay.allowances], [L('أوفر تايم', 'Overtime'), pay.otPay], [L('خصومات', 'Deductions'), -(pay.absenceDed + pay.lateDed + pay.insurance + pay.tax)]].map(([k, v]) => `
          <div class="row between" style="padding:5px 0;font-size:12.5px"><span class="muted">${k}</span><strong class="nums" style="color:${v < 0 ? 'var(--red)' : 'var(--ink)'}">${v < 0 ? '−' : ''}${fmtMoney(Math.abs(v))}</strong></div>`).join('')}
        <div class="divider"></div>
        <div class="row between"><strong>${L('الصافي المستحق', 'Net payable')}</strong><strong style="font-size:18px;color:var(--green)">${fmtMoney(pay.net)}</strong></div>
        <button class="btn btn-ghost btn-sm mt-2" style="width:100%" id="dash-slip">${icon('file')} ${L('عرض القسيمة كاملة', 'View full payslip')}</button>
      </div>
    </div>

    <div class="stack">
      <div class="card">
        <div class="card-head"><h3>${L('ملخص الشهر', 'This month')}</h3><span class="hint">${L('أرقامك الشخصية', 'Your own numbers')}</span></div>
        <div class="grid g-2" style="gap:10px">
          <div class="mini-stat"><span>${L('أيام حضور', 'Days present')}</span><strong>${sum.present}<small> ${L('يوم', 'days')}</small></strong></div>
          <div class="mini-stat"><span>${L('أيام غياب', 'Days absent')}</span><strong>${sum.absent}<small> ${L('يوم', 'days')}</small></strong></div>
          <div class="mini-stat"><span>${L('دقائق تأخير', 'Late minutes')}</span><strong>${sum.lateMin}<small> ${L('دقيقة', 'min')}</small></strong></div>
          <div class="mini-stat"><span>${L('ساعات إضافية', 'Overtime')}</span><strong>${Math.round(myOt / 60)}<small> ${L('ساعة', 'hours')}</small></strong></div>
        </div>
        <div class="divider"></div>
        <div class="row between"><span class="small muted">${L('طلبات بانتظار الاعتماد', 'Requests awaiting approval')}</span><span class="badge amber">${myLeaves.filter((l) => l.status === 'pending').length + myReqs.filter((r) => r.status === 'pending').length}</span></div>
      </div>

      <div class="card">
        <div class="card-head"><h3>${L('الإجازات الرسمية القادمة', 'Upcoming public holidays')}</h3></div>
        ${upcoming.length ? upcoming.map((h) => `<div class="list-row">
          <span class="s-ico" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--brand-50);color:var(--brand-700)">${icon('calendar')}</span>
          <div class="l-main"><strong>${esc(h.name)}</strong><span>${fmtDate(h.date)}</span></div>
          <span class="badge brand plain">${days()[parseISO(h.date).getDay()]}</span>
        </div>`).join('') : `<div class="empty">${L('لا توجد إجازات قادمة', 'No upcoming holidays')}</div>`}
      </div>
    </div>
  </div>`;
}
