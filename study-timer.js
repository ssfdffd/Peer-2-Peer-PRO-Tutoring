// ============================================================
// PEER-2-Peer PRO | Study Timer & Tools Engine (Final + Timetable)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initBackground();
  initTimer();
  initAudio();
  initNotepad();
  initWhiteboard();
  initTimetable();
  initTabs();
  initCleanup();
});

// ---------- 1. TIMER ENGINE ----------
const techniques = {
  pomodoro: { work: 25, shortBreak: 5, longBreak: 15, cycles: 4 },
  '52-17':  { work: 52, shortBreak: 17, cycles: 1 },
  '90-min': { work: 90, shortBreak: 20, cycles: 1 },
  flowtime: { mode: 'countup' },
  custom:   { work: 25, shortBreak: 5, cycles: 1 }
};

let timerState = {
  tech: 'pomodoro',
  visual: 'hourglass',
  timeLeft: 25 * 60,
  totalTime: 25 * 60,
  isRunning: false,
  isBreak: false,
  cycle: 1,
  interval: null,
  lastTickAt: 0
};

function getProgress() {
  if (techniques[timerState.tech].mode === 'countup') {
    return Math.min(timerState.timeLeft / (60 * 60), 1);
  }
  if (timerState.totalTime <= 0) return 0;
  return Math.max(0, Math.min(1, timerState.timeLeft / timerState.totalTime));
}

function initTimer() {
  const techBtns = document.querySelectorAll('#techniqueGrid .opt-btn');
  const visBtns  = document.querySelectorAll('#visualGrid .opt-btn');

  techBtns.forEach(btn => btn.addEventListener('click', () => {
    techBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    timerState.tech = btn.dataset.tech;
    savePrefs();
    resetTimer();
  }));

  visBtns.forEach(btn => btn.addEventListener('click', () => {
    visBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    timerState.visual = btn.dataset.vis;
    savePrefs();
    setActiveVisual();
    updateVisual(getProgress());
  }));

  document.getElementById('btnStart').addEventListener('click', startTimer);
  document.getElementById('btnPause').addEventListener('click', pauseTimer);
  document.getElementById('btnReset').addEventListener('click', resetTimer);

  restorePrefs();
  resetTimer();
}

function savePrefs() {
  try {
    localStorage.setItem('p2p_timer_prefs', JSON.stringify({
      tech: timerState.tech,
      visual: timerState.visual
    }));
  } catch (e) { /* ignore */ }
}

function restorePrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem('p2p_timer_prefs') || '{}');
    if (saved.tech && techniques[saved.tech]) {
      timerState.tech = saved.tech;
      document.querySelectorAll('#techniqueGrid .opt-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.tech === saved.tech);
      });
    }
    if (saved.visual) {
      timerState.visual = saved.visual;
      document.querySelectorAll('#visualGrid .opt-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.vis === saved.visual);
      });
    }
  } catch (e) { /* ignore */ }
}

function startTimer() {
  if (timerState.isRunning) return;
  timerState.isRunning = true;
  timerState.lastTickAt = Date.now();
  document.getElementById('btnStart').disabled = true;
  document.getElementById('btnPause').disabled = false;
  timerState.interval = setInterval(tick, 250);
}

function pauseTimer() {
  timerState.isRunning = false;
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  document.getElementById('btnStart').disabled = false;
  document.getElementById('btnPause').disabled = true;
}

function resetTimer() {
  pauseTimer();
  const tech = techniques[timerState.tech];

  if (tech.mode === 'countup') {
    timerState.totalTime = 0;
    timerState.timeLeft = 0;
    timerState.isBreak = false;
    timerState.cycle = 1;
    document.getElementById('timeDisplay').textContent = "00:00";
    document.getElementById('statusText').textContent = "Flowtime (Counting Up)";
  } else {
    timerState.timeLeft = tech.work * 60;
    timerState.totalTime = tech.work * 60;
    timerState.isBreak = false;
    timerState.cycle = 1;
    document.getElementById('statusText').textContent = "Focus Time";
  }
  updateDisplay();
  setActiveVisual();
  updateVisual(getProgress());
}

function tick() {
  const now = Date.now();
  const elapsed = Math.floor((now - timerState.lastTickAt) / 1000);
  if (elapsed < 1) return;

  if (techniques[timerState.tech].mode === 'countup') {
    timerState.timeLeft += elapsed;
    timerState.lastTickAt += elapsed * 1000;
    updateDisplay();
    updateVisual(getProgress());
    return;
  }

  timerState.timeLeft -= elapsed;
  timerState.lastTickAt += elapsed * 1000;

  if (timerState.timeLeft <= 0) {
    timerState.timeLeft = 0;
    updateDisplay();
    updateVisual(0);
    handleTimerEnd();
    return;
  }
  updateDisplay();
  updateVisual(getProgress());
}

function handleTimerEnd() {
  pauseTimer();
  playChime();
  const tech = techniques[timerState.tech];

  if (!timerState.isBreak) {
    timerState.isBreak = true;
    const isLong = tech.cycles > 1 && (timerState.cycle % tech.cycles === 0);
    const breakMins = isLong ? (tech.longBreak || tech.shortBreak) : tech.shortBreak;
    timerState.timeLeft = breakMins * 60;
    timerState.totalTime = breakMins * 60;
    document.getElementById('statusText').textContent = isLong ? "Long Break" : "Short Break";
    timerState.cycle++;
  } else {
    timerState.isBreak = false;
    timerState.timeLeft = tech.work * 60;
    timerState.totalTime = tech.work * 60;
    document.getElementById('statusText').textContent = "Focus Time";
  }

  updateDisplay();
  updateVisual(getProgress());
  startTimer();
}

function updateDisplay() {
  const m = Math.floor(timerState.timeLeft / 60);
  const s = timerState.timeLeft % 60;
  const txt = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const el = document.getElementById('timeDisplay');
  if (el) el.textContent = txt;
  document.title = `${txt} - Study Timer`;
}

function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.4);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    o.start();
    o.stop(ctx.currentTime + 0.65);
  } catch (e) { /* ignore */ }
}

// ---------- 2. VISUAL ENGINE ----------
function setActiveVisual() {
  document.querySelectorAll('.visual-svg, .visual-div').forEach(el => el.classList.remove('active'));
  const el = document.getElementById(`vis-${timerState.visual}`);
  if (el) el.classList.add('active');
}

function updateVisual(percent) {
  const p = Math.max(0, Math.min(1, percent));

  if (timerState.visual === 'hourglass') {
    const top = document.getElementById('sand-top');
    const bottom = document.getElementById('sand-bottom');
    if (top) top.setAttribute('transform', `translate(0 ${15 * (1 - p)}) scale(1 ${p})`);
    if (bottom) bottom.setAttribute('transform', `translate(0 ${135 * p}) scale(1 ${Math.max(0.001, 1 - p)})`);
  }
  else if (timerState.visual === 'tree') {
    const trunk = document.getElementById('tree-trunk');
    if (trunk) trunk.style.strokeDashoffset = 40 - (40 * p);
    const leaves = document.getElementById('tree-leaves');
    if (leaves) {
      const leafP = p > 0.3 ? (p - 0.3) / 0.7 : 0;
      leaves.style.opacity = leafP;
      leaves.setAttribute('transform', `translate(50 40) scale(${leafP}) translate(-50 -40)`);
    }
  }
  else if (timerState.visual === 'glass') {
    const water = document.getElementById('water-level');
    if (water) {
      const maxH = 78;
      const h = maxH * p;
      water.setAttribute('height', h);
      water.setAttribute('y', 89 - h);
    }
  }
  else if (timerState.visual === 'melt') {
    const cube = document.querySelector('.ice-cube');
    const puddle = document.querySelector('.puddle');
    if (cube && puddle) {
      cube.style.transform = `scaleY(${Math.max(0.001, p)})`;
      cube.style.opacity = p;
      puddle.style.transform = `scaleX(${Math.min(1, 1 - p + 0.15)})`;
    }
  }
  else if (timerState.visual === 'color') {
    const el = document.getElementById('vis-color');
    if (el) {
      const r = Math.round(50 * p);
      const g = Math.round(205 * p);
      const b = Math.round(50 * p + 255 * (1 - p));
      el.style.background = `rgb(${r}, ${g}, ${b})`;
    }
  }
}

// ---------- 3. AUDIO ENGINE ----------
function initAudio() {
  document.querySelectorAll('.vol-slider').forEach(slider => {
    const sound = slider.dataset.sound;
    const audio = document.getElementById(`audio-${sound}`);
    if (!audio) return;

    try {
      const saved = localStorage.getItem(`p2p_vol_${sound}`);
      if (saved !== null) {
        slider.value = saved;
        audio.volume = parseInt(saved, 10) / 100;
      }
    } catch (e) { /* ignore */ }

    slider.addEventListener('input', (e) => {
      const vol = e.target.value / 100;
      audio.volume = vol;
      try { localStorage.setItem(`p2p_vol_${sound}`, e.target.value); } catch (err) {}
      if (vol > 0 && audio.paused) {
        audio.play().catch(() => {});
      } else if (vol === 0 && !audio.paused) {
        audio.pause();
      }
    });
  });
}

// ---------- 4. NOTEPAD ENGINE ----------
function initNotepad() {
  const notepad = document.getElementById('notepad');
  const btnDictate = document.getElementById('btnDictate');
  const status = document.getElementById('dictateStatus');
  if (!notepad || !btnDictate) return;

  notepad.innerHTML = localStorage.getItem('p2p_notepad') || '';
  notepad.addEventListener('input', () => {
    try { localStorage.setItem('p2p_notepad', notepad.innerHTML); } catch (e) {}
  });

  document.getElementById('btnClearNote').addEventListener('click', () => {
    if (confirm('Clear notepad?')) {
      notepad.innerHTML = '';
      localStorage.removeItem('p2p_notepad');
    }
  });

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    btnDictate.disabled = true;
    btnDictate.textContent = 'Dictation not supported';
    return;
  }

  const recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-ZA';

  let manualStop = false;
  let running = false;

  btnDictate.addEventListener('click', () => {
    if (running) {
      manualStop = true;
      try { recognition.stop(); } catch (e) {}
    } else {
      manualStop = false;
      try { recognition.start(); } catch (e) {}
    }
  });

  recognition.onstart = () => {
    running = true;
    btnDictate.innerHTML = '<i class="fas fa-stop"></i> Stop Dictation';
    if (status) status.textContent = 'Listening...';
  };

  recognition.onresult = (event) => {
    let finalTranscript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript + ' ';
    }
    if (finalTranscript) {
      notepad.innerHTML += finalTranscript;
      try { localStorage.setItem('p2p_notepad', notepad.innerHTML); } catch (e) {}
      notepad.scrollTop = notepad.scrollHeight;
    }
  };

  recognition.onerror = (e) => {
    if (status) status.textContent = 'Error: ' + e.error;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') manualStop = true;
  };

  recognition.onend = () => {
    running = false;
    btnDictate.innerHTML = '<i class="fas fa-microphone"></i> Dictate';
    if (!manualStop) {
      try { recognition.start(); } catch (e) {
        if (status) status.textContent = '';
      }
    } else {
      if (status) status.textContent = '';
    }
  };
}

// ---------- 5. WHITEBOARD ENGINE ----------
function initWhiteboard() {
  const canvas = document.getElementById('whiteboardCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const container = canvas.parentElement;
  const textInput = document.getElementById('canvasTextInput');
  let snapshotBeforeResize = null;

  function resize() {
    const newW = container.clientWidth;
    const newH = container.clientHeight;
    if (newW === 0 || newH === 0) return;
    if (canvas.width === newW && canvas.height === newH) return;

    if (canvas.width && canvas.height) {
      try { snapshotBeforeResize = ctx.getImageData(0, 0, canvas.width, canvas.height); } catch (e) {}
    }
    canvas.width = newW;
    canvas.height = newH;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, newW, newH);
    if (snapshotBeforeResize) {
      try { ctx.putImageData(snapshotBeforeResize, 0, 0); } catch (e) {}
      snapshotBeforeResize = null;
    }
  }
  resize();
  window.addEventListener('resize', resize);

  let isDrawing = false;
  let lastX = 0, lastY = 0;
  let startX = 0, startY = 0;
  let currentTool = 'brush';
  let color = '#32cd32';
  let size = 5;
  let previewSnapshot = null;

  document.querySelectorAll('.wb-tool').forEach(t => t.addEventListener('click', (e) => {
    document.querySelectorAll('.wb-tool').forEach(b => b.classList.remove('active'));
    const btn = e.currentTarget;
    btn.classList.add('active');
    currentTool = btn.dataset.tool;
    textInput.style.display = currentTool === 'text' ? 'block' : 'none';
  }));

  document.getElementById('wbColor').addEventListener('input', e => color = e.target.value);
  document.getElementById('wbSize').addEventListener('change', e => size = parseInt(e.target.value, 10));

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      cssX: e.clientX - rect.left,
      cssY: e.clientY - rect.top
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const { x, y, cssX, cssY } = getPos(e);
    lastX = x; lastY = y; startX = x; startY = y;

    if (currentTool === 'text') {
      textInput.style.left = cssX + 'px';
      textInput.style.top = cssY + 'px';
      textInput.style.display = 'block';
      textInput.focus();
      return;
    }

    isDrawing = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

    if (currentTool === 'rect' || currentTool === 'circle') {
      try { previewSnapshot = ctx.getImageData(0, 0, canvas.width, canvas.height); } catch (err) {}
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDrawing) return;
    const { x, y } = getPos(e);

    ctx.strokeStyle = currentTool === 'eraser' ? '#fff' : color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (currentTool === 'brush' || currentTool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      lastX = x; lastY = y;
    } else if (previewSnapshot) {
      try { ctx.putImageData(previewSnapshot, 0, 0); } catch (err) {}
      if (currentTool === 'rect') {
        ctx.strokeRect(startX, startY, x - startX, y - startY);
      } else if (currentTool === 'circle') {
        const r = Math.hypot(x - startX, y - startY);
        ctx.beginPath();
        ctx.arc(startX, startY, r, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
  });

  function endDraw(e) {
    if (!isDrawing) return;
    isDrawing = false;
    previewSnapshot = null;
    if (e && e.pointerId !== undefined) {
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }

  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);
  canvas.addEventListener('pointerleave', endDraw);

  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const x = parseFloat(textInput.style.left) || 0;
      const y = parseFloat(textInput.style.top) || 0;
      ctx.fillStyle = color;
      ctx.font = `${size * 3}px Inter, sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(textInput.value, x, y);
      textInput.value = '';
      textInput.style.display = 'none';
    }
    if (e.key === 'Escape') {
      textInput.value = '';
      textInput.style.display = 'none';
    }
  });

  document.getElementById('btnClearCanvas').addEventListener('click', () => {
    if (confirm('Clear whiteboard?')) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  });

  document.getElementById('btnSaveCanvas').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `whiteboard-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });
}

// ---------- 5b. TIMETABLE ENGINE ----------
const DEFAULT_SUBJECTS = [
  { name: 'Study',    color: '#32cd32' },
  { name: 'Break',    color: '#7fdff0' },
  { name: 'Revision', color: '#ff7eb6' },
  { name: 'Practice', color: '#ffd166' },
  { name: 'Reading',  color: '#9d7bff' }
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TT_STORAGE_KEY = 'p2p_timetable';

const ttState = {
  start: '08:00',
  end: '20:00',
  slotMin: 30,
  rows: 0,
  slots: [],            // slots[day][row] = {subject,color}|null
  subjects: [...DEFAULT_SUBJECTS]
};

function initTimetable() {
  const $ = id => document.getElementById(id);
  if (!$('ttStart')) return; // timetable not on page

  // Load saved
  try {
    const raw = localStorage.getItem(TT_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (saved.start)    ttState.start   = saved.start;
        if (saved.end)      ttState.end     = saved.end;
        if (saved.slotMin)  ttState.slotMin = saved.slotMin;
        if (Array.isArray(saved.slots))      ttState.slots    = saved.slots;
        if (Array.isArray(saved.subjects) && saved.subjects.length) {
          ttState.subjects = saved.subjects;
        }
      }
    }
  } catch (e) { /* ignore */ }

  // Populate toolbar inputs
  $('ttStart').value = ttState.start;
  $('ttEnd').value   = ttState.end;
  $('ttSlot').value  = String(ttState.slotMin);

  // Wire toolbar buttons
  $('btnBuildGrid').addEventListener('click', () => {
    ttState.start   = $('ttStart').value || '08:00';
    ttState.end     = $('ttEnd').value   || '20:00';
    ttState.slotMin = parseInt($('ttSlot').value, 10) || 30;
    rebuildSlotsPreserve();
    buildGrid();
    saveTimetable();
    updateSummary();
    toast('Grid rebuilt');
  });

  $('btnSaveTT').addEventListener('click', () => {
    saveTimetable();
    toast('Timetable saved');
  });

  $('btnLoadTT').addEventListener('click', () => {
    try {
      const raw = localStorage.getItem(TT_STORAGE_KEY);
      if (!raw) return toast('Nothing saved yet');
      const saved = JSON.parse(raw);
      if (saved.start)   ttState.start   = saved.start;
      if (saved.end)     ttState.end     = saved.end;
      if (saved.slotMin) ttState.slotMin = saved.slotMin;
      if (Array.isArray(saved.slots))    ttState.slots = saved.slots;
      if (Array.isArray(saved.subjects) && saved.subjects.length) {
        ttState.subjects = saved.subjects;
      }
      $('ttStart').value = ttState.start;
      $('ttEnd').value   = ttState.end;
      $('ttSlot').value  = String(ttState.slotMin);
      rebuildSlotsPreserve();
      buildGrid();
      buildLegend();
      updateSummary();
      toast('Timetable loaded');
    } catch (e) { toast('Load failed'); }
  });

  $('btnClearTT').addEventListener('click', () => {
    if (!confirm('Clear entire timetable?')) return;
    ttState.slots = [];
    rebuildSlotsPreserve();
    buildGrid();
    saveTimetable();
    updateSummary();
    toast('Timetable cleared');
  });

  $('btnExportTT').addEventListener('click', exportTimetableCSV);

  // Subject modal wiring
  const modal = $('subjectModal');
  const openModal = (subject) => {
    if (!modal) return;
    $('subjName').value   = subject?.name  || '';
    $('subjColor').value  = subject?.color || '#32cd32';
    $('subjTarget').value = subject?.target || 5;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal._editing = subject || null;
    setTimeout(() => $('subjName').focus(), 60);
  };
  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal._editing = null;
  };

  if ($('btnAddSubject'))  $('btnAddSubject').addEventListener('click', () => openModal(null));
  if ($('btnModalCancel')) $('btnModalCancel').addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  if ($('btnModalSave')) $('btnModalSave').addEventListener('click', () => {
    const name = ($('subjName').value || '').trim();
    if (!name) return toast('Subject name required');
    const color  = $('subjColor').value || '#32cd32';
    const target = parseFloat($('subjTarget').value) || 0;

    // Edit mode?
    if (modal && modal._editing) {
      const idx = ttState.subjects.indexOf(modal._editing);
      if (idx >= 0) ttState.subjects[idx] = { name, color, target };
      closeModal();
      buildLegend();
      buildGrid();
      saveTimetable();
      return;
    }

    const existing = ttState.subjects.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      existing.color = color;
      existing.target = target;
      toast(`Updated "${name}"`);
    } else {
      ttState.subjects.push({ name, color, target });
      toast(`Added "${name}"`);
    }
    closeModal();
    buildLegend();
    saveTimetable();
  });

  // "Use in Timer" — apply the next filled subject to the timer
  if ($('btnPlanWithTimer')) $('btnPlanWithTimer').addEventListener('click', () => {
    const next = getNextScheduledSlot();
    if (!next) return toast('No upcoming study slot found');

    // Switch to "custom" technique sized to the slot
    document.querySelectorAll('#techniqueGrid .opt-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tech === 'custom');
    });
    timerState.tech = 'custom';
    techniques.custom.work = Math.max(5, Math.round(ttState.slotMin * 0.9));
    techniques.custom.shortBreak = Math.max(3, Math.round(ttState.slotMin * 0.2));
    resetTimer();

    // Flash a status update
    const statusEl = document.getElementById('statusText');
    if (statusEl) statusEl.textContent = `Focus: ${next.subject}`;
    toast(`Timer set for "${next.subject}" (${ttState.slotMin} min slot)`);
  });

  // Initial render
  rebuildSlotsPreserve();
  buildGrid();
  buildLegend();
  updateSummary();
}

function computeRowCount() {
  const [sh, sm] = ttState.start.split(':').map(Number);
  const [eh, em] = ttState.end.split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin   = eh * 60 + em;
  const diff     = Math.max(0, endMin - startMin);
  return Math.max(1, Math.floor(diff / ttState.slotMin));
}

function slotLabel(rowIdx) {
  const [sh, sm] = ttState.start.split(':').map(Number);
  const t = sh * 60 + sm + rowIdx * ttState.slotMin;
  const h = Math.floor(t / 60) % 24;
  const m = t % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function rebuildSlotsPreserve() {
  const rows = computeRowCount();
  const old  = ttState.slots || [];
  const next = [];
  for (let d = 0; d < 7; d++) {
    const day = [];
    for (let r = 0; r < rows; r++) {
      const prev = old[d] && old[d][r];
      day.push(prev || null);
    }
    next.push(day);
  }
  ttState.slots = next;
  ttState.rows  = rows;
}

function buildGrid() {
  const grid = document.getElementById('timetableGrid');
  if (!grid) return;
  grid.innerHTML = '';

  // Header row
  const corner = document.createElement('div');
  corner.className = 'tt-cell tt-header';
  corner.textContent = 'Time';
  grid.appendChild(corner);

  DAYS.forEach(d => {
    const h = document.createElement('div');
    h.className = 'tt-cell tt-header';
    h.textContent = d;
    grid.appendChild(h);
  });

  const rows = ttState.rows || computeRowCount();
  ttState.rows = rows;

  for (let r = 0; r < rows; r++) {
    // Time column
    const timeCell = document.createElement('div');
    timeCell.className = 'tt-cell tt-time';
    timeCell.textContent = slotLabel(r);
    grid.appendChild(timeCell);

    // 7 day cells
    for (let d = 0; d < 7; d++) {
      const cell = document.createElement('div');
      cell.className = 'tt-cell tt-slot';
      const data = ttState.slots[d]?.[r] || null;

      if (data) {
        cell.classList.add('filled');
        cell.style.background = data.color;
        cell.textContent = data.subject;
        cell.title = `${data.subject} (${slotLabel(r)}) — click to change/remove`;
      } else {
        cell.classList.add('empty');
        cell.textContent = '+';
        cell.title = 'Click to assign a subject';
      }

      cell.addEventListener('click', () => openSlotPicker(d, r, cell));
      grid.appendChild(cell);
    }
  }
}

function openSlotPicker(dayIdx, rowIdx, cellEl) {
  const current = ttState.slots[dayIdx]?.[rowIdx] || null;

  const existing = document.getElementById('ttPicker');
  if (existing) existing.remove();

  const picker = document.createElement('div');
  picker.id = 'ttPicker';
  picker.className = 'tt-picker';

  const rect = cellEl.getBoundingClientRect();
  picker.style.position = 'absolute';
  picker.style.left = (rect.left + window.scrollX) + 'px';
  picker.style.top  = (rect.bottom + window.scrollY + 4) + 'px';

  const title = document.createElement('div');
  title.className = 'tt-picker-title';
  title.textContent = `${DAYS[dayIdx]} • ${slotLabel(rowIdx)}`;
  picker.appendChild(title);

  // Subject options
  ttState.subjects.forEach(sub => {
    const btn = document.createElement('button');
    btn.className = 'tt-picker-opt';
    btn.style.background = sub.color;
    btn.textContent = sub.name;
    btn.addEventListener('click', () => {
      ttState.slots[dayIdx][rowIdx] = { subject: sub.name, color: sub.color };
      picker.remove();
      buildGrid();
      updateSummary();
      saveTimetable();
    });
    picker.appendChild(btn);
  });

  // Custom option
  const custom = document.createElement('button');
  custom.className = 'tt-picker-opt custom';
  custom.textContent = '+ Custom…';
  custom.addEventListener('click', () => {
    const name = prompt('Subject name:');
    if (name && name.trim()) {
      ttState.slots[dayIdx][rowIdx] = { subject: name.trim(), color: '#32cd32' };
      picker.remove();
      buildGrid();
      updateSummary();
      saveTimetable();
    }
  });
  picker.appendChild(custom);

  if (current) {
    const clear = document.createElement('button');
    clear.className = 'tt-picker-opt clear';
    clear.textContent = '✕ Clear slot';
    clear.addEventListener('click', () => {
      ttState.slots[dayIdx][rowIdx] = null;
      picker.remove();
      buildGrid();
      updateSummary();
      saveTimetable();
    });
    picker.appendChild(clear);
  }

  document.body.appendChild(picker);

  // Dismiss on outside click / Escape
  setTimeout(() => {
    const dismiss = (ev) => {
      if (!picker.contains(ev.target)) {
        picker.remove();
        document.removeEventListener('click', dismiss, true);
        document.removeEventListener('keydown', escHandler, true);
      }
    };
    const escHandler = (ev) => {
      if (ev.key === 'Escape') {
        picker.remove();
        document.removeEventListener('click', dismiss, true);
        document.removeEventListener('keydown', escHandler, true);
      }
    };
    document.addEventListener('click', dismiss, true);
    document.addEventListener('keydown', escHandler, true);
  }, 0);
}

function buildLegend() {
  const wrap = document.querySelector('.timetable-legend');
  if (!wrap) return;
  wrap.innerHTML = '';
  ttState.subjects.forEach(sub => {
    const chip = document.createElement('span');
    chip.className = 'legend-chip';
    const dot = document.createElement('span');
    dot.className = 'legend-dot';
    dot.style.background = sub.color;
    chip.appendChild(dot);
    chip.appendChild(document.createTextNode(' ' + sub.name));
    wrap.appendChild(chip);
  });
}

function getNextScheduledSlot() {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // Mon=0..Sun=6
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = ttState.start.split(':').map(Number);
  const startMin = sh * 60 + sm;

  for (let offset = 0; offset < 7; offset++) {
    const d = (dow + offset) % 7;
    for (let r = 0; r < ttState.rows; r++) {
      const data = ttState.slots[d]?.[r];
      if (!data) continue;
      if (offset === 0) {
        const slotStart = startMin + r * ttState.slotMin;
        if (slotStart + ttState.slotMin <= nowMin) continue;
      }
      return { ...data, day: DAYS[d], row: r, label: slotLabel(r) };
    }
  }
  return null;
}

function updateSummary() {
  const el = document.getElementById('ttSummary');
  if (!el) return;

  const totals = {};
  let filled = 0;
  (ttState.slots || []).forEach(day => (day || []).forEach(slot => {
    if (slot) {
      filled++;
      totals[slot.subject] = (totals[slot.subject] || 0) + (ttState.slotMin / 60);
    }
  }));

  if (filled === 0) {
    el.textContent = 'No subjects scheduled yet — click any cell to add.';
    return;
  }

  const totalHrs = (filled * ttState.slotMin / 60).toFixed(1);
  const parts = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .map(([name, hours]) => `${name}: ${hours.toFixed(1)}h`)
    .join(' · ');

  el.textContent = `Total: ${totalHrs}h • ${parts}`;
}

function saveTimetable() {
  try {
    localStorage.setItem(TT_STORAGE_KEY, JSON.stringify({
      start: ttState.start,
      end: ttState.end,
      slotMin: ttState.slotMin,
      slots: ttState.slots,
      subjects: ttState.subjects
    }));
  } catch (e) { /* ignore quota */ }
}

function exportTimetableCSV() {
  const rows = [['Time', ...DAYS]];
  for (let r = 0; r < ttState.rows; r++) {
    const row = [slotLabel(r)];
    for (let d = 0; d < 7; d++) {
      row.push(ttState.slots[d]?.[r]?.subject || '');
    }
    rows.push(row);
  }
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.download = `timetable-${new Date().toISOString().slice(0,10)}.csv`;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  toast('Exported CSV');
}

// Lightweight toast (self-creating)
function toast(msg) {
  let t = document.getElementById('p2pToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'p2pToast';
    t.style.cssText =
      'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);' +
      'background:rgba(0,0,51,0.92);color:#32cd32;border:1px solid #32cd32;' +
      'padding:10px 18px;border-radius:40px;font-weight:600;font-size:0.9rem;' +
      'z-index:9999;opacity:0;transition:opacity 0.25s;pointer-events:none;' +
      'box-shadow:0 8px 30px rgba(0,0,0,0.4);';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = '1';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.style.opacity = '0'; }, 1800);
}

// ---------- 6. TABS & BACKGROUND ----------
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tool-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const tab = document.getElementById(`tab-${btn.dataset.tab}`);
      if (tab) tab.classList.add('active');
    });
  });
}

function initBackground() {
  const c = document.getElementById('bgCanvas');
  if (!c) return;
  const x = c.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h;
  const mouse = { x: -9999, y: -9999 };
  const syms = ['📚', '✏️', '🎓', '⏳', '🌳', '💧'];
  const particles = [];

  const resize = () => {
    w = c.width = window.innerWidth;
    h = c.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

  class P {
    constructor() {
      this.x = Math.random() * w;
      this.y = Math.random() * h;
      this.size = Math.random() * 18 + 14;
      this.vx = (Math.random() - 0.5) * 0.4;
      this.vy = (Math.random() - 0.5) * 0.4;
      this.sym = syms[(Math.random() * syms.length) | 0];
      this.o = Math.random() * 0.15 + 0.05;
    }
    update() {
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d < 150 && d > 0.1) {
        this.x -= (dx / d) * 1.2;
        this.y -= (dy / d) * 1.2;
      }
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < -30) this.x = w + 30;
      if (this.x > w + 30) this.x = -30;
      if (this.y < -30) this.y = h + 30;
      if (this.y > h + 30) this.y = -30;
    }
    draw() {
      x.globalAlpha = this.o;
      x.font = `${this.size}px Arial`;
      x.fillText(this.sym, this.x, this.y);
    }
  }

  for (let i = 0; i < 22; i++) particles.push(new P());

  function loop() {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    requestAnimationFrame(loop);
  }
  if (!reduceMotion) loop();
}

// ---------- 7. CLEANUP ----------
function initCleanup() {
  window.addEventListener('beforeunload', () => {
    if (timerState.interval) clearInterval(timerState.interval);
  });
}
