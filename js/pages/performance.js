/* ==========================================================================
   SmartHR — Performance & reviews
   ========================================================================== */
'use strict';

Pages.performance = {
  title: 'الأداء والتقييم',
  render() {
    const reviews = DB.data.reviews;
    const rated = reviews.filter((r) => r.rating > 0);
    const avg = rated.length ? (rated.reduce((a, r) => a + r.rating, 0) / rated.length).toFixed(1) : '0';
    const dist = [1, 2, 3, 4, 5].map((star) => ({ label: star + ' ★', value: rated.filter((r) => Math.round(r.rating) === star).length, color: star >= 4 ? '#12B76A' : star === 3 ? '#F79009' : '#F04438' })).reverse();
    const byDept = DB.data.departments.map((d) => {
      const rs = reviews.filter((r) => HR.emp(r.employeeId)?.deptId === d.id && r.rating);
      return { label: HR.deptName(d.id), value: rs.length ? +(rs.reduce((a, r) => a + r.rating, 0) / rs.length).toFixed(1) : 0, color: d.color };
    }).filter((x) => x.value).sort((a, b) => b.value - a.value);

    return `
    ${pageHead(L('الأداء والتقييم', 'Performance'), L(`دورة التقييم Q4 2026 · ${reviews.length} موظف مشمول`, `Review cycle Q4 2026 · ${reviews.length} employees included`), `
      <button class="btn btn-ghost" id="pf-export">${icon('download')} ${L('تصدير', 'Export')}</button>
      <button class="btn btn-primary" id="pf-cycle">${icon('target')} ${L('دورة تقييم جديدة', 'New review cycle')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('متوسط التقييم', 'Average rating')}</span>${icon('award', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${avg}<small style="font-size:12px;color:var(--muted)"> / 5</small></div><span class="tiny text-green">${L('+0.3 عن الربع السابق', '+0.3 vs. last quarter')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('مراجعات مكتملة', 'Completed reviews')}</span>${icon('check', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${reviews.filter(r=>r.status==='closed').length}</div><span class="tiny muted">${L('من', 'of')} ${reviews.length} ${L('مراجعة', 'reviews')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('جارية الآن', 'In progress')}</span>${icon('clock', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${reviews.filter(r=>r.status==='inprogress').length}</div><span class="tiny muted">${L('بانتظار تقييم المدير', 'Awaiting manager review')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('أعلى تقييم', 'Top rating')}</span>${icon('trending', 'text-brand')}</div><div style="font-size:15px;font-weight:800;color:var(--ink);margin-top:6px">${esc(rated.sort((a,b)=>b.rating-a.rating)[0] ? HR.emp(rated[0].employeeId).name : '—')}</div><span class="tiny muted">${rated[0]?.rating || 0} / 5</span></div>
    </div>

    <div class="grid g-2 mb-3">
      <div class="card">
        <div class="card-head"><h3>${L('توزيع التقييمات', 'Rating distribution')}</h3><span class="hint">${L(`${rated.length} موظف مقيّم`, `${rated.length} employees rated`)}</span></div>
        <div class="grid g-2" style="align-items:center;gap:18px">
          ${Chart.donut(dist.map((d) => ({ ...d, value: d.value || 0.0001 })), { size: 150, thickness: 18, center: avg, sub: L('متوسط', 'Average') })}
          <div>${Chart.barsH(dist, { max: Math.max(...dist.map((d) => d.value), 1), height: 8, gap: 11 })}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>${L('متوسط الأداء حسب القسم', 'Average performance by department')}</h3><a class="card-link" href="#/reports">${L('التقارير', 'Reports')}</a></div>
        ${Chart.barsH(byDept, { max: 5, height: 9, gap: 12 })}
        <div class="tiny muted mt-2">${L('المقياس من 5 — بناءً على تقييمات Q4 2026', 'Scale out of 5 — based on Q4 2026 reviews')}</div>
      </div>
    </div>

    <div class="card flush">
      <div class="card-head" style="padding:16px 18px 12px"><h3>${L('مراجعات الموظفين', 'Employee reviews')}</h3><span class="hint">${L('اضغط على مراجعة لتعديل الأهداف', 'Click a review to edit goals')}</span></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${L('الموظف', 'Employee')}</th><th>${L('الدورة', 'Cycle')}</th><th>${L('التقييم', 'Rating')}</th><th>${L('تقدم الأهداف', 'Goal progress')}</th><th>${L('المقيّم', 'Reviewer')}</th><th>${L('الحالة', 'Status')}</th><th></th></tr></thead>
        <tbody>${reviews.map((r) => {
          const e = HR.emp(r.employeeId);
          const goals = Math.round(r.goals.reduce((a, g) => a + g.progress, 0) / r.goals.length);
          return `<tr class="clickable" data-review="${r.id}">
            <td>${userCell(e, e.code)}</td>
            <td class="t-muted">${esc(r.cycle)}</td>
            <td><div class="row" style="gap:6px"><strong class="nums">${r.rating.toFixed(1)}</strong><span class="tiny" style="color:var(--amber)">${'★'.repeat(Math.round(r.rating))}</span></div></td>
            <td><div class="row" style="gap:8px"><div class="progress" style="width:80px;height:5px"><span style="width:${goals}%;background:${goals > 75 ? 'var(--green)' : goals > 50 ? 'var(--amber)' : 'var(--red)'}"></span></div><span class="tiny muted">${goals}%</span></div></td>
            <td class="t-muted">${esc(r.reviewer)}</td>
            <td>${statusBadge(r.status)}</td>
            <td><button class="btn btn-xs btn-ghost">${icon('eye')} ${L('عرض', 'View')}</button></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
    </div>`;
  },
  mount(root) {
    $('#pf-export').onclick = () => {
      const rows = DB.data.reviews.map((r) => [HR.emp(r.employeeId)?.name, r.cycle, r.rating, r.goals.map((g) => g.title + ': ' + g.progress + '%').join(' | '), statusMeta(r.status)[0]]);
      exportTable('performance.csv', [L('الموظف', 'Employee'), L('الدورة', 'Cycle'), L('التقييم', 'Rating'), L('الأهداف', 'Goals'), L('الحالة', 'Status')], rows);
    };
    $('#pf-cycle').onclick = () => toast(L('تم إنشاء دورة تقييم جديدة Q1 2027 وإشعار المديرين', 'A new Q1 2027 review cycle was created and managers notified'));
    $$('[data-review]').forEach((tr) => tr.onclick = () => reviewModal(tr.dataset.review));
  },
};

function reviewModal(id) {
  const r = DB.data.reviews.find((x) => x.id === id);
  const e = HR.emp(r.employeeId);
  openModal({
    title: L('مراجعة أداء', 'Performance review') + ' — ' + e.name,
    sub: r.cycle + ' · ' + L('المقيّم: ', 'Reviewer: ') + r.reviewer,
    size: 'wide',
    body: `<div class="row between mb-2"><div class="row" style="gap:10px">${avatar(e.name, 44)}<div><strong style="color:var(--ink)">${esc(e.jobTitle)}</strong><div class="tiny muted">${esc(HR.deptName(e.deptId))}</div></div></div>${statusBadge(r.status)}</div>
    <form id="rv-form">
      <div class="field mb-2"><label>${L('التقييم العام (من 5)', 'Overall rating (out of 5)')}</label><input class="input" type="number" name="rating" min="1" max="5" step="0.1" value="${r.rating}" style="max-width:120px"></div>
      <div class="section-title">${L('الأهداف', 'Goals')}</div>
      ${r.goals.map((g, i) => `<div class="card" style="padding:12px;box-shadow:none;margin-bottom:8px">
        <div class="row between mb-1"><strong class="small">${esc(g.title)}</strong><span class="badge plain brand">${g.progress}%</span></div>
        <input type="range" min="0" max="100" step="5" value="${g.progress}" name="goal_${i}" style="width:100%;accent-color:var(--brand)">
      </div>`).join('')}
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="rv-save">${L('حفظ المراجعة', 'Save review')}</button>`,
    onMount: (root) => {
      root.querySelectorAll('input[type=range]').forEach((inp) => inp.oninput = () => {
        inp.closest('.card').querySelector('.badge').textContent = inp.value + '%';
      });
      root.querySelector('#rv-save').onclick = () => {
        const form = root.querySelector('#rv-form');
        r.rating = Math.min(5, Math.max(1, +form.querySelector('[name=rating]').value || r.rating));
        r.goals.forEach((g, i) => { g.progress = +form.querySelector(`[name=goal_${i}]`).value; });
        r.status = 'closed';
        DB.save(); closeModal(); toast(L('تم حفظ المراجعة', 'Review saved')); App.refresh();
      };
    },
  });
}
