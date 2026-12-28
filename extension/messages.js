const validAdapterPattern = /^(?:\d{1,4} (?:AlphaLeak (?:stages|books?)|FreeUni resources?|free sandbox providers?|Grok Bot collections?|HackLLM collections?|free AI plan links?|apps? and \d{1,4} tags?) opened from (?:data|content|links) already (?:loaded )?on this page\.|(?:FreeUni|AlphaLeak course|Sandbox directory|Grok Bot collection|UI Vault) is already unlocked on this page\.|(?:AlphaLeak books|HackLLM links|Free AI plan links) are already unlocked on this page\.)$/;

function sanitizeAdapterMessage(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "").trim().slice(0, 160);
  return validAdapterPattern.test(cleaned) ? cleaned : "";
}
