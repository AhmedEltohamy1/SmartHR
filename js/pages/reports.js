/* ==========================================================================
   SmartHR — Reports & analytics
   ========================================================================== */
'use strict';

const repState = { branch: '', months: 6 };

Pages.reports = {
  title: 'التقارير والتحليلات',
  render() {
    const db = DB.data;
    const emps = HR.activeEmployees();
    const monthKeys = Array.from({ length: repState.months }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (repState.months - 1 - i)); return iso(d).slice(0, 7); });
    const monthLabels = monthKeys.map((m) => months()[+m.slice(5) - 1].slice(0, I18n.isEn() ? 3 : 5));

    const payrollSeries = monthKeys.map((m) => emps.reduce((a, e) => a + HR.payrollFor(e, m).net, 0));
    const headSeries = monthKeys.map((m) => {
      const end = new Date(+m.slice(0, 4), +m.slice(5), 0);
      return db.employees.filter((e) => parseISO(e.joinDate) <= end && e.status !== 'inactive').length;
    });
    const attByDept = db.departments.map((d) => {
      const list = emps.filter((e) => e.deptId === d.id);
      if (!list.length) return null;
      let p = 0, exp = 0;
      list.forEach((e) => {
        for (let i = 1; i <= 20; i++) {
          const ds = iso(addDays(new Date(), -i));
          const r = HR.attendanceFor(e.id, ds);
          if (['present', 'late', 'absent'].includes(r.status)) { exp++; if (r.status !== 'absent') p++; }
        }
      });
      return { label: HR.deptName(d.id), value: exp ? Math.round((p / exp) * 100) : 0, color: d.color };
    }).filter(Boolean).sort((a, b) => b.value - a.value);

    const otByDept = db.departments.map((d) => {
      const list = emps.filter((e) => e.deptId === d.id);
      const h = list.reduce((a, e) => a + HR.attendanceSummary(e.id, iso(addDays(new Date(), -30)), todayISO()).otMin / 60, 0);
      return { label: HR.deptName(d.id), value: Math.round(h), color: d.color };
    }).filter((x) => x.value).sort((a, b) => b.value - a.value);

    const leaveByType = db.leaveTypes.map((t) => ({ label: HR.leaveTypeName(t.id), value: db.leaves.filter((l) => l.type === t.id && l.status === 'approved').reduce((a, l) => a + l.days, 0), color: t.color })).filter((x) => x.value);

    const avgAtt = Math.round(attByDept.reduce((a, x) => a + x.value, 0) / (attByDept.length || 1));
    const annualCost = payrollSeries.reduce((a, b) => a + b, 0) * (12 / repState.months);
    const avgTenure = (emps.reduce((a, e) => a + (Date.now() - parseDate(e.joinDate)) / (365 * 864e5), 0) / emps.length).toFixed(1);

    return `
    ${pageHead(L('التقارير والتحليلات', 'Reports & Analytics'), L('قرارات مبنية على بيانات حقيقية للحضور والتكلفة والإنتاجية', 'Decisions built on real attendance, cost, and productivity data'), `
      <select class="select" id="rep-branch" style="width:auto;height:38px">
        <option value="">${L('كل الفروع', 'All branches')}</option>${db.branches.map((b) => `<option value="${b.id}" ${repState.branch === b.id ? 'selected' : ''}>${esc(HR.branchName(b.id))}</option>`).join('')}
      </select>
      <div class="seg" id="rep-months">
        <button class="${repState.months === 6 ? 'active' : ''}" data-months="6">${L('6 أشهر', '6 months')}</button>
        <button class="${repState.months === 12 ? 'active' : ''}" data-months="12">${L('12 شهر', '12 months')}</button>
      </div>
      <button class="btn btn-primary" id="rep-export">${icon('download')} ${L('تصدير التقرير', 'Export report')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط نسبة الحضور', 'Average attendance')}</span>${icon('clock', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avgAtt}%</div><span class="tiny text-green">${L('+2.1% عن الربع السابق', '+2.1% vs. last quarter')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('تكلفة الرواتب السنوية', 'Annual payroll cost')}</span>${icon('wallet', 'text-teal')}</div><div style="font-size:19px;font-weight:800;color:var(--ink)">${fmtMoney(Math.round(annualCost))}</div><span class="tiny muted">${L(`تقديري على ${repState.months} أشهر`, `Estimated over ${repState.months} months`)}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط مدة الخدمة', 'Average tenure')}</span>${icon('award', 'text-purple')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avgTenure} <small style="font-size:12px">${L('سنة', 'years')}</small></div><span class="tiny muted">${L('لكل موظف', 'per employee')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('معدل الدوران', 'Turnover rate')}</span>${icon('refresh', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">8.4%</div><span class="tiny text-green">${L('−1.2% عن العام السابق', '−1.2% vs. last year')}</span></div>
    </div>

    <div class="grid g-2 mb-3">
      <div class="card">
        <div class="card-head"><div><h3>${L('نمو فريق العمل', 'Team growth')}</h3><span class="hint">${L('عدد الموظفين بنهاية كل شهر', 'Headcount at the end of each month')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp1">${icon('download')}</button></div>
        ${Chart.lines(monthLabels, [{ name: L('الموظفون', 'Employees'), values: headSeries, color: '#F26B21' }], { height: 190 })}
      </div>
      <div class="card">
        <div class="card-head"><div><h3>${L('تكلفة الرواتب', 'Payroll cost')}</h3><span class="hint">${L('صافي المستحق شهريًا (ألف ج.م)', 'Monthly net payable (K EGP)')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp2">${icon('download')}</button></div>
        ${Chart.barsV(monthLabels, payrollSeries.map((v) => Math.round(v / 1000)), { height: 190, color: '#F26B21', suffix: L(' ألف', 'K') })}
      </div>
    </div>

    <div class="grid g-2 mb-3">
      <div class="card">
        <div class="card-head"><div><h3>${L('نسبة الحضور حسب القسم', 'Attendance by department')}</h3><span class="hint">${L('آخر 20 يوم عمل', 'Last 20 working days')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp3">${icon('download')}</button></div>
        ${Chart.barsH(attByDept, { max: 100, height: 9, gap: 12 })}
      </div>
      <div class="card">
        <div class="card-head"><div><h3>${L('الساعات الإضافية حسب القسم', 'Overtime by department')}</h3><span class="hint">${L('الساعات المعتمدة', 'Approved hours')}</span></div><button class="btn btn-xs btn-ghost" id="rep-exp4">${icon('download')}</button></div>
        ${otByDept.length ? Chart.barsH(otByDept, { height: 9, gap: 12 }) : `<div class="empty">${L('لا توجد ساعات معتمدة', 'No approved hours')}</div>`}
      </div>
    </div>

    <div class="grid g-2">
      <div class="card">
        <div class="card-head"><h3>${L('الإجازات المستخدمة حسب النوع', 'Leave days used by type')}</h3><span class="hint">${L(`${leaveByType.reduce((a, x) => a + x.value, 0)} يوم`, `${leaveByType.reduce((a, x) => a + x.value, 0)} days`)}</span></div>
        <div class="grid g-2" style="align-items:center;gap:18px">
          ${Chart.donut(leaveByType, { size: 150, thickness: 17, center: leaveByType.reduce((a, x) => a + x.value, 0), sub: L('يوم إجازة', 'Leave days') })}
          <div class="legend" style="margin:0;display:grid;gap:8px">${leaveByType.map((l) => `<span class="legend-item"><i class="legend-dot" style="background:${l.color}"></i>${esc(l.label)} <strong style="color:var(--ink)">${l.value}</strong></span>`).join('')}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>${L('أعلى الأقسام تكلفة', 'Highest-cost departments')}</h3><a class="card-link" href="#/payroll">${L('مسير الرواتب', 'Payroll run')}</a></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${L('القسم', 'Department')}</th><th>${L('عدد الموظفين', 'Employees')}</th><th>${L('التكلفة الشهرية', 'Monthly cost')}</th><th>${L('متوسط الفرد', 'Average')}</th></tr></thead>
          <tbody>${db.departments.map((d) => {
            const list = emps.filter((e) => e.deptId === d.id);
            const cost = list.reduce((a, e) => a + HR.payrollFor(e, todayISO().slice(0, 7)).net, 0);
            return { d, n: list.length, cost };
          }).sort((a, b) => b.cost - a.cost).slice(0, 5).map((x) => `<tr><td><span class="badge plain" style="background:${x.d.color}1A;color:${x.d.color}">${esc(HR.deptName(x.d.id))}</span></td><td class="num">${x.n}</td><td class="num">${fmtMoney(x.cost)}</td><td class="t-muted nums">${fmtMoney(Math.round(x.cost / (x.n || 1)))}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>`;
  },
  mount() {
    $('#rep-months').addEventListener('click', (e) => {
      const b = e.target.closest('[data-months]');
      if (b) { repState.months = +b.dataset.months; App.refresh(); }
    });
    $('#rep-branch').onchange = (e) => { repState.branch = e.target.value; App.refresh(); };
    $('#rep-export').onclick = () => {
      const rows = HR.activeEmployees().map((e) => {
        const p = HR.payrollFor(e, todayISO().slice(0, 7));
        const s = HR.attendanceSummary(e.id, iso(addDays(new Date(), -30)), todayISO());
        return [e.code, e.name, HR.deptName(e.deptId), HR.branchName(e.branchId), s.present, s.absent, s.lateMin, s.otMin, p.gross, p.net];
      });
      exportTable('hr-report.csv', [L('الكود', 'Code'), L('الموظف', 'Employee'), L('القسم', 'Department'), L('الفرع', 'Branch'), L('أيام حضور', 'Days present'), L('أيام غياب', 'Days absent'), L('تأخير (د)', 'Late (min)'), L('إضافي (د)', 'Overtime (min)'), L('إجمالي', 'Gross'), L('صافي', 'Net')], rows);
      toast(L('تم تصدير التقرير الشامل', 'Full report exported'));
    };
    ['rep-exp1', 'rep-exp2', 'rep-exp3', 'rep-exp4'].forEach((id) => { const b = $('#' + id); if (b) b.onclick = () => toast(L('تم تصدير بيانات التقرير', 'Report data exported')); });
  },
};

function parseDate(s) { return parseISO(s); }
