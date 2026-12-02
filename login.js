const API_BASE = "https://damp-art-617fp2p-authentification-login.buhle-1ce.workers.dev";

document.addEventListener('DOMContentLoaded', () => {
  console.log("🚀 Login page loaded");

  // 1. Tab Switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
    });
  });

  // 2. Login/Signup Toggle
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.tab-content');
      parent.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.mode;
      const loginForm = parent.querySelector('form[id$="LoginForm"]');
      const signupForm = parent.querySelector('form[id$="SignupForm"]');
      if (mode === 'login') { loginForm.classList.add('active-form'); signupForm.classList.remove('active-form'); } 
      else { loginForm.classList.remove('active-form'); signupForm.classList.add('active-form'); }
    });
  });

  // 3. Conditional Fields
  const empStatus = document.getElementById('empStatus');
  if (empStatus) empStatus.addEventListener('change', () => { document.getElementById('affiliatedSchoolGroup').style.display = empStatus.value === 'employed' ? 'block' : 'none'; });
  
  const isSaCitizen = document.getElementById('isSaCitizen');
  if (isSaCitizen) isSaCitizen.addEventListener('change', () => { document.getElementById('saqaGroup').style.display = isSaCitizen.value === 'false' ? 'block' : 'none'; });

  // 4. Attach Form Listeners
  document.querySelectorAll('form[id$="LoginForm"]').forEach(form => form.addEventListener('submit', handleLogin));
  document.getElementById('studentSignupForm')?.addEventListener('submit', handleStudentSignup);
  document.getElementById('tutorSignupForm')?.addEventListener('submit', handleTutorSignup);
  document.getElementById('schoolSignupForm')?.addEventListener('submit', handleSchoolSignup);
});

// ============================================
// SHARED HELPERS & NOTIFICATIONS
// ============================================

// ✅ Custom Beautiful Notification Modal
window.showNotification = function(message, type = 'success', title = '') {
  const overlay = document.getElementById('customNotification');
  const box = overlay.querySelector('.notification-box');
  const icon = document.getElementById('notifIcon');
  const titleEl = document.getElementById('notifTitle');
  const msgEl = document.getElementById('notifMessage');

  box.className = 'notification-box'; // Reset classes
  if (type === 'pending') { 
    box.classList.add('pending'); 
    icon.textContent = '⏳'; 
    titleEl.textContent = title || 'Pending Approval'; 
  } else if (type === 'error') { 
    box.classList.add('error'); 
    icon.textContent = '❌'; 
    titleEl.textContent = title || 'Error'; 
  } else { 
    icon.textContent = '✅'; 
    titleEl.textContent = title || 'Success!'; 
  }

  msgEl.textContent = message;
  overlay.classList.add('active');
};

window.closeNotification = function() {
  document.getElementById('customNotification').classList.remove('active');
};

function validatePassword(pwd) {
  const caps = (pwd.match(/[A-Z]/g) || []).length;
  const nums = (pwd.match(/\d/g) || []).length;
  const special = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
  return caps >= 2 && nums >= 2 && special && pwd.length >= 6;
}

async function uploadFile(file) {
  if (!file) return null;
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/api/upload`, { method: "POST", body: formData });
    const data = await res.json();
    if (data.success) return data.fileName;
    return null; 
  } catch (err) {
    console.error("Upload error:", err);
    return null;
  }
}

window.handleLogout = async function () {
  const email = sessionStorage.getItem('p2p_email');
  const sessionId = sessionStorage.getItem('p2p_sessionId');
  if (email && sessionId) {
    try { await fetch(`${API_BASE}/api/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, sessionId }) }); } catch (e) {}
  }
  sessionStorage.clear();
  window.location.href = 'login.html';
};

// ============================================
// LOGIN HANDLER (Email OR Phone)
// ============================================
async function handleLogin(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const identifier = form.querySelector('input[name="loginIdentifier"]').value.trim();
  const password = form.querySelector('input[name="password"]').value;

  btn.disabled = true; btn.textContent = "Authenticating...";
  try {
    const response = await fetch(`${API_BASE}/api/login`, { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ identifier, password }) 
    });
    const result = await response.json();

    if (response.ok && result.success) {
      sessionStorage.setItem('p2p_email', result.email);
      sessionStorage.setItem('p2p_name', result.name);
      sessionStorage.setItem('p2p_role', result.role);
      sessionStorage.setItem('p2p_uniqueId', result.uniqueId);
      sessionStorage.setItem('p2p_sessionId', result.sessionId);
      
      const portalMap = { 
        admin: 'admin-portal.html', 
        tutor: 'tutor-portal.html', 
        student: 'student-portal.html', 
        school: 'school.html' 
      };
      window.location.href = portalMap[result.role.toLowerCase()] || 'index.html';
    } else { 
      if (response.status === 403) {
        showNotification(result.error || "Your account is pending admin approval.", 'pending', 'Awaiting Approval');
      } else {
        showNotification(result.error || "Invalid credentials. Please try again.", 'error', 'Login Failed');
      }
    }
  } catch (err) { 
    showNotification(`Connection Error: ${err.message}`, 'error', 'Network Error'); 
  } finally { 
    btn.disabled = false; 
    btn.textContent = "Login"; 
  }
}

// ============================================
// STUDENT SIGNUP
// ============================================
async function handleStudentSignup(e) {
  e.preventDefault();
  const form = e.target; const btn = form.querySelector('button[type="submit"]');
  const pwd = form.querySelector('#stuPwd').value; const pwdVerify = form.querySelector('#stuPwdVerify').value;
  
  if (!validatePassword(pwd)) { document.getElementById('pwdError').textContent = "Password must be >5 chars, 2+ capitals, 2+ numbers, 1+ special char."; return; }
  if (pwd !== pwdVerify) { document.getElementById('pwdError').textContent = "Passwords do not match."; return; }
  document.getElementById('pwdError').textContent = "";

  const formData = new FormData(form);
  const payload = { 
    userType: 'student', 
    firstName: formData.get('firstName'), lastName: formData.get('lastName'), age: formData.get('age'), 
    phoneNumber: formData.get('phoneNumber'), schoolName: formData.get('schoolName'), grade: formData.get('grade'), 
    email: formData.get('email'), password: pwd, 
    guardianName: formData.get('guardianName'), guardianSurname: formData.get('guardianSurname'), guardianDob: formData.get('guardianDob'), 
    guardianHouse: formData.get('guardianHouse'), guardianStreet: formData.get('guardianStreet'), guardianSuburb: formData.get('guardianSuburb'), 
    guardianCity: formData.get('guardianCity'), guardianPostal: formData.get('guardianPostal'), 
    agreeTerms: true, agreePopia: true, agreeCommercial: true 
  };

  btn.disabled = true; btn.textContent = "Creating Account...";
  try {
    const res = await fetch(`${API_BASE}/api/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await res.json();
    if (result.success) { 
      showNotification(`Your account has been created successfully! Your unique Student Number is: ${result.uniqueId}. Please save this number.`, 'success', 'Account Created!'); 
    } else { showNotification(result.error, 'error', 'Signup Failed'); }
  } catch (err) { showNotification(err.message, 'error', 'Error'); }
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
  if (!validatePassword(formData.get('password'))) { showNotification("Invalid password format.", 'error', 'Validation Error'); return; }

  btn.disabled = true; btn.textContent = "Processing...";
  try {
    const docSace = await uploadFile(form.querySelector('[name="docSace"]').files[0]);
    const docCv = await uploadFile(form.querySelector('[name="docCv"]').files[0]);
    const docIdCopy = await uploadFile(form.querySelector('[name="docIdCopy"]').files[0]);
    const docPolice = await uploadFile(form.querySelector('[name="docPoliceClearance"]').files[0]);
    const docMatric = await uploadFile(form.querySelector('[name="docMatric"]').files[0]);
    const docHighest = await uploadFile(form.querySelector('[name="docHighestQual"]').files[0]);
    const docBank = await uploadFile(form.querySelector('[name="docBankProof"]').files[0]);
    const docSaqa = formData.get('isSaCitizen') === 'false' ? await uploadFile(form.querySelector('[name="docSaqaDbe"]').files[0]) : null;

    const payload = { 
      userType: 'tutor', 
      firstName: formData.get('firstName'), lastName: formData.get('lastName'), age: formData.get('age'), 
      phoneNumber: phone, email: formData.get('email'), password: formData.get('password'), idNumber: formData.get('idNumber'), 
      employmentStatus: formData.get('employmentStatus'), affiliatedInstitution: formData.get('affiliatedInstitution'), 
      addressHouse: formData.get('addressHouse'), addressStreet: formData.get('addressStreet'), addressSuburb: formData.get('addressSuburb'), 
      addressCity: formData.get('addressCity'), addressPostal: formData.get('addressPostal'), 
      emergencyContactName: formData.get('emergencyContactName'), emergencyContactNumber: emergPhone, 
      isSaCitizen: formData.get('isSaCitizen') === 'true', 
      docSace, docCv, docIdCopy, docPoliceClearance: docPolice, docMatric, docHighestQual: docHighest, docBankProof: docBank, docSaqaDbe: docSaqa, 
      agreeTerms: true, agreeCommercial: true 
    };

    const res = await fetch(`${API_BASE}/api/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await res.json();
    if (result.success) { 
      showNotification(`Registration successful! Your unique Teacher ID is: ${result.uniqueId}. An administrator will review your documents and approve your account shortly.`, 'pending', 'Awaiting Admin Approval'); 
    } else { showNotification(result.error, 'error', 'Signup Failed'); }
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
  
  if (!validatePassword(formData.get('password'))) { showNotification("Invalid password format.", 'error', 'Validation Error'); return; }

  btn.disabled = true; btn.textContent = "Processing...";
  try {
    const docPrinSace = await uploadFile(form.querySelector('[name="docPrincipalSace"]').files[0]);
    const docReg = await uploadFile(form.querySelector('[name="docProofRegistration"]').files[0]);
    const docTax = await uploadFile(form.querySelector('[name="docSarsTax"]').files[0]);
    const phases = Array.from(form.querySelectorAll('[name="phases"]:checked')).map(cb => cb.value).join(',');

    const payload = { 
      userType: 'school', 
      firstName: formData.get('firstName'), lastName: formData.get('lastName'), phoneNumber: formData.get('phoneNumber'), 
      email: formData.get('email'), password: formData.get('password'), 
      schoolName: formData.get('schoolName'), emisNumber: formData.get('emisNumber'), schoolType: formData.get('schoolType'), 
      physicalAddress: formData.get('physicalAddress'), districtAddress: formData.get('districtAddress'), districtCode: formData.get('districtCode'), 
      principalName: formData.get('principalName'), principalEmail: formData.get('principalEmail'), principalNumber: formData.get('principalNumber'), 
      adminName: formData.get('firstName'), adminSurname: formData.get('lastName'), adminNumber: formData.get('phoneNumber'), adminEmail: formData.get('email'), 
      academicPhases: phases, targetGrades: formData.get('targetGrades'), curriculum: formData.get('curriculum'), totalLearners: formData.get('totalLearners'), 
      docPrincipalSace: docPrinSace, docProofRegistration: docReg, docSarsTax: docTax, 
      agreeTerms: true, agreeCommercial: true 
    };

    const res = await fetch(`${API_BASE}/api/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await res.json();
    if (result.success) { 
      showNotification(`Registration successful! Your unique School Code is: ${result.uniqueId}. An administrator will review your documents and approve your account shortly.`, 'pending', 'Awaiting Admin Approval'); 
    } else { showNotification(result.error, 'error', 'Signup Failed'); }
  } catch (err) { showNotification(err.message, 'error', 'Error'); }
  finally { btn.disabled = false; btn.textContent = "Register School"; }
}
