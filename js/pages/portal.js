/* ==========================================================================
   SmartHR — Employee self-service portal (ESS) + login
   ========================================================================== */
'use strict';

let portalTimer = null;

Pages.portal = {
  title: 'بوابة الموظف',
  render() {
    const me = Auth.employee();
    if (!me) return `<div class="card"><div class="empty">${L('لا يوجد ملف موظف مرتبط بهذا الحساب. تواصل مع الموارد البشرية.', 'No employee profile is linked to this account. Contact HR.')}</div></div>`;
    const sum = HR.attendanceSummary(me.id, iso(addDays(new Date(), -30)), todayISO());
    const pay = HR.payrollFor(me, todayISO().slice(0, 7));
    const annual = me.leaveBalances.annual - DB.data.leaves.filter((l) => l.employeeId === me.id && l.type === 'annual' && l.status === 'approved').reduce((a, l) => a + l.days, 0);
    const myReqCount = DB.data.requests.filter((r) => r.employeeId === me.id).length + DB.data.leaves.filter((l) => l.employeeId === me.id).length;
    const now = new Date();
    const clock = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    return `
    ${pageHead(L('بوابة الموظف', 'Employee Portal'), Auth.canManage()
      ? L('تطبيق الموبايل الذي يستخدمه فريقك لتسجيل الحضور وتقديم الطلبات ومتابعة الراتب', 'The mobile app your team uses to clock in, submit requests, and track pay')
      : L('بوابتك الشخصية: سجّل حضورك، تابع رصيد إجازاتك وطلباتك، واعرف تفاصيل راتبك', 'Your personal self-service: clock in, track your leave balance and requests, and view your pay details'), `
      ${Auth.canManage() ? `<button class="btn btn-ghost" id="pt-link">${icon('send')} ${L('إرسال رابط التطبيق', 'Send app link')}</button>` : ''}
      <button class="btn btn-ghost" id="pt-slip">${icon('file')} ${L('قسيمة راتبي', 'My payslip')}</button>
      <button class="btn btn-primary" id="pt-preview">${icon('play')} ${L('معاينة تفاعلية', 'Interactive preview')}</button>`)}

    <div class="portal-wrap">
      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${L('كل ما يحتاجه الموظف في مكان واحد', 'Everything an employee needs, in one place')}</h3><span class="badge green">Self-Service</span></div>
          <div class="grid g-2" style="gap:14px">
            ${[
              ['clock', L('تسجيل الحضور والانصراف', 'Clock in & out'), L('من الموبايل بالـ GPS أو بصمة الوجه، مع احتساب التأخير والأوفر تايم تلقائيًا.', 'From mobile via GPS or face ID, with automatic late and overtime calculation.')],
              ['plane', L('طلب إجازة أو إذن', 'Request leave or permission'), L('يرسل الطلب ويشوف رصيده المتبقي، ويستلم إشعار الموافقة فورًا.', 'Submit the request, see your remaining balance, and get instant approval notifications.')],
              ['wallet', L('قسيمة الراتب', 'Payslip'), L('يقدر يراجع تفاصيل راتبه وخصوماته وأوفر تايمه من غير ما يسأل HR.', 'Review salary details, deductions, and overtime without asking HR.')],
              ['clipboard', L('طلبات وسلف', 'Requests & advances'), L('سلفة، سحب من الراتب، خطاب تعريف — كلها بخطوات بسيطة وتتبع واضح.', 'Advances, salary withdrawals, reference letters — all simple and fully trackable.')],
            ].map(([ic, t, d]) => `<div class="row" style="align-items:flex-start;gap:10px">
              <span class="kpi-ico" style="background:var(--brand-50);color:var(--brand)">${icon(ic)}</span>
              <div><strong class="small">${t}</strong><div class="tiny muted" style="margin-top:2px">${d}</div></div>
            </div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${L('ملخص الموظف', 'Employee summary')} — ${esc(me.name)}</h3><a class="card-link" href="#/employees/${me.id}">${L('الملف', 'Profile')} ${icon('arrowLeft')}</a></div>
          <div class="grid g-3" style="gap:12px">
            <div class="mini-stat"><span>${L('الحضور (30 يوم)', 'Attendance (30 days)')}</span><strong>${sum.present} <small>${L('يوم', 'days')}</small></strong></div>
            <div class="mini-stat"><span>${L('رصيد الإجازات', 'Leave balance')}</span><strong>${annual} <small>${L('يوم', 'days')}</small></strong></div>
            <div class="mini-stat"><span>${L('صافي الراتب', 'Net salary')}</span><strong style="font-size:14px">${fmtMoney(pay.net)}</strong></div>
          </div>
          <div class="divider"></div>
          <div class="row between"><span class="small muted">${L('طلباتي الأخيرة', 'My recent requests')}</span><span class="badge brand plain">${L(`${myReqCount} طلب`, `${myReqCount} ${myReqCount === 1 ? 'request' : 'requests'}`)}</span></div>
          ${[...DB.data.leaves.filter((l) => l.employeeId === me.id).map((l) => ({ t: L('إجازة', 'Leave'), s: l.status, d: l.from })), ...DB.data.requests.filter((r) => r.employeeId === me.id).map((r) => ({ t: r.title, s: r.status, d: r.from }))].slice(0, 3).map((x) => `
            <div class="list-row"><span class="s-ico" style="background:var(--line-2);color:var(--muted)">${icon('file')}</span>
              <div class="l-main"><strong>${esc(x.t)}</strong><span>${fmtDate(x.d)}</span></div>${statusBadge(x.s)}</div>`).join('')}
        </div>
      </div>

      <div>
        <div class="phone">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="p-hello">
              <span class="avatar avatar-36" style="${avStyle(me.name)}">${esc(initials(me.name))}</span>
              <div style="flex:1"><strong>${L('صباح الخير', 'Good morning')}، ${esc(me.name.split(' ')[0])} 👋</strong><span>${esc(HR.deptName(me.deptId))} · ${esc(HR.branchName(me.branchId))}</span></div>
              ${icon('bell', 'text-muted')}
            </div>
            <div class="p-clock">
              <div class="t" id="p-time">${clock}</div>
              <div class="s">${days()[now.getDay()]} · ${L('لم تسجّل الحضور بعد', 'Not clocked in yet')}</div>
              <div class="p-check-row">
                <button id="p-check">${icon('pin')} ${L('حضور GPS', 'GPS clock-in')}</button>
                <button id="p-face" class="ghost" title="${L('بصمة الوجه', 'Face ID')}">${icon('camera')}</button>
              </div>
            </div>
            <div class="p-grid">
              <div class="p-tile"><span>${L('رصيد الإجازات', 'Leave balance')}</span><strong>${L(`${annual} يوم`, `${annual} days`)}</strong><small>${L('متاح', 'Available')}</small></div>
              <div class="p-tile"><span>${L('صافي الراتب', 'Net salary')}</span><strong>${fmtNum(pay.net / 1000)}K</strong><small>${L('ديسمبر', 'December')}</small></div>
              <div class="p-tile"><span>${L('أيام الحضور', 'Days present')}</span><strong>${sum.present}</strong><small>${L('آخر 30 يوم', 'Last 30 days')}</small></div>
              <div class="p-tile"><span>${L('ساعات إضافية', 'Overtime')}</span><strong>${Math.round(sum.otMin / 60)}</strong><small>${L('هذا الشهر', 'This month')}</small></div>
            </div>
            <div class="p-card">
              <div class="row between" style="margin-bottom:4px"><strong style="font-size:11px;color:#101828">${L('طلباتي', 'My requests')}</strong><span style="font-size:9px;color:#F26B21;font-weight:700">${L('عرض الكل', 'View all')}</span></div>
              ${[[L('إجازة سنوية', 'Annual leave'), L('3 أيام · قيد المراجعة', '3 days · Pending'), 'plane', '#EAF2FF', '#175CD3'], [L('قسيمة راتب نوفمبر', 'November payslip'), L('جاهزة للتحميل', 'Ready to download'), 'file', '#E7F8EF', '#067647'], [L('إذن خروج', 'Exit permit'), L('تمت الموافقة', 'Approved'), 'clock', '#FFF5E6', '#B54708']].map(([t, s, ic, bg, col]) => `
                <div class="p-row"><span class="p-ico" style="background:${bg};color:${col}">${icon(ic)}</span>
                  <div class="p-txt"><strong>${t}</strong><span>${s}</span></div>
                  ${icon('chevronLeft', 'text-soft')}</div>`).join('')}
            </div>
            <div class="p-tabbar">
              <div class="active">${icon('home')} ${L('الرئيسية', 'Home')}</div>
              <div>${icon('clock')} ${L('الحضور', 'Attendance')}</div>
              <div>${icon('plane')} ${L('الإجازات', 'Leaves')}</div>
              <div>${icon('users')} ${L('حسابي', 'Account')}</div>
            </div>
          </div>
        </div>
        <div class="center tiny muted mt-2">${L('معاينة تطبيق الموظف — تعمل على iOS و Android و الويب', 'Employee app preview — works on iOS, Android, and the web')}</div>
      </div>
    </div>`;
  },
  mount() {
    if (portalTimer) clearInterval(portalTimer);
    portalTimer = setInterval(() => {
      const el = $('#p-time');
      if (!el) { clearInterval(portalTimer); return; }
      const n = new Date();
      el.textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
    }, 15000);
    const me = Auth.employee();
    if (!me) return;
    const btn = $('#p-check');
    if (btn) btn.onclick = () => openCheckinGPS(me.id);
    const fbtn = $('#p-face');
    if (fbtn) fbtn.onclick = () => openCheckinFace(me.id);
    if ($('#pt-link')) $('#pt-link').onclick = () => toast(L('تم إرسال رابط التطبيق لكل الموظفين عبر SMS', 'The app link was sent to all employees via SMS'));
    if ($('#pt-slip')) $('#pt-slip').onclick = () => payslipModal(me.id);
    $('#pt-preview').onclick = () => toast(L('المعاينة التفاعلية — جرّب زر تسجيل الحضور', 'Interactive preview — try the clock-in button'));
  },
};

/* ------------------------------- login ---------------------------------- */
/* Decorative animated hero: aurora blobs + fine flowing wave ribbons. */
function heroWaves() {
  const ribbon = (count, gap, amp, top) => {
    let out = '';
    for (let i = 0; i < count; i++) {
      const y = top + i * gap;
      const a = amp * (1 - i / (count * 1.8));
      out += `<path d="M-140 ${y} C 80 ${y - a}, 240 ${y + a * .85}, 430 ${y - a * .3} S 700 ${y + a * .9}, 1040 ${y - a * .5}" />`;
    }
    return out;
  };
  return `<div class="login-visual" aria-hidden="true">
    <span class="aurora a1"></span><span class="aurora a2"></span><span class="aurora a3"></span>
    <svg class="hero-waves" viewBox="0 0 900 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="waveGradA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ff7d9c" stop-opacity=".9" />
          <stop offset=".45" stop-color="#c06bff" stop-opacity=".55" />
          <stop offset="1" stop-color="#7d8bff" stop-opacity=".12" />
        </linearGradient>
        <linearGradient id="waveGradB" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#9f8bff" stop-opacity=".5" />
          <stop offset=".55" stop-color="#ff7aa8" stop-opacity=".3" />
          <stop offset="1" stop-color="#ffffff" stop-opacity=".06" />
        </linearGradient>
      </defs>
      <g class="wave-group wave-a" stroke="url(#waveGradA)" stroke-width="1">${ribbon(30, 22, 92, 60)}</g>
      <g class="wave-group wave-b" stroke="url(#waveGradB)" stroke-width="1">${ribbon(24, 28, 72, 30)}</g>
    </svg>
  </div>`;
}

/* Split a sentence into animated word spans (word-by-word reveal). */
function splitWords(text, base = 0) {
  return String(text).split(/\s+/).filter(Boolean)
    .map((w, i) => `<span class="w"><i style="--i:${base + i}">${esc(w)}</i></span>`).join(' ');
}

function authShell(formHtml) {
  const headline = L('كل شغل الـ HR في نظام واحد — من أي مكان', 'All your HR work in one system — from anywhere');
  const en = I18n.isEn();
  return `<div class="login-wrap">
    <div class="login-side">
      ${heroWaves()}
      <div class="login-brand">
        <div class="brand-logo" style="background:rgba(255,255,255,.18);box-shadow:none;backdrop-filter:blur(6px)">${icon('layers')}</div>
        <div><div style="font-weight:800;font-size:18px;color:#fff">SmartHR</div><div style="font-size:11px;color:rgba(255,255,255,.75)">by TechNova</div></div>
      </div>
      <div class="login-copy">
        <h1 class="login-headline">${splitWords(headline)}</h1>
        <p class="login-lead">${L('حضور وانصراف، ورديات، إجازات، سلف، ومرتبات تتقفل بضغطة زرار. فريقك يقدّم طلباته من الموبايل، وإنت توافق من مكانك.', 'Attendance, shifts, leaves, advances, and payroll closed with one click. Your team submits requests from mobile, and you approve from anywhere.')}</p>
        <div class="login-bullets">
          <div>${icon('check')} ${L('حضور تلقائي بالـ GPS وبصمة الوجه', 'Automatic attendance via GPS and face ID')}</div>
          <div>${icon('check')} ${L('تقفيل مرتبات الشهر في دقائق بدل أيام', 'Close monthly payroll in minutes, not days')}</div>
          <div>${icon('check')} ${L('تقارير فورية لكل فرع وقسم', 'Instant reports for every branch and department')}</div>
        </div>
      </div>
      <div class="login-foot">
        <div class="login-credit">${L('تم تصميم الموقع <strong>By Ahmed Eltohamy</strong>', 'Website designed by <strong>Ahmed Eltohamy</strong>')}</div>
        <div class="login-rights">© 2026 TechNova · ${L('جميع الحقوق محفوظة', 'All rights reserved')}</div>
      </div>
    </div>
    <div class="login-form-wrap">
      <div class="login-card">
        <div class="auth-lang" role="group" aria-label="${L('اختيار اللغة', 'Language')}">
          <button type="button" class="auth-lang-opt ${en ? '' : 'active'}" data-action="set-lang" data-lang="ar" lang="ar" aria-pressed="${!en}">${icon('globe')} عربي</button>
          <button type="button" class="auth-lang-opt ${en ? 'active' : ''}" data-action="set-lang" data-lang="en" lang="en" aria-pressed="${en}">${icon('globe')} English</button>
        </div>
        ${formHtml}
      </div>
    </div>
  </div>`;
}

function authError(root, msg) {
  const box = root.querySelector('.auth-err');
  if (!box) { toast(msg, 'error'); return; }
  box.textContent = msg;
  box.hidden = false;
}

Pages.login = {
  title: 'تسجيل الدخول',
  render() {
    return authShell(`
      <h2>${L('أهلاً بعودتك', 'Welcome back')}</h2>
      <div class="muted">${L('سجّل الدخول لإدارة فريقك', 'Sign in to manage your team')}</div>

      <div class="auth-demo">
        <div class="auth-demo-title">${icon('key')} ${L('بيانات تجريبية جاهزة — اضغط لملء الحقول', 'Demo credentials — click to fill the form')}</div>
        <button type="button" class="auth-chip" data-fill="manager@smarthr.co">
          <span class="auth-tag">${L('مدير', 'Manager')}</span>
          <span><strong>manager@smarthr.co</strong><small>demo1234</small></span>
        </button>
        <button type="button" class="auth-chip" data-fill="menna@smarthr.co">
          <span class="auth-tag">HR</span>
          <span><strong>menna@smarthr.co</strong><small>demo1234</small></span>
        </button>
        <button type="button" class="auth-chip" data-fill="ahmed.sayed@smarthr.co">
          <span class="auth-tag alt">${L('موظف', 'Employee')}</span>
          <span><strong>ahmed.sayed@smarthr.co</strong><small>demo1234</small></span>
        </button>
      </div>

      <form id="login-form" autocomplete="on">
        <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" value="menna@smarthr.co" placeholder="name@smarthr.co" required></div>
        <div class="field"><label>${L('كلمة المرور', 'Password')} <button type="button" class="link tiny pw-toggle" id="pw-eye">${L('عرض', 'Show')}</button></label><input class="input" type="password" name="pass" value="demo1234" required></div>
        <div class="auth-err" hidden></div>
        <div class="row between"><label class="check"><input type="checkbox" checked> ${L('تذكرني', 'Remember me')}</label><a class="link tiny" href="#" id="forgot-link">${L('نسيت كلمة المرور؟', 'Forgot password?')}</a></div>
        <button class="btn btn-primary" style="height:42px;width:100%" type="submit" id="login-btn">${L('تسجيل الدخول', 'Sign in')}</button>
      </form>

      <div class="auth-switch">${L('ليس لديك حساب؟', 'No account yet?')} <a class="link" href="#/signup">${L('إنشاء حساب جديد', 'Create a new account')}</a></div>
      <div class="auth-secure">
        <span class="secure-ico">${icon('shield')}</span>
        <span class="secure-text">${L('تسجيل دخول آمن · SSO متاح للشركات', 'Secure sign-in · SSO available for enterprises')}</span>
      </div>`);
  },
  mount(root) {
    const form = root.querySelector('#login-form');
    const email = form.querySelector('[name=email]');
    const pass = form.querySelector('[name=pass]');
    const btn = root.querySelector('#login-btn');
    const eye = root.querySelector('#pw-eye');

    root.querySelectorAll('[data-fill]').forEach((b) => b.onclick = () => {
      email.value = b.dataset.fill;
      pass.value = 'demo1234';
      pass.focus();
      const box = root.querySelector('.auth-err');
      if (box) box.hidden = true;
    });

    eye.onclick = () => {
      const show = pass.type === 'password';
      pass.type = show ? 'text' : 'password';
      eye.textContent = show ? L('إخفاء', 'Hide') : L('عرض', 'Show');
    };

    root.querySelector('#forgot-link').onclick = (e) => { e.preventDefault(); forgotModal(email.value); };

    form.onsubmit = async (e) => {
      e.preventDefault();
      const box = root.querySelector('.auth-err');
      if (box) box.hidden = true;
      btn.disabled = true;
      btn.textContent = L('جارٍ التحقق…', 'Verifying…');
      const res = await Auth.verify(email.value, pass.value);
      btn.disabled = false;
      btn.textContent = L('تسجيل الدخول', 'Sign in');
      if (res.error) {
        authError(root, res.error === 'notfound'
          ? L('لا يوجد حساب بهذا البريد الإلكتروني — أنشئ حسابًا جديدًا.', 'No account with this email — create a new account.')
          : res.error === 'disabled'
            ? L('هذا الحساب موقوف. تواصل مع مسؤول الموارد البشرية.', 'This account is disabled. Contact your HR administrator.')
            : L('كلمة المرور غير صحيحة. حاول مرة أخرى.', 'Incorrect password. Please try again.'));
        return;
      }
      Auth.signIn(res.account);
      toast(L('تم تسجيل الدخول بنجاح', 'Signed in successfully'));
      App.go('#/dashboard');
    };
  },
};

function forgotModal(prefill) {
  openModal({
    title: L('إعادة تعيين كلمة المرور', 'Reset password'),
    sub: L('أدخل بريدك ثم اختر كلمة مرور جديدة (نسخة تجريبية بدون بريد فعلي)', 'Enter your email, then choose a new password (demo — no real email is sent)'),
    size: 'narrow',
    body: `<form id="forgot-form" class="form-grid">
      <div class="field full"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" value="${esc(prefill || '')}" required placeholder="name@smarthr.co"></div>
      <div class="field full" id="pw-fields" hidden><label>${L('كلمة المرور الجديدة', 'New password')}</label><input class="input" type="password" name="pass" minlength="6" placeholder="${L('6 أحرف على الأقل', 'At least 6 characters')}">
        <div class="tiny muted" style="margin-top:5px">${L('كلمة المرور التجريبية الحالية لكل الحسابات: demo1234', 'Current demo password for all accounts: demo1234')}</div></div>
      <div class="auth-err" hidden></div>
    </form>`,
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn btn-primary" id="forgot-next">${L('متابعة', 'Continue')}</button>`,
    onMount: (root) => {
      const form = root.querySelector('#forgot-form');
      const next = root.querySelector('#forgot-next');
      const fields = root.querySelector('#pw-fields');
      const err = root.querySelector('.auth-err');
      const fail = (m) => { err.textContent = m; err.hidden = false; };
      next.onclick = async () => {
        err.hidden = true;
        const fd = new FormData(form);
        const email = fd.get('email');
        const acc = Auth.byEmail(email);
        if (!acc) { fail(L('لا يوجد حساب بهذا البريد. تأكد من البريد أو أنشئ حسابًا جديدًا.', 'No account with this email. Check the address or create a new account.')); return; }
        if (fields.hidden) {
          fields.hidden = false;
          next.textContent = L('حفظ كلمة المرور', 'Save password');
          form.querySelector('[name=pass]').focus();
          return;
        }
        const p = fd.get('pass');
        if (!p || String(p).length < 6) { fail(L('كلمة المرور يجب أن تكون 6 أحرف على الأقل.', 'Password must be at least 6 characters.')); return; }
        await Auth.setPassword(email, p);
        closeModal();
        toast(L('تم تحديث كلمة المرور — يمكنك تسجيل الدخول الآن', 'Password updated — you can sign in now'));
      };
    },
  });
}

/* ------------------------------- signup --------------------------------- */
Pages.signup = {
  title: 'إنشاء حساب',
  render() {
    const depts = DB.data.departments;
    return authShell(`
      <h2>${L('إنشاء حساب جديد', 'Create a new account')}</h2>
      <div class="muted">${L('سجّل حسابك للدخول على النظام — موظف HR أو موظف بالشركة', 'Register to access the system — as an HR member or an employee')}</div>

      <form id="signup-form">
        <div class="field"><label>${L('الاسم الكامل', 'Full name')}</label><input class="input" name="name" required placeholder="${L('مثال: محمد أحمد', 'e.g. Mohamed Ahmed')}"></div>
        <div class="field"><label>${L('البريد الإلكتروني', 'Email')}</label><input class="input" type="email" name="email" required placeholder="name@smarthr.co"></div>
        <div class="auth-grid">
          <div class="field"><label>${L('كود الموظف (اختياري)', 'Employee code (optional)')}</label><input class="input" name="code" placeholder="EMP-1001"></div>
          <div class="field"><label>${L('نوع الحساب', 'Account type')}</label><select class="select" name="role">
            <option value="employee">${L('موظف', 'Employee')}</option>
            <option value="hr">${L('موظف HR', 'HR member')}</option>
          </select></div>
        </div>
        <div class="auth-grid">
          <div class="field"><label>${L('القسم', 'Department')}</label><select class="select" name="deptId">
            ${depts.map((d) => `<option value="${d.id}">${esc(HR.deptName(d.id))}</option>`).join('')}
          </select></div>
          <div class="field"><label>${L('المسمى الوظيفي', 'Job title')}</label><input class="input" name="jobTitle" placeholder="${L('اختياري', 'Optional')}"></div>
        </div>
        <div class="auth-grid">
          <div class="field"><label>${L('كلمة المرور', 'Password')}</label><input class="input" type="password" name="pass" minlength="6" required placeholder="${L('6 أحرف على الأقل', 'At least 6 characters')}"></div>
          <div class="field"><label>${L('تأكيد كلمة المرور', 'Confirm password')}</label><input class="input" type="password" name="pass2" minlength="6" required></div>
        </div>
        <div class="auth-err" hidden></div>
        <div class="ck-note">${icon('info')} <span>${L('معك كود موظف من HR؟ أدخله لربط الحساب بملفك. لو الكود غير موجود سيُنشأ ملف موظف جديد بنفس الكود. ولو الكود يخص موظفًا آخر سيُرفض لحماية بياناته — اتركه فارغًا لإنشاء ملف باسمك.', 'Have an employee code from HR? Enter it to link your profile. A new code creates a new profile with that code. A code that belongs to another employee is rejected to protect their data — leave it empty to create your own profile.')}</span></div>
        <button class="btn btn-primary" style="height:42px;width:100%" type="submit" id="signup-btn">${L('إنشاء الحساب والدخول', 'Create account & sign in')}</button>
      </form>

      <div class="auth-switch">${L('لديك حساب بالفعل؟', 'Already have an account?')} <a class="link" href="#/login">${L('تسجيل الدخول', 'Sign in')}</a></div>`);
  },
  mount(root) {
    const form = root.querySelector('#signup-form');
    const btn = root.querySelector('#signup-btn');
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const pass = String(fd.get('pass') || '');
      if (pass.length < 6) { authError(root, L('كلمة المرور يجب أن تكون 6 أحرف على الأقل.', 'Password must be at least 6 characters.')); return; }
      if (pass !== fd.get('pass2')) { authError(root, L('كلمتا المرور غير متطابقتين.', 'Passwords do not match.')); return; }
      const box = root.querySelector('.auth-err');
      if (box) box.hidden = true;
      btn.disabled = true;
      btn.textContent = L('جارٍ إنشاء الحساب…', 'Creating account…');
      const res = await Auth.create({
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        password: pass,
        code: String(fd.get('code') || '').trim(),
        deptId: fd.get('deptId'),
        jobTitle: String(fd.get('jobTitle') || '').trim(),
        role: fd.get('role'),
      });
      btn.disabled = false;
      btn.textContent = L('إنشاء الحساب والدخول', 'Create account & sign in');
      if (res.error) {
        authError(root, res.error === 'exists' ? L('هذا البريد مستخدم بالفعل — سجّل الدخول بدلًا من ذلك.', 'This email is already registered — sign in instead.')
          : res.error === 'linked' ? L('هذا الموظف مرتبط بحساب بالفعل — استخدم «نسيت كلمة المرور».', 'This employee already has an account — use “Forgot password”.')
            : res.error === 'mismatch' ? L(`الكود ${res.employeeCode} مسجّل باسم «${res.employeeName}» وليس اسمك. اترك كود الموظف فارغًا لإنشاء ملف جديد باسمك.`, `Code ${res.employeeCode} belongs to “${res.employeeName}”, not you. Leave the employee code empty to create a new profile.`)
              : res.error === 'nouser' ? L('تعذّر استخدام هذا الكود — جرّب كودًا آخر أو اتركه فارغًا لإنشاء ملف جديد.', 'This code cannot be used — try another one or leave it empty to create a new profile.')
                : res.error === 'disabled' ? L('ملف الموظف موقوف ولا يمكن ربط حساب به.', 'This employee profile is disabled.')
                  : L('تعذّر إنشاء الحساب. حاول مرة أخرى.', 'Could not create the account. Please try again.'));
        return;
      }
      Auth.signIn(res.account);
      toast(L('تم إنشاء الحساب وتسجيل الدخول', 'Account created and signed in'));
      App.go('#/dashboard');
    };
  },
};

