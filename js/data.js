/* ==========================================================================
   SmartHR — Demo dataset (seeded once into localStorage)
   ========================================================================== */
'use strict';

const DEPARTMENTS = [
  { id: 'dev', name: 'التطوير', color: '#F26B21' },
  { id: 'design', name: 'التصميم', color: '#7A5AF8' },
  { id: 'hr', name: 'الموارد البشرية', color: '#12B76A' },
  { id: 'sales', name: 'المبيعات', color: '#2E90FA' },
  { id: 'finance', name: 'المالية', color: '#15B79E' },
  { id: 'marketing', name: 'التسويق', color: '#EE46BC' },
  { id: 'support', name: 'الدعم الفني', color: '#F79009' },
  { id: 'ops', name: 'التشغيل', color: '#667085' },
  { id: 'management', name: 'الإدارة العليا', color: '#101828' },
];

const BRANCHES = [
  { id: 'main', name: 'المقر الرئيسي', city: 'المعادي، القاهرة', address: 'برج النيل، شارع 90، المعادي', phone: '02 2525 8080', lat: 29.9603, lng: 31.2569, managerId: null },
  { id: 'giza', name: 'فرع الجيزة', city: 'الدقي، الجيزة', address: 'شارع التحرير، الدقي', phone: '02 3336 4141', lat: 30.0383, lng: 31.2118, managerId: null },
  { id: 'alex', name: 'فرع الإسكندرية', city: 'سموحة، الإسكندرية', address: 'برج سموحة بلازا، الدور 5', phone: '03 4242 9090', lat: 31.2156, lng: 29.9553, managerId: null },
  { id: 'remote', name: 'فريق أونلاين', city: 'عن بُعد', address: 'فريق يعمل من المنزل', phone: '—', lat: null, lng: null, managerId: null },
];

const SHIFTS = [
  { id: 'morning', name: 'الوردية الصباحية', start: '09:00', end: '17:00', grace: 10, color: '#F26B21' },
  { id: 'evening', name: 'الوردية المسائية', start: '14:00', end: '22:00', grace: 10, color: '#7A5AF8' },
  { id: 'night', name: 'الوردية الليلية', start: '22:00', end: '06:00', grace: 15, color: '#2E90FA' },
  { id: 'flex', name: 'دوام مرن', start: '10:00', end: '18:00', grace: 30, color: '#12B76A' },
];

const LEAVE_TYPES = [
  { id: 'annual', name: 'إجازة سنوية', color: '#12B76A', paid: true, defaultDays: 21 },
  { id: 'sick', name: 'إجازة مرضية', color: '#2E90FA', paid: true, defaultDays: 14 },
  { id: 'casual', name: 'إجازة عارضة', color: '#F79009', paid: true, defaultDays: 7 },
  { id: 'unpaid', name: 'إجازة بدون راتب', color: '#667085', paid: false, defaultDays: 0 },
  { id: 'maternity', name: 'إجازة وضع', color: '#EE46BC', paid: true, defaultDays: 90 },
];

const REQUEST_TYPES = [
  { id: 'permission', name: 'إذن خروج', icon: 'clock', color: '#F79009' },
  { id: 'loan', name: 'سلفة', icon: 'wallet', color: '#2E90FA' },
  { id: 'advance', name: 'سحب من الراتب', icon: 'card', color: '#7A5AF8' },
  { id: 'letter', name: 'خطاب تعريف', icon: 'file', color: '#12B76A' },
  { id: 'trip', name: 'مهمة عمل', icon: 'pin', color: '#EE46BC' },
];

const CAND_STAGES = [
  { id: 'applied', name: 'تم التقديم', color: '#667085' },
  { id: 'screening', name: 'فرز', color: '#2E90FA' },
  { id: 'interview', name: 'مقابلة', color: '#F79009' },
  { id: 'offer', name: 'عرض عمل', color: '#7A5AF8' },
  { id: 'hired', name: 'تم التعيين', color: '#12B76A' },
];

/* name, latin, job, dept, branch, shift, type, status, join, basic, gender */
const EMP_ROWS = [
  ['منة الله ياسر', 'menna.yasser', 'مديرة الموارد البشرية', 'hr', 'main', 'morning', 'full', 'active', '2019-03-04', 32000, 'f'],
  ['أحمد سيد عبد الله', 'ahmed.sayed', 'Senior Frontend Developer', 'dev', 'main', 'flex', 'full', 'active', '2020-08-16', 26000, 'm'],
  ['محمود حسن علي', 'mahmoud.hassan', 'Backend Developer', 'dev', 'main', 'morning', 'full', 'active', '2021-01-10', 22000, 'm'],
  ['مصطفى كمال', 'mostafa.kamal', 'UI/UX Designer', 'design', 'main', 'flex', 'full', 'active', '2021-06-01', 19000, 'm'],
  ['سارة أحمد فؤاد', 'sara.ahmed', 'HR Specialist', 'hr', 'main', 'morning', 'full', 'active', '2022-02-20', 14000, 'f'],
  ['كريم فؤاد', 'karim.fouad', 'Sales Executive', 'sales', 'giza', 'morning', 'full', 'active', '2022-04-11', 15000, 'm'],
  ['عمر خالد', 'omar.khaled', 'Accountant', 'finance', 'main', 'morning', 'full', 'active', '2020-11-02', 17000, 'm'],
  ['ياسمين عادل', 'yasmin.adel', 'Marketing Specialist', 'marketing', 'main', 'flex', 'full', 'active', '2023-01-15', 15000, 'f'],
  ['طارق منير', 'tarek.mounir', 'Operations Manager', 'ops', 'main', 'morning', 'full', 'active', '2019-09-08', 28000, 'm'],
  ['هشام صلاح', 'hisham.salah', 'Customer Support Agent', 'support', 'alex', 'evening', 'full', 'active', '2023-05-07', 11000, 'm'],
  ['دينا وليد', 'dina.walid', 'Payroll Specialist', 'hr', 'main', 'morning', 'full', 'active', '2021-10-19', 16000, 'f'],
  ['يوسف عمرو', 'youssef.amr', 'Product Manager', 'dev', 'main', 'flex', 'full', 'active', '2020-02-23', 30000, 'm'],
  ['نهى سمير', 'noha.samir', 'Recruiter', 'hr', 'main', 'morning', 'full', 'active', '2023-08-13', 13000, 'f'],
  ['زياد شريف', 'ziad.sherif', 'DevOps Engineer', 'dev', 'remote', 'flex', 'full', 'active', '2021-12-05', 27000, 'm'],
  ['مي عبد الرحمن', 'mai.abdelrahman', 'Graphic Designer', 'design', 'main', 'flex', 'part', 'active', '2023-03-27', 9000, 'f'],
  ['حسام الدين محمد', 'hossam.mohamed', 'Sales Manager', 'sales', 'main', 'morning', 'full', 'active', '2019-07-14', 24000, 'm'],
  ['رنا طارق', 'rana.tarek', 'Content Creator', 'marketing', 'remote', 'flex', 'full', 'active', '2026-02-09', 12000, 'f'],
  ['علياء محمود', 'alia.mahmoud', 'Finance Manager', 'finance', 'main', 'morning', 'full', 'active', '2018-05-21', 26000, 'f'],
  ['نورهان علاء', 'nourhan.alaa', 'Customer Support Agent', 'support', 'giza', 'evening', 'full', 'active', '2026-05-18', 10500, 'f'],
  ['شادي نبيل', 'shady.nabil', 'Operations Specialist', 'ops', 'alex', 'morning', 'full', 'active', '2022-09-18', 12000, 'm'],
  ['فاطمة الزهراء سامي', 'fatma.samy', 'Compliance Officer', 'finance', 'main', 'morning', 'full', 'active', '2021-04-06', 18000, 'f'],
  ['عمرو سامي', 'amr.samy', 'Mobile Developer', 'dev', 'main', 'morning', 'full', 'active', '2022-11-27', 24000, 'm'],
  ['سلمى أنور', 'salma.anwar', 'Talent Acquisition', 'hr', 'main', 'flex', 'full', 'onleave', '2026-09-07', 13000, 'f'],
  ['محمد إبراهيم', 'mohamed.ibrahim', 'QA Engineer', 'dev', 'giza', 'morning', 'full', 'active', '2021-08-30', 18000, 'm'],
  ['هبة الله سامي', 'heba.samy', 'Office Manager', 'ops', 'main', 'morning', 'full', 'active', '2020-10-12', 10000, 'f'],
  ['علي حسن', 'ali.hassan', 'Admin & Logistics', 'ops', 'main', 'morning', 'contract', 'active', '2023-11-01', 8000, 'm'],
  ['خالد عبد الرحمن', 'khaled.abdelrahman', 'المدير التنفيذي', 'management', 'main', 'morning', 'full', 'active', '2017-01-15', 60000, 'm'],
];

const MANAGERS = {
  hr: 'emp_1', dev: 'emp_12', design: 'emp_4', sales: 'emp_16', finance: 'emp_18',
  marketing: 'emp_8', support: 'emp_9', ops: 'emp_9',
};

function SEED() {
  const today = new Date();
  const ref = (() => { let d = new Date(today); while ([5, 6].includes(d.getDay())) d = addDays(d, -1); return d; })();
  const refISO = iso(ref);

  const employees = EMP_ROWS.map((r, i) => {
    const [name, latin, jobTitle, dept, branch, shift, type, status, join, basic, gender] = r;
    const n = i + 1;
    const id = 'emp_' + n;
    const phone = '01' + rnd(latin + 'ph', 0, 2) + rnd(latin + 'p', 10000000, 99999999);
    return {
      id,
      code: 'EMP-' + String(1000 + n),
      name, latin, jobTitle,
      deptId: dept, branchId: branch, shiftId: shift,
      type, status, joinDate: join,
      basic,
      allowances: {
        housing: Math.round(basic * 0.12 / 50) * 50,
        transport: type === 'remote' ? 0 : 800,
        food: 600,
        other: jobTitle.includes('Manager') || jobTitle.includes('Senior') ? 1000 : 0,
      },
      deductions: [],
      phone, email: latin + '@smarthr.co',
      nationalId: '2' + rnd(latin + 'nid', 80, 99) + rnd(latin + 'nid2', 10000000, 99999999) + rnd(latin + 'nid3', 100, 999),
      birthDate: `${rnd(latin + 'b', 1985, 2000)}-${pad(rnd(latin + 'bm', 1, 12))}-${pad(rnd(latin + 'bd', 1, 28))}`,
      gender, marital: hash(latin + 'm') > 0.55 ? 'متزوج' : 'أعزب',
      address: ['المعادي، القاهرة', 'الدقي، الجيزة', 'سموحة، الإسكندرية', 'مدينة نصر، القاهرة', '6 أكتوبر، الجيزة'][i % 5],
      emergency: { name: 'أسرة ' + name.split(' ')[0], phone: '01' + rnd(latin + 'em', 0, 2) + rnd(latin + 'em2', 10000000, 99999999), relation: i % 2 ? 'زوج/ة' : 'أخ/ت' },
      bank: { name: ['البنك الأهلي المصري', 'بنك مصر', 'بنك CIB', 'بنك QNB'][i % 4], iban: 'EG' + rnd(latin + 'ib', 10, 99) + ' 0019 0005 0000 0000 ' + String(1000 + i) },
      managerId: MANAGERS[dept] && MANAGERS[dept] !== id ? MANAGERS[dept] : null,
      lateRate: +(0.08 + hash(latin + 'lr') * 0.22).toFixed(2),
      otRate: +(0.06 + hash(latin + 'or') * 0.22).toFixed(2),
      leaveBalances: { annual: 21, sick: 14, casual: 7, unpaid: 0, maternity: 90 },
      docs: [
        { name: 'عقد العمل.pdf', date: join, size: '420 KB', type: 'contract' },
        { name: 'بطاقة الرقم القومي.jpg', date: join, size: '1.2 MB', type: 'id' },
        { name: 'شهادة المؤهل.pdf', date: join, size: '680 KB', type: 'cert' },
      ],
      createdAt: Date.now() - (30 - i) * 86400000,
    };
  });

  const byLatin = (l) => employees.find((e) => e.latin === l).id;
  BRANCHES[0].managerId = byLatin('tarek.mounir');
  BRANCHES[1].managerId = byLatin('hossam.mohamed');
  BRANCHES[2].managerId = byLatin('shady.nabil');
  BRANCHES[3].managerId = byLatin('ziad.sherif');

  const d = (offset) => iso(addDays(ref, offset));

  const leaves = [
    { id: 'lv_1', employeeId: byLatin('salma.anwar'), type: 'annual', from: d(-12), to: d(2), days: 13, reason: 'إجازة سنوية مع الأسرة', status: 'approved', createdAt: Date.now() - 15 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'lv_2', employeeId: byLatin('ahmed.sayed'), type: 'sick', from: d(-2), to: d(-1), days: 2, reason: 'نزلة برد وارتفاع في الحرارة', status: 'approved', createdAt: Date.now() - 3 * 864e5, decidedBy: 'سارة أحمد فؤاد' },
    { id: 'lv_3', employeeId: byLatin('mai.abdelrahman'), type: 'annual', from: d(3), to: d(5), days: 3, reason: 'سفر قصير', status: 'pending', createdAt: Date.now() - 2 * 864e5 },
    { id: 'lv_4', employeeId: byLatin('karim.fouad'), type: 'casual', from: d(1), to: d(1), days: 1, reason: 'ظرف عائلي', status: 'pending', createdAt: Date.now() - 8 * 36e5 },
    { id: 'lv_5', employeeId: byLatin('nourhan.alaa'), type: 'annual', from: d(-20), to: d(-16), days: 5, reason: 'إجازة سنوية', status: 'approved', createdAt: Date.now() - 22 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'lv_6', employeeId: byLatin('mohamed.ibrahim'), type: 'unpaid', from: d(6), to: d(8), days: 3, reason: 'أسباب شخصية', status: 'rejected', createdAt: Date.now() - 4 * 864e5 },
    { id: 'lv_7', employeeId: byLatin('rana.tarek'), type: 'annual', from: d(0), to: d(0), days: 1, reason: 'إنهاء إجراءات شخصية', status: 'approved', createdAt: Date.now() - 26 * 36e5, decidedBy: 'سارة أحمد فؤاد' },
    { id: 'lv_8', employeeId: byLatin('amr.samy'), type: 'sick', from: d(4), to: d(4), days: 1, reason: 'موعد طبي', status: 'pending', createdAt: Date.now() - 5 * 36e5 },
  ];

  const requests = [
    { id: 'rq_1', employeeId: byLatin('mostafa.kamal'), type: 'permission', title: 'إذن خروج ساعتين', from: d(0), detail: 'مراجعة طبية الساعة 4 العصر', status: 'pending', createdAt: Date.now() - 2 * 36e5, amount: null },
    { id: 'rq_2', employeeId: byLatin('hisham.salah'), type: 'loan', title: 'سلفة 8,000 ج.م', from: d(-1), detail: 'تُسدد على 4 أقساط شهرية', status: 'pending', createdAt: Date.now() - 20 * 36e5, amount: 8000 },
    { id: 'rq_3', employeeId: byLatin('mai.abdelrahman'), type: 'advance', title: 'سحب من الراتب 3,000 ج.م', from: d(-1), detail: 'سحب مبكر من راتب الشهر', status: 'pending', createdAt: Date.now() - 9 * 36e5, amount: 3000 },
    { id: 'rq_4', employeeId: byLatin('ziad.sherif'), type: 'letter', title: 'خطاب تعريف بالراتب', from: d(-2), detail: 'مطلوب للسفارة', status: 'approved', createdAt: Date.now() - 3 * 864e5, amount: null, decidedBy: 'سارة أحمد فؤاد' },
    { id: 'rq_5', employeeId: byLatin('karim.fouad'), type: 'trip', title: 'مهمة عمل - الإسكندرية', from: d(2), detail: 'زيارة عميل لمدة يومين', status: 'pending', createdAt: Date.now() - 30 * 36e5, amount: null },
    { id: 'rq_6', employeeId: byLatin('sara.ahmed'), type: 'permission', title: 'إذن تأخير صباحي', from: d(-3), detail: 'ظرف عائلي', status: 'approved', createdAt: Date.now() - 4 * 864e5, amount: null, decidedBy: 'منة الله ياسر' },
    { id: 'rq_7', employeeId: byLatin('omar.khaled'), type: 'advance', title: 'سحب من الراتب 5,000 ج.م', from: d(-6), detail: 'مصاريف دراسية', status: 'approved', createdAt: Date.now() - 7 * 864e5, amount: 5000, decidedBy: 'علياء محمود' },
    { id: 'rq_8', employeeId: byLatin('noha.samir'), type: 'letter', title: 'خطاب خبرة', from: d(-4), detail: 'مطلوب لجهة خارجية', status: 'rejected', createdAt: Date.now() - 5 * 864e5 },
    { id: 'rq_9', employeeId: byLatin('shady.nabil'), type: 'loan', title: 'سلفة 5,000 ج.م', from: d(-9), detail: 'سداد على 5 أقساط', status: 'approved', createdAt: Date.now() - 10 * 864e5, amount: 5000, decidedBy: 'منة الله ياسر' },
    { id: 'rq_10', employeeId: byLatin('yasmin.adel'), type: 'permission', title: 'إذن خروج 3 ساعات', from: d(1), detail: 'إنهاء إجراءات بنكية', status: 'pending', createdAt: Date.now() - 50 * 6e4, amount: null },
  ];

  const overtime = [
    { id: 'ot_1', employeeId: byLatin('ziad.sherif'), date: d(-1), hours: 3, rate: 1.5, reason: 'إطلاق نسخة الإنتاج', status: 'pending', createdAt: Date.now() - 20 * 36e5 },
    { id: 'ot_2', employeeId: byLatin('amr.samy'), date: d(-2), hours: 2, rate: 1.5, reason: 'مراجعة إصدار التطبيق', status: 'approved', createdAt: Date.now() - 2 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'ot_3', employeeId: byLatin('hisham.salah'), date: d(-1), hours: 4, rate: 1.5, reason: 'تغطية وردية مسائية', status: 'pending', createdAt: Date.now() - 18 * 36e5 },
    { id: 'ot_4', employeeId: byLatin('mohamed.ibrahim'), date: d(-3), hours: 2.5, rate: 1.5, reason: 'اختبارات تسليم', status: 'approved', createdAt: Date.now() - 3 * 864e5, decidedBy: 'منة الله ياسر' },
    { id: 'ot_5', employeeId: byLatin('rana.tarek'), date: d(-4), hours: 1.5, rate: 1.5, reason: 'حملة تسويقية', status: 'rejected', createdAt: Date.now() - 4 * 864e5 },
    { id: 'ot_6', employeeId: byLatin('shady.nabil'), date: d(-2), hours: 2, rate: 1.75, reason: 'جرد مخزون', status: 'approved', createdAt: Date.now() - 2 * 864e5, decidedBy: 'طارق منير' },
    { id: 'ot_7', employeeId: byLatin('mostafa.kamal'), date: d(0), hours: 3, rate: 1.5, reason: 'تسليم تصميم حملة', status: 'pending', createdAt: Date.now() - 3 * 36e5 },
  ];

  const jobs = [
    { id: 'job_1', title: 'Senior Backend Engineer', deptId: 'dev', branchId: 'main', type: 'full', status: 'open', openings: 2, applicants: 34, createdAt: d(-24), desc: 'خبرة 5+ سنوات في Node.js وقواعد البيانات.' },
    { id: 'job_2', title: 'Product Designer', deptId: 'design', branchId: 'main', type: 'full', status: 'open', openings: 1, applicants: 21, createdAt: d(-16), desc: 'تصميم تجارب استخدام لمنتجات SaaS.' },
    { id: 'job_3', title: 'Payroll Specialist', deptId: 'hr', branchId: 'main', type: 'full', status: 'open', openings: 1, applicants: 12, createdAt: d(-9), desc: 'خبرة في حساب المرتبات والتأمينات.' },
    { id: 'job_4', title: 'Sales Executive - Alexandria', deptId: 'sales', branchId: 'alex', type: 'full', status: 'open', openings: 3, applicants: 18, createdAt: d(-5), desc: 'استهداف عملاء الشركات بفرع الإسكندرية.' },
    { id: 'job_5', title: 'Customer Support (Night)', deptId: 'support', branchId: 'remote', type: 'part', status: 'closed', openings: 1, applicants: 27, createdAt: d(-40), desc: 'تغطية وردية ليلية للدعم الفني.' },
  ];

  const candNames = ['يوسف الشريف', 'نادية فتحي', 'أيمن رشاد', 'هند مصطفى', 'خالد عبد العزيز', 'ريم صبري', 'مروان عادل', 'جنى حسام', 'أمير طلعت', 'لمياء إبراهيم', 'سيف الدين', 'دعاء محمد'];
  const candidates = candNames.map((name, i) => ({
    id: 'cand_' + (i + 1),
    name,
    jobId: jobs[i % 4].id,
    stage: ['applied', 'screening', 'interview', 'interview', 'offer', 'hired', 'applied', 'screening', 'interview', 'offer', 'applied', 'screening'][i],
    email: name.split(' ')[0].toLowerCase().replace(/[^\w]/, '') + '_' + (i + 1) + '@mail.com',
    phone: '01' + rnd(name, 0, 2) + rnd(name + 'p', 10000000, 99999999),
    exp: 2 + (i % 8),
    rating: 3 + (i % 3),
    appliedAt: Date.now() - (i + 1) * 2 * 864e5,
    note: ['خبرة قوية في المجال', 'سيرة ذاتية مناسبة', 'انطباع جيد في الفرز', 'مقابلة فنية قوية'][i % 4],
  }));

  const reviews = employees.slice(0, 14).map((e, i) => ({
    id: 'rv_' + (i + 1),
    employeeId: e.id,
    cycle: 'Q4 2026',
    rating: +(3.2 + hash(e.id + 'rv') * 1.6).toFixed(1),
    goals: [
      { title: 'تحقيق أهداف الأداء الربعية', progress: rnd(e.id + 'g1', 45, 100) },
      { title: 'تطوير المهارات المهنية', progress: rnd(e.id + 'g2', 35, 100) },
      { title: 'الالتزام بمواعيد التسليم', progress: rnd(e.id + 'g3', 55, 100) },
    ],
    status: i < 6 ? 'closed' : 'inprogress',
    reviewer: 'منة الله ياسر',
    date: d(-(i + 2) * 3),
  }));

  const holidays = [
    { date: '2026-01-07', name: 'عيد الميلاد المجيد' },
    { date: '2026-01-25', name: 'عيد الشرطة' },
    { date: '2026-03-20', name: 'عيد الأم' },
    { date: '2026-04-25', name: 'عيد تحرير سيناء' },
    { date: '2026-05-01', name: 'عيد العمال' },
    { date: '2026-06-30', name: 'ثورة 30 يونيو' },
    { date: '2026-07-23', name: 'عيد الثورة' },
    { date: '2026-10-06', name: 'عيد القوات المسلحة' },
    { date: '2026-12-25', name: 'إجازة نهاية العام' },
    { date: '2027-01-01', name: 'رأس السنة الميلادية' },
  ];

  const notifications = [
    { id: 'n_1', title: 'طلب إجازة جديد من مي عبد الرحمن', body: '3 أيام إجازة سنوية بانتظار موافقتك', icon: 'plane', color: '#2E90FA', ts: Date.now() - 12 * 6e4, read: false, to: '#/leaves' },
    { id: 'n_2', title: 'طلب سلفة من هشام صلاح', body: 'سلفة بقيمة 8,000 ج.م على 4 أقساط', icon: 'wallet', color: '#7A5AF8', ts: Date.now() - 46 * 6e4, read: false, to: '#/requests' },
    { id: 'n_3', title: 'ساعة إضافية بانتظار الاعتماد', body: 'زياد شريف — 3 ساعات أمس', icon: 'timer', color: '#F79009', ts: Date.now() - 2 * 36e5, read: false, to: '#/attendance' },
    { id: 'n_4', title: 'تم صرف مرتبات نوفمبر', body: '26 موظف · إجمالي 612,400 ج.م', icon: 'card', color: '#12B76A', ts: Date.now() - 26 * 36e5, read: true, to: '#/payroll' },
    { id: 'n_5', title: '3 موظفين متأخرين اليوم', body: 'راجع سجل الحضور والانصراف', icon: 'clock', color: '#F04438', ts: Date.now() - 5 * 36e5, read: true, to: '#/attendance' },
    { id: 'n_6', title: 'تذكير: تقفيل الرواتب', body: 'آخر موعد لتعديلات الشهر 28 ديسمبر', icon: 'info', color: '#667085', ts: Date.now() - 2 * 864e5, read: true, to: '#/payroll' },
  ];

  const assets = [
    { id: 'asset_1', name: 'لابتوب MacBook Pro 14"', type: 'laptop', serial: 'MBP-2024-0417', employeeId: byLatin('ahmed.sayed'), assigned: d(-220), status: 'assigned', condition: 'ممتاز', value: 92000 },
    { id: 'asset_2', name: 'لابتوب Dell XPS 15', type: 'laptop', serial: 'DLL-2023-1180', employeeId: byLatin('mahmoud.hassan'), assigned: d(-160), status: 'assigned', condition: 'جيد', value: 58000 },
    { id: 'asset_3', name: 'شاشة LG UltraWide 34"', type: 'monitor', serial: 'LG-34W-0109', employeeId: byLatin('mostafa.kamal'), assigned: d(-90), status: 'assigned', condition: 'جيد', value: 21000 },
    { id: 'asset_4', name: 'آيفون 15 — خط عمل', type: 'phone', serial: 'IPH-15-2231', employeeId: byLatin('karim.fouad'), assigned: d(-140), status: 'assigned', condition: 'ممتاز', value: 65000 },
    { id: 'asset_5', name: 'لابتوب Lenovo ThinkPad', type: 'laptop', serial: 'LNV-T14-0092', employeeId: null, assigned: null, status: 'available', condition: 'ممتاز', value: 34000 },
    { id: 'asset_6', name: 'كرسي مكتبي طبي', type: 'furniture', serial: 'CHR-ERG-3310', employeeId: byLatin('sara.ahmed'), assigned: d(-300), status: 'assigned', condition: 'جيد', value: 8500 },
    { id: 'asset_7', name: 'ماوس ولوحة مفاتيح لاسلكية', type: 'accessory', serial: 'KB-MX-7781', employeeId: byLatin('youssef.amr'), assigned: d(-70), status: 'assigned', condition: 'جيد', value: 3200 },
    { id: 'asset_8', name: 'شاشة Samsung 27"', type: 'monitor', serial: 'SM-27-4402', employeeId: null, assigned: null, status: 'maintenance', condition: 'يحتاج صيانة', value: 9000 },
    { id: 'asset_9', name: 'لابتوب HP EliteBook', type: 'laptop', serial: 'HP-EB-5501', employeeId: byLatin('dina.walid'), assigned: d(-200), status: 'assigned', condition: 'جيد', value: 46000 },
    { id: 'asset_10', name: 'جهاز iPad Pro 11"', type: 'tablet', serial: 'IPD-11-3320', employeeId: byLatin('mai.abdelrahman'), assigned: d(-60), status: 'assigned', condition: 'ممتاز', value: 43000 },
  ];

  const trainings = [
    { id: 'tr_1', title: 'أساسيات إدارة الوقت والإنتاجية', provider: 'TechNova Academy', mode: 'online', deptId: 'all', start: d(4), end: d(6), hours: 6, seats: 40, enrolled: [byLatin('ahmed.sayed'), byLatin('sara.ahmed'), byLatin('mai.abdelrahman'), byLatin('rana.tarek')], status: 'upcoming' },
    { id: 'tr_2', title: 'أمن المعلومات وحماية البيانات', provider: 'IT Security Team', mode: 'online', deptId: 'dev', start: d(1), end: d(2), hours: 4, seats: 25, enrolled: [byLatin('mahmoud.hassan'), byLatin('ziad.sherif'), byLatin('amr.samy'), byLatin('mohamed.ibrahim')], status: 'ongoing' },
    { id: 'tr_3', title: 'مهارات القيادة وإدارة الفرق', provider: 'منصة إدراك', mode: 'onsite', deptId: 'all', start: d(-20), end: d(-18), hours: 12, seats: 20, enrolled: [byLatin('tarek.mounir'), byLatin('hossam.mohamed'), byLatin('alia.mahmoud'), byLatin('menna.yasser')], status: 'completed' },
    { id: 'tr_4', title: 'خدمة العملاء الاحترافية', provider: 'CX Academy', mode: 'online', deptId: 'support', start: d(9), end: d(10), hours: 5, seats: 30, enrolled: [byLatin('hisham.salah'), byLatin('nourhan.alaa')], status: 'upcoming' },
    { id: 'tr_5', title: 'أساسيات المحاسبة الضريبية', provider: 'نقابة التجاريين', mode: 'onsite', deptId: 'finance', start: d(-5), end: d(-3), hours: 8, seats: 15, enrolled: [byLatin('omar.khaled'), byLatin('fatma.samy'), byLatin('alia.mahmoud')], status: 'completed' },
  ];

  const policies = {
    workDays: [0, 1, 2, 3, 4],
    workStart: '09:00',
    workEnd: '17:00',
    graceMinutes: 10,
    overtimeRate: 1.5,
    nightOvertimeRate: 1.75,
    insuranceEmployee: 11,
    insuranceEmployer: 18.75,
    annualLeaveDays: 21,
    sickLeaveDays: 14,
    maxLoanPercent: 30,
    gpsRequired: true,
    selfieRequired: false,
    geofenceRadius: 300,
    approvalLevels: 1,
  };

  const accounts = [
    { id: 'usr_khaled', name: 'خالد عبد الرحمن', email: 'manager@smarthr.co', employeeId: byLatin('khaled.abdelrahman'), role: 'manager', demoPass: 'demo1234', createdAt: Date.now() - 300 * 864e5 },
    { id: 'usr_menna', name: 'منة الله ياسر', email: 'menna@smarthr.co', employeeId: byLatin('menna.yasser'), role: 'hr', demoPass: 'demo1234', createdAt: Date.now() - 210 * 864e5 },
    { id: 'usr_sara', name: 'سارة أحمد فؤاد', email: 'sara.ahmed@smarthr.co', employeeId: byLatin('sara.ahmed'), role: 'hr', demoPass: 'demo1234', createdAt: Date.now() - 120 * 864e5 },
    { id: 'usr_ahmed', name: 'أحمد سيد عبد الله', email: 'ahmed.sayed@smarthr.co', employeeId: byLatin('ahmed.sayed'), role: 'employee', demoPass: 'demo1234', createdAt: Date.now() - 90 * 864e5 },
  ];

  return {
    version: 4,
    company: {
      name: 'TechNova', brand: 'SmartHR', legal: 'TechNova Technology LLC',
      taxId: '512-884-993', address: 'برج النيل، شارع 90، المعادي، القاهرة',
      phone: '02 2525 8080', email: 'hr@smarthr.co', website: 'smarthr.co',
      currency: 'EGP', fiscalStart: 1,
    },
    branches: BRANCHES,
    departments: DEPARTMENTS,
    shifts: SHIFTS,
    employees,
    accounts,
    leaves,
    requests,
    overtime,
    jobs,
    candidates,
    reviews,
    assets,
    trainings,
    holidays,
    notifications,
    policies,
    attendanceOverrides: {},
    schedule: {},
    payrollRuns: {},
    leaveTypes: LEAVE_TYPES,
    requestTypes: REQUEST_TYPES,
    candStages: CAND_STAGES,
    refDay: refISO,
    session: { loginAt: Date.now(), employeeId: 'emp_1', name: 'منة الله ياسر', role: 'HR Manager' },
  };
}
