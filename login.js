// Peer-2-Peer PRO login and registration frontend — SECURED v2.2
// Full replacement for login.js
// Only change vs v2.1: handleLogin now branches on 403 PENDING_APPROVAL to show
// "Awaiting Approval" instead of "Login Failed", and 401 attempts-remaining
// message is preserved. Everything else is unchanged.
const API_BASE = "https://auth.peer-2-peer.co.za";

document.addEventListener("DOMContentLoaded", () => {
  // ─── Tabs ───
  document.querySelectorAll(".tab-btn").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(item => item.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      document.getElementById(`${button.dataset.tab}-tab`)?.classList.add("active");
    });
  });

  // ─── Login/Signup toggle ───
  document.querySelectorAll(".toggle-btn").forEach(button => {
    button.addEventListener("click", () => {
      const parent = button.closest(".tab-content");
      if (!parent) return;
      parent.querySelectorAll(".toggle-btn").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      const loginForm = parent.querySelector('form[id$="LoginForm"]');
      const signupForm = parent.querySelector('form[id$="SignupForm"]');
      if (loginForm && signupForm) {
        loginForm.classList.toggle("active-form", button.dataset.mode === "login");
        signupForm.classList.toggle("active-form", button.dataset.mode === "signup");
      }
    });
  });

  // ─── Show/Hide Password Toggle ───
  document.querySelectorAll(".toggle-password").forEach(btn => {
    btn.addEventListener("click", () => {
      const wrapper = btn.closest(".password-wrapper");
      const input = wrapper.querySelector("input");
      const eyeIcon = btn.querySelector(".icon-eye");
      const eyeOffIcon = btn.querySelector(".icon-eye-off");
      if (input.type === "password") {
        input.type = "text";
        btn.classList.add("active");
        eyeIcon.style.display = "none";
        eyeOffIcon.style.display = "block";
      } else {
        input.type = "password";
        btn.classList.remove("active");
        eyeIcon.style.display = "block";
        eyeOffIcon.style.display = "none";
      }
    });
  });

  // ─── Conditional fields ───
  const employment = document.getElementById("empStatus");
  employment?.addEventListener("change", () => {
    const group = document.getElementById("affiliatedSchoolGroup");
    if (group) group.style.display = employment.value === "employed" ? "block" : "none";
  });

  const citizenship = document.getElementById("isSaCitizen");
  citizenship?.addEventListener("change", () => {
    const group = document.getElementById("saqaGroup");
    if (group) group.style.display = citizenship.value === "false" ? "block" : "none";
  });

  // ─── Form submissions ───
  document.querySelectorAll('form[id$="LoginForm"]').forEach(form => form.addEventListener("submit", handleLogin));
  document.getElementById("studentSignupForm")?.addEventListener("submit", handleStudentSignup);
  document.getElementById("tutorSignupForm")?.addEventListener("submit", handleTutorSignup);
  document.getElementById("schoolSignupForm")?.addEventListener("submit", handleSchoolSignup);
});

// ═══════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════
window.showNotification = function(message, type = "success", title = "", options = {}) {
  const overlay = document.getElementById("customNotification");
  if (!overlay) { window.alert(message); options.onClose?.(); return; }
  const box = overlay.querySelector(".notification-box");
  const icon = document.getElementById("notifIcon");
  const titleEl = document.getElementById("notifTitle");
  const messageEl = document.getElementById("notifMessage");
  const idWrap = document.getElementById("notifId");

  if (box) {
    box.className = "notification-box";
    if (type === "pending") box.classList.add("pending");
    if (type === "error") box.classList.add("error");
    if (type === "locked") box.classList.add("error");
  }
  if (icon) icon.textContent = type === "pending" ? "⏳" : type === "locked" ? "🔒" : type === "error" ? "❌" : "✅";
  if (titleEl) titleEl.textContent = title || (type === "pending" ? "Awaiting Approval" : type === "locked" ? "Account Locked" : type === "error" ? "Error" : "Success");
  if (messageEl) messageEl.textContent = message;

  if (idWrap && options.idValue) {
    document.getElementById("notifIdLabel").textContent = options.idLabel || "Your ID";
    document.getElementById("notifIdValue").textContent = options.idValue;
    idWrap.classList.add("show");
  } else {
    idWrap?.classList.remove("show");
  }

  overlay.classList.add("active");
  window.__notificationOnClose = options.onClose || null;
};

window.closeNotification = function() {
  const overlay = document.getElementById("customNotification");
  overlay?.classList.remove("active");
  const callback = window.__notificationOnClose;
  window.__notificationOnClose = null;
  callback?.();
};

window.copyNotifId = async function() {
  const value = document.getElementById("notifIdValue")?.textContent || "";
  const button = document.getElementById("notifCopy");
  try { await navigator.clipboard.writeText(value); if (button) button.textContent = "Copied ✓"; }
  catch { if (button) button.textContent = "Copy manually"; }
};

// ═══════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════
function validatePassword(password) {
  const p = String(password || "");
  return p.length >= 10 &&
    (p.match(/[A-Z]/g) || []).length >= 2 &&
    (p.match(/\d/g) || []).length >= 2 &&
    /[!@#$%^&*(),.?":{}|<>_\-+=]/.test(p);
}

function authHeaders() {
  const token = sessionStorage.getItem("p2p_sessionToken");
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function postJSON(path, payload, useAuth = false) {
  const headers = useAuth ? authHeaders() : { "Content-Type": "application/json" };
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload)
  });
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok && !data.error) data.error = `Request failed (${response.status}).`;
  return { response, data };
}

async function uploadFile(file, label) {
  if (!file) return null;
  const form = new FormData();
  form.append("file", file);
  let response, data;
  try {
    response = await fetch(`${API_BASE}/api/upload`, { method: "POST", body: form });
    data = await response.json();
  } catch { throw new Error(`Could not upload ${label}. Check your connection.`); }
  if (!response.ok || !data.success) throw new Error(data.error || `Could not upload ${label}.`);
  return data.fileName;
}

// ═══════════════════════════════════════════
// LOCKOUT COUNTDOWN UI
// ═══════════════════════════════════════════
let lockoutTimer = null;

function showLockoutBanner(form, seconds, message) {
  hideLockoutBanner(form);
  let banner = form.querySelector(".lockout-banner");
  if (!banner) {
    banner = document.createElement("div");
    banner.className = "lockout-banner";
    banner.innerHTML = `<span>🔒</span><span class="lockout-msg"></span><span class="countdown"></span>`;
    form.querySelector("h2")?.after(banner);
  }
  banner.querySelector(".lockout-msg").textContent = message;
  const countdownEl = banner.querySelector(".countdown");
  banner.classList.add("visible");

  let remaining = seconds;
  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  countdownEl.textContent = remaining > 60 ? formatTime(remaining) : `${remaining}s`;

  lockoutTimer = setInterval(() => {
    remaining--;
    if (remaining <= 0) {
      clearInterval(lockoutTimer);
      lockoutTimer = null;
      banner.classList.remove("visible");
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
    countdownEl.textContent = remaining > 60 ? formatTime(remaining) : `${remaining}s`;
  }, 1000);
}

function hideLockoutBanner(form) {
  if (lockoutTimer) { clearInterval(lockoutTimer); lockoutTimer = null; }
  const banner = form.querySelector(".lockout-banner");
  if (banner) banner.classList.remove("visible");
  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = false;
}

function formatTime(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  return `${m}m ${sec}s`;
}

// ═══════════════════════════════════════════
// LOGIN HANDLER (with rate limit + pending-approval handling)
// ═══════════════════════════════════════════
async function handleLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const identifier = form.querySelector('[name="loginIdentifier"]')?.value.trim();
  const password = form.querySelector('[name="password"]')?.value || "";

  hideLockoutBanner(form);
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Authenticating...";

  try {
    const { response, data } = await postJSON("/api/login", { identifier, password });

    // ─── 429: rate limited / locked ───
    if (response.status === 429) {
      const waitSeconds = data.retry_after || 30;
      if (data.locked) {
        window.showNotification(data.error, "locked", "Account Locked", {
          onClose: () => showLockoutBanner(form, waitSeconds, data.error)
        });
      } else {
        showLockoutBanner(form, waitSeconds, data.error);
      }
      return;
    }

    // ─── 200: success ───
    if (response.ok && data.success) {
      sessionStorage.setItem("p2p_email", data.email || "");
      sessionStorage.setItem("p2p_name", data.name || "");
      sessionStorage.setItem("p2p_role", data.role || "");
      sessionStorage.setItem("p2p_uniqueId", data.uniqueId || "");
      sessionStorage.setItem("p2p_sessionToken", data.sessionToken || "");
      sessionStorage.removeItem("p2p_userId");
      if (data.userId !== undefined && data.userId !== null && data.userId !== "" && data.userId !== 0) {
        sessionStorage.setItem("p2p_userId", String(data.userId));
      }
      if (data.grade) sessionStorage.setItem("p2p_grade", data.grade);
      if (data.school) sessionStorage.setItem("p2p_school", data.school);

      const role = String(data.role || "").toLowerCase();
      const portals = {
        admin: "admin-portal.html",
        tutor: "tutor-portal.html",
        student: "student-portal.html",
        school: "school-portal.html"
      };
      window.location.assign(portals[role] || "index.html");
      return;
    }

    // ─── 403: pending approval (tutor/school) ───
    if (response.status === 403) {
      const isPending = data.code === "PENDING_APPROVAL";
      window.showNotification(
        data.error || "Access denied.",
        isPending ? "pending" : "error",
        isPending ? "Awaiting Approval" : "Login Denied"
      );
      return;
    }

    // ─── 401: bad credentials with attempts remaining ───
    if (response.status === 401 && data.attempts_remaining !== undefined) {
      const msg = data.error + (data.attempts_remaining > 0
        ? ` (${data.attempts_remaining} attempt${data.attempts_remaining !== 1 ? 's' : ''} remaining)`
        : '');
      window.showNotification(msg, "error", "Login Failed");
      if (data.retry_after && data.retry_after > 0 && !data.locked) {
        showLockoutBanner(form, data.retry_after, `Please wait before trying again.`);
      }
      return;
    }

    window.showNotification(
      data.error || "Login failed.",
      "error",
      "Login Failed"
    );
  } catch (error) {
    window.showNotification(error.message || "Unable to connect to the server.", "error", "Connection Error");
  } finally {
    button.disabled = false;
    button.textContent = originalText || "Login";
  }
}

// ═══════════════════════════════════════════
// SIGNUP HANDLERS
// ═══════════════════════════════════════════
function showAccountCreated(form, result, roleWord) {
  const tab = form.closest(".tab-content");
  const needsApproval = Boolean(result.needsApproval);
  const emailMessage = result.emailSent
    ? "A welcome email has been sent to your email address."
    : "Your account was saved, but the welcome email could not be sent. Please keep your ID safe.";
  const message = needsApproval
    ? `Thank you for registering. Your account is awaiting admin approval. ${emailMessage}`
    : `Your account has been created and is ready to use. ${emailMessage}`;
  window.showNotification(message, needsApproval ? "pending" : "success",
    needsApproval ? "Awaiting Admin Approval" : "Account Created", {
    idLabel: result.idLabel || `${roleWord} ID`,
    idValue: result.uniqueId,
    onClose: () => {
      form.reset();
      tab?.querySelector('.toggle-btn[data-mode="login"]')?.click();
    }
  });
}

window.handleLogout = async function() {
  const email = sessionStorage.getItem("p2p_email");
  const sessionToken = sessionStorage.getItem("p2p_sessionToken");
  try {
    if (sessionToken) await postJSON("/api/logout", { email, sessionToken }, true);
  } catch {}
  sessionStorage.clear();
  window.location.href = "login.html";
};

async function handleStudentSignup(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const password = form.querySelector("#stuPwd")?.value || "";
  const confirmPassword = form.querySelector("#stuPwdVerify")?.value || "";
  const passwordError = document.getElementById("pwdError");
  if (!validatePassword(password)) {
    if (passwordError) passwordError.textContent = "Use at least 10 characters, 2 uppercase letters, 2 numbers and 1 special character.";
    return;
  }
  if (password !== confirmPassword) {
    if (passwordError) passwordError.textContent = "Passwords do not match.";
    return;
  }
  if (passwordError) passwordError.textContent = "";
  const values = new FormData(form);
  const payload = {
    userType: "student",
    firstName: values.get("firstName"), lastName: values.get("lastName"),
    age: values.get("age"), phoneNumber: values.get("phoneNumber"),
    schoolName: values.get("schoolName"), grade: values.get("grade"),
    email: values.get("email"), password,
    guardianName: values.get("guardianName"), guardianSurname: values.get("guardianSurname"),
    guardianDob: values.get("guardianDob"), guardianHouse: values.get("guardianHouse"),
    guardianStreet: values.get("guardianStreet"), guardianSuburb: values.get("guardianSuburb"),
    guardianCity: values.get("guardianCity"), guardianPostal: values.get("guardianPostal"),
    agreeTerms: values.get("agreeTerms") === "on",
    agreePopia: values.get("agreePopia") === "on",
    agreeCommercial: values.get("agreeCommercial") === "on"
  };
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Creating account...";
  try {
    const { data } = await postJSON("/api/signup", payload);
    if (data.success) showAccountCreated(form, data, "Student");
    else window.showNotification(data.error || "Registration failed.", "error", "Registration Failed");
  } catch (error) {
    window.showNotification(error.message, "error", "Connection Error");
  } finally {
    button.disabled = false;
    button.textContent = originalText || "Register Student";
  }
}

async function handleTutorSignup(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const values = new FormData(form);
  const phone = values.get("phoneNumber");
  const emergencyPhone = values.get("emergencyContactNumber");
  if (phone && emergencyPhone && phone === emergencyPhone) {
    window.showNotification("Emergency contact number cannot be the same as your own.", "error", "Validation Error");
    return;
  }
  if (!validatePassword(values.get("password"))) {
    window.showNotification("Use at least 10 characters, 2 uppercase letters, 2 numbers and 1 special character.", "error", "Validation Error");
    return;
  }
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Uploading documents...";
  try {
    const file = name => form.querySelector(`[name="${name}"]`)?.files?.[0] || null;
    const isSaCitizen = values.get("isSaCitizen") === "true";
    const [docSace, docCv, docIdCopy, docPolice, docMatric, docHighest, docBank, docSaqa] = await Promise.all([
      uploadFile(file("docSace"), "SACE certificate"),
      uploadFile(file("docCv"), "CV"),
      uploadFile(file("docIdCopy"), "ID copy"),
      uploadFile(file("docPoliceClearance"), "Police clearance"),
      uploadFile(file("docMatric"), "Matric certificate"),
      uploadFile(file("docHighestQual"), "Highest qualification"),
      uploadFile(file("docBankProof"), "Proof of bank account"),
      isSaCitizen ? Promise.resolve(null) : uploadFile(file("docSaqaDbe"), "SAQA/DBE evaluation")
    ]);
    button.textContent = "Creating account...";
    const payload = {
      userType: "tutor",
      firstName: values.get("firstName"), lastName: values.get("lastName"),
      age: values.get("age"), phoneNumber: phone, email: values.get("email"),
      password: values.get("password"), idNumber: values.get("idNumber"),
      employmentStatus: values.get("employmentStatus"),
      affiliatedInstitution: values.get("affiliatedInstitution"),
      addressHouse: values.get("addressHouse"), addressStreet: values.get("addressStreet"),
      addressSuburb: values.get("addressSuburb"), addressCity: values.get("addressCity"),
      addressPostal: values.get("addressPostal"),
      emergencyContactName: values.get("emergencyContactName"),
      emergencyContactNumber: emergencyPhone,
      isSaCitizen,
      docSace, docCv, docIdCopy, docPoliceClearance: docPolice,
      docMatric, docHighestQual: docHighest, docBankProof: docBank, docSaqaDbe: docSaqa,
      agreeTerms: values.get("agreeTerms") === "on",
      agreeCommercial: values.get("agreeCommercial") === "on"
    };
    const { data } = await postJSON("/api/signup", payload);
    if (data.success) showAccountCreated(form, data, "Teacher");
    else window.showNotification(data.error || "Registration failed.", "error", "Registration Failed");
  } catch (error) {
    window.showNotification(error.message, "error", "Registration Error");
  } finally {
    button.disabled = false;
    button.textContent = originalText || "Register Teacher";
  }
}

async function handleSchoolSignup(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const values = new FormData(form);
  if (!validatePassword(values.get("password"))) {
    window.showNotification("Use at least 10 characters, 2 uppercase letters, 2 numbers and 1 special character.", "error", "Validation Error");
    return;
  }
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Uploading documents...";
  try {
    const file = name => form.querySelector(`[name="${name}"]`)?.files?.[0] || null;
    const [docPrincipalSace, docProofRegistration, docSarsTax] = await Promise.all([
      uploadFile(file("docPrincipalSace"), "Principal SACE document"),
      uploadFile(file("docProofRegistration"), "Proof of school registration"),
      uploadFile(file("docSarsTax"), "SARS tax clearance")
    ]);
    const phases = Array.from(form.querySelectorAll('[name="phases"]:checked')).map(item => item.value).join(", ");
    button.textContent = "Creating account...";
    const payload = {
      userType: "school",
      firstName: values.get("firstName"), lastName: values.get("lastName"),
      phoneNumber: values.get("phoneNumber"), email: values.get("email"),
      password: values.get("password"),
      schoolName: values.get("schoolName"), emisNumber: values.get("emisNumber"),
      schoolType: values.get("schoolType"),
      physicalAddress: values.get("physicalAddress"),
      districtAddress: values.get("districtAddress"),
      districtCode: values.get("districtCode"),
      principalName: values.get("principalName"),
      principalEmail: values.get("principalEmail"),
      principalNumber: values.get("principalNumber"),
      academicPhases: phases,
      targetGrades: values.get("targetGrades"),
      curriculum: values.get("curriculum"),
      totalLearners: values.get("totalLearners"),
      docPrincipalSace, docProofRegistration, docSarsTax,
      agreeTerms: values.get("agreeTerms") === "on",
      agreeCommercial: values.get("agreeCommercial") === "on"
    };
    const { data } = await postJSON("/api/signup", payload);
    if (data.success) showAccountCreated(form, data, "School");
    else window.showNotification(data.error || "Registration failed.", "error", "Registration Failed");
  } catch (error) {
    window.showNotification(error.message, "error", "Registration Error");
  } finally {
    button.disabled = false;
    button.textContent = originalText || "Register School";
  }
}
