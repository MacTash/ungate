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
    "input[placeholder]", "input[aria-label]", "input[type=url]", "input[inputmode=url]", "textarea[placeholder]",
    "a[href]", "button", "[data-social-gate]", ".onp-sl", "dialog",
    '[role="dialog"]', '[aria-modal="true"]',
    '[id*="gate" i]', '[class*="gate" i]', '[id*="locker" i]', '[class*="locker" i]'
  ].join(",");
  const postField = 'input:not([type]),input[type="text"],input[type="url"],textarea';
  const postHost = /(?:^|[\s(/])(?:(?:www|mobile)\.)?(?:x|twitter)\.com\//i;
  const modal = 'dialog,[role="dialog"],[aria-modal="true"]';
  const accessAction = /^(?:unlock\b|get (?:free )?access\b|open(?: (?:it|now|(?:(?:the|my|your) )?(?:course|guide|resource|site|plan|list)))?$|continue$|verify(?: link)?$|access\b)/i;
  const gateContainer = modal + ',[data-social-gate],.gate,.overlay,.modal,#gate,[id$="-gate" i]';
  const sensitive = /\b(?:checkout|credit card|password|sign in|log in|purchase|payment)\b/i;

  // Recognize adjacent, literal hide/show pairs in inline JS. Never execute
  // the source or accept selectors, URLs or code supplied by the page.
  function readTransitions(doc) {
    const pairs = new Map();
    const lookup = /document\.(?:getElementById\(\s*["']([\w-]+)["']\s*\)|querySelector\(\s*["']#([\w-]+)["']\s*\))/;
    const effect = /hidden\s*=\s*(?:true|false)\b|style\.display\s*=\s*["'](?:none|block|flex|grid|)["']|classList\.(?:add|remove)\(\s*["'](?:hidden|locked|blurred)["']\s*\)|close\(\s*\)/;
    const change = new RegExp(lookup.source + "\\s*\\.\\s*(" + effect.source + ")", "g");
    let budget = 300000;
    for (const script of doc.scripts) {
      if (script.src || (script.type && !/^(?:module|(?:application|text)\/javascript)$/i.test(script.type))) continue;
      if (script.firstChild?.length > budget) continue;
      const source = script.textContent;
      if (source.length > budget) continue;
      budget -= source.length;
      let last;
      for (const match of source.matchAll(change)) {
        const hides = /^(?:hidden\s*=\s*true|style\.display\s*=\s*["']none|classList\.add|close)/.test(match[3]);
        const id = match[1] || match[2];
        if (last && last.hides !== hides && match.index - last.end < 100
          && /^[\s;,]*$/.test(source.slice(last.end, match.index))) {
          pairs.set(hides ? id : last.id, hides ? last.id : id);
        }
        last = { id, hides, end: match.index + match[0].length };
      }
      if (!budget) break;
    }
    return pairs;
  }

  function postLinkGate(element, text, controls, transitions) {
    const fields = controls.filter(node => node.matches(postField));
    if (fields.length !== 1 || element.querySelector('input[type="email"],input[type="file"],input[type="tel"]')) return null;
    const field = fields[0];
    const hint = [field.placeholder, field.getAttribute("aria-label"), field.getAttribute("pattern")].join(" ");
    const request = text + " " + hint;
    if (!postHost.test(hint) && !/\b(?:X|Twitter) (?:post|link|URL)\b|\btweet (?:link|URL)\b/i.test(request)) return null;
    if (!/\/status(?:es)?\/|\b(?:post|tweet)\b/i.test(request) && !/\bX (?:link|URL)\b/i.test(request)) return null;
    if (/\b(?:downloader|embed|summari[sz]e|analy[sz]e|preview|bookmark|convert|report abuse)\b/i.test(request)) return null;
    const action = controls.some(node => node.matches('button,[role="button"],input[type="submit"]')
      && accessAction.test((node.getAttribute("aria-label") || node.textContent || node.getAttribute("value") || "").trim()));
    if (!action) return null;
    const referral = /\b(?:brought you here|you came from|sent you here|any (?:X )?post works)\b/i.test(text);
    const explicit = /\b(?:unlock|locked|(?:get|gain|grant) (?:free )?access|to (?:access|continue|enter|reveal))\b/i.test(request);
    const wall = element.matches(gateContainer) && (
      /\b(?:paste|enter|insert|provide)\b.{0,64}\b(?:link|URL)\b/i.test(request)
      || (element.id && transitions().has(element.id))
    );
    if (!explicit && !referral && !wall) return null;
    if (!/\b(?:paste|enter|insert|provide|submit|verify|link|URL)\b/i.test(request) && !postHost.test(hint)) return null;
    return { kind: "X post link" };
  }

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
    if (sensitive.test(text)) return null;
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

  function evidence(element, transitions) {
    if (!element || element.matches("html,body,main,article,nav,header,footer,pre,code")) return null;
    if (element.closest("pre,code,[contenteditable=true]")) return null;
    if (element.querySelector(contentSelector)) return null;
    // Avoid hiding a page-level layout wrapper containing multiple separate sections.
    if (element.querySelectorAll("section").length >= 2 && !element.matches('[role="dialog"],[aria-modal="true"],[data-social-gate],.onp-sl')) return null;
    // Bound text reads so an ancestor containing an entire article cannot become a gate.
    const text = textOf(element);
    if (!text || element.querySelector('input[type="password"], input[autocomplete="cc-number"]')) return null;
    if (sensitive.test(text)) return null;
    const controls = [...element.querySelectorAll('a[href],button,input,textarea,[role="button"]')];
    const actionable = controls.some(node =>
      actionPattern.test(node.textContent)
      || postHost.test(node.getAttribute("placeholder") || "")
    );
    const social = controls.some(node =>
      (node.matches("a[href]") && socialURL(node.getAttribute("href"), element.baseURI)) ||
      postHost.test(node.getAttribute("placeholder") || "")
    ) || (/(?:\bon X\b|\bon Twitter\b)/i.test(text)
      && controls.some(node => socialActionPattern.test(node.textContent)));
    return classify(text, { social, actionable, locker: element.matches(".onp-sl") })
      || postLinkGate(element, text, controls, transitions);
  }

  function findGates(root = document) {
    const found = new Map();
    const checked = new Map();
    let pairs;
    const transitions = () => pairs ??= readTransitions(root.ownerDocument || root);
    function inspect(node) {
      if (!checked.has(node)) checked.set(node, evidence(node, transitions));
      return checked.get(node);
    }
    for (const seed of root.querySelectorAll(seeds)) {
      if (seed.matches("a[href]") && !socialURL(seed.getAttribute("href"), seed.baseURI)) continue;
      if (seed.matches("input,textarea") && !seed.matches('[type=url],[inputmode=url]')
        && !/post|tweet|twitter|x\.com|\bX\b/i.test(seed.placeholder + " " + seed.getAttribute("aria-label"))) continue;
      if (seed.matches("button") && !actionPattern.test(seed.textContent)) continue;
      let node = seed;
      for (let depth = 0; node && depth < 7; depth++, node = node.parentElement) {
        if (node.matches("body,html,main,article")) break;
        const result = inspect(node);
        if (result) {
          const dialog = node.closest(modal);
          const container = dialog || node.closest(gateContainer);
          if (dialog && !inspect(dialog)) break;
          const gate = container && inspect(container) ? container : node;
          const targetId = (gate.id && transitions().get(gate.id)) || (node.id && transitions().get(node.id));
          if (!found.has(gate) || targetId) found.set(gate, { ...inspect(gate), targetId });
          break;
        }
      }
    }
    // Prefer the containing gate, rather than hiding individual steps or buttons.
    return [...found].filter(([node]) => ![...found.keys()].some(other => other !== node && other.contains(node)))
      .map(([element, details]) => ({ element, ...details }));
  }

  function findContent(gate, targetId) {
    const targets = new Set();
    const add = node => {
      if (!(node instanceof Element) || node === gate || node.contains(gate) || gate.contains(node)) return;
      if (node.matches("html,body,script,style,template,input,button,a,form,iframe,object,embed,meta,link,base")) return;
      if (node.textContent.trim() || node.querySelector("img,video,iframe")) targets.add(node);
    };
    if (targetId) {
      const target = gate.ownerDocument.getElementById(targetId);
      if (target?.matches("article,section,main,div,ul,ol") && !target.querySelector("form,input,dialog")) add(target);
    }
    // Only explicit element IDs, never arbitrary selectors provided by a page.
    for (const attr of ["aria-controls", "data-target", "data-content"]) {
      const raw = gate.getAttribute(attr);
      if (raw && /^#?[\w-]+$/.test(raw)) add(gate.ownerDocument.getElementById(raw.replace(/^#/, "")));
    }
    if (targetId && targets.size) return [...targets];
    const scope = gate.closest(".onp-sl-overlap,.social-locker,[data-social-locker]") || gate.parentElement;
    if (scope) for (const node of scope.querySelectorAll(contentSelector)) add(node);
    return [...targets];
  }

  globalThis.SocialGateDetector = { findGates, findContent, socialURL, classify };
})();
