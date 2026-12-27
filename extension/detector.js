/* Shared by the isolated content script and browser fixtures. No page code runs here. */
(() => {
  "use strict";
  const contentSelector = [
    ".onp-sl-content", ".onp-sl-blur-area", ".gated-content", ".locked-content",
    ".gate-content", ".social-locker-content", "[data-social-content]",
    "[data-gated-content]", "[data-gate-content]"
  ].join(",");
  const actionPattern = /\b(?:follow|tweet|retweet|repost|share|unlock|get (?:free )?access|get resource|open (?:resource|guide|course|list))\b/i;
  const socialActionPattern = /\b(?:follow|tweet|retweet|repost|share|unlock(?: for free)?)\b/i;
  const seeds = [
    "input[placeholder]", "a[href]", "button", "[data-social-gate]", ".onp-sl",
    '[role="dialog"]', '[aria-modal="true"]',
    '[id*="gate" i]', '[class*="gate" i]', '[id*="locker" i]', '[class*="locker" i]'
  ].join(",");

  function socialURL(value, base) {
    try {
      const url = new URL(value, base);
      return /^https?:$/.test(url.protocol)
        && !url.username && !url.password && url.port === ""
        && /^(?:www\.)?(?:x\.com|twitter\.com)$/.test(url.hostname);
    } catch { return false; }
  }

  function classify(text, { social, actionable, locker = false }) {
    text = text.replace(/\s+/g, " ").trim();
    if (!text || text.length > 2600 || !social || !actionable) return null;
    if (/\b(?:checkout|credit card|password|sign in|log in|purchase|payment)\b/i.test(text)) return null;
    if (/\bfollow (?:these|the|our|this) (?:steps|instructions|guide|tutorial)\b/i.test(text)) return null;
    const explicit = /\b(?:follow|tweet|retweet|repost|share)\b.{0,100}\b(?:to unlock|to (?:read|access|view|download)|and (?:unlock|open)|opens? (?:here|right away|right after|immediately))\b/i.test(text)
      || /\b(?:unlock|access)\b.{0,80}\b(?:by|after)\b.{0,50}\b(?:following|sharing|tweeting)\b/i.test(text);
    const linkAndFollow = /\bpaste\b.{0,70}\blink\b/i.test(text)
      && /\b(?:post|tweet)\b/i.test(text) && /\bfollow\b/i.test(text)
      && /\b(?:access|unlock|resource|course|open)\b/i.test(text);
    const knownLocker = locker && /\b(?:unlock|locked|share|tweet|follow)\b/i.test(text);
    return explicit || linkAndFollow || knownLocker
      ? { kind: knownLocker ? "Social Locker" : linkAndFollow ? "Post link + follow" : "Social action gate" }
      : null;
  }

  function textOf(element) {
    const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const parts = [];
    let length = 0;
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement.closest("script,style,noscript,template")) continue;
      length += node.data.length + 1;
      if (length > 2600) return "";
      parts.push(node.data);
    }
    return parts.join(" ").replace(/\s+/g, " ").trim();
  }

  function evidence(element) {
    if (!element || element.matches("html,body,main,article,nav,header,footer,pre,code")) return null;
    if (element.closest("pre,code,[contenteditable=true]")) return null;
    if (element.querySelector(contentSelector)) return null;
    // Avoid hiding a page-level layout wrapper containing multiple separate sections.
    if (element.querySelectorAll("section").length >= 2 && !element.matches('[role="dialog"],[aria-modal="true"],[data-social-gate],.onp-sl')) return null;
    // Bound text reads so an ancestor containing an entire article cannot become a gate.
    const text = textOf(element);
    if (!text || element.querySelector('input[type="password"], input[autocomplete="cc-number"]')) return null;
    const controls = [...element.querySelectorAll("a[href],button,input")];
    const actionable = controls.some(node =>
      actionPattern.test(node.textContent)
      || /(?:x\.com|twitter\.com)\//i.test(node.getAttribute("placeholder") || "")
    );
    if (!actionable) return null;
    const social = controls.some(node =>
      (node.matches("a[href]") && socialURL(node.getAttribute("href"), element.baseURI)) ||
      /(?:x\.com|twitter\.com)\//i.test(node.getAttribute("placeholder") || "")
    ) || (/(?:\bon X\b|\bon Twitter\b)/i.test(text)
      && controls.some(node => socialActionPattern.test(node.textContent)));
    return classify(text, { social, actionable, locker: element.matches(".onp-sl") });
  }

  function findGates(root = document) {
    const found = new Map();
    for (const seed of root.querySelectorAll(seeds)) {
      if (seed.matches("a[href]") && !socialURL(seed.getAttribute("href"), seed.baseURI)) continue;
      if (seed.matches("input") && !/(?:x\.com|twitter\.com)\//i.test(seed.getAttribute("placeholder") || "")) continue;
      if (seed.matches("button") && !actionPattern.test(seed.textContent)) continue;
      let node = seed;
      for (let depth = 0; node && depth < 7; depth++, node = node.parentElement) {
        if (node.matches("body,html,main,article")) break;
        const result = evidence(node);
        if (result) { found.set(node, result); break; }
      }
    }
    // Prefer the containing gate, rather than hiding individual steps or buttons.
    return [...found].filter(([node]) => ![...found.keys()].some(other => other !== node && other.contains(node)))
      .map(([element, details]) => ({ element, ...details }));
  }

  function findContent(gate) {
    const targets = new Set();
    const add = node => {
      if (!(node instanceof Element) || node === gate || node.contains(gate) || gate.contains(node)) return;
      if (node.matches("html,body,script,style,template,input,button,a,form,iframe,object,embed,meta,link,base")) return;
      if (node.textContent.trim() || node.querySelector("img,video,iframe")) targets.add(node);
    };
    // Only explicit element IDs, never arbitrary selectors provided by a page.
    for (const attr of ["aria-controls", "data-target", "data-content"]) {
      const raw = gate.getAttribute(attr);
      if (raw && /^#?[\w-]+$/.test(raw)) add(gate.ownerDocument.getElementById(raw.replace(/^#/, "")));
    }
    const scope = gate.closest(".onp-sl-overlap,.social-locker,[data-social-locker]") || gate.parentElement;
    if (scope) for (const node of scope.querySelectorAll(contentSelector)) add(node);
    return [...targets];
  }

  globalThis.SocialGateDetector = { findGates, findContent, socialURL, classify };
})();
