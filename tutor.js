// ============================================================
// PEER-2-PEER PRO | TUTOR PORTAL FRONTEND
// File: tutor.js
// ============================================================

const API_BASE = "https://p2p-tutor-worker.buhle-1ce.workers.dev";

const $ = id => document.getElementById(id);

let currentUser = null;
let activeJitsi = null;
let countdownTimer = null;

function authHeaders() {
  return {
    "X-Session-Email": sessionStorage.getItem("p2p_email") || "",
    "X-Session-Id": sessionStorage.getItem("p2p_sessionId") || ""
  };
}

async function api(path, options = {}) {
  const headers = {
    ...authHeaders(),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : { error: await response.text() };

  if (!response.ok) {
    if (response.status === 401) {
      showPageMessage("Your session has expired. Please log in again.");
    }
    throw new Error([data.error, data.detail].filter(Boolean).join(" ") || `Request failed (${response.status})`);
  }

  return data;
}

document.addEventListener("DOMContentLoaded", async () => {
  initBackground();
  bindForms();
  updateClassPrice();

  $("classType")?.addEventListener("change", updateClassPrice);
  $("profileImage")?.addEventListener("change", previewImage);

  // FIX: Always populate the filename from the actual selected file.
  $("resFile")?.addEventListener("change", () => {
    const file = $("resFile").files?.[0];
    if (file) {
      $("resFileName").value = file.name;
    }
  });

  await checkOnboardingStatus();

  countdownTimer = setInterval(updateClassCountdowns, 1000);
});

function bindForms() {
  $("onboardingForm")?.addEventListener("submit", completeOnboarding);
  $("createClassForm")?.addEventListener("submit", addClass);
  $("resourceForm")?.addEventListener("submit", addResource);
  $("scheduleForm")?.addEventListener("submit", addSlot);
}

function showPageMessage(message, isError = false) {
  const element = $("pageMessage");
  if (!element) return;

  element.classList.remove("hidden");
  element.innerHTML = isError
    ? `<i class="fas fa-exclamation-circle"></i> ${escapeHtml(message)}`
    : `<i class="fas fa-spinner fa-spin"></i> ${escapeHtml(message)}`;

  element.classList.toggle("error-text", isError);
}

function hidePageMessage() {
  $("pageMessage")?.classList.add("hidden");
}

async function checkOnboardingStatus() {
  showPageMessage("Connecting to your tutor account...");

  try {
    const data = await api("/api/tutor/profile");

    if (data.profile && Number(data.profile.onboarding_complete) === 1) {
      currentUser = data.profile;
      showDashboard();
      await loadDashboardData();
    } else {
      showOnboarding();
    }

    hidePageMessage();
  } catch (error) {
    console.error("Tutor profile check failed:", error);
    showPageMessage(error.message, true);
  }
}

function showOnboarding() {
  $("onboardingOverlay")?.classList.remove("hidden");
  $("mainDashboard")?.classList.add("hidden");
}

function showDashboard() {
  $("onboardingOverlay")?.classList.add("hidden");
  $("mainDashboard")?.classList.remove("hidden");
  updateNavProfile();
}

function updateNavProfile() {
  const name = sessionStorage.getItem("p2p_name") || "Tutor";
  const navName = $("navName");
  const avatar = $("navAvatar");

  if (navName) navName.textContent = name;

  if (avatar) {
    avatar.textContent = name.charAt(0).toUpperCase();

    if (currentUser?.profile_image_url) {
      const img = document.createElement("img");
      img.src = currentUser.profile_image_url;
      img.alt = "Tutor profile";
      avatar.replaceChildren(img);
    }
  }
}

function previewImage(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    toast("Please select a JPG, PNG or WEBP image.");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    toast("Profile image must be 5 MB or smaller.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = e => {
    $("imgPreview").src = e.target.result;
    $("imgPreview").classList.remove("hidden");
    $("imgIcon").classList.add("hidden");
  };

  reader.readAsDataURL(file);
}

async function completeOnboarding(event) {
  event.preventDefault();

  const button = $("onboardingSubmit");
  const errorBox = $("onboardingError");

  errorBox.textContent = "";

  const grades = [...$("gradesTaught").selectedOptions].map(o => o.value);
  const subjects = [...$("subjectsTaught").selectedOptions].map(o => o.value);

  if (!grades.length || !subjects.length) {
    errorBox.textContent = "Select at least one grade and one subject.";
    return;
  }

  if (!$("policyAgree").checked) {
    errorBox.textContent = "You must agree to the policy to continue.";
    return;
  }

  const form = new FormData();
  form.append("bio", $("bio").value.trim());
  form.append("grades", JSON.stringify(grades));
  form.append("subjects", JSON.stringify(subjects));
  form.append("policy_agreed", "true");

  const image = $("profileImage").files?.[0];
  if (image) form.append("profileImage", image);

  button.disabled = true;
  button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving Profile...';

  try {
    const data = await api("/api/tutor/profile", {
      method: "POST",
      body: form
    });

    currentUser = data.profile;
    showDashboard();
    await loadDashboardData();
    toast("Your tutor profile has been saved.");
  } catch (error) {
    errorBox.textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = '<i class="fas fa-check-circle"></i> Complete Profile';
  }
}

function switchSection(sectionId, navElement) {
  document.querySelectorAll(".section-content").forEach(section => {
    section.classList.remove("active");
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.remove("active");
  });

  $(`section-${sectionId}`)?.classList.add("active");
  navElement?.classList.add("active");
}

async function loadDashboardData() {
  await Promise.allSettled([
    loadStats(),
    loadClasses(),
    loadSchedule(),
    loadResources(),
    loadReviews()
  ]);
}

async function loadStats() {
  try {
    const data = await api("/api/tutor/dashboard");
    const s = data.stats || {};

    $("statsGrid").innerHTML = `
      <div class="stat-card">
        <h3>Earnings (30 Days)</h3>
        <div class="stat-val">R ${money(s.earnings_30d)}</div>
      </div>
      <div class="stat-card">
        <h3>Active Classes</h3>
        <div class="stat-val">${Number(s.active_classes || 0)}</div>
      </div>
      <div class="stat-card">
        <h3>Availability Slots</h3>
        <div class="stat-val">${Number(s.availability_slots || 0)}</div>
      </div>
      <div class="stat-card">
        <h3>Average Rating</h3>
        <div class="stat-val">${Number(s.avg_rating || 0).toFixed(1)} <i class="fas fa-star"></i></div>
      </div>
    `;
  } catch (error) {
    $("statsGrid").innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

function updateClassPrice() {
  const type = $("classType")?.value || "group";
  const display = $("classPriceDisplay");
  if (!display) return;

  display.value = type === "one_on_one"
    ? "R120 per session"
    : "R20 per student";
}

async function addClass(event) {
  event.preventDefault();

  const button = $("createClassButton");
  const errorBox = $("classError");
  errorBox.textContent = "";

  const localDate = $("classDateTime").value;

  if (!localDate) {
    errorBox.textContent = "Please select the class date and time.";
    return;
  }

  const payload = {
    subject: $("classSubject").value.trim(),
    grade: Number($("classGrade").value),
    topic: $("classTopic").value.trim(),
    class_type: $("classType").value,
    class_code: $("classCode").value.trim().toUpperCase(),
    school_code: $("schoolCode").value.trim().toUpperCase(),
    scheduled_at: new Date(localDate).toISOString(),
    duration: Number($("classDuration").value)
  };

  button.disabled = true;
  button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';

  try {
    const data = await api("/api/tutor/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    $("createClassForm").reset();
    updateClassPrice();
    toast(`Class created. Price: R${data.price_per_hour}.`);
    await loadClasses();
    await loadStats();
  } catch (error) {
    errorBox.textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = '<i class="fas fa-plus"></i> Create & Schedule Class';
  }
}

async function loadClasses() {
  const list = $("classList");

  try {
    const data = await api("/api/tutor/classes");
    const classes = data.classes || [];

    if (!classes.length) {
      list.innerHTML = '<p class="field-hint">No classes created yet.</p>';
      return;
    }

    list.innerHTML = classes.map(cls => {
      const one = cls.class_type === "one_on_one";
      const price = one ? "R120 per session" : "R20 per student";
      const ended = Boolean(cls.ended_at);
      const live = Boolean(cls.started_at) && !ended;
      const status = ended ? "Completed" : live ? "Live" : "Scheduled";

      return `
        <div class="item-card class-item-card">
          <div class="item-info">
            <h4>Grade ${escapeHtml(cls.grade)} · ${escapeHtml(cls.subject)} — ${escapeHtml(cls.topic)}</h4>
            <p>${one ? "One-on-One" : "Group Class"} · ${price} · ${Number(cls.duration_minutes)} minutes</p>
            <p>Class code: <strong>${escapeHtml(cls.class_code)}</strong>
              ${cls.school_code ? ` · School code: ${escapeHtml(cls.school_code)}` : ""}
            </p>
            <p>Scheduled: ${escapeHtml(formatDate(cls.scheduled_at))}</p>
            <p class="class-status">Status: <strong>${status}</strong></p>
            <p class="countdown" data-class-countdown
              data-scheduled="${escapeHtml(cls.scheduled_at || "")}"
              data-started="${live ? "1" : "0"}"
              data-ended="${ended ? "1" : "0"}"></p>
          </div>
          <div class="class-actions">
            ${!ended ? `<button class="btn-primary" type="button" onclick="openClassroom('${escapeAttr(cls.id)}')"><i class="fas fa-video"></i> ${live ? "Rejoin" : "Join"} Class</button>` : ""}
            <button class="btn-danger" type="button" onclick="deleteClass('${escapeAttr(cls.id)}')"><i class="fas fa-trash"></i> Delete</button>
          </div>
        </div>
      `;
    }).join("");

    updateClassCountdowns();
  } catch (error) {
    list.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

function formatDate(value) {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Invalid date" : date.toLocaleString();
}

function updateClassCountdowns() {
  document.querySelectorAll("[data-class-countdown]").forEach(el => {
    const target = new Date(el.dataset.scheduled).getTime();

    if (!Number.isFinite(target)) {
      el.textContent = "";
      return;
    }

    if (el.dataset.ended === "1") {
      el.textContent = "Class completed";
      return;
    }

    if (el.dataset.started === "1") {
      el.textContent = "Class is currently live";
      return;
    }

    const difference = target - Date.now();
    const seconds = Math.floor(Math.abs(difference) / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const time = `${days ? `${days}d ` : ""}${hours}h ${minutes}m ${secs}s`;
    el.textContent = difference > 0
      ? `Starts in: ${time}`
      : `Class not started · Late by ${time}`;
  });
}

async function openClassroom(classId) {
  try {
    const data = await api("/api/tutor/classes");
    const cls = (data.classes || []).find(c => String(c.id) === String(classId));

    if (!cls || !cls.meeting_url) throw new Error("Meeting link not found.");

    const scheduled = new Date(cls.scheduled_at).getTime();
    if (!cls.started_at && Date.now() < scheduled - 15 * 60 * 1000) {
      throw new Error("You can join the classroom 15 minutes before its scheduled start.");
    }

    $("classroomTitle").textContent = `Grade ${cls.grade} ${cls.subject} — ${cls.topic}`;
    $("classroomModal").classList.remove("hidden");

    const container = $("jitsiContainer");
    container.innerHTML = "";

    if (!window.JitsiMeetExternalAPI) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://meet.jit.si/external_api.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load Jitsi Meet."));
        document.head.appendChild(script);
      });
    }

    const roomName = new URL(cls.meeting_url).pathname.replace(/^\/+/, "");

    activeJitsi = new JitsiMeetExternalAPI("meet.jit.si", {
      roomName: roomName,
      parentNode: container,
      width: "100%",
      height: "100%",
      configOverwrite: { prejoinPageEnabled: true },
      interfaceConfigOverwrite: { MOBILE_APP_PROMO: false }
    });

    activeJitsi.addListener("videoConferenceJoined", async () => {
      try {
        await api(`/api/tutor/classes/${encodeURIComponent(classId)}/start`, { method: "POST" });
        await loadClasses();
      } catch (error) {
        toast(error.message);
      }
    });

    activeJitsi.addListener("videoConferenceLeft", async () => {
      try {
        await api(`/api/tutor/classes/${encodeURIComponent(classId)}/end`, { method: "POST" });
        await loadClasses();
      } catch (error) {
        console.error(error);
      }
    });
  } catch (error) {
    toast(error.message);
  }
}

function closeClassroom() {
  if (activeJitsi) {
    activeJitsi.dispose();
    activeJitsi = null;
  }

  $("jitsiContainer").innerHTML = "";
  $("classroomModal").classList.add("hidden");
}

async function deleteClass(id) {
  if (!confirm("Delete this class?")) return;

  try {
    await api(`/api/tutor/classes/${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadClasses();
    await loadStats();
    toast("Class deleted.");
  } catch (error) {
    toast(error.message);
  }
}

async function loadSchedule() {
  const list = $("scheduleList");

  try {
    const data = await api("/api/tutor/schedule");
    const slots = data.schedule || [];

    if (!slots.length) {
      list.innerHTML = '<p class="field-hint">No availability set.</p>';
      return;
    }

    list.innerHTML = slots.map(slot => `
      <div class="slot-card">
        <h4>${escapeHtml(slot.day_of_week)}</h4>
        <p>${escapeHtml(slot.start_time)} – ${escapeHtml(slot.end_time)}</p>
        <button class="btn-danger" type="button" onclick="deleteSlot('${escapeAttr(slot.id)}')">Remove</button>
      </div>
    `).join("");
  } catch (error) {
    list.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function addSlot(event) {
  event.preventDefault();

  const errorBox = $("scheduleError");
  errorBox.textContent = "";

  const day = $("slotDay").value;
  const start = $("slotStart").value;
  const end = $("slotEnd").value;

  if (!start || !end || start >= end) {
    errorBox.textContent = "End time must be later than start time.";
    return;
  }

  try {
    await api("/api/tutor/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ day, start, end })
    });

    $("scheduleForm").reset();
    await loadSchedule();
    await loadStats();
    toast("Availability slot added.");
  } catch (error) {
    errorBox.textContent = error.message;
  }
}

async function deleteSlot(id) {
  if (!confirm("Remove this availability slot?")) return;

  try {
    await api(`/api/tutor/schedule/${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadSchedule();
    await loadStats();
    toast("Availability slot removed.");
  } catch (error) {
    toast(error.message);
  }
}

// ============================================================
// RESOURCES
// ============================================================

const RESOURCE_EXTENSIONS = /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|txt|png|jpe?g)$/i;

async function loadResources() {
  const list = $("resourceList");

  try {
    const data = await api("/api/tutor/resources");
    const resources = data.resources || [];

    if (!resources.length) {
      list.innerHTML = '<p class="field-hint">You have not published any resources yet.</p>';
      return;
    }

    list.innerHTML = resources.map(resource => {
      const isFile = Boolean(resource.actual_file_key || resource.is_file);
      const action = isFile
        ? `<button type="button" class="btn-secondary" onclick="downloadResource('${escapeAttr(resource.id)}')"><i class="fas fa-download"></i> Download</button>`
        : `<a class="btn-secondary" href="${escapeAttr(resource.file_url || "#")}" target="_blank" rel="noopener noreferrer">Open Link</a>`;

      const details = [
        resource.subject,
        resource.grade_level,
        resource.topic,
        resource.sub_topic
      ].filter(Boolean).map(escapeHtml).join(" · ");

      return `
        <div class="item-card resource-item-card">
          <div class="item-info">
            <h4>${escapeHtml(resource.title || "Untitled resource")}</h4>
            <p>${details}</p>
            <p>${escapeHtml(resource.file_name || "External link")}</p>
          </div>
          <div class="resource-actions">
            ${action}
            <button class="btn-danger" type="button" onclick="deleteResource('${escapeAttr(resource.id)}')">Delete</button>
          </div>
        </div>
      `;
    }).join("");
  } catch (error) {
    list.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function addResource(event) {
  event.preventDefault();

  const form = $("resourceForm");
  const button = $("resourceSubmit");
  const status = $("resourceUploadStatus");

  const title = $("resTitle").value.trim();
  const fileName = $("resFileName").value.trim();
  const subject = $("resSubject").value.trim();
  const grade = $("resGrade").value;
  const topic = $("resTopic").value.trim();
  const subTopic = $("resSubTopic").value.trim();
  const description = $("resDescription").value.trim();
  const docType = $("resType").value;
  const file = $("resFile").files?.[0] || null;
  const url = $("resUrl").value.trim();

  if (!title || !fileName || !subject || !grade || !topic) {
    status.textContent = "Complete the title, file name, subject, grade and topic fields.";
    return;
  }

  if (Boolean(file) === Boolean(url)) {
    status.textContent = "Choose either a file or an external link.";
    return;
  }

  // FIX: Validate the actual uploaded file, not the editable filename field.
  if (file && !RESOURCE_EXTENSIONS.test(file.name)) {
    status.textContent = "Unsupported file type. Please upload a PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, PNG, JPG or JPEG file.";
    return;
  }

  if (url) {
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    } catch {
      status.textContent = "Enter a valid HTTP or HTTPS link.";
      return;
    }
  }

  button.disabled = true;
  button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Publishing...';
  status.textContent = file ? `Uploading ${fileName}...` : "Publishing link...";

  try {
    let data;

    if (file) {
      // FIX: Ensure the filename sent to the Worker has the real extension.
      const actualExtension = file.name.split(".").pop().toLowerCase();
      let uploadFileName = fileName.trim();

      if (!uploadFileName.toLowerCase().endsWith("." + actualExtension)) {
        uploadFileName = uploadFileName.replace(/\.[^.]+$/, "");
        uploadFileName += "." + actualExtension;
      }

      const formData = new FormData();
      formData.append("title", title);
      formData.append("file_name", uploadFileName);
      formData.append("subject", subject);
      formData.append("grade", grade);
      formData.append("topic", topic);
      formData.append("sub_topic", subTopic);
      formData.append("description", description);
      formData.append("doc_type", docType);
      formData.append("file", file, uploadFileName);

      data = await api("/api/tutor/resources", {
        method: "POST",
        body: formData
      });
    } else {
      data = await api("/api/tutor/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          file_name: fileName,
          subject,
          grade,
          topic,
          sub_topic: subTopic,
          description,
          doc_type: docType,
          url
        })
      });
    }

    form.reset();
    status.textContent = "";
    toast("Resource published.");
    await loadResources();
    await loadStats();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = '<i class="fas fa-upload"></i> Publish Resource to Student Library';
  }
}

async function downloadResource(id) {
  try {
    const response = await fetch(
      `${API_BASE}/api/tutor/resources/${encodeURIComponent(id)}/file`,
      { headers: authHeaders() }
    );

    if (!response.ok) {
      let message = "Download failed.";
      try {
        const data = await response.json();
        message = data.error || message;
      } catch {}
      throw new Error(message);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = objectUrl;
    const disposition = response.headers.get("Content-Disposition") || "";
    const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    link.download = encodedName ? decodeURIComponent(encodedName) : "resource";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(objectUrl);
  } catch (error) {
    toast(error.message);
  }
}

async function deleteResource(id) {
  if (!confirm("Delete this resource permanently?")) return;

  try {
    await api(`/api/tutor/resources/${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadResources();
    await loadStats();
    toast("Resource deleted.");
  } catch (error) {
    toast(error.message);
  }
}

async function loadReviews() {
  const list = $("reviewList");

  try {
    const data = await api("/api/tutor/reviews");
    const reviews = data.reviews || [];

    if (!reviews.length) {
      list.innerHTML = '<p class="field-hint">No reviews yet.</p>';
      return;
    }

    list.innerHTML = reviews.map(review => {
      const rating = Math.max(0, Math.min(5, Number(review.rating || 0)));
      return `
        <div class="review-card">
          <div class="review-header">
            <strong>${escapeHtml(review.student_name || "Student")}</strong>
            <div class="stars">${"★".repeat(rating)}${"☆".repeat(5-rating)}</div>
          </div>
          <p>${escapeHtml(review.comment || "")}</p>
        </div>
      `;
    }).join("");
  } catch (error) {
    list.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function toast(message) {
  const element = $("toast");
  if (!element) return;

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(element._timer);
  element._timer = setTimeout(() => element.classList.remove("show"), 3500);
}

function logout() {
  sessionStorage.removeItem("p2p_email");
  sessionStorage.removeItem("p2p_sessionId");
  sessionStorage.removeItem("p2p_name");
  window.location.href = "login.html";
}

function initBackground() {
  const canvas = $("bgCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  const particles = [];

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < 35; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 1,
      speed: Math.random() * .35 + .1
    });
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(127,223,240,.45)";

    for (const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      p.y -= p.speed;
      if (p.y < -5) {
        p.y = height + 5;
        p.x = Math.random() * width;
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}
