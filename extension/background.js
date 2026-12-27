chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type !== "gate-status" || sender.tab?.id === undefined || sender.frameId !== 0) return;
  const tabId = sender.tab.id;
  const count = Number.isSafeInteger(message.gates) ? Math.max(0, message.gates) : 0;
  const text = !message.enabled ? "" : message.adapter ? (count ? String(Math.min(count, 99)) : "✓") : count ? String(Math.min(count, 99)) : "";
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#147d64" }).catch(() => {});
});
