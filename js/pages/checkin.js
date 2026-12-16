/* ==========================================================================
   SmartHR — GPS & face-ID self check-in (demo flows)
   --------------------------------------------------------------------------
   GPS uses the browser Geolocation API and the branch coordinates stored in
   the dataset; the allowed radius comes from policies.geofenceRadius.
   Face verification uses the camera for a live preview and then SIMULATES
   the match (no image is stored, nothing is uploaded). Both flows write a
   real attendance record (attendanceOverrides) marked with its method.
   ========================================================================== */
'use strict';

let faceStream = null;
let faceTimers = [];
let faceScanning = false;

/* -------------------------------- helpers -------------------------------- */
function checkinStage(empId) {
  const rec = HR.attendanceFor(empId, todayISO());
  if (rec.in == null) return 'in';
  if (rec.out == null) return 'out';
  return 'done';
}

function checkinMeta(empId) {
  const stage = checkinStage(empId);
  return {
    stage,
    action: stage === 'in' ? L('تسجيل حضور', 'Clock in') : stage === 'out' ? L('تسجيل انصراف', 'Clock out') : L('مكتمل', 'Complete'),
  };
}

function defaultCheckinEmployee() {
  const me = Auth.employee();
  if (me && me.status !== 'inactive') return me.id;
  const list = HR.activeEmployees();
  return list.length ? list[0].id : null;
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function fmtDistance(m) {
  if (m == null || !isFinite(m)) return '—';
  return m < 1000 ? `${Math.round(m)} ${L('متر', 'm')}` : `${(m / 1000).toFixed(2)} ${L('كم', 'km')}`;
}

function recordCheckin(empId, method, meta) {
  const today = todayISO();
  const rec = HR.attendanceFor(empId, today);
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const emp = HR.emp(empId);
  const shift = HR.shift(emp.shiftId) || { start: '09:00' };
  const stamp = now.toISOString();
  if (rec.in == null) {
    const late = Math.max(0, mins - timeToMin(shift.start));
    HR.setAttendance(empId, today, {
      status: late > 0 ? 'late' : 'present',
      in: mins, out: null, late, ot: 0, minutes: 0,
      method, checkin: meta, checkinAt: stamp,
    });
    return 'in';
  }
  HR.setAttendance(empId, today, {
    out: mins,
    minutes: Math.max(0, mins - rec.in),
    method: rec.method || method,
    checkoutMethod: method,
    checkout: meta,
    checkoutAt: stamp,
  });
  return 'out';
}

function employeeField(emps, selected) {
  if (!Auth.canManage() && Auth.employee() && emps.some((e) => e.id === Auth.employee().id)) {
    const me = Auth.employee();
    return `<div class="field full"><label>${L('الموظف', 'Employee')}</label>
      <div class="input" style="display:flex;align-items:center;gap:8px;background:var(--card-2)">${avatar(me.name, 26)} <strong class="small">${esc(me.name)}</strong><span class="tiny muted">${esc(me.code)}</span></div></div>`;
  }
  return `<div class="field full"><label>${L('الموظف', 'Employee')}</label><select class="select" name="empId" id="ck-emp">
    ${emps.map((x) => `<option value="${x.id}" ${x.id === selected ? 'selected' : ''}>${esc(x.name)} — ${esc(x.code)}</option>`).join('')}
  </select></div>`;
}

function empIdFrom(root) {
  const sel = root.querySelector('#ck-emp');
  return sel ? sel.value : defaultCheckinEmployee();
}

/* ---------------------------------- GPS ---------------------------------- */
function openCheckinGPS(empId) {
  const me = Auth.employee();
  const canManage = Auth.canManage();
  if (!canManage) empId = me ? me.id : null;
  const emps = canManage ? HR.activeEmployees() : [me].filter(Boolean);
  const selected = empId || defaultCheckinEmployee();
  if (!selected) { toast(L('لا يوجد موظفون نشطون', 'No active employees'), 'error'); return; }
  const radius = Number(DB.data.policies.geofenceRadius) || 300;
  let locked = null;

  openModal({
    title: L('تسجيل الحضور بالـ GPS', 'GPS clock-in'),
    sub: L('يتم التحقق من موقعك مقابل نطاق الفرع قبل تسجيل الحضور', 'Your location is checked against the branch geofence before clocking in'),
    body: `
      <form class="form-grid" id="gps-form">${employeeField(emps, selected)}</form>
      <div class="gps-panel" id="gps-panel">
        <div class="gps-icon">${icon('pin')}</div>
        <div>
          <strong class="small">${L('لم يتم تحديد الموقع بعد', 'Location not detected yet')}</strong>
          <div class="tiny muted">${L(`النطاق المسموح ${radius} متر حول مقر الموظف`, `Allowed radius is ${radius} m around the employee's branch`)}</div>
        </div>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn-soft" id="gps-locate" type="button">${icon('target')} ${L('تحديد موقعي', 'Detect my location')}</button>
        <button class="btn btn-ghost" id="gps-sim" type="button">${icon('sparkles')} ${L('محاكاة موقع الفرع', 'Simulate branch location')}</button>
      </div>
      <div class="ck-note">${icon('info')} <span>${L('التجربة تحتاج إذن الموقع من المتصفح. زر «محاكاة» مفيد لتجربة النظام بدون التواجد في الفرع.', 'The browser will ask for location permission. Use “Simulate” to try the flow without being at the branch.')}</span></div>`,
    size: 'narrow',
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn btn-primary" id="gps-confirm" disabled>${L('تأكيد الحضور', 'Confirm')}</button>`,
    onMount: (root) => {
      const panel = root.querySelector('#gps-panel');
      const confirm = root.querySelector('#gps-confirm');
      const selectedEmp = () => HR.emp(empIdFrom(root));

      const paint = (tone, title, lines) => {
        panel.className = 'gps-panel ' + tone;
        panel.innerHTML = `<div class="gps-icon">${icon(tone === 'ok' ? 'check' : tone === 'bad' ? 'alert' : 'pin')}</div>
          <div><strong class="small">${title}</strong>${lines.map((x) => `<div class="tiny muted">${x}</div>`).join('')}</div>`;
      };

      const syncLabel = () => {
        const emp = selectedEmp();
        if (!emp) return;
        const stage = checkinStage(emp.id);
        confirm.disabled = locked == null || stage === 'done';
        confirm.textContent = stage === 'done' ? L('مكتمل اليوم', 'Already complete today')
          : stage === 'out' ? L('تأكيد الانصراف', 'Confirm clock-out') : L('تأكيد الحضور', 'Confirm clock-in');
      };

      const verify = (lat, lng, accuracy, simulated) => {
        const emp = selectedEmp();
        const branch = DB.data.branches.find((b) => b.id === emp.branchId);
        const stage = checkinStage(emp.id);
        if (stage === 'done') {
          paint('bad', L('تم تسجيل الحضور والانصراف اليوم', 'Attendance already completed today'), [L('لا يمكن تسجيل حركة جديدة اليوم لهذا الموظف', 'No new punch is allowed for this employee today')]);
          locked = null; syncLabel(); return;
        }
        if (!branch || branch.lat == null) {
          paint('ok', L('فرع الموظف بدون نطاق GPS', 'Employee branch has no GPS geofence'),
            [L('الدوام عن بُعد — سيتم تسجيل الحضور بدون فحص الموقع', 'Remote work — attendance is recorded without a location check')]);
          locked = { lat, lng, accuracy, branchId: branch ? branch.id : null, distance: null, simulated };
          syncLabel(); return;
        }
        if (!DB.data.policies.gpsRequired) {
          paint('ok', L('سياسة الـ GPS غير مفعّلة', 'GPS policy is turned off'),
            [L('سيتم تسجيل الحضور بدون فحص نطاق الفرع', 'Attendance will be recorded without a geofence check')]);
          locked = { lat, lng, accuracy, branchId: branch.id, distance: null, simulated };
          syncLabel(); return;
        }
        const dist = haversine(lat, lng, branch.lat, branch.lng);
        const ok = dist <= radius;
        paint(ok ? 'ok' : 'bad',
          ok ? L('أنت داخل نطاق الفرع ✓', 'You are inside the branch geofence ✓') : L('أنت خارج نطاق الفرع', 'You are outside the branch geofence'),
          [
            `${L('الفرع', 'Branch')}: ${esc(HR.branchName(branch.id))} · ${L('المسافة', 'Distance')}: <strong>${fmtDistance(dist)}</strong>`,
            `${L('إحداثياتك', 'Your coordinates')}: ${lat.toFixed(5)}, ${lng.toFixed(5)} · ±${Math.round(accuracy || 0)} ${L('متر', 'm')}`,
            simulated ? L('محاكاة تجريبية لموقع الفرع', 'Simulated branch position') : L(`النطاق المسموح ${radius} متر`, `Allowed radius ${radius} m`),
          ]);
        locked = ok ? { lat, lng, accuracy, branchId: branch.id, distance: Math.round(dist), simulated } : null;
        syncLabel();
      };

      root.querySelector('#gps-locate').onclick = () => {
        if (!navigator.geolocation) {
          paint('bad', L('المتصفح لا يدعم تحديد الموقع', 'Geolocation is not supported by this browser'),
            [L('استخدم زر المحاكاة لتجربة التسجيل', 'Use the simulate button to try the flow')]);
          return;
        }
        paint('idle', L('جارٍ تحديد موقعك…', 'Detecting your location…'), [L('وافق على طلب إذن الموقع من المتصفح', 'Approve the browser location permission')]);
        confirm.disabled = true;
        navigator.geolocation.getCurrentPosition(
          (pos) => verify(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, false),
          (err) => {
            const denied = err && err.code === 1;
            paint('bad', denied ? L('تم رفض إذن الموقع', 'Location permission denied') : L('تعذّر تحديد الموقع', 'Could not detect your location'),
              [denied ? L('اسمح بالوصول للموقع من إعدادات المتصفح ثم أعد المحاولة', 'Allow location access in the browser settings and try again')
                : L('جرّب مرة أخرى أو استخدم زر المحاكاة', 'Try again or use the simulate button')]);
            confirm.disabled = true;
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
        );
      };

      root.querySelector('#gps-sim').onclick = () => {
        const emp = selectedEmp();
        const branch = DB.data.branches.find((b) => b.id === emp.branchId && b.lat != null) || DB.data.branches.find((b) => b.lat != null);
        if (!branch) { toast(L('لا يوجد فرع بإحداثيات', 'No branch with coordinates'), 'error'); return; }
        const jitter = (Math.random() - 0.5) * 0.0002;
        verify(branch.lat + jitter, branch.lng + jitter, 12, true);
      };

      if (root.querySelector('#ck-emp')) root.querySelector('#ck-emp').onchange = () => { locked = null; syncLabel(); };

      confirm.onclick = () => {
        if (!locked) return;
        const emp = selectedEmp();
        const res = recordCheckin(emp.id, 'gps', locked);
        closeModal();
        toast(res === 'out'
          ? L('تم تسجيل الانصراف بالموقع بنجاح', 'Clocked out with location successfully')
          : L('تم تسجيل الحضور بالموقع بنجاح', 'Clocked in with location successfully'));
        App.refresh();
      };
      syncLabel();
    },
  });
}

/* --------------------------------- Face ---------------------------------- */
function stopFaceCamera() {
  faceTimers.forEach((t) => clearTimeout(t));
  faceTimers = [];
  faceScanning = false;
  if (faceStream) {
    faceStream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
    faceStream = null;
  }
}

function openCheckinFace(empId) {
  const me = Auth.employee();
  const canManage = Auth.canManage();
  if (!canManage) empId = me ? me.id : null;
  const emps = canManage ? HR.activeEmployees() : [me].filter(Boolean);
  const selected = empId || defaultCheckinEmployee();
  if (!selected) { toast(L('لا يوجد موظفون نشطون', 'No active employees'), 'error'); return; }
  let verified = null;
  let cameraOk = false;

  openModal({
    title: L('تسجيل الحضور ببصمة الوجه', 'Face ID clock-in'),
    sub: L('وجّه وجهك للكاميرا ثم أكّد التحقق', 'Look at the camera, then confirm the verification'),
    body: `
      <form class="form-grid" id="face-form">${employeeField(emps, selected)}</form>
      <div class="face-stage" id="face-stage">
        <video id="face-video" autoplay playsinline muted></video>
        <canvas id="face-canvas" width="320" height="240"></canvas>
        <div class="face-frame"></div>
        <div class="face-scanline"></div>
        <div class="face-badge" id="face-badge">${icon('camera')} <span>${L('الكاميرا متوقفة', 'Camera idle')}</span></div>
      </div>
      <div class="face-status" id="face-status"><span class="dot"></span><span>${L('اضغط «بدء التحقق» لتشغيل الكاميرا', 'Press “Start verification” to turn on the camera')}</span></div>
      <div class="ck-note">${icon('shield')} <span>${L('نسخة تجريبية: يتم عرض الكاميرا حيًا وتُحاكى مطابقة البصمة — لا يتم حفظ أو رفع أي صورة.', 'Demo: the camera preview is live and the match is simulated — no photo is stored or uploaded.')}</span></div>`,
    size: 'narrow',
    foot: `<button class="btn btn-ghost" data-action="close-modal">${L('إلغاء', 'Cancel')}</button>
           <button class="btn btn-soft" id="face-scan" type="button">${icon('scan')} ${L('بدء التحقق', 'Start verification')}</button>
           <button class="btn btn-primary" id="face-confirm" disabled>${L('تأكيد الحضور', 'Confirm')}</button>`,
    onClose: stopFaceCamera,
    onMount: (root) => {
      const video = root.querySelector('#face-video');
      const canvas = root.querySelector('#face-canvas');
      const stage = root.querySelector('#face-stage');
      const badge = root.querySelector('#face-badge span');
      const status = root.querySelector('#face-status span:last-child');
      const confirm = root.querySelector('#face-confirm');
      const selectedEmp = () => HR.emp(empIdFrom(root));

      const setStatus = (text, tone) => {
        status.textContent = text;
        root.querySelector('#face-status').className = 'face-status ' + (tone || '');
      };
      const syncLabel = () => {
        const emp = selectedEmp();
        if (!emp) return;
        const s = checkinStage(emp.id);
        confirm.disabled = !verified || s === 'done';
        confirm.textContent = s === 'done' ? L('مكتمل اليوم', 'Already complete today')
          : s === 'out' ? L('تأكيد الانصراف', 'Confirm clock-out') : L('تأكيد الحضور', 'Confirm clock-in');
      };

      const finish = (confidence) => {
        faceScanning = false;
        verified = { confidence, simulated: !cameraOk };
        stage.classList.add('verified');
        stage.classList.remove('scanning');
        badge.textContent = L('تم التحقق من الوجه', 'Face verified');
        setStatus(L(`تمت المطابقة بثقة ${confidence}% — يمكنك التأكيد الآن`, `Matched with ${confidence}% confidence — you can confirm now`), 'ok');
        syncLabel();
      };

      const capture = () => {
        const ctx = canvas.getContext('2d');
        if (cameraOk && video.videoWidth) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        } else {
          // Demo mode without a camera: draw an avatar placeholder instead of a blank frame.
          const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
          g.addColorStop(0, '#1E293B'); g.addColorStop(1, '#0F172A');
          ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#F26B21'; ctx.beginPath(); ctx.arc(canvas.width / 2, 96, 42, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 40px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(initials(selectedEmp().name), canvas.width / 2, 96);
          ctx.font = '600 16px Cairo, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.75)';
          ctx.fillText(L('معاينة تجريبية', 'Demo preview'), canvas.width / 2, 168);
        }
        stage.classList.add('has-shot');
        const conf = (94 + hash(selectedEmp().id + todayISO()) * 5).toFixed(1);
        finish(conf);
      };

      const runScan = () => {
        if (faceScanning) return;
        const emp = selectedEmp();
        if (!emp) return;
        if (checkinStage(emp.id) === 'done') {
          setStatus(L('تم تسجيل الحضور والانصراف اليوم لهذا الموظف', 'Attendance already completed today for this employee'), 'bad');
          return;
        }
        faceScanning = true;
        verified = null;
        confirm.disabled = true;
        stage.classList.add('scanning');
        stage.classList.remove('verified', 'has-shot');
        badge.textContent = L('جارٍ المسح…', 'Scanning…');
        setStatus(L('جارٍ اكتشاف الوجه…', 'Detecting face…'), 'busy');
        faceTimers.push(setTimeout(() => setStatus(L('تحليل ملامح الوجه…', 'Analysing facial features…'), 'busy'), 650));
        faceTimers.push(setTimeout(() => setStatus(L('مطابقة البصمة مع الملف…', 'Matching against the profile…'), 'busy'), 1350));
        faceTimers.push(setTimeout(capture, 2100));
      };

      const startCamera = async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setStatus(L('الكاميرا غير متاحة — سيتم استخدام الوضع التجريبي', 'Camera unavailable — demo mode will be used'), 'busy');
          cameraOk = false;
          return;
        }
        try {
          faceStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480 }, audio: false });
          cameraOk = true;
          video.srcObject = faceStream;
          await video.play().catch(() => {});
          stage.classList.add('live');
          badge.textContent = L('الكاميرا تعمل', 'Camera live');
          setStatus(L('الكاميرا جاهزة — اضغط «بدء التحقق»', 'Camera ready — press “Start verification”'), '');
        } catch (e) {
          cameraOk = false;
          stage.classList.remove('live');
          badge.textContent = L('بدون كاميرا', 'No camera');
          setStatus(L('تم رفض إذن الكاميرا أو لا توجد كاميرا — سيعمل التحقق في الوضع التجريبي', 'Camera permission denied or no camera — verification will run in demo mode'), 'busy');
        }
      };

      root.querySelector('#face-scan').onclick = () => { runScan(); };
      if (root.querySelector('#ck-emp')) root.querySelector('#ck-emp').onchange = () => { verified = null; stage.classList.remove('verified', 'has-shot'); syncLabel(); };

      confirm.onclick = () => {
        if (!verified) return;
        const emp = selectedEmp();
        const res = recordCheckin(emp.id, 'face', { confidence: verified.confidence, simulated: verified.simulated });
        closeModal();
        toast(res === 'out'
          ? L('تم تسجيل الانصراف ببصمة الوجه بنجاح', 'Clocked out with Face ID successfully')
          : L('تم تسجيل الحضور ببصمة الوجه بنجاح', 'Clocked in with Face ID successfully'));
        App.refresh();
      };

      startCamera().then(() => syncLabel());
    },
  });
}
