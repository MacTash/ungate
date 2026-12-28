importScripts("messages.js");

chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id !== chrome.runtime.id) return;
  if (!message || typeof message !== "object" || Array.isArray(message)) return;
  if (message.type !== "gate-status" || !Number.isInteger(sender.tab?.id) || sender.tab.id < 0 || sender.frameId !== 0) return;
  const tabId = sender.tab.id;
  const enabled = message.enabled === true;
  const count = Number.isSafeInteger(message.gates) ? Math.max(0, Math.min(message.gates, 99)) : 0;
  const adapter = sanitizeAdapterMessage(message.adapter);
  const text = !enabled ? "" : adapter ? (count ? String(count) : "✓") : count ? String(count) : "";
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#147d64" }).catch(() => {});
});
