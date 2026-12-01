// ⚠️ CHANGE THIS TO YOUR ACTUAL WORKER URL
const API_BASE = "https://damp-art-617fp2p-authentification-login.buhle-1ce.workers.dev";

console.log("🚀 Login page loaded, API_BASE:", API_BASE);

document.addEventListener('DOMContentLoaded', () => {
  console.log("✅ DOM fully loaded");

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
    });
  });

  // Login/Signup toggle
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.tab-content');
      parent.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const mode = btn.dataset.mode;
      const loginForm = parent.querySelector('form[id$="LoginForm"]');
      const signupForm = parent.querySelector('form[id$="SignupForm"]');
      
      if (mode === 'login') {
        loginForm.classList.add('active-form');
        signupForm.classList.remove('active-form');
      } else {
        loginForm.classList.remove('active-form');
        signupForm.classList.add('active-form');
      }
    });
  });

  // Conditional fields
  const empStatus = document.getElementById('empStatus');
  if (empStatus) {
    empStatus.addEventListener('change', () => {
      document.getElementById('affiliatedSchoolGroup').style.display = 
        empStatus.value === 'employed' ? 'block' : 'none';
    });
  }

  const isSaCitizen = document.getElementById('isSaCitizen');
  if (isSaCitizen) {
    isSaCitizen.addEventListener('change', () => {
      document.getElementById('saqaGroup').style.display = 
        isSaCitizen.value === 'false' ? 'block' : 'none';
    });
  }

  // Attach form listeners
  document.querySelectorAll('form[id$="LoginForm"]').forEach(form => {
    form.addEventListener('submit', handleLogin);
  });
  
  document.getElementById('studentSignupForm')?.addEventListener('submit', handleStudentSignup);
  document.getElementById('tutorSignupForm')?.addEventListener('submit', handleTutorSignup);
  document.getElementById('schoolSignupForm')?.addEventListener('submit', handleSchoolSignup);
});

function validatePassword(pwd) {
  const caps = (pwd.match(/[A-Z]/g) || []).length;
  const nums = (pwd.match(/\d/g) || []).length;
  const special = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
  return caps >= 2 && nums >= 2 && special && pwd.length >= 6;
}

async function uploadFile(file) {
  if (!file) return null;
  console.log("📤 Uploading file:", file.name);
  const formData = new FormData();
  formData.append("file", file);
  
  try {
    const res = await fetch(`${API_BASE}/api/upload`, { 
      method: "POST", 
      body: formData 
    });
    const data = await res.json();
    console.log("📥 Upload response:", data);
    if (data.success) return data.fileName;
    throw new Error(data.error || "File upload failed");
  } catch (err) {
    console.error("❌ Upload error:", err);
    throw err;
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const email = form.querySelector('input[name="email"]').value.trim();
  const password = form.querySelector('input[name="password"]').value;

  console.log("🔐 Login attempt:", email);
  btn.disabled = true;
  btn.textContent = "Authenticating...";

  try {
    const response = await fetch(`${API_BASE}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include'
    });
    
    const result = await response.json();
    console.log("🔐 Login response:", result);

    if (response.ok && result.success) {
      sessionStorage.setItem('p2p_email', email);
      sessionStorage.setItem('p2p_name', result.name);
      sessionStorage.setItem('p2p_role', result.role);
      sessionStorage.setItem('p2p_sessionId', result.sessionId);
      
      const portalMap = { 
        admin: 'admin-portal.html', 
        tutor: 'tutor-portal.html', 
        student: 'student-portal.html', 
        school: 'school-portal.html' 
      };
      window.location.href = portalMap[result.role.toLowerCase()] || 'index.html';
    } else {
      alert(`Login Failed: ${result.error || "Invalid credentials"}`);
    }
  } catch (err) {
    console.error("❌ Login error:", err);
    alert(`Connection Error: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "Login";
  }
}

async function handleStudentSignup(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const pwd = form.querySelector('#stuPwd').value;
  const pwdVerify = form.querySelector('#stuPwdVerify').value;
  const errorEl = document.getElementById('pwdError');

  if (!validatePassword(pwd)) {
    errorEl.textContent = "Password must be >5 chars, with 2+ capitals, 2+ numbers, and 1+ special character.";
    return;
  }
  if (pwd !== pwdVerify) {
    errorEl.textContent = "Passwords do not match.";
    return;
  }
  errorEl.textContent = "";

  const formData = new FormData(form);
  const payload = {
    userType: 'student',
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    age: formData.get('age'),
    phoneNumber: formData.get('phoneNumber'),
    schoolName: formData.get('schoolName'),
    grade: formData.get('grade'),
    email: formData.get('email'),
    password: pwd,
    guardianName: formData.get('guardianName'),
    guardianSurname: formData.get('guardianSurname'),
    guardianDob: formData.get('guardianDob'),
    guardianHouse: formData.get('guardianHouse'),
    guardianStreet: formData.get('guardianStreet'),
    guardianSuburb: formData.get('guardianSuburb'),
    guardianCity: formData.get('guardianCity'),
    guardianPostal: formData.get('guardianPostal'),
    agreeTerms: form.querySelector('[name="agreeTerms"]').checked,
    agreePopia: form.querySelector('[name="agreePopia"]').checked,
    agreeCommercial: form.querySelector('[name="agreeCommercial"]').checked
  };

  console.log("📝 Student signup payload:", payload);
  btn.disabled = true;
  btn.textContent = "Creating Account...";

  try {
    const res = await fetch(`${API_BASE}/api/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const result = await res.json();
    console.log("📝 Signup response:", result);

    if (result.success) {
      alert(`✅ Success! Your Student ID is: ${result.uniqueId}`);
      window.location.href = 'login.html';
    } else {
      alert(`❌ Signup Failed: ${result.error}`);
    }
  } catch (err) {
    console.error("❌ Signup error:", err);
    alert(`Error: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "Register Student";
  }
}

// Similar handlers for Teacher and School with console.log statements
// [Include handleTutorSignup and handleSchoolSignup as shown in previous response]
