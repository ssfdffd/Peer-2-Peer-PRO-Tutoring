const API_BASE = "https://damp-art-617fp2p-authentification-login.buhle-1ce.workers.dev";

/* ---------- tabs ---------- */
document.querySelectorAll('.role-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.role-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

/* ---------- conditional teacher fields ---------- */
const emp = document.getElementById('employmentStatus');
const instWrap = document.getElementById('institutionWrap');
const instInput = instWrap.querySelector('input');
emp.addEventListener('change', () => {
  const show = emp.value === 'employed';
  instWrap.hidden = !show;
  instInput.required = show;
});

const cit = document.getElementById('citizenship');
const saqaWrap = document.getElementById('saqaWrap');
const saqaInput = saqaWrap.querySelector('input');
cit.addEventListener('change', () => {
  const show = cit.value === 'foreign';
  saqaWrap.hidden = !show;
  saqaInput.required = show;
});

/* ---------- password checklist (all forms) ---------- */
const SPECIALS = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/;
function checkPw(form) {
  const pw = form.password.value, cf = form.passwordConfirm.value;
  const rules = {
    len:     pw.length > 5,
    caps:    (pw.match(/[A-Z]/g) || []).length >= 2,
    special: SPECIALS.test(pw),
    digits:  (pw.match(/\d/g) || []).length >= 2,
    match:   pw.length > 0 && pw === cf
  };
  form.querySelectorAll('.pw-rules li').forEach(li =>
    li.classList.toggle('ok', rules[li.dataset.rule]));
  return Object.values(rules).every(Boolean);
}
document.querySelectorAll('form').forEach(f => {
  f.addEventListener('input', e => {
    if (e.target.matches('.pw-input,.pw-confirm')) checkPw(f);
  });
});

/* ---------- helpers ---------- */
const phoneOk = v => /^(0\d{9}|\+27\d{9})$/.test(v.replace(/\s|-/g, ''));
function validSAID(id) {           // 13 digits + Luhn
  if (!/^\d{13}$/.test(id)) return false;
  let s = 0;
  for (let i = 0; i < 13; i++) { let d = +id[i]; if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; } s += d; }
  return s % 10 === 0;
}
function showErr(msg) {
  const box = document.getElementById('formError');
  box.hidden = false; box.textContent = msg;
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function clearErr() { document.getElementById('formError').hidden = true; }

function collectFiles(form, maxMB = 8) {
  for (const inp of form.querySelectorAll('input[type=file]')) {
    if (inp.files[0] && inp.files[0].size > maxMB * 1048576)
      throw `${inp.files[0].name} is larger than ${maxMB} MB.`;
  }
}

/* ---------- submit handlers ---------- */
function bind(formId, userType, extraValidate) {
  document.getElementById(formId).addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    clearErr();
    const btn = form.querySelector('.submit-btn');

    try {
      if (!checkPw(form)) throw 'Your password does not meet all the requirements above.';
      const fd = new FormData(form);
      fd.set('userType', userType);

      if (extraValidate) extraValidate(fd);
      collectFiles(form);
    } catch (err) { showErr(err); return; }

    btn.disabled = true; btn.dataset.orig = btn.textContent; btn.textContent = 'Creating account…';

    try {
      const res = await fetch(`${API_BASE}/api/register`, { method: 'POST', body: fd });
      const out = await res.json();
      if (res.ok && out.success) {
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.role-tab').forEach(b => b.classList.remove('active'));
        document.getElementById('successCode').textContent = out.code;
        document.getElementById('successMessage').textContent = out.message;
        document.getElementById('approvalNote').textContent = out.pending
          ? '⏳ Your account is pending admin document verification — you will be able to log in once approved.' : '';
        document.getElementById('panel-success').classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else throw out.error || 'Registration failed.';
    } catch (err) { showErr('Connection error: ' + err.message); }
    finally { btn.disabled = false; btn.textContent = btn.dataset.orig; }
  });
}

/* STUDENT */
bind('studentForm', 'student', fd => {
  if (!phoneOk(fd.get('phone'))) throw 'Enter a valid 10-digit South African phone number.';
  if (!/^\d{4}$/.test(fd.get('postalCode'))) throw 'Postal code must be 4 digits.';
  if (!fd.get('guardianDob') || new Date(fd.get('guardianDob')) > new Date()) throw 'Enter a valid guardian date of birth.';
});

/* TEACHER */
bind('tutorForm', 'tutor', fd => {
  if (!phoneOk(fd.get('phone'))) throw 'Enter a valid 10-digit phone number.';
  if (!validSAID(fd.get('idNumber'))) throw 'SA ID number must be 13 valid digits.';
  if (!phoneOk(fd.get('emergencyNumber'))) throw 'Emergency contact number is not a valid phone number.';
  if (fd.get('emergencyNumber').replace(/\D/g,'') === fd.get('phone').replace(/\D/g,''))
    throw 'Emergency contact number must NOT match your own phone number.';
  if (fd.get('employmentStatus') === 'employed' && !fd.get('institution'))
    throw 'State the school / institution you are affiliated with.';
  if (fd.get('citizenship') === 'foreign' && !fd.get('file_saqa_dbe')?.name)
    throw 'SAQA or DBE evaluation certificate is required for non-SA citizens.';
});

/* SCHOOL */
bind('schoolForm', 'school', fd => {
  if (!fd.getAll('phase').length) throw 'Select at least one academic phase.';
  if (!fd.getAll('grade').length) throw 'Select at least one grade to host.';
  if (!(+fd.get('totalLearners') > 0)) throw 'Total number of learners must be greater than zero.';
  if (!phoneOk(fd.get('principalPhone'))) throw 'Principal number is not valid.';
  if (!phoneOk(fd.get('adminPhone'))) throw 'Admin number is not valid.';
});
