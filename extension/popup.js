const host = document.getElementById("host");
const toggle = document.getElementById("enabled");
const rescan = document.getElementById("rescan");
const headline = document.getElementById("headline");
const detail = document.getElementById("detail");
const types = document.getElementById("types");
const error = document.getElementById("error");
let tab;
let key;

function render(state) {
  toggle.checked = state.enabled;
  rescan.disabled = !state.enabled;
  const adapterActive = state.enabled && Boolean(state.adapter);
  const alreadyOpen = adapterActive && /\balready unlocked\b/i.test(state.adapter);
  types.textContent = state.types.join(" · ") || (adapterActive ? "Built-in site rule" : "");
  headline.textContent = !state.enabled ? "Paused on this site"
    : alreadyOpen ? "Already unlocked"
      : adapterActive ? "Gate opened"
        : state.gates ? `${state.gates} gate${state.gates === 1 ? "" : "s"} removed`
          : "No recognized gate";
  detail.textContent = !state.enabled ? "Page changes have been restored."
    : adapterActive ? state.adapter
      : state.revealed ? `${state.revealed} content section${state.revealed === 1 ? "" : "s"} revealed on this page.`
        : state.gates ? "Prompt hidden. No hidden content was revealed. Content may be held on the server or use an unsupported layout."
          : "Watching for supported follow-and-link prompts. Unfamiliar gates may need a new rule.";
}

async function refresh(type = "get-status") {
  const state = await chrome.tabs.sendMessage(tab.id, { type });
  render(state);
}

async function initialize() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = new URL(tab.url);
  host.textContent = url.hostname || "Browser page";
  if (!/^https?:$/.test(url.protocol) || /(^|\.)(x\.com|twitter\.com)$/.test(url.hostname)) {
    headline.textContent = "Inactive on this page";
    detail.textContent = "Runs on ordinary websites. Browser pages and X/Twitter itself are excluded.";
    return;
  }
  key = `disabled:${url.hostname}`;
  await refresh();
  toggle.disabled = false;
}

toggle.addEventListener("change", async () => {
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
rescan.addEventListener("click", () => refresh("rescan").catch(() => { error.textContent = "Reload the page to reconnect the extension."; }));
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === "gate-status" && sender.tab?.id === tab?.id && sender.frameId === 0) render(message);
});
initialize().catch(() => {
  headline.textContent = "Page unavailable";
  detail.textContent = "Reload the website after installing. Browser-protected pages and sites without extension access cannot be changed.";
});
