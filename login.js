const API_BASE = "https://damp-art-617fp2p-authentification-login.buhle-1ce.workers.dev";

document.addEventListener('DOMContentLoaded', () => {
  console.log("🚀 Peer-2-Peer PRO auth loaded");

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(`${btn.dataset.tab}-tab`);
      if (target) target.classList.add('active');
    });
  });

  // Login/Signup toggle
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.tab-content');
      if (!parent) return;
      parent.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.mode;
      const loginForm = parent.querySelector('form[id$="LoginForm"]');
      const signupForm = parent.querySelector('form[id$="SignupForm"]');
      if (loginForm && signupForm) {
        loginForm.classList.toggle('active-form', mode === 'login');
        signupForm.classList.toggle('active-form', mode === 'signup');
      }
    });
  });

  // Conditional fields
  const empStatus = document.getElementById('empStatus');
  if (empStatus) {
    empStatus.addEventListener('change', () => {
      const group = document.getElementById('affiliatedSchoolGroup');
      if (group) group.style.display = empStatus.value === 'employed' ? 'block' : 'none';
    });
  }

  const isSaCitizen = document.getElementById('isSaCitizen');
  if (isSaCitizen) {
    isSaCitizen.addEventListener('change', () => {
      const group = document.getElementById('saqaGroup');
      if (group) group.style.display = isSaCitizen.value === 'false' ? 'block' : 'none';
    });
  }

  // Attach form listeners
  document.querySelectorAll('form[id$="LoginForm"]').forEach(form => form.addEventListener('submit', handleLogin));
  document.getElementById('studentSignupForm')?.addEventListener('submit', handleStudentSignup);
  document.getElementById('tutorSignupForm')?.addEventListener('submit', handleTutorSignup);
  document.getElementById('schoolSignupForm')?.addEventListener('submit', handleSchoolSignup);
});

// ============================================
// NOTIFICATION SYSTEM
// ============================================
window.showNotification = function(message, type = 'success', title = '', opts = {}) {
  const overlay = document.getElementById('customNotification');
  if (!overlay) { alert(message); return; }
  
  const box = overlay.querySelector('.notification-box');
  const icon = document.getElementById('notifIcon');
  const titleEl = document.getElementById('notifTitle');
  const msgEl = document.getElementById('notifMessage');
  const idWrap = document.getElementById('notifId');

  box.className = 'notification-box';
  if (type === 'pending') { box.classList.add('pending'); icon.textContent = '⏳'; titleEl.textContent = title || 'Awaiting Approval'; }
  else if (type === 'error') { box.classList.add('error'); icon.textContent = '❌'; titleEl.textContent = title || 'Error'; }
  else { icon.textContent = '✅'; titleEl.textContent = title || 'Success!'; }

  msgEl.textContent = message;

  if (idWrap && opts.idValue) {
    document.getElementById('notifIdLabel').textContent = opts.idLabel || 'Your ID';
    document.getElementById('notifIdValue').textContent = opts.idValue;
    document.getElementById('notifCopy').textContent = 'Copy ID';
    idWrap.classList.add('show');
  } else if (idWrap) {
    idWrap.classList.remove('show');
  }

  overlay.classList.add('active');
};

window.closeNotification = function() {
  const overlay = document.getElementById('customNotification');
  if (overlay) overlay.classList.remove('active');
};

window.copyNotifId = async function() {
  const value = document.getElementById('notifIdValue').textContent;
  const btn = document.getElementById('notifCopy');
  try { await navigator.clipboard.writeText(value); btn.textContent = 'Copied ✓'; }
  catch { btn.textContent = 'Press Ctrl+C'; }
};

// ============================================
// HELPERS
// ============================================
function validatePassword(pwd) {
  if (!pwd) return false;
  const caps = (pwd.match(/[A-Z]/g) || []).length;
  const nums = (pwd.match(/\d/g) || []).length;
  const special = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
  return caps >= 2 && nums >= 2 && special && pwd.length >= 6;
}

async function postJSON(path, payload) {
  const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON */ }
  return { res, data };
}

async function uploadFile(file, label = 'file') {
  if (!file) return null;
  const formData = new FormData(); formData.append("file", file);
  let res, data = {};
  try {
    res = await fetch(`${API_BASE}/api/upload`, { method: "POST", body: formData });
    data = await res.json();
  } catch { throw new Error(`Could not upload ${label}. Check your connection.`); }
  if (!res.ok || !data.success) throw new Error(data.error || `Could not upload ${label}.`);
  return data.fileName;
}

function showAccountCreated(form, result, roleWord) {
  const tab = form.closest('.tab-content');
  const needsApproval = !!result.needsApproval;
  const emailLine = result.emailSent
    ? '✅ A confirmation email has been sent to your inbox.'
    : '⚠️ We could not send your confirmation email right now. Please save your ID.';
  
  const message = needsApproval
    ? `Thank you for registering! Our admin team will review your documents and grant you access. ${emailLine}`
    : `Thank you for joining Peer-2-Peer PRO! Your account is ready and you can log in now. ${emailLine}`;

  showNotification(message, needsApproval ? 'pending' : 'success', needsApproval ? 'Awaiting Admin Approval' : 'Account Created!', {
    idLabel: result.idLabel || `${roleWord} ID`,
    idValue: result.uniqueId,
    onClose: () => {
      form.reset();
      tab?.querySelector('.toggle-btn[data-mode="login"]')?.click();
    }
  });
}

window.handleLogout = async function() {
  const email = sessionStorage.getItem('p2p_email');
  const sessionId = sessionStorage.getItem('p2p_sessionId');
  if (email) { try { await postJSON('/api/logout', { email, sessionId }); } catch (e) {} }
  sessionStorage.clear();
  window.location.href = 'login.html';
};

// ============================================
// LOGIN HANDLER
// ============================================
async function handleLogin(e) {
  e.preventDefault();
  const form = e.target; const btn = form.querySelector('button[type="submit"]');
  const identifier = form.querySelector('input[name="loginIdentifier"]').value.trim();
  const password = form.querySelector('input[name="password"]').value;

  btn.disabled = true; btn.textContent = "Authenticating...";
  try {
    const { res, data: result } = await postJSON('/api/login', { identifier, password });

    if (res.ok && result.success) {
      sessionStorage.setItem('p2p_email', result.email);
      sessionStorage.setItem('p2p_name', result.name);
      sessionStorage.setItem('p2p_role', result.role);
      sessionStorage.setItem('p2p_uniqueId', result.uniqueId);
      sessionStorage.setItem('p2p_sessionId', result.sessionId || '');

      const portalMap = { admin: 'admin-portal.html', tutor: 'tutor-portal.html', student: 'student-portal.html', school: 'school.html' };
      window.location.href = portalMap[String(result.role).toLowerCase()] || 'index.html';
      return;
    } else if (res.status === 403) {
      showNotification(result.error || "Your account is pending admin approval.", 'pending', 'Awaiting Approval');
    } else {
      showNotification(result.error || "Invalid credentials.", 'error', 'Login Failed');
    }
  } catch (err) { showNotification(`Connection Error: ${err.message}`, 'error', 'Network Error'); }
  btn.disabled = false; btn.textContent = "Login";
}

// ============================================
// STUDENT SIGNUP
// ============================================
async function handleStudentSignup(e) {
  e.preventDefault();
  const form = e.target; const btn = form.querySelector('button[type="submit"]');
  const pwd = form.querySelector('#stuPwd').value; const pwdVerify = form.querySelector('#stuPwdVerify').value;
  const pwdError = document.getElementById('pwdError');
  
  if (!validatePassword(pwd)) { pwdError.textContent = "Password needs 6+ chars, 2+ capitals, 2+ numbers, 1+ special character."; return; }
  if (pwd !== pwdVerify) { pwdError.textContent = "Passwords do not match."; return; }
  pwdError.textContent = "";

  const formData = new FormData(form);
  const payload = {
    userType: 'student', firstName: formData.get('firstName'), lastName: formData.get('lastName'), age: formData.get('age'),
    phoneNumber: formData.get('phoneNumber'), schoolName: formData.get('schoolName'), grade: formData.get('grade'),
    email: formData.get('email'), password: pwd,
    guardianName: formData.get('guardianName'), guardianSurname: formData.get('guardianSurname'), guardianDob: formData.get('guardianDob'),
    guardianHouse: formData.get('guardianHouse'), guardianStreet: formData.get('guardianStreet'), guardianSuburb: formData.get('guardianSuburb'),
    guardianCity: formData.get('guardianCity'), guardianPostal: formData.get('guardianPostal'),
    agreeTerms: formData.get('agreeTerms') === 'on', agreePopia: formData.get('agreePopia') === 'on', agreeCommercial: formData.get('agreeCommercial') === 'on'
  };

  btn.disabled = true; btn.textContent = "Creating Account...";
  try {
    const { data: result } = await postJSON('/api/signup', payload);
    if (result.success) showAccountCreated(form, result, 'Student');
    else showNotification(result.error || 'Signup failed.', 'error', 'Signup Failed');
  } catch (err) { showNotification(err.message, 'error', 'Network Error'); }
  finally { btn.disabled = false; btn.textContent = "Register Student"; }
}

// ============================================
// TEACHER SIGNUP
// ============================================
async function handleTutorSignup(e) {
  e.preventDefault();
  const form = e.target; const btn = form.querySelector('button[type="submit"]');
  const formData = new FormData(form);
  const phone = formData.get('phoneNumber'); const emergPhone = formData.get('emergencyContactNumber');
  
  if (phone === emergPhone) { showNotification("Emergency number cannot match your own.", 'error', 'Validation Error'); return; }
  if (!validatePassword(formData.get('password'))) { showNotification("Password needs 6+ chars, 2+ capitals, 2+ numbers, 1+ special character.", 'error', 'Validation Error'); return; }

  btn.disabled = true; btn.textContent = "Uploading documents...";
  try {
    const file = (name) => form.querySelector(`[name="${name}"]`)?.files[0];
    const isSa = formData.get('isSaCitizen') === 'true';
    const docSace = await uploadFile(file('docSace'), 'SACE certificate');
    const docCv = await uploadFile(file('docCv'), 'CV');
    const docIdCopy = await uploadFile(file('docIdCopy'), 'ID copy');
    const docPolice = await uploadFile(file('docPoliceClearance'), 'Police clearance');
    const docMatric = await uploadFile(file('docMatric'), 'Matric certificate');
    const docHighest = await uploadFile(file('docHighestQual'), 'Highest qualification');
    const docBank = await uploadFile(file('docBankProof'), 'Proof of bank account');
    const docSaqa = isSa ? null : await uploadFile(file('docSaqaDbe'), 'SAQA / DBE evaluation');

    btn.textContent = "Creating account...";
    const payload = {
      userType: 'tutor', firstName: formData.get('firstName'), lastName: formData.get('lastName'), age: formData.get('age'),
      phoneNumber: phone, email: formData.get('email'), password: formData.get('password'), idNumber: formData.get('idNumber'),
      employmentStatus: formData.get('employmentStatus'), affiliatedInstitution: formData.get('affiliatedInstitution'),
      addressHouse: formData.get('addressHouse'), addressStreet: formData.get('addressStreet'), addressSuburb: formData.get('addressSuburb'),
      addressCity: formData.get('addressCity'), addressPostal: formData.get('addressPostal'),
      emergencyContactName: formData.get('emergencyContactName'), emergencyContactNumber: emergPhone, isSaCitizen: isSa,
      docSace, docCv, docIdCopy, docPoliceClearance: docPolice, docMatric, docHighestQual: docHighest, docBankProof: docBank, docSaqaDbe: docSaqa,
      agreeTerms: formData.get('agreeTerms') === 'on', agreeCommercial: true
    };

    const { data: result } = await postJSON('/api/signup', payload);
    if (result.success) showAccountCreated(form, result, 'Teacher');
    else showNotification(result.error || 'Signup failed.', 'error', 'Signup Failed');
  } catch (err) { showNotification(err.message, 'error', 'Error'); }
  finally { btn.disabled = false; btn.textContent = "Register Teacher"; }
}

// ============================================
// SCHOOL SIGNUP
// ============================================
async function handleSchoolSignup(e) {
  e.preventDefault();
  const form = e.target; const btn = form.querySelector('button[type="submit"]');
  const formData = new FormData(form);
  
  if (!validatePassword(formData.get('password'))) { showNotification("Password needs 6+ chars, 2+ capitals, 2+ numbers, 1+ special character.", 'error', 'Validation Error'); return; }

  btn.disabled = true; btn.textContent = "Uploading documents...";
  try {
    const file = (name) => form.querySelector(`[name="${name}"]`)?.files[0];
    const docPrinSace = await uploadFile(file('docPrincipalSace'), 'Principal SACE document');
    const docReg = await uploadFile(file('docProofRegistration'), 'Proof of registration');
    const docTax = await uploadFile(file('docSarsTax'), 'SARS tax clearance');
    const phases = Array.from(form.querySelectorAll('[name="phases"]:checked')).map(cb => cb.value).join(',');

    btn.textContent = "Creating account...";
    const payload = {
      userType: 'school', firstName: formData.get('firstName'), lastName: formData.get('lastName'), phoneNumber: formData.get('phoneNumber'),
      email: formData.get('email'), password: formData.get('password'), schoolName: formData.get('schoolName'), emisNumber: formData.get('emisNumber'),
      schoolType: formData.get('schoolType'), physicalAddress: formData.get('physicalAddress'), districtAddress: formData.get('districtAddress'),
      districtCode: formData.get('districtCode'), principalName: formData.get('principalName'), principalEmail: formData.get('principalEmail'),
      principalNumber: formData.get('principalNumber'), adminName: formData.get('firstName'), adminSurname: formData.get('lastName'),
      adminNumber: formData.get('phoneNumber'), adminEmail: formData.get('email'), academicPhases: phases, targetGrades: formData.get('targetGrades'),
      curriculum: formData.get('curriculum'), totalLearners: formData.get('totalLearners'),
      docPrincipalSace: docPrinSace, docProofRegistration: docReg, docSarsTax: docTax,
      agreeTerms: formData.get('agreeTerms') === 'on', agreeCommercial: true
    };

    const { data: result } = await postJSON('/api/signup', payload);
    if (result.success) showAccountCreated(form, result, 'School');
    else showNotification(result.error || 'Signup failed.', 'error', 'Signup Failed');
  } catch (err) { showNotification(err.message, 'error', 'Error'); }
  finally { btn.disabled = false; btn.textContent = "Register School"; }
}
