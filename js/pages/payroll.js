/* ==========================================================================
   SmartHR — Payroll
   ========================================================================== */
'use strict';

const payState = { month: null, dept: '', status: '' };

function payMonth() { return payState.month || todayISO().slice(0, 7); }

function payrollLines(monthKey) {
  return HR.activeEmployees().map((e) => ({ emp: e, ...HR.payrollFor(e, monthKey) }));
}

Pages.payroll = {
  title: 'المرتبات',
  render() {
    const monthKey = payMonth();
    const run = DB.data.payrollRuns[monthKey];
    const status = run?.status || 'draft';
    let lines = payrollLines(monthKey);
    if (payState.dept) lines = lines.filter((l) => l.emp.deptId === payState.dept);

    const total = (k) => lines.reduce((a, l) => a + l[k], 0);
    const gross = total('gross'), net = total('net'), ins = total('insurance'), tax = total('tax'), ot = total('otPay');
    const byDept = DB.data.departments.map((d) => ({ label: HR.deptName(d.id), value: payrollLines(monthKey).filter((l) => l.emp.deptId === d.id).reduce((a, l) => a + l.net, 0), color: d.color })).sort((a, b) => b.value - a.value);

    return `
    ${pageHead(L('المرتبات', 'Payroll'), L(`تقفيل مرتبات الشهر: ${months()[+monthKey.slice(5) - 1]} ${monthKey.slice(0, 4)} · ${lines.length} موظف`, `Monthly payroll: ${months()[+monthKey.slice(5) - 1]} ${monthKey.slice(0, 4)} · ${lines.length} employees`), `
      <input type="month" class="input" id="pay-month" value="${monthKey}" style="width:auto;height:38px">
      <button class="btn btn-ghost" id="pay-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      ${status === 'paid'
        ? `<button class="btn btn-ghost" id="pay-back">${icon('refresh')} ${L('إرجاع لمسودة', 'Revert to draft')}</button>`
        : run
          ? `<button class="btn btn-ghost" id="pay-run">${icon('refresh')} ${L('تحديث المسير', 'Refresh run')}</button><button class="btn btn-primary" id="pay-pay">${icon('check')} ${L('اعتماد وصرف', 'Approve & pay')}</button>`
          : `<button class="btn btn-primary" id="pay-run">${icon('play')} ${L('تشغيل الرواتب', 'Run payroll')}</button>`}`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي المستحقات', 'Gross pay')}</span>${icon('wallet', 'text-brand')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(gross)}</div><span class="tiny muted">${L('أساسي + بدلات + إضافي', 'Basic + allowances + overtime')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('صافي المستحق', 'Net payable')}</span>${icon('check', 'text-green')}</div><div style="font-size:20px;font-weight:800;color:var(--green)">${fmtMoney(net)}</div><span class="tiny muted">${status === 'paid' ? L('تم الصرف', 'Paid') : L('جاهز للصرف', 'Ready to pay')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('تأمينات اجتماعية', 'Social insurance')}</span>${icon('shield', 'text-blue')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(ins)}</div><span class="tiny muted">${L('حصة الموظف 11%', 'Employee share 11%')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('ضريبة الدخل', 'Income tax')}</span>${icon('file', 'text-purple')}</div><div style="font-size:20px;font-weight:800;color:var(--ink)">${fmtMoney(tax)}</div><span class="tiny muted">${L('مخصومة من الأجور', 'Deducted from wages')}</span></div>
    </div>

    <div class="grid g-pay">
      <div class="card flush">
        <div style="padding:15px 18px">
          <div class="toolbar" style="margin:0">
            <select class="select" id="pay-dept" style="width:auto;min-width:160px">
              <option value="">${L('كل الأقسام', 'All departments')}</option>
              ${DB.data.departments.map((d) => `<option value="${d.id}" ${payState.dept === d.id ? 'selected' : ''}>${esc(HR.deptName(d.id))}</option>`).join('')}
            </select>
            <div class="spacer"></div>
            <span class="badge ${status === 'paid' ? 'green' : 'amber'}">${status === 'paid' ? L('تم الصرف', 'Paid') : run ? L('مسودة جاهزة', 'Draft ready') : L('لم يتم التشغيل', 'Not run yet')}</span>
            <span class="badge plain navy">${L('أوفر تايم', 'Overtime')} ${fmtMoney(ot)}</span>
          </div>
        </div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('الأساسي', 'Basic')}</th><th>${L('البدلات', 'Allowances')}</th><th>${L('إضافي', 'Overtime')}</th><th>${L('خصومات', 'Deductions')}</th><th>${L('تأمينات', 'Insurance')}</th><th>${L('ضريبة', 'Tax')}</th><th>${L('الصافي', 'Net')}</th><th></th></tr></thead>
          <tbody>${lines.map((l) => `<tr>
            <td>${userCell(l.emp, l.emp.code)}</td>
            <td class="nums">${fmtNum(l.basic)}</td>
            <td class="nums t-muted">${fmtNum(l.allowances)}</td>
            <td class="nums t-muted">${l.otPay ? fmtNum(l.otPay) : '—'}</td>
            <td class="nums ${l.absenceDed + l.lateDed ? 'text-red' : 't-muted'}">${l.absenceDed + l.lateDed ? fmtNum(l.absenceDed + l.lateDed) : '—'}</td>
            <td class="nums t-muted">${fmtNum(l.insurance)}</td>
            <td class="nums t-muted">${fmtNum(l.tax)}</td>
            <td class="num" style="color:var(--green)">${fmtNum(l.net)}</td>
            <td><button class="btn btn-xs btn-ghost" data-slip="${l.emp.id}">${icon('file')} ${L('قسيمة', 'Payslip')}</button></td>
          </tr>`).join('')}</tbody>
          <tfoot><tr style="background:var(--card-2)"><td class="t-strong">${L('الإجمالي', 'Total')} (${lines.length})</td><td class="nums">${fmtNum(lines.reduce((a,l)=>a+l.basic,0))}</td><td class="nums">${fmtNum(lines.reduce((a,l)=>a+l.allowances,0))}</td><td class="nums">${fmtNum(ot)}</td><td class="nums">${fmtNum(lines.reduce((a,l)=>a+l.absenceDed+l.lateDed,0))}</td><td class="nums">${fmtNum(ins)}</td><td class="nums">${fmtNum(tax)}</td><td class="num" style="color:var(--green)">${fmtNum(net)}</td><td></td></tr></tfoot>
        </table></div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${L('توزيع التكلفة', 'Cost breakdown')}</h3><span class="hint">${L('حسب القسم', 'By department')}</span></div>
          ${Chart.donut(byDept.map((d) => ({ label: d.label, value: d.value, color: d.color })), { size: 160, thickness: 18, center: fmtNum(Math.round(net / 1000)) + 'K', sub: L('صافي الشهر', 'Monthly net') })}
          <div class="legend" style="justify-content:center">${byDept.slice(0, 4).map((d) => `<span class="legend-item"><i class="legend-dot" style="background:${d.color}"></i>${esc(d.label)}</span>`).join('')}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${L('ملخص المسير', 'Run summary')}</h3></div>
          ${[[L('عدد الموظفين', 'Employees'), lines.length], [L('متوسط الصافي', 'Average net'), fmtMoney(Math.round(net / (lines.length || 1)))], [L('إجمالي البدلات', 'Total allowances'), fmtMoney(total('allowances'))], [L('إجمالي الأوفر تايم', 'Total overtime'), fmtMoney(ot)], [L('إجمالي الخصومات', 'Total deductions'), fmtMoney(total('absenceDed') + total('lateDed'))]].map(([k, v]) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line-2)"><span class="small muted">${k}</span><strong class="small nums">${v}</strong></div>`).join('')}
          ${run ? `<div class="tiny soft mt-2">${L('تم الإنشاء', 'Created')} ${relTime(run.createdAt)} ${L('بواسطة', 'by')} ${esc(run.by || '—')}</div>` : `<div class="tiny soft mt-2">${L('لم يتم تشغيل مسير هذا الشهر بعد', 'Payroll has not been run for this month yet')}</div>`}
        </div>
      </div>
    </div>`;
  },
  mount() {
    $('#pay-month').onchange = (e) => { payState.month = e.target.value; App.refresh(); };
    $('#pay-dept').onchange = (e) => { payState.dept = e.target.value; App.refresh(); };
    $('#pay-export').onclick = () => {
      const monthKey = payMonth();
      const rows = payrollLines(monthKey).map((l) => [l.emp.code, l.emp.name, HR.deptName(l.emp.deptId), l.basic, l.allowances, l.otPay, l.absenceDed + l.lateDed, l.insurance, l.tax, l.net]);
      exportTable(`payroll-${monthKey}.csv`, [L('الكود', 'Code'), L('الموظف', 'Employee'), L('القسم', 'Department'), L('الأساسي', 'Basic'), L('البدلات', 'Allowances'), L('أوفر تايم', 'Overtime'), L('خصومات', 'Deductions'), L('تأمينات', 'Insurance'), L('ضريبة', 'Tax'), L('الصافي', 'Net')], rows);
    };
    const runBtn = $('#pay-run');
    if (runBtn) runBtn.onclick = () => {
      const monthKey = payMonth();
      DB.data.payrollRuns[monthKey] = { status: 'draft', createdAt: Date.now(), by: (Auth.current() && Auth.current().name) || '—', lines: payrollLines(monthKey).map((l) => ({ empId: l.emp.id, net: l.net, gross: l.gross })) };
      DB.save(); toast(L('تم تشغيل مسير الرواتب — راجع الأرقام قبل الاعتماد', 'Payroll run created — review the numbers before approving')); App.refresh();
    };
    const backBtn = $('#pay-back');
    if (backBtn) backBtn.onclick = () => { DB.data.payrollRuns[payMonth()].status = 'draft'; DB.save(); toast(L('تم إرجاع المسير لمسودة', 'Payroll reverted to draft')); App.refresh(); };
    const payBtn = $('#pay-pay');
    if (payBtn) payBtn.onclick = () => {
      const run = DB.data.payrollRuns[payMonth()];
      run.status = 'paid'; run.paidAt = Date.now();
      DB.save(); toast(L('تم اعتماد المسير وصرف الرواتب', 'Payroll approved and salaries paid')); App.refresh();
    };
    $$('[data-slip]').forEach((b) => b.onclick = () => payslipModal(b.dataset.slip));
  },
};

function payslipModal(empId) {
  const e = HR.emp(empId);
  const monthKey = payMonth();
  const p = HR.payrollFor(e, monthKey);
  const rows = [
    [L('المرتب الأساسي', 'Basic salary'), p.basic, 0],
    [L('بدل سكن', 'Housing allowance'), e.allowances.housing, 0],
    [L('بدل مواصلات', 'Transport allowance'), e.allowances.transport, 0],
    [L('بدل طعام', 'Food allowance'), e.allowances.food, 0],
    [L('بدلات أخرى', 'Other allowances'), e.allowances.other, 0],
    [L('أوفر تايم', 'Overtime') + ' (' + L(`${p.otHours} ساعة`, `${p.otHours} hours`) + ')', p.otPay, 0],
    [L('خصم غياب', 'Absence deduction') + ' (' + L(`${p.absentDays} يوم`, `${p.absentDays} days`) + ')', 0, p.absenceDed],
    [L('خصم تأخير', 'Late deduction') + ' (' + L(`${p.lateMin} دقيقة`, `${p.lateMin} min`) + ')', 0, p.lateDed],
    [L('تأمينات اجتماعية', 'Social insurance'), 0, p.insurance],
    [L('ضريبة دخل', 'Income tax'), 0, p.tax],
    [L('خصومات أخرى', 'Other deductions'), 0, p.otherDed],
  ];
  const totalAdd = rows.reduce((a, r) => a + r[1], 0);
  const totalSub = rows.reduce((a, r) => a + r[2], 0);
  openModal({
    title: L('قسيمة راتب', 'Payslip'),
    sub: `${months()[+monthKey.slice(5) - 1]} ${monthKey.slice(0, 4)} · ${e.name}`,
    size: 'wide',
    body: `<div class="card" style="box-shadow:none;border:1px solid var(--line)">
      <div class="row between" style="align-items:flex-start;flex-wrap:wrap;gap:12px">
        <div class="row" style="gap:10px">
          <div class="brand-logo" style="width:40px;height:40px;border-radius:11px">${icon('layers')}</div>
          <div><strong style="font-size:15px;color:var(--ink)">${esc(DB.data.company.name)}</strong><div class="tiny muted">${esc(DB.data.company.address)}</div></div>
        </div>
        <div style="text-align:end"><strong style="color:var(--ink)">${L('قسيمة راتب', 'Payslip')}</strong><div class="tiny muted">${e.code} · ${fmtDate(todayISO())}</div></div>
      </div>
      <div class="divider"></div>
      <div class="grid g-3" style="gap:12px">
        <div><div class="tiny muted">${L('الموظف', 'Employee')}</div><strong class="small">${esc(e.name)}</strong></div>
        <div><div class="tiny muted">${L('المسمى', 'Title')}</div><strong class="small">${esc(e.jobTitle)}</strong></div>
        <div><div class="tiny muted">${L('القسم', 'Department')}</div><strong class="small">${esc(HR.deptName(e.deptId))}</strong></div>
        <div><div class="tiny muted">${L('أيام الحضور', 'Days present')}</div><strong class="small">${L(`${p.presentDays} يوم`, `${p.presentDays} days`)}</strong></div>
        <div><div class="tiny muted">${L('أيام الغياب', 'Days absent')}</div><strong class="small">${L(`${p.absentDays} يوم`, `${p.absentDays} days`)}</strong></div>
        <div><div class="tiny muted">${L('ساعات إضافية', 'Overtime hours')}</div><strong class="small">${L(`${p.otHours} ساعة`, `${p.otHours} hours`)}</strong></div>
      </div>
      <div class="divider"></div>
      <table class="table">
        <thead><tr><th>${L('البند', 'Item')}</th><th>${L('الإضافات', 'Earnings')}</th><th>${L('الخصومات', 'Deductions')}</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td class="t-muted">${r[0]}</td><td class="nums">${r[1] ? fmtMoney(r[1]) : '—'}</td><td class="nums ${r[2] ? 'text-red' : ''}">${r[2] ? fmtMoney(r[2]) : '—'}</td></tr>`).join('')}
        <tr style="background:var(--card-2)"><td class="t-strong">${L('الإجمالي', 'Total')}</td><td class="num">${fmtMoney(totalAdd)}</td><td class="num">${fmtMoney(totalSub)}</td></tr></tbody>
      </table>
      <div class="row between mt-2" style="background:var(--green-bg);padding:12px 14px;border-radius:11px">
        <strong style="color:#067647">${L('صافي المستحق', 'Net payable')}</strong>
        <strong style="color:#067647;font-size:20px">${fmtMoney(p.net)}</strong>
      </div>
    </div>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إغلاق', 'Close')}</button>
      <button class="btn btn-primary" onclick="window.print()">${icon('printer')} ${L('طباعة', 'Print')}</button>`,
  });
}
