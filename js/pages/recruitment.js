/* ==========================================================================
   SmartHR — Recruitment (jobs + candidate pipeline)
   ========================================================================== */
'use strict';

const recState = { view: 'pipeline', job: '' };

Pages.recruitment = {
  title: 'التوظيف',
  render() {
    const jobs = DB.data.jobs;
    const open = jobs.filter((j) => j.status === 'open');
    const cands = DB.data.candidates;
    const hired = cands.filter((c) => c.stage === 'hired').length;

    const jobCards = jobs.map((j) => `
      <div class="card" style="padding:16px">
        <div class="row between" style="align-items:flex-start">
          <div>
            <strong style="font-size:13.5px;color:var(--ink)">${esc(j.title)}</strong>
            <div class="tiny muted">${esc(HR.deptName(j.deptId))} · ${esc(HR.branchName(j.branchId))}</div>
          </div>
          ${j.status === 'open' ? badge(L('مفتوح', 'Open'), 'green') : badge(L('مغلق', 'Closed'), 'navy')}
        </div>
        <div class="row between mt-2">
          <div><div class="tiny soft">${L('عدد الشواغر', 'Openings')}</div><strong class="small">${j.openings}</strong></div>
          <div><div class="tiny soft">${L('متقدمون', 'Candidates')}</div><strong class="small">${cands.filter((c) => c.jobId === j.id).length}</strong></div>
          <div><div class="tiny soft">${L('نُشر', 'Posted')}</div><strong class="small">${fmtDateShort(j.createdAt)}</strong></div>
        </div>
        <div class="progress mt-2"><span style="width:${Math.min(100, (cands.filter((c) => c.jobId === j.id).length / (j.openings * 12)) * 100)}%"></span></div>
        <button class="btn btn-xs btn-ghost mt-2" style="width:100%" data-job="${j.id}">${icon('users')} ${L('عرض المتقدمين', 'View candidates')}</button>
      </div>`).join('');

    const pipeline = DB.data.candStages.map((s) => {
      const list = cands.filter((c) => c.stage === s.id);
      return `<div class="k-col">
        <div class="k-col-head"><span>${esc(HR.stageName(s.id))}</span><span class="k-count">${list.length}</span></div>
        ${list.map((c) => {
          const job = jobs.find((j) => j.id === c.jobId);
          return `<div class="k-card">
            <div class="row" style="gap:8px">${avatar(c.name, 28)}<div style="min-width:0"><strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</strong><span>${esc(job?.title || '')}</span></div></div>
            <div class="row between mt-1"><span class="tiny muted">${L(`${c.exp} سنة خبرة`, `${c.exp} yrs experience`)}</span><span class="tiny" style="color:var(--amber)">${'★'.repeat(c.rating)}</span></div>
            <div class="k-foot">
              <select class="select" style="height:26px;font-size:10px;padding:0 6px;padding-inline-end:22px" data-stage-sel="${c.id}">
                ${DB.data.candStages.map((x) => `<option value="${x.id}" ${x.id === c.stage ? 'selected' : ''}>${esc(HR.stageName(x.id))}</option>`).join('')}
              </select>
              <button class="btn btn-xs btn-ghost btn-icon-only" data-cand="${c.id}" title="${L('تفاصيل', 'Details')}">${icon('eye')}</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
    }).join('');

    return `
    ${pageHead(L('التوظيف', 'Recruitment'), L(`${open.length} وظيفة مفتوحة · ${cands.length} متقدم · ${hired} تعيين هذا الربع`, `${open.length} open jobs · ${cands.length} candidates · ${hired} hires this quarter`), `
      <button class="btn btn-ghost" id="rec-job">${icon('plus')} ${L('وظيفة جديدة', 'New job')}</button>
      <button class="btn btn-primary" id="rec-cand">${icon('userPlus')} ${L('إضافة متقدم', 'Add candidate')}</button>`)}

    <div class="grid g-4 mb-3">
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('وظائف مفتوحة', 'Open jobs')}</span>${icon('briefcase', 'text-brand')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${open.length}</div><span class="tiny muted">${L(`${open.reduce((a, j) => a + j.openings, 0)} شاغر وظيفي`, `${open.reduce((a, j) => a + j.openings, 0)} openings`)}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('إجمالي المتقدمين', 'Total candidates')}</span>${icon('users', 'text-blue')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cands.length}</div><span class="tiny text-green">${L('+12 هذا الأسبوع', '+12 this week')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('مقابلات جارية', 'Interviews in progress')}</span>${icon('calendar', 'text-amber')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cands.filter((c) => c.stage === 'interview').length}</div><span class="tiny muted">${L('بانتظار التقييم', 'Awaiting evaluation')}</span></div>
      <div class="card" style="padding:15px"><div class="row between"><span class="small muted">${L('عروض عمل', 'Job offers')}</span>${icon('award', 'text-green')}</div><div style="font-size:24px;font-weight:800;color:var(--ink)">${cands.filter((c) => c.stage === 'offer').length}</div><span class="tiny muted">${L(`${hired} تم تعيينهم`, `${hired} hired`)}</span></div>
    </div>

    <div class="grid g-4 mb-3">${jobCards}</div>

    <div class="card">
      <div class="card-head">
        <div><h3>${L('مسار المتقدمين', 'Candidate pipeline')}</h3><span class="hint">${L('اسحب أو غيّر المرحلة من القائمة', 'Change the stage from the dropdown')}</span></div>
        <span class="badge brand plain">${recState.job ? esc(jobs.find((j) => j.id === recState.job)?.title) : L('كل الوظائف', 'All jobs')}</span>
      </div>
      <div class="kanban">${pipeline}</div>
    </div>`;
  },
  mount() {
    $('#rec-cand').onclick = () => candidateModal();
    $('#rec-job').onclick = () => jobModal();
    $$('[data-stage-sel]').forEach((s) => s.onchange = () => {
      const c = DB.data.candidates.find((x) => x.id === s.dataset.stageSel);
      c.stage = s.value; DB.save();
      toast(L('تم نقل المتقدم إلى ', 'Candidate moved to ') + HR.stageName(s.value)); App.refresh();
    });
    $$('[data-cand]').forEach((b) => b.onclick = () => candidateModal(b.dataset.cand));
    $$('[data-job]').forEach((b) => b.onclick = () => { toast(L('عرض متقدمي: ', 'Viewing candidates for: ') + DB.data.jobs.find((j) => j.id === b.dataset.job).title); });
  },
};

function jobModal() {
  openModal({
    title: L('إضافة وظيفة', 'Add job'), sub: L('انشر شاغرًا وظيفيًا جديدًا', 'Publish a new job opening'),
    body: `<form id="job-form" class="form-grid">
      <div class="field full"><label>${L('المسمى الوظيفي', 'Job title')}</label><input class="input" name="title" required placeholder="${L('مثال: Senior Backend Engineer', 'e.g. Senior Backend Engineer')}"></div>
      <div class="field"><label>${L('القسم', 'Department')}</label><select class="select" name="deptId">${DB.data.departments.map((d) => `<option value="${d.id}">${esc(HR.deptName(d.id))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('الفرع', 'Branch')}</label><select class="select" name="branchId">${DB.data.branches.map((b) => `<option value="${b.id}">${esc(HR.branchName(b.id))}</option>`).join('')}</select></div>
      <div class="field"><label>${L('عدد الشواغر', 'Openings')}</label><input class="input" type="number" name="openings" value="1" min="1"></div>
      <div class="field"><label>${L('نوع الدوام', 'Employment type')}</label><select class="select" name="type"><option value="full">${L('دوام كامل', 'Full-time')}</option><option value="part">${L('دوام جزئي', 'Part-time')}</option></select></div>
      <div class="field full"><label>${L('الوصف', 'Description')}</label><textarea class="input" name="desc" placeholder="${L('المهام والمتطلبات…', 'Responsibilities and requirements…')}"></textarea></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="job-save">${L('نشر الوظيفة', 'Publish job')}</button>`,
    onMount: (r) => {
      r.querySelector('#job-save').onclick = () => {
        const f = r.querySelector('#job-form'); if (!f.reportValidity()) return;
        const fd = new FormData(f);
        DB.data.jobs.unshift({ id: uid('job'), title: fd.get('title'), deptId: fd.get('deptId'), branchId: fd.get('branchId'), type: fd.get('type'), status: 'open', openings: +fd.get('openings') || 1, applicants: 0, createdAt: todayISO(), desc: fd.get('desc') || '' });
        DB.save(); closeModal(); toast(L('تم نشر الوظيفة', 'Job published')); App.refresh();
      };
    },
  });
}

function candidateModal(id) {
  const c = id ? DB.data.candidates.find((x) => x.id === id) : null;
  if (c) {
    openModal({
      title: c.name, sub: DB.data.jobs.find((j) => j.id === c.jobId)?.title,
      body: `<div class="row" style="gap:14px;margin-bottom:14px">${avatar(c.name, 56)}
        <div><div class="small muted">${esc(c.email)}</div><div class="small muted">${esc(c.phone)}</div>
        <div class="row mt-1" style="gap:6px">${badge(L(`${c.exp} سنوات خبرة`, `${c.exp} years experience`), 'blue', true)}${badge('★ '.repeat(1) + c.rating, 'amber', true)}</div></div></div>
      <dl class="kv">
        <div><dt>${L('المرحلة الحالية', 'Current stage')}</dt><dd>${esc(HR.stageName(c.stage))}</dd></div>
        <div><dt>${L('تاريخ التقديم', 'Applied on')}</dt><dd>${fmtDate(new Date(c.appliedAt))}</dd></div>
        <div><dt>${L('المصدر', 'Source')}</dt><dd>LinkedIn</dd></div>
        <div><dt>${L('الملاحظات', 'Notes')}</dt><dd style="font-weight:600">${esc(c.note)}</dd></div>
      </dl>`,
      foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إغلاق', 'Close')}</button><button class="btn btn-danger" id="cand-del">${L('حذف', 'Delete')}</button><button class="btn btn-primary" id="cand-next">${L('المرحلة التالية', 'Next stage')}</button>`,
      onMount: (r) => {
        r.querySelector('#cand-del').onclick = () => { DB.data.candidates = DB.data.candidates.filter((x) => x.id !== c.id); DB.save(); closeModal(); toast(L('تم حذف المتقدم', 'Candidate deleted')); App.refresh(); };
        r.querySelector('#cand-next').onclick = () => {
          const idx = DB.data.candStages.findIndex((s) => s.id === c.stage);
          c.stage = DB.data.candStages[Math.min(DB.data.candStages.length - 1, idx + 1)].id;
          DB.save(); closeModal(); toast(L('تم تحديث المرحلة', 'Stage updated')); App.refresh();
        };
      },
    });
    return;
  }
  openModal({
    title: L('إضافة متقدم', 'Add candidate'), sub: L('أضف مرشحًا لوظيفة مفتوحة', 'Add a candidate to an open job'),
    body: `<form id="cand-form" class="form-grid">
      <div class="field full"><label>${L('الاسم', 'Name')}</label><input class="input" name="name" required></div>
      <div class="field"><label>${L('الوظيفة', 'Job')}</label><select class="select" name="jobId">${DB.data.jobs.filter((j) => j.status === 'open').map((j) => `<option value="${j.id}">${esc(j.title)}</option>`).join('')}</select></div>
      <div class="field"><label>${L('سنوات الخبرة', 'Years of experience')}</label><input class="input" type="number" name="exp" value="3" min="0"></div>
      <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" required></div>
      <div class="field"><label>${L('الموبايل', 'Mobile')}</label><input class="input" name="phone" placeholder="01000000000"></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" id="cand-save">${L('إضافة', 'Add')}</button>`,
    onMount: (r) => {
      r.querySelector('#cand-save').onclick = () => {
        const f = r.querySelector('#cand-form'); if (!f.reportValidity()) return;
        const fd = new FormData(f);
        DB.data.candidates.unshift({ id: uid('cand'), name: fd.get('name'), jobId: fd.get('jobId'), stage: 'applied', email: fd.get('email'), phone: fd.get('phone') || '—', exp: +fd.get('exp') || 0, rating: 3, appliedAt: Date.now(), note: L('متقدم جديد', 'New candidate') });
        DB.save(); closeModal(); toast(L('تمت إضافة المتقدم', 'Candidate added')); App.refresh();
      };
    },
  });
}
