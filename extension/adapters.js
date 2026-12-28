/* Site adapters for public client-side social gates.
 * Runs in MAIN to use each page's existing DOM or renderer. No storage writes,
 * social clicks, form submission, network calls, or unlock endpoints.
 */
(() => {
  "use strict";
  const guardKey = "__openKnowledgeAdaptersStarted";
  if (globalThis[guardKey]) return;
  try {
    Object.defineProperty(globalThis, guardKey, { value: true, configurable: false, writable: false });
  } catch {
    globalThis[guardKey] = true;
  }

  const marker = "data-open-knowledge-adapter";
  const updatedEvent = "open-knowledge:adapter-updated";
  // Snapshot built-ins at document_start before page scripts can monkey-patch them.
  const NativeURL = globalThis.URL;
  const nativeJsonParse = globalThis.JSON.parse;
  const nativeAtob = globalThis.atob.bind(globalThis);
  const NativeTextDecoder = globalThis.TextDecoder;
  const nativeUint8From = globalThis.Uint8Array.from.bind(globalThis.Uint8Array);
  const nativeHasOwn = globalThis.Object.prototype.hasOwnProperty;
  const nativeObjKeys = globalThis.Object.keys;
  const nativeIsArray = globalThis.Array.isArray;
  const nativeSetAttribute = globalThis.Element.prototype.setAttribute;
  const nativeRemoveAttribute = globalThis.Element.prototype.removeAttribute;
  const nativeDispatchEvent = globalThis.EventTarget.prototype.dispatchEvent;
  const NativeEvent = globalThis.Event;
  const NativeMutationObserver = globalThis.MutationObserver;
  const maxPayloadBase64Length = 250000;
  const maxPayloadEntries = 2000;
  const maxTagEntries = 500;
  const maxPromptLength = 5000;
  let requested = false;
  let applied = false;
  let domReady = document.readyState === "complete";
  let activeAdapter = null;
  let savedState = null;

  function safeHttpUrl(value) {
    if (typeof value !== "string" || value.length > 2048) return false;
    try {
      const url = new NativeURL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch { return false; }
  }

  function setMarker(value) {
    nativeSetAttribute.call(document.documentElement, marker, String(value).slice(0, 160));
  }

  function clearMarker() {
    nativeRemoveAttribute.call(document.documentElement, marker);
  }

  function emitUpdated() {
    nativeDispatchEvent.call(document, new NativeEvent(updatedEvent));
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
      match: () => /^(?:www\.)?freeuni\.tech$/.test(location.hostname) && location.pathname === "/",
      ready: () => typeof K !== "undefined" && K === "freeuni2"
        && typeof ok === "function" && typeof ui === "function" && typeof start === "function"
        && typeof uni === "function" && typeof tick === "function" && typeof open_ === "function"
        && nativeIsArray(EV) && EV.length > 0 && nativeIsArray(COURSES) && nativeIsArray(UNIS)
        && !!document.querySelector("dialog#ga #gb") && !!document.querySelector("#ug [data-u]")
        && !!document.querySelector("#plan #mk"),
      enable() {
        if (ok()) return { noop: true, message: "FreeUni is already unlocked on this page." };
        // FreeUni saves the gate step alongside subject and progress. Keep that
        // step untouched, even when the user saves a new progress checkmark.
        function handleClick(event) {
          if (!event.isTrusted || event.defaultPrevented || ok()) return;
          const button = event.target.closest?.("button");
          if (!button || button.disabled) return;
          const { u, k, g, e } = button.dataset;
          const resource = e !== undefined ? EV[e] : COURSES[g ?? k];
          if (button.matches("#mk, header .op")) {
            start();
          } else if (u && UNIS.some(row => row[0] === u)) {
            if (!button.closest("#sl") || ex !== u) uni(u);
          } else if (k !== undefined && resource && String(resource.i) === k) {
            tick(resource);
          } else if ((e !== undefined || g !== undefined) && resource && safeHttpUrl(resource.h)) {
            open_(resource);
          } else return;
          // Skip the document's second handler that would open the link dialog.
          event.stopImmediatePropagation();
        }
        const gateDialog = document.querySelector("dialog#ga");
        if (gateDialog.open) gateDialog.close();
        for (const button of document.querySelectorAll("header button.op")) button.textContent = "Build my 4 years";
        document.addEventListener("click", handleClick, true);
        return {
          handleClick,
          message: `${EV.length} FreeUni resources opened from data already loaded on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        document.removeEventListener("click", saved.handleClick, true);
        ui();
      }
    },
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
          clone.rel = "noopener noreferrer";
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
    },
    {
      match: () => location.hostname === "design.opusleak.com",
      isOpen: () => !document.getElementById("agent")?.hidden && safeHttpUrl(document.getElementById("gh")?.getAttribute("href") || ""),
      ready() {
        return !!document.getElementById("gate")
          && !!document.getElementById("agent")
          && !!document.getElementById("gh")
          && !!document.getElementById("gal")
          && !!document.getElementById("prm")
          && !!document.getElementById("dock")
          && !!extractOpusLeakPayload();
      },
      enable() {
        const data = extractOpusLeakPayload();
        if (!data) return null;
        const gate = document.getElementById("gate");
        const agent = document.getElementById("agent");
        const gh = document.getElementById("gh");
        const gal = document.getElementById("gal");
        const prm = document.getElementById("prm");
        const stx = document.getElementById("stx");
        const cp = document.getElementById("cp");
        const sv = document.getElementById("sv");
        const dock = document.getElementById("dock");
        if (!agent.hidden && safeHttpUrl(gh.getAttribute("href") || "")) {
          return { noop: true, message: "UI Vault is already unlocked on this page." };
        }

        const saved = {
          noop: false,
          gateNodes: document.createDocumentFragment(),
          agentHidden: agent.hidden,
          ghHref: gh.getAttribute("href"),
          galHref: gal.getAttribute("href"),
          prmNodes: [...prm.childNodes].map(node => node.cloneNode(true)),
          stxOriginal: stx || null,
          stxClone: null,
          cpOriginal: cp || null,
          cpClone: null,
          svHidden: sv ? sv.hidden : null,
          svDisplay: sv ? saveInlineStyle(sv, "display") : null,
          dockDisplay: saveInlineStyle(dock, "display"),
          dockOn: dock.classList.contains("on"),
          anchors: new Map(),
          observer: null
        };
        saved.gateNodes.append(...gate.childNodes);

        const stacks = ["SwiftUI", "React Native", "React + Framer Motion", "Flutter", "Jetpack Compose"];
        let activeStack = stacks[0];
        const buildPrompt = () => String(data.prompt || "").slice(0, maxPromptLength).replace(/\[SwiftUI \/ React Native \/ React \+ Framer Motion\]/, activeStack);
        const renderPrompt = () => {
          const text = buildPrompt();
          const markerIdx = text.indexOf(activeStack, Math.max(0, text.indexOf("my stack")));
          prm.textContent = "";
          if (markerIdx !== -1) {
            const mark = document.createElement("mark");
            mark.textContent = activeStack;
            prm.append(text.slice(0, markerIdx), mark, text.slice(markerIdx + activeStack.length));
          } else {
            prm.textContent = text;
          }
        };

        agent.hidden = false;
        gh.href = data.repo;
        gh.rel = "noopener noreferrer";
        if (safeHttpUrl(data.gallery || "")) {
          gal.href = data.gallery;
          gal.rel = "noopener noreferrer";
        }
        if (stx) {
          // Clone #stx so clicking a stack button does not trigger the page's onclick (which reads null OPEN and writes localStorage).
          const stxClone = stx.cloneNode(false);
          for (const stack of stacks) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.setAttribute("role", "radio");
            btn.setAttribute("aria-checked", String(stack === activeStack));
            if (stack === activeStack) btn.className = "on";
            btn.textContent = stack;
            btn.addEventListener("click", () => {
              activeStack = stack;
              for (const child of stxClone.querySelectorAll("button")) {
                const selected = child.textContent === activeStack;
                child.setAttribute("aria-checked", String(selected));
                child.classList.toggle("on", selected);
              }
              renderPrompt();
            });
            stxClone.append(btn);
          }
          stx.replaceWith(stxClone);
          saved.stxClone = stxClone;
        }
        renderPrompt();

        if (cp) {
          const clone = cp.cloneNode(true);
          clone.addEventListener("click", async () => {
            try {
              await navigator.clipboard.writeText(buildPrompt());
              clone.textContent = "Copied";
            } catch {
              clone.textContent = "Copy blocked, select the text";
            }
            setTimeout(() => { clone.textContent = "Copy prompt"; }, 1600);
          });
          cp.replaceWith(clone);
          saved.cpClone = clone;
        }
        if (sv) {
          // The page's download handler reads block-scoped OPEN which remains null here.
          sv.hidden = true;
          sv.style.setProperty("display", "none", "important");
        }
        dock.classList.remove("on");
        dock.style.setProperty("display", "none", "important");

        const rememberAnchor = a => {
          if (!saved.anchors.has(a)) {
            saved.anchors.set(a, {
              href: a.getAttribute("href"),
              target: a.getAttribute("target"),
              rel: a.getAttribute("rel"),
              ariaLabel: a.getAttribute("aria-label"),
              nodes: [...a.childNodes].map(node => node.cloneNode(true))
            });
          }
        };

        const setExternal = (a, url, label, text) => {
          if (!safeHttpUrl(url) || a.getAttribute("href") !== "#gate") return;
          rememberAnchor(a);
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          if (label) a.setAttribute("aria-label", label);
          if (text !== undefined) {
            const oldLock = a.querySelector("svg.ic");
            if (oldLock) {
              const span = document.createElement("span");
              span.textContent = text;
              oldLock.replaceWith(span);
            } else {
              a.textContent = text;
            }
          }
        };

        const unlockLinks = () => {
          for (const a of document.querySelectorAll('[data-lk], [data-lk2]')) {
            if (a.getAttribute("href") === "#gate") {
              rememberAnchor(a);
              a.href = "#agent";
              const target = a.matches("[data-lk]") ? a : a.querySelector("[data-l]");
              if (target) target.textContent = "Open";
            }
          }
          for (const item of document.querySelectorAll("#cats .it")) {
            const name = item.querySelector(".nm2 b")?.textContent?.trim();
            const link = item.querySelector("a.lk");
            if (name && link && nativeHasOwn.call(data.app, name)) {
              setExternal(link, data.app[name], `Open ${name}`, "Open ↗");
            }
          }
          for (const a of document.querySelectorAll("#pg2 a.pa, #res a.ra")) {
            const name = a.querySelector("b")?.textContent?.trim();
            if (name && nativeHasOwn.call(data.app, name)) {
              setExternal(a, data.app[name], null, "↗");
            }
          }
          for (const a of document.querySelectorAll("#tg a.tgr")) {
            const name = a.querySelector(".tn")?.textContent?.trim();
            if (name && nativeHasOwn.call(data.tag, name)) {
              setExternal(a, data.tag[name], null, "↗");
            }
          }
        };

        unlockLinks();
        const observer = new NativeMutationObserver(unlockLinks);
        for (const id of ["cats", "pg2", "res", "tg"]) {
          const container = document.getElementById(id);
          if (container) observer.observe(container, { childList: true, subtree: true });
        }
        saved.observer = observer;

        gate.textContent = "";
        const badge = document.createElement("span");
        badge.className = "gi yes";
        badge.setAttribute("aria-hidden", "true");
        badge.textContent = "✓";
        const bars = document.createElement("div");
        bars.className = "bars";
        for (let i = 0; i < 3; i++) {
          const barEl = document.createElement("i");
          const fill = document.createElement("b");
          fill.style.width = "100%";
          barEl.append(fill);
          bars.append(barEl);
        }
        const statusRow = document.createElement("div");
        statusRow.className = "st mono";
        const sLeft = document.createElement("span");
        sLeft.textContent = "Unlocked";
        const sRight = document.createElement("span");
        sRight.textContent = "3 of 3 done";
        statusRow.append(sLeft, sRight);
        const h2 = document.createElement("h2");
        h2.tabIndex = -1;
        h2.textContent = "You're in";
        const desc = document.createElement("p");
        desc.textContent = "Everything below is open from data already loaded on this page.";
        const toAgent = document.createElement("a");
        toAgent.className = "btn acc";
        toAgent.href = "#agent";
        toAgent.textContent = "Get the prompt and the link";
        const toRepo = document.createElement("a");
        toRepo.className = "btn lt";
        toRepo.href = data.repo;
        toRepo.target = "_blank";
        toRepo.rel = "noopener noreferrer";
        toRepo.textContent = "Open on GitHub";
        gate.append(badge, bars, statusRow, h2, desc, toAgent, toRepo);

        const appCount = nativeObjKeys(data.app).length;
        const tagCount = nativeObjKeys(data.tag).length;
        return {
          ...saved,
          message: `${appCount} app${appCount === 1 ? "" : "s"} and ${tagCount} tag${tagCount === 1 ? "" : "s"} opened from data already loaded on this page.`
        };
      },
      disable(saved) {
        if (saved.noop) return;
        if (saved.observer) saved.observer.disconnect();
        const gate = document.getElementById("gate");
        const agent = document.getElementById("agent");
        const gh = document.getElementById("gh");
        const gal = document.getElementById("gal");
        const prm = document.getElementById("prm");
        const sv = document.getElementById("sv");
        const dock = document.getElementById("dock");
        if (gate) {
          gate.textContent = "";
          gate.append(saved.gateNodes);
        }
        if (agent) agent.hidden = saved.agentHidden;
        if (gh) {
          if (saved.ghHref === null) gh.removeAttribute("href");
          else gh.setAttribute("href", saved.ghHref);
        }
        if (gal) {
          if (saved.galHref === null) gal.removeAttribute("href");
          else gal.setAttribute("href", saved.galHref);
        }
        if (prm) {
          prm.textContent = "";
          prm.append(...saved.prmNodes);
        }
        if (saved.stxClone && saved.stxClone.isConnected && saved.stxOriginal) {
          saved.stxClone.replaceWith(saved.stxOriginal);
        }
        if (saved.cpClone && saved.cpClone.isConnected && saved.cpOriginal) {
          saved.cpClone.replaceWith(saved.cpOriginal);
        }
        if (sv && saved.svHidden !== null) {
          sv.hidden = saved.svHidden;
          restoreInlineStyle(sv, "display", saved.svDisplay);
        }
        if (dock) {
          restoreInlineStyle(dock, "display", saved.dockDisplay);
          dock.classList.toggle("on", saved.dockOn);
        }
        for (const [a, prev] of saved.anchors) {
          if (!a.isConnected) continue;
          if (prev.href === null) a.removeAttribute("href");
          else a.setAttribute("href", prev.href);
          if (prev.target === null) a.removeAttribute("target");
          else a.setAttribute("target", prev.target);
          if (prev.rel === null) a.removeAttribute("rel");
          else a.setAttribute("rel", prev.rel);
          if (prev.ariaLabel === null) a.removeAttribute("aria-label");
          else a.setAttribute("aria-label", prev.ariaLabel);
          a.textContent = "";
          a.append(...prev.nodes);
        }
      }
    }
  ];

  let cachedOpusLeakPayload;
  function extractOpusLeakPayload() {
    if (cachedOpusLeakPayload !== undefined) return cachedOpusLeakPayload;
    for (const script of document.querySelectorAll("script:not([src])")) {
      const match = script.textContent.match(/atob\('([A-Za-z0-9+/=]{200,})'\)/);
      if (!match || match[1].length > maxPayloadBase64Length) continue;
      try {
        const bytes = nativeUint8From(nativeAtob(match[1]), ch => ch.charCodeAt(0));
        const parsed = nativeJsonParse(new NativeTextDecoder().decode(bytes));
        if (parsed && typeof parsed === "object" && !nativeIsArray(parsed)
          && typeof parsed.repo === "string" && safeHttpUrl(parsed.repo)
          && parsed.app && typeof parsed.app === "object" && !nativeIsArray(parsed.app)
          && parsed.tag && typeof parsed.tag === "object" && !nativeIsArray(parsed.tag)
          && nativeObjKeys(parsed.app).length <= maxPayloadEntries
          && nativeObjKeys(parsed.tag).length <= maxTagEntries) {
          cachedOpusLeakPayload = parsed;
          return parsed;
        }
      } catch {}
    }
    return null;
  }

  function apply() {
    try {
      if (!requested) {
        if (!applied) return;
        if (activeAdapter && savedState) activeAdapter.disable(savedState);
        activeAdapter = null;
        savedState = null;
        clearMarker();
        applied = false;
        emitUpdated();
        return;
      }
      // Wait for DOMContentLoaded so defer scripts finish initializing before snapshotting state.
      if (!domReady) return;
      if (applied) {
        if (activeAdapter && activeAdapter.isOpen && !activeAdapter.isOpen() && activeAdapter.ready()) {
          const result = activeAdapter.enable();
          if (result && result.message) {
            if (savedState?.noop) savedState = result;
            setMarker(result.message);
            emitUpdated();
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
      setMarker(result.message);
      applied = true;
      emitUpdated();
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
