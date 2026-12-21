// ============================================
// Peer-2-Peer PRO — School Portal
// ============================================
const API_BASE = "https://damp-art-617fp2p-authentification-login.buhle-1ce.workers.dev";

// ============================================
// AUTH CHECK & INIT
// ============================================
document.addEventListener("DOMContentLoaded", () => {
  const role = sessionStorage.getItem("p2p_role");
  if (role?.toLowerCase() !== "school") {
    window.location.href = "login.html";
    return;
  }
  loadSchoolInfo();
  loadPortalData();
  initTabs();
  initTeacherSetup();
  initStudentSetup();
  initScheduleForm();
  initPolicies();
});

// ============================================
// LOAD SCHOOL INFO FROM SESSION
// ============================================
function loadSchoolInfo() {
  const data = {
    schoolName: sessionStorage.getItem("p2p_schoolName") || "Your School",
    schoolCode: sessionStorage.getItem("p2p_schoolCode") || "SC-XXXX",
    principalName: sessionStorage.getItem("p2p_principalName") || "—",
    districtCode: sessionStorage.getItem("p2p_districtCode") || "—",
    location: sessionStorage.getItem("p2p_location") || "—",
    adminName: sessionStorage.getItem("p2p_name") || "—",
    adminEmail: sessionStorage.getItem("p2p_email") || "—",
    adminPhone: sessionStorage.getItem("p2p_phone") || "—",
    emisNumber: sessionStorage.getItem("p2p_emisNumber") || "—",
    schoolType: sessionStorage.getItem("p2p_schoolType") || "—",
    physicalAddress: sessionStorage.getItem("p2p_physicalAddress") || "—",
    districtAddress: sessionStorage.getItem("p2p_districtAddress") || "—",
    principalEmail: sessionStorage.getItem("p2p_principalEmail") || "—",
    principalPhone: sessionStorage.getItem("p2p_principalPhone") || "—"
  };

  // Header
  document.getElementById("schoolName").textContent = data.schoolName;
  document.getElementById("schoolCode").textContent = data.schoolCode;
  document.getElementById("principalName").textContent = data.principalName;
  document.getElementById("districtCode").textContent = data.districtCode;
  document.getElementById("schoolLocation").textContent = data.location;
  document.getElementById("adminName").textContent = data.adminName;
  document.getElementById("adminEmail").textContent = data.adminEmail;
  document.getElementById("adminEmail").href = `mailto:${data.adminEmail}`;
  document.getElementById("adminPhone").textContent = data.adminPhone;
  document.getElementById("navUserBadge").textContent = `🏫 ${data.schoolName}`;

  // Overview
  document.getElementById("ovSchoolName").textContent = data.schoolName;
  document.getElementById("ovEmis").textContent = data.emisNumber;
  document.getElementById("ovSchoolType").textContent = data.schoolType;
  document.getElementById("ovDistrict").textContent = data.districtCode;
  document.getElementById("ovAddress").textContent = data.physicalAddress;
  document.getElementById("ovDistrictAddress").textContent = data.districtAddress;
  document.getElementById("ovPrincipalName").textContent = data.principalName;
  document.getElementById("ovPrincipalEmail").textContent = data.principalEmail;
  document.getElementById("ovPrincipalPhone").textContent = data.principalPhone;

  // Student info box
  document.getElementById("studentSchoolCode").textContent = data.schoolCode;
}

// ============================================
// LOAD PORTAL DATA FROM LOCALSTORAGE
// ============================================
function loadPortalData() {
  const schoolCode = sessionStorage.getItem("p2p_schoolCode") || "SC-XXXX";

  // Teachers
  const teachers = JSON.parse(localStorage.getItem(`teachers_${schoolCode}`) || "[]");
  renderTeachers(teachers);
  document.getElementById("statTeachers").textContent = teachers.length;

  // Students
  const studentData = JSON.parse(localStorage.getItem(`students_${schoolCode}`) || "{}");
  if (studentData.count) {
    document.getElementById("studentCount").value = studentData.count;
    document.getElementById("academicYear").value = studentData.year || "2026";
    document.getElementById("studentInfoBox").style.display = "flex";
    document.getElementById("studentInfoText").textContent = `${studentData.count} students registered for ${studentData.year || "2026"}`;
    document.getElementById("statStudents").textContent = studentData.count;
  }

  // Schedules
  const schedules = JSON.parse(localStorage.getItem(`schedules_${schoolCode}`) || "[]");
  renderSchedules(schedules);
  document.getElementById("statClasses").textContent = schedules.length;

  // Policies
  const policies = JSON.parse(localStorage.getItem(`policies_${schoolCode}`) || "{}");
  if (policies.usage) document.getElementById("policyUsage").value = policies.usage;
  if (policies.conduct) document.getElementById("policyConduct").value = policies.conduct;
  if (policies.assessment) document.getElementById("policyAssessment").value = policies.assessment;
  if (policies.parent) document.getElementById("policyParent").value = policies.parent;
  if (policies.additional) document.getElementById("policyAdditional").value = policies.additional;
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
      document.getElementById(`panel-${tab.dataset.tab}`).classList.add("active");
    });
  });
}

// ============================================
// TEACHER SETUP
// ============================================
function initTeacherSetup() {
  document.getElementById("generateTeacherRows").addEventListener("click", () => {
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
        <div class="input-group">
          <label>First Name *</label>
          <input type="text" name="t_firstName_${i}" required>
        </div>
        <div class="input-group">
          <label>Surname *</label>
          <input type="text" name="t_surname_${i}" required>
        </div>
        <div class="input-group">
          <label>Phone *</label>
          <input type="tel" name="t_phone_${i}" placeholder="082 123 4567" required>
        </div>
        <div class="input-group">
          <label>Email *</label>
          <input type="email" name="t_email_${i}" required>
        </div>
      `;
      container.appendChild(row);
    }
    document.getElementById("saveTeachers").style.display = "block";
  });

  document.getElementById("saveTeachers").addEventListener("click", saveTeachers);
}

function saveTeachers() {
  const schoolCode = sessionStorage.getItem("p2p_schoolCode");
  const count = parseInt(document.getElementById("teacherCount").value);
  const teachers = [];
  let valid = true;

  for (let i = 1; i <= count; i++) {
    const firstName = document.querySelector(`[name="t_firstName_${i}"]`)?.value.trim();
    const surname = document.querySelector(`[name="t_surname_${i}"]`)?.value.trim();
    const phone = document.querySelector(`[name="t_phone_${i}"]`)?.value.trim();
    const email = document.querySelector(`[name="t_email_${i}"]`)?.value.trim();

    if (!firstName || !surname || !phone || !email) {
      valid = false;
      break;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      valid = false;
      break;
    }

    teachers.push({ firstName, surname, phone, email, status: "pending", addedAt: Date.now() });
  }

  if (!valid) {
    showNotification("Please fill all teacher fields correctly.", "error", "Validation Error");
    return;
  }

  localStorage.setItem(`teachers_${schoolCode}`, JSON.stringify(teachers));
  renderTeachers(teachers);
  document.getElementById("statTeachers").textContent = teachers.length;
  showNotification(`${teachers.length} teacher(s) saved successfully!`, "success", "Teachers Saved");
}

function renderTeachers(teachers) {
  const tbody = document.getElementById("teachersBody");
  if (!teachers.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">No teachers registered yet.</td></tr>';
    return;
  }
  tbody.innerHTML = teachers.map((t, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${t.firstName}</td>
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
  document.getElementById("saveStudents").addEventListener("click", () => {
    const count = parseInt(document.getElementById("studentCount").value);
    const year = document.getElementById("academicYear").value;
    const schoolCode = sessionStorage.getItem("p2p_schoolCode");

    if (!count || count < 1) {
      showNotification("Please enter a valid student count.", "error", "Invalid Count");
      return;
    }

    localStorage.setItem(`students_${schoolCode}`, JSON.stringify({ count, year }));
    document.getElementById("studentInfoBox").style.display = "flex";
    document.getElementById("studentInfoText").textContent = `${count} students registered for ${year}`;
    document.getElementById("statStudents").textContent = count;
    showNotification(`Student count saved: ${count} learners for ${year}.`, "success", "Students Saved");
  });
}

// ============================================
// CLASS SCHEDULES
// ============================================
function initScheduleForm() {
  document.getElementById("scheduleForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    const schoolCode = sessionStorage.getItem("p2p_schoolCode");

    const schedule = {
      id: Date.now(),
      day: form.day.value,
      date: form.date.value,
      startTime: form.startTime.value,
      endTime: form.endTime.value,
      classRoom: form.classRoom.value,
      grade: form.grade.value,
      subject: form.subject.value,
      topic: form.topic.value
    };

    const schedules = JSON.parse(localStorage.getItem(`schedules_${schoolCode}`) || "[]");
    schedules.push(schedule);
    localStorage.setItem(`schedules_${schoolCode}`, JSON.stringify(schedules));

    renderSchedules(schedules);
    document.getElementById("statClasses").textContent = schedules.length;
    form.reset();
    showNotification("Class added to schedule!", "success", "Schedule Updated");
  });
}

function renderSchedules(schedules) {
  const tbody = document.getElementById("schedulesBody");
  if (!schedules.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty">No classes scheduled yet.</td></tr>';
    return;
  }
  tbody.innerHTML = schedules.map(s => `
    <tr>
      <td>${s.day}</td>
      <td>${s.date}</td>
      <td>${s.startTime} - ${s.endTime}</td>
      <td>${s.classRoom}</td>
      <td>${s.grade}</td>
      <td>${s.subject}</td>
      <td>${s.topic}</td>
      <td><button class="delete-btn" onclick="deleteSchedule(${s.id})">🗑️</button></td>
    </tr>
  `).join("");
}

window.deleteSchedule = function(id) {
  const schoolCode = sessionStorage.getItem("p2p_schoolCode");
  let schedules = JSON.parse(localStorage.getItem(`schedules_${schoolCode}`) || "[]");
  schedules = schedules.filter(s => s.id !== id);
  localStorage.setItem(`schedules_${schoolCode}`, JSON.stringify(schedules));
  renderSchedules(schedules);
  document.getElementById("statClasses").textContent = schedules.length;
  showNotification("Class removed from schedule.", "success", "Schedule Updated");
};

// ============================================
// POLICIES
// ============================================
function initPolicies() {
  document.getElementById("savePolicies").addEventListener("click", () => {
    const schoolCode = sessionStorage.getItem("p2p_schoolCode");
    const policies = {
      usage: document.getElementById("policyUsage").value,
      conduct: document.getElementById("policyConduct").value,
      assessment: document.getElementById("policyAssessment").value,
      parent: document.getElementById("policyParent").value,
      additional: document.getElementById("policyAdditional").value,
      updatedAt: Date.now()
    };

    localStorage.setItem(`policies_${schoolCode}`, JSON.stringify(policies));
    showNotification("School policies saved successfully!", "success", "Policies Saved");
  });
}

// ============================================
// NOTIFICATION
// ============================================
function showNotification(message, type = "success", title = "") {
  const overlay = document.getElementById("customNotification");
  const box = overlay.querySelector(".notification-box");
  const icon = document.getElementById("notifIcon");
  const titleEl = document.getElementById("notifTitle");
  const messageEl = document.getElementById("notifMessage");

  box.className = "notification-box";
  if (type === "error") box.style.borderTopColor = "var(--error-red)";
  else box.style.borderTopColor = "var(--pro-green)";

  icon.textContent = type === "error" ? "❌" : "✅";
  titleEl.textContent = title || (type === "error" ? "Error" : "Success");
  messageEl.textContent = message;

  overlay.classList.add("active");
}

window.closeNotification = function() {
  document.getElementById("customNotification").classList.remove("active");
};

// ============================================
// LOGOUT
// ============================================
window.handleLogout = async function() {
  const email = sessionStorage.getItem("p2p_email");
  const sessionId = sessionStorage.getItem("p2p_sessionId");
  try {
    if (email && sessionId) {
      await fetch(`${API_BASE}/api/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, sessionId })
      });
    }
  } catch {}
  sessionStorage.clear();
  window.location.href = "login.html";
};
