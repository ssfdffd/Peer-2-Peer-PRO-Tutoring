/* ⚠️ PASTE YOUR NEW WORKER URL HERE AFTER DEPLOY (Step 7) */
const REG_API_BASE = "https://p2p-registration.YOUR-SUBDOMAIN.workers.dev";

/* ---------- Tabs ---------- */
const tabs = document.querySelectorAll('.role-tab');
const panels = document.querySelectorAll('.panel');
tabs.forEach(t => t.addEventListener('click', () => {
  tabs.forEach(x => x.classList.remove('active'));
  panels.forEach(p => p.classList.remove('active'));
  t.classList.add('active');
  document.getElementById('panel-' + t.dataset.role).classList.add('active');
  history.replaceState(null, '', '#' + t.dataset.role);
}));
if (location.hash) { const t = document.querySelector(`.role-tab[data-role="${location.hash.slice(1)}"]`); if (t) t.click(); }

/* ---------- Conditional fields ---------- */
const empSel = document.getElementById('employmentStatus');
empSel.addEventListener('change', () => {
  const w = document.getElementById('institutionWrap');
  w.classList.toggle('hidden', empSel.value !== 'employed');
  w.querySelector('input').required = empSel.value === 'employed';
});
document.getElementById('citizenship').addEventListener('change', e => {
  const w = document.getElementById('saqaWrap');
  w.classList.toggle('hidden', e.target.value !== 'foreign');
  w.querySelector('input').required = e.target.value === 'foreign';
});

/* ---------- Validators ---------- */
const normPhone = p => (p || '').replace(/[\s()-]/g, '').replace(/^\+?27/, '0');
const isEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const isPhone = p => /^(0\d{9})$/.test(normPhone(p));
const isPostal = c => /^\d{4}$/.test(c);
function isSAId(id){ if(!/^\d{10}$/.test(id)) return false; let s=0,d=true; for(let i=id.length-1;i>=0;i--){let n=+id[i]; if(d){n*=2; if(n>9)n-=9;} s+=n; d=!d;} return s%10===0; }
function pwdRules(p){ return {
  len: p.length > 5,
  upper: (p.match(/[A-Z]/g)||[]).length >= 2,
  special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(p),
  digit: (p.match(/\d/g)||[]).length >= 2
}; }

/* ---------- Live password checklist ---------- */
document.querySelectorAll('form').forEach(form => {
  const list = form.querySelector('.pwd-rules'); if(!list) return;
  const pw = form.querySelector('[name="password"]'), cf = form.querySelector('[name="confirmPassword"]');
  const paint = (li, ok) => { li.classList.remove('ok','bad'); li.classList.add(ok?'ok':'bad'); };
  const update = () => {
    const r = pwdRules(pw.value);
    Object.keys(r).forEach(k => paint(list.querySelector(`[data-rule="${k}"]`), r[k]));
    paint(list.querySelector('[data-rule="match"]'), pw.value === cf.value && cf.value.length > 0);
  };
  pw.addEventListener('input', update); cf.addEventListener('input', update);
});

/* ---------- Helpers ---------- */
function vals(form){ const o={}; new FormData(form).forEach((v,k)=>{ if(!o[k]) o[k]=v; }); return o; }
function showErr(id,msg){ const el=document.getElementById(id); el.textContent=msg; el.scrollIntoView({behavior:'smooth',block:'center'}); }
function success(code,msg){
  document.getElementById('successCode').textContent = code;
  document.getElementById('successMsg').textContent = msg;
  document.getElementById('successModal').classList.remove('hidden');
}
async function post(path, body, isForm){
  const res = await fetch(REG_API_BASE + path, {
    method:'POST',
    body: isForm ? body : JSON.stringify(body),
    ...(isForm ? {} : {headers:{'Content-Type':'application/json'}})
  });
  return res.json();
}

/* ---------- Common client checks ---------- */
function baseChecks(v, errId){
  if(!v.firstName||!v.lastName) return showErr(errId,'Name and surname are required.');
  if(!isEmail(v.email)) return showErr(errId,'Please enter a valid email address.');
  if(!isPhone(v.phone)) return showErr(errId,'Please enter a valid SA phone number (e.g. 082 123 4567).');
  if(!isPostal(v.postalCode)) return showErr(errId,'Postal code must be 4 digits.');
  const r = pwdRules(v.password||'');
  if(!(r.len&&r.upper&&r.special&&r.digit)) return showErr(errId,'Password needs: >5 chars, 2 capitals, 1 special char, 2 numbers.');
  if(v.password!==v.confirmPassword) return showErr(errId,'Passwords do not match.');
  return true;
}

/* ---------- STUDENT ---------- */
document.getElementById('studentForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form=e.target, btn=form.querySelector('button'), v=vals(form);
  if(!baseChecks(v,'studentErr')) return;
  if(!form.agreeGuardian.checked) return showErr('studentErr','Guardian consent is required.');
  if(!form.agreeTerms.checked||!form.agreePopia.checked||!form.agreePersonalData.checked)
    return showErr('studentErr','All three legal consent checkboxes must be accepted.');
  btn.disabled=true; btn.textContent='Creating account…';
  try{
    const r = await post('/api/register/student', v);
    if(r.success) success(r.student_code, r.message);
    else showErr('studentErr', r.error||'Registration failed.');
  }catch(err){ showErr('studentErr','Connection error: '+err.message); }
  finally{ btn.disabled=false; btn.textContent='Create Student Account'; }
});

/* ---------- TEACHER ---------- */
document.getElementById('teacherForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form=e.target, btn=form.querySelector('button'), v=vals(form);
  if(!baseChecks(v,'teacherErr')) return;
  if(!isSAId(v.idNumber)) return showErr('teacherErr','SA ID number must be a valid 10-digit ID.');
  if(v.employmentStatus==='employed' && !v.institution) return showErr('teacherErr','Please state your school/institution.');
  if(!isPhone(v.emergencyNumber) || normPhone(v.emergencyNumber)===normPhone(v.phone))
    return showErr('teacherErr','Emergency contact number must be valid and different from your own number.');
  if(!form.agreeTerms.checked) return showErr('teacherErr','You must accept the legal terms.');
  const fd=new FormData(form);
  const req=['file_sace','file_cv','file_certified_id','file_police_clearance','file_matric','file_highest_qualification','file_bank_proof', ...(v.citizenship==='foreign'?['file_saqa_dbe']:[])];
  const missing=req.filter(k=>{const f=fd.get(k); return !f||typeof f==='string'||f.size===0;});
  if(missing.length) return showErr('teacherErr','Please attach all required documents: '+missing.map(m=>m.replace('file_','')).join(', '));
  btn.disabled=true; btn.textContent='Submitting application…';
  try{
    const r = await post('/api/register/teacher', fd, true);
    if(r.success) success(r.teacher_code, r.message);
    else showErr('teacherErr', r.error||'Registration failed.');
  }catch(err){ showErr('teacherErr','Connection error: '+err.message); }
  finally{ btn.disabled=false; btn.textContent='Apply as Educator'; }
});

/* ---------- SCHOOL ---------- */
document.getElementById('schoolForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form=e.target, btn=form.querySelector('button'), v=vals(form);
  if(!v.schoolName) return showErr('schoolErr','School name is required.');
  if(!/^\d{8}$/.test(v.emisNumber||'')) return showErr('schoolErr','EMIS number must be 8 digits.');
  if(!isEmail(v.adminEmail)||!isPhone(v.adminPhone)) return showErr('schoolErr','Admin email/phone invalid.');
  if(!isEmail(v.principalEmail)||!isPhone(v.principalPhone)) return showErr('schoolErr','Principal email/phone invalid.');
  const phases=[...form.querySelectorAll('input[name="phases"]:checked')].map(i=>i.value);
  const grades=[...form.querySelectorAll('input[name="grades"]:checked')].map(i=>i.value);
  if(!phases.length) return showErr('schoolErr','Select at least one academic phase.');
  if(!grades.length) return showErr('schoolErr','Select at least one grade to host.');
  if(!form.agreeTerms.checked) return showErr('schoolErr','You must accept the institutional terms.');
  const fd=new FormData(form);
  fd.set('phases', JSON.stringify(phases)); fd.set('grades', JSON.stringify(grades));
  const req=['file_principal_sace','file_proof_of_registration','file_sars_tax'];
  const missing=req.filter(k=>{const f=fd.get(k); return !f||typeof f==='string'||f.size===0;});
  if(missing.length) return showErr('schoolErr','Please attach: '+missing.join(', '));
  btn.disabled=true; btn.textContent='Submitting request…';
  try{
    const r = await post('/api/register/school', fd, true);
    if(r.success) success(r.school_code, r.message);
    else showErr('schoolErr', r.error||'Registration failed.');
  }catch(err){ showErr('schoolErr','Connection error: '+err.message); }
  finally{ btn.disabled=false; btn.textContent='Request Institutional Account'; }
});

/* File input labels */
document.querySelectorAll('.file-input').forEach(inp=>{
  inp.addEventListener('change',()=>{ const l=inp.closest('.ig').querySelector('label'); if(inp.files.length) l.textContent+=' ✓'; });
});
