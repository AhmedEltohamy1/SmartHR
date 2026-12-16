/* ==========================================================================
   SmartHR — Organization chart (departments & reporting lines)
   ========================================================================== */
'use strict';

function deptManager(deptId) {
  const list = DB.data.employees.filter((e) => e.deptId === deptId && e.status !== 'inactive');
  return list.find((e) => /Manager|مدير|Head|Lead/i.test(e.jobTitle)) || list[0] || null;
}

Pages.orgchart = {
  title: 'الهيكل التنظيمي',
  render() {
    const db = DB.data;
    const emps = HR.activeEmployees();
    const heads = db.departments.map((d) => deptManager(d.id)).filter(Boolean);
    const avg = emps.length ? (emps.length / db.departments.length).toFixed(1) : 0;

    const deptCards = db.departments.map((d) => {
      const list = emps.filter((e) => e.deptId === d.id);
      const mgr = deptManager(d.id);
      const shown = list.slice(0, 6);
      return `<div class="org-dept" style="border-top:3px solid ${d.color}">
        <div class="org-dept-head">
          <span class="org-dot" style="background:${d.color}1A;color:${d.color}">${icon('layers')}</span>
          <div style="min-width:0"><strong>${esc(HR.deptName(d.id))}</strong><span>${L(`${list.length} موظف`, `${list.length} employees`)}</span></div>
          <span class="badge plain" style="background:${d.color}1A;color:${d.color}">${mgr ? L('مدير', 'Manager') : L('بدون مدير', 'No manager')}</span>
        </div>
        ${mgr ? `<div class="org-manager">
          ${avatar(mgr.name, 40)}
          <div style="min-width:0"><strong>${esc(mgr.name)}</strong><span>${esc(mgr.jobTitle)}</span></div>
          <span class="org-crown" title="${L('مدير القسم', 'Department manager')}">${icon('award')}</span>
        </div>` : `<div class="tiny muted" style="padding:8px 0">${L('لا يوجد مدير معيّن', 'No manager assigned')}</div>`}
        <div class="org-members">
          <div class="avatar-group">${shown.map((e) => avatar(e.name, 28)).join('')}${list.length > 6 ? `<span class="avatar avatar-28" style="background:var(--line-2);color:var(--muted)">+${list.length - 6}</span>` : ''}</div>
          <a class="card-link" href="#/employees">${L('عرض الفريق', 'View team')} ${icon('arrowLeft')}</a>
        </div>
      </div>`;
    }).join('');

    return `
    ${pageHead(L('الهيكل التنظيمي', 'Org Chart'), L(`هيكل ${db.departments.length} أقسام و${emps.length} موظف — المديرون وخطوط الإشراف في مكان واحد`, `A structure of ${db.departments.length} departments and ${emps.length} employees — managers and reporting lines in one place`), `
      <button class="btn btn-ghost" id="org-export">${icon('download')} ${L('تصدير الهيكل', 'Export chart')}</button>
      <a class="btn btn-primary" href="#/employees">${icon('users')} ${L('إدارة الفريق', 'Manage team')}</a>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('عدد الأقسام', 'Departments')}</span>${icon('sitemap', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${db.departments.length}</div><span class="tiny muted">${L('قسم تشغيلي', 'operational departments')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('المديرون', 'Managers')}</span>${icon('award', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${heads.length}</div><span class="tiny muted">${L('مدير قسم', 'department managers')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي الموظفين', 'Total employees')}</span>${icon('users', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${emps.length}</div><span class="tiny muted">${L('على رأس العمل', 'active on the job')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط حجم القسم', 'Average department size')}</span>${icon('layers', 'text-purple')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avg}</div><span class="tiny muted">${L('موظف / قسم', 'employees / department')}</span></div>
    </div>

    <div class="org-root card">
      <div class="brand-logo" style="width:52px;height:52px;border-radius:15px">${icon('building')}</div>
      <div style="flex:1;min-width:0">
        <h2 style="font-size:18px;font-weight:800">${esc(db.company.name)}</h2>
        <p class="small muted">${esc(db.company.legal)} · ${L(`${emps.length} موظف`, `${emps.length} employees`)} · ${L(`${db.branches.length} فروع`, `${db.branches.length} branches`)}</p>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <span class="badge brand plain">${L('الإدارة العليا', 'Executive management')}</span>
        <span class="badge navy plain">${L(`${db.departments.length} أقسام`, `${db.departments.length} departments`)}</span>
      </div>
    </div>

    <div class="org-grid">${deptCards}</div>`;
  },
  mount() {
    $('#org-export').onclick = () => {
      const rows = DB.data.departments.map((d) => {
        const list = DB.data.employees.filter((e) => e.deptId === d.id);
        const mgr = deptManager(d.id);
        return [HR.deptName(d.id), mgr ? mgr.name : '—', list.length, list.map((e) => e.name).join(' | ')];
      });
      exportTable('org-chart.csv', [L('القسم', 'Department'), L('المدير', 'Manager'), L('عدد الموظفين', 'Employees'), L('أعضاء الفريق', 'Team members')], rows);
    };
  },
};
