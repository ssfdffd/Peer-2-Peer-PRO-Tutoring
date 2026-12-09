// ============================================================
// PEER-2-Peer PRO | Study Timer & Tools Engine
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initBackground();
  initTimer();
  initAudio();
  initNotepad();
  initWhiteboard();
  initTabs();
});

// ---------- 1. TIMER ENGINE ----------
const techniques = {
  pomodoro: { work: 25, shortBreak: 5, longBreak: 15, cycles: 4 },
  '52-17': { work: 52, shortBreak: 17, cycles: 1 },
  '90-min': { work: 90, shortBreak: 20, cycles: 1 },
  flowtime: { mode: 'countup' },
  custom: { work: 25, shortBreak: 5, cycles: 1 }
};

let timerState = {
  tech: 'pomodoro', visual: 'hourglass',
  timeLeft: 25 * 60, totalTime: 25 * 60,
  isRunning: false, isBreak: false, cycle: 1,
  interval: null, flowStart: null
};

function initTimer() {
  const techBtns = document.querySelectorAll('#techniqueGrid .opt-btn');
  const visBtns = document.querySelectorAll('#visualGrid .opt-btn');

  techBtns.forEach(btn => btn.addEventListener('click', (e) => {
    techBtns.forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    timerState.tech = e.target.dataset.tech;
    resetTimer();
  }));

  visBtns.forEach(btn => btn.addEventListener('click', (e) => {
    visBtns.forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    timerState.visual = e.target.dataset.vis;
    updateVisual(100); // Reset visual
  }));

  document.getElementById('btnStart').addEventListener('click', startTimer);
  document.getElementById('btnPause').addEventListener('click', pauseTimer);
  document.getElementById('btnReset').addEventListener('click', resetTimer);
  resetTimer();
}

function startTimer() {
  if (timerState.isRunning) return;
  timerState.isRunning = true;
  document.getElementById('btnStart').disabled = true;
  document.getElementById('btnPause').disabled = false;

  if (techniques[timerState.tech].mode === 'countup') {
    timerState.flowStart = Date.now() - (timerState.totalTime * 1000);
    timerState.interval = setInterval(tickFlowtime, 1000);
  } else {
    timerState.interval = setInterval(tickCountdown, 1000);
  }
}

function pauseTimer() {
  timerState.isRunning = false;
  clearInterval(timerState.interval);
  document.getElementById('btnStart').disabled = false;
  document.getElementById('btnPause').disabled = true;
}

function resetTimer() {
  pauseTimer();
  const tech = techniques[timerState.tech];
  if (tech.mode === 'countup') {
    timerState.totalTime = 0;
    timerState.timeLeft = 0;
    document.getElementById('timeDisplay').textContent = "00:00";
    document.getElementById('statusText').textContent = "Flowtime (Counting Up)";
  } else {
    timerState.timeLeft = tech.work * 60;
    timerState.totalTime = tech.work * 60;
    timerState.isBreak = false;
    timerState.cycle = 1;
    document.getElementById('statusText').textContent = "Focus Time";
    updateDisplay();
  }
  updateVisual(100);
}

function tickCountdown() {
  timerState.timeLeft--;
  if (timerState.timeLeft <= 0) handleTimerEnd();
  else updateDisplay();
  
  const progress = (timerState.timeLeft / timerState.totalTime) * 100;
  updateVisual(timerState.isBreak ? 100 - progress : progress);
}

function tickFlowtime() {
  timerState.timeLeft++;
  updateDisplay();
}

function handleTimerEnd() {
  pauseTimer();
  const tech = techniques[timerState.tech];
  // Simple notification sound
  const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZSA0PVqzn77BdGAg+ltryxnkpBS1+zPLaizsKGGS57OihUBELTKXh8bllHAU2j9n1unEiBC13yO/eizEIHWq+8+OZSA0PVqzn8K9cGA...'); // Short beep
  audio.play().catch(()=>{});

  if (!timerState.isBreak) {
    timerState.isBreak = true;
    if (tech.cycles > 1 && timerState.cycle % tech.cycles === 0) {
      timerState.timeLeft = tech.longBreak * 60;
      timerState.totalTime = tech.longBreak * 60;
      document.getElementById('statusText').textContent = "Long Break";
    } else {
      timerState.timeLeft = tech.shortBreak * 60;
      timerState.totalTime = tech.shortBreak * 60;
      document.getElementById('statusText').textContent = "Short Break";
    }
    timerState.cycle++;
    startTimer();
  } else {
    timerState.isBreak = false;
    timerState.timeLeft = tech.work * 60;
    timerState.totalTime = tech.work * 60;
    document.getElementById('statusText').textContent = "Focus Time";
    updateDisplay();
  }
}

function updateDisplay() {
  const m = Math.floor(timerState.timeLeft / 60);
  const s = timerState.timeLeft % 60;
  document.getElementById('timeDisplay').textContent = 
    `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  document.title = `${document.getElementById('timeDisplay').textContent} - Study Timer`;
}

// ---------- 2. VISUAL ENGINE ----------
function updateVisual(percent) {
  // Hide all
  document.querySelectorAll('.visual-svg, .visual-div').forEach(el => el.classList.remove('active'));
  const activeId = `vis-${timerState.visual}`;
  const activeEl = document.getElementById(activeId);
  if(activeEl) activeEl.classList.add('active');

  const p = percent / 100;

  if (timerState.visual === 'hourglass') {
    document.getElementById('sand-top').setAttribute('transform', `scale(1, ${p}) translate(0, ${15 * (1-p)})`);
    document.getElementById('sand-bottom').setAttribute('transform', `scale(1, ${1-p}) translate(0, 80)`);
  } 
  else if (timerState.visual === 'tree') {
    document.getElementById('tree-trunk').style.strokeDashoffset = 40 - (40 * p);
    const leaves = document.getElementById('tree-leaves');
    leaves.style.opacity = p > 0.3 ? (p - 0.3) * 1.4 : 0;
    leaves.setAttribute('transform', `scale(${p > 0.3 ? (p-0.3)*1.5 : 0})`);
  }
  else if (timerState.visual === 'glass') {
    document.getElementById('water-level').setAttribute('height', 78 * p);
    document.getElementById('water-level').setAttribute('y', 89 - (78 * p));
  }
  else if (timerState.visual === 'melt') {
    const cube = document.querySelector('.ice-cube');
    const puddle = document.querySelector('.puddle');
    cube.style.transform = `scaleY(${p})`;
    cube.style.opacity = p;
    puddle.style.transform = `scaleX(${1 - p + 0.2})`;
  }
  else if (timerState.visual === 'color') {
    const el = document.getElementById('vis-color');
    // Interpolate from Green to Navy
    const r = Math.round(50 * p);
    const g = Math.round(205 * p);
    const b = Math.round(50 * p + 51 * (1-p));
    el.style.background = `rgb(${r}, ${g}, ${b})`;
  }
}

// ---------- 3. AUDIO ENGINE ----------
function initAudio() {
  const sliders = document.querySelectorAll('.vol-slider');
  sliders.forEach(slider => {
    slider.addEventListener('input', (e) => {
      const sound = e.target.dataset.sound;
      const audio = document.getElementById(`audio-${sound}`);
      const vol = e.target.value / 100;
      audio.volume = vol;
      if (vol > 0 && audio.paused) audio.play();
      else if (vol === 0) audio.pause();
    });
  });
}

// ---------- 4. NOTEPAD ENGINE (Web Speech API) ----------
function initNotepad() {
  const notepad = document.getElementById('notepad');
  const btnDictate = document.getElementById('btnDictate');
  const status = document.getElementById('dictateStatus');
  
  // Auto-save to localStorage
  notepad.innerHTML = localStorage.getItem('p2p_notepad') || '';
  notepad.addEventListener('input', () => localStorage.setItem('p2p_notepad', notepad.innerHTML));
  document.getElementById('btnClearNote').addEventListener('click', () => {
    if(confirm('Clear notepad?')) { notepad.innerHTML = ''; localStorage.removeItem('p2p_notepad'); }
  });

  // Speech Recognition (Native Browser API - No AI cost)
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-ZA'; // South African English

    let isListening = false;
    btnDictate.addEventListener('click', () => {
      if (isListening) {
        recognition.stop();
        btnDictate.innerHTML = '<i class="fas fa-microphone"></i> Dictate';
        status.textContent = '';
      } else {
        recognition.start();
        btnDictate.innerHTML = '<i class="fas fa-stop"></i> Stop Dictation';
        status.textContent = 'Listening...';
      }
      isListening = !isListening;
    });

    recognition.onresult = (event) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript + ' ';
      }
      if (finalTranscript) {
        notepad.innerHTML += finalTranscript;
        localStorage.setItem('p2p_notepad', notepad.innerHTML);
        notepad.scrollTop = notepad.scrollHeight;
      }
    };
    recognition.onerror = (e) => { status.textContent = 'Error: ' + e.error; isListening = false; };
    recognition.onend = () => { if(isListening) recognition.start(); }; // Auto-restart
  } else {
    btnDictate.disabled = true;
    btnDictate.textContent = 'Dictation not supported in this browser';
  }
}

// ---------- 5. WHITEBOARD ENGINE ----------
function initWhiteboard() {
  const canvas = document.getElementById('whiteboardCanvas');
  const ctx = canvas.getContext('2d');
  const container = canvas.parentElement;
  
  // Resize canvas to container
  function resize() {
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
  }
  resize(); window.addEventListener('resize', resize);

  let isDrawing = false, lastX = 0, lastY = 0;
  let currentTool = 'brush', color = '#32cd32', size = 5;
  let startX, startY;

  const tools = document.querySelectorAll('.wb-tool');
  tools.forEach(t => t.addEventListener('click', (e) => {
    tools.forEach(b => b.classList.remove('active'));
    const btn = e.currentTarget;
    btn.classList.add('active');
    currentTool = btn.dataset.tool;
    document.getElementById('canvasTextInput').style.display = currentTool === 'text' ? 'block' : 'none';
  }));

  document.getElementById('wbColor').addEventListener('input', e => color = e.target.value);
  document.getElementById('wbSize').addEventListener('change', e => size = e.target.value);

  canvas.addEventListener('mousedown', startDraw);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', endDraw);
  canvas.addEventListener('mouseout', endDraw);

  // Text tool input
  const textInput = document.getElementById('canvasTextInput');
  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      ctx.fillStyle = color;
      ctx.font = `${size * 3}px Inter`;
      ctx.fillText(textInput.value, parseFloat(textInput.style.left), parseFloat(textInput.style.top));
      textInput.value = ''; textInput.style.display = 'none';
    }
  });

  function startDraw(e) {
    isDrawing = true;
    const rect = canvas.getBoundingClientRect();
    lastX = e.clientX - rect.left; lastY = e.clientY - rect.top;
    startX = lastX; startY = lastY;

    if (currentTool === 'text') {
      textInput.style.left = lastX + 'px';
      textInput.style.top = lastY + 'px';
      textInput.style.display = 'block';
      textInput.focus();
      isDrawing = false;
    }
  }

  function draw(e) {
    if (!isDrawing) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;

    ctx.strokeStyle = currentTool === 'eraser' ? '#fff' : color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';

    if (currentTool === 'brush' || currentTool === 'eraser') {
      ctx.beginPath(); ctx.moveTo(lastX, lastY); ctx.lineTo(x, y); ctx.stroke();
    }
    lastX = x; lastY = y;
  }

  function endDraw(e) {
    if (!isDrawing) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    ctx.strokeStyle = color; ctx.lineWidth = size;

    if (currentTool === 'rect') {
      ctx.strokeRect(startX, startY, x - startX, y - startY);
    } else if (currentTool === 'circle') {
      const radius = Math.sqrt(Math.pow(x - startX, 2) + Math.pow(y - startY, 2));
      ctx.beginPath(); ctx.arc(startX, startY, radius, 0, 2 * Math.PI); ctx.stroke();
    }
    isDrawing = false;
  }

  document.getElementById('btnClearCanvas').addEventListener('click', () => {
    if(confirm('Clear whiteboard?')) { ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); }
  });
  document.getElementById('btnSaveCanvas').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = 'my-whiteboard.png';
    link.href = canvas.toDataURL();
    link.click();
  });
}

// ---------- 6. TABS & BACKGROUND ----------
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tool-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });
}

function initBackground() {
  const c = document.getElementById('bgCanvas'), x = c.getContext('2d');
  let w, h, m = {x:0,y:0}, p = [];
  const syms = ['📚','✏️','🎓','⏳','🌳','💧'];
  const rs = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  rs(); addEventListener('resize', rs);
  addEventListener('mousemove', e => { m.x = e.clientX; m.y = e.clientY; });
  class P {
    constructor() { this.x = Math.random()*w; this.y = Math.random()*h; this.s = Math.random()*20+15; this.vx = (Math.random()-.5)*.5; this.vy = (Math.random()-.5)*.5; this.sym = syms[Math.random()*syms.length|0]; this.o = Math.random()*.2+.05; }
    u() { const dx = m.x-this.x, dy = m.y-this.y, d = Math.hypot(dx,dy); if(d<150) { this.x -= dx*.02; this.y -= dy*.02; } this.x += this.vx; this.y += this.vy; if(this.x<0)this.x=w; if(this.x>w)this.x=0; if(this.y<0)this.y=h; if(this.y>h)this.y=0; }
    d() { x.globalAlpha = this.o; x.font = this.s+'px Arial'; x.fillText(this.sym, this.x, this.y); }
  }
  for(let i=0;i<25;i++) p.push(new P());
  (function loop() { x.clearRect(0,0,w,h); p.forEach(q => { q.u(); q.d(); }); requestAnimationFrame(loop); })();
}
