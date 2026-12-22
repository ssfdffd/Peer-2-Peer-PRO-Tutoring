// Peer-2-Peer PRO login and registration frontend — SECURED VERSION
const API_BASE = "https://auth.peer-2-peer.co.za";

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".tab-btn").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(item => item.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      document.getElementById(`${button.dataset.tab}-tab`)?.classList.add("active");
    });
  });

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

  document.querySelectorAll('form[id$="LoginForm"]').forEach(form => form.addEventListener("submit", handleLogin));
  document.getElementById("studentSignupForm")?.addEventListener("submit", handleStudentSignup);
  document.getElementById("tutorSignupForm")?.addEventListener("submit", handleTutorSignup);
  document.getElementById("schoolSignupForm")?.addEventListener("submit", handleSchoolSignup);
});

// ============================================
// NOTIFICATIONS
// ============================================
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
  }
  if (icon) icon.textContent = type === "pending" ? "⏳" : type === "error" ? "❌" : "✅";
  if (titleEl) titleEl.textContent = title || (type === "pending" ? "Awaiting Approval" : type === "error" ? "Error" : "Success");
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

// ============================================
// HELPERS
// ============================================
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
  const sessionId = sessionStorage.getItem("p2p_sessionId");
  const sessionToken = sessionStorage.getItem("p2p_sessionToken");
  try {
    if (sessionToken) await postJSON("/api/logout", { email, sessionId, sessionToken }, true);
    else if (email && sessionId) await postJSON("/api/logout", { email, sessionId });
  } catch {}
  sessionStorage.clear();
  window.location.href = "login.html";
};

// ============================================
// LOGIN HANDLER
// ============================================
async function handleLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const identifier = form.querySelector('[name="loginIdentifier"]')?.value.trim();
  const password = form.querySelector('[name="password"]')?.value || "";

  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Authenticating...";

  try {
    const { response, data } = await postJSON("/api/login", { identifier, password });

    if (response.ok && data.success) {
      sessionStorage.setItem("p2p_email", data.email || "");
      sessionStorage.setItem("p2p_name", data.name || "");
      sessionStorage.setItem("p2p_role", data.role || "");
      sessionStorage.setItem("p2p_uniqueId", data.uniqueId || "");
      sessionStorage.setItem("p2p_sessionId", data.sessionId || "");
      sessionStorage.setItem("p2p_sessionToken", data.sessionToken || "");

      if (data.userId !== undefined && data.userId !== null && data.userId !== "") {
        sessionStorage.setItem("p2p_userId", String(data.userId));
      } else {
        sessionStorage.removeItem("p2p_userId");
      }

      if (data.grade) sessionStorage.setItem("p2p_grade", data.grade);
      if (data.school) sessionStorage.setItem("p2p_school", data.school);

      const role = String(data.role || "").toLowerCase();

      if (role === "school" && !sessionStorage.getItem("p2p_userId")) {
        window.showNotification(
          "Login succeeded but the server did not return your user ID. Please contact support.",
          "error", "Portal Error"
        );
        button.disabled = false;
        button.textContent = originalText || "Login";
        return;
      }

      const portals = {
        admin: "admin-portal.html",
        tutor: "tutor-portal.html",
        student: "student-portal.html",
        school: "school-portal.html"
      };

      window.location.assign(portals[role] || "index.html");
      return;
    }

    window.showNotification(
      data.error || "Login failed.",
      response.status === 403 ? "pending" : "error",
      response.status === 403 ? "Awaiting Approval" : "Login Failed"
    );
  } catch (error) {
    window.showNotification(error.message || "Unable to connect to the server.", "error", "Connection Error");
  } finally {
    button.disabled = false;
    button.textContent = originalText || "Login";
  }
}

// ============================================
// STUDENT SIGNUP
// ============================================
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

// ============================================
// TEACHER SIGNUP
// ============================================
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

// ============================================
// SCHOOL SIGNUP
// ============================================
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
