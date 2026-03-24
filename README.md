# 🤝 RecruNex Auto Accept

> Premium Chrome Extension to automatically accept LinkedIn connection invitations — with smart filters, scheduler, activity log & more.

![Version](https://img.shields.io/badge/version-2.0.0-7c3aed?style=flat-square)
![Manifest](https://img.shields.io/badge/manifest-v3-4f46e5?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Chrome-orange?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

---

## ⬇️ Download

1. Go to the [**Releases**](../../releases) page of this repository
2. Under the latest release, download the file: **`recrunex-auto-accept.zip`**
3. Extract (unzip) the downloaded file to a folder on your computer — you'll get a folder called `recrunex-auto-accept`

---

## 🚀 How to Add to Chrome

> ⚠️ This extension is not on the Chrome Web Store. Follow the steps below to load it manually — it takes less than a minute.

**Step 1 — Open Chrome Extensions**
- Open Google Chrome
- In the address bar, type `chrome://extensions/` and press **Enter**

**Step 2 — Enable Developer Mode**
- In the top-right corner of the Extensions page, toggle **Developer mode** to **ON**

**Step 3 — Load the Extension**
- Click the **"Load unpacked"** button that appears on the top-left
- In the file picker, navigate to and select the extracted `recrunex-auto-accept` folder
- Click **Select Folder**

**Step 4 — Pin It (Recommended)**
- Click the 🧩 puzzle icon in the Chrome toolbar
- Find **RecruNex Auto Accept** and click the 📌 pin icon
- The RecruNex icon will now appear in your toolbar for quick access

---

## 🎯 How to Use

1. Go to your LinkedIn Invitations page: [linkedin.com/mynetwork/invitation-manager](https://www.linkedin.com/mynetwork/invitation-manager/)
2. Click the **RecruNex icon** in the Chrome toolbar
3. Toggle **Auto Accept Mode** ON
4. Invitations will be accepted automatically in the background 🎉

---

## ✨ Features

### 🏠 Main Tab
- **Auto Accept Toggle** — enable/disable with live animated status
- **⚡ Accept Now** — instantly accept all currently visible invitations
- **Check Interval** — choose scan frequency: 3s / 5s / 10s / 30s / 1 min
- **Session Limit** — set a max number of accepts per session (0 = unlimited)
- **🧠 Smart Delay** — randomized human-like timing to reduce bot detection risk
- **Live Stats** — total accepted, session count, and limit tracker

### 🎯 Filters Tab
- **Filter Mode** — Accept All / Include Only / Exclude
- **Keyword Tags** — filter invitations by name keywords (press `Enter` or `,` to add)
- **Live stats** — see active keyword count and current mode at a glance

### ⏰ Schedule Tab
- **Smart Scheduler** — automatically turns Auto Accept ON/OFF within a set time window
- **Custom Time Window** — e.g. 9:00 AM – 6:00 PM, runs daily
- **Session Progress Bar** — visual tracker toward your session limit

### 📋 Log Tab
- **Activity Log** — every accepted connection with name and timestamp
- **Clear Log** — wipe log history
- **All-time & session stats** in one place

---

## 🗂️ Project Structure

```
recrunex-auto-accept/
├── manifest.json       ← Extension config (Manifest V3)
├── background.js       ← Service worker (scheduler, alarms, tab management)
├── content.js          ← Runs on LinkedIn, detects and clicks Accept buttons
├── popup.html          ← Premium animated popup UI
├── popup.js            ← Popup logic, tabs, and settings
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

---

## 🛠️ Troubleshooting

**Extension not working on LinkedIn?**
- Make sure you are on `linkedin.com/mynetwork/invitation-manager/`
- Try refreshing the LinkedIn page after enabling Auto Accept
- Open Chrome DevTools (`F12` → Console tab) to check for errors

**No Accept buttons being detected?**
- LinkedIn occasionally updates their UI and button selectors
- Open `content.js`, find the `selectors` array, and add the updated button selector from LinkedIn's page source

**Changes not saving?**
- Make sure Developer Mode is still enabled in `chrome://extensions/`
- Try removing and re-adding the extension

---

## ⚠️ Disclaimer

This extension is intended for personal productivity use only. Excessive or aggressive automation may trigger LinkedIn's anti-bot detection systems. It is recommended to use Smart Delay and set a reasonable check interval. RecruNex is not responsible for any account restrictions or bans resulting from misuse of this tool.

---

## 📄 License

MIT © RecruNex
