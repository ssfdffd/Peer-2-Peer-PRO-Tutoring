// ============================================================
// PEER-2-PEER PRO | Tutor Portal Frontend
// ============================================================

// IMPORTANT:
// Change this URL if your deployed Worker has a different URL.
const API_BASE =
  "https://p2p-tutor-worker.buhle-1ce.workers.dev";

const authHeaders = () => ({
  "X-Session-Email":
    sessionStorage.getItem("p2p_email") || "",

  "X-Session-Id":
    sessionStorage.getItem("p2p_sessionId") || ""
});

let currentUser = null;

// ============================================================
// PAGE INITIALISATION
// ============================================================

document.addEventListener("DOMContentLoaded", async () => {
  initBackground();

  await checkOnboardingStatus();

  updateClassPrice();

  setInterval(updateClassCountdowns, 1000);
});

// ============================================================
// 1. CHECK ONBOARDING STATUS
// ============================================================

async function checkOnboardingStatus() {
  try {
    const res = await fetch(
      `${API_BASE}/api/tutor/profile`,
      {
        headers: authHeaders()
      }
    );

    const data = await res.json();

    if (
      data.success &&
      data.profile &&
      data.profile.onboarding_complete === 1
    ) {
      document
        .getElementById("onboardingOverlay")
        .classList.add("hidden");

      document
        .getElementById("mainDashboard")
        .classList.remove("hidden");

      currentUser = data.profile;

      updateNavProfile();

      loadDashboardData();

    } else {
      document
        .getElementById("onboardingOverlay")
        .classList.remove("hidden");

      document
        .getElementById("mainDashboard")
        .classList.add("hidden");
    }

  } catch (error) {
    console.error("Profile check failed", error);

    document
      .getElementById("onboardingOverlay")
      .classList.remove("hidden");
  }
}

// ============================================================
// 2. UPDATE NAVIGATION PROFILE
// ============================================================

function updateNavProfile() {
  const name =
    sessionStorage.getItem("p2p_name") || "Tutor";

  document.getElementById("navName").textContent = name;

  document.getElementById("navAvatar").textContent =
    name.charAt(0).toUpperCase();

  if (
    currentUser &&
    currentUser.profile_image_url
  ) {
    document.getElementById("navAvatar").innerHTML =
      `<img src="${currentUser.profile_image_url}" alt="Profile">`;
  }
}

// ============================================================
// 3. PROFILE IMAGE PREVIEW
// ============================================================

function previewImage(event) {
  const file = event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = function (e) {
    document.getElementById("imgPreview").src =
      e.target.result;

    document
      .getElementById("imgPreview")
      .classList.remove("hidden");

    document
      .getElementById("imgIcon")
      .classList.add("hidden");
  };

  reader.readAsDataURL(file);
}

// ============================================================
// 4. COMPLETE TUTOR ONBOARDING
// ============================================================

async function completeOnboarding(event) {
  event.preventDefault();

  const button =
    event.target.querySelector('button[type="submit"]');

  button.innerHTML =
    '<i class="fas fa-spinner fa-spin"></i> Saving Profile...';

  button.disabled = true;

  const formData = new FormData();

  formData.append(
    "bio",
    document.getElementById("bio").value
  );

  formData.append(
    "policy_agreed",
    document.getElementById("policyAgree").checked
  );

  const grades = Array.from(
    document.getElementById("gradesTaught").selectedOptions
  ).map(option => option.value);

  const subjects = Array.from(
    document.getElementById("subjectsTaught").selectedOptions
  ).map(option => option.value);

  formData.append("grades", JSON.stringify(grades));

  formData.append("subjects", JSON.stringify(subjects));

  const imageFile =
    document.getElementById("profileImage").files[0];

  if (imageFile) {
    formData.append("profileImage", imageFile);
  }

  try {
    const res = await fetch(
      `${API_BASE}/api/tutor/profile`,
      {
        method: "POST",
        headers: authHeaders(),
        body: formData
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Profile could not be saved");
    }

    document
      .getElementById("onboardingOverlay")
      .classList.add("hidden");

    document
      .getElementById("mainDashboard")
      .classList.remove("hidden");

    currentUser = data.profile;

    updateNavProfile();

    loadDashboardData();

    toast("Profile completed successfully");

  } catch (error) {
    alert("Error: " + error.message);

    button.innerHTML =
      '<i class="fas fa-check-circle"></i> Complete Profile';

    button.disabled = false;
  }
}

// ============================================================
// 5. DASHBOARD NAVIGATION
// ============================================================

function switchSection(sectionId, navElement) {
  document
    .querySelectorAll(".section-content")
    .forEach(section => {
      section.classList.remove("active");
    });

  document
    .querySelectorAll(".nav-btn")
    .forEach(button => {
      button.classList.remove("active");
    });

  document
    .getElementById("section-" + sectionId)
    .classList.add("active");

  navElement.classList.add("active");
}

// ============================================================
// 6. LOAD DASHBOARD DATA
// ============================================================

async function loadDashboardData() {
  try {
    const res = await fetch(
      `${API_BASE}/api/tutor/dashboard`,
      {
        headers: authHeaders()
      }
    );

    const data = await res.json();

    if (data.success) {
      const stats = data.stats;

      document.getElementById("statsGrid").innerHTML = `
        <div class="stat-card">
          <h3>Earnings (30 Days)</h3>
          <div class="stat-val">
            R ${stats.earnings_30d || 0}
          </div>
        </div>

        <div class="stat-card">
          <h3>Active Classes</h3>
          <div class="stat-val">
            ${stats.active_classes || 0}
          </div>
        </div>

        <div class="stat-card">
          <h3>Availability Slots</h3>
          <div class="stat-val">
            ${stats.availability_slots || 0}
          </div>
        </div>

        <div class="stat-card">
          <h3>Average Rating</h3>
          <div class="stat-val">
            ${
              stats.avg_rating
                ? stats.avg_rating.toFixed(1)
                : "0.0"
            }

            <i
              class="fas fa-star"
              style="font-size:1rem; color:#ffd700;"
            ></i>
          </div>
        </div>
      `;
    }

  } catch (error) {
    console.error("Stats error", error);
  }

  loadClasses();
  loadSchedule();
  loadResources();
  loadReviews();
}

// ============================================================
// 7. LOAD TUTOR CLASSES
// ============================================================

async function loadClasses() {
  const list = document.getElementById("classList");

  try {
    const res = await fetch(
      `${API_BASE}/api/tutor/classes`,
      {
        headers: authHeaders()
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error || "Could not load classes"
      );
    }

    if (!data.classes || data.classes.length === 0) {
      list.innerHTML = `
        <p style="text-align:center; color:var(--muted);">
          No classes created yet.
        </p>
      `;

      return;
    }

    list.innerHTML = data.classes.map(cls => {
      const kind =
        cls.class_type === "one_on_one"
          ? "One-on-One"
          : "Group Class";

      const price =
        cls.class_type === "one_on_one"
          ? "R120 per session"
          : "R20 per student";

      const when = cls.scheduled_at
        ? new Date(cls.scheduled_at).toLocaleString()
        : "Not scheduled";

      let status = "Scheduled";

      if (cls.ended_at || cls.class_status === "completed") {
        status = "Completed";
      } else if (cls.started_at) {
        status = "Live";
      } else if (
        new Date(cls.scheduled_at).getTime() <= Date.now()
      ) {
        status = "Class Not Started";
      }

      const joinButton =
        cls.meeting_url &&
        !cls.started_at &&
        !cls.ended_at
          ? `
            <button
              class="btn-primary"
              onclick="openClassroom('${escapeAttr(cls.id)}')"
            >
              <i class="fas fa-video"></i> Join class
            </button>
          `
          : "";

      const rejoinButton =
        cls.meeting_url &&
        cls.started_at &&
        !cls.ended_at
          ? `
            <button
              class="btn-primary"
              onclick="openClassroom('${escapeAttr(cls.id)}')"
            >
              <i class="fas fa-video"></i> Rejoin class
            </button>
          `
          : "";

      return `
        <div class="item-card class-item-card">

          <div class="item-info">

            <h4>
              Grade ${escapeHtml(cls.grade)}
              · ${escapeHtml(cls.subject)}
              — ${escapeHtml(cls.topic)}
            </h4>

            <p>
              ${kind}
              · ${price}
              · ${Number(cls.duration_minutes)} mins
            </p>
            // ============================================================
// CONTINUED: CLASS MANAGEMENT
// ============================================================

            <p>
              Class code:
              <strong>${escapeHtml(cls.class_code || "")}</strong>

              ${
                cls.school_code
                  ? ` · School code: ${escapeHtml(cls.school_code)}`
                  : ""
              }
            </p>

            <p>
              Scheduled: ${escapeHtml(when)}
            </p>

            <p class="class-status">
              Status: <strong>${status}</strong>
            </p>

            <p
              class="countdown"
              data-class-countdown="${escapeAttr(cls.id)}"
              data-scheduled="${escapeAttr(cls.scheduled_at || "")}"
              data-started="${cls.started_at ? "1" : "0"}"
              data-ended="${cls.ended_at ? "1" : "0"}"
            ></p>

            <p>
              <a
                href="${escapeAttr(cls.meeting_url || "#")}"
                target="_blank"
                rel="noopener"
              >
                Open meeting link
              </a>
            </p>

          </div>

          <div class="class-actions">
            ${joinButton}
            ${rejoinButton}

            <button
              class="btn-danger"
              onclick="deleteClass('${escapeAttr(cls.id)}')"
            >
              <i class="fas fa-trash"></i> Delete
            </button>
          </div>

        </div>
      `;
    }).join("");

    updateClassCountdowns();

  } catch (error) {
    console.error("Class loading error", error);

    list.innerHTML = `
      <p class="error-text">
        ${escapeHtml(error.message)}
      </p>
    `;
  }
}

// ============================================================
// 8. AUTOMATIC CLASS PRICE DISPLAY
// ============================================================

function updateClassPrice() {
  const type =
    document.getElementById("classType")?.value || "group";

  const display =
    document.getElementById("classPriceDisplay");

  if (!display) return;

  display.value =
    type === "one_on_one"
      ? "R120 per session"
      : "R20 per student";
}

// ============================================================
// 9. CREATE AND SCHEDULE CLASS
// ============================================================

async function addClass(event) {
  event.preventDefault();

  const button =
    document.getElementById("createClassButton");

  button.disabled = true;

  button.innerHTML =
    '<i class="fas fa-spinner fa-spin"></i> Creating class...';

  const localDate =
    document.getElementById("classDateTime").value;

  const payload = {
    subject:
      document.getElementById("classSubject").value.trim(),

    grade:
      Number(document.getElementById("classGrade").value),

    topic:
      document.getElementById("classTopic").value.trim(),

    class_type:
      document.getElementById("classType").value,

    class_code:
      document.getElementById("classCode")
        .value.trim().toUpperCase(),

    school_code:
      document.getElementById("schoolCode")
        .value.trim().toUpperCase(),

    scheduled_at:
      localDate
        ? new Date(localDate).toISOString()
        : "",

    duration:
      Number(document.getElementById("classDuration").value)
  };

  try {
    const res = await fetch(
      `${API_BASE}/api/tutor/classes`,
      {
        method: "POST",

        headers: {
          ...authHeaders(),
          "Content-Type": "application/json"
        },

        body: JSON.stringify(payload)
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error || "Class could not be created"
      );
    }

    event.target.reset();

    updateClassPrice();

    toast(
      "Class scheduled. Your Jitsi meeting link has been created."
    );

    await loadClasses();

  } catch (error) {
    alert(error.message);

  } finally {
    button.disabled = false;

    button.innerHTML =
      '<i class="fas fa-plus"></i> Create &amp; Schedule Class';
  }
}

// ============================================================
// 10. SAFE HTML OUTPUT
// ============================================================

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]
  );
}

function escapeAttr(value) {
  return escapeHtml(value);
}

// ============================================================
// 11. CLASS COUNTDOWN AND LATE TIMER
// ============================================================

function updateClassCountdowns() {
  document
    .querySelectorAll("[data-class-countdown]")
    .forEach(element => {

      const scheduled =
        new Date(element.dataset.scheduled).getTime();

      if (!Number.isFinite(scheduled)) {
        element.textContent = "";
        return;
      }

      if (element.dataset.ended === "1") {
        element.textContent = "Class completed";
        return;
      }

      if (element.dataset.started === "1") {
        element.textContent = "Class is currently live";
        return;
      }

      const difference = scheduled - Date.now();

      if (difference > 0) {
        const totalSeconds =
          Math.floor(difference / 1000);

        const days =
          Math.floor(totalSeconds / 86400);

        const hours =
          Math.floor((totalSeconds % 86400) / 3600);

        const minutes =
          Math.floor((totalSeconds % 3600) / 60);

        const seconds =
          totalSeconds % 60;

        element.textContent =
          `Starts in: ${
            days ? days + "d " : ""
          }${hours}h ${minutes}m ${seconds}s`;

      } else {
        const lateSeconds =
          Math.floor(Math.abs(difference) / 1000);

        const hours =
          Math.floor(lateSeconds / 3600);

        const minutes =
          Math.floor((lateSeconds % 3600) / 60);

        const seconds =
          lateSeconds % 60;

        element.textContent =
          `Class Not Started · Late by ${hours}h ${minutes}m ${seconds}s`;
      }
    });
}

// ============================================================
// 12. OPEN JITSI CLASSROOM
// ============================================================

let activeJitsi = null;
let activeClassId = null;

async function openClassroom(classId) {
  try {
    const response = await fetch(
      `${API_BASE}/api/tutor/classes`,
      {
        headers: authHeaders()
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to load class"
      );
    }

    const cls = (data.classes || []).find(
      item => item.id === classId
    );

    if (!cls || !cls.meeting_url) {
      throw new Error("Meeting link not found");
    }

    const scheduled =
      new Date(cls.scheduled_at).getTime();

    if (
      !cls.started_at &&
      Date.now() < scheduled - 15 * 60 * 1000
    ) {
      throw new Error(
        "You can enter the classroom 15 minutes before the scheduled start."
      );
    }

    activeClassId = classId;

    document.getElementById("classroomTitle").textContent =
      `Grade ${cls.grade} ${cls.subject} — ${cls.topic}`;

    document
      .getElementById("classroomModal")
      .classList.remove("hidden");

    const container =
      document.getElementById("jitsiContainer");

    container.innerHTML = "";

    if (!window.JitsiMeetExternalAPI) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src =
          "https://meet.jit.si/external_api.js";

        script.onload = resolve;

        script.onerror = () => {
          reject(
            new Error("Could not load Jitsi Meet.")
          );
        };

        document.head.appendChild(script);
      });
    }

    const room =
      new URL(cls.meeting_url).pathname.replace(/^\//, "");

    activeJitsi = new JitsiMeetExternalAPI(
      "meet.jit.si",
      {
        roomName: room,
        parentNode: container,
        width: "100%",
        height: "100%",

        configOverwrite: {
          prejoinPageEnabled: true
        },

        interfaceConfigOverwrite: {
          MOBILE_APP_PROMO: false
        }
      }
    );

    activeJitsi.addListener(
      "videoConferenceJoined",
      async () => {
        const result = await fetch(
          `${API_BASE}/api/tutor/classes/${classId}/start`,
          {
            method: "POST",
            headers: authHeaders()
          }
        );

        if (!result.ok) {
          console.error(
            "Could not update class start status",
            await result.text()
          );
        }

        await loadClasses();
      }
    );

    activeJitsi.addListener(
      "videoConferenceLeft",
      async () => {
        const result = await fetch(
          `${API_BASE}/api/tutor/classes/${classId}/end`,
          {
            method: "POST",
            headers: authHeaders()
          }
                      <p>
              Class code:
              <strong>${escapeHtml(cls.class_code || "")}</strong>

              ${
                cls.school_code
                  ? ` · School code: ${escapeHtml(cls.school_code)}`
                  : ""
              }
            </p>

            <p>
              Scheduled: ${escapeHtml(when)}
            </p>

            <p class="class-status">
              Status: <strong>${status}</strong>
            </p>

            <p
              class="countdown"
              data-class-countdown="${escapeAttr(cls.id)}"
              data-scheduled="${escapeAttr(cls.scheduled_at || "")}"
              data-started="${cls.started_at ? "1" : "0"}"
              data-ended="${cls.ended_at ? "1" : "0"}"
            ></p>

            <p>
              <a
                href="${escapeAttr(cls.meeting_url || "#")}"
                target="_blank"
                rel="noopener"
              >
                Open meeting link
              </a>
            </p>

          </div>

          <div class="class-actions">
            ${joinButton}
            ${rejoinButton}

            <button
              class="btn-danger"
              onclick="deleteClass('${escapeAttr(cls.id)}')"
            >
              <i class="fas fa-trash"></i> Delete
            </button>
          </div>

        </div>
      `;
    }).join("");

    updateClassCountdowns();

  } catch (error) {
    console.error("Class loading error", error);

    list.innerHTML = `
      <p class="error-text">
        ${escapeHtml(error.message)}
      </p>
    `;
  }
}

// ============================================================
// 8. AUTOMATIC CLASS PRICE DISPLAY
// ============================================================

function updateClassPrice() {
  const type =
    document.getElementById("classType")?.value || "group";

  const display =
    document.getElementById("classPriceDisplay");

  if (!display) return;

  display.value =
    type === "one_on_one"
      ? "R120 per session"
      : "R20 per student";
}

// ============================================================
// 9. CREATE AND SCHEDULE CLASS
// ============================================================

async function addClass(event) {
  event.preventDefault();

  const button =
    document.getElementById("createClassButton");

  button.disabled = true;

  button.innerHTML =
    '<i class="fas fa-spinner fa-spin"></i> Creating class...';

  const localDate =
    document.getElementById("classDateTime").value;

  const payload = {
    subject:
      document.getElementById("classSubject").value.trim(),

    grade:
      Number(document.getElementById("classGrade").value),

    topic:
      document.getElementById("classTopic").value.trim(),

    class_type:
      document.getElementById("classType").value,

    class_code:
      document.getElementById("classCode")
        .value.trim().toUpperCase(),

    school_code:
      document.getElementById("schoolCode")
        .value.trim().toUpperCase(),

    scheduled_at:
      localDate
        ? new Date(localDate).toISOString()
        : "",

    duration:
      Number(document.getElementById("classDuration").value)
  };

  try {
    const res = await fetch(
      `${API_BASE}/api/tutor/classes`,
      {
        method: "POST",

        headers: {
          ...authHeaders(),
          "Content-Type": "application/json"
        },

        body: JSON.stringify(payload)
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error || "Class could not be created"
      );
    }

    event.target.reset();

    updateClassPrice();

    toast(
      "Class scheduled. Your Jitsi meeting link has been created."
    );

    await loadClasses();

  } catch (error) {
    alert(error.message);

  } finally {
    button.disabled = false;

    button.innerHTML =
      '<i class="fas fa-plus"></i> Create &amp; Schedule Class';
  }
}

// ============================================================
// 10. SAFE HTML OUTPUT
// ============================================================

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]
  );
}

function escapeAttr(value) {
  return escapeHtml(value);
}

// ============================================================
// 11. CLASS COUNTDOWN AND LATE TIMER
// ============================================================

function updateClassCountdowns() {
  document
    .querySelectorAll("[data-class-countdown]")
    .forEach(element => {

      const scheduled =
        new Date(element.dataset.scheduled).getTime();

      if (!Number.isFinite(scheduled)) {
        element.textContent = "";
        return;
      }

      if (element.dataset.ended === "1") {
        element.textContent = "Class completed";
        return;
      }

      if (element.dataset.started === "1") {
        element.textContent = "Class is currently live";
        return;
      }

      const difference = scheduled - Date.now();

      if (difference > 0) {
        const totalSeconds =
          Math.floor(difference / 1000);

        const days =
          Math.floor(totalSeconds / 86400);

        const hours =
          Math.floor((totalSeconds % 86400) / 3600);

        const minutes =
          Math.floor((totalSeconds % 3600) / 60);

        const seconds =
          totalSeconds % 60;

        element.textContent =
          `Starts in: ${
            days ? days + "d " : ""
          }${hours}h ${minutes}m ${seconds}s`;

      } else {
        const lateSeconds =
          Math.floor(Math.abs(difference) / 1000);

        const hours =
          Math.floor(lateSeconds / 3600);

        const minutes =
          Math.floor((lateSeconds % 3600) / 60);

        const seconds =
          lateSeconds % 60;

        element.textContent =
          `Class Not Started · Late by ${hours}h ${minutes}m ${seconds}s`;
      }
    });
}

// ============================================================
// 12. OPEN JITSI CLASSROOM
// ============================================================

let activeJitsi = null;
let activeClassId = null;

async function openClassroom(classId) {
  try {
    const response = await fetch(
      `${API_BASE}/api/tutor/classes`,
      {
        headers: authHeaders()
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to load class"
      );
    }

    const cls = (data.classes || []).find(
      item => item.id === classId
    );

    if (!cls || !cls.meeting_url) {
      throw new Error("Meeting link not found");
    }

    const scheduled =
      new Date(cls.scheduled_at).getTime();

    if (
      !cls.started_at &&
      Date.now() < scheduled - 15 * 60 * 1000
    ) {
      throw new Error(
        "You can enter the classroom 15 minutes before the scheduled start."
      );
    }

    activeClassId = classId;

    document.getElementById("classroomTitle").textContent =
      `Grade ${cls.grade} ${cls.subject} — ${cls.topic}`;

    document
      .getElementById("classroomModal")
      .classList.remove("hidden");

    const container =
      document.getElementById("jitsiContainer");

    container.innerHTML = "";

    if (!window.JitsiMeetExternalAPI) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src =
          "https://meet.jit.si/external_api.js";

        script.onload = resolve;

        script.onerror = () => {
          reject(
            new Error("Could not load Jitsi Meet.")
          );
        };

        document.head.appendChild(script);
      });
    }

    const room =
      new URL(cls.meeting_url).pathname.replace(/^\//, "");

    activeJitsi = new JitsiMeetExternalAPI(
      "meet.jit.si",
      {
        roomName: room,
        parentNode: container,
        width: "100%",
        height: "100%",

        configOverwrite: {
          prejoinPageEnabled: true
        },

        interfaceConfigOverwrite: {
          MOBILE_APP_PROMO: false
        }
      }
    );

    activeJitsi.addListener(
      "videoConferenceJoined",
      async () => {
        const result = await fetch(
          `${API_BASE}/api/tutor/classes/${classId}/start`,
          {
            method: "POST",
            headers: authHeaders()
          }
        );

        if (!result.ok) {
          console.error(
            "Could not update class start status",
            await result.text()
          );
        }

        await loadClasses();
      }
    );

    activeJitsi.addListener(
      "videoConferenceLeft",
      async () => {
        const result = await fetch(
          `${API_BASE}/api/tutor/classes/${classId}/end`,
          {
            method: "POST",
            headers: authHeaders()
          }
                  );

        if (!result.ok) {
          console.error(
            "Could not update class end status",
            await result.text()
          );
        }

        await loadClasses();
      }
    );

  } catch (error) {
    alert(error.message);
  }
}

// ============================================================
// 13. CLOSE JITSI CLASSROOM
// ============================================================

function closeClassroom() {
  if (activeJitsi) {
    activeJitsi.dispose();
    activeJitsi = null;
  }

  document
    .getElementById("classroomModal")
    .classList.add("hidden");

  document
    .getElementById("jitsiContainer")
    .innerHTML = "";

  activeClassId = null;
}

// ============================================================
// 14. DELETE CLASS
// ============================================================

async function deleteClass(id) {
  if (!confirm("Delete this class?")) return;

  await fetch(
    `${API_BASE}/api/tutor/classes/${id}`,
    {
      method: "DELETE",
      headers: authHeaders()
    }
  );

  loadClasses();

  toast("Class deleted");
}

// ============================================================
// 15. LOAD AVAILABILITY
// ============================================================

async function loadSchedule() {
  const res = await fetch(
    `${API_BASE}/api/tutor/schedule`,
    {
      headers: authHeaders()
    }
  );

  const data = await res.json();

  const list =
    document.getElementById("scheduleList");

  if (!data.schedule || data.schedule.length === 0) {
    list.innerHTML = `
      <p style="text-align:center; color:var(--muted);">
        No availability set.
      </p>
    `;

    return;
  }

  list.innerHTML = data.schedule.map(slot => `
    <div class="slot-card">

      <h4>${slot.day_of_week}</h4>

      <p style="font-size:1.2rem; font-weight:700;">
        ${slot.start_time} - ${slot.end_time}
      </p>

      <button
        class="btn-danger"
        style="margin-top:10px; font-size:0.8rem;"
        onclick="deleteSlot('${slot.id}')"
      >
        Remove
      </button>

    </div>
  `).join("");
}

// ============================================================
// 16. ADD AVAILABILITY SLOT
// ============================================================

async function addSlot(event) {
  event.preventDefault();

  const payload = {
    day: document.getElementById("slotDay").value,
    start: document.getElementById("slotStart").value,
    end: document.getElementById("slotEnd").value
  };

  await fetch(
    `${API_BASE}/api/tutor/schedule`,
    {
      method: "POST",

      headers: {
        ...authHeaders(),
        "Content-Type": "application/json"
      },

      body: JSON.stringify(payload)
    }
  );

  event.target.reset();

  loadSchedule();

  toast("Time slot added");
}

// ============================================================
// 17. DELETE AVAILABILITY SLOT
// ============================================================

async function deleteSlot(id) {
  if (!confirm("Remove this slot?")) return;

  await fetch(
    `${API_BASE}/api/tutor/schedule/${id}`,
    {
      method: "DELETE",
      headers: authHeaders()
    }
  );

  loadSchedule();

  toast("Slot removed");
}

// ============================================================
// 18. RESOURCE LIBRARY
// ============================================================

const RESOURCE_MAX_BYTES = 25 * 1024 * 1024;

const RESOURCE_ACCEPT =
  ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg";

function formatFileSize(bytes) {
  const size = Number(bytes) || 0;

  if (size < 1024) return `${size} B`;

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

async function loadResources() {
  const list = document.getElementById("resourceList");

  if (!list) return;

  list.innerHTML =
    '<p class="field-hint">Loading your resources...</p>';

  try {
    const res = await fetch(
      `${API_BASE}/api/tutor/resources`,
      {
        headers: authHeaders()
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error || "Could not load resources."
      );
    }

    if (
      !Array.isArray(data.resources) ||
      data.resources.length === 0
    ) {
      list.innerHTML =
        '<p class="field-hint">No resources uploaded yet.</p>';

      return;
    }

    list.innerHTML = data.resources.map(resource => {
      const isFile =
        Boolean(resource.is_file) ||
        String(resource.url || "").startsWith("r2://");

      const type = escapeHtml(
        String(resource.resource_type || "resource").toUpperCase()
      );

      const title = escapeHtml(
        resource.title || "Untitled resource"
      );

      const fileName = escapeHtml(
        resource.file_name || ""
      );

      const viewAction = isFile
        ? `<button type="button" class="btn-secondary" onclick="downloadResource('${escapeAttr(resource.id)}')">
             <i class="fas fa-download"></i> Download
           </button>`
        : `<a href="${escapeAttr(resource.url || "#")}" target="_blank" rel="noopener noreferrer" class="btn-secondary">
             <i class="fas fa-external-link-alt"></i> Open link
           </a>`;

      return `
        <div class="item-card resource-item-card">

          <div class="item-info">

            <h4>
              <i class="fas ${
                isFile ? "fa-file-arrow-down" : "fa-link"
              }"></i>
              ${title}
            </h4>

            <p>
              Type: ${type}
              ${fileName ? ` · ${fileName}` : ""}
            </p>

          </div>

          <div class="resource-actions">

            ${viewAction}

            <button
              type="button"
              class="btn-danger"
              onclick="deleteResource('${escapeAttr(resource.id)}')"
            >
              <i class="fas fa-trash"></i>
            </button>

          </div>

        </div>
      `;
    }).join("");

  } catch (error) {
    list.innerHTML = `
      <p class="error-text">
        ${escapeHtml(error.message)}
      </p>
    `;
  }
}

// ============================================================
// 19. ADD RESOURCE: LOCAL FILE OR EXTERNAL LINK
// ============================================================

async function addResource(event) {
  event.preventDefault();

  const form = event.currentTarget;

  const titleInput =
    document.getElementById("resTitle");

  const typeInput =
    document.getElementById("resType");

  const urlInput =
    document.getElementById("resUrl");

  const fileInput =
    document.getElementById("resFile");

  const button =
    form.querySelector('button[type="submit"]');

  const status =
    document.getElementById("resourceUploadStatus");

  const title = titleInput.value.trim();

  const file = fileInput?.files?.[0] || null;

  const externalUrl = urlInput.value.trim();

  if (!title) {
    toast("Please enter a resource title.");
    titleInput.focus();
    return;
  }

  if (!file && !externalUrl) {
    toast("Choose a file or enter an external link.");
    return;
  }

  if (file && externalUrl) {
    toast(
      "Choose either a file upload or an external link, not both."
    );
    return;
  }

  if (file) {
    const allowed =
      /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|txt|png|jpe?g)$/i;

    if (!allowed.test(file.name)) {
      toast("That file format is not supported.");
      return;
    }

    if (file.size > RESOURCE_MAX_BYTES) {
      toast("The maximum file size is 25 MB.");
      return;
    }

  } else {
    try {
      const parsed = new URL(externalUrl);

      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error();
      }

    } catch {
      toast("Enter a valid HTTP or HTTPS link.");
      return;
    }
  }

  button.disabled = true;

  button.innerHTML =
    '<i class="fas fa-spinner fa-spin"></i> Saving resource...';

  if (status) {
    status.textContent = file
      ? `Uploading ${file.name} (${formatFileSize(file.size)})...`
      : "Saving external link...";
  }

  try {
    let response;

    if (file) {
      const formData = new FormData();

      formData.append("title", title);
      formData.append("type", typeInput.value);
      formData.append("file", file, file.name);

      response = await fetch(
        `${API_BASE}/api/tutor/resources`,
        {
          method: "POST",
          headers: authHeaders(),
          body: formData
        }
      );

    } else {
      response = await fetch(
        `${API_BASE}/api/tutor/resources`,
        {
          method: "POST``,
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            title,
            type: typeInput.value,
            url: externalUrl
          })
        }
      );
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Resource could not be saved."
      );
    }

    form.reset();

    if (status) status.textContent = "";

    toast(
      file
        ? "File uploaded successfully."
        : "Resource link added."
    );

    await loadResources();

  } catch (error) {
    if (status) {
      status.textContent = error.message;
    }

    toast(error.message);

  } finally {
    button.disabled = false;

    button.innerHTML =
      '<i class="fas fa-upload"></i> Add Resource';
  }
}
    toast(error.message);

  } finally {
    button.disabled = false;

    button.innerHTML =
      '<i class="fas fa-upload"></i> Add Resource';
  }
}

// ============================================================
// 20. DOWNLOAD PRIVATE RESOURCE
// ============================================================

async function downloadResource(id) {
  try {
    const response = await fetch(
      `${API_BASE}/api/tutor/resources/${encodeURIComponent(id)}/file`,
      {
        headers: authHeaders()
      }
    );

    if (!response.ok) {
      let message = "Could not download this resource.";

      try {
        const data = await response.json();
        message = data.error || message;
      } catch {}

      throw new Error(message);
    }

    const blob = await response.blob();

    const disposition =
      response.headers.get("Content-Disposition") || "";

    const match = disposition.match(
      /filename\*=UTF-8''([^;]+)|filename="([^"]+)"/i
    );

    let filename = match
      ? decodeURIComponent(match[1] || match[2])
      : "resource-download";

    filename = filename.replace(/[\\/:*?"<>|]/g, "_");

    const objectUrl = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = objectUrl;
    anchor.download = filename;

    document.body.appendChild(anchor);

    anchor.click();

    anchor.remove();

    URL.revokeObjectURL(objectUrl);

  } catch (error) {
    toast(error.message);
  }
}

// ============================================================
// 21. DELETE RESOURCE
// ============================================================

async function deleteResource(id) {
  if (!confirm("Delete this resource permanently?")) {
    return;
  }

  try {
    const response = await fetch(
      `${API_BASE}/api/tutor/resources/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: authHeaders()
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Resource could not be deleted."
      );
    }

    await loadResources();

    toast("Resource deleted.");

  } catch (error) {
    toast(error.message);
  }
}

// ============================================================
// 22. LOAD REVIEWS
// ============================================================

async function loadReviews() {
  const res = await fetch(
    `${API_BASE}/api/tutor/reviews`,
    {
      headers: authHeaders()
    }
  );

  const data = await res.json();

  const list =
    document.getElementById("reviewList");

  if (!data.reviews || data.reviews.length === 0) {
    list.innerHTML = `
      <p style="text-align:center; color:var(--muted);">
        No reviews yet. Complete your first class to get reviewed!
      </p>
    `;

    return;
  }

  list.innerHTML = data.reviews.map(review => `
    <div class="review-card">

      <div class="review-header">

        <strong>${review.student_name}</strong>

        <div class="stars">
          ${"★".repeat(review.rating)}
          ${"☆".repeat(5 - review.rating)}
        </div>

      </div>

      <p style="color:rgba(255,255,255,0.8); font-style:italic;">
        "${review.comment}"
      </p>

    </div>
  `).join("");
}

// ============================================================
// 23. TOAST MESSAGE
// ============================================================

function toast(message) {
  const element = document.getElementById("toast");

  element.textContent = message;

  element.classList.add("show");

  setTimeout(() => {
    element.classList.remove("show");
  }, 3000);
}

// ============================================================
// 24. LOGOUT
// ============================================================

function logout() {
  sessionStorage.clear();

  window.location.href = "login.html";
}

// ============================================================
// 25. ANIMATED BACKGROUND
// ============================================================

function initBackground() {
  const canvas =
    document.getElementById("bgCanvas");

  if (!canvas) return;

  const context = canvas.getContext("2d");

  let width;
  let height;

  const mouse = {
    x: 0,
    y: 0
  };

  const particles = [];

  const symbols = [
    "📚",
    "✏️",
    "🎓",
    "📐",
    "👨‍🏫",
    "💡"
  ];

  const resize = () => {
    width = canvas.width = innerWidth;
    height = canvas.height = innerHeight;
  };

  resize();

  addEventListener("resize", resize);

  addEventListener("mousemove", event => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });

  class Particle {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;

      this.size = Math.random() * 20 + 15;

      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;

      this.symbol =
        symbols[Math.random() * symbols.length | 0];

      this.opacity =
        Math.random() * 0.25 + 0.08;
    }

    update() {
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;

      const distance = Math.hypot(dx, dy);

      if (distance < 140) {
        this.x -= dx * 0.02;
        this.y -= dy * 0.02;
      }

      this.x += this.vx;
      this.y += this.vy;

      if (this.x < 0) this.x = width;
      if (this.x > width) this.x = 0;

      if (this.y < 0) this.y = height;
      if (this.y > height) this.y = 0;
    }

    draw() {
      context.save();

      context.globalAlpha = this.opacity;

      context.font = this.size + "px Arial";

      context.textAlign = "center";
      context.textBaseline = "middle";

      context.fillText(
        this.symbol,
        this.x,
        this.y
      );

      context.restore();
    }
  }

  for (let i = 0; i < 30; i++) {
    particles.push(new Particle());
  }

  (function animate() {
    context.clearRect(0, 0, width, height);

    particles.forEach(particle => {
      particle.update();
      particle.draw();
    });

    requestAnimationFrame(animate);
  })();
}
