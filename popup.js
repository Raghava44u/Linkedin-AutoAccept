// RecruNex Auto Accept — Popup v2.0

// ── DOM refs ──────────────────────────────────────────────────────────────────
const mainToggle       = document.getElementById('mainToggle');
const toggleCard       = document.getElementById('toggleCard');
const liveDot          = document.getElementById('liveDot');
const statusLbl        = document.getElementById('statusLbl');
const statTotal        = document.getElementById('statTotal');
const statSession      = document.getElementById('statSession');
const statLimit        = document.getElementById('statLimit');
const delaySelect      = document.getElementById('delaySelect');
const maxSession       = document.getElementById('maxSession');
const smartDelayToggle = document.getElementById('smartDelayToggle');
const acceptNowBtn     = document.getElementById('acceptNowBtn');
const resetBtn         = document.getElementById('resetBtn');
const goBtn            = document.getElementById('goBtn');
const filterModeSelect = document.getElementById('filterModeSelect');
const filterModeDesc   = document.getElementById('filterModeDesc');
const tagWrap          = document.getElementById('tagWrap');
const tagInput         = document.getElementById('tagInput');
const kwCount          = document.getElementById('kwCount');
const kwMode           = document.getElementById('kwMode');
const clearFiltersBtn  = document.getElementById('clearFiltersBtn');
const schedToggle      = document.getElementById('schedToggle');
const schedToggleCard  = document.getElementById('schedToggleCard');
const schedStart       = document.getElementById('schedStart');
const schedEnd         = document.getElementById('schedEnd');
const saveSchedBtn     = document.getElementById('saveSchedBtn');
const progBar          = document.getElementById('progBar');
const schedSession     = document.getElementById('schedSession');
const logWrap          = document.getElementById('logWrap');
const logEmpty         = document.getElementById('logEmpty');
const refreshLogBtn    = document.getElementById('refreshLogBtn');
const clearLogBtn      = document.getElementById('clearLogBtn');
const logTotal         = document.getElementById('logTotal');
const logSession       = document.getElementById('logSession');
const ftrStatus        = document.getElementById('ftrStatus');
const tabsEl           = document.getElementById('tabs');
const tabInk           = document.getElementById('tabInk');

// Feedback refs
const fbAvgScore   = document.getElementById('fbAvgScore');
const fbAvgStars   = document.getElementById('fbAvgStars');
const fbTotalCount = document.getElementById('fbTotalCount');
const fbName       = document.getElementById('fbName');
const fbComment    = document.getElementById('fbComment');
const fbChar       = document.getElementById('fbChar');
const fbSubmitBtn  = document.getElementById('fbSubmitBtn');
const fbSubmitted  = document.getElementById('fbSubmitted');
const fbFeed       = document.getElementById('fbFeed');
const fbLoading    = document.getElementById('fbLoading');
const starPicker   = document.getElementById('starPicker');

let state = {
  enabled: false, totalAccepted: 0, sessionCount: 0,
  keywords: [], smartDelay: true, schedulerEnabled: false,
};
let selectedStars = 0;

// ── INIT ──────────────────────────────────────────────────────────────────────
chrome.storage.sync.get(null, (r) => {
  state.enabled          = r.autoAcceptEnabled || false;
  state.totalAccepted    = r.totalAccepted || 0;
  state.keywords         = r.filterKeywords || [];
  state.smartDelay       = r.smartDelay !== false;
  state.schedulerEnabled = r.schedulerEnabled || false;
  delaySelect.value      = (r.acceptDelay || 5000).toString();
  maxSession.value       = r.maxPerSession || 0;
  filterModeSelect.value = r.filterMode || 'all';
  schedStart.value       = r.scheduleStart || '09:00';
  schedEnd.value         = r.scheduleEnd   || '18:00';
  applyToggleUI(state.enabled);
  applySmartDelayUI(state.smartDelay);
  applySchedulerUI(state.schedulerEnabled);
  renderStats();
  renderKeywords();
  updateFilterDesc();
  checkCurrentTab();
});

// ── TAB NAVIGATION ────────────────────────────────────────────────────────────
const tabEls = document.querySelectorAll('.tab[data-tab]');
tabEls.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab, t)));

function switchTab(name, el) {
  tabEls.forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + name).classList.add('active');
  const rect = el.getBoundingClientRect();
  const pr   = tabsEl.getBoundingClientRect();
  tabInk.style.width     = rect.width + 'px';
  tabInk.style.transform = `translateX(${rect.left - pr.left}px)`;
  if (name === 'log')      fetchAndRenderLog();
  if (name === 'feedback') loadFeedback();
}

window.requestAnimationFrame(() => {
  const t = tabEls[0], r = t.getBoundingClientRect(), pr = tabsEl.getBoundingClientRect();
  tabInk.style.width = r.width + 'px';
  tabInk.style.transform = `translateX(${r.left - pr.left}px)`;
});

// ── MAIN TOGGLE ───────────────────────────────────────────────────────────────
mainToggle.addEventListener('click', () => {
  const newState = !state.enabled;
  state.enabled = newState;
  const delay = parseInt(delaySelect.value);
  chrome.storage.sync.set({ autoAcceptEnabled: newState, acceptDelay: delay });
  applyToggleUI(newState);
  sendToTab({ action: 'toggleAutoAccept', enabled: newState, delay });
});
function applyToggleUI(on) {
  mainToggle.classList.toggle('on', on);
  toggleCard.classList.toggle('on', on);
  liveDot.classList.toggle('on', on);
  statusLbl.textContent = on ? 'Running' : 'Idle';
  statusLbl.className = 'status-lbl ' + (on ? 'on' : 'off');
}

// ── SMART DELAY ───────────────────────────────────────────────────────────────
smartDelayToggle.addEventListener('click', () => {
  state.smartDelay = !state.smartDelay;
  chrome.storage.sync.set({ smartDelay: state.smartDelay });
  applySmartDelayUI(state.smartDelay);
  sendToTab({ action: 'updateConfig', config: { smartDelay: state.smartDelay } });
});
function applySmartDelayUI(on) { smartDelayToggle.classList.toggle('on', on); }

delaySelect.addEventListener('change', () => {
  const d = parseInt(delaySelect.value);
  chrome.storage.sync.set({ acceptDelay: d });
  if (state.enabled) sendToTab({ action: 'toggleAutoAccept', enabled: true, delay: d });
});
maxSession.addEventListener('change', () => {
  const v = parseInt(maxSession.value) || 0;
  chrome.storage.sync.set({ maxPerSession: v });
  sendToTab({ action: 'updateConfig', config: { maxPerSession: v } });
  statLimit.textContent = v === 0 ? '∞' : v;
});

// ── ACCEPT NOW ────────────────────────────────────────────────────────────────
acceptNowBtn.addEventListener('click', () => {
  acceptNowBtn.classList.add('loading');
  sendToTab({ action: 'acceptNow' }, (res) => {
    acceptNowBtn.classList.remove('loading');
    if (res?.accepted !== undefined) flash(acceptNowBtn, res.accepted > 0 ? `🤝 ${res.accepted} accepted!` : `🌱 None found`, res.accepted > 0 ? '#10b981' : '#8896ae');
    else flash(acceptNowBtn, '⚠️ Not on LinkedIn', '#ef4444');
  });
});
resetBtn.addEventListener('click', () => {
  chrome.storage.sync.set({ totalAccepted: 0 });
  state.totalAccepted = 0; state.sessionCount = 0;
  renderStats(); flash(resetBtn, '🔄 Reset!', '#60a5fa');
});
goBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) { chrome.tabs.update(tabs[0].id, { url: 'https://www.linkedin.com/mynetwork/invitation-manager/' }); window.close(); }
  });
});

// ── FILTERS ───────────────────────────────────────────────────────────────────
tagInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    const val = tagInput.value.trim().replace(/,$/, '');
    if (val && !state.keywords.includes(val)) { state.keywords.push(val); saveKeywords(); renderKeywords(); }
    tagInput.value = '';
  }
  if (e.key === 'Backspace' && !tagInput.value && state.keywords.length) {
    state.keywords.pop(); saveKeywords(); renderKeywords();
  }
});
tagWrap.addEventListener('click', () => tagInput.focus());
filterModeSelect.addEventListener('change', () => {
  const m = filterModeSelect.value;
  chrome.storage.sync.set({ filterMode: m });
  sendToTab({ action: 'updateConfig', config: { filterMode: m } });
  updateFilterDesc(); kwMode.textContent = m.toUpperCase();
});
clearFiltersBtn.addEventListener('click', () => {
  state.keywords = []; filterModeSelect.value = 'all';
  chrome.storage.sync.set({ filterKeywords: [], filterMode: 'all' });
  sendToTab({ action: 'updateConfig', config: { filterKeywords: [], filterMode: 'all' } });
  renderKeywords(); updateFilterDesc(); flash(clearFiltersBtn, '🗑️ Cleared!', '#ef4444');
});
function saveKeywords() {
  chrome.storage.sync.set({ filterKeywords: state.keywords });
  sendToTab({ action: 'updateConfig', config: { filterKeywords: state.keywords } });
}
function renderKeywords() {
  tagWrap.querySelectorAll('.tag').forEach(t => t.remove());
  state.keywords.forEach((kw, i) => {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.innerHTML = `${kw}<span class="tag-x" data-i="${i}">×</span>`;
    tagWrap.insertBefore(tag, tagInput);
  });
  tagWrap.querySelectorAll('.tag-x').forEach(x => {
    x.addEventListener('click', (e) => {
      state.keywords.splice(parseInt(e.target.dataset.i), 1);
      saveKeywords(); renderKeywords();
    });
  });
  kwCount.textContent = state.keywords.length;
  kwMode.textContent  = filterModeSelect.value.toUpperCase();
}
function updateFilterDesc() {
  const m = filterModeSelect.value;
  filterModeDesc.textContent = m === 'all' ? 'Accept everyone' : m === 'include' ? 'Accept keyword matches only' : 'Skip keyword matches';
}

// ── SCHEDULER ─────────────────────────────────────────────────────────────────
schedToggle.addEventListener('click', () => {
  state.schedulerEnabled = !state.schedulerEnabled;
  applySchedulerUI(state.schedulerEnabled);
  chrome.storage.sync.set({ schedulerEnabled: state.schedulerEnabled });
  chrome.runtime.sendMessage({ action: 'setScheduler', enabled: state.schedulerEnabled, intervalMinutes: 1 });
});
saveSchedBtn.addEventListener('click', () => {
  chrome.storage.sync.set({ scheduleStart: schedStart.value, scheduleEnd: schedEnd.value, schedulerEnabled: state.schedulerEnabled });
  flash(saveSchedBtn, '💾 Saved!', '#10b981');
});
function applySchedulerUI(on) { schedToggle.classList.toggle('on', on); schedToggleCard.classList.toggle('on', on); }

// ── LOG ───────────────────────────────────────────────────────────────────────
refreshLogBtn.addEventListener('click', fetchAndRenderLog);
clearLogBtn.addEventListener('click', () => {
  sendToTab({ action: 'clearLog' }, () => {
    logWrap.innerHTML = ''; logWrap.appendChild(logEmpty); logEmpty.style.display = '';
  });
});
function fetchAndRenderLog() {
  sendToTab({ action: 'getStatus' }, (res) => {
    if (res) {
      state.totalAccepted = res.totalAccepted;
      state.sessionCount  = res.sessionCount;
      renderStats(); renderLog(res.activityLog || []);
    }
  });
}
function renderLog(entries) {
  logWrap.innerHTML = '';
  logTotal.textContent   = state.totalAccepted;
  logSession.textContent = state.sessionCount;
  schedSession.textContent = state.sessionCount;
  const limit = parseInt(maxSession.value) || 0;
  progBar.style.width = limit > 0 ? Math.min(100, (state.sessionCount / limit) * 100) + '%' : '0%';
  if (!entries.length) { logEmpty.style.display = ''; logWrap.appendChild(logEmpty); return; }
  entries.forEach(e => {
    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `<span style="font-size:14px">🤝</span><span class="log-name">${e.name}</span><span class="log-time">${e.time}</span>`;
    logWrap.appendChild(item);
  });
}

// ── STATS ─────────────────────────────────────────────────────────────────────
function renderStats() {
  animateNum(statTotal, state.totalAccepted);
  animateNum(statSession, state.sessionCount);
  statLimit.textContent = (parseInt(maxSession.value) || 0) === 0 ? '∞' : maxSession.value;
}
function animateNum(el, val) {
  el.style.transform = 'scale(1.2)'; el.textContent = val;
  setTimeout(() => { el.style.transform = 'scale(1)'; el.style.transition = 'transform .2s'; }, 100);
}

// ── INCOMING MESSAGES ─────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'updateCount') {
    state.totalAccepted = msg.totalAccepted;
    state.sessionCount  = msg.sessionCount || state.sessionCount + 1;
    renderStats();
    if (msg.entry) {
      logWrap.querySelector('.log-empty')?.remove();
      const item = document.createElement('div');
      item.className = 'log-item';
      item.innerHTML = `<span style="font-size:14px">🤝</span><span class="log-name">${msg.entry.name}</span><span class="log-time">${msg.entry.time}</span>`;
      logWrap.prepend(item);
    }
  }
  if (msg.action === 'maxReached') { applyToggleUI(false); state.enabled = false; flash(acceptNowBtn, '🏁 Limit reached!', '#f59e0b'); }
});

// ── UTILS ─────────────────────────────────────────────────────────────────────
function sendToTab(msg, cb) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.url?.includes('linkedin.com')) {
      chrome.tabs.sendMessage(tabs[0].id, msg, (res) => {
        if (chrome.runtime.lastError) { if (cb) cb(null); } else if (cb) cb(res);
      });
    } else if (cb) cb(null);
  });
}
function checkCurrentTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = tabs[0]?.url || '';
    if (url.includes('invitation-manager')) { ftrStatus.textContent = '✅ Invitations Page'; ftrStatus.className = 'ftr-r ok'; }
    else if (url.includes('linkedin.com')) { ftrStatus.textContent = '🔵 On LinkedIn'; ftrStatus.className = 'ftr-r warn2'; }
    else { ftrStatus.textContent = '⚫ Not on LinkedIn'; ftrStatus.className = 'ftr-r off'; }
  });
}
function flash(btn, text, color) {
  const orig = btn.innerHTML; btn.innerHTML = `<span style="color:${color};font-size:12px">${text}</span>`; btn.disabled = true;
  setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 2200);
}
fetchAndRenderLog();

// ══════════════════════════════════════════════════════════════════════════════
// ── FEEDBACK SYSTEM ───────────────────────────────────────────────────────────
// Uses extension's persistent storage (shared=true) so ALL users see each other's reviews
// ══════════════════════════════════════════════════════════════════════════════

const STORAGE_KEY = 'recrunex-reviews';
const LIKES_KEY   = 'recrunex-likes';
let allReviews  = [];
let myLikes     = {};
let hasReviewed = false;

// Avatar colour palette
const AVATAR_COLORS = ['#7c3aed','#2563eb','#059669','#d97706','#dc2626','#0891b2','#7c3aed','#db2777'];
function avatarColor(name) { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % AVATAR_COLORS.length; return AVATAR_COLORS[h]; }
function initials(name) { return name.trim().split(' ').slice(0,2).map(w => w[0]?.toUpperCase() || '').join(''); }
function starsStr(n) { return '⭐'.repeat(n) + '☆'.repeat(5 - n); }
function timeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000)    return 'just now';
  if (diff < 3600000)  return Math.floor(diff/60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff/3600000) + 'h ago';
  return Math.floor(diff/86400000) + 'd ago';
}

// ── star picker ───────────────────────────────────────────────────────────────
document.querySelectorAll('.star-btn').forEach(btn => {
  btn.addEventListener('mouseover', () => highlightStars(parseInt(btn.dataset.val)));
  btn.addEventListener('mouseout',  () => highlightStars(selectedStars));
  btn.addEventListener('click', () => { selectedStars = parseInt(btn.dataset.val); highlightStars(selectedStars); });
});
function highlightStars(n) {
  document.querySelectorAll('.star-btn').forEach((b, i) => b.classList.toggle('active', i < n));
}

fbComment.addEventListener('input', () => { fbChar.textContent = `${fbComment.value.length} / 200`; });

// ── load from shared storage ──────────────────────────────────────────────────
async function loadFeedback() {
  fbLoading.style.display = 'flex';
  try {
    // Load reviews from shared storage
    const result = await window.storage.get(STORAGE_KEY, true).catch(() => null);
    allReviews = result ? JSON.parse(result.value) : [];
  } catch (e) {
    allReviews = [];
  }

  // Load my likes from personal storage
  try {
    const likesResult = await window.storage.get(LIKES_KEY, false).catch(() => null);
    myLikes = likesResult ? JSON.parse(likesResult.value) : {};
  } catch (e) {
    myLikes = {};
  }

  fbLoading.style.display = 'none';
  renderSummary();
  renderFeed();
}

// ── summary stats ─────────────────────────────────────────────────────────────
function renderSummary() {
  const total = allReviews.length;
  fbTotalCount.textContent = total + (total === 1 ? ' review' : ' reviews');

  if (!total) { fbAvgScore.textContent = '—'; fbAvgStars.textContent = '☆☆☆☆☆'; return; }

  const avg = allReviews.reduce((s, r) => s + r.rating, 0) / total;
  fbAvgScore.textContent = avg.toFixed(1);
  fbAvgStars.textContent = starsStr(Math.round(avg));

  // Bar chart
  for (let s = 1; s <= 5; s++) {
    const cnt = allReviews.filter(r => r.rating === s).length;
    document.getElementById(`cnt${s}`).textContent = cnt;
    document.getElementById(`bar${s}`).style.width = total > 0 ? (cnt / total * 100) + '%' : '0%';
  }
}

// ── feed ──────────────────────────────────────────────────────────────────────
function renderFeed() {
  // Remove everything except the loading spinner
  [...fbFeed.children].forEach(c => { if (c !== fbLoading) c.remove(); });

  if (!allReviews.length) {
    const empty = document.createElement('div');
    empty.className = 'fb-empty';
    empty.innerHTML = '🌱 No reviews yet.<br>Be the first to share your experience!';
    fbFeed.appendChild(empty);
    return;
  }

  // Sort: newest first
  const sorted = [...allReviews].sort((a, b) => b.ts - a.ts);

  sorted.forEach(review => {
    const card = document.createElement('div');
    card.className = 'fb-card';
    const col = avatarColor(review.name);
    const ini = initials(review.name);
    const liked = !!myLikes[review.id];
    const likeCount = review.likes || 0;

    card.innerHTML = `
      <div class="fb-card-top">
        <div class="fb-avatar" style="background:${col}">${ini}</div>
        <div class="fb-card-meta">
          <div class="fb-card-name">${review.name}</div>
          <div class="fb-card-time">${timeAgo(review.ts)}</div>
        </div>
        <div class="fb-card-stars">${starsStr(review.rating)}</div>
      </div>
      ${review.comment ? `<div class="fb-card-body">${review.comment}</div>` : ''}
      <div class="fb-like-row">
        <button class="fb-like-btn ${liked ? 'liked' : ''}" data-id="${review.id}">
          ${liked ? '❤️' : '🤍'} <span class="like-cnt">${likeCount > 0 ? likeCount : ''}</span>
        </button>
        <span class="fb-verified">✦ RecruNex User</span>
      </div>
    `;

    // Like button handler
    card.querySelector('.fb-like-btn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const id  = btn.dataset.id;
      const rev = allReviews.find(r => r.id === id);
      if (!rev) return;

      if (myLikes[id]) {
        // Unlike
        delete myLikes[id];
        rev.likes = Math.max(0, (rev.likes || 0) - 1);
        btn.classList.remove('liked');
        btn.querySelector('.like-cnt').textContent = rev.likes > 0 ? rev.likes : '';
        btn.innerHTML = `🤍 <span class="like-cnt">${rev.likes > 0 ? rev.likes : ''}</span>`;
      } else {
        // Like
        myLikes[id] = true;
        rev.likes = (rev.likes || 0) + 1;
        btn.classList.add('liked');
        btn.innerHTML = `❤️ <span class="like-cnt">${rev.likes}</span>`;
      }

      // Save likes locally
      await window.storage.set(LIKES_KEY, JSON.stringify(myLikes), false).catch(() => {});
      // Save updated reviews to shared storage
      await window.storage.set(STORAGE_KEY, JSON.stringify(allReviews), true).catch(() => {});
    });

    fbFeed.appendChild(card);
  });
}

// ── submit review ─────────────────────────────────────────────────────────────
fbSubmitBtn.addEventListener('click', async () => {
  const name    = fbName.value.trim();
  const comment = fbComment.value.trim();

  if (!name)           { shakEl(fbName);    return; }
  if (selectedStars === 0) { shakEl(starPicker); return; }

  fbSubmitBtn.classList.add('loading');

  const review = {
    id:      Date.now().toString(36) + Math.random().toString(36).slice(2,6),
    name,
    rating:  selectedStars,
    comment,
    ts:      Date.now(),
    likes:   0,
  };

  allReviews.push(review);

  try {
    await window.storage.set(STORAGE_KEY, JSON.stringify(allReviews), true);
  } catch (e) {
    // Storage might not be available in all environments; keep local for session
  }

  fbSubmitBtn.classList.remove('loading');
  fbSubmitted.style.display = 'block';

  // Reset form
  fbName.value = ''; fbComment.value = ''; fbChar.textContent = '0 / 200';
  selectedStars = 0; highlightStars(0);
  hasReviewed = true;

  setTimeout(() => { fbSubmitted.style.display = 'none'; }, 3500);

  renderSummary();
  renderFeed();
});

function shakEl(el) {
  el.style.animation = 'none';
  el.style.border = '1px solid var(--rd)';
  el.style.boxShadow = '0 0 0 3px rgba(239,68,68,.2)';
  setTimeout(() => { el.style.border = ''; el.style.boxShadow = ''; }, 1500);
}
