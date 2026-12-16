/* ==========================================================================
   SmartHR — Accounts, password hashing and session (demo-grade auth)
   --------------------------------------------------------------------------
   NOTE: This is a client-side demo. Even though passwords are salted and
   SHA-256 hashed, a production system must authenticate on a server and
   never ship the account list (or hashes) to the browser.
   ========================================================================== */
'use strict';

const SESSION_KEY = 'smarthr.session.v1';

const Auth = {
  _material(pass, email) {
    return 'smarthr::' + String(email || '').trim().toLowerCase() + '|' + String(pass == null ? '' : pass);
  },

  /** Salted SHA-256 (Web Crypto). Falls back to FNV-1a outside secure contexts. */
  async hash(pass, email) {
    const text = this._material(pass, email);
    try {
      if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fall through */ }
    let h1 = 2166136261, h2 = 5381;
    for (let i = 0; i < text.length; i++) {
      h1 ^= text.charCodeAt(i); h1 = Math.imul(h1, 16777619);
      h2 = Math.imul(h2, 33) ^ text.charCodeAt(i);
    }
    return 'fnv' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  },

  accounts() {
    if (!DB.data.accounts) DB.data.accounts = [];
    return DB.data.accounts;
  },

  byEmail(email) {
    const key = String(email || '').trim().toLowerCase();
    if (!key) return null;
    return this.accounts().find((a) => String(a.email || '').toLowerCase() === key) || null;
  },

  /** Verify credentials. Returns { account } or { error: 'notfound'|'badpass'|'disabled' }. */
  async verify(email, pass) {
    const acc = this.byEmail(email);
    if (!acc) return { error: 'notfound' };
    if (acc.disabled) return { error: 'disabled' };
    if (acc.passHash) {
      const h = await this.hash(pass, acc.email);
      if (h !== acc.passHash) return { error: 'badpass' };
    } else if (acc.demoPass && String(pass) === acc.demoPass) {
      // Upgrade a seeded demo account to a stored hash on first successful login.
      acc.passHash = await this.hash(pass, acc.email);
      delete acc.demoPass;
      acc.lastLogin = Date.now();
      DB.save();
      return { account: acc };
    } else {
      return { error: 'badpass' };
    }
    acc.lastLogin = Date.now();
    DB.save();
    return { account: acc };
  },

  /* ------------------------------- session ------------------------------- */
  current() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
    if (!s) return null;
    // The account may have been removed or its employee profile deleted.
    const acc = this.byEmail(s.email);
    if (!acc || (acc.employeeId && !HR.emp(acc.employeeId))) {
      this.signOut();
      return null;
    }
    // Keep the cached session in sync with the linked profile and its role.
    if (acc.employeeId) {
      const emp = HR.emp(acc.employeeId);
      const role = acc.role || s.role;
      const name = (emp && emp.name) || acc.name || s.name;
      if (s.employeeId !== acc.employeeId || s.role !== role || s.name !== name) {
        s = { ...s, employeeId: acc.employeeId, role, name };
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
      }
    }
    return s;
  },
  employee() {
    const s = this.current();
    return s && s.employeeId ? HR.emp(s.employeeId) : null;
  },
  /** HR staff only (approvals and employee administration). */
  isHr() { const s = this.current(); return !!s && s.role === 'hr'; },
  /** The company manager has the same full access as HR. */
  isManager() { const s = this.current(); return !!s && s.role === 'manager'; },
  /** True for the two privileged roles: company manager and HR staff. */
  canManage() {
    const s = this.current();
    return !!s && (s.role === 'hr' || s.role === 'manager');
  },
  signIn(acc) {
    const emp = HR.emp(acc.employeeId);
    const session = {
      email: acc.email,
      employeeId: acc.employeeId || null,
      role: acc.role || 'employee',
      name: (emp && emp.name) || acc.name || acc.email,
      at: Date.now(),
    };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) {}
    return session;
  },
  signOut() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  },

  async setPassword(email, pass) {
    const acc = this.byEmail(email);
    if (!acc) return { error: 'notfound' };
    acc.passHash = await this.hash(pass, acc.email);
    delete acc.demoPass;
    acc.updatedAt = Date.now();
    DB.save();
    return { account: acc };
  },

  /* ------------------------------ register ------------------------------- */
  _nextCode() {
    let max = 1000;
    DB.data.employees.forEach((e) => {
      const n = parseInt(String(e.code || '').replace(/\D/g, ''), 10);
      if (n > max) max = n;
    });
    return 'EMP-' + (max + 1);
  },

  _newEmployee({ name, email, deptId, jobTitle, code }) {
    const tpl = DB.data.employees.find((e) => e.id === 'emp_1') || DB.data.employees[0];
    const emp = JSON.parse(JSON.stringify(tpl || {}));
    const latin = String(email.split('@')[0] || '').replace(/[^a-z0-9.]/gi, '').toLowerCase() || 'new.employee';
    Object.assign(emp, {
      id: uid('emp'),
      code: code || this._nextCode(),
      name,
      latin,
      email: email.toLowerCase(),
      jobTitle: jobTitle || (I18n.isEn() ? 'Employee' : 'موظف'),
      deptId: deptId || 'ops',
      branchId: 'main',
      shiftId: 'morning',
      type: 'full',
      status: 'active',
      joinDate: todayISO(),
      basic: 10000,
      allowances: { housing: 1200, transport: 800, food: 600, other: 0 },
      deductions: [],
      phone: '—',
      nationalId: '2' + String(Date.now()).slice(-13) + '01',
      birthDate: '1998-01-01',
      gender: 'm',
      marital: 'أعزب',
      address: 'القاهرة',
      emergency: { name: '—', phone: '—', relation: '—' },
      bank: { name: '—', iban: '—' },
      managerId: null,
      leaveBalances: { annual: 21, sick: 14, casual: 7, unpaid: 0, maternity: 90 },
      docs: [],
      createdAt: Date.now(),
    });
    DB.data.employees.push(emp);
    return emp;
  },

  /** Create an account. Returns { account } or { error: 'exists'|'linked'|'nouser'|'disabled' }. */
  async create({ name, email, password, code, deptId, jobTitle, role }) {
    const mail = String(email || '').trim().toLowerCase();
    if (this.byEmail(mail)) return { error: 'exists' };

    const norm = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const cleanCode = String(code || '').trim().toLowerCase();
    const typedCode = String(code || '').trim().toUpperCase();
    let emp = null;
    let created = false;
    if (cleanCode) {
      emp = DB.data.employees.find((e) =>
        String(e.code || '').toLowerCase() === cleanCode ||
        String(e.email || '').toLowerCase() === mail ||
        String(e.email || '').toLowerCase() === cleanCode);
      // Unknown code → treat it as the code of a brand-new employee profile.
      if (!emp) {
        if (DB.data.employees.some((e) => String(e.code || '').toUpperCase() === typedCode)) return { error: 'nouser' };
        emp = this._newEmployee({
          name, email: mail, code: typedCode,
          deptId: role === 'hr' ? 'hr' : deptId, jobTitle,
        });
        created = true;
      }
    } else {
      emp = DB.data.employees.find((e) => String(e.email || '').toLowerCase() === mail) || null;
    }
    if (emp && !created) {
      // Never attach a new account to someone else's profile: the entered name
      // or the employee's own email must match the record.
      const nameOk = norm(emp.name) === norm(name) || norm(emp.latin) === norm(name);
      const mailOk = String(emp.email || '').toLowerCase() === mail;
      if (!nameOk && !mailOk) return { error: 'mismatch', employeeName: emp.name, employeeCode: emp.code };
    }
    if (emp && this.accounts().some((a) => a.employeeId === emp.id)) return { error: 'linked' };
    if (emp && emp.status === 'inactive') return { error: 'disabled' };

    if (!emp) emp = this._newEmployee({ name, email: mail, deptId: role === 'hr' ? 'hr' : deptId, jobTitle });
    if (role === 'hr') { emp.jobTitle = jobTitle || emp.jobTitle || 'HR Specialist'; }

    const acc = {
      id: uid('usr'),
      name: emp.name,
      email: mail,
      employeeId: emp.id,
      role: role === 'hr' ? 'hr' : 'employee',
      passHash: await this.hash(password, mail),
      createdAt: Date.now(),
    };
    this.accounts().push(acc);
    DB.save();
    return { account: acc };
  },
};
