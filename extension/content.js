(() => {
  "use strict";
  if (globalThis.__openKnowledgeStarted) return;
  globalThis.__openKnowledgeStarted = true;
  const { findGates, findContent } = globalThis.SocialGateDetector;
  const key = `disabled:${location.hostname.toLowerCase()}`;
  const changes = new Map();
  const gates = new Map();
  const closedDialogs = new Map();
  const revealed = new Set();
  let enabled = false;
  let ready = false;
  let timer;
  let lastReport = "";
  const isAdapterPage = location.protocol === "https:" && (
    (location.hostname === "miraqle.dev" && location.pathname.startsWith("/alphaleak/"))
    || location.hostname === "free-sandbox-directory.pages.dev"
    || location.hostname === "swyam-grok-unlocked.vercel.app"
    || /^(?:www\.)?unlockllms\.xyz$/.test(location.hostname)
    || (location.hostname === "uncensored-grokbot.web.app" && /^\/grokbot\/?$/.test(location.pathname))
    || (location.hostname === "agentchad.io" && /^\/pages\/never-pay\/?$/.test(location.pathname))
    || (/^(?:www\.)?freeuni\.tech$/.test(location.hostname) && location.pathname === "/")
    || location.hostname === "design.opusleak.com"
  );
  const adapterMarker = "data-open-knowledge-adapter";
  const observer = new MutationObserver(schedule);
  const observerOptions = {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ["class", "style", "hidden", "open", "inert", "aria-hidden", "href", "placeholder", "aria-label", "aria-controls", "data-target", "data-content"]
  };

  function remember(node) {
    if (!changes.has(node)) changes.set(node, { styles: new Map(), attrs: new Map() });
    return changes.get(node);
  }

  function style(node, property, value) {
    const saved = remember(node).styles;
    if (!saved.has(property)) saved.set(property, {
      value: node.style.getPropertyValue(property), priority: node.style.getPropertyPriority(property), applied: value
    });
    node.style.setProperty(property, value, "important");
  }

  function attribute(node, name, value) {
    const saved = remember(node).attrs;
    if (!saved.has(name)) saved.set(name, { value: node.getAttribute(name), applied: value });
    if (value === null) node.removeAttribute(name);
    else node.setAttribute(name, value);
  }

  function reveal(node) {
    const computed = getComputedStyle(node);
    if (!(node.hidden || node.inert || node.getAttribute("aria-hidden") === "true"
      || computed.display === "none" || computed.visibility === "hidden"
      || Number(computed.opacity) < 1 || computed.filter !== "none" || computed.pointerEvents === "none")) return;
    attribute(node, "hidden", null);
    attribute(node, "inert", null);
    if (node.getAttribute("aria-hidden") === "true") attribute(node, "aria-hidden", null);
    if (computed.display === "none") style(node, "display", "block");
    style(node, "visibility", "visible");
    style(node, "opacity", "1");
    style(node, "filter", "none");
    style(node, "pointer-events", "auto");
    revealed.add(node);
  }

  function adapterMessage() {
    if (!isAdapterPage || !enabled) return "";
    return sanitizeAdapterMessage(document.documentElement?.getAttribute(adapterMarker));
  }

  function status() {
    const active = [...gates].filter(([node]) => node.isConnected);
    return {
      enabled, ready,
      gates: active.length,
      revealed: [...revealed].filter(node => node.isConnected).length,
      adapter: adapterMessage(),
      types: [...new Set(active.map(([, kind]) => kind))]
    };
  }

  function report() {
    const state = status();
    const serialized = JSON.stringify(state);
    if (serialized === lastReport) return;
    lastReport = serialized;
    chrome.runtime.sendMessage({ type: "gate-status", ...state }).catch(() => {});
  }

  function hasOpenModal() {
    for (const modal of document.querySelectorAll('dialog[open], [aria-modal="true"]:not([aria-hidden="true"])')) {
      const hiddenAncestor = modal.closest('[hidden], [aria-hidden="true"]');
      if (hiddenAncestor && hiddenAncestor !== document.body) continue;
      const computed = getComputedStyle(modal);
      if (computed.display === "none" || computed.visibility === "hidden") continue;
      if (modal.getClientRects().length > 0) return true;
    }
    return false;
  }

  function scan() {
    clearTimeout(timer);
    timer = undefined;
    if (!enabled || !document.body) return;
    observer.disconnect();
    try {
      // When a site adapter owns the page, undo any premature generic edits so
      // multi-step cards that contain the unlocked content stay visible.
      if (adapterMessage()) {
        if (changes.size || gates.size || revealed.size) restore(true);
        report();
        return;
      }
      for (const node of changes.keys()) if (!node.isConnected) changes.delete(node);
      for (const node of revealed) if (!node.isConnected) revealed.delete(node);
      const detected = findGates().filter(({ element }) =>
        !(element instanceof HTMLDialogElement) || element.open || closedDialogs.has(element));
      // A single-page app may reuse a former gate for ordinary content.
      // Undo old edits before applying the newly recognized set.
      if ([...gates.keys()].some(element => !detected.some(gate => gate.element === element))) restore(true, detected);
      for (const { element, kind, targetId } of detected) {
        const targets = findContent(element, targetId);
        const floating = ["fixed", "absolute"].includes(getComputedStyle(element).position)
          || element.getAttribute("aria-modal") === "true";
        for (const target of targets) reveal(target);
        // A native modal still makes the document inert when hidden with CSS.
        if (element instanceof HTMLDialogElement && element.open) {
          closedDialogs.set(element, element.matches(":modal"));
          element.close();
        }
        style(element, "display", "none");
        attribute(element, "aria-hidden", "true");
        gates.set(element, kind);
        // Restore scrolling, visibility, and interactivity only for a positively identified floating social gate.
        if (floating && !hasOpenModal()) {
          for (const node of [document.documentElement, document.body]) {
            const computed = getComputedStyle(node);
            if (["hidden", "clip"].includes(computed.overflowY)) style(node, "overflow-y", "auto");
            if (computed.visibility === "hidden") {
              style(node, "visibility", "visible");
              if (node === document.body) revealed.add(node);
            }
            if (computed.pointerEvents === "none") style(node, "pointer-events", "auto");
            if (node.inert) {
              attribute(node, "inert", null);
              if (node === document.body) revealed.add(node);
            }
            if (node.getAttribute("aria-hidden") === "true") attribute(node, "aria-hidden", null);
          }
        }
      }
      report();
    } finally { if (enabled) observer.observe(document, observerOptions); }
  }

  function schedule() {
    // Coalesce mutations without letting a busy page postpone processing indefinitely.
    if (enabled && timer === undefined) timer = setTimeout(scan, 80);
  }

  function restore(skipReport = false, remaining = null) {
    observer.disconnect();
    clearTimeout(timer);
    timer = undefined;
    for (const [node, saved] of changes) {
      for (const [name, original] of saved.styles) {
        // Preserve unrelated changes the website made after our edit.
        if (node.style.getPropertyValue(name) !== original.applied || node.style.getPropertyPriority(name) !== "important") continue;
        if (original.value) node.style.setProperty(name, original.value, original.priority);
        else node.style.removeProperty(name);
      }
      for (const [name, original] of saved.attrs) {
        if (node.getAttribute(name) !== original.applied) continue;
        if (original.value === null) node.removeAttribute(name);
        else node.setAttribute(name, original.value);
      }
    }
    for (const [dialog, wasModal] of closedDialogs) {
      if (remaining?.some(gate => gate.element === dialog)) continue;
      closedDialogs.delete(dialog);
      if (!remaining && dialog.isConnected && !dialog.open) {
        if (wasModal) dialog.showModal();
        else dialog.show();
      }
    }
    changes.clear(); gates.clear(); revealed.clear();
    if (!skipReport) report();
  }

  function configure(disabled) {
    ready = true;
    enabled = !disabled;
    if (isAdapterPage) document.dispatchEvent(new Event(`open-knowledge:adapter-${enabled ? "enable" : "disable"}`));
    if (enabled) { observer.observe(document, observerOptions); scan(); report(); }
    else restore();
  }

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id) return;
    if (!message || typeof message !== "object" || Array.isArray(message)) return;
    if (message.type === "get-status") respond(status());
    if (message.type === "rescan") { scan(); respond(status()); }
  });
  let settingChanged = false;
  chrome.storage.onChanged.addListener((updates, area) => {
    if (area === "local" && key in updates) { settingChanged = true; configure(updates[key].newValue === true); }
  });
  chrome.storage.local.get(key).then(settings => {
    if (!settingChanged) configure(settings[key] === true);
  }).catch(() => configure(true));
  document.addEventListener("DOMContentLoaded", schedule, { once: true });
  window.addEventListener("pageshow", schedule);
  document.addEventListener("open-knowledge:adapter-updated", () => {
    if (enabled) scan();
    else report();
  });
})();
