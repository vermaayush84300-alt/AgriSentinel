const FREQUENT_QUESTIONS = [
  "What is the difference between NDVI and NDMI?",
  "Why is vegetation stress suspected in this region?",
  "What is Sentinel-2 and what bands does it have?",
  "How does the early crop stress warning work?",
  "What should farmers do about this?",
  "Summarize the latest status for this region"
];

const messagesArea = document.getElementById("messagesArea");
const regionSelect = document.getElementById("regionSelect");
const apiSelect = document.getElementById("apiSelect");
const statusSubtitle = document.getElementById("statusSubtitle");
const frequentChips = document.getElementById("frequentChips");
const toggleFrequentBtn = document.getElementById("toggleFrequentBtn");
const chatForm = document.getElementById("chatForm");
const queryInput = document.getElementById("queryInput");
const sendBtn = document.getElementById("sendBtn");
const newChatBtn = document.getElementById("newChatBtn");

let sessionId = `chrome-ext-${Date.now()}`;
let messages = [];
let isLoading = false;
let frequentVisible = true;

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");
}

function formatBotHtml(content) {
  return String(content || "")
    .split("\n")
    .map((line) => {
      const t = line.trim();
      if (!t) return '<div style="height:6px"></div>';
      if (t.includes("|") && !t.includes("---")) {
        return `<div class="msg-line" style="font-family:monospace;font-size:11.5px;background:#f8fafc;padding:4px 6px;border-radius:4px;">${escapeHtml(t)}</div>`;
      }
      if (/^(•|[-\*]\s+)/.test(t)) {
        const clean = t.replace(/^(•|[-\*]\s+)\s*/, "");
        return `<div class="msg-line">&bull; ${formatInline(clean)}</div>`;
      }
      return `<div class="msg-line">${formatInline(t)}</div>`;
    })
    .join("");
}

function addWelcomeMessage() {
  const regionName = regionSelect.options[regionSelect.selectedIndex]?.text || "Selected Region";
  messages = [
    {
      role: "assistant",
      content: `**AgriSentinel AI Chrome Assistant**\n\nReady for **${regionName}**.\nClick any **Frequent Question** below or ask your own question about NDVI, NDMI, Sentinel-2, drought, or crop stress.`,
      evidence_package: null,
      timestamp: nowTime()
    }
  ];
}

function saveState() {
  try {
    localStorage.setItem("agrisentinel_ext_messages", JSON.stringify(messages.slice(-20)));
    localStorage.setItem("agrisentinel_ext_api", apiSelect.value);
  } catch (_) {}
}

function renderMessages() {
  messagesArea.innerHTML = "";
  messages.forEach((msg) => {
    const wrap = document.createElement("div");
    wrap.className = `msg-wrap ${msg.role}`;

    const bubble = document.createElement("div");
    bubble.className = `msg-bubble ${msg.role}`;
    if (msg.role === "assistant") {
      bubble.innerHTML = formatBotHtml(msg.content);
    } else {
      bubble.textContent = msg.content;
    }

    if (msg.role === "assistant" && msg.evidence_package && Object.keys(msg.evidence_package).length > 0) {
      const evBox = document.createElement("div");
      evBox.className = "evidence-box";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "evidence-toggle";
      btn.textContent = "Verified Satellite Evidence Records ▾";

      const details = document.createElement("div");
      details.className = "evidence-details";
      details.style.display = "none";

      const ev = msg.evidence_package;
      const rows = [];
      if (ev.region_name) rows.push(`Region: ${escapeHtml(ev.region_name)}`);
      if (ev.ndvi_mean !== undefined) rows.push(`NDVI Mean: ${ev.ndvi_mean}`);
      if (ev.ndmi_mean !== undefined) rows.push(`NDMI Moisture: ${ev.ndmi_mean}`);
      if (ev.soil_moisture_m3m3 !== undefined) rows.push(`Soil Moisture: ${ev.soil_moisture_m3m3} m³/m³`);
      if (ev.rainfall_anomaly_pct !== undefined) rows.push(`Rainfall Anomaly: ${ev.rainfall_anomaly_pct}%`);
      if (ev.overall_stress_level) rows.push(`Stress Model: ${escapeHtml(ev.overall_stress_level)}`);
      details.innerHTML = rows.join("<br/>");

      btn.addEventListener("click", () => {
        const open = details.style.display === "block";
        details.style.display = open ? "none" : "block";
        btn.textContent = open ? "Verified Satellite Evidence Records ▾" : "Verified Satellite Evidence Records ▴";
      });

      evBox.appendChild(btn);
      evBox.appendChild(details);
      bubble.appendChild(evBox);
    }

    const timeEl = document.createElement("span");
    timeEl.className = "msg-time";
    timeEl.textContent = msg.timestamp || "";

    wrap.appendChild(bubble);
    wrap.appendChild(timeEl);
    messagesArea.appendChild(wrap);
  });

  if (isLoading) {
    const loadingEl = document.createElement("div");
    loadingEl.className = "msg-bubble assistant";
    loadingEl.textContent = "Analyzing multispectral observations...";
    messagesArea.appendChild(loadingEl);
  }

  messagesArea.scrollTop = messagesArea.scrollHeight;
}

function renderFrequentChips() {
  frequentChips.innerHTML = "";
  FREQUENT_QUESTIONS.forEach((q) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-btn";
    btn.textContent = q;
    btn.addEventListener("click", () => sendQuery(q));
    frequentChips.appendChild(btn);
  });
}

async function loadRegions() {
  const apiBase = apiSelect.value;
  statusSubtitle.textContent = `Connecting to ${apiBase}...`;
  try {
    const resp = await fetch(`${apiBase}/api/regions`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const regions = await resp.json();
    if (Array.isArray(regions) && regions.length > 0) {
      regionSelect.innerHTML = "";
      regions.forEach((r) => {
        const opt = document.createElement("option");
        opt.value = String(r.id);
        opt.textContent = r.name;
        regionSelect.appendChild(opt);
      });
    }
    statusSubtitle.textContent = `Online • ${apiSelect.options[apiSelect.selectedIndex].text}`;
  } catch (err) {
    statusSubtitle.textContent = "Server waking up or offline — retry shortly";
  }
}

async function sendQuery(customQuery = null) {
  const text = (customQuery !== null ? customQuery : queryInput.value).trim();
  if (!text || isLoading) return;

  messages.push({ role: "user", content: text, timestamp: nowTime() });
  if (customQuery === null) queryInput.value = "";
  isLoading = true;
  sendBtn.disabled = true;
  renderMessages();
  saveState();

  const historyPayload = messages.slice(-6).map((m) => ({
    role: m.role,
    content: m.content
  }));

  try {
    const resp = await fetch(`${apiSelect.value}/api/assistant/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        region_id: parseInt(regionSelect.value, 10) || 1,
        query: text,
        history: historyPayload
      })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    messages.push({
      role: "assistant",
      content: data.answer,
      evidence_package: data.evidence_package,
      timestamp: nowTime()
    });
    statusSubtitle.textContent = `Online • ${apiSelect.options[apiSelect.selectedIndex].text}`;
  } catch (err) {
    messages.push({
      role: "assistant",
      content: "Could not reach the AgriSentinel API right now. If Render free tier is waking up, wait 20–30 seconds and click Send again.",
      evidence_package: null,
      timestamp: nowTime()
    });
  } finally {
    isLoading = false;
    sendBtn.disabled = false;
    renderMessages();
    saveState();
  }
}

toggleFrequentBtn.addEventListener("click", () => {
  frequentVisible = !frequentVisible;
  frequentChips.style.display = frequentVisible ? "flex" : "none";
  toggleFrequentBtn.textContent = frequentVisible ? "Hide" : "Show";
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendQuery();
});

newChatBtn.addEventListener("click", () => {
  sessionId = `chrome-ext-${Date.now()}`;
  addWelcomeMessage();
  saveState();
  renderMessages();
});

apiSelect.addEventListener("change", () => {
  saveState();
  loadRegions();
});

// Initialize
try {
  const savedApi = localStorage.getItem("agrisentinel_ext_api");
  if (savedApi) apiSelect.value = savedApi;
  const savedMsgs = JSON.parse(localStorage.getItem("agrisentinel_ext_messages") || "[]");
  if (Array.isArray(savedMsgs) && savedMsgs.length > 0) {
    messages = savedMsgs;
  } else {
    addWelcomeMessage();
  }
} catch (_) {
  addWelcomeMessage();
}

renderFrequentChips();
renderMessages();
loadRegions();
