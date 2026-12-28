# Ungate: Social Gate Remover

[![Version](https://img.shields.io/badge/version-0.2.0-147d64.svg)](extension/manifest.json)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg)](extension/manifest.json)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
[![Network Requests](https://img.shields.io/badge/network%20requests-0-147d64.svg)](PRIVACY.md)

A lightweight browser extension for Brave and Chrome that recognizes X/Twitter post-link prompts and follow requests and opens content that is already loaded on the page.

No X account, no follows, no tracking, and no store account required.

## Install

### Option 1: Download the ZIP (no git required)
1. Extract `ungate-0.2.0.zip`. The [older GitHub release](https://github.com/MacTash/ungate/releases/tag/v0.1.0) predates FreeUni support.
2. Open `brave://extensions` or `chrome://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the extracted `ungate` folder.
5. Reload any open website tabs. Pin **Ungate** to your toolbar to see its green unlocked-padlock icon.

### Option 2: Clone this repo
1. Run `git clone https://github.com/MacTash/ungate.git`.
2. Open `brave://extensions` or `chrome://extensions`, turn on **Developer mode**, and click **Load unpacked** on the `extension` folder.
3. To update later, run `git pull`, click **Reload** on the extension card, and reload open tabs.

## Tested websites

### Fully opened automatically
- **FreeUni** — `www.freeuni.tech` (university lists, course and lecture controls, four-year plans, and progress tracking)
- **Miraqle AlphaLeak (course)** — `miraqle.dev/alphaleak/` (all 10 stages, 53 resource links, and PDF)
- **Miraqle AlphaLeak (books)** — `miraqle.dev/alphaleak/books/` (all 25 free books)
- **aileak.zip** — `aileak.zip` (removes the full-screen follow gate across `/practice`, `/`, and `/free`)
- **Free Sandbox Directory** — `free-sandbox-directory.pages.dev` (all 40 free sandbox providers on `/` and `/x`)
- **Grok Bot Uncensored (Swyam)** — `swyam-grok-unlocked.vercel.app` (all 4 tabs, prompts, guide, and 15 local models)
- **HackLLM / UnlockLLMs** — `unlockllms.xyz` (all 3 collection links)
- **Grok Bot Uncensored (original)** — `uncensored-grokbot.web.app/grokbot` (all 4 tabs and prompts)
- **AgentChad (Never Pay for AI)** — `agentchad.io/pages/never-pay` (all 6 official offer links)
- **UI Vault (OpusLeak)** — `design.opusleak.com` (499 apps, 60 tags, search results, prompt, and GitHub link)

### Partial (follow prompt hidden only)
- **Reel Outliers** — `reeloutliers.com/free/3d-chess-trap-video-prompt` (the prompt itself is kept on their server, so Ungate hides the follow box while keeping the page summary and images)

### Other websites
Ungate also works automatically on many other sites that use common patterns:
- "Follow / repost / tweet to unlock" pop-ups and banners
- "Paste the X post link and follow" forms
- Link-only prompts inside access forms and dialogs, including ones inserted after a click
- Full-screen follow overlays that freeze scrolling or hide the page
- Social Locker boxes

When a likely gate has an ID, Ungate can inspect inline JavaScript for adjacent instructions that hide that gate and show a specific content element. It reads literal IDs and common visibility changes without running the code or fetching additional scripts. Framework-specific event handlers may need a site rule. The popup reports when only the prompt was hidden.

It ignores ordinary follow buttons, login screens, payment forms, and news articles mentioning "follow to unlock". It never follows anyone, clicks links, writes to site storage, or unlocks paid/server-side content.

## Controls & privacy

- Click the toolbar icon to see whether a gate was opened or hidden on the current tab.
- Flip **Enabled on this site** off to restore the original page for that website; your preference is saved locally on your device only.
- X and Twitter themselves are excluded. No analytics, accounts, remote scripts, or network requests. See [PRIVACY.md](PRIVACY.md).
- Hardened by design: strict Content Security Policy blocking all network/remote execution from extension pages, sender and message validation across every script boundary, HTTPS-only URL checks (no embedded credentials), full-string message allowlists to prevent popup text spoofing, `noopener noreferrer` on unlocked external links, and snapshotted native browser APIs inside site adapters.

## More info

- Technical notes, research, and X policy context: [docs/research.md](docs/research.md)
- Screenshots: `artifacts/`
- Build the release ZIP yourself: `python3 scripts/package.py` (outputs `dist/ungate-0.2.0.zip`)

## License

Source-available under the **MIT + NO CLAUDE License (`MITNC-1.0`)**. See [LICENSE](LICENSE).
