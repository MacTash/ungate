# Open Knowledge: Social Gate Remover

A small Manifest V3 extension for Brave and Chromium. It detects explicit X/Twitter follow-to-unlock and post-link-plus-follow prompts, hides recognized gates, and reveals associated content that is already present on the page.

**Current version: `0.1.0`.** Verified live across 7 client-side gated websites (8 pages), modal body-lock follow gates (`aileak.zip`), and Reel Outliers as of 27 December 2026. Distributed directly via GitHub Releases (no store account required). Other sites depend on the supported patterns below; this is not a universal unlocker.

## Install or update

### Option 1: Download the ZIP (no git required)
1. Download `open-knowledge-0.1.0.zip` from the [v0.1.0 GitHub Release](https://github.com/MacTash/open-knowledge/releases/tag/v0.1.0) and extract it.
2. Open `brave://extensions` or `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the extracted `open-knowledge` folder.
5. Reload existing website tabs. Pin **Open Knowledge** to the toolbar to see its green unlocked-padlock icon and badge.

### Option 2: Load from a cloned repo
1. Clone this repository (`git clone https://github.com/MacTash/open-knowledge.git`).
2. Open `brave://extensions` or `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked** → `extension/`.
3. To update later, run `git pull`, click **Reload** on the extension card, and reload open website tabs.

To build the release ZIP yourself, run `python3 scripts/package.py` (outputs `dist/open-knowledge-0.1.0.zip`, Python 3 standard library only, no npm install required).

It starts automatically on ordinary HTTP/HTTPS pages. The toolbar popup shows a green padlock favicon, the site's current status (`Gate opened`, `Already unlocked`, `N gates removed`, or `Paused on this site`), and a per-hostname toggle. Turning **Enabled on this site** off restores the current page; re-enabling scans immediately. Disabling or uninstalling through the browser requires reloading affected pages to discard existing edits.

## Supported site adapters (client-side gates)

These adapters run in `MAIN` only on their exact matched URLs, wait for `DOMContentLoaded` (so `defer` scripts finish initializing first), write no cookies or web storage, trigger no X requests or follow clicks, and reverse cleanly when disabled:

- `miraqle.dev/alphaleak/`: opens all 10 course stages, restores 53 original resource links, exposes the PDF link, and hides lock CTAs (`Get free access in 2 steps`, sticky banner).
- `miraqle.dev/alphaleak/books/`: opens all 25 book links, reveals the hero fan preview, and hides `.lockonly` CTAs (`Unlock all`, `Get free access in 2 steps`, teaser, sticky banner).
- `free-sandbox-directory.pages.dev` (`/` and `/x`): reveals the 40-provider ledger and hides `#gate`.
- `swyam-grok-unlocked.vercel.app`: switches the in-memory renderer to the 4-tab resource view (prompts, guide, 15 local models).
- `unlockllms.xyz` / `www.unlockllms.xyz`: reveals the 3 HackLLM collection links inside `.card` and hides the dead `Back` control whose closure stays at step 1.
- `uncensored-grokbot.web.app/grokbot`: opens the 4-tab resource kit in memory and hides the sticky unlock bar.
- `agentchad.io/pages/never-pay`: reveals step 3 (`6` official offer links), hides step tabs, and clones those static offer anchors so the page's block-scoped `preventDefault()` listener does not block them.
- `design.opusleak.com`: decodes the embedded base64 UI Vault JSON from the page's own script (`499` apps, `60` tags, `github.com/21ar/open-ui`, `openui.lol`, and stack-switchable prompt), unlocks category/tag/search links via a scoped `MutationObserver`, hides the floating `#dock` CTA, clones `#stx`/`#cp` so buttons work without `null` errors or storage writes, and reverses cleanly on disable.

## Generic detection scope

- Explicit English follow/share/tweet/repost-to-unlock prompts with X/Twitter links or controls.
- Forms combining an X post URL input, follow requirement, and access/unlock wording.
- Button-only follow gates that mention `on X` / `on Twitter` alongside a button such as `Unlock for free` (for example, Reel Outliers resource pages).
- Full-page modal follow overlays (such as `aileak.zip`'s `follow-gate.js`) that lock `html`/`body` via `overflow: hidden`, `visibility: hidden`, `pointer-events: none`, `inert`, or `aria-hidden="true"`. All five are restored when the floating social gate is hidden, and reverted if paused.
- Social Locker layouts with `.onp-sl` and nearby `.onp-sl-content` / `.onp-sl-blur-area` elements.
- Hidden content explicitly associated through `aria-controls`, `data-target`, `data-content`, or recognized content classes in the gate's parent/container.
- Multi-section layout wrappers (2+ `<section>` elements) are skipped so resource index pages are not hidden wholesale.
- Late insertion, text changes, and page scripts reapplying supported hiding styles.

It does not click follow buttons, submit links, open social pages, change cookies or website storage, or impersonate engagement. Ordinary follow buttons, login/payment forms, articles mentioning "follow to unlock", and deceptive domains like `x.com.evil.test` are ignored.

Removing a prompt does **not** guarantee access. Content held on a server (such as Reel Outliers' full prompts), empty placeholder templates (such as `subscribe-sigma-bay.vercel.app`), unfamiliar app state, shadow DOM, child frames, and non-English gates are unsupported. The popup clearly distinguishes opened content, hidden prompts without revealed content, and already-unlocked pages.

## Permissions and privacy

Automatic operation requires content-script access to HTTP/HTTPS websites, so the browser may display a broad read/change-site-data notice. X and Twitter themselves are excluded. `activeTab` lets the popup identify the selected page. `storage` saves only hostname-specific off switches locally. No analytics, account access, clipboard permission, remote scripts, remote rule updates, or extension-initiated network requests. See [PRIVACY.md](PRIVACY.md).

## Research

[Research notes](docs/research.md) separate observed live pages, template clones, server-gated pages, vendor claims, and X's rules. A possible platform-policy violation should not be described as proof of illegality.

## License

Source-available under the **MIT + NO CLAUDE License (`MITNC-1.0`)**. See [LICENSE](LICENSE). This is not an OSI-approved open-source license; it grants MIT-style permissions to everyone except Excluded Parties defined in Section 2.

## Verification

```sh
node scripts/check.mjs         # manifest, packaged paths, syntax, no-network checks
python3 scripts/package.py     # reproducible ZIP (dist/open-knowledge-0.1.0.zip)
```

Live validation summaries and screenshots are in `artifacts/`. Automated test suites are kept local and excluded from the public repository.
