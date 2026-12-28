const host = document.getElementById("host");
const toggle = document.getElementById("enabled");
const rescan = document.getElementById("rescan");
const headline = document.getElementById("headline");
const detail = document.getElementById("detail");
const types = document.getElementById("types");
const error = document.getElementById("error");
let tab;
let key;

const allowedGateTypes = new Set(["Social action gate", "Post link + follow", "X post link", "Social Locker"]);

function render(rawState) {
  if (!rawState || typeof rawState !== "object" || Array.isArray(rawState)) return;
  const enabled = rawState.enabled === true;
  const gates = Number.isSafeInteger(rawState.gates) ? Math.max(0, rawState.gates) : 0;
  const revealed = Number.isSafeInteger(rawState.revealed) ? Math.max(0, rawState.revealed) : 0;
  const adapter = enabled ? sanitizeAdapterMessage(rawState.adapter) : "";
  const safeTypes = Array.isArray(rawState.types) ? rawState.types.filter(t => typeof t === "string" && allowedGateTypes.has(t)) : [];
  toggle.checked = enabled;
  rescan.disabled = !enabled;
  const adapterActive = enabled && Boolean(adapter);
  const alreadyOpen = adapterActive && /\balready unlocked\b/i.test(adapter);
  types.textContent = safeTypes.join(" · ") || (adapterActive ? "Built-in site rule" : "");
  headline.textContent = !enabled ? "Paused on this site"
    : alreadyOpen ? "Already unlocked"
      : adapterActive ? "Gate opened"
        : gates ? `${gates} gate${gates === 1 ? "" : "s"} removed`
          : "No recognized gate";
  detail.textContent = !enabled ? "Page changes have been restored."
    : adapterActive ? adapter
      : revealed ? `${revealed} content section${revealed === 1 ? "" : "s"} revealed on this page.`
        : gates ? "Prompt hidden. No hidden content was revealed. Content may be held on the server or use an unsupported layout."
          : "Watching for X post links and follow requests that block access.";
}

async function refresh(type = "get-status") {
  const state = await chrome.tabs.sendMessage(tab.id, { type });
  render(state);
}

async function initialize() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || typeof tab.id !== "number" || typeof tab.url !== "string") {
    throw new Error("Unavailable tab");
  }
  const url = new URL(tab.url);
  const hostname = url.hostname.toLowerCase();
  host.textContent = hostname || "Browser page";
  if (!/^https?:$/.test(url.protocol) || /(^|\.)(x\.com|twitter\.com)$/.test(hostname)) {
    headline.textContent = "Inactive on this page";
    detail.textContent = "Runs on ordinary websites. Browser pages and X/Twitter itself are excluded.";
    return;
  }
  key = `disabled:${hostname}`;
  await refresh();
  toggle.disabled = false;
}

toggle.addEventListener("change", async () => {
  if (!key) return;
  toggle.disabled = true;
  error.textContent = "";
  try {
    await chrome.storage.local.set({ [key]: !toggle.checked });
    // The content script observes the same setting; query after the storage event.
    await new Promise(resolve => setTimeout(resolve, 80));
    await refresh();
  } catch { error.textContent = "Could not update this page. Reload it and try again."; }
  finally { toggle.disabled = false; }
});
rescan.addEventListener("click", () => {
  if (!tab || typeof tab.id !== "number") return;
  refresh("rescan").catch(() => { error.textContent = "Reload the page to reconnect the extension."; });
});
chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id !== chrome.runtime.id) return;
  if (!message || typeof message !== "object" || Array.isArray(message)) return;
  if (message.type === "gate-status" && sender.tab?.id === tab?.id && sender.frameId === 0) render(message);
});
initialize().catch(() => {
  headline.textContent = "Page unavailable";
  detail.textContent = "Reload the website after installing. Browser-protected pages and sites without extension access cannot be changed.";
});
