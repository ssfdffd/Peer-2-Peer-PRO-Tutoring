// ============================================================
// PEER-2-PEER PRO | FLASHCARD ENGINE
// Vanilla JavaScript
// Grades 1–12
// ============================================================

// IMPORTANT:
// Replace this with your actual deployed Cloudflare Worker URL.

const API_BASE = (
  window.P2P_API_BASE ||
  "https://peer2peer-flashcards.YOUR-SUBDOMAIN.workers.dev"
).replace(/\/$/, "");


// ============================================================
// SESSION MANAGEMENT
// ============================================================

const Session = {

  _get(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (error) {
      return fallback;
    }
  },

  _set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {}
  },

  email() {
    return this._get("p2p_email", "");
  },

  id() {
    const value = parseInt(
      this._get("p2p_session_id", "0"),
      10
    );

    return Number.isFinite(value) ? value : 0;
  },

  save(email, id) {
    this._set("p2p_email", email);
    this._set("p2p_session_id", String(id));
  },

  clear() {
    this._set("p2p_email", "");
    this._set("p2p_session_id", "0");
  },

  ok() {
    return !!this.email() && this.id() > 0;
  }
};


// ============================================================
// AUTHENTICATION HEADERS
// ============================================================

function authHeaders(extra) {

  const headers = Object.assign({}, extra || {});

  if (Session.ok()) {

    headers["X-Session-Email"] = Session.email();

    headers["X-Session-Id"] = String(Session.id());

  }

  return headers;
}


// ============================================================
// API REQUEST HANDLER
// ============================================================

async function api(path, options) {

  options = options || {};

  const response = await fetch(API_BASE + path, {

    ...options,

    headers: authHeaders(options.headers || {})

  });

  const contentType =
    response.headers.get("content-type") || "";

  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {

    const message =
      body && body.error
        ? body.error
        : typeof body === "string"
          ? body
          : `HTTP ${response.status}`;

    throw new Error(message);

  }

  return body;
}


// ============================================================
// DOM HELPERS
// ============================================================

const $ = (selector, root) =>
  (root || document).querySelector(selector);

const $$ = (selector, root) =>
  Array.from(
    (root || document).querySelectorAll(selector)
  );


function el(tag, attributes, ...children) {

  const node = document.createElement(tag);

  if (attributes) {

    for (const key in attributes) {

      if (key === "class") {

        node.className = attributes[key];

      } else if (key === "html") {

        node.innerHTML = attributes[key];

      } else if (
        key.startsWith("on") &&
        typeof attributes[key] === "function"
      ) {

        node.addEventListener(
          key.slice(2).toLowerCase(),
          attributes[key]
        );

      } else if (attributes[key] != null) {

        node.setAttribute(key, attributes[key]);

      }

    }

  }

  for (const child of children) {

    if (child == null) continue;

    node.appendChild(
      typeof child === "string"
        ? document.createTextNode(child)
        : child
    );

  }

  return node;
}


// ============================================================
// NOTIFICATIONS
// ============================================================

function toast(message, type) {

  let host = $("#toast-host");

  if (!host) {

    host = el("div", {
      id: "toast-host"
    });

    document.body.appendChild(host);

  }

  const notification = el(
    "div",
    {
      class: "toast " + (type || "info")
    },
    message
  );

  host.appendChild(notification);

  setTimeout(() => {

    notification.classList.add("out");

    setTimeout(() => {
      notification.remove();
    }, 300);

  }, 3200);

}


// ============================================================
// APPLICATION STATE
// ============================================================

const State = {

  grade: 7,

  subject: "",

  topic: "",

  scope: "personal",

  cards: [],

  busy: false,

  algoGrade: 7,

  algoCount: 12,

  filterSubject: "",

  filterGrade: "",

  filterTopic: ""

};


// ============================================================
// SUBJECTS AND GRADES
// ============================================================

const SUBJECTS = [

  { v: "Mathematics", l: "Mathematics" },

  { v: "Mathematical Literacy", l: "Mathematical Literacy" },

  { v: "Physical Sciences", l: "Physical Sciences" },

  { v: "Life Sciences", l: "Life Sciences" },

  { v: "Geography", l: "Geography" },

  { v: "History", l: "History" },

  { v: "Accounting", l: "Accounting" },

  { v: "EMS", l: "EMS" },

  { v: "English", l: "English" },

  { v: "Afrikaans", l: "Afrikaans" },

  { v: "isiZulu", l: "isiZulu" },

  { v: "General", l: "General" }

];

const GRADES = Array.from(
  { length: 12 },
  (_, index) => index + 1
);


// ============================================================
// FORM FIELD GENERATORS
// ============================================================

function fieldSelect(
  id,
  label,
  options,
  onChange,
  value
) {

  const select = el("select", {
    id,

    onchange: event => {
      onChange(event.target.value);
    }

  });

  for (const option of options) {

    const item = el(
      "option",
      {
        value: option.v
      },
      option.l
    );

    if (
      value != null &&
      String(value) === String(option.v)
    ) {

      item.selected = true;

    }

    select.appendChild(item);

  }

  return el(
    "div",
    {
      class: "field"
    },

    el(
      "label",
      {
        for: id
      },
      label
    ),

    select
  );

}


function fieldInput(
  id,
  label,
  placeholder,
  onChange,
  value,
  type
) {

  const input = el("input", {

    id,

    type: type || "text",

    placeholder: placeholder || "",

    oninput: event => {
      onChange(event.target.value);
    }

  });

  if (value != null) {
    input.value = value;
  }

  return el(
    "div",
    {
      class: "field"
    },

    el(
      "label",
      {
        for: id
      },
      label
    ),

    input

  );

}


// ============================================================
// MAIN PAGE RENDER
// ============================================================

function renderShell() {

  document.body.innerHTML = "";

  document.body.appendChild(

    el(
      "div",
      {
        class: "app"
      },

      // NAVIGATION

      el(
        "header",
        {
          class: "topbar"
        },

        el(
          "div",
          {
            class: "brand"
          },

          el(
            "span",
            {
              class: "logo"
            },
            "P2P"
          ),

          el(
            "div",
            {},

            el(
              "h1",
              {},
              "Peer-2-Peer PRO"
            ),

            el(
              "p",
              {
                class: "tag"
              },
              "Flashcard Engine · Grades 1–12"
            )

          )

        ),

        el(
          "div",
          {
            class: "session"
          },

          Session.ok()

            ? el(
                "span",
                {
                  class: "who"
                },
                "Signed in: " + Session.email()
              )

            : el(
                "span",
                {
                  class: "who warn"
                },
                "Not signed in"
              ),

          el(
            "button",
            {
              class: "btn ghost",

              onclick: openAuthDialog
            },

            Session.ok()
              ? "Switch user"
              : "Sign in"
          )

        )

      ),

      // MAIN CONTENT

      el(
        "main",
        {
          class: "layout"
        },

        // UPLOAD SECTION

        el(
          "section",
          {
            class: "panel upload"
          },

          el(
            "h2",
            {},
            "1. Upload a document"
          ),

          el(
            "p",
            {
              class: "hint"
            },
            "DOCX, PDF (text-based), PPTX or TXT. Max 12 MB. Scanned PDFs are rejected."
          ),

          el(
            "div",
            {
              class: "form-grid"
            },

            fieldSelect(
              "subject",
              "Subject",
              SUBJECTS,
              value => State.subject = value
            ),

            fieldSelect(
              "grade",
              "Grade",
              GRADES.map(grade => ({
                v: String(grade),
                l: "Grade " + grade
              })),
              value => State.grade = parseInt(value, 10),
              String(State.grade)
            ),

            fieldInput(
              "topic",
              "Topic (optional)",
              "e.g. Newton's Laws",
              value => State.topic = value
            ),

            fieldSelect(
              "scope",
              "Visibility",
              [
                {
                  v: "personal",
                  l: "Personal (only me)"
                },
                {
                  v: "school",
                  l: "School (my school)"
                },
                {
                  v: "platform",
                  l: "Platform (admin only)"
                }
              ],
              value => State.scope = value,
              "personal"
            )

          ),

          // FILE DROP ZONE

          el(
            "label",
            {
              class: "drop",
              for: "file-input",

              ondragover: event => {

                event.preventDefault();

                event.currentTarget.classList.add("drag");

              },

              ondragleave: event => {

                event.currentTarget.classList.remove("drag");

              },

              ondrop: event => {

                event.preventDefault();

                event.currentTarget.classList.remove("drag");

                const input = $("#file-input");

                if (event.dataTransfer.files.length) {

                  try {

                    input.files = event.dataTransfer.files;

                    onFilePicked({
                      target: input
                    });

                  } catch (error) {

                    toast(
                      "Please use the file browser to select your document.",
                      "warn"
                    );

                  }

                }

              }

            },

            el(
              "input",
              {
                id: "file-input",

                type: "file",

                accept: ".docx,.pdf,.pptx,.txt,.md",

                onchange: onFilePicked
              }
            ),

            el(
              "span",
              {
                class: "drop-title"
              },
              "Drop a file here or click to browse"
            ),

            el(
              "span",
              {
                class: "drop-sub",
                id: "file-name"
              },
              "No file selected"
            )

          ),

          el(
            "button",
            {
              class: "btn primary big",

              id: "btn-generate",

              onclick: onUploadClick,

              disabled: true
            },
            "Generate flashcards"
          )

        ),

        // MATHS GENERATOR

        el(
          "section",
          {
            class: "panel algo"
          },

          el(
            "h2",
            {},
            "2. Or generate practice cards"
          ),

          el(
            "p",
            {
              class: "hint"
            },
            "Pure algorithmic — no document needed. Grade-calibrated maths."
          ),

          el(
            "div",
            {
              class: "form-grid"
            },

            fieldSelect(
              "algo-grade",
              "Grade",

              GRADES.map(grade => ({
                v: String(grade),
                l: "Grade " + grade
              })),

              value => State.algoGrade = parseInt(value, 10),

              "7"
            ),

            fieldInput(
              "algo-count",
              "How many",
              "12",

              value => {

                const count = parseInt(value || "12", 10);

                State.algoCount = Math.max(
                  1,
                  Math.min(50, count || 12)
                );

              },

              "12",

              "number"
            )

          ),

          el(
            "button",
            {
              class: "btn primary big",

              "data-generate-practice": "",

              onclick: onGenerateClick
            },
            "Generate practice cards"
          )

        ),

        // FLASHCARD LIBRARY

        el(
          "section",
          {
            class: "panel library"
          },

          el(
            "h2",
            {},
            "3. Browse the library"
          ),

          el(
            "div",
            {
              class: "filters"
            },

            fieldSelect(
              "filter-subject",
              "Subject",

              [
                {
                  v: "",
                  l: "Any"
                }
              ].concat(SUBJECTS),

              value => State.filterSubject = value
            ),

            fieldSelect(
              "filter-grade",
              "Grade",

              [
                {
                  v: "",
                  l: "Any"
                }
              ].concat(
                GRADES.map(grade => ({
                  v: String(grade),
                  l: "Grade " + grade
                }))
              ),

              value => State.filterGrade = value
            ),

            fieldInput(
              "filter-topic",
              "Topic",
              "",
              value => State.filterTopic = value
            ),

            el(
              "button",
              {
                class: "btn",
                onclick: onBrowseClick
              },
              "Search"
            )

          ),

          el(
            "div",
            {
              class: "cards",
              id: "card-grid"
            }
          )

        )

      ),

      // FOOTER

      el(
        "footer",
        {
          class: "foot"
        },

        "© Peer-2-Peer PRO · Deterministic, provenance-verified flashcards · No AI APIs"

      )

    )

  );

}


// ============================================================
// AUTHENTICATION DIALOG
// ============================================================

function openAuthDialog() {

  const existing = $("#auth-overlay");

  if (existing) {
    existing.remove();
  }

  const email = el(
    "input",
    {
      id: "auth-email",
      type: "email",
      placeholder: "you@school.co.za",
      value: Session.email()
    }
  );

  const sessionId = el(
    "input",
    {
      id: "auth-sid",
      type: "number",
      min: "1",
      placeholder: "Session ID",
      value: Session.id() || ""
    }
  );

  const overlay = el(
    "div",
    {
      id: "auth-overlay",
      class: "overlay"
    },

    el(
      "div",
      {
        class: "dialog"
      },

      el(
        "h3",
        {},
        "Sign in"
      ),

      el(
        "p",
        {
          class: "hint"
        },
        "Use your Peer-2-Peer PRO credentials. The Worker verifies the session ID against D1."
      ),

      el(
        "div",
        {
          class: "field"
        },

        el(
          "label",
          {
            for: "auth-email"
          },
          "Email"
        ),

        email

      ),

      el(
        "div",
        {
          class: "field"
        },

        el(
          "label",
          {
            for: "auth-sid"
          },
          "Session ID"
        ),

        sessionId

      ),

      el(
        "div",
        {
          class: "row"
        },

        el(
          "button",
          {
            class: "btn ghost",

            onclick: () => overlay.remove()
          },
          "Cancel"
        ),

        el(
          "button",
          {
            class: "btn primary",

            onclick: () => {

              const enteredEmail =
                (email.value || "").trim().toLowerCase();

              const enteredId =
                parseInt(sessionId.value, 10);

              if (
                !enteredEmail ||
                !Number.isFinite(enteredId) ||
                enteredId < 1
              ) {

                toast(
                  "Enter a valid email and session ID.",
                  "warn"
                );

                return;

              }

              Session.save(
                enteredEmail,
                enteredId
              );

              overlay.remove();

              renderShell();

              toast(
                "Session details saved. Your Worker will verify access when you make a request.",
                "ok"
              );

            }

          },
          "Save"
        )

      )

    )

  );

  document.body.appendChild(overlay);

}


// ============================================================
// FILE UPLOAD
// ============================================================

let pickedFile = null;


function onFilePicked(event) {

  const file =
    event.target.files &&
    event.target.files[0];

  pickedFile = file || null;

  // Check allowed extensions.

  const allowed =
    /\.(pdf|docx|pptx|txt|md)$/i;

  if (file && !allowed.test(file.name)) {

    pickedFile = null;

    event.target.value = "";

    $("#file-name").textContent =
      "Unsupported file type";

    $("#btn-generate").disabled = true;

    toast(
      "Choose a PDF, DOCX, PPTX, TXT or MD file.",
      "warn"
    );

    return;

  }

  // Maximum 12 MB.

  if (file && file.size > 12 * 1024 * 1024) {

    pickedFile = null;

    event.target.value = "";

    $("#file-name").textContent =
      "File exceeds 12 MB";

    $("#btn-generate").disabled = true;

    toast(
      "Please choose a file smaller than 12 MB.",
      "warn"
    );

    return;

  }

  $("#file-name").textContent = file
    ? `${file.name} · ${(file.size / 1024).toFixed(1)} KB`
    : "No file selected";

  $("#btn-generate").disabled = !file;

}


// ============================================================
// PROCESS DOCUMENT AND GENERATE FLASHCARDS
// ============================================================

async function onUploadClick() {

  if (!Session.ok()) {

    openAuthDialog();

    return;

  }

  if (!pickedFile) {

    toast(
      "Pick a file first.",
      "warn"
    );

    return;

  }

  if (State.busy) {
    return;
  }

  State.busy = true;

  const button = $("#btn-generate");

  button.disabled = true;

  button.textContent = "Extracting…";

  const formData = new FormData();

  formData.append("file", pickedFile);

  formData.append("scope", $("#scope").value);

  formData.append("subject", $("#subject").value);

  formData.append("grade", $("#grade").value);

  formData.append("topic", $("#topic").value);

  try {

    const result = await api(
      "/api/extract",
      {
        method: "POST",
        body: formData
      }
    );

    const warnings =
      (result.warnings || []).length
        ? " · " + result.warnings.join("; ")
        : "";

    toast(
      `Generated ${result.cards} card(s) from ${String(result.format || "document").toUpperCase()}${warnings}`,
      "ok"
    );

    if (
      result.preview &&
      result.preview.length
    ) {

      State.cards = result.preview.map(card => ({

        front_text: card.front,

        back_text: card.back,

        subject: result.subject || "",

        grade: result.grade || "",

        topic: result.topic || "",

        generation_method: card.method || ""

      }));

      renderCards(State.cards);

    }

  } catch (error) {

    toast(
      "Upload failed: " + error.message,
      "error"
    );

  } finally {

    State.busy = false;

    if (button.isConnected) {

      button.disabled = false;

      button.textContent = "Generate flashcards";

    }

  }

}


// ============================================================
// ALGORITHMIC MATHS PRACTICE
// ============================================================

async function onGenerateClick(event) {

  if (!Session.ok()) {

    openAuthDialog();

    return;

  }

  if (State.busy) {
    return;
  }

  State.busy = true;

  const button = event.currentTarget;

  const originalText = button.textContent;

  button.disabled = true;

  button.textContent = "Generating…";

  try {

    const grade =
      parseInt($("#algo-grade").value, 10);

    const count =
      parseInt($("#algo-count").value || "12", 10);

    const result = await api(
      "/api/generate",
      {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          grade,
          count
        })

      }
    );

    toast(
      `Generated ${result.count} practice card(s).`,
      "ok"
    );

    State.cards = (result.cards || []).map(card => ({

      front_text: card.front,

      back_text: card.back,

      subject: "Mathematics",

      grade,

      topic: "Algorithmic",

      generation_method: "algorithmic"

    }));

    renderCards(State.cards);

  } catch (error) {

    toast(
      "Generate failed: " + error.message,
      "error"
    );

  } finally {

    State.busy = false;

    if (button.isConnected) {

      button.disabled = false;

      button.textContent = originalText;

    }

  }

}


// ============================================================
// BROWSE FLASHCARD LIBRARY
// ============================================================

async function onBrowseClick() {

  if (!Session.ok()) {

    openAuthDialog();

    return;

  }

  const query = new URLSearchParams();

  const subject =
    $("#filter-subject").value;

  const grade =
    $("#filter-grade").value;

  const topic =
    $("#filter-topic").value;

  if (subject) {
    query.set("subject", subject);
  }

  if (grade) {
    query.set("grade", grade);
  }

  if (topic) {
    query.set("topic", topic);
  }

  query.set("limit", "100");

  try {

    const result = await api(
      "/api/flashcards?" + query.toString(),
      {
        method: "GET"
      }
    );

    State.cards = result.cards || [];

    renderCards(State.cards);

    if (!State.cards.length) {

      toast(
        "No cards match those filters.",
        "warn"
      );

    }

  } catch (error) {

    toast(
      "Browse failed: " + error.message,
      "error"
    );

  }

}


// ============================================================
// RENDER FLASHCARD LIBRARY
// ============================================================

function renderCards(cards) {

  const grid = $("#card-grid");

  if (!grid) {
    return;
  }

  grid.innerHTML = "";

  if (!cards || !cards.length) {

    grid.appendChild(

      el(
        "div",
        {
          class: "empty"
        },

        "No cards to show yet. Upload a document or generate practice cards above."

      )

    );

    return;

  }

  cards.forEach((card, index) => {

    grid.appendChild(
      cardEl(card, index)
    );

  });

}


// ============================================================
// INDIVIDUAL FLASHCARD
// ============================================================

function cardEl(card, index) {

  const wrapper = el(
    "article",
    {
      class: "card"
    }
  );

  // Card metadata.

  wrapper.appendChild(

    el(
      "div",
      {
        class: "card-meta"
      },

      el(
        "span",
        {
          class: "pill"
        },
        card.subject || "General"
      ),

      el(
        "span",
        {
          class: "pill"
        },
        card.grade
          ? "Grade " + card.grade
          : "—"
      ),

      el(
        "span",
        {
          class: "pill ghost"
        },
        card.generation_method || "auto"
      )

    )

  );

  // Question.

  wrapper.appendChild(

    el(
      "div",
      {
        class: "card-q"
      },
      card.front_text || ""
    )

  );

  // Answer.

  const answer = el(
    "div",
    {
      class: "card-a hidden"
    },
    card.back_text || ""
  );

  wrapper.appendChild(answer);

  // Reveal answer button.

  wrapper.appendChild(

    el(
      "button",
      {
        class: "btn tiny",

        onclick: event => {

          const isHidden =
            answer.classList.toggle("hidden");

          event.currentTarget.textContent =
            isHidden
              ? "Show answer"
              : "Hide answer";

        }

      },
      "Show answer"
    )

  );

  // Card number.

  wrapper.appendChild(

    el(
      "div",
      {
        class: "card-num"
      },
      "#" + String(index + 1).padStart(2, "0")
    )

  );

  return wrapper;

}


// ============================================================
// APPLICATION STARTUP
// ============================================================

document.addEventListener(
  "DOMContentLoaded",
  () => {

    renderShell();

    if (!Session.ok()) {

      setTimeout(
        openAuthDialog,
        400
      );

    }

  }
);
