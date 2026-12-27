/* Site adapters for public client-side social gates inspected on 2026-12-27.
 * Runs in MAIN to use each page's existing DOM or renderer. No storage writes,
 * social clicks, form submission, network calls, or unlock endpoints.
 */
(() => {
  "use strict";
  if (globalThis.__openKnowledgeAdaptersStarted) return;
  globalThis.__openKnowledgeAdaptersStarted = true;

  const marker = "data-open-knowledge-adapter";
  const updatedEvent = "open-knowledge:adapter-updated";
  let requested = false;
  let applied = false;
  let domReady = document.readyState === "complete";
  let activeAdapter = null;
  let savedState = null;

  function safeHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch { return false; }
  }

  function saveInlineStyle(node, property) {
    return {
      value: node.style.getPropertyValue(property),
      priority: node.style.getPropertyPriority(property)
    };
  }

  function restoreInlineStyle(node, property, original) {
    if (original.value) node.style.setProperty(property, original.value, original.priority);
    else node.style.removeProperty(property);
  }

  const adapters = [
    {
      match: () => location.hostname === "miraqle.dev" && location.pathname === "/alphaleak/",
      isOpen: () => typeof st === "object" && st !== null && st.open === true,
      ready: () => typeof CFG !== "undefined" && CFG.key === "alphaleak:open"
        && typeof st === "object" && st !== null && typeof st.open === "boolean"
        && typeof render === "function" && typeof openState === "function"
        && Array.isArray(window.S) && window.S.length === 10
        && !!document.querySelector("#gate #url") && !!document.getElementById("st"),
      enable() {
        if (st.open) return { noop: true, message: "AlphaLeak course is already unlocked on this page." };
        const originalOpen = st.open;
        st.open = true;
        render();
        openState();
        return {
          noop: false,
          open: originalOpen,
          message: `${window.S.length} AlphaLeak stages opened from data already loaded on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        st.open = saved.open;
        render();
        openState();
      }
    },
    {
      match: () => location.hostname === "miraqle.dev" && /^\/alphaleak\/books\/?$/.test(location.pathname),
      isOpen: () => typeof st === "object" && st !== null && st.open === true && document.body.classList.contains("unl"),
      ready: () => typeof CFG !== "undefined" && CFG.key === "alphaleak:open"
        && typeof st === "object" && st !== null && typeof st.open === "boolean"
        && typeof draw === "function" && typeof B !== "undefined" && Array.isArray(B) && B.length > 0
        && !!document.querySelector("#gate #url") && !!document.getElementById("grid"),
      enable() {
        if (st.open) return { noop: true, message: "AlphaLeak books are already unlocked on this page." };
        const original = {
          noop: false,
          open: st.open,
          unl: document.body.classList.contains("unl")
        };
        st.open = true;
        draw();
        document.body.classList.add("unl");
        return {
          ...original,
          message: `${B.length} AlphaLeak book${B.length === 1 ? "" : "s"} opened from data already loaded on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        st.open = saved.open;
        draw();
        document.body.classList.toggle("unl", saved.unl);
      }
    },
    {
      match: () => location.hostname === "free-sandbox-directory.pages.dev",
      isOpen: () => document.documentElement.classList.contains("is-unlocked") && !document.getElementById("directory")?.hidden,
      ready: () => !!document.getElementById("gate")
        && !!document.getElementById("directory")
        && !!document.getElementById("post-link")
        && !!document.getElementById("unlock-btn")
        && document.querySelectorAll("#directory #ledger .row").length > 0,
      enable() {
        const gate = document.getElementById("gate");
        const directory = document.getElementById("directory");
        const count = document.querySelectorAll("#directory #ledger .row").length;
        const already = document.documentElement.classList.contains("is-unlocked")
          && gate.hidden && !directory.hidden;
        if (already) return { noop: true, message: "Sandbox directory is already unlocked on this page." };
        const original = {
          noop: false,
          unlockedClass: document.documentElement.classList.contains("is-unlocked"),
          gateHidden: gate.hidden,
          dirHidden: directory.hidden
        };
        document.documentElement.classList.add("is-unlocked");
        gate.hidden = true;
        directory.hidden = false;
        return {
          ...original,
          message: `${count} free sandbox provider${count === 1 ? "" : "s"} opened from data already loaded on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        document.documentElement.classList.toggle("is-unlocked", saved.unlockedClass);
        const gate = document.getElementById("gate");
        const directory = document.getElementById("directory");
        if (gate) gate.hidden = saved.gateHidden;
        if (directory) directory.hidden = saved.dirHidden;
      }
    },
    {
      match: () => location.hostname === "swyam-grok-unlocked.vercel.app",
      isOpen: () => typeof state === "object" && state !== null && state.step === 3,
      ready: () => typeof state === "object" && state !== null
        && typeof state.step === "number" && typeof state.tab === "number"
        && typeof render === "function" && typeof resources === "function"
        && typeof prompts !== "undefined" && Array.isArray(prompts)
        && typeof names !== "undefined" && Array.isArray(names)
        && !!document.querySelector("aside"),
      enable() {
        if (state.step === 3) {
          return { noop: true, message: "Grok Bot collection is already unlocked on this page." };
        }
        const original = {
          noop: false,
          step: state.step,
          tab: state.tab,
          picked: state.picked
        };
        state.step = 3;
        state.tab = 0;
        render();
        return {
          ...original,
          message: `${names.length} Grok Bot collection${names.length === 1 ? "" : "s"} opened from content already loaded on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        state.step = saved.step;
        state.tab = saved.tab;
        state.picked = saved.picked;
        render();
      }
    },
    {
      match: () => /^(?:www\.)?unlockllms\.xyz$/.test(location.hostname),
      isOpen: () => !document.getElementById("links")?.hidden,
      ready: () => !!document.getElementById("link")
        && !!document.getElementById("follow")
        && !!document.getElementById("links")
        && !!document.getElementById("step")
        && !!document.getElementById("done")
        && !!document.getElementById("back")
        && document.querySelectorAll('#links a[href^="https://www.hackllm.biz/"]').length >= 1,
      enable() {
        const link = document.getElementById("link");
        const follow = document.getElementById("follow");
        const links = document.getElementById("links");
        const step = document.getElementById("step");
        const done = document.getElementById("done");
        const back = document.getElementById("back");
        const bars = [...document.querySelectorAll(".bars i")];
        const count = links.querySelectorAll('a[href^="https://www.hackllm.biz/"]').length;
        if (!links.hidden) {
          return { noop: true, message: "HackLLM links are already unlocked on this page." };
        }
        const original = {
          noop: false,
          linkHidden: link.hidden,
          followHidden: follow.hidden,
          linksHidden: links.hidden,
          stepText: step.textContent,
          doneText: done.textContent,
          backHidden: back.hidden,
          barClasses: bars.map(el => el.className)
        };
        link.hidden = true;
        follow.hidden = true;
        links.hidden = false;
        // flow.js keeps its closure `page` at 1, so hide Back to avoid blanking all panels.
        back.hidden = true;
        step.textContent = "Step 3 of 3";
        done.textContent = "3 of 3 done";
        for (const el of bars) el.className = "filled";
        return {
          ...original,
          message: `${count} HackLLM collection${count === 1 ? "" : "s"} opened from links already on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        const link = document.getElementById("link");
        const follow = document.getElementById("follow");
        const links = document.getElementById("links");
        const step = document.getElementById("step");
        const done = document.getElementById("done");
        const back = document.getElementById("back");
        const bars = [...document.querySelectorAll(".bars i")];
        if (link) link.hidden = saved.linkHidden;
        if (follow) follow.hidden = saved.followHidden;
        if (links) links.hidden = saved.linksHidden;
        if (back) back.hidden = saved.backHidden;
        if (step) step.textContent = saved.stepText;
        if (done) done.textContent = saved.doneText;
        bars.forEach((el, index) => {
          if (index < saved.barClasses.length) el.className = saved.barClasses[index];
        });
      }
    },
    {
      match: () => location.hostname === "uncensored-grokbot.web.app" && /^\/grokbot\/?$/.test(location.pathname),
      isOpen: () => typeof st === "number" && st >= 4,
      ready: () => typeof K === "string" && K === "ub2"
        && typeof st === "number" && typeof draw === "function"
        && !!document.getElementById("kit") && !!document.getElementById("un")
        && !!document.getElementById("g1") && !!document.getElementById("g2")
        && !!document.getElementById("gi") && !!document.getElementById("gd"),
      enable() {
        const count = document.querySelectorAll('#kit [role="tab"]').length || 4;
        if (st >= 4) {
          return { noop: true, message: "Grok Bot collection is already unlocked on this page." };
        }
        const original = { noop: false, st };
        st = 4;
        draw();
        if (typeof bar === "function") bar();
        return {
          ...original,
          message: `${count} Grok Bot collection${count === 1 ? "" : "s"} opened from content already loaded on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        st = saved.st;
        draw();
        if (typeof bar === "function") bar();
      }
    },
    {
      match: () => location.hostname === "agentchad.io" && /^\/pages\/never-pay\/?$/.test(location.pathname),
      isOpen: () => !!document.getElementById("s3")?.classList.contains("on"),
      ready: () => !!document.getElementById("s1")
        && !!document.getElementById("s2")
        && !!document.getElementById("s3")
        && !!document.querySelector(".card .tabs")
        && !!document.getElementById("lock")
        && !!document.getElementById("lede")
        && document.querySelectorAll("#s3 a.pick[data-go]").length >= 1,
      enable() {
        const s1 = document.getElementById("s1");
        const s2 = document.getElementById("s2");
        const s3 = document.getElementById("s3");
        const tabs = document.querySelector(".card .tabs");
        const lock = document.getElementById("lock");
        const lede = document.getElementById("lede");
        const picks = [...document.querySelectorAll("#s3 a.pick[data-go]")];
        if (s3.classList.contains("on")) {
          return { noop: true, message: "Free AI plan links are already unlocked on this page." };
        }
        const replacements = [];
        let validLinks = 0;
        for (const originalPick of picks) {
          const target = originalPick.dataset.go;
          if (!safeHttpUrl(target)) continue;
          // The page script keeps S block-scoped and blocks clicks via preventDefault().
          // Clone only these static offer anchors so original links work without faking S.
          const clone = originalPick.cloneNode(true);
          clone.href = target;
          originalPick.replaceWith(clone);
          replacements.push({ original: originalPick, clone });
          validLinks += 1;
        }
        if (!validLinks) return null;
        const original = {
          noop: false,
          s1On: s1.classList.contains("on"),
          s2On: s2.classList.contains("on"),
          s3On: s3.classList.contains("on"),
          tabsHidden: tabs.hidden,
          tabsDisplay: saveInlineStyle(tabs, "display"),
          lockHidden: lock.hidden,
          ledeText: lede.textContent,
          replacements
        };
        s1.classList.remove("on");
        s2.classList.remove("on");
        s3.classList.add("on");
        tabs.hidden = true;
        tabs.style.setProperty("display", "none", "important");
        lock.hidden = true;
        lede.textContent = "Unlocked. Pick the free plans you want.";
        return {
          ...original,
          message: `${validLinks} free AI plan link${validLinks === 1 ? "" : "s"} opened from data already on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        for (const { original, clone } of saved.replacements) {
          if (clone.isConnected) clone.replaceWith(original);
        }
        const s1 = document.getElementById("s1");
        const s2 = document.getElementById("s2");
        const s3 = document.getElementById("s3");
        const tabs = document.querySelector(".card .tabs");
        const lock = document.getElementById("lock");
        const lede = document.getElementById("lede");
        if (s1) s1.classList.toggle("on", saved.s1On);
        if (s2) s2.classList.toggle("on", saved.s2On);
        if (s3) s3.classList.toggle("on", saved.s3On);
        if (tabs) {
          tabs.hidden = saved.tabsHidden;
          restoreInlineStyle(tabs, "display", saved.tabsDisplay);
        }
        if (lock) lock.hidden = saved.lockHidden;
        if (lede) lede.textContent = saved.ledeText;
      }
    }
  ];

  function apply() {
    try {
      if (!requested) {
        if (!applied) return;
        if (activeAdapter && savedState) activeAdapter.disable(savedState);
        activeAdapter = null;
        savedState = null;
        document.documentElement.removeAttribute(marker);
        applied = false;
        document.dispatchEvent(new Event(updatedEvent));
        return;
      }
      // Wait for DOMContentLoaded so defer scripts finish initializing before snapshotting state.
      if (!domReady) return;
      if (applied) {
        if (activeAdapter && activeAdapter.isOpen && !activeAdapter.isOpen() && activeAdapter.ready()) {
          const result = activeAdapter.enable();
          if (result && result.message) {
            if (savedState?.noop) savedState = result;
            document.documentElement.setAttribute(marker, result.message.slice(0, 160));
            document.dispatchEvent(new Event(updatedEvent));
          }
        }
        return;
      }
      const adapter = adapters.find(item => item.match() && item.ready());
      if (!adapter) return;
      const result = adapter.enable();
      if (!result || !result.message) return;
      activeAdapter = adapter;
      savedState = result;
      document.documentElement.setAttribute(marker, result.message.slice(0, 160));
      applied = true;
      document.dispatchEvent(new Event(updatedEvent));
    } catch {
      // A changed site implementation must not break the page.
    }
  }

  function onReady() {
    domReady = true;
    apply();
  }

  document.addEventListener("open-knowledge:adapter-enable", () => { requested = true; apply(); });
  document.addEventListener("open-knowledge:adapter-disable", () => { requested = false; apply(); });
  document.addEventListener("DOMContentLoaded", onReady, { once: true });
  window.addEventListener("load", onReady, { once: true });
  window.addEventListener("pageshow", apply);
})();
