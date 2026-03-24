// RecruNex Auto Accept — Content Script v2.0
// Premium LinkedIn invitation auto-acceptor

let config = {
  enabled: false,
  delay: 5000,
  filterKeywords: [],
  filterMode: 'all', // 'all', 'include', 'exclude'
  smartDelay: true,
  maxPerSession: 0, // 0 = unlimited
};

let sessionCount = 0;
let acceptInterval = null;
let totalAccepted = 0;
let activityLog = [];

// ── Init ──────────────────────────────────────────────────────────────────────
chrome.storage.sync.get(null, (result) => {
  config = {
    enabled: result.autoAcceptEnabled || false,
    delay: result.acceptDelay || 5000,
    filterKeywords: result.filterKeywords || [],
    filterMode: result.filterMode || 'all',
    smartDelay: result.smartDelay !== false,
    maxPerSession: result.maxPerSession || 0,
  };
  totalAccepted = result.totalAccepted || 0;

  if (config.enabled) startAutoAccept();
});

// ── Message Listener ──────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _, sendResponse) => {
  switch (msg.action) {
    case 'toggleAutoAccept':
      config.enabled = msg.enabled;
      config.delay = msg.delay || config.delay;
      if (config.enabled) { sessionCount = 0; startAutoAccept(); }
      else stopAutoAccept();
      sendResponse({ status: config.enabled ? 'started' : 'stopped' });
      break;

    case 'updateConfig':
      Object.assign(config, msg.config);
      if (config.enabled) { stopAutoAccept(); startAutoAccept(); }
      sendResponse({ status: 'updated' });
      break;

    case 'getStatus':
      sendResponse({
        enabled: config.enabled,
        totalAccepted,
        sessionCount,
        onInvitationsPage: isOnInvitationsPage(),
        activityLog: activityLog.slice(-20),
      });
      break;

    case 'acceptNow':
      const count = acceptAllVisible();
      sendResponse({ accepted: count });
      break;

    case 'clearLog':
      activityLog = [];
      sendResponse({ status: 'cleared' });
      break;
  }
  return true;
});

// ── Core Logic ────────────────────────────────────────────────────────────────
function isOnInvitationsPage() {
  return window.location.href.includes('/mynetwork/invitation-manager') ||
         window.location.href.includes('/mynetwork/');
}

function startAutoAccept() {
  if (acceptInterval) clearInterval(acceptInterval);
  if (isOnInvitationsPage()) {
    setTimeout(() => acceptAllVisible(), 1500);
  }
  acceptInterval = setInterval(() => {
    if (isOnInvitationsPage()) acceptAllVisible();
  }, config.delay);
}

function stopAutoAccept() {
  if (acceptInterval) { clearInterval(acceptInterval); acceptInterval = null; }
}

function getInviteeName(btn) {
  try {
    const card = btn.closest('[data-view-name="invitation-card"]') ||
                 btn.closest('.invitation-card') ||
                 btn.closest('li') ||
                 btn.parentElement?.parentElement;
    if (!card) return null;
    const nameEl = card.querySelector('[aria-label*="name"], .invitation-card__title, .mn-connection-card__name, h3, .entity-result__title-text');
    return nameEl ? nameEl.textContent.trim() : null;
  } catch { return null; }
}

function shouldAccept(btn) {
  if (config.filterMode === 'all') return true;
  const name = (getInviteeName(btn) || '').toLowerCase();
  const label = (btn.getAttribute('aria-label') || '').toLowerCase();
  const text = name + ' ' + label;

  const keywords = config.filterKeywords.map(k => k.toLowerCase());
  if (!keywords.length) return true;

  const matches = keywords.some(kw => text.includes(kw));
  return config.filterMode === 'include' ? matches : !matches;
}

function acceptAllVisible() {
  if (config.maxPerSession > 0 && sessionCount >= config.maxPerSession) {
    if (config.enabled) { stopAutoAccept(); notifyPopup('maxReached'); }
    return 0;
  }

  const selectors = [
    'button[aria-label*="Accept"]',
    'button[data-control-name="accept"]',
    '.invitation-card__action-btn--accept',
    'button.artdeco-button--secondary[aria-label*="Accept"]',
    '[data-view-name="invitation-card"] button[aria-label*="Accept"]',
    '.mn-invitation-list__invitation-cta button:first-child',
  ];

  let buttons = [];
  selectors.forEach(sel => {
    try { buttons.push(...document.querySelectorAll(sel)); } catch {}
  });
  buttons = [...new Set(buttons)].filter(btn => {
    const label = (btn.getAttribute('aria-label') || btn.textContent || '').toLowerCase();
    return label.includes('accept') && btn.offsetParent !== null && !btn.disabled;
  });

  let accepted = 0;
  buttons.forEach((btn, i) => {
    if (config.maxPerSession > 0 && (sessionCount + accepted) >= config.maxPerSession) return;
    if (!shouldAccept(btn)) return;

    const baseDelay = config.smartDelay ? (800 + Math.random() * 1200) * i : 500 * i;
    setTimeout(() => {
      try {
        const name = getInviteeName(btn) || 'Unknown';
        btn.click();
        sessionCount++;
        totalAccepted++;
        chrome.storage.sync.set({ totalAccepted });

        const entry = { name, time: new Date().toLocaleTimeString(), ts: Date.now() };
        activityLog.unshift(entry);
        if (activityLog.length > 50) activityLog.pop();

        notifyPopup('updateCount', { totalAccepted, sessionCount, entry });
      } catch (e) {}
    }, baseDelay);
    accepted++;
  });

  if (accepted > 0) showToast(`🤝 Accepting ${accepted} invitation${accepted > 1 ? 's' : ''}…`);
  return accepted;
}

function notifyPopup(action, data = {}) {
  chrome.runtime.sendMessage({ action, ...data }).catch(() => {});
}

function showToast(message) {
  document.getElementById('rnx-toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'rnx-toast';
  toast.style.cssText = `
    position:fixed;bottom:28px;right:28px;
    background:linear-gradient(135deg,#7c3aed,#4f46e5);
    color:#fff;padding:11px 18px;border-radius:12px;
    font-family:'Segoe UI',sans-serif;font-size:13px;font-weight:600;
    box-shadow:0 8px 32px rgba(124,58,237,0.45);z-index:2147483647;
    animation:rnxIn .35s cubic-bezier(.34,1.56,.64,1);letter-spacing:.2px;
  `;
  if (!document.getElementById('rnx-style')) {
    const s = document.createElement('style');
    s.id = 'rnx-style';
    s.textContent = `@keyframes rnxIn{from{transform:translateY(16px) scale(.92);opacity:0}to{transform:none;opacity:1}}`;
    document.head.appendChild(s);
  }
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.transition='opacity .4s'; toast.style.opacity='0'; setTimeout(()=>toast.remove(),400); }, 3200);
}

// ── DOM Observer ──────────────────────────────────────────────────────────────
new MutationObserver(() => {
  if (!config.enabled || !isOnInvitationsPage()) return;
  clearTimeout(window._rnxDebounce);
  window._rnxDebounce = setTimeout(() => acceptAllVisible(), 1800);
}).observe(document.body, { childList: true, subtree: true });
