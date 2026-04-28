
function storageKeyForProof(id){ return `proof:${id}`; }
function storageKeyForTeam(id){ return `team:${id}`; }
function storageKeyForField(id){ return `field:${id}`; }

function setProofImage(proofEl, dataUrl){
  const img = proofEl.querySelector(".proofImg");
  const empty = proofEl.querySelector(".proofEmpty");
  const body = proofEl.querySelector(".proof-body");
  if(!img || !empty) return;

  if(dataUrl){
    img.src = dataUrl;
    img.style.display = "";
    empty.style.display = "none";
    proofEl.classList.add("has-proof");
    if(body) body.classList.add("has-image");
  }else{
    img.removeAttribute("src");
    img.style.display = "none";
    empty.style.display = "";
    proofEl.classList.remove("has-proof");
    if(body) body.classList.remove("has-image");
  }

  syncCaptureChecklist();
}

function syncCaptureChecklist(){
  document.querySelectorAll('.capture-check[data-proof-target]').forEach(box => {
    const proofId = box.getAttribute('data-proof-target');
    const proofEl = document.querySelector(`.proof[data-proof-id="${proofId}"]`);
    const hasImage = !!(proofEl && proofEl.classList.contains('has-proof') && proofEl.querySelector('.proofImg') && proofEl.querySelector('.proofImg').getAttribute('src'));
    box.checked = hasImage;
  });
}

function loadImageFileIntoProof(proofEl, file){
  if(!file || !String(file.type || "").startsWith("image/")) return;
  const id = proofEl.getAttribute("data-proof-id");
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || "");
    setProofImage(proofEl, dataUrl);
    try{ localStorage.setItem(storageKeyForProof(id), dataUrl); }catch(_e){}
  };
  reader.readAsDataURL(file);
}

function handleProofPaste(proofEl, event){
  const items = Array.from((event.clipboardData && event.clipboardData.items) || []);
  const imageItem = items.find(item => String(item.type || "").startsWith("image/"));
  if(!imageItem) return;
  const file = imageItem.getAsFile();
  if(!file) return;
  event.preventDefault();
  loadImageFileIntoProof(proofEl, file);
}

function wireProofBlocks(){
  document.querySelectorAll(".proof[data-proof-id]").forEach(proofEl => {
    const id = proofEl.getAttribute("data-proof-id");
    const btnCap = proofEl.querySelector(".btnCapture");
    const btnClr = proofEl.querySelector(".btnClear");
    const file = proofEl.querySelector(".proofFile");
    const body = proofEl.querySelector(".proof-body");

    try{
      const saved = localStorage.getItem(storageKeyForProof(id));
      if(saved) setProofImage(proofEl, saved);
      else setProofImage(proofEl, null);
    }catch(_e){
      setProofImage(proofEl, null);
    }

    if(btnCap && file){
      btnCap.addEventListener("click", () => file.click());
      file.addEventListener("change", () => {
        const f = file.files && file.files[0];
        if(!f) return;
        loadImageFileIntoProof(proofEl, f);
      });
    }

    if(btnClr){
      btnClr.addEventListener("click", () => {
        setProofImage(proofEl, null);
        if(file) file.value = "";
        try{ localStorage.removeItem(storageKeyForProof(id)); }catch(_e){}
      });
    }

    if(body){
      if(!body.hasAttribute("tabindex")) body.setAttribute("tabindex", "0");
      body.addEventListener("click", () => body.focus());
      body.addEventListener("paste", event => handleProofPaste(proofEl, event));
      body.addEventListener("dragover", event => event.preventDefault());
      body.addEventListener("drop", event => {
        event.preventDefault();
        const fileFromDrop = Array.from(event.dataTransfer?.files || []).find(f => String(f.type || "").startsWith("image/"));
        if(fileFromDrop) loadImageFileIntoProof(proofEl, fileFromDrop);
      });
    }
  });
}

function extractCommandText(target){
  const clone = target.cloneNode(true);
  clone.querySelectorAll('.prompt').forEach(el => el.remove());
  return clone.textContent.replace(/^\s+|\s+$/g, "");
}

function wireCopyButtons(){
  document.querySelectorAll('.copybtn[data-copy-target]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-copy-target');
      const target = document.getElementById(id);
      if(!target) return;
      const text = extractCommandText(target);
      try{
        await navigator.clipboard.writeText(text);
        const old = btn.textContent;
        btn.textContent = 'Copié';
        setTimeout(() => { btn.textContent = old; }, 1200);
      }catch(_e){
        const old = btn.textContent;
        btn.textContent = 'Échec';
        setTimeout(() => { btn.textContent = old; }, 1200);
      }
    });
  });
}

function getDisplayedSessionCode(){
  const codeEl = document.querySelector('[data-session-code]');
  return codeEl ? String(codeEl.textContent || '').trim() : '';
}

function getDisplayedSessionStamp(){
  const stampEl = document.querySelector('[data-session-stamp]');
  return stampEl ? String(stampEl.textContent || '').trim() : '';
}

function renderTeamPrint(){
  const box = document.getElementById("teamPrint");
  if(!box) return;

  const inputs = Array.from(document.querySelectorAll('.team-member-input'));
  const values = inputs.map(input => String(input.value || "").trim());
  const code = getDisplayedSessionCode();
  const stamp = getDisplayedSessionStamp();

  box.innerHTML = `
    <div class="team-print-title">Equipe</div>
    <div class="team-print-grid">
      ${values.map((value, index) => `
        <div class="team-print-item">
          <span class="team-print-label">Nom${index + 1} :</span>
          <span class="team-print-value"> ${value || '................................................'}</span>
        </div>
      `).join("")}
    </div>
    <div class="team-print-item" style="margin-top:10px;">
      <span class="team-print-label">Code de validation :</span>
      <span class="team-print-value"> ${code || '................................'}</span>
    </div>
    <div class="team-print-item" style="margin-top:4px;">
      <span class="team-print-label">Heure de génération :</span>
      <span class="team-print-value"> ${stamp || '................................'}</span>
    </div>
  `;
}

function wireTeam(){
  document.querySelectorAll('.team-member-input').forEach(input => {
    try{
      const saved = localStorage.getItem(storageKeyForTeam(input.id));
      if(saved !== null) input.value = saved;
    }catch(_e){}

    const sync = () => {
      try{ localStorage.setItem(storageKeyForTeam(input.id), input.value); }catch(_e){}
      renderTeamPrint();
    };

    input.addEventListener('input', sync);
    input.addEventListener('change', sync);
  });

  renderTeamPrint();
}

function wirePersistFields(){
  document.querySelectorAll('.persist-field, textarea.team-input[id]').forEach(field => {
    try{
      const saved = localStorage.getItem(storageKeyForField(field.id));
      if(saved !== null) field.value = saved;
    }catch(_e){}

    const sync = () => {
      try{ localStorage.setItem(storageKeyForField(field.id), field.value); }catch(_e){}
    };

    field.addEventListener('input', sync);
    field.addEventListener('change', sync);
  });
}

function countMissingCaptures(){
  return Array.from(document.querySelectorAll('.capture-check[data-proof-target]')).filter(box => !box.checked).length;
}

function wireExport(){
  const btn = document.getElementById("exportPdf");
  const overlay = document.getElementById("exportConfirmOverlay");
  const message = document.getElementById("exportConfirmMessage");
  const continueBtn = document.getElementById("exportContinue");
  const cancelBtn = document.getElementById("exportCancel");

  function closeOverlay(){
    if(!overlay) return;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
  }

  function openOverlay(missingCount){
    if(!overlay || !message) return;
    message.textContent = `Il manque encore ${missingCount} capture${missingCount > 1 ? 's' : ''} obligatoire${missingCount > 1 ? 's' : ''}. Voulez-vous poursuivre l’export malgré tout, ou retourner au labo pour compléter les preuves ?`;
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    if(cancelBtn) cancelBtn.focus();
  }

  function proceedExport(){
    closeOverlay();
    renderTeamPrint();
    window.print();
  }

  if(btn){
    btn.addEventListener("click", () => {
      renderTeamPrint();
      const missing = countMissingCaptures();
      if(missing > 0 && overlay && message && continueBtn && cancelBtn){
        openOverlay(missing);
      }else{
        proceedExport();
      }
    });
  }

  if(continueBtn){
    continueBtn.addEventListener("click", proceedExport);
  }

  if(cancelBtn){
    cancelBtn.addEventListener("click", closeOverlay);
  }

  if(overlay){
    overlay.addEventListener("click", event => {
      if(event.target === overlay){
        closeOverlay();
      }
    });
  }

  document.addEventListener("keydown", event => {
    if(event.key === "Escape" && overlay && !overlay.hidden){
      closeOverlay();
    }
  });
}

let activeHelpLine = null;

function ensureCodeHelpTooltip(){
  let tooltip = document.getElementById('codeHelpTooltip');
  if(!tooltip){
    tooltip = document.createElement('div');
    tooltip.id = 'codeHelpTooltip';
    tooltip.className = 'code-help-tooltip';
    tooltip.hidden = true;
    document.body.appendChild(tooltip);
  }

  if(!tooltip.querySelector('.code-help-tooltip-title') || !tooltip.querySelector('.code-help-tooltip-body')){
    tooltip.innerHTML = '<div class="code-help-tooltip-title"></div><div class="code-help-tooltip-body"></div>';
  }

  return tooltip;
}

function positionCodeHelpTooltip(tooltip, left, top){
  const margin = 14;
  const width = tooltip.offsetWidth || 320;
  const height = tooltip.offsetHeight || 120;
  const maxLeft = window.innerWidth - width - margin;
  const maxTop = window.innerHeight - height - margin;
  tooltip.style.left = `${Math.max(margin, Math.min(left, maxLeft))}px`;
  tooltip.style.top = `${Math.max(margin, Math.min(top, maxTop))}px`;
}

function showCodeHelp(line, anchor){
  const help = line.getAttribute('data-help');
  if(!help) return;

  const tooltip = ensureCodeHelpTooltip();
  const titleEl = tooltip.querySelector('.code-help-tooltip-title');
  const bodyEl = tooltip.querySelector('.code-help-tooltip-body');

  if(titleEl) titleEl.textContent = line.getAttribute('data-help-title') || 'Aide contextuelle';
  if(bodyEl) bodyEl.textContent = help;

  if(activeHelpLine && activeHelpLine !== line){
    activeHelpLine.classList.remove('help-active');
  }

  activeHelpLine = line;
  activeHelpLine.classList.add('help-active');
  tooltip.hidden = false;

  if(anchor && typeof anchor.clientX === 'number' && typeof anchor.clientY === 'number'){
    positionCodeHelpTooltip(tooltip, anchor.clientX + 18, anchor.clientY + 20);
    return;
  }

  const rect = line.getBoundingClientRect();
  positionCodeHelpTooltip(tooltip, rect.right + 14, rect.top + 8);
}

function moveCodeHelp(event){
  const tooltip = document.getElementById('codeHelpTooltip');
  if(!tooltip || tooltip.hidden) return;
  positionCodeHelpTooltip(tooltip, event.clientX + 18, event.clientY + 20);
}

function hideCodeHelp(){
  const tooltip = document.getElementById('codeHelpTooltip');
  if(tooltip) tooltip.hidden = true;
  if(activeHelpLine){
    activeHelpLine.classList.remove('help-active');
    activeHelpLine = null;
  }
}

function wireCodeHelp(){
  const lines = document.querySelectorAll('.code-content .line[data-help], .code-helpable[data-help]');
  if(!lines.length) return;

  ensureCodeHelpTooltip();

  lines.forEach(line => {
    if(!line.hasAttribute('tabindex')) line.setAttribute('tabindex', '0');
    line.classList.add('has-code-help');
    line.addEventListener('mouseenter', event => showCodeHelp(line, event));
    line.addEventListener('mousemove', moveCodeHelp);
    line.addEventListener('mouseleave', hideCodeHelp);
    line.addEventListener('focus', () => showCodeHelp(line));
    line.addEventListener('blur', hideCodeHelp);
  });

  document.addEventListener('scroll', hideCodeHelp, { passive: true });
}

/* --- code de validation + qcm verrouillé --- */
function generateSixDigitCode(){
  if(window.crypto && crypto.getRandomValues){
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return String(100000 + (buffer[0] % 900000));
  }
  return String(100000 + Math.floor(Math.random() * 900000));
}

function formatSessionStamp(){
  const now = new Date();
  return now.toLocaleString('fr-CA', {
    year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', second:'2-digit'
  });
}

function buildCodeAlternatives(code){
  const digits = code.split('');
  const altSet = new Set();
  altSet.add(code.slice(0,5) + String((Number(code[5]) + 3) % 10));
  altSet.add(code.slice(0,2) + code.slice(3,5) + code[2] + code[5]);
  altSet.add(String((Number(code) + 111111) % 900000 + 100000).slice(-6));
  altSet.delete(code);
  return Array.from(altSet).slice(0,3);
}

function applySessionCodeToQuestion(){
  const block = document.querySelector('.qcm-block[data-qcm-kind="session-code"]');
  const code = getDisplayedSessionCode();
  if(!block || !code) return;

  block.dataset.correct = code;
  const alts = buildCodeAlternatives(code);

  block.querySelectorAll('[data-session-code-option]').forEach((input, index) => {
    const kind = input.getAttribute('data-session-code-option');
    let value = code;
    if(kind === 'alt1') value = alts[0] || String(Number(code) + 1).slice(-6);
    if(kind === 'alt2') value = alts[1] || String(Number(code) + 2).slice(-6);
    if(kind === 'alt3') value = alts[2] || String(Number(code) + 3).slice(-6);
    input.value = value;
  });

  block.querySelectorAll('[data-session-code-option-text]').forEach(span => {
    const kind = span.getAttribute('data-session-code-option-text');
    let value = code;
    if(kind === 'alt1') value = alts[0] || String(Number(code) + 1).slice(-6);
    if(kind === 'alt2') value = alts[1] || String(Number(code) + 2).slice(-6);
    if(kind === 'alt3') value = alts[2] || String(Number(code) + 3).slice(-6);
    span.textContent = value;
  });
}

function shuffleQcmOptions(){
  document.querySelectorAll('.qcm-options').forEach(container => {
    const items = Array.from(container.children);
    for(let i = items.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    items.forEach(item => container.appendChild(item));
  });
}

function getQcmStorageKey(){
  return `qcm:${getDisplayedSessionCode()}`;
}

function readQcmState(){
  try{
    return JSON.parse(localStorage.getItem(getQcmStorageKey()) || '{}');
  }catch(_e){
    return {};
  }
}

function writeQcmState(state){
  try{
    localStorage.setItem(getQcmStorageKey(), JSON.stringify(state));
  }catch(_e){}
}

function cleanupOldQcmStates(){
  const current = getQcmStorageKey();
  try{
    Object.keys(localStorage).forEach(key => {
      if(key.startsWith('qcm:') && key !== current){
        localStorage.removeItem(key);
      }
    });
  }catch(_e){}
}

function setBlockVisualState(block, selectedValue){
  if(!block) return;
  const correctValue = block.dataset.correct;
  const isCorrect = selectedValue === correctValue;
  block.classList.add('is-locked');
  block.classList.toggle('is-correct', isCorrect);
  block.classList.toggle('is-incorrect', !isCorrect);

  block.querySelectorAll('.qcm-option').forEach(option => {
    const input = option.querySelector('input[type="radio"]');
    if(!input) return;
    option.classList.toggle('is-selected', input.value === selectedValue);
    option.classList.toggle('is-correct-answer', input.value === correctValue);
    option.classList.toggle('is-wrong-answer', input.value === selectedValue && selectedValue !== correctValue);
    input.disabled = true;
  });

  const feedback = block.querySelector(`[data-qcm-feedback="${block.dataset.qcmId}"]`);
  if(feedback){
    feedback.textContent = isCorrect ? 'Réponse enregistrée — 1 point.' : 'Réponse enregistrée — 0 point.';
    feedback.classList.remove('correct', 'incorrect');
    feedback.classList.add(isCorrect ? 'correct' : 'incorrect');
  }
}

function applySavedQcmState(){
  const state = readQcmState();
  document.querySelectorAll('.qcm-block[data-qcm-id]').forEach(block => {
    const qid = block.dataset.qcmId;
    const saved = state[qid];
    if(!saved || typeof saved.selected === 'undefined') return;

    const input = block.querySelector(`input[type="radio"][value="${CSS.escape(saved.selected)}"]`);
    if(input) input.checked = true;
    setBlockVisualState(block, saved.selected);
  });
  updateQcmScores();
}

function updateQcmScores(){
  const parts = ['part1', 'part2', 'part3'];
  let grand = 0;

  parts.forEach(part => {
    const blocks = Array.from(document.querySelectorAll(`.qcm-block[data-part-score="${part}"]`));
    const total = blocks.length;
    let score = 0;
    blocks.forEach(block => {
      const checked = block.querySelector('input[type="radio"]:checked');
      if(checked && checked.value === block.dataset.correct) score += 1;
    });
    grand += score;
    document.querySelectorAll(`[data-qcm-score-target="${part}"]`).forEach(el => el.textContent = String(score));
    document.querySelectorAll(`[data-qcm-count-target="${part}"]`).forEach(el => el.textContent = String(total));
  });

  const grandTarget = document.getElementById('qcmGrandTotal');
  if(grandTarget) grandTarget.textContent = String(grand);
}

function wireLockedQcm(){
  applySessionCodeToQuestion();
  shuffleQcmOptions();
  cleanupOldQcmStates();
  applySavedQcmState();

  document.querySelectorAll('.qcm-block[data-qcm-id]').forEach(block => {
    const qid = block.dataset.qcmId;
    block.querySelectorAll('input[type="radio"]').forEach(input => {
      input.addEventListener('change', () => {
        const state = readQcmState();
        if(state[qid] && state[qid].locked) return;

        state[qid] = {
          selected: input.value,
          locked: true
        };
        writeQcmState(state);
        setBlockVisualState(block, input.value);
        updateQcmScores();
      });
    });
  });
}

function initSessionCode(){
  const code = generateSixDigitCode();
  const stamp = formatSessionStamp();
  document.querySelectorAll('[data-session-code]').forEach(el => el.textContent = code);
  document.querySelectorAll('[data-session-stamp]').forEach(el => el.textContent = stamp);
  renderTeamPrint();
}

/* --- grille d’évaluation --- */
const competenceTasks = {
  c1: ['t1', 't2'],
  c2: ['t3', 't4', 't5']
};

function getCheckedValue(taskId){
  const checked = document.querySelector(`input[data-task="${taskId}"]:checked`);
  return checked ? Number(checked.dataset.score) : 0;
}

function updateTask(taskId){
  const value = getCheckedValue(taskId);
  const scoreBox = document.querySelector(`[data-task-score="${taskId}"]`);
  if(scoreBox) scoreBox.textContent = value;

  document.querySelectorAll(`.points-row[data-task="${taskId}"] .selectable`).forEach(cell => {
    const currentInput = cell.querySelector('input');
    const cellScore = Number(cell.dataset.score);
    cell.classList.toggle('is-selected', Boolean(currentInput && currentInput.checked && cellScore === value));
  });
}

function updateCompetence(competenceId){
  const total = competenceTasks[competenceId].reduce((sum, taskId) => sum + getCheckedValue(taskId), 0);
  const target = document.querySelector(`[data-competence-score="${competenceId}"]`);
  if(target) target.textContent = total;
}

function updateGrandTotal(){
  const total = Object.keys(competenceTasks).reduce((sum, competenceId) => {
    return sum + competenceTasks[competenceId].reduce((inner, taskId) => inner + getCheckedValue(taskId), 0);
  }, 0);

  const grand = document.getElementById('grand-total');
  if (grand) grand.textContent = total;
}

function refreshAllEvaluation(){
  Object.values(competenceTasks).flat().forEach(updateTask);
  Object.keys(competenceTasks).forEach(updateCompetence);
  updateGrandTotal();
}

function handleExclusiveCheckbox(event){
  const current = event.target;
  if(!current || current.type !== 'checkbox' || !current.dataset.task) return;

  const { task } = current.dataset;
  document.querySelectorAll(`input[data-task="${task}"]`).forEach(box => {
    if(box !== current) box.checked = false;
  });

  refreshAllEvaluation();
}

document.addEventListener('change', event => {
  if(event.target.type === 'checkbox' && event.target.dataset.task){
    handleExclusiveCheckbox(event);
  }
});

document.addEventListener("DOMContentLoaded", () => {
  initSessionCode();
  wireCopyButtons();
  wireProofBlocks();
  wireTeam();
  wirePersistFields();
  wireExport();
  wireCodeHelp();
  wireLockedQcm();
  refreshAllEvaluation();
  syncCaptureChecklist();
});
