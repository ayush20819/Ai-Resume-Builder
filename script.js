// ╔══════════════════════════════════════════╗
const GEMINI_API_KEY = 'AIzaSyCU9kG_-5p5WecyZLYZN_8nQZnPfjPxgwM';
// ╚══════════════════════════════════════════╝

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// ── QUESTIONS (extras now split into 3 separate questions) ──
const questions = [
  { key: 'name', q: "Hi! 👋 What's your full name?", chips: [] },
  { key: 'role', q: "What job role are you targeting?", chips: ['Software Engineer', 'Data Analyst', 'Product Manager', 'UI/UX Designer', 'Marketing Manager'] },
  { key: 'email', q: "Your email address?", chips: [] },
  { key: 'phone', q: "Your phone number?", chips: [] },
  { key: 'location', q: "City / country?", chips: [] },
  { key: 'summary', q: "Describe yourself professionally in 1–2 sentences. (I'll polish it)", chips: [] },
  { key: 'skills', q: "Top skills, separated by commas. (e.g. Python, Figma, Leadership)", chips: [] },
  { key: 'experience', q: "Most recent job: company name, your title & what you did. (Type 'fresher' if none)", chips: ['Fresher / No experience'] },
  { key: 'education', q: "Highest qualification? (e.g. B.Tech CS, Delhi University, 2024)", chips: [] },
  { key: 'hobbies', q: "Any hobbies or interests? (e.g. Photography, Chess, Hiking — or skip)", chips: ['Skip'] },
  { key: 'certificates', q: "Any certifications? (e.g. AWS Certified, Google Analytics — or skip)", chips: ['Skip'] },
  { key: 'links', q: "Any links to share? (e.g. LinkedIn, GitHub, Portfolio URL — or skip)", chips: ['Skip'] },
];

let step = 0, generating = false, resumeData = null, activeTemplate = 'nova';
const answers = {};
const chatBody = document.getElementById('chat-body');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const chipsRow = document.getElementById('chips-row');

const scrollBottom = () => chatBody.scrollTop = chatBody.scrollHeight;

function addMsg(role, html) {
  const el = document.createElement('div');
  el.className = `msg ${role}`;
  el.innerHTML = `<div class="avatar ${role === 'error' ? 'ai' : role}">${role === 'user' ? 'You' : 'AI'}</div><div class="bubble">${html}</div>`;
  chatBody.appendChild(el); scrollBottom();
}

function addErrorMsg(errText) {
  const el = document.createElement('div');
  el.className = 'msg error'; el.id = 'error-msg';
  el.innerHTML = `<div class="avatar ai">AI</div><div class="bubble">
<div class="error-msg-text">⚠️ ${errText}</div>
<button class="retry-btn" onclick="retryGeneration()">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 .49-3.78"/></svg>
  Retry
</button>
</div>`;
  chatBody.appendChild(el); scrollBottom();
}

function removeErrorMsg() { document.getElementById('error-msg')?.remove(); }

function showTyping() {
  const el = document.createElement('div');
  el.className = 'msg ai'; el.id = 'typing-indicator';
  el.innerHTML = `<div class="avatar ai">AI</div><div class="bubble"><div class="typing"><span></span><span></span><span></span></div></div>`;
  chatBody.appendChild(el); scrollBottom();
}
const removeTyping = () => document.getElementById('typing-indicator')?.remove();

function setChips(chips) {
  chipsRow.innerHTML = '';
  chips.forEach(c => {
    const el = document.createElement('div'); el.className = 'chip'; el.textContent = c;
    el.onclick = () => { userInput.value = c; handleSend(); };
    chipsRow.appendChild(el);
  });
}

function updateProgress() {
  document.getElementById('progress-bar').style.width = Math.round((step / questions.length) * 100) + '%';
  const t = [0, 2, 4, 6, 9];
  for (let i = 1; i <= 5; i++) {
    const dot = document.getElementById('sd' + i);
    if (step > t[i - 1] + 1) { dot.className = 'step-dot done'; dot.textContent = '✓'; }
    else if (step >= t[i - 1] && step <= t[i - 1] + 1) dot.className = 'step-dot active';
    if (i < 5) document.getElementById('sl' + i).className = step > t[i] ? 'step-line done' : 'step-line';
  }
}

function askNext() {
  if (step >= questions.length) { generateResume(); return; }
  const q = questions[step];
  showTyping();
  setTimeout(() => {
    removeTyping();
    addMsg('ai', q.q.replace('{name}', answers.name || ''));
    setChips(q.chips || []);
    sendBtn.disabled = false; userInput.disabled = false; userInput.focus();
  }, 500);
}

function handleSend() {
  const val = userInput.value.trim();
  if (!val || generating) return;
  addMsg('user', val);
  userInput.value = ''; chipsRow.innerHTML = '';
  sendBtn.disabled = true; userInput.disabled = true;
  answers[questions[step].key] = val;
  step++; updateProgress(); askNext();
}

userInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleSend(); });

function selectTemplate(id) {
  activeTemplate = id;
  document.querySelectorAll('.tpl-card').forEach(c => c.classList.remove('selected'));
  document.getElementById('tc-' + id).classList.add('selected');
  if (resumeData) renderResume(resumeData);
}

function retryGeneration() { removeErrorMsg(); generating = false; generateResume(); }

async function generateResume() {
  generating = true; sendBtn.disabled = true; userInput.disabled = true;
  showTyping();
  addMsg('ai', '🎉 Got everything! Generating your resume now…');

  const prompt = `You are an expert resume writer following 2025 hiring trends.
Create a professional resume JSON. Return ONLY raw JSON — no markdown, no code fences, no extra text.

Details:
- Full Name: ${answers.name}
- Target Role: ${answers.role}
- Email: ${answers.email}
- Phone: ${answers.phone}
- Location: ${answers.location}
- Self Summary: ${answers.summary}
- Skills: ${answers.skills}
- Experience: ${answers.experience}
- Education: ${answers.education}
- Hobbies: ${answers.hobbies}
- Certifications: ${answers.certificates}
- Links: ${answers.links}

Return exactly this JSON shape (no deviations):
{
"name":"",
"title":"",
"email":"",
"phone":"",
"location":"",
"summary":"2-3 strong ATS-optimised sentences",
"skills":["skill1","skill2"],
"experience":[{"title":"","company":"","period":"","description":"bullet-style achievements with action verbs"}],
"education":[{"degree":"","school":"","year":""}],
"hobbies":"short comma-separated list or empty string",
"certificates":"short list or empty string",
"links":"formatted links or empty string"
}

Rules:
- If experience is fresher/none, create a strong academic/personal project entry.
- If hobbies/certs/links are 'skip' or empty, use empty string "".
- Return ONLY the JSON object, nothing else.`;

  try {
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1800 }
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
    const raw = data.candidates[0].content.parts[0].text;
    resumeData = JSON.parse(raw.replace(/```json|```/g, '').trim());
    removeTyping();
    addMsg('ai', `✅ Done, <strong>${resumeData.name}</strong>! Pick a template below, then scroll down to see it. 🎉`);
    document.getElementById('tpl-section').style.display = 'block';
    setTimeout(() => {
      document.getElementById('tpl-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderResume(resumeData);
    }, 300);
    generating = false;
  } catch (err) {
    removeTyping(); generating = false;
    addErrorMsg(`${err.message || 'Something went wrong.'} Your answers are saved — click Retry to try again.`);
    console.error(err);
  }
}

// ── BUILD HTML ──
function buildResumeHTML(r, tpl) {
  const skillsHTML = (r.skills || []).map(s => `<span class="skill-pill">${s}</span>`).join('');
  const expHTML = (r.experience || []).map(e =>
    `<div class="exp-block"><div class="exp-title">${e.title}</div><div class="exp-co">${e.company} · ${e.period}</div><div class="exp-desc">${e.description}</div></div>`
  ).join('');
  const eduHTML = (r.education || []).map(e =>
    `<div class="edu-block"><div class="edu-deg">${e.degree}</div><div class="edu-sch">${e.school}</div><div class="edu-yr">${e.year}</div></div>`
  ).join('');

  // Extra sections (hobbies, certs, links) only shown if non-empty / non-skip
  const extra = (label, value) => value && value.toLowerCase() !== 'skip' && value.trim()
    ? `<div class="rc-section"><div class="sec-title">${label}</div><div class="sec-body"><p>${value}</p></div></div>` : '';

  const extraLeft = extra('Hobbies', r.hobbies) + extra('Certifications', r.certificates);
  const extraRight = extra('Links', r.links);

  if (tpl === 'dark') {
    return `
  <div class="rc-header">
    <div><div class="rc-name">${r.name}</div><div class="rc-title">${r.title}</div></div>
    <div class="rc-contacts"><span>${r.email}</span><span>${r.phone}</span><span>${r.location}</span></div>
  </div>
  <div class="rc-body">
    <div class="rc-left">
      <div class="rc-section"><div class="sec-title">Profile</div><div class="sec-body"><p>${r.summary}</p></div></div>
      <div class="rc-section"><div class="sec-title">Experience</div><div class="sec-body">${expHTML}</div></div>
      ${extraRight}
    </div>
    <div class="rc-right">
      <div class="rc-section"><div class="sec-title">Skills</div><div class="sec-body">${skillsHTML}</div></div>
      <div class="rc-section"><div class="sec-title">Education</div><div class="sec-body">${eduHTML}</div></div>
      ${extraLeft}
    </div>
  </div>`;
  }

  const contactFmt = (tpl === 'clean' || tpl === 'serif')
    ? `<span>${r.email}</span><span>${r.phone}</span><span>${r.location}</span>`
    : `<span>✉ ${r.email}</span><span>📞 ${r.phone}</span><span>📍 ${r.location}</span>`;

  return `
<div class="rc-header">
  <div class="rc-name">${r.name}</div>
  <div class="rc-title">${r.title}</div>
  <div class="rc-contacts">${contactFmt}</div>
</div>
<div class="rc-body">
  <div class="rc-left">
    <div class="rc-section"><div class="sec-title">Skills</div><div class="sec-body">${skillsHTML}</div></div>
    <div class="rc-section"><div class="sec-title">Education</div><div class="sec-body">${eduHTML}</div></div>
    ${extraLeft}
  </div>
  <div class="rc-right">
    <div class="rc-section"><div class="sec-title">Profile</div><div class="sec-body"><p>${r.summary}</p></div></div>
    <div class="rc-section"><div class="sec-title">Experience</div><div class="sec-body">${expHTML}</div></div>
    ${extraRight}
  </div>
</div>`;
}

function renderResume(r) {
  const outer = document.getElementById('resume-outer');
  outer.className = 'tpl-' + activeTemplate;
  outer.innerHTML = buildResumeHTML(r, activeTemplate);
  document.getElementById('preview-wrap').style.display = 'block';
  document.getElementById('preview-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ══════════════════════
// EDIT MODAL
// ══════════════════════
function openEditModal() {
  if (!resumeData) return;
  const r = resumeData;
  const mb = document.getElementById('modal-body');

  // Build skills tags HTML
  const skillTagsHTML = (r.skills || []).map(s =>
    `<span class="skill-tag" data-skill="${s}">${s}<button onclick="removeSkill('${s}')">×</button></span>`
  ).join('');

  // Build experience blocks
  const expBlocksHTML = (r.experience || []).map((e, i) => `
<div class="exp-edit-block" id="exp-block-${i}">
  <button class="remove-btn" onclick="removeExpBlock(${i})">✕</button>
  <div class="field-row">
    <div class="field-group"><label>Job Title</label><input id="exp-title-${i}" value="${e.title || ''}"/></div>
    <div class="field-group"><label>Company</label><input id="exp-company-${i}" value="${e.company || ''}"/></div>
  </div>
  <div class="field-group"><label>Period</label><input id="exp-period-${i}" value="${e.period || ''}"/></div>
  <div class="field-group"><label>Description</label><textarea id="exp-desc-${i}" rows="3">${e.description || ''}</textarea></div>
</div>`).join('');

  // Build education blocks
  const eduBlocksHTML = (r.education || []).map((e, i) => `
<div class="exp-edit-block" id="edu-block-${i}">
  <button class="remove-btn" onclick="removeEduBlock(${i})">✕</button>
  <div class="field-group"><label>Degree</label><input id="edu-deg-${i}" value="${e.degree || ''}"/></div>
  <div class="field-row">
    <div class="field-group"><label>School</label><input id="edu-sch-${i}" value="${e.school || ''}"/></div>
    <div class="field-group"><label>Year</label><input id="edu-yr-${i}" value="${e.year || ''}"/></div>
  </div>
</div>`).join('');

  mb.innerHTML = `
<div class="section-label">Basic Info</div>
<div class="field-row">
  <div class="field-group"><label>Full Name</label><input id="edit-name" value="${r.name || ''}"/></div>
  <div class="field-group"><label>Job Title</label><input id="edit-title" value="${r.title || ''}"/></div>
</div>
<div class="field-row">
  <div class="field-group"><label>Email</label><input id="edit-email" value="${r.email || ''}"/></div>
  <div class="field-group"><label>Phone</label><input id="edit-phone" value="${r.phone || ''}"/></div>
</div>
<div class="field-group"><label>Location</label><input id="edit-location" value="${r.location || ''}"/></div>
<div class="field-group"><label>Summary</label><textarea id="edit-summary" rows="3">${r.summary || ''}</textarea></div>

<div class="section-label">Skills</div>
<div class="skills-edit-wrap" id="skills-wrap" onclick="document.getElementById('skill-input').focus()">
  ${skillTagsHTML}
  <input class="skill-input" id="skill-input" placeholder="Add skill, press Enter…"/>
</div>

<div class="section-label">Experience</div>
<div id="exp-blocks">${expBlocksHTML}</div>
<button class="add-btn" onclick="addExpBlock()">+ Add Experience</button>

<div class="section-label">Education</div>
<div id="edu-blocks">${eduBlocksHTML}</div>
<button class="add-btn" onclick="addEduBlock()">+ Add Education</button>

<div class="section-label">Extras</div>
<div class="field-group"><label>Hobbies</label><input id="edit-hobbies" value="${r.hobbies || ''}"/></div>
<div class="field-group"><label>Certifications</label><input id="edit-certs" value="${r.certificates || ''}"/></div>
<div class="field-group"><label>Links</label><input id="edit-links" value="${r.links || ''}"/></div>
`;

  // Skill input handler
  document.getElementById('skill-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = e.target.value.trim().replace(/,$/, '');
      if (val) addSkillTag(val);
      e.target.value = '';
    }
  });

  document.getElementById('edit-modal').classList.add('open');
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('open');
}

// Close on overlay click
document.getElementById('edit-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('edit-modal')) closeEditModal();
});

function addSkillTag(skill) {
  const wrap = document.getElementById('skills-wrap');
  const input = document.getElementById('skill-input');
  const tag = document.createElement('span');
  tag.className = 'skill-tag'; tag.dataset.skill = skill;
  tag.innerHTML = `${skill}<button onclick="removeSkill('${skill}')">×</button>`;
  wrap.insertBefore(tag, input);
}

function removeSkill(skill) {
  document.querySelector(`.skill-tag[data-skill="${skill}"]`)?.remove();
}

let expCount = 0;
function addExpBlock() {
  const id = Date.now();
  expCount++;
  const div = document.createElement('div');
  div.className = 'exp-edit-block'; div.id = `exp-block-new-${id}`;
  div.innerHTML = `
<button class="remove-btn" onclick="this.parentElement.remove()">✕</button>
<div class="field-row">
  <div class="field-group"><label>Job Title</label><input id="exp-title-new-${id}" value=""/></div>
  <div class="field-group"><label>Company</label><input id="exp-company-new-${id}" value=""/></div>
</div>
<div class="field-group"><label>Period</label><input id="exp-period-new-${id}" value=""/></div>
<div class="field-group"><label>Description</label><textarea id="exp-desc-new-${id}" rows="3"></textarea></div>`;
  document.getElementById('exp-blocks').appendChild(div);
}

function removeExpBlock(i) { document.getElementById(`exp-block-${i}`)?.remove(); }

function addEduBlock() {
  const id = Date.now();
  const div = document.createElement('div');
  div.className = 'exp-edit-block'; div.id = `edu-block-new-${id}`;
  div.innerHTML = `
<button class="remove-btn" onclick="this.parentElement.remove()">✕</button>
<div class="field-group"><label>Degree</label><input id="edu-deg-new-${id}" value=""/></div>
<div class="field-row">
  <div class="field-group"><label>School</label><input id="edu-sch-new-${id}" value=""/></div>
  <div class="field-group"><label>Year</label><input id="edu-yr-new-${id}" value=""/></div>
</div>`;
  document.getElementById('edu-blocks').appendChild(div);
}

function removeEduBlock(i) { document.getElementById(`edu-block-${i}`)?.remove(); }

function saveEdit() {
  // Collect skills from tags
  const skillTags = document.querySelectorAll('#skills-wrap .skill-tag');
  const skills = Array.from(skillTags).map(t => t.dataset.skill).filter(Boolean);

  // Collect experience
  const expBlocks = document.querySelectorAll('#exp-blocks .exp-edit-block');
  const experience = Array.from(expBlocks).map(block => {
    const id = block.id.replace('exp-block-', '');
    return {
      title: (document.getElementById(`exp-title-${id}`)?.value || '').trim(),
      company: (document.getElementById(`exp-company-${id}`)?.value || '').trim(),
      period: (document.getElementById(`exp-period-${id}`)?.value || '').trim(),
      description: (document.getElementById(`exp-desc-${id}`)?.value || '').trim(),
    };
  }).filter(e => e.title || e.company);

  // Collect education
  const eduBlocks = document.querySelectorAll('#edu-blocks .exp-edit-block');
  const education = Array.from(eduBlocks).map(block => {
    const id = block.id.replace('edu-block-', '');
    return {
      degree: (document.getElementById(`edu-deg-${id}`)?.value || '').trim(),
      school: (document.getElementById(`edu-sch-${id}`)?.value || '').trim(),
      year: (document.getElementById(`edu-yr-${id}`)?.value || '').trim(),
    };
  }).filter(e => e.degree || e.school);

  resumeData = {
    ...resumeData,
    name: document.getElementById('edit-name').value.trim(),
    title: document.getElementById('edit-title').value.trim(),
    email: document.getElementById('edit-email').value.trim(),
    phone: document.getElementById('edit-phone').value.trim(),
    location: document.getElementById('edit-location').value.trim(),
    summary: document.getElementById('edit-summary').value.trim(),
    skills,
    experience,
    education,
    hobbies: document.getElementById('edit-hobbies').value.trim(),
    certificates: document.getElementById('edit-certs').value.trim(),
    links: document.getElementById('edit-links').value.trim(),
  };

  closeEditModal();
  renderResume(resumeData);
}

// ══════════════════════
// DOWNLOAD (HTML→Blob)
// ══════════════════════
function downloadResume() {
  if (!resumeData) { alert('Generate your resume first!'); return; }
  const html = buildResumeHTML(resumeData, activeTemplate);
  const fonts = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@400;700;900&family=JetBrains+Mono:wght@400;600&display=swap";
  const allCSS = getAllTemplateCss();
  const fullHTML = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="${fonts}" rel="stylesheet"/>
<style>*{box-sizing:border-box;margin:0;padding:0}body{margin:0;padding:0}
.rc-section{margin-bottom:.5rem}
${allCSS}
</style></head><body><div class="tpl-${activeTemplate}" style="width:794px;min-height:1123px">${html}</div></body></html>`;
  const blob = new Blob([fullHTML], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(resumeData.name || 'resume').replace(/\s+/g, '_')}_resume.html`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ══════════════════════
// PRINT
// ══════════════════════
function printResume() {
  if (!resumeData) { alert('Generate your resume first!'); return; }
  const html = buildResumeHTML(resumeData, activeTemplate);
  const fonts = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@400;700;900&family=JetBrains+Mono:wght@400;600&display=swap";
  const allCSS = getAllTemplateCss();
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="${fonts}" rel="stylesheet"/>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{margin:0;padding:0;background:#fff}
@page{size:A4;margin:0}
.rc-section{margin-bottom:.5rem}
${allCSS}
</style></head><body>
<div class="tpl-${activeTemplate}" style="width:210mm;min-height:297mm">${html}</div>
</body></html>`);
  w.document.close();
  setTimeout(() => { w.print(); }, 800);
}

function getAllTemplateCss() {
  // Returns inline CSS for all 5 templates for standalone file
  return `
.tpl-nova{font-family:'Inter',sans-serif;background:#fff;color:#111}
.tpl-nova .rc-header{background:linear-gradient(135deg,#7c3aed,#06b6d4);padding:2rem 2.5rem;color:#fff}
.tpl-nova .rc-name{font-size:1.9rem;font-weight:700;letter-spacing:-.02em;line-height:1;margin-bottom:.3rem}
.tpl-nova .rc-title{font-size:.9rem;opacity:.85;margin-bottom:.9rem}
.tpl-nova .rc-contacts{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;font-size:.78rem;opacity:.85}
.tpl-nova .rc-body{display:grid;grid-template-columns:200px 1fr;min-height:900px}
.tpl-nova .rc-left{background:#f7f6ff;padding:1.6rem 1.4rem;display:flex;flex-direction:column;gap:1.4rem}
.tpl-nova .rc-right{padding:1.6rem 1.8rem;display:flex;flex-direction:column;gap:1.4rem}
.tpl-nova .sec-title{font-size:.67rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7c3aed;margin-bottom:.6rem;padding-bottom:.32rem;border-bottom:2px solid #ede9fb}
.tpl-nova .sec-body p{font-size:.82rem;line-height:1.6;color:#444}
.tpl-nova .skill-pill{display:inline-block;margin:.17rem;padding:.2rem .62rem;border-radius:99px;background:#ede9fb;border:1px solid #ddd6fe;font-size:.74rem;color:#5b21b6;font-weight:500}
.tpl-nova .exp-block{margin-bottom:.85rem}
.tpl-nova .exp-title{font-weight:600;font-size:.85rem;color:#111}
.tpl-nova .exp-co{font-size:.77rem;color:#7c3aed;font-weight:500;margin-bottom:.2rem}
.tpl-nova .exp-desc{font-size:.79rem;color:#555;line-height:1.55}
.tpl-nova .edu-deg{font-weight:600;font-size:.85rem}
.tpl-nova .edu-sch{font-size:.79rem;color:#7c3aed;margin-bottom:.17rem}
.tpl-nova .edu-yr{font-size:.74rem;color:#888}
.tpl-clean{font-family:'Inter',sans-serif;background:#fff;color:#111}
.tpl-clean .rc-header{padding:2rem 2.5rem;border-bottom:2px solid #111}
.tpl-clean .rc-name{font-size:1.95rem;font-weight:700;letter-spacing:-.03em;margin-bottom:.25rem}
.tpl-clean .rc-title{font-size:.87rem;color:#555;margin-bottom:.7rem}
.tpl-clean .rc-contacts{display:flex;flex-wrap:wrap;gap:.28rem 1.3rem;font-size:.75rem;color:#666}
.tpl-clean .rc-body{display:grid;grid-template-columns:200px 1fr;min-height:900px}
.tpl-clean .rc-left{background:#f9f9f9;padding:1.6rem 1.4rem;display:flex;flex-direction:column;gap:1.3rem;border-right:1px solid #eee}
.tpl-clean .rc-right{padding:1.6rem 1.8rem;display:flex;flex-direction:column;gap:1.3rem}
.tpl-clean .sec-title{font-size:.67rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#111;margin-bottom:.52rem;padding-bottom:.28rem;border-bottom:1px solid #ddd}
.tpl-clean .sec-body p{font-size:.81rem;line-height:1.6;color:#444}
.tpl-clean .skill-pill{display:inline-block;margin:.14rem;padding:.17rem .58rem;border-radius:4px;background:#f3f3f3;border:1px solid #e5e5e5;font-size:.73rem;color:#333}
.tpl-clean .exp-block{margin-bottom:.82rem;padding-left:.78rem;border-left:2px solid #e5e5e5}
.tpl-clean .exp-title{font-weight:600;font-size:.84rem}
.tpl-clean .exp-co{font-size:.76rem;color:#666;margin-bottom:.18rem}
.tpl-clean .exp-desc{font-size:.78rem;color:#555;line-height:1.55}
.tpl-clean .edu-deg{font-weight:600;font-size:.83rem}
.tpl-clean .edu-sch{font-size:.78rem;color:#555;margin-bottom:.14rem}
.tpl-clean .edu-yr{font-size:.73rem;color:#999}
.tpl-serif{font-family:'Inter',sans-serif;background:#faf9f6;color:#222}
.tpl-serif .rc-header{padding:2.3rem 3rem 1.4rem;text-align:center;border-bottom:2px solid #222}
.tpl-serif .rc-name{font-family:'Playfair Display',serif;font-size:2.2rem;font-weight:900;color:#1a1a1a}
.tpl-serif .rc-title{font-family:'Playfair Display',serif;font-size:.92rem;font-style:italic;color:#666;margin:.38rem 0 .95rem}
.tpl-serif .rc-contacts{display:flex;flex-wrap:wrap;justify-content:center;gap:.32rem 1.4rem;font-size:.75rem;color:#888}
.tpl-serif .rc-body{display:grid;grid-template-columns:200px 1fr;min-height:900px}
.tpl-serif .rc-left{padding:1.6rem 1.4rem;background:#f0ede8;display:flex;flex-direction:column;gap:1.3rem}
.tpl-serif .rc-right{padding:1.6rem 2rem;display:flex;flex-direction:column;gap:1.3rem}
.tpl-serif .sec-title{font-family:'Playfair Display',serif;font-size:.84rem;font-weight:700;color:#1a1a1a;margin-bottom:.58rem;padding-bottom:.28rem;border-bottom:1px solid #ccc}
.tpl-serif .sec-body p{font-size:.81rem;line-height:1.65;color:#444}
.tpl-serif .skill-pill{display:block;font-size:.78rem;color:#333;padding:.17rem 0;border-bottom:1px dotted #ccc}
.tpl-serif .exp-block{margin-bottom:.82rem}
.tpl-serif .exp-title{font-family:'Playfair Display',serif;font-weight:700;font-size:.87rem;color:#111}
.tpl-serif .exp-co{font-size:.77rem;color:#888;font-style:italic;margin-bottom:.2rem}
.tpl-serif .exp-desc{font-size:.78rem;color:#555;line-height:1.6}
.tpl-serif .edu-deg{font-family:'Playfair Display',serif;font-weight:700;font-size:.85rem}
.tpl-serif .edu-sch{font-size:.77rem;color:#888;font-style:italic;margin-bottom:.17rem}
.tpl-serif .edu-yr{font-size:.73rem;color:#aaa}
.tpl-mono{font-family:'JetBrains Mono',monospace;background:#0e1117;color:#c9d1d9}
.tpl-mono .rc-header{background:#161b22;border:1px solid #30363d;border-bottom:none;padding:1.6rem 1.8rem}
.tpl-mono .rc-name{font-size:1.5rem;font-weight:600;color:#58a6ff;margin-bottom:.18rem}
.tpl-mono .rc-title{font-size:.77rem;color:#8b949e;margin-bottom:.68rem}
.tpl-mono .rc-title::before{content:'// ';color:#3fb950}
.tpl-mono .rc-contacts{display:flex;flex-wrap:wrap;gap:.22rem 1.1rem;font-size:.69rem;color:#8b949e}
.tpl-mono .rc-contacts span::before{content:'> ';color:#3fb950}
.tpl-mono .rc-body{border:1px solid #30363d;border-top:none;display:grid;grid-template-columns:200px 1fr;min-height:900px}
.tpl-mono .rc-left{background:#0d1117;padding:1.4rem;border-right:1px solid #30363d;display:flex;flex-direction:column;gap:1.2rem}
.tpl-mono .rc-right{padding:1.4rem 1.6rem;display:flex;flex-direction:column;gap:1.2rem}
.tpl-mono .sec-title{font-size:.63rem;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#3fb950;margin-bottom:.52rem;padding-bottom:.27rem;border-bottom:1px solid #21262d}
.tpl-mono .sec-body p{font-size:.72rem;line-height:1.7;color:#8b949e}
.tpl-mono .skill-pill{display:inline-block;margin:.12rem;padding:.14rem .52rem;border-radius:3px;background:rgba(56,139,253,.1);border:1px solid rgba(56,139,253,.3);font-size:.66rem;color:#58a6ff}
.tpl-mono .exp-block{margin-bottom:.75rem}
.tpl-mono .exp-title{font-size:.78rem;font-weight:600;color:#e6edf3}
.tpl-mono .exp-title::before{content:'fn ';color:#d2a8ff}
.tpl-mono .exp-co{font-size:.69rem;color:#3fb950;margin-bottom:.17rem}
.tpl-mono .exp-desc{font-size:.7rem;color:#8b949e;line-height:1.65;padding-left:.72rem;border-left:2px solid #21262d}
.tpl-mono .edu-deg{font-size:.76rem;font-weight:600;color:#e6edf3}
.tpl-mono .edu-sch{font-size:.69rem;color:#58a6ff;margin-bottom:.12rem}
.tpl-mono .edu-yr{font-size:.65rem;color:#484f58}
.tpl-dark{font-family:'Inter',sans-serif;background:#111;color:#eee}
.tpl-dark .rc-header{background:#1a1a1a;border-bottom:1px solid #2a2a2a;padding:2rem 2.5rem;display:flex;align-items:flex-end;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.tpl-dark .rc-name{font-size:1.95rem;font-weight:700;color:#fff;letter-spacing:-.02em}
.tpl-dark .rc-title{font-size:.84rem;color:#666;margin-top:.28rem}
.tpl-dark .rc-contacts{display:flex;flex-wrap:wrap;gap:.28rem 1rem;font-size:.74rem;color:#555}
.tpl-dark .rc-body{display:grid;grid-template-columns:1fr 200px;min-height:900px}
.tpl-dark .rc-left{padding:1.6rem 1.8rem;display:flex;flex-direction:column;gap:1.4rem;border-right:1px solid #222}
.tpl-dark .rc-right{padding:1.6rem 1.4rem;background:#0d0d0d;display:flex;flex-direction:column;gap:1.4rem}
.tpl-dark .sec-title{font-size:.66rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#666;margin-bottom:.52rem;padding-bottom:.28rem;border-bottom:1px solid #2a2a2a}
.tpl-dark .sec-body p{font-size:.8rem;line-height:1.6;color:#aaa}
.tpl-dark .skill-pill{display:inline-block;margin:.14rem;padding:.17rem .6rem;border-radius:4px;background:#1e1e1e;border:1px solid #2e2e2e;font-size:.72rem;color:#bbb}
.tpl-dark .exp-block{margin-bottom:.82rem;padding-left:.78rem;border-left:2px solid #2a2a2a}
.tpl-dark .exp-title{font-weight:600;font-size:.83rem;color:#eee}
.tpl-dark .exp-co{font-size:.75rem;color:#666;margin-bottom:.17rem}
.tpl-dark .exp-desc{font-size:.78rem;color:#999;line-height:1.55}
.tpl-dark .edu-deg{font-weight:600;font-size:.82rem;color:#ddd}
.tpl-dark .edu-sch{font-size:.77rem;color:#666;margin-bottom:.14rem}
.tpl-dark .edu-yr{font-size:.72rem;color:#444}
`;
}

askNext();