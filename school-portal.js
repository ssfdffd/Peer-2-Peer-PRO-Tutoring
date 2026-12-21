// Peer-2-Peer PRO — School Portal
const API_BASE = "https://damp-art-617fp2p-authentification-login.buhle-1ce.workers.dev";
const PAYSTACK_PUBLIC_KEY = "pk_test_YOUR_PAYSTACK_PUBLIC_KEY"; // Replace with your key

document.addEventListener("DOMContentLoaded", () => {
  const role = sessionStorage.getItem("p2p_role");
  if (role?.toLowerCase() !== "school") {
    window.location.href = "login.html";
    return;
  }
  
  const schoolUserId = sessionStorage.getItem("p2p_userId");
  if (!schoolUserId) {
    window.location.href = "login.html";
    return;
  }

  initTabs();
  loadSchoolPortal(schoolUserId);
  initTeacherSetup();
  initStudentSetup();
  initScheduleForm();
  initPolicies();
  initPayment();
});

// ============================================
// LOAD ALL DATA FROM DATABASE
// ============================================
async function loadSchoolPortal(schoolUserId) {
  try {
    const res = await fetch(`${API_BASE}/api/school/get-profile?schoolUserId=${schoolUserId}`);
    const data = await res.json();

    if (!data.success) {
      showNotification(data.error || "Failed to load school data.", "error", "Error");
      return;
    }

    // Fill header and overview
    fillSchoolInfo(data.school, data.user);
    
    // Fill stats
    document.getElementById("statTeachers").textContent = data.stats.teachers;
    document.getElementById("statStudents").textContent = data.stats.students;
    document.getElementById("statClasses").textContent = data.stats.schedules;
    document.getElementById("statStatus").textContent = data.user.access === "granted" ? "Active" : "Pending";

    // Fill student info
    if (data.stats.students > 0) {
      document.getElementById("studentCount").value = data.stats.students;
      document.getElementById("academicYear").value = data.stats.academicYear;
      document.getElementById("studentInfoBox").style.display = "flex";
      document.getElementById("studentInfoText").textContent = `${data.stats.students} students registered for ${data.stats.academicYear}`;
    }

    // Load teachers
    await loadTeachers(schoolUserId);
    
    // Load schedules
    await loadSchedules(schoolUserId);
    
    // Load policies
    if (data.policies) {
      if (data.policies.policy_usage) document.getElementById("policyUsage").value = data.policies.policy_usage;
      if (data.policies.policy_conduct) document.getElementById("policyConduct").value = data.policies.policy_conduct;
      if (data.policies.policy_assessment) document.getElementById("policyAssessment").value = data.policies.policy_assessment;
      if (data.policies.policy_parent) document.getElementById("policyParent").value = data.policies.policy_parent;
      if (data.policies.policy_additional) document.getElementById("policyAdditional").value = data.policies.policy_additional;
    }

    // Load payment history
    await loadPaymentHistory(schoolUserId);

  } catch (error) {
    console.error("Failed to load school portal:", error);
    showNotification("Failed to load school data.", "error", "Connection Error");
  }
}

function fillSchoolInfo(school, user) {
  document.getElementById("schoolName").textContent = school?.school_name || "Your School";
  document.getElementById("schoolCode").textContent = user?.uniqueId || "—";
  document.getElementById("principalName").textContent = school?.principal_name || "—";
  document.getElementById("districtCode").textContent = school?.district_code || "—";
  document.getElementById("schoolLocation").textContent = school?.physical_address || "—";
  document.getElementById("adminName").textContent = `${school?.admin_first_name || ""} ${school?.admin_last_name || ""}`.trim();
  document.getElementById("adminEmail").textContent = user?.email || "—";
  document.getElementById("adminEmail").href = `mailto:${user?.email || ""}`;
  document.getElementById("adminPhone").textContent = school?.phone_number || "—";
  document.getElementById("navUserBadge").textContent = `🏫 ${school?.school_name || "School"}`;

  // Overview
  document.getElementById("ovSchoolName").textContent = school?.school_name || "—";
  document.getElementById("ovEmis").textContent = school?.emis_number || "—";
  document.getElementById("ovSchoolType").textContent = school?.school_type || "—";
  document.getElementById("ovDistrict").textContent = school?.district_code || "—";
  document.getElementById("ovAddress").textContent = school?.physical_address || "—";
  document.getElementById("ovDistrictAddress").textContent = school?.district_address || "—";
  document.getElementById("ovPrincipalName").textContent = school?.principal_name || "—";
  document.getElementById("ovPrincipalEmail").textContent = school?.principal_email || "—";
  document.getElementById("ovPrincipalPhone").textContent = school?.principal_number || "—";
}

async function loadTeachers(schoolUserId) {
  try {
    const res = await fetch(`${API_BASE}/api/school/get-teachers?schoolUserId=${schoolUserId}`);
    const data = await res.json();
    if (data.success) renderTeachers(data.teachers);
  } catch (e) {
    console.error("Failed to load teachers:", e);
  }
}

async function loadSchedules(schoolUserId) {
  try {
    const res = await fetch(`${API_BASE}/api/school/get-schedules?schoolUserId=${schoolUserId}`);
    const data = await res.json();
    if (data.success) renderSchedules(data.schedules);
  } catch (e) {
    console.error("Failed to load schedules:", e);
  }
}

async function loadPaymentHistory(schoolUserId) {
  try {
    const res = await fetch(`${API_BASE}/api/payment/get-history?schoolUserId=${schoolUserId}`);
    const data = await res.json();
    if (data.success) renderPayments(data.payments);
  } catch (e) {
    console.error("Failed to load payments:", e);
  }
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

async function saveTeachers() {
  const schoolUserId = sessionStorage.getItem("p2p_userId");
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

    teachers.push({ firstName, surname, phone, email });
  }

  if (!valid) {
    showNotification("Please fill all teacher fields correctly.", "error", "Validation Error");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/school/save-teachers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schoolUserId, teachers })
    });
    const data = await res.json();
    
    if (data.success) {
      await loadTeachers(schoolUserId);
      document.getElementById("statTeachers").textContent = teachers.length;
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
  document.getElementById("saveStudents").addEventListener("click", async () => {
    const count = parseInt(document.getElementById("studentCount").value);
    const year = document.getElementById("academicYear").value;
    const schoolUserId = sessionStorage.getItem("p2p_userId");

    if (!count || count < 1) {
      showNotification("Please enter a valid student count.", "error", "Invalid Count");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/school/save-students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schoolUserId, count, year })
      });
      const data = await res.json();
      
      if (data.success) {
        document.getElementById("studentInfoBox").style.display = "flex";
        document.getElementById("studentInfoText").textContent = `${count} students registered for ${year}`;
        document.getElementById("statStudents").textContent = count;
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
  document.getElementById("scheduleForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const schoolUserId = sessionStorage.getItem("p2p_userId");

    const schedule = {
      day: form.day.value,
      date: form.date.value,
      startTime: form.startTime.value,
      endTime: form.endTime.value,
      classRoom: form.classRoom.value,
      grade: form.grade.value,
      subject: form.subject.value,
      topic: form.topic.value
    };

    try {
      const res = await fetch(`${API_BASE}/api/school/save-schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schoolUserId, schedule })
      });
      const data = await res.json();
      
      if (data.success) {
        await loadSchedules(schoolUserId);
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
  const schoolUserId = sessionStorage.getItem("p2p_userId");
  
  try {
    const res = await fetch(`${API_BASE}/api/school/delete-schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schoolUserId, scheduleId: id })
    });
    const data = await res.json();
    
    if (data.success) {
      await loadSchedules(schoolUserId);
      showNotification("Class removed from schedule.", "success", "Schedule Updated");
    } else {
      showNotification(data.error || "Failed to delete.", "error", "Error");
    }
  } catch (e) {
    showNotification("Connection error.", "error", "Error");
  }
};

// ============================================
// POLICIES
// ============================================
function initPolicies() {
  document.getElementById("savePolicies").addEventListener("click", async () => {
    const schoolUserId = sessionStorage.getItem("p2p_userId");
    const policies = {
      usage: document.getElementById("policyUsage").value,
      conduct: document.getElementById("policyConduct").value,
      assessment: document.getElementById("policyAssessment").value,
      parent: document.getElementById("policyParent").value,
      additional: document.getElementById("policyAdditional").value
    };

    try {
      const res = await fetch(`${API_BASE}/api/school/save-policies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schoolUserId, policies })
      });
      const data = await res.json();
      
      if (data.success) {
        showNotification("School policies saved successfully!", "success", "Policies Saved");
      } else {
        showNotification(data.error || "Failed to save.", "error", "Error");
      }
    } catch (e) {
      showNotification("Connection error.", "error", "Error");
    }
  });
}

// ============================================
// 💳 PAYMENT
// ============================================
function initPayment() {
  const learnersInput = document.getElementById("paymentLearners");
  const rateInput = document.getElementById("paymentRate");
  const totalInput = document.getElementById("paymentTotal");

  const calculateTotal = () => {
    const learners = parseInt(learnersInput.value) || 0;
    const rate = parseFloat(rateInput.value) || 0;
    const total = learners * rate;
    totalInput.value = total > 0 ? `R ${total.toFixed(2)}` : "";
  };

  learnersInput.addEventListener("input", calculateTotal);
  rateInput.addEventListener("input", calculateTotal);

  document.getElementById("initiatePayment").addEventListener("click", initiatePayment);
}

async function initiatePayment() {
  const schoolUserId = sessionStorage.getItem("p2p_userId");
  const email = sessionStorage.getItem("p2p_email");
  const learners = parseInt(document.getElementById("paymentLearners").value);
  const rate = parseFloat(document.getElementById("paymentRate").value);

  if (!learners || !rate || learners < 1 || rate < 1) {
    showNotification("Please enter valid learner count and rate.", "error", "Validation Error");
    return;
  }

  if (!email) {
    showNotification("Email not found. Please log in again.", "error", "Error");
    return;
  }

  const button = document.getElementById("initiatePayment");
  button.disabled = true;
  button.textContent = "Processing...";

  try {
    const res = await fetch(`${API_BASE}/api/payment/initialize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schoolUserId, learnerCount: learners, ratePerLearner: rate, email })
    });
    const data = await res.json();

    if (data.success) {
      showNotification(`Redirecting to Paystack... Amount: R ${data.amount.toFixed(2)}`, "success", "Payment Initiated");
      
      // Redirect to Paystack
      setTimeout(() => {
        window.location.href = data.authorizationUrl;
      }, 1500);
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
  if (!payments.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">No payments yet.</td></tr>';
    return;
  }
  tbody.innerHTML = payments.map(p => {
    const date = new Date(p.created_at * 1000).toLocaleDateString();
    const statusClass = p.status === "completed" ? "active" : "pending";
    return `
      <tr>
        <td>${date}</td>
        <td>${p.reference}</td>
        <td>${p.learner_count}</td>
        <td>R ${p.rate_per_learner.toFixed(2)}</td>
        <td>R ${p.total_amount.toFixed(2)}</td>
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
