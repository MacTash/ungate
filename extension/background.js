const validAdapterPattern = /^(?:\d{1,4} (?:AlphaLeak (?:stages|books?)|free sandbox providers?|Grok Bot collections?|HackLLM collections?|free AI plan links?|apps? and \d{1,4} tags?) opened from (?:data|content|links) already (?:loaded )?on this page\.|(?:AlphaLeak course|Sandbox directory|Grok Bot collection|UI Vault) is already unlocked on this page\.|(?:AlphaLeak books|HackLLM links|Free AI plan links) are already unlocked on this page\.)$/;

function sanitizeAdapterMessage(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "").trim().slice(0, 160);
  return validAdapterPattern.test(cleaned) ? cleaned : "";
}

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
