// RecruNex Auto Accept — Background Service Worker v2.0

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({
    autoAcceptEnabled: false,
    totalAccepted: 0,
    acceptDelay: 5000,
    filterKeywords: [],
    filterMode: 'all',
    smartDelay: true,
    maxPerSession: 0,
    schedulerEnabled: false,
    scheduleStart: '09:00',
    scheduleEnd: '18:00',
  });
});

// Scheduler alarm
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'schedulerCheck') {
    chrome.storage.sync.get(['schedulerEnabled', 'scheduleStart', 'scheduleEnd', 'autoAcceptEnabled'], (r) => {
      if (!r.schedulerEnabled) return;

      const now = new Date();
      const [sh, sm] = r.scheduleStart.split(':').map(Number);
      const [eh, em] = r.scheduleEnd.split(':').map(Number);
      const startMins = sh * 60 + sm;
      const endMins = eh * 60 + em;
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const inWindow = nowMins >= startMins && nowMins < endMins;

      if (inWindow && !r.autoAcceptEnabled) {
        chrome.storage.sync.set({ autoAcceptEnabled: true });
        broadcastToLinkedIn({ action: 'toggleAutoAccept', enabled: true });
      } else if (!inWindow && r.autoAcceptEnabled) {
        chrome.storage.sync.set({ autoAcceptEnabled: false });
        broadcastToLinkedIn({ action: 'toggleAutoAccept', enabled: false });
      }
    });
  }
});

function broadcastToLinkedIn(msg) {
  chrome.tabs.query({ url: 'https://www.linkedin.com/*' }, (tabs) => {
    tabs.forEach(tab => chrome.tabs.sendMessage(tab.id, msg).catch(() => {}));
  });
}

chrome.runtime.onMessage.addListener((msg, _, sendResponse) => {
  if (msg.action === 'openInvitationsPage') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) chrome.tabs.update(tabs[0].id, { url: 'https://www.linkedin.com/mynetwork/invitation-manager/' });
    });
    sendResponse({ status: 'ok' });
  }

  if (msg.action === 'setScheduler') {
    chrome.alarms.clear('schedulerCheck', () => {
      if (msg.enabled) {
        chrome.alarms.create('schedulerCheck', { periodInMinutes: 1 });
      }
    });
    sendResponse({ status: 'ok' });
  }

  if (msg.action === 'showNotification') {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'RecruNex Auto Accept',
      message: msg.message,
    });
    sendResponse({ status: 'ok' });
  }

  return true;
});
