// Peer-2-Peer PRO — School Portal (final)
const API_BASE = "https://schools.buhle-1ce.workers.dev";

// Every school endpoint needs the session token saved at login
async function authFetch(url, options = {}) {
  const token = sessionStorage.getItem("p2p_sessionToken");
  const res = await fetch(url, {
    ...options,
    headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` }
  });
  // Only 401 means the session ended. 403 is a legitimate "not allowed" — let callers show it.
  if (res.status === 401) {
    sessionStorage.clear();
    window.location.replace("login.html");
    return new Promise(() => {});
  }
  return res;
}

document.addEventListener("DOMContentLoaded", () => {
  const role = sessionStorage.getItem("p2p_role");
  if (role?.toLowerCase() !== "school" || !sessionStorage.getItem("p2p_sessionToken")) {
    window.location.href = "login.html";
    return;
  }

  const schoolUserId = sessionStorage.getItem("p2p_userId");
  if (schoolUserId === null || schoolUserId === "") {
    showNotification("No school user ID found. Please log in again.", "error", "Session Error");
    setTimeout(() => window.location.href = "login.html", 2000);
    return;
  }

  initTabs();
  if (API_BASE.includes("YOUR-SUBDOMAIN")) {
    showNotification("Set API_BASE in school-portal.js to your Worker URL.", "error", "Setup needed");
    return;
  }

  loadSchoolPortal(schoolUserId);
  initTeacherSetup();
  initStudentSetup();
  initScheduleForm();
  initPayment();
  initExtras();
});

// ============================================
// 🏫 LOAD ALL SCHOOL DATA
// ============================================
async function loadSchoolPortal(schoolUserId) {
  try {
    const res = await authFetch(`${API_BASE}/api/school/get-profile?schoolUserId=${encodeURIComponent(schoolUserId)}`);
    if (!res.ok) {
      showNotification(`Server returned ${res.status}. Could not load school profile.`, "error", "Load Error");
      return;
    }
    const data = await res.json();
    if (!data.success) {
      showNotification(data.error || "Failed to load school data.", "error", "Error");
      return;
    }

    fillSchoolInfo(data.school, data.user);
    fillStats(data.stats);
    setText("statStatus", data.user.access === "granted" ? "Active" : "Pending");
    sessionStorage.setItem("p2p_uniqueId", data.user.uniqueId);
    document.querySelectorAll('[name="schoolCode"]').forEach(i => i.value = data.user.uniqueId);
    fillStudentInfo(data.stats);

    await loadTeachers(schoolUserId);
    await loadSchedules(schoolUserId);
    await loadPaymentRate();
    await loadPaymentHistory(schoolUserId);
  } catch (error) {
    console.error("Failed to load school portal:", error);
    showNotification("Failed to connect to server.", "error", "Connection Error");
  }
}

// ============================================
// 🏫 FILL SCHOOL INFO
// ============================================
function fillSchoolInfo(school, user) {
  const s = school || {};
  const u = user || {};

  setText("schoolName", s.school_name || "Your School");
  setText("schoolCode", u.uniqueId || "—");
  setText("principalName", s.principal_name || "—");
  setText("districtCode", s.district_code || "—");
  setText("schoolLocation", s.physical_address || "—");
  setText("adminName", `${s.admin_first_name || ""} ${s.admin_last_name || ""}`.trim() || "—");
  setText("adminEmail", u.email || "—");
  setText("adminPhone", s.phone_number || "—");
  setText("navUserBadge", `🏫 ${s.school_name || "School"}`);

  const adminEmailLink = document.getElementById("adminEmail");
  if (adminEmailLink && u.email) adminEmailLink.href = `mailto:${u.email}`;

  setText("ovSchoolName", s.school_name || "—");
  setText("ovEmis", s.emis_number || "—");
  setText("ovSchoolType", s.school_type || "—");
  setText("ovDistrict", s.district_code || "—");
  setText("ovAddress", s.physical_address || "—");
  setText("ovDistrictAddress", s.district_address || "—");
  setText("ovPrincipalName", s.principal_name || "—");
  setText("ovPrincipalEmail", s.principal_email || "—");
  setText("ovPrincipalPhone", s.principal_number || "—");
}

function fillStats(stats) {
  setText("statTeachers", stats?.teachers || 0);
  setText("statStudents", stats?.students || 0);
  setText("statClasses", stats?.schedules || 0);
}

function fillStudentInfo(stats) {
  if (stats?.students > 0) {
    const countInput = document.getElementById("studentCount");
    const yearInput = document.getElementById("academicYear");
    const infoBox = document.getElementById("studentInfoBox");
    const infoText = document.getElementById("studentInfoText");

    if (countInput) countInput.value = stats.students;
    if (yearInput) yearInput.value = stats.academicYear || "2026";
    if (infoBox) infoBox.style.display = "flex";
    if (infoText) infoText.textContent = `${stats.students} students registered for ${stats.academicYear || "2026"}`;
    const codeEl = document.getElementById("studentSchoolCode");
    if (codeEl) codeEl.textContent = sessionStorage.getItem("p2p_uniqueId") || "—";
  }
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

// ============================================
// LOAD RELATED DATA
// ============================================
async function loadTeachers() {
  try {
    const res = await authFetch(`${API_BASE}/api/school/get-teachers`);
    const data = await res.json();
    if (data.success) renderTeachers(clean(data.teachers));
  } catch (e) { console.error("Failed to load teachers:", e); }
}

async function loadSchedules() {
  try {
    const res = await authFetch(`${API_BASE}/api/school/get-schedules`);
    const data = await res.json();
    if (data.success) renderSchedules(clean(data.schedules));
  } catch (e) { console.error("Failed to load schedules:", e); }
}

async function loadPaymentRate() {
  try {
    const res = await authFetch(`${API_BASE}/api/payment/rate`);
    const data = await res.json();
    if (data.success && data.rate) {
      const rateInput = document.getElementById("paymentRate");
      if (rateInput) {
        rateInput.value = data.rate;
        rateInput.dataset.rate = data.rate;
      }
      calculatePaymentTotal();
    }
  } catch (e) { console.error("Rate fetch failed:", e); }
}

async function loadPaymentHistory() {
  try {
    const res = await authFetch(`${API_BASE}/api/payment/get-history`);
    const data = await res.json();
    if (data.success) {
      renderPayments(clean(data.payments));
      // If we returned from Paystack, pending rows may flip shortly
      const params = new URLSearchParams(location.search);
      if (params.has("reference") || params.has("trxref")) {
        setTimeout(() => loadPaymentHistory(), 4000);
        history.replaceState({}, document.title, location.pathname);
      }
    }
  } catch (e) { console.error("Failed to load payments:", e); }
}

// ============================================
// TABS
// ============================================
function initTabs() {
  document.querySelectorAll(".portal-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".portal-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`panel-${tab.dataset.tab}`)?.classList.add("active");
    });
  });
}

// ============================================
// TEACHER SETUP
// ============================================
function initTeacherSetup() {
  document.getElementById("generateTeacherRows")?.addEventListener("click", () => {
    const count = parseInt(document.getElementById("teacherCount").value);
    if (!count || count < 1 || count > 500) {
      showNotification("Please enter a valid number between 1 and 500.", "error", "Invalid Count");
      return;
    }
    const container = document.getElementById("teacherFormContainer");
    container.innerHTML = "";
    for (let i = 1; i <= count; i++) {
      const row = document.createElement("div");
      row.className = "teacher-row";
      row.innerHTML = `
        <div class="row-number">#${i}</div>
        <div class="input-group"><label>First Name *</label><input type="text" name="t_firstName_${i}" required></div>
        <div class="input-group"><label>Surname *</label><input type="text" name="t_surname_${i}" required></div>
        <div class="input-group"><label>Phone *</label><input type="tel" name="t_phone_${i}" placeholder="082 123 4567" required></div>
        <div class="input-group"><label>Email *</label><input type="email" name="t_email_${i}" required></div>
      `;
      container.appendChild(row);
    }
    document.getElementById("saveTeachers").style.display = "inline-flex";
  });

  document.getElementById("saveTeachers")?.addEventListener("click", saveTeachers);
}

async function saveTeachers() {
  const count = parseInt(document.getElementById("teacherCount").value);
  const teachers = [];
  let valid = true;

  for (let i = 1; i <= count; i++) {
    const firstName = document.querySelector(`[name="t_firstName_${i}"]`)?.value.trim();
    const surname = document.querySelector(`[name="t_surname_${i}"]`)?.value.trim();
    const phone = document.querySelector(`[name="t_phone_${i}"]`)?.value.trim();
    const email = document.querySelector(`[name="t_email_${i}"]`)?.value.trim();

    if (!firstName || !surname || !phone || !email) { valid = false; break; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { valid = false; break; }
    teachers.push({ firstName, surname, phone, email });
  }

  if (!valid) {
    showNotification("Please fill all teacher fields correctly.", "error", "Validation Error");
    return;
  }

  try {
    const res = await authFetch(`${API_BASE}/api/school/save-teachers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teachers })
    });
    const data = await res.json();
    if (data.success) {
      await loadTeachers();
      showNotification(`${teachers.length} teacher(s) saved successfully!`, "success", "Teachers Saved");
    } else {
      showNotification(data.error || "Failed to save teachers.", "error", "Error");
    }
  } catch (e) {
    showNotification("Connection error.", "error", "Error");
  }
}

function renderTeachers(teachers) {
  const tbody = document.getElementById("teachersBody");
  if (!tbody) return;
  if (!teachers.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">No teachers registered yet.</td></tr>';
    return;
  }
  tbody.innerHTML = teachers.map((t, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${t.first_name}</td>
      <td>${t.surname}</td>
      <td>${t.phone}</td>
      <td>${t.email}</td>
      <td><span class="status-badge ${t.status === "active" ? "active" : "pending"}">${t.status}</span></td>
    </tr>
  `).join("");
}

// ============================================
// STUDENT SETUP
// ============================================
function initStudentSetup() {
  document.getElementById("saveStudents")?.addEventListener("click", async () => {
    const count = parseInt(document.getElementById("studentCount").value);
    const year = document.getElementById("academicYear").value;

    if (!count || count < 1) {
      showNotification("Please enter a valid student count.", "error", "Invalid Count");
      return;
    }

    try {
      const res = await authFetch(`${API_BASE}/api/school/save-students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count, year })
      });
      const data = await res.json();
      if (data.success) {
        document.getElementById("studentInfoBox").style.display = "flex";
        document.getElementById("studentInfoText").textContent = `${count} students registered for ${year}`;
        setText("statStudents", count);
        showNotification(`Student count saved: ${count} learners for ${year}.`, "success", "Students Saved");
      } else {
        showNotification(data.error || "Failed to save.", "error", "Error");
      }
    } catch (e) {
      showNotification("Connection error.", "error", "Error");
    }
  });
}

// ============================================
// CLASS SCHEDULES
// ============================================
function initScheduleForm() {
  document.getElementById("scheduleForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const schedule = {
      day: form.day.value, date: form.date.value,
      startTime: form.startTime.value, endTime: form.endTime.value,
      classRoom: form.classRoom.value, grade: form.grade.value,
      subject: form.subject.value, topic: form.topic.value
    };

    try {
      const res = await authFetch(`${API_BASE}/api/school/save-schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schedule })
      });
      const data = await res.json();
      if (data.success) {
        await loadSchedules();
        form.reset();
        showNotification("Class added to schedule!", "success", "Schedule Updated");
      } else {
        showNotification(data.error || "Failed to save.", "error", "Error");
      }
    } catch (e) {
      showNotification("Connection error.", "error", "Error");
    }
  });
}

function renderSchedules(schedules) {
  const tbody = document.getElementById("schedulesBody");
  if (!tbody) return;
  if (!schedules.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty">No classes scheduled yet.</td></tr>';
    return;
  }
  tbody.innerHTML = schedules.map(s => `
    <tr>
      <td>${s.day}</td>
      <td>${s.date}</td>
      <td>${s.start_time} - ${s.end_time}</td>
      <td>${s.class_room}</td>
      <td>${s.grade}</td>
      <td>${s.subject}</td>
      <td>${s.topic}</td>
      <td><button class="delete-btn" onclick="deleteSchedule(${s.id})">🗑️</button></td>
    </tr>
  `).join("");
}

window.deleteSchedule = async function(id) {
  try {
    const res = await authFetch(`${API_BASE}/api/school/delete-schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduleId: id })
    });
    const data = await res.json();
    if (data.success) {
      await loadSchedules();
      showNotification("Class removed from schedule.", "success", "Schedule Updated");
    } else {
      showNotification(data.error || "Failed to delete.", "error", "Error");
    }
  } catch (e) {
    showNotification("Connection error.", "error", "Error");
  }
};

// ============================================
// 💳 PAYMENT
// ============================================
function calculatePaymentTotal() {
  const learners = parseInt(document.getElementById("paymentLearners")?.value) || 0;
  const rate = parseFloat(document.getElementById("paymentRate")?.value) || 0;
  const totalInput = document.getElementById("paymentTotal");
  if (!totalInput) return;
  const total = learners * rate;
  totalInput.value = total > 0 ? `R ${total.toFixed(2)}` : "";
}

function initPayment() {
  document.getElementById("paymentLearners")?.addEventListener("input", calculatePaymentTotal);
  document.getElementById("paymentRate")?.addEventListener("input", calculatePaymentTotal);
  document.getElementById("initiatePayment")?.addEventListener("click", initiatePayment);
}

async function initiatePayment() {
  const learners = parseInt(document.getElementById("paymentLearners").value);
  const rate = parseFloat(document.getElementById("paymentRate").value);

  if (!learners || !rate || learners < 1 || rate < 1) {
    showNotification("Please enter valid learner count and rate.", "error", "Validation Error");
    return;
  }

  const button = document.getElementById("initiatePayment");
  button.disabled = true;
  button.textContent = "Processing…";

  try {
    const res = await authFetch(`${API_BASE}/api/payment/initialize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        learnerCount: learners,
        callbackUrl: location.href.split("?")[0]
      })
    });
    const data = await res.json();
    if (data.success) {
      showNotification(`Redirecting to Paystack… Amount: R ${Number(data.amount).toFixed(2)}`, "success", "Payment Initiated");
      setTimeout(() => { window.location.href = data.authorizationUrl; }, 1200);
    } else {
      showNotification(data.error || "Failed to initialize payment.", "error", "Payment Error");
    }
  } catch (e) {
    showNotification("Connection error.", "error", "Error");
  } finally {
    button.disabled = false;
    button.textContent = "💳 Proceed to Payment";
  }
}

function renderPayments(payments) {
  const tbody = document.getElementById("paymentsBody");
  if (!tbody) return;
  if (!payments.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">No payments yet.</td></tr>';
    return;
  }
  tbody.innerHTML = payments.map(p => {
    const date = new Date(p.created_at * 1000).toLocaleDateString();
    const statusClass = p.status === "completed" ? "completed" : "pending";
    return `
      <tr>
        <td>${date}</td>
        <td>${p.reference}</td>
        <td>${p.learner_count}</td>
        <td>R ${Number(p.rate_per_learner).toFixed(2)}</td>
        <td>R ${Number(p.total_amount).toFixed(2)}</td>
        <td><span class="status-badge ${statusClass}">${p.status}</span></td>
      </tr>
    `;
  }).join("");
}

// ============================================
// NOTIFICATIONS
// ============================================
function showNotification(message, type = "success", title = "") {
  const overlay = document.getElementById("customNotification");
  if (!overlay) { alert(message); return; }
  const box = overlay.querySelector(".notification-box");
  const icon = document.getElementById("notifIcon");
  const titleEl = document.getElementById("notifTitle");
  const messageEl = document.getElementById("notifMessage");

  if (box) box.style.borderTopColor = type === "error" ? "var(--red)" : "var(--pro-green)";
  if (icon) icon.textContent = type === "error" ? "❌" : "✅";
  if (titleEl) titleEl.textContent = title || (type === "error" ? "Error" : "Success");
  if (messageEl) messageEl.textContent = message;

  overlay.classList.add("active");
}

window.closeNotification = function() {
  document.getElementById("customNotification")?.classList.remove("active");
};

// ============================================
// LOGOUT
// ============================================
window.handleLogout = async function() {
  const sessionToken = sessionStorage.getItem("p2p_sessionToken");
  try {
    if (sessionToken) {
      await fetch(`${API_BASE}/api/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken })
      });
    }
  } catch {}
  sessionStorage.clear();
  window.location.href = "login.html";
};

// ============================================
// UPLOADS: updates + recordings to R2 (multipart)
// ============================================
function clean(rows) {
  const esc = v => typeof v === "string" ? v.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`) : v;
  return (rows || []).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, esc(v)])));
}

async function api(path, options) {
  const res = await authFetch(`${API_BASE}/api/school/${path}`, options);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Request failed");
  return data;
}
const post = (path, body) =>
  api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

async function uploadForm(form, kind) {
  const file = form.file.files[0];
  if (!file || !file.size) { showNotification("Choose a file first.", "error", "No file"); return; }
  const schoolCode = form.schoolCode.value.trim();
  if (!schoolCode) { showNotification("School code missing — reload the page.", "error", "Missing code"); return; }

  const button = form.querySelector("button[type='submit']") || form.querySelector("button");
  const originalLabel = button.textContent;
  button.disabled = true;

  try {
    const { key, uploadId } = await post("upload/start", {
      kind, fileName: file.name, type: file.type || "application/octet-stream"
    });

    const CHUNK = 10 * 1024 * 1024;
    const totalParts = Math.max(1, Math.ceil(file.size / CHUNK));
    const parts = [];

    for (let n = 1; n <= totalParts; n++) {
      button.textContent = `Uploading ${Math.round(((n - 1) / totalParts) * 100)}%`;
      const q = new URLSearchParams({ key, uploadId, n });
      const partRes = await api(`upload/part?${q}`, {
        method: "PUT",
        body: file.slice((n - 1) * CHUNK, n * CHUNK)
      });
      parts.push(partRes.part);
    }

    const meta = Object.fromEntries(new FormData(form));
    delete meta.file;
    await post("upload/finish", { key, uploadId, parts, meta });

    // keep the school code for the next upload
    form.reset();
    if (form.schoolCode) form.schoolCode.value = schoolCode;

    showNotification(kind === "recordings" ? "Recording uploaded." : "Update sent.", "success", "Uploaded");
    await loadExtras();
  } catch (e) {
    console.error("Upload failed:", e);
    showNotification(e.message || "Upload failed.", "error", "Upload failed");
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

// ============================================
// UPDATES / RECORDINGS / STATS TABLES
// ============================================
function fillRows(id, rows, cells, empty) {
  const body = document.getElementById(id);
  if (!body) return;
  const table = body.closest("table");
  const cols = table ? table.querySelectorAll("thead th").length : 1;
  body.innerHTML = rows.length
    ? rows.map(r => `<tr>${cells(r).map(c => `<td>${c}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${cols}" class="empty">${empty}</td></tr>`;
}

async function loadExtras() {
  try {
    const [u, r, s] = await Promise.all(["get-updates", "get-recordings", "get-stats"].map(p => api(p)));

    const openBtn = x =>
      `<button class="btn ghost" data-key="${x.file_key}" style="padding:6px 12px;font-size:.82rem;">Open</button>`;

    fillRows("updatesBody", clean(u.items), x => [
      new Date(x.created_at * 1000).toLocaleDateString(),
      x.title,
      x.school_code,
      x.file_name,
      openBtn(x)
    ], "No updates sent yet.");

    fillRows("recordingsBody", clean(r.items), x => [
      x.class_date,
      `${x.start_time} - ${x.end_time}`,
      x.grade,
      x.class_name,
      x.topic,
      openBtn(x)
    ], "No recordings yet.");

    const att = clean(s.attendance), prac = clean(s.practice);
    fillRows("attendanceBody", att, x => [x.grade, x.total, x.classes], "No attendance recorded yet.");
    fillRows("practiceBody", prac, x => [x.grade, x.total, x.learners], "No practice recorded yet.");

    const sum = a => a.reduce((t, x) => t + Number(x.total || 0), 0);
    const top = a => (a[0] && Number(a[0].total) > 0) ? a[0].grade : "none yet";
    setText("overallStats",
      `Attendance: ${sum(att)} (highest: ${top(att)}). Practice sessions: ${sum(prac)} (highest: ${top(prac)}).`);
  } catch (e) {
    console.error("Failed to load updates, recordings or stats:", e);
  }
}

function initExtras() {
  document.getElementById("updateForm")?.addEventListener("submit", e => {
    e.preventDefault();
    uploadForm(e.target, "updates");
  });
  document.getElementById("recordingForm")?.addEventListener("submit", e => {
    e.preventDefault();
    uploadForm(e.target, "recordings");
  });

  document.addEventListener("click", async e => {
    const doc = e.target.dataset?.doc;
    const key = e.target.dataset?.key;

    if (doc) {
      const frame = document.getElementById("policyFrame");
      frame.src = doc;
      frame.addEventListener("load", tidyFrame, { once: true });
    }

    if (key) {
      const tab = window.open("", "_blank");
      try {
        const data = await api(`file-link?key=${encodeURIComponent(key)}`);
        tab.location = data.url;
      } catch (err) {
        tab.close();
        showNotification(err.message, "error");
      }
    }
  });

  loadExtras();
}

// Hide nav/footer inside embedded policy pages so it looks clean & read-only
function tidyFrame() {
  const frame = document.getElementById("policyFrame");
  try {
    const d = frame.contentDocument;
    if (!d || !d.head) return;
    d.head.insertAdjacentHTML("beforeend", `
      <style>
        nav, header, footer, #navbar, .glass-nav, .navbar, .footer, .site-header, .site-footer
        { display: none !important; }
        body { padding-top: 0 !important; margin-top: 0 !important; }
      </style>`);
  } catch (e) { /* cross-origin — ignore */ }
}
