# SPACEZ TERMINAL — brief for any new Claude session

Read this file first. It is the whole context you need.

## What this is

A bilingual (EN / TH) financial-education terminal. What the user sees is
**`SPACEZ_TERMINAL.html`**, but as of 2026-09-28 it is a shell (~275 KB) that
loads its code from external files under `assets/js/` (59 files) and
`assets/css/` (40 files). Before that date this was a single ~3.5 MB file with
everything inlined — it was split up because the huge inline file made the
page hang/freeze on load on some devices.

- Repo: `github.com/SPACEZ001/TERMINAL` (**public** — never commit an API key)
- Live: https://spacez001.github.io/TERMINAL/SPACEZ_TERMINAL.html (GitHub Pages, `main`)
- Working clone on the user's Mac: `~/mnt/Documents/TERMINAL` in `device_bash`
  (= `/Users/spacez/Documents/TERMINAL` on the Mac). It is a real git clone with
  push access already configured. Work here — do not clone somewhere else.

## The one rule

**Only touch what the user asked about.** Do not create new pages, do not
touch other screens in the app, do not restructure anything beyond the
request. The user is a beginner and speaks Thai; they use speech-to-text, so
read intent generously and ask when a request is ambiguous.

This repo used to also say "edit `SPACEZ_TERMINAL.html` only, never split it
into other files" — the user explicitly asked to override that and split the
file for real (2026-09-28), for the reason above. Don't revert that decision
or re-inline everything back into one file unless the user asks for that.

## How the file is built (post-split, 2026-09-28)

- `SPACEZ_TERMINAL.html` still has the same document structure and the same
  execution order as before — the split was a pure mechanical extraction
  (verified byte-for-byte reversible). Every inline `<script>...</script>` that
  had no `src=` became `<script src="assets/js/part-NN.js"></script>` in the
  exact same position; every `<style>...</style>` became
  `<link rel="stylesheet" href="assets/css/part-NN.css">` in the exact same
  position. The 3 external Firebase `<script src=...>` tags near the end were
  left untouched.
- **Files are named `part-01.js`, `part-02.js`, ... by position, not by
  feature.** The original file's banner comments
  (`<!-- ===== SPACEZ WHAT NOW ===== -->`) are sparse and one banner often
  covers many unrelated blocks spanning thousands of lines, so they were not
  reliable enough to name files after. `MODULE_MAP.md` (repo root) has a rough
  hint per file (nearest banner + a content preview) generated at split time —
  treat it as a starting point, not ground truth.
- **To find the file for a feature, grep for it**:
  `grep -rln "search term" assets/js/*.js assets/css/*.css`
  — e.g. grep for a UI string, a `data-` attribute, or a function name you see
  in a bug report.
- **To add a brand-new screen**, the old convention (append a `<style>` +
  `<script>` IIFE block before `</body>`, behind a banner comment) still
  works fine inline in the HTML — you don't have to create a new external file
  for small additions. Only pull something out to `assets/js/` or
  `assets/css/` if it's a large new module and the user's request is about
  performance/size, matching `part-NN` numbering (next unused NN).
- Every string exists in both English and Thai. If you add copy, add both.
- Screens talk to each other through globals: `__SPZ_LIVE`, `__SPZ_REGIME`,
  `__SPZ_STOCK`, `__SPZ_NOW`, `__SPZ_WATCH`, `__SPZ_RANK`, `__SPZ_DIR`,
  `__SPZ_PROOF`, `__SPZ_HERO`, `SPZ_CYCLE`, `__spzAddRoute`. These still work
  exactly as before — splitting into files did not change load order, so a
  module's `boot()`-polling pattern (waiting for a global to appear) is still
  safe to rely on.
- Routing is hash based: `#/now`, `#/regime`, `#/stock`, `#/proof`, ...
- A consent gate (`#spzGate`, localStorage `spacez.ack`) covers the first paint.

## Where the numbers come from

- `data/market.json` — GitHub Actions job `market-data`, every 30 min, `yfinance`.
- `data/backtest.json` — GitHub Actions job `backtest`, daily.
- `data/brain.json` + `data/brain_ext.json` — job `brain-data`, twice a day (`scripts/fetch_brain.py`,
  `scripts/fetch_brain_ext.py`); feed the Market Brain (`#/brain`, admin + editor only since 2026-11-04, source pieces were
  concatenated into `assets/js/part-83.js`). `scripts/alerts_brain.py` sends its warning signals to
  the owner's Telegram (state in `data/alerts_state_brain.json`).
- Built by `scripts/fetch_market.py` and `scripts/build_backtest.py`.
- The page fetches them same-origin. Some screens are still hand-typed; each screen
  carries a `.spz-src` badge saying live / mixed / frozen / teach / sim. If you change
  what a screen is built from, change its badge in the `STATUS` map too.

## Added 2026-11-05

- `scripts/brain_wf.py` -> `data/brain_wf.json` (brain-data job): 12-year prices-only walk-forward of the
  stock rules, survivor-fair benchmark (equal-weight whole list), stop-loss study per market. The page's
  stop-loss (`stopFor()` in the Brain sources) uses its `best_stop`.
- Telegram alerts for the Brain run in `line-qr-worker.js` (BRAIN ALERTS + `scheduled()` handler), driven by a
  Cloudflare Cron Trigger (every 30 min), not GitHub Actions. The page syncs holdings to
  `/api/brain/alerts/pf`. The user must paste the Worker and add the Cron Trigger in the dashboard.
- Brain sources now also include `w_alert.js` (between `v_pill` and `f_pf` in the build order).
- Update guide PDF: `assets/docs/brain-update-2026-11-05.pdf` (linked from How-to-read).

## Testing

Serve the **repo root** (not just the HTML file — it now needs `assets/`
and `data/` to be siblings of it) and drive it with Playwright — never `file://`:

    cd ~/mnt/Documents/TERMINAL && python3 -m http.server 8777

Existing suites: `scripts/test_backtest.py`, `scripts/test_charts.py`,
`scripts/test_pipeline_offline.py`. Browser suites live outside the repo; a quick
smoke test in a headless browser is usually enough for a small change. After any
edit to `assets/js/*.js` or `assets/css/*.css`, do a full page load + a few
route changes in a headless browser and check the console for errors/404s —
a typo in a `src=`/`href=` path is the new failure mode to watch for that
didn't exist with a single inline file.

## Shipping

    cd ~/mnt/Documents/TERMINAL
    git pull --ff-only
    # edit
    git add -A && git commit -m "..." && git push

Then wait for the Pages build and confirm the deployed file matches:

    shasum SPACEZ_TERMINAL.html
    curl -s https://raw.githubusercontent.com/SPACEZ001/TERMINAL/main/SPACEZ_TERMINAL.html | shasum

When you changed `assets/js/*.js` or `assets/css/*.css` too, `git status`
should show those alongside the HTML — a commit for a code change is very
rarely just the HTML file anymore.

**Mirror backup on the Mac (2026-10-29, changed 2026-11-05):** do NOT refresh it
automatically any more. At the end of every task ASK the user whether to back up;
only when she says yes ("สำรอง") refresh the full mirror
`~/Documents/💾 TERMINAL BACKUP` (same file names; excludes `.git/` and
`💾 BACKUP (สำรองไฟล์)/`) by running, in `device_bash`,
`SPZ_NONINTERACTIVE=1 bash "$HOME/mnt/Documents/TERMINAL/⚙️ อัตโนมัติ (AUTOMATION)/🔄 เช็ก+ซิงก์สำรอง (SYNC BACKUP).command" --sync`
(needs the Documents folder connected). The daily 🚀 automation also runs it.
**Backup layers (2026-12-04):** layer 1 = `💾 TERMINAL BACKUP` (plain "สำรอง" = this one only), layer 2 =
`~/Documents/🛡 TERMINAL BACKUP LAYER 2 (สำรองชั้นที่ 2 · ห้ามแก้ไข)` (only when she asks for layer 2:
`rsync -a --exclude '📌 อ่านก่อน*'` from layer 1), layer 3 = `🔐 TERMINAL BACKUP LAYER 3 (ชั้นสูงสุด · ล็อกด้วยรหัสเครื่อง)`
(only on an explicit layer-3 order, confirm at least twice; Claude cannot change it — she runs
`⚙️ อัตโนมัติ (AUTOMATION)/🔐 เลเยอร์ 3 (LAYER 3).command`, three typed confirmations + the Mac password).
Details in the Mac manual `07_HOW_TO_WORK.md` §6.

**Before any paid launch** (charging money, ads, paid plans, sponsors): read the Mac manual
`📖 คู่มือระบบ (PROJECT DOCS)/09_BEFORE_CHARGING_MONEY.md` and warn the owner item by item first (data licences,
voices, stock-pick rules, terms / PDPA). She chose to leave those data files public while the site is free.

**Always mask credentials in shell output:** pipe anything that could print the
remote URL through `sed 's/gh[po]_[A-Za-z0-9_]*/***/g; s/github_pat_[A-Za-z0-9_]*/***/g'` (the remote holds a classic
`ghp_` token, so the old `github_pat_` pattern alone did not hide it).

## Added 2026-11-07

- Site root: `index.html` is now only a redirect to `SPACEZ_TERMINAL.html` (keeps `#/route`). The old
  password exam portal moved to `SPACEZ_EXAM_PORTAL.html` (git mv, unchanged inside).
- `assets/js/part-86.js` + `assets/css/part-86.css`: `#/exams` exam room (CEWA International sets +
  IC_1–6, old-portal cards + hover, 12 per page, random set; 'exams' is in LOCKED_ROUTES = admin +
  editor) and `#/apps` (other SPACEZ sites, new tab). The CEWA file list in part-86 is only scrambled,
  not secret. Admin panel button `#cagBtnArena` ("ทดลองสอบ CEWA International · IC") opens `#/exams`.
- Home (part-85): "how stocks work in four pictures" infographic under the hero (`basicsHTML()`).
- IC: `IC_License.html#sec00` start-here plan; IC_1–6 save results to localStorage `spz.ic.results`
  and show score by part. IC question objects are `{s,q,c,a,e}` (s = part 1/2/3, a = answer index).
- `SPACEZ_TAX_TERMINAL.html`: "SPACEZ TAX v2" block before `</body>` = tab shell + calculator board;
  it overrides the global `renderTaxResults()`; the engine (`computeTax`) is untouched.
- Later on 2026-11-07: theme is a single moon/sun button (`.theme-toggle`, part-14) with only 'void' and
  'light'; SPACEZ apps button in the top bar (part-86); menu has a featured block (Market Brain + exam
  room, part-15 `examsItem()`) and an "Elliott Wave" group; part-86 also holds a light-theme
  readability guard (darkens low-contrast text, marked `data-spzlc`). Home has 5 tabbed basics lessons
  (`lessonsHTML()` in part-85).
- Market Brain code encryption: `assets/js/min/part-83.bin` = "SPZB1" + iv + AES-256-GCM. Key is the
  Worker secret BRAIN_CODE_KEY (never in the repo), served by `GET /api/brain/code-key` to Admin /
  Editor only. part-82 decrypts in the browser (`PLAIN_FALLBACK = false` since the user set up the
  Worker on 2026-11-07). The readable bundle `assets/js/part-83.js` / `min/part-83.js` is gitignored and
  must never be committed. Brain sources + build.sh + encrypt.js + the key live OUTSIDE the repo, on the
  Mac in `~/Documents/🔒 SPACEZ PRIVATE (ห้ามอัปขึ้น GitHub)/brain-sources-*.tgz`. To change the Brain:
  unpack to /tmp/bz, edit, run build.sh (it builds then encrypts into part-83.bin), commit only the .bin
  (+ min/part-83.css). (Checked 2026-11-15 across all 1,079 commits: the readable Brain code was never in the GitHub history.)

## Added 2026-11-08

- `SPACEZ_ISLAND.html`: pixel-art island-nation game (open to everyone), one self-contained file, all art
  drawn by its own code. Build on the map, a monthly economy sim (GDP, inflation, unemployment, policy rate,
  tax/spending, bonds, stock index, national fund), news events with lessons, and a "Council" quiz that reads
  the `var RAW` question arrays from `IC_1–6.html` (falls back to a small built-in set). Correct answers give
  ★ to unlock research (banks, central bank, exchange, regulator...). Saves: localStorage `spz.island.slot.1..3`
  + `spz.island.last`, plus export/import of a .json file. Linked from the SPACEZ apps list (part-86 `APPS`)
  and from `IC_License.html` section 06.
- Later on 2026-11-08/09: the game's "Council" is now a full-screen IC study room (lessons for 13 topics across
  the 3 exam parts, practice by part/topic, 20- and 100-question mock exams with the real pass rule, fix-mistakes,
  progress by topic). Questions are tagged with a topic by keyword (`topicOf`). News events are rarer (≥18 months
  apart) and each choice now shows a textbook verdict, its effects and a quick-check question. Also: building
  levels 1–3, roads, day/night with lit windows, birds, need bubbles, town rank. Source pieces are concatenated
  into the one HTML file — edit `SPACEZ_ISLAND.html` directly.
- 2026-11-09 (game v3): new saves use a 240×160 archipelago (`mapv:3`); old saves keep the 112×72 map (`setMapSize`).
  Other nations (`S.nat`, AI towns with owner in building slot 5, borders `OWNT`), exports/imports + currency (`tradeTick`),
  FTA/gifts in the World tab, settling empty islands (needs a shipyard), cargo ships on BFS sea routes, free smooth zoom
  + minimap, 3×3 wonders (airport, stadium, space port), 22 news events (5-year cooldown) whose quick check draws a real
  IC question on the same topic, and a "start from zero" path + memory tips + step calculators in the study room.
- `IC_License.html` (2026-11-09): new section `#sec01b` "สรุปครบทุกบท" (22 chapters of the IC Plain syllabus with question
  counts, points, formulas, memory hooks, exam traps — built from the syllabus sheet the user sent), a TVM card (#16,
  `#tvmCard`) and a step-by-step teaching box + calculator inside the bond-pricing card. Styles/script are the
  "SPACEZ IC STUDY v2" block before `</body>` (`ys-` classes).
- 2026-11-09 (later): `IC_License.html` hero has a print bar (`.icp-bar`): "พิมพ์ / บันทึกเป็น PDF (A4)" + download links to
  `assets/docs/IC_Plain_Formulas_A4.pdf` (book 1: 43 formula cards, cheat sheet, 16 practice questions) and
  `assets/docs/IC_Plain_Summary_A4.pdf` (book 2: all 22 chapters, ethics, 23 reference tables, the 11 sub-topic pop-ups,
  plan, checklist). The "SPACEZ IC PRINT" block before `</body>` has the A4 `@media print` CSS and a beforeprint script
  that opens every `<details>`, copies each sub-topic pop-up inline (`.icp-sub`) and repaints dark colours light; afterprint undoes it.
  The two PDFs are rendered by Playwright from generator scripts kept outside the repo (Brain print palette); to change them,
  regenerate and replace the files. Risk-spectrum pop-up now uses the SEC 1–8 + 8+ scale (3 = government bond, 4 = fixed income).

## Added 2026-11-11

- Market Brain v2 (`x_smart.js`, built between `w_alert` and `f_pf`; styles at the end of `assets/css/part-83.css`):
  "Ask the Brain" box on every tab (`bqBar`, ~20 keyword topics EN/TH answered from the board's own numbers — no AI
  service), a confidence meter (`bqConf`), tripwires = the score-rule thresholds closest to being crossed (`bqTrip`,
  weights `BQ_W` must match `compute()` in `c_engine.js`), and a daily snapshot in localStorage `spz.brain.mem.v1`
  ("since you last looked" + score history). The three cards sit in the Summary tab under the verdict (`bqPanel`).
- `calibrate()` in `n_ext.js`: a forecast model whose own track record (60+ checks) is worse than "nothing changes"
  by more than 3% falls back to today's value (`q.fb`, `it.fb`; today that is unemployment). A general learned-shrinkage
  layer was tested walk-forward on `brain_ext.json` track points and NOT adopted — it made the other models worse.
- Latest Brain sources archive: `brain-sources-2026-11-11.tgz` (same private folder on the Mac).
- Local Brain testing: set sessionStorage `spacez.auth` = `{tier:'full',t:Date.now()}` + `spz_admin_users_key`, set
  localStorage `spacez.ack` to a timestamp, and mock `GET /api/brain/code-key` to return the key.
- Home (part-85, "HOME v3 polish" block at the end of part-85.css): aurora + dot grid + drawn price line behind the hero,
  trust line under the buttons, stats as one glass bar, topic ribbon (`tagsHTML`), section titles with a gradient rule,
  the path section has a real heading, and a closing band (`.spzh-end`) with links to `IC_License.html` and `SPACEZ_ISLAND.html`.


## Added 2026-11-12

- **Official-document (formal) print theme for the Market Brain.** `k_print.js` (Brain source) gained a third document
  style `formal` (now the default, stored in localStorage `spz.brain.prtheme`): white A4, black ink, thin rules — the
  admin Print-Report look. Print-settings also expose a chart "ink" choice (`spz.brain.prink`: `formal` deep hues vs
  `brain` bright). The formal cover (`coverFormal`) is plain ruled tables, not coloured cards; when the printed report is
  the price report only, the cover shows a per-asset forecast table (`pxCoverHTML` in `o_px.js`).
- **Gold & bitcoin price report is downloadable in one click.** The `px` tab (o_px.js `vPx`) now ends with a download
  bar (`.bz-pxdl`, buttons `data-pxdl="pdf|print|set"`) that builds the formal cover + full gold + full bitcoin document
  and saves a PDF without visiting the Print tab. `set` jumps to the Print tab for options.
- **PDF engine fix (applies to every Brain PDF button).** html2canvas 1.4.1 can't parse `color-mix()` / `color(srgb …)`
  (Chrome serialises mixed colours that way) and also threw `addColorStop non-finite` on some CSS gradients. `deModern()`
  in `k_print.js` (runs in the off-screen render copy inside `prep()`) rewrites every element's computed colour props to
  plain `rgb()/rgba()`, and in formal mode flattens leftover CSS gradients. Before this, the in-browser PDF was broken.
- **Forecast number box fixed.** The "now → 6M → 12M" chip in the forecast cards (and the macro-map header) used class
  `bz-fq`, which collided with another rule and rendered as a broken stacked box (the one in the user's photo). Renamed to
  `bz-hq` (`.bz-hq.st` on-screen = a clean horizontal pill with labels + arrows); the forecast range label `rg` → `bz-rg`.
  New on-screen styles are at the end of `assets/css/part-83.css` ("2026-11-11 (b)" block).
- A `PR_GUARD` script is embedded in every light/formal print document: darkens too-pale text for white paper and (formal
  only) flattens big tinted/gradient panels. Chart lines/text/legend swatches get a deeper shade via `inkify()` when
  ink = formal.
- Downloaded reports: new Mac folder `~/Documents/📄 SPACEZ REPORTS (เอกสารดาวน์โหลด)` for keeping the Brain PDFs (the
  browser still downloads to ~/Downloads first; this is just a tidy home for them). Not in the repo.
- Latest Brain sources archive: `brain-sources-2026-11-12.tgz` (same private folder on the Mac).

## Added 2026-11-13

- Loading screen v3 (`runBoot()` in `part-18.js`, styles "boot loader v3" at the end of `part-03.css`): glass card, logo in a
  progress ring, tagline (EN/TH), glowing bar, step dots; ring/bar/number glide with **time-based** easing (frame-based easing
  crawled when the page was busy). "Ready" only shows once the number is ~100.
- `part-01.js` (head, runs first): (1) `html.spz-pre` covers the very first paint for returning visitors so the bare page no
  longer flashes before the loader (CSS in `part-01.css`; runBoot removes it; 7 s safety timer). (2) `window.fetch` wrapper
  shares identical same-origin `data/*.json` GETs (each caller gets a clone, kept 60 s) — `data/backtest.json` used to be
  downloaded 3× per load (≈1.7 MB saved). (3) An IntersectionObserver pauses infinite CSS animations while they are off screen
  (class `.spz-anim-off`), ~150 were running below the fold.
- Mac (not in repo): `⚙️ อัตโนมัติ (AUTOMATION)/🗑 ลบรายงาน (CLEAR REPORTS).command` now covers TERMINAL/REPORTS **and**
  `~/Documents/📄 SPACEZ REPORTS (เอกสารดาวน์โหลด)` (list / delete all / pick folders, to Trash). The SYNC BACKUP command also
  copies `📄 SPACEZ REPORTS (…)` and `🔒 SPACEZ PRIVATE (…)` into `💾 TERMINAL BACKUP` with the same names (`SIDE` array).
- **Project manual** (2026-11-13): `📖 คู่มือระบบ (PROJECT DOCS)/` inside the Mac's TERMINAL folder (gitignored — it contains the
  Market Brain formulas; never publish) and mirrored into `💾 TERMINAL BACKUP` by the sync. Files `00_START_HERE.md` … `07_HOW_TO_WORK.md`
  + `SPACEZ_MANUAL_ALL_IN_ONE.md`: architecture, every file, every screen's formulas, the full Brain method, data pipeline, other apps,
  working rules. Update it when you change how something works.
- Later 2026-11-13: (a) Brain print — dark document style uses a white copy of the site logo (`PR_LOGO_WHITE` / `prLogo()` in
  `k_print.js`); formal and light keep the black logo. Sources archive `brain-sources-2026-11-14.tgz`. (b) **Markets 101**
  (`assets/js/part-87.js` + `assets/css/part-87.css`, loaded right after part-86): "รู้จัก 4 ตลาด" lessons — stocks, forex, options,
  crypto — each with a drawn SVG infographic, how you earn / lose, a worked example, key terms, a safe-start list, plus a comparison
  table. It is inserted into the Guided Mode page `#/guided` (the "แนะนำ" pill, top right) before its note; part-23 is untouched.
  Facts checked 2026-11-13: BOT has licensed no retail forex in Thailand; TFEX SET50 options = 200 THB/point, European.

## Added 2026-11-15

- **The Worker source left the public repo.** `line-qr-worker.js` (Cloudflare Worker `spacez-line-link`: logins, admin APIs, Quiet
  Value formula, Brain key + alerts) now lives only on the Mac in `~/Documents/TERMINAL/☁️ WORKER (Cloudflare)/line-qr-worker.js`
  (gitignored folder) and is pasted into the Cloudflare dashboard from there. It is in `.gitignore`. Git history was rewritten with
  `git filter-repo --path line-qr-worker.js --invert-paths` (force-pushed 2026-11-15; all commit hashes changed). It never contained
  tokens — every secret comes from `env.*`. A full pre-cleanup backup is in the private folder:
  `terminal-history-before-cleanup-2026-11-15.bundle` (`git clone <bundle>` restores it). Any old clone must
  `git fetch && git reset --hard origin/main` (never push from an old clone — it would bring the file back).
  To edit the Worker: edit the Mac copy, paste into the dashboard, keep it out of git.

## Added 2026-11-15 (later)

- **Faster home:** `scripts/fetch_market.py` also writes `data/market_lite.json` (= market.json without each stock's `c`
  closes, ~360 KB vs ~2.1 MB, plus a ready-made `home_line` for the home hero line; the market-data workflow commits it).
  part-26 loads the lite file on home + reading-only routes (`LITE_ROUTES`) and fetches the full file the first time any
  other route opens (it wraps `history.pushState/replaceState` to notice router moves). part-85 `ewLine()` uses `home_line`.
- **Search + app install:** `assets/js/part-88.js` + `css/part-88.css`: top-bar search button (also "/" and Ctrl/Cmd+K) over
  menu pages (`window.__spzRouteList()` in part-15), stocks in the snapshot and other SPACEZ sites. PWA: `manifest.webmanifest`,
  `sw.js` (network-first, cache only as offline fallback; skips cross-origin, Range, no-store and `.bin`), icons in
  `assets/icons/`. "Install as an app" in the palette footer and at the end of the SPACEZ apps pop-up (browser prompt when
  offered, otherwise iPhone / Android / computer steps).
- **Locks:** `earlysignal` and `quietValue` are admin-only (`ADMIN_ONLY_ROUTES`, earlysignal left `MEMBER_ROUTES`). The
  locked-page pop-up (`.cag-toast`, part-46 + part-30.css) is a card with the page name; its button remembers the page
  (`pendingRoute`, 10 min) and opens it after sign-in (on `spz:tier` / `spz:line` / `spz:acc` …).
- **Beginner course:** `assets/js/part-89.js` + `css/part-89.css` mount one chapter (`.spzc`) under the heading of Learn
  pages 01 stockclass, 02 basics, 03 start, 04 types, 06 signals, 07 guided (05 glossary untouched): course bar, lesson,
  SVG drawings, calculators (`CALC`: grow, trade, dca, value, size), quick check, "next chapter". Progress localStorage
  `spz.course.v1`, folded state `spz.course.fold`. Thai market facts were checked 2026-11-15 (see the header comment).
  The Stock Classroom lessons themselves were already public (Worker `/api/classroom/public`).
- **Economic calendar v2** (part-58 + end of part-40.css): calendar left (sticky), chosen day's schedule + this week right;
  feed times are UTC and are now shown/grouped in the visitor's local time; today pre-selected; "Today" button; legend.
- **Live outlook + shock watch:** `assets/js/part-90.js` + `css/part-90.css` read `data/brain.json` (raw FRED series only):
  a printed rule-of-thumb cycle reading sets `SPZ_CYCLE.live` (+ asOf, confidence), rewrites `OUTLOOK.ind/snapDate/disc/src`
  and each outlook scenario's watch list with live ✓ checks (part-15 exposes `window.__SPZ_OUTLOOK`). #/scenarios gets a
  "what the data points at now" strip (heat 0–3 per measurable shock, opens it via `__SPZ_SCENARIOS.open`). STATUS badges
  for outlook + scenarios are now 'mixed'.

## Added 2026-11-16

- **Brain gold & bitcoin charts** (`o_px.js` `pxChart`, sources archive `brain-sources-2026-11-16.tgz`): thinner, calmer lines in
  the style of the "gold vs real yields" chart — price 1.7, MAs 1, forecast 1.6 dashed, sample paths .8 at 28%, lighter fan,
  smaller markers, height 580 → 470. `cycleChart` lines 2 / 1.1.
- **Sign-in on first visit:** `maybeAutoOpenGate()` (part-46) now waits for the disclaimer however long it is read (it gave up after
  30 s) and for the loading screen (`.boot3`, + 1.2 s grace), then opens the gate once per tab session for basic visitors.
- **Reviewer tier** (ผู้ประเมิน — lecturers, deans, teachers, directors): its own tab in the gate, **same code as Editor**
  (`editorCodeMatches`), same rights (tier stays `'editor'`); sessionStorage `spz.role = 'reviewer'` changes the labels, lands on
  `#/home` and shows a gold "Reviewer mode" pill bottom-left (`.spz-rev-badge`). Logout clears it. Empty admin groups are hidden.
- **Admin panel tiles v2** (end of part-30.css): publish / reports / tools buttons as dark cards with a glowing icon tile and an
  animated gradient edge on hover (cyan-violet / amber-pink / emerald-cyan per group).
- Menu / admin developer card text: "Creator of SPACEZ TERMINAL" + "Elliott Wave Analyst · Fintech Web Developer" (part-15).
- part-88: search opens on mouse hover (260 ms); top bar is translucent navy glass with a gradient hairline; the bottom-right
  sign-in / status buttons glow on hover and show a preview card (`.spzd-card`, mouse only; click still opens the real panel).
- part-89: Stock Classroom chooser (`.spzc-hub`) shows ONE of the three tracks at a time — beginner course / 6 levels (part-84
  `#skStart`) / topic lessons — localStorage `spz.class.pane`.
- **Bubble Radar wide layout:** `assets/js/part-91.js` + `css/part-91.css` group part-40's flat blocks into sections on a 12-column
  grid (gauge | meaning, sticky risk shape | 5 signals, other signals, flows | money map, burst, playbook, archetypes | scenario
  link); re-runs after every part-40 repaint (it rebuilds with innerHTML). part-40 is untouched.

## Added 2026-11-17

- **Brain Summary tab polish** (sources archive `brain-sources-2026-11-17.tgz`). The "everything in one table" was broken —
  each value cell stacked into tall boxes — because part-84.css had a bare global `.v{display:flex…}` (Stock Classroom visual
  card) that also matched the Brain's `td.v` / `div.v`. It is now `:where(#skStart) .v` (same specificity). Also, at the end of
  part-83.css ("2026-11-17 Summary tab polish"): guide grid 3 columns, forecast cards 4 per row, rows of the big table with a
  coloured left edge by impact + tinted forecast cells, money-flow card sticky beside the long return list, section-title rules,
  mobile: "now → 6M" on one line, sticky first column in the table, no word-by-word wraps in the score block, BTC-USD no wrap.
  Heatmap header no longer prints the last month on top of the "latest" column (`n_ext.js`).

## Added 2026-11-17 (later)

- **Print the whole site (admin only):** `assets/js/part-92.js` + `css/part-92.css`, route `#/printall` (in `ADMIN_ONLY_ROUTES`
  and `NAV_HIDDEN`), opened from the admin panel Reports button `#cagBtnPrintAll` (hidden for editors). It visits every menu page
  (+ home), keeps only what is visible (text, lists, tables, SVG charts with colours inlined, canvases as images; no buttons,
  inputs, scripts, styles), adds both classrooms (part-65 `window.__SPZ_CLASSROOM_PRINT`: rooms / title / load with the admin key),
  the Market Brain "everything + all manuals" (`window.__SPZ_BRAIN_PRINT.html('all')` from k_print.js; its CSS + part-83.css are
  scoped under `.spa-brain` by `scopeCss`) and `IC_License.html`. Output: print / PDF (white A4, cover, contents, ref `SPZ-AL-…`),
  one .html file, or one .md text file for AI. Selection in localStorage `spz.printall.sel`. A full run takes ~45 s (~220 pages).
  `window.__SPZ_HTML2MD(node)` (DOM → Markdown) is shared with the Brain.
- **Brain print tab:** new first type "Everything + all manuals" (`all` in `PR_TYPES`) and a "Download as text (.md) for AI"
  button (`data-prmd`, `prMd()`). Sources archive `brain-sources-2026-11-17b.tgz`.

## Added 2026-11-17 (evening)

- **Bubble Radar:** the sticky "risk shape" radar no longer slides over the sections below — part-91 puts it and the 5 signals
  in one row box (`.bbx-pair`), so the sticky stays inside that row.
- **Top bar:** `.top-fixed .nav` has no background box any more (part-88.css end); the rounded `.nav-cluster` pill is the only surface.
- **Stock Classroom learning path (part-89):** the chooser is now "เรียนหุ้น 3 ขั้น" — step 1 beginner course (7 chapters) → step 2
  6 levels (part-84 `#skStart`) → step 3 lesson library (part-65 topic shell). Chapter 7 ends with "ไปขั้นที่ 2"; a band after the
  6 levels / the library (`.spzc-nb`, `data-pane-of`) links to the next step; any `[data-gopane="course|levels|topics"]` link opens
  the classroom on that step (`__SPZ_COURSE.goPane`). Chapter 5 "ตัวเลขสำคัญ" now exists (`CH.glossary`, mounted on `#glossary`
  above the terms) so every chapter has a "next" button.
- **Course pill (part-89 `pillMount`):** once the course bar / path is scrolled past, a pill like the Market Brain tab pill appears top
  left (after the LIVE chip, before the nav pill; below the top row when there is no room): ‹ chapters › and ▾ for the whole path
  (7 chapters + step 2 + step 3). Classes `.spzc-tp`, `.spzc-tpm`.
- **Guided page (#/guided):** order is chapter 7 → Markets 101 (`#markets101`) → the 10-step tour folded into one card
  (`.spzg-tour`, localStorage `spz.guided.tour`) → the note. part-23 still drives its own elements inside the card. Emoji → line icons
  in part-23 (`GM_IC`, `gmIc`, `gmIcG`) and part-87 (`mk4-svg`). The Stock Classroom page no longer draws the candle/price-line
  background (`.ewv-page-stk .ewv-pagebg` hidden). A shared "course page skin" for #basics / #start / #guided and the lesson-library
  sidebar is at the end of part-89.css.
- **Executive board (admin only):** `assets/js/part-93.js` + `css/part-93.css`, route `#/board` (ADMIN_ONLY_ROUTES, NAV_HIDDEN): site
  numbers, data freshness (HEAD + Last-Modified of data/*.json), admin shortcuts, a to-do list (localStorage `spz.board.todo`). Menu:
  third card in the special block (`boardItem()` in part-15); the block is now titled "พื้นที่ผู้บริหาร · แอดมิน · Editor · ผู้ประเมิน" /
  "Executive suite · Admin · Editor · Reviewer".
- **Sign-in tabs:** order LINE · Telegram · Member · Reviewer · Editor · Admin; reviewer tab gold gradient; reviewer pane text a bit
  bigger (end of part-30.css, uses `:has`).
- **Developer card (part-15 `bioCard`, end of part-03.css):** black-hole disc removed; shooting stars (`.dev-meteors`), pointer light
  (`.dev-spot`, `--dmx/--dmy`), aurora hover per link button (IG pink, FB violet, links green) instead of plain blue.
- **Dock preview cards (part-88):** close as soon as the pointer leaves button + card (140 ms grace, pointermove watchdog, scroll/blur);
  the ring lingers ~1 s and fades (`.spzd-fade`). Switching buttons no longer leaves the old one glowing.
- `#printall` / `#board` sections use the site's 130px top padding; their inner cards are `div`s (a nested `<section>` picked up the
  global section padding).

## Added 2026-11-17 (night)

- **Course pill (part-89):** shows only while a course page is the active route (follows the router via `__spzNav.at()`, polled every
  400 ms — the site menu moves with pushState, no hashchange) and sits on the same line as the nav pill (`--cp-t`).
- **Page 2 (#basics):** under chapter 2 the old page's repeats (what a share is, the four first-order words) and the four link boxes are
  hidden; account opening + broker apps + the "5 checks" tab sit in one folded card (`.spzb-more`, localStorage `spz.basics.more`).
  Page 5 (#glossary) gets a title card above the 44-term explorer (`.spzc-libh`) and the library card look.
- **Search (part-88):** opening by hover is a "peek" (`.spzq.peek`) that closes when the pointer leaves the button + box; a click or typing
  pins it. New ✕ button (`.spzq-x`).
- **Sign-in tabs:** the reviewer tab is gold only when selected.
- **Board (part-93):** two tabs — "โครงสร้างองค์กร" (shareholders → board → CEO → six departments; names editable, localStorage
  `spz.board.org`, tab in `spz.board.tab`) and "แผงควบคุมเว็บ" (the earlier cards).
- **Tools modal v2:** `assets/js/part-94.js` + `css/part-94.css` (loaded after part-93): one-screen layout for Position size / Currency /
  Wealth builder, example numbers filled the first time, recalculates 300 ms after typing (presses the tool's own button), a price
  ladder under the position-size result (`.t2-ladder`), Paper Trading folded (`.t2-fold`). The calculators themselves are untouched.
- **Membership (part-52 + end of part-36.css "MEMBERSHIP v2"):** big demo / under-development notice (`demo` + `demoSub` copy), plan cards
  with an accent per plan (`--acc`), pointer light (`.mem-spot`), animated edge, check icons, "คุ้มที่สุด" ribbon on Pass; stats no
  longer reset to 0 on repaint; the section is inserted before the footer.
- **Footer + route strip (part-88):** the footer is kept after the last `body > section[data-route]` (some screens appended their section
  after it, so it showed at the top); the old `#v8Bar` "back · page name" strip is hidden (it showed through the see-through top bar).

## Added 2026-11-17 (late night)

- **Board (part-93) v3:** header with a founder card (avatar, shares % / votes %); three tabs — โครงสร้างองค์กร (owner level now built from
  the cap table: founder node with "สิทธิ์ผู้ก่อตั้ง" badge + other shareholders when the founder holds < 100%), **อำนาจผู้ก่อตั้ง**
  (founder-control planner: 100/75/51/50/25/5% or a slider, investor share type = ordinary / preference 10 shares = 1 vote /
  non-voting; rings for shares vs votes, verdict, the four resolution checks, six control tools, a legal note — state in
  localStorage `spz.board.ctrl`), and แผงควบคุมเว็บ. Thai CCC facts used (checked 2026-11-17): ordinary resolution = majority, special
  resolution ≥ 3/4 of votes present, directors removable by the meeting unless the articles/SHA add protection, preference shares
  may carry fewer votes. Shown as general information, not legal advice.
- Admin panel: new Tools button `#cagBtnBoard` ("บอร์ดบริหาร", hidden for editors) → `#/board`.
- Menu special block: the three cards stay full colour for everyone (no grey lock look inside `.np-feat`); one line under the title
  (`.np-feat-lock`, part-93 `featLock()`) says "ล็อกไว้ · เฉพาะแอดมิน Editor และผู้ประเมิน" for visitors. Access is unchanged. The
  board card text is now "โครงสร้างองค์กร · คณะกรรมการ · ฝ่ายงาน".

## Added 2026-11-17 (d)

- **Board v4 (part-93):** one page "โครงสร้างและอำนาจ" with six fold-open sections (`.bd-s`, state localStorage `spz.board.open`):
  org chart (count chips, each department opens 4 sub-teams `SUBS`, 3 board committees `COMMIT`), founder-control planner,
  dilution path (Seed → A → B → IPO, `ROUNDS`), 6 "what if" scenarios (`SCEN`, `spz.board.scen`), 5 real cases (`CASES`: Jobs,
  Altman, Zuckerberg, Huang, Musk), board size + 6 sample clauses (`CLAUSES`). Second tab = the web dashboard. "พิมพ์เอกสาร
  โครงสร้างบริษัท (A4)" (`printDoc()`, iframe) prints an official company-structure document (ref `SPZ-OR-…`; founder name optional,
  `spz.board.prname`). Facts as of 2026-11-17; general information, not legal advice.
- **Print guard (end of part-92, `window.__SPZ_PRINTGUARD`):** anyone who is not the admin (Editor, Reviewer, member) prints drafts:
  red diagonal "ฉบับร่าง · ไม่ใช่ฉบับจริง" on every page + a red "พิมพ์โดย: <role>" line at the top; report codes are `SPZ-XX-DRAFT`
  (no serial) — part-70 `make()` / `forPrintReport()` return `G.ref(code)` when limited. Ctrl/Cmd+P on the site: `html.spz-pdraft`
  `@media print` rules hide the Market Brain page (notice instead), the Elliott Wave lesson nav and all but the first 3 blocks of an
  open lesson, and floating widgets. API: role / who / limited / ref / texts / docCSS(sel) / docMark / withMark(html).
- **Brain print tab for limited roles** (k_print.js, sources archive `brain-sources-2026-11-17c.tgz`): only `PR_OPEN` types
  (brief, weekly, handbook, custom) and `PR_OPEN_SECS` (sum, over, cal, hb); red notice `.bz-prlim`; no .md button; preview + print
  frame get `withMark`; the PDF gets a canvas watermark per page (`prMarkPng`). The px tab one-click report bar is admin-only.
  Print Report (`#/printreport`) stays admin-only (it needs the admin key).

## Added 2026-11-18

- **Reviewer evaluation form** (`assets/js/part-95.js` + `css/part-95.css`, loaded after part-94): Print Report (#/printreport, part-49)
  type `review` (button `typeReview`, panel `revWrap`, `revMount()`; renders before the admin-key gate because it needs no server data;
  code `RV` in part-70 `PR_CODES`). `window.__SPZ_REVIEWFORM` = label / formHTML / sheetHTML({serial, logo, qr}) / handleInput / handleClick.
  Six sets (`SETS`: expert finance, teaching, UX/UI, technology, general, custom) + the owner's own items, pages to review (`SCOPE`),
  note / focus text, optional developer name (empty = her name in the page language), reviewer prefill, toggles (issue log, QR, sign-in
  code box, developer signature). A4 form: work info, reviewer info, 5-level + N/A rating table, issue log, comments, score box with
  the usual Thai mean bands (4.51–5.00 …), overall / recommendation ticks, signatures. Settings in localStorage `spz.review.form`.
- **Reviewer form v2 (later 2026-11-18):** class `.pr-rv2`, localStorage `spz.review.form.v2`. Default set `full` ("ฉบับสมบูรณ์", 7 groups /
  28 items, N/A for anything outside the reviewer's field); site address = `terminal.spacezblack.workers.dev` (QR too); part "how to use
  the site" (4 sign-in steps, code box, tips, table of each part + how to reach it by menu number); terms + PDPA B.E. 2562 notice +
  consent-to-quote ticks; short tick-box issue log (3 rows); Thai formal signature block (ลงชื่อ / ( ) / ตำแหน่ง / วันที่) lower on the
  page, result + signatures kept on one page. Optional sign-in code to print is memory-only (never saved). ~4 A4 pages, checked for
  overflow. Menu numbers in `SCOPE` (01, 08, 10, 31, 35) must follow part-15 if the menu order changes.

## Added 2026-11-19

- **Stock Universe v2** (`assets/js/part-77.js` + `css/part-77.css`, rewritten; old v1 is in git history): the owner's "Second Brain"
  look. Black-and-white star map: sectors = labelled clusters ("Technology · 75 stocks") on a ring around an Interstellar-style black
  hole (cached sprite `bhSprite(R·DPR, tilt)`: glow, back disk, lensed halo, shadow, photon rings, front disk, lens flare + moving disk
  specks), constellation lines = correlation of ~6 months of daily returns (`corr()`, 2 per stock inside a sector + up to 70 strong
  cross-sector pairs), grey smoke clouds, 5 faint orbit rings with comets, background sky. UI: title + live fps (top left) / back pill
  in a sector, "Overview" pill (top centre), "Stocks" pill (top right) → side panel (search, picker, All/US/TH, white vs 1M colour,
  card for a stock: price, 6-month chart + 50-day avg, plain-words summary, "moves together with" links, key numbers, 52w range,
  "Count its waves" → `__SPZ_AUTOWAVE_OPEN`; card for a sector; "how to read" card), small bottom toolbar (− + ↺ ⏸ ⛶), hover tooltip.
  Click a star → fly into its sector (camera aims 64% of the way so the hole stays in view) and light up its 6 closest movers.
  Opening move: edge-on view → full map. The loop runs only while the page is shown (500 ms watcher); it rebuilds once when the full
  market.json (with closes) replaces the light file. Stage has `data-nolc` (light-theme guard skips it). Test helpers:
  `__SPZ_UNI_POS(sym)`, `__SPZ_UNI_DBG()`. Route is still locked for basic visitors as before.
- **Pro skin** (`assets/js/part-96.js` + `css/part-96.css`, loaded after part-95): the Market Brain look (navy glass, spinning
  cyan → violet → pink → amber edge) on (1) the top-bar cycle pill `#spzCyc` — fixed-width label viewport `.cyc-vp` (the date
  scrolls inside it, `.cyc-mq`), a light that runs round the edge, and a glass chooser with a colour dot + one-line meaning per phase
  (`.cyc-bi/.cyc-bt/.cyc-bd`, `PH_DESC`); (2) a "30-second summary" hero `.pzx-hero[data-pzx=…]` at the top of #daily, #outlook
  (menu 11), #flow (menu 12) and #bubble (live snapshot: breadth, VIX, yields, curve, sector flows, risk-on vs safe havens);
  (3) Bubble "brain": which signals push / hold the score, points to the next level, triggers (VIX, credit, breadth, S&P 1M) and a
  valuation × trigger verdict; (4) new SVG infographics for the four stock types in #types (`VIZ`, swapped into `.arch-viz`);
  (5) card restyles for #daily, #outlook, #flow, #desk, #bubble (CSS only). part-91 now skips `.pzx-hero` when it looks for the
  Bubble body.
- **Decision Desk engine (part-22):** names not in `META` now take market from the live currency and sector bucket from Yahoo
  sector/industry (`bucketOf`), live fundamentals replace the typed ones, a fifth leg `t` = live price trend (3-month move rank,
  200-day line, RSI) is in every preset, `whyText` warns when the trend is weak, the 5-name summary keeps at most 2 per sector,
  and the desk repaints on `spz:snapshot` once live data arrives.

## Added 2026-11-21

- **Top bar:** the cycle / date pill has no running light any more; neutral glass colours (the phase shows only in its dot,
  `--cycc` set by part-96 `chipCol()`); every control in the nav pill is 34px high with an even 6px gap to the pill edge
  ("2026-11-21 top bar tidy" block at the end of part-96.css).
- **Announcements v2** (`assets/js/part-97.js` + `css/part-97.css`, after part-96): decorates the three surfaces part-03 / part-39
  build — centre popup (`.spz-ann-modal.ann2`), strip under the top bar (`#spzAnnounceBar.ann2`), card over the portfolio popup
  (`#spzShockPopup.ann2`): Brain glass + spinning edge, icon tile, "SPACEZ TERMINAL · ประกาศอย่างเป็นทางการ", posted date,
  "รับทราบ" button (clicks the original close = dismiss). Opening / dismiss logic is untouched.
- **Official letter** (`assets/js/part-98.js` + `css/part-98.css`, after part-97): Print Report type `letter` (button `typeLetter`,
  panel `ltWrap`, `ltMount()`, code `LT` in part-70). `window.__SPZ_LETTER` = label / formHTML / sheetHTML(ctx) / handleInput /
  handleClick / fit / png. 7 purposes (`TPL`: eval, expert, trial, thanks, intro, invite, blank) fill subject + body; texts are
  kept per language in localStorage `spz.letter.v1`. Thai official-letter layout on one A4 page (794×1123 px, own margins; doPrint
  adds `@page{margin:0}` + `body.spz-print-letter`), looks classic / modern, seal, QR, "ด่วน" stamp. `fit()` shrinks the type
  (`--ltk`) when the text is long and zooms the preview to the column. Pictures: A4 PNG (html2canvas) and a 1080×1920 story PNG.
  Later 2026-11-21: logo shown plain in the centre (no ring); the organisation block (name, what it is, website, IG) is top right
  (the made-up "Office of the Founder" line is gone); the round "SPACEZ · OFFICIAL" seal was removed (no registered company seal);
  the urgent stamp is now the Thai speed class (`urg`: ไม่ระบุ / ด่วน / ด่วนมาก / ด่วนที่สุด) in red bold above "ที่", no letter-spacing
  (it pushed the tone mark off its letter); the "modern" look is white paper with a navy → gold top bar, logo + name on the left
  (gold divider) and a light footer, not the dark navy band.
  Later still (c): the faint watermark ring is gone; new purpose `brain` (expert review of the Market Brain's graduate-level
  content) which turns on **page 2** (`page2()`, D.guide): how to sign in (site → Sign in bottom right → Reviewer tab → menu →
  Executive suite → Market Brain), an optional sign-in box (D.acc; user name saved, the code `ACC_CODE` is memory-only) and a
  table of the parts to review. Page 2 is never in the PNGs. Letter date can be typed (`D.date`, empty = today). **Signature**:
  upload a picture (white paper removed + cropped by `sigClean`) or draw it (`sigPad`); stored ONLY in this browser
  (localStorage `spz.sign.v1`, `window.__SPZ_SIGN` get/set — never in the repo: the repo is public); hidden on the story picture
  unless `D.sigStory`. part-95's developer signature line uses it too. Ten signature designs for the owner were made as PNGs
  (Mac private folder `🔒 …/ลายเซ็น (SIGNATURES)/`), not committed.
  2026-11-22: 16 more purposes (23 + blank) — school, research, data, sponsor, interview, promo, speaker, meeting, class, partner,
  appoint, followup, report, certify, launch, maint — each with a group `g` (ask / invite / work / notice / own); the panel shows
  group pills (`TPL_G`, open group `D.grp`) and only that group's cards. Picking a purpose turns page 2 on only for `brain`.
- **Market Brain** (sources archive `brain-sources-2026-11-21.tgz`):
  - print covers: the "Market score 30/100" box is now a "market weather" card (`wxCard` / `wxDial` in k_print.js: half-dial whose
    arcs follow the real bands 0–30–44–56–70–100, weather in words + icon, what to do); band bar has weather icons.
  - **Asset price forecast** (was "Gold & bitcoin"): `o_px.js` handles 8 assets — gold, btc, oil, dxy, spx, ndx, set, usdthb
    (`PX_ORDER`, `PXN`, `pxLive` per asset, `pxDay`, `pxNote`); pieces the walk-forward test switched off are listed instead of zero
    rows; S&P / oil / dollar show a "second opinion" from the Brain's macro forecast; "PDF · this asset" / "PDF · all assets"
    (`PX_ONE`); the price-only cover is one compact table (`pxc-all`). `scripts/brain_px.py` has a per-asset `CFG` (tuned by the
    same walk-forward: gold no seasonality, bitcoin no momentum, oil/SET/THB mean reversion only, S&P/Nasdaq trend + drift) and a
    fallback: a horizon whose rules lost to "no change" gets centre = today's price (`fb`). SET history = TDEX.BK scaled to ^SET.BK
    (Yahoo serves no SET history). The new asset key for USD/THB is `usdthb` (`px.thb` stays the FRED rate for baht conversion).
- **Telegram alerts v2** (Worker, Mac copy only — backup `line-qr-worker.before-2026-11-21.js` next to it): `brainAlertRun` now also
  sends market moves (`BA_MKT`, two levels per session), econ heads-up + market reaction (snapshot of ES=F / ^TNX / DXY / gold),
  news (4 RSS feeds, keyword + holdings score ≥3, max 3 an hour, seen list in KV `brain:alert:news`), US close wrap (05–09 Thai,
  Tue–Sat) and Thai close wrap (17–20, Mon–Fri); one message per chat per run; 23:00–07:00 silent. Per-chat switches in KV
  `brain:alert:prefs` via `/alerts`, `/moves|econ|news|wrap on|off` (`baCommand`, called from the Telegram webhook). Quotes use
  `range=1d` so the day change is vs the previous close. The user must paste the new Worker into the Cloudflare dashboard.

## Added 2026-11-22 (Market Brain, sources archive `brain-sources-2026-11-22.tgz`)

- **Macro Lab tab** (`macro`, after World outlook; new source `y_macro.js`, built between `x_smart` and `f_pf`; CSS block
  "2026-11-22 (c)" at the end of part-83.css, class prefix `bz-mx-` — plain `ml-` collided with part-81/part-69). Everything is
  computed in the browser: NY Fed yield-curve probit, Sahm → logistic, Chauvet–Piger, warning checklist and a factor probit blended
  30/20/15/15/20 into 12-month recession odds; dynamic factor model = PC1 of 8 monthly FRED series (ragged edge by least squares) +
  bridge equation to GDP vs GDPNow; local-linear-trend Kalman filter on core PCE (variances by MLE grid) with a 12-month path;
  Taylor (1993) / balanced / inertial rules (r* 1.0, u* 4.2, Okun ×2) vs the Fed rate; NFCI + stress gauges by percentile;
  2-state Gaussian HMM (Baum–Welch) on weekly S&P 500 returns; CAPE, excess CAPE yield, cap-weighted forward E/P (US, Thai vs BOT);
  world diffusion indices + phase odds. Top hero: composite score −100..+100 (dial), verdict, 6 KPI tiles, rule-based asset-mix
  tilt (`mlAlloc`), 6M/12M price table from `px`, sectors and stocks from the World outlook engine. Added to print types
  all / full / forecast and to `GUIDE` (appended at the end — vGuide uses fixed GUIDE indices).
- **World outlook scenario cards:** each signal shows a plain name, the rule ("เกณฑ์: …"), today's value and ผ่าน / ยังไม่ถึง
  (`watchList` returns [name, value, met, rule, key]; meanings in `WSIG`); 5 groups / 3 stocks per market / 3 trims; new
  "จากรายชื่อขั้นที่ 2" chips (`s2Link`: the step-2 main list checked against each scenario with `stockEdge`); a shared
  "วิธีอ่านการ์ดฉากทัศน์" fold (`sigHelp`). Copy bar has a second row "คัดลอกแบบมีคาดการณ์" (`fcCopyText`: top 10 overall / US /
  Thai / both, with world phase, scenario odds, index 6M/12M from `px`, lean toward/away, per-stock expected lead, rough 6M
  estimate incl. the market, how it earns, stop-loss, grades) + a preview `<pre>`.
- **Track record tab:** model cards on a balanced 12-column grid (`trSpan`: 7 → 4 + 3 wide, 3 + 2 + 2 medium); the lone last
  chart (oil) is full width (`.bz-trwide`).
- **Tabs:** `.bz-tabs` buttons are round pills (active looks like hover).
- Mac REPORTS folder re-organised (not in repo): new review / letter (+ รูปภาพ) / company-structure / whole-site / drafts folders,
  market-brain split into 1 MB · 2 PX · 3 SP · 4 HB · 5 MG; `จัดรายงานเข้าโฟลเดอร์.command` knows RV, LT, OR, AL, PX, SP, HB,
  SPZ-XX-DRAFT and SPACEZ-letter-*.png.

## Added 2026-11-22 (later, sources archive `brain-sources-2026-11-22b.tgz`)

- **"Print this page / PDF" on every Brain tab** (`f_pf.js` meta row, button `[data-bzprint=<tab>]`, class `.bz-prthis`): sets
  `PR.type = 'custom'`, `PR.secs = {<tab>:1}` and opens the Print tab, so the preview / PDF is the cover + that one page. Shown only
  for tabs in `prSecs()` (limited roles see it only on their open sections).
- **Cover score is no longer a dial.** `wxCard()` in `k_print.js` now returns a minimal "score plate" (`.sp`: small-caps label,
  thin 56px numeral, weather word + icon, hairline five-band scale with a tick, advice line) and both covers use it (formal
  `coverFormal` and light/dark `coverHTML` → `.cv-score.sp-host`). `wxDial()` is kept but unused. Plate CSS lives in the doc CSS
  string next to the old `.wx-*` rules.
- **Macro Lab in documents:** `vMacro(pr)` sets `ML_PR`; in print the hero shows `mlPlate()` instead of the dial, "How it is
  calculated" folds and the model table are open, and the doc CSS strips the animated mesh / dot grid / gradient-clipped heading
  (html2canvas can't draw them), flattens the hero and makes the plan grid 2 columns (`grid-auto-flow:dense`). PDF tested (10 pages).

## Added 2026-11-23 (sources archive `brain-sources-2026-11-23.tgz` — saved to the Mac once it is online)

- **Turn-signal popup** (`#spzAlertBar`, part-30.js `buildBar` / `paintBar` + end of part-12.css): always-visible ✕ (`.ab-x`),
  a little smaller on desktop, and on phones (≤760px, class `cmp`) a slim one-line bar — tap it for the full text + buttons
  (`open`, pauses the auto-hide). Dismiss / auto-hide logic unchanged.
- **Macro Lab back-test** (section 9 of `y_macro.js`, `mlBacktest`): the composite score rebuilt month by month from each piece's
  value at that month (checklist left out; missing pieces skipped, weights re-normalised), S&P 500 forward 1/3/6/12-month returns,
  table by score band, rank IC of the score and of each piece, and a "follow the model" test (S&P share = the Balanced stock weight
  of `mlAlloc`, rest in cash at the Fed rate) vs fixed 55% and 100% S&P. Finding on 2012-01…2026-09: score IC ≈ −0.37 (6M) /
  −0.47 (12M) — low scores came before rebounds; only inflation had a positive IC. The page says so plainly ("describes the
  economy, not a sell signal"), and the hero verdict now has a "History" line for today's band. The model itself was NOT re-tuned
  (in-sample, 1 recession) — ask the owner before changing its weights or sign.
- **One-stock report tab** (`stk`, after Macro Lab; new source `z_stock.js` built between `y_macro` and `f_pf`; `wireStk(slot)` in
  f_pf; CSS "2026-11-23 (e)" at the end of part-83.css, prefix `bz-sk-`): ticker box with a datalist of all 555 stocks + today's top
  picks, header (price, 1M/3M, 52-week range, rank in the World outlook main list), Brain score plate 0–100 (same mix as the world
  picks), 1-year chart with 50/200-day averages + stop + analyst target (fetches the full market.json once when the Brain got the
  light file), key numbers, report card stars (`card()` from d_port), five factor grades, edge by world phase (`stockEdge`) with
  today's odds, rough 6/12-month estimate (index forecast from `px` + expected lead, ± its own volatility), trailing stop, 1%-risk
  position size, "Count its Elliott waves" (`__SPZ_AUTOWAVE_OPEN`). Selected ticker in localStorage `spz.brain.stk`. Printable via
  "Print this page / PDF" (in `PR_SECS`) and in `GUIDE`.

## Added 2026-11-23 (later, sources archive `brain-sources-2026-11-23b.tgz`)

- **Official documents v2 (part-98, `__SPZ_LETTER.v` = 2):** 64 kinds in 9 groups (`TPL_G`: ask, invite, work, notice, memo, cert,
  ann, mou, own) and six layouts (`fmt`): external letter (default), `memo` บันทึกข้อความ, `cert` หนังสือรับรอง, `ann` ประกาศ,
  `order` คำสั่ง, `mou` (MOU / NDA: two parties + two witnesses, `mouSign`). Blanks are **slots**: `{key}` tokens in a template's
  texts, defined in `sl` (`S(k, label, options, {m multi, num numbered, def, ph, dots})`, shared option sets `O`); `{A}` / `{Apos}`
  = the signer's name / position. Choices live in `D.sv['<tpl>:<key>']` ({i, m, o:{en,th}}); `slotSet()` rebuilds texts not edited
  by hand (`D.ed[lang][field]`) and swaps old→new words in edited ones. A text with several lines becomes one paragraph per line
  (`paraL`), and a document longer than one A4 page flows onto page 2, 3 … (`flowFrom`, "- 2 -" at the top). `openGroup(g)` is used
  by part-99. Templates marked `legal:1` show a "not legal advice" note.
- **CEWA credential (part-70 `window.__SPZ_CRED`, localStorage `spz.cred.v1`, OFF by default):** CEWA (all three EWI exams passed) or
  CEWA-M (Master: Exams II and III ≥ 90%), optional year + number. Ticked → the analyst card (Print Report, Before/After, analysis,
  briefing, comparison, watch card) shows "Name, CEWA" + a badge line; letters (`credHTML`), the reviewer form (part-95 developer
  signature) and the Market Brain print analyst block (k_print `analystBlock`) show the line too. The switch sits next to "ใส่ชื่อ
  นักวิเคราะห์" everywhere (`makeCredToggle`) and as a fuller box in the letter form (`formHTML`). Turning it on also turns the analyst
  card on. The analyst card is never appended after letter / reviewer-form sheets (`prepPrintReport` skips `.pr-lt`, `.pr-rv2`).
- **Print Report v2 (`assets/js/part-99.js` + `css/part-99.css`, after part-98):** the old row of type buttons is hidden (`.p99-old`)
  and replaced by a chooser card (current type + "เปลี่ยน ▾" → 4 tabs of cards: market / official documents / classroom / elsewhere;
  catalogue `CAT`). New report types through part-49's new hook `window.__SPZ_PR_EXT` (rendered before the admin-key gate;
  part-49 also exposes `window.__SPZ_PR` = { type(v), repaint(force) } and fires `spz:prpaint`): `brief` (Institutional Brief inline —
  part-57 `__SPZ_BRIEFING.data/label`), `cycle` (SPZ_CYCLE + `__SPZ_OUTLOOK` + sector flows), `compare` (2–5 stocks, 20 numbers, best
  per row), `stock` (fact sheet: 52-week range, 1-year chart with 50/200-day lines from `c` closes — fetches data/market.json once if
  only the lite file is loaded — key numbers, plain words). Codes BR / CY / CP / SF in part-70 `PR_CODES`. Settings localStorage `spz.pr99.v1`.
  CSS class names in the new sheets start with `p99-` (watch out: `.p99-ct` is the chooser's text box).
- **Admin panel Reports group:** the "Compare Stocks PDF" and "Institutional Brief" tiles were removed (both are Print Report types
  now); the Print Report tile reads "พิมพ์รายงาน · เอกสาร (ทุกแบบ)".
- **Market Brain tabs:** no tab keeps its own border any more (the Macro Lab one did); hover and the open tab share one ring
  (end of part-83.css "2026-11-23 tabs").
- **Journal admin row buttons (end of part-39.css):** round pills; TP/SL and right/wrong pairs in one tray. A global `.sl` rule from
  part-84 (stock classroom list row: display:grid 28px 1fr auto) used to hit the "โดน SL แล้ว" button — it is reset under `.jed-row-actions`.

## Added 2026-11-23 (night) — other people's signatures

- **Official documents (part-98):** "ช่องเซ็นของคนอื่น" section in the form. (1) Co-signers next to the owner: 0 / 1 / 2 people,
  count remembered per kind (`D.coT[tplId]`), names / positions shared (`D.co[0..1]`, empty = dotted line); on the sheet they sit left of
  the owner's own signature (`.lt-signs.n2/.n3`). (2) `RS` kinds get a box on page 1 for the other party: `approve` (m_approve,
  m_budget: อนุมัติ / ไม่อนุมัติ + signature), `seen` (m_report, m_incident), `ack` (m_assign, o_assign), `ackList` (o_team, o_review:
  sign-off table built from the p2 lines); name / position `D.apN` / `D.apP`; switch off per kind `D.rsOff`. (3) `RP` kinds (22
  invitations / requests) add a **reply-form page** (แบบตอบรับ, `rpPage`): reply-to ref + date, respondent lines (prefilled from the
  recipient fields), tick options per kind (`RPX`), notes, signature, "send back by" (`D.rpDue`) + contact; switch off per kind
  `D.rpOff`. (4) MOU / NDA witness names `D.w1` / `D.w2`. All styles at the end of part-98.css ("2026-11-23 (b)").
- **Certificate (part-49):** optional second signature column (e.g. school director), kept only in this browser
  (localStorage `spz.cert.co`, not sent to the certificate server); class `.pr-cert.co2`.
- **Student evaluation (part-49):** new option `parSign` = parent / guardian signature line (`.pr-ev-signs.three` when the student
  line is on too).

## Added 2026-11-29

- **Before touching the chart in a new session:** read the Mac chart folder's `📖 คู่มือ SPACEZ Chart (MANUAL).md` (Thai) and `CLAUDE.md`; the source pieces + `build.sh` + `obf.json` are in `📦 โค้ดต้นฉบับ (SOURCE)/chart-src-<latest>/` (`sh build.sh` → `app.pack.gz` → encrypt into app.bin). Never commit app.js / app.min.js / app.protected.js / app.pack.gz.
- **SPACEZ Chart app lives in `chart/`** → https://spacez001.github.io/TERMINAL/chart/ (TradingView-style chart with Elliott
  Wave tools, own PWA: `chart/index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.json`, `icons/`, `vendor/`). The **source is on
  the Mac** in `~/Documents/📈 SPACEZ CHART (แอปวิเคราะห์กราฟ)` (its own CLAUDE.md / README / WORK_LOG); `chart/` is only a copy —
  edit there, copy the files here, `git add chart` (do not `git add -A`), commit, push. Its service worker uses the cache prefix
  `spacez-chart-` because this site's `sw.js` deletes every other `spz-…` cache. It reads `data/market_lite.json` / `market.json`
  for stock closes (same origin). No keys in it: OANDA / other paid feeds go through a Cloudflare Worker secret. Version 4.21.7 (piece `p9zz_v4190.js`: timeframes + door to TERMINAL in the opened island, how long an account lasts; see "Added 2026-12-31 (i)"; 4.18.0: pieces `p9zz_v4180.js` light wave assistant + upgrade card + greetings per rank, `i` hide an indicator at its name, `p` the phone screen; `p9zz_v4150s.js` two places, `p9zz_v4160.js` island pictures, `b` how it moves, `c` the stage, `d` festivals + announcements, `e` console pages + profile card, `p9zz_v4170.js` lock a selection + saved picture + frames, `p9zz_v4170b.js` users page, `p9zz_v4120b.js` music + sounds, `p9zz_v4130.js` ranks + sign-ups; see "Added 2026-12-31 (c)", "(e)", "(f)", "(g)" and "(h)"; 4.11.0: new pieces `p9zz_v4110.js`, `p9zz_v4110b.js` — rights per rank / per account, black-hole effects, three backgrounds; see "Added 2026-12-31 (b)"; 4.10.0: new pieces `p9zz_v4100.js`, `p9zz_v4100b.js` — living black hole, Singularity plan, Free draws waves without being told targets; see "Added 2026-12-29"; 4.9.2: new piece `p9zz_v492.js` — the wide wave assistant can fold its left side; the tree has three views; see "Added 2026-12-27 (morning)"; 4.9.0 + 4.9.1: new piece `p9zz_v490.js` — the wave assistant card grows to the right with one big button, richer structure tree; see "Added 2026-12-27"; 4.8.1: new piece `p9zz_v481.js` — easy version of the positioning pane + colours behind the candles + guided tour; see "Added 2026-12-26"; 4.8.0: new piece `p9zz_v480.js` — CFTC positioning pane + card; see "Added 2026-12-25 (d)"; 4.7.0: new piece `p9zz_v470.js` — wave assistant v4; see "Added 2026-12-25 (c)"; 4.6.1: next-step levels in the Brain summary, news 21 days ahead; 4.6.0: new pieces `p2e_v460.js`, `p9zz_v460.js`, `p9zz_v460b.js`, `p9zz_v460c.js` — live spot gold, history to 2004, points locked to their candle, market icons, Market Brain summary + institutional desk; see "Added 2026-12-25 (b)"; 4.5.3: new piece `p9zz_v453.js` — undo / redo pair in the top row + whole new step history, island moment mark → SPACEZ word → market + price; see "Added 2026-12-21"; 4.5.2: new piece `p9zz_v452.js` + the degree ladder in `p9zz_v451.js` — island logo moment redone (mark alone, eclipse rise), Interstellar black hole + gas-cloud Milky Way / Nebula backgrounds, pro scan HUD, technique helper admin-only, wave assistant admin + editors, clock always on, Critical Level price-label word; see "Added 2026-12-17 (late night)"; 4.5.1: new piece `p9zz_v451.js` — one ALT button with two tabs, whole-count label side / horizontal line, degree colour ladder, finished island logo moment; see "Added 2026-12-17 (night)"; 4.5.0: three new pieces `p9zy_v450.js` (orders, whole-count label, path effects, rounded boxes), `p9zy_v450b.js` (island + techniques), `p9zy_v450c.js` (ranks + admin console) and one line in `p9zt_v445.js` (the phone island also leaves the bottom for `#admPage`, `#propPanel`, `#tqTour`) — see "Added 2026-12-17"; 4.4.9: new piece `p9zx_v449.js` — (1) **drawings follow the account across devices** (admin + every username account; code / LINE / Telegram sign-ins stay local): Worker `POST /api/chart/sync` (see 'Added 2026-12-16 (night)'); client `CS9` (the name `SY` was taken by p9zn), keys `set|market|id`, merge by `updated` + tombstones, FNV hash of each drawing without `updated` decides what changed, state per account in localStorage `<LS_KEY>.sync` {rev, known, tomb}; pull 3.5 s after start / every 90 s while visible / on focus / online, push 6 s after a save (at most every 15 s) and a keepalive push on page close; never during a drag, a drawing being placed or a replay; not in the second-screen window; profile sheet row `.sy-row` (sync now); debug `SPZ_CHART.sy()`, `.syPull(force)`, `.syPush()`; (2) a fresh chart (no saved layout under this account's `LS_KEY`) for any role but admin starts empty: volume only, favourites `BASIC_FAV` (lines, Fibonacci incl. `fibtime3`, boxes, positions — no wave tools), wave assistant off; (3) packages page (`u9Dress` on the `upHTML` string): price per day, yearly saving, plan finder chips (`data-u9`), richer purple Elite card (crown, aurora, sparkles; features not built yet keep 'เร็ว ๆ นี้'), trust line, 'why upgrade' cards, star-sky canvas `.u9-sky`, shimmering buttons; table rows: more techniques, sync, Fibonacci time, own background; layouts 1/4/6/10, alerts 3/20/50/∞; prices unchanged (Pro ฿299, Ultra ฿990, Elite ฿1,990 a month), still display only; (4) six more techniques at the bottom of the technique panel (`TX9`, localStorage `spz.chart.tech2`; drawn by a `drawProjections` wrapper): auto support / resistance zones (turning points within 0.35 ATR, ≥ 2 touches), auto trend lines (latest falling tops / rising bottoms, broken or holding), pivot points classic / Fibonacci / Camarilla from the previous day / week / month, volume profile of the visible range (48 rows, POC, 70% value area), chart patterns (double top / bottom, head & shoulders + neckline + target) and harmonics (Gartley · Bat · Butterfly · Crab from a 3-bar zig-zag, the last dozen windows, plus a forming PRZ); a 'none found here yet' note when a pattern switch finds nothing; debug `SPZ_CHART.t2(k)`, `.t2z(L)`; 4.4.8: new piece `p9zw_v448.js` — owner's list after trying 4.4.7: (1) the wave assistant, technique assistant and Market Brain cards / chips sit in ONE row left-aligned just under the OHLC line (`lay448`, every 400 ms; open cards first, folded chips after them; phones: only the chips, open cards stay bottom sheets; `mbPlace` now calls it; positions set inline with `important`, marked `data-l448`); (2) Brain odds tab: a 'how to read' fold (`mb7ScnHelp`, localStorage `spz.chart.scnHelp`) and plainer scenario cards (count colour, degree, next wave, 'price already inside / past the target zone' states, 365-day cap marked); (3) magnet: `fibSnap` redeclared — only with the magnet on and only when the point is within 30 px (touch 48) of that candle's high / low, so a Fibonacci drawn away from the candles stays put; (4) Dynamic Island shows the drawing step (text of `#drawHint .dh-t`) and 'chart locked · tap to unlock' taking turns with the market line (`.isl-st`, classes `stx` / `stb`, `IST`); tapping it unlocks; `#lockChip` hidden except on the hardware-island iPhone (`#app.di`); the three bottom bars sit at 12–13 px + `--dk`; on phones with the island at the bottom it lifts over a showing bar (`#app.bar448`, `--bar448`) and the hint bar keeps only its buttons (`#app.ist-draw`); (5) numbers: all 68 `voice/num` clips re-made from the 4.4.3 originals (one length for long Thai syllables 0.27 s, one loudness −21 dB RMS, peaks ≤ −1.5 dBFS — 4.4.4's shortening had clipped some) and `nfPlan` redeclared (Thai slot 0.27, short syllables ≥ slot − 0.015, a small breath after each unit; English keeps the 4.4.4 beat); (6) premium profile card (`pf448`: star canvas with shooting stars, aurora, moving edge, orbit ring, role badge with sheen, colours per role); (7) background art: none · stars · Milky Way · meteor shower · aurora curtains · gold dust · constellations · black hole (`BG8`, `bg8Scene`/`bg8Paint`; old galaxy / nebula / dusk / aurora map to milky / curtain) + 'my picture' (`BGI`: IndexedDB `spz-chart-bg`, store `f`, key `bg`, JPEG ≤ 2400 px; strength / blur in localStorage `spz.chart.bgimg`; drawn once per size; never uploaded, not in saved pictures); Settings tiles are live stills; (8) new tool `fibtime3` (Fibonacci group, for everyone): start of wave 1 → end of wave 1 → end of wave 2; vertical lines at 0.382–2.618 × wave 1 (bars) from the end of wave 2, 1–1.618 shaded 'wave 3 time target', dates at the bottom; voice tip `voice/tip/fibtime3`; (9) wave labels: the ratio tag of the picked wave is not repeated, the picked wave's capsule carries the ratio ('คลื่น (IV) · 54.5%'), other ratio tags take the count's colour with ✓ / !; new clips `voice/lock_on`, `lock_off`, `tip/fibtime3` (ElevenLabs paid, Brielle, eleven_v4, 16 Dec 2026); debug `SPZ_CHART.row448()`, `.ist()`, `.bg(k)`, `.ft3(id)`; 4.4.7: new piece `p9zv_v447.js` — **the Market Brain in the chart, proven**: reads `px.<asset>.qc`, `px.gold.macro_bt`, `px.ledger` written by `scripts/brain_qc.py`; chance up = raw Phi(mu/sigma) or its Platt correction only where that won out of sample; a horizon is an 'edge' only if its Brier beats a coin flip AND the market's own past up-rate by 1 % (`kind` edge / base / none; base + none show grey 'no proven edge' / 'as usual for this market'); ranges = ONE shape for the whole cone (`mb7Meth`: best total pinball of normal / fat tails `emps` / fat tails + skew `emp`, quantiles `band.zall[m]` in raw-sigma units, `mbCdf` piecewise between them) with the out-of-sample coverage shown per horizon; touch / race odds corrected (`qc.touch.ab`, `qc.race.ab`) only if `use` and the check is within 8 points (bigger gaps = suspect Yahoo highs / lows, e.g. USD/THB); gold macro piece only if `macro_bt.use` (dxy / roll) — today it is OFF (it made the forecast worse); market state bull / bear / range / stress + evidence for / against; Elliott scenarios per count (`mb7Scenario`: wave time from the legs drawn, distance in sigma > 3 = warning, race odds, 1,500 paths bootstrapped from 3 years of daily moves within 2x the wave time, near / far target if it never breaks); major US releases as dashed lines on the cone (`mb7DrawNews`); '5 typical paths' of 1,000 (`mb7RepPaths`); track-record tab rebuilt with sub-tabs summary / direction (reliability chart) / ranges / touch-TP / macro / ledger (localStorage `spz.chart.brain7` = {bt, bth}); debug `SPZ_CHART.mb()`, `.mbBt(k)`, `.mbOdds(p)`, `.mbScen(T, near, far, inv)`, `.mbPaths()`; 4.4.6: new piece `p9zu_v446.js` — **the Market Brain inside the chart, admin only** (`__SPZ_GATE.role === 'admin'`; top-bar button `#btnBrain`, card `#mbCard`, localStorage `spz.chart.brain`): reads `../data/brain_ext.json` (px block of `scripts/brain_px.py`), `brain.json`, `market_lite.json`, `econ.json`; ports the Brain's gold macro piece (`g_fc.js` Fed path / 10y fair value / dollar + `o_px.js` `pxMacro`, half of real-yield beta × expected change + dollar beta × expected change) and re-bases every horizon on the chart's own price (`mbFc`, ratio `k` on the Brain's last date for levels / history); assets via `MB_MAP` (gold: XAUUSD, XAUUSD_TD, XAUUSD_OANDA, GC1, XAUTUSD; BTCUSDT, USOIL, DXY, SPX500, NAS100, SET, USDTHB); on the chart (not in clean pictures): forecast cone (centre, 68 % / 95 % bands, 1W–12M marks, far ones as right-edge tags; `mbFit` makes room / 'show cone to' 1M–12M), Brain swing levels + Fibonacci, 20 sample paths, walk-forward ghosts (bt30); card tabs overview (lean gauge from the 3M + 6M chance up, sparkline fan, bullets) · forecast (table + what moves it) · macro (real yield, 10y → fair, dollar, betas, Fed path, gold vs real yields, US releases) · levels (ladder + touch odds) · odds (touch / close-above for any price, the user's lines, Long / Short TP-before-SL, Elliott target-before-invalidation via `pjFacts`) · track record; debug `SPZ_CHART.mb()`, `.mbOpen()`, `.mbTab(k)`, `.mbOdds(p)`; when the Brain's formulas change (g_fc / o_px / brain_px), update this port too; 4.4.5: new piece `p9zt_v445.js` + edits in `p1_head.js` (per-account `LS_KEY`) and `p9zi_v433.js` (its `money(v)` renamed `numMoney` — it had replaced the order ticket's `money(S, move, lots, px)` since 4.3.3, so replay P&L showed NaN) — Dynamic Island: card when the price touches a drawn line / zone (`htTick` every 0.7 s on the open chart: hline · hray · cross · trend / ray / xline · channel · rect reaching the newest candle or extended · Long / Short TP / SL; `checkAlerts` redeclared for other markets' quotes; card = mini chart, level, direction, show on chart / close), US news countdown 15 min before (`nwLoad` from ../data/econ.json, ★ by impact, name ⇄ release time, mm:ss, amber → red, 'out now' 90 s; tap = list), replay trade line (side · P&L USD · R + SL ← entry → TP strip `.isl-pl`, green / red edge; `rpiText` / `rpiWidth` redeclared), phones: island at the bottom above the dock / replay bar (`#app.isl-bot`, `--isl-b`, centred over the candles left of the A / L chips, back to the top while a sheet or a big card covers that spot; `subDock` redeclared so the lowest pane keeps clear), switches Settings → Dynamic Island (localStorage `spz.chart.isl5` = hit / news / pnl / bot + try buttons); speaker button `#btnVol` in the top bar (RV.on / RV.vol, slider, test, more settings); the voice wave only for a clip that is really playing (not muted / volume 0, time moving), numbers fall back to word files while the sound engine sleeps, `navigator.audioSession.type = 'playback'` on iPhone; the rainbow voice orb fades out while SPACEZ glides to the middle, opening the island sends a light from the click point (`.isl-burst`, `.opfx`), mouse light `.isl-spot`; **each account keeps its own chart layout on a device**: `LS_KEY` = `spz.chart.layout.v1` for the first account that opened 4.4.5 there (`spz.chart.layout.owner`), else `spz.chart.layout.v1@<role>:<name>` — still per device, no cloud copy; debug `SPZ_CHART.i5()`, `.nw()`, `.nwTest(sec)`, `.htDemo()`, `.vol()`; 4.4.4: new piece `p9zs_v444.js` + edits in `p9zr_v443.js` — after picking a wave the frosted name tag (now "คลื่น 5", `efwName`, placed beside the point) and the wave labels of the selected count can be grabbed to move that point (`hitTest` wrapper, box in `D.efwBox`; a tap still picks the wave — the owner could not move point 5 because she grabbed the old "5" bubble); ALT labels default to the owner's capsule "ALT : 3" (style `cap`, `altCap`, `altSt`; 4.4.3 counts saved with the old default 'au' show it; `a.v2` = style chosen on purpose; the separate ALT tag is skipped next to capsules unless the whole count is the alternate); timeframe menu `.tf3` (gold selection, kbd hints, "ใช้ล่าสุด" row from localStorage `spz.chart.tfrecent`); numbers read with one even beat (`nfPlan` redeclared, slot th 0.24 / en 0.22 s, 0.14 s after the opening words; the long word clips in `voice/num` were shortened with ffmpeg rubberband, pitch kept — Thai ≤ 0.35 s, English ≤ 0.44 s; old files in the Mac backup folder `🗂 เวอร์ชัน 4.4.3 (สำรองไว้)/voice-num-old`); techniques: `sBox` / new `sTag` redeclared (fill fades toward today, edge at the zone's origin, names as small pills that never pile up, list `TQ` reset per frame) and readable candle short names (`CDP[k].s`); more FX for everyone from Binance: USDZAR / USDMXN / USDBRL / USDTRY / USDIDR (USDT pairs, `FX444`, added to `BN_LIST` / `BN_TO_ID`); new voice clips (Brielle, eleven_v4, paid Starter plan, ElevenLabs flow `WHTr4FGBHW1TUicWX4Tc`): `alt_set`, `alt_dup`, `frame_keep`, `cp_copy`, `cp_paste` (from Island.flash texts) and session opens `ses_asia` (09:00 Tokyo), `ses_london` (08:00 London), `ses_ny` (08:00 New York) on weekdays (`sesTick` every 20 s, once a day each, localStorage `spz.chart.ses`, voice group 'cal'); debug `SPZ_CHART.efwBox()`, `.tfRecent()`, `.ses()`, `.numRender2(list, lg)`; 4.4.3: new piece `p9zr_v443.js` — price-label word set gets ALT / ALT count / Main count after ATH (`PL_PRESETS`, `TEXT_PRESETS` + ALT); label effects: kept none · glow · pulse · line, the others replaced by 12 premium ones (`FX_LIST`: gold, chrome, aurora, orbit, frost, gem, neon, tag, satin, noir, prism, pearl; `fxPill` redeclared; old keys mapped in `FX_OLD`: metal→chrome, glass→frost, ribbon→tag, sheen→satin, rainbow→aurora, galaxy→prism); the effect tiles are live canvases drawn by fxPill (`fxTilesUp`); **Alternate count (ALT)**: prop-bar button `[data-pb="alt"]` after the degree → panel `D.panel='alt'` (suggestions `ALT_SUG`, pattern 12345 / ABC / ABCDE / WXY / WXYXZ / typed, label matching offset `o`, degree ±1, style auto / A/1 / A or 1 / A1 / stacked — auto = numbers with letters joined (A1), letters with letters "or", brackets or roman → slash; colour; ALT tag; "whole count is the alternate" = dashed + tag; "make the alternate as its own count" `altDup`); kept on the drawing as `d.alt` {k, o, dg, st, c, cu, b, w, pl} (`cleanDrawing` wrapper), drawn by a `waveLabel` override during `drawObj` (`ALT.cur`), last style / colour in localStorage `spz.chart.alt`; picked-wave light redrawn (`waveGlow`: veil + bright core, star head with stardust, arrival bloom, shimmer, frosted name pill); Dynamic Island: 8 more edges in a "premium · moving light" group (`ISL_PAL` obs comet, plat breathing, emer / sapph / ruby / royal twin comets, prism rainbow, swap gold ⇄ silver via @property --q1..3; CSS `#sty443`), saved choice re-read after they exist; debug `SPZ_CHART.alt()`, `.fx()`, `.efw(id, i)`, `.islPal(k)` (`.isl` is the p9ze island message helper); 4.4.2: new piece `p9zq_v442.js` + edits in `p9zp_v440.js` — the chart's own last-value label and price line are off for the main series; one badge drawn on the overlay instead (price + countdown in one tag with a point toward the chart, colour by last candle / grey for black-and-white candles / island colour; line dotted · dashed · solid · hidden), tap the badge → menu `#plPop` (localStorage `spz.chart.pline` {ls, col}; countdown = ST.countdown; a double-click / drag on the axis does not open it); the old `drawCountdown` is a no-op; pictures: no grid lines (chart.applyOptions filtered while the picture is made) and no price line / countdown (`shPic442`), the pill's ring + glow use the island edge colour from Settings (`ISL_PAL` / `ISL`), the pill ends with date · time (`shWhen442`), "Data credit" chip `ST.share.cred` (off = no credit + a one-line CC BY-NC-SA note; locked on for Twelve Data); names in p9zq use the prefix `plb` / `PLBG` because `PL` / `PLB` / `plDown` already exist; 4.4.1: same piece `p9zp_v440.js` edited — the island pill floats ON the chart instead of its own strip: chart edge to edge (`shG440` pad 0, no card / border, text inset `tx`), frosted pill at the top centre (blurred copy of the picture behind it when `ctx.filter` exists, else a tint), with A on the price pane's top margin is 0.15 while the picture is made (`bump`, `applyScale()` after); 4.4.0: source `p9zp_v440.js` — "Save picture" is mostly chart: the header is ONE island-style pill in the middle (planet · SPACEZ | market · price · change from `qChange` like the island · timeframe, ring in the market's colours), no star dust / glass card, author · date · "for education" + data credit on one small footer line (`shG440`); the sheet is compact (smaller theme tiles / chips, Twelve Data warning one line `shTdShort`); **saved chart frames** for before / after (`frAll`/`frKeep`/`frWin`/`frToChart`, localStorage `spz.chart.frames`, newest 40): first candle on screen (by time `t0` + offset `f0`), candles across `span`, top / bottom price; sheet section "กรอบกราฟ · ภาพก่อน / หลัง" = Like the screen | this market's frames | + Keep this frame; a picked frame: Exactly / To the newest candle (same start + price, stretched to today, price widened only if candles leave it), Put on chart (sets A off), Rename (prompt), Delete; `Share.build` rewritten (uses the original `_shBuild`): resize for the shape, apply the frame, screenshot, then `chart.resize` to the box before autoSize, logical range + price range back, and the A flag kept (`wasAuto` — `syncScaleBtns` copies the scale's flag into ST); debug `SPZ_CHART.frames()`, `.frKeep()`, `.frTo(id, mode)`, `.frNow()`; 4.3.9: source `p9zo_v439.js` — nothing drawn is lost around a replay: ST has a hidden `toJSON()` so any save of ST during a replay (p7_ui pagehide, self-update, cloud) writes the real drawings of that market (`REP.snap`), never the sandbox (before, a replay with hidden drawings saved an EMPTY list on page close → "everything I drew disappeared"); the replay's own drawings are kept every 2 s + on page close in localStorage `spz.chart.repdraft` and offered back after a reload (`rdOffer`, island "กู้เส้นจากการทดสอบย้อนหลัง", keep = same rule as ending with keep); `updCalm` wrapper: no self-update while REP.on / pick / busy; beforeunload asks before Ctrl/Cmd+R or closing when replay drawings are new; `syPostDraw` paused during a replay; debug `SPZ_CHART.repDraft()`, `.stJSON()`; 4.3.8: source `p9zn_v438.js` + edits in p3_util / p5_chart / p7_ui / p9* (`esc(S.id)` → `esc(dispId(S))`) — (1) the data provider shows only with the search's "Data providers" switch: `dispId(S)` = `S.disp || S.id`, XAUUSD_TD has `disp` 'XAUUSD', icon Au, names "ทองคำสปอต"; with the switch on, search rows get a coloured provider tag (`pvShort`, `.s-sfx.pv-td|bn|eod|api`); picture footers keep the data credit; (2) save-picture sheet wide on a computer (preview left, options right, ≥ 900 px) and a calmer, smaller picture header in p9zl (brand + date / market + TF chip + price / name + O·H·L·C + ▲▼ change, no source pill); (3) layouts 5 · 6 · 8 · 9 · 10 (`LAY_N`, `LAY_KEYS`, grids in `#sty438`; phones max 4; extra boxes take other timeframes, then watch-list markets — `layFill`); (4) second screen: layout menu "เปิดกราฟบนจออีกจอ" opens `?scr=2` (`scr2Open`: popup + `getScreenDetails` move to the other screen); that window keeps its own view in localStorage `spz.chart.scr2`, writes only `drawings` back into the main layout, drawings sync live between all windows (BroadcastChannel `spz-chart-sync`, `drawSig` dedupe, applied when not dragging / drawing / in replay), and `#scr2Bar` has follow (main window's market + TF) and full screen; (5) market search category chips + ↑ ↓ Enter, watch list as cards with up / down count and sort (`spz.chart.wlsort`), technique panel ready-made sets (Price Action = SMC+OB+S/D, ICT = ICT+OB, Wyckoff + candles) and "turn all off"; debug `SPZ_CHART.sync()`, `.lay(k)`, `.share()`; Worker Twelve Data schedule 2026-12-07: day every 5 min, night every 62 s, closed market every 30 min (`tdGoldShut`, `tdNyOff`) ≈ 760 calls on a trading day — Mac copy, backup `line-qr-worker.before-2026-12-07.js`, must be pasted into Cloudflare; 4.3.7: source `p9zm_v437.js` — data credits: `shCredit()` puts "Data: Binance · CC BY-NC-SA 4.0" (Binance markets) or "Data: Twelve Data" (XAUUSD_TD) before the TradingView credit in the saved picture's footer (p9zl now calls it), the share sheet warns when the picture uses Twelve Data (`shTdWarn`, personal plan — post a PAXG / Binance chart publicly), `about` and the Upgrade data FAQ name the Binance Vision licence and say a commercial data licence comes before any paid plan; 4.3.6: source `p9zl_v436.js` — "Save picture" fills the frame: for 16:9 / 1:1 / 9:16 the chart is resized off its container to the picture card's shape just before the screenshot (`Share.build` wrapper: autoSize off, `chart.resize`, at least a 1100×700 px area, newest bar kept, candles keep their on-screen width so narrow pictures show fewer bars; without indicators the price pane is grown to that shape) and put back after; `Share.frame` replaced: compact header (~104 px on 1800, `shGeom`: brand + date row, market + price row, name + O·H·L·C + change row; narrow pictures put O·H·L·C on its own line), thinner margins / footer, chart drawn to cover the card; 4.3.5: source `p9zk_v435.js` — numbers said in natural groups: the join depends on the word pair (`nfGap`: a digit glues onto its place word, "สามพัน · เจ็ดร้อย", a group ends with a tiny breath, decimals run together, a short pause only after the opening words / before the unit), 25 ms soft fades, `numRender` makes a WAV for tests; 4.3.4: source `p9zj_v434.js` — numbers sound natural: Web Audio plays the word clips as one phrase (decoded once, silent head / tail cut at −42 dB, 35 ms overlap + 12 ms fades, a short pause only after the opening words and before the unit); the `voice/num/` files were trimmed and sped up 1.16× with ffmpeg atempo (pitch kept; opening words 1.06×); falls back to the 4.3.3 player; 4.3.3: source `p9zi_v433.js` — numbers read aloud by joining recorded words (`chart/voice/num/`: Thai digits + สิบ ร้อย พัน หมื่น แสน ล้าน เอ็ด ยี่, English 0–19 / tens / hundred / thousand / million, point, minus, dollars, profit, loss, "wave rule broken at price"; `numSay(text, lang)`); a paper trade closed in replay says profit / loss + the USD amount (group trade), a broken Elliott rule says the price of the point that broke it after its rule clip (group rules; `ruleList` items carry `px`); the voice queue takes {th:[…], en:[…]}; 4.3.2: source `p9zh_v432.js` — voice groups in Settings (`VC`, localStorage `spz.chart.vcat`: rules, pat, zones, trade, cal, tips, sys, hello; `.vc-box` switches + all on / all off / hear the tool tips again), first-use tool tips (`TIP`, `voice/tip/<tool>-th|en.mp3`, `spz.chart.tips`), US economic news voice from `../data/econ.json` (`calLoad` / `calTick` every 20 s: 12–15 min before = `cal/soon` + news name + the Thai clock time `cal/t1930…t0200` (Thai visitors on Thai time only), under 12 min = name only, at release = name + `cal/now`; dedupe `spz.chart.cal`), more trade / replay / screenshot / auto-count clips, `hello-editor` / `hello-member`; finer timeframes 3m · 2H · 6H · 12H · 3D (`TF_NEW`, Binance / PAXG markets only, others snap to the nearest standard one) and a new grouped timeframe menu (`openTFMenu`, `.tf2`, keys , . and the mouse wheel on the button); Upgrade page: Pro ฿299 (฿2,990/yr, 'ราคาใหม่ เข้าถึงง่าย'), Elite card with its own ribbon / glow and more items (several marked 'เร็ว ๆ นี้'), comparison rows for finer TFs + news voice. Prices are display only — no payment exists; 4.3.1: voice pack v2 — every clip re-made with ElevenLabs Starter (paid), voice Brielle, model eleven_v4; new clips imp_w40, pat_* (pattern of a finished valid count), rep_start / rep_end, tk_buy / tk_sell / tk_tp / tk_sl / tk_be, net_off / net_on, upd in `p9zg_v431.js`; see "Added 2026-12-05"; 4.3.0: source `p9zf_v430.js` — licensed / personal-use data for the team only (`chartTeam()` = role admin, or editor with `as` ≠ 'reviewer'): for everyone else Yahoo-sourced markets (`src` eod / stk) and worker feeds (`api`) leave `SYMBOLS`, `SR_TOP` and `CATS` (index, stock); a `loadState` wrapper moves the open chart / tabs / watch list to XAUUSD but keeps their drawings (SYM still knows them during the load); `regStock` / `stkLoad` off afterwards; `openSymbol` sends them to XAUUSD with a note; gold = raw Binance PAXG (`GOLD.off` 0, `setGoldOff` / `goldLong` / `eodLoad` off, name "ทองคำ (PAXG)"); `tdStaff()` in p9zd excludes reviewers too; every Binance market's subtitle ends "· ข้อมูลจาก Binance"; menu about line + gate.js sign-in card link to `../SPACEZ_PRIVACY.html` / `../SPACEZ_SOURCES.html`; Upgrade page Free = "ทองคำ (โทเคน PAXG) · คริปโต", Pro adds stocks / indices (soon), FAQ data answer rewritten; badge text "ใช้ได้ทุกฟีเจอร์". Debug `SPZ_CHART.lic()`; 4.2.9: source `p9ze_v429.js` — (1) replay status is inside the Dynamic Island (`.isl-rp` row, island classes `rpx` / `rpb`; the island morphs between the market line and "● ทดสอบย้อนหลัง · date · ×1 ▶" every ~3 s, gold ring; phones show two short lines in turn, the hardware island (`IslandFx.di`) gets a short message every 9 s); the old `#repIsl` badge is gone. (2) **Order ticket** `#rpTk` (`tkOpen` / `tkGo` / `tkUI`, localStorage `spz.chart.ticket`: side left / right, lots per market, SL / TP on, SL kind atr1 / atr2 / swing, R:R, paper balance): Buy / Sell open it (play pauses), lot ± / presets / lots from 0.5–1–2% risk, SL / TP by price or distance (pips for metals + FX, index points, points for oil / DXY, price for crypto / stocks), USD value + % of the paper account, confirm / cancel, fold (▾); open position card = live P&L in USD · pips · points · %, edit SL / TP, SL to break-even, close half, close; SL / TP lines draggable on the chart (window capture + `D.gesture`), labels left of the ticket (`tkEdge`), the newest candle kept left of it (`tkRoom`). Contract sizes `cSpec`: gold 100 oz, silver 5,000 oz, FX 100,000, oil 1,000 bbl, DXY ×1,000, indices ×1, crypto 1 coin, US stocks 1 share, Thai stocks 100; non-USD quotes converted (`toUsd`, THB via USDTHB or 34). Results card in USD with balance / equity. (3) Upgrade page v2 (`upHTML` replaced, class `u2p`): no TradingView comparison, no Academy; Free · Pro ฿490 (฿4,900/yr) · Ultra ฿990 (฿9,900/yr, recommended) · Elite ฿1,990 (฿19,900/yr), features not built yet tagged "เร็ว ๆ นี้", honest data-source FAQ, not-affiliated note; admin / editor / reviewer see a team badge `.tb-staff` (role name + "ใช้ได้ทุกอย่าง") instead of Upgrade and the CTAs are off. (4) Voice wave: canvas Siri-style waves in messages, an orb in compact mode, aurora ring (`vwLoop`, no audio re-routing). (5) `about` text names the data sources + not-affiliated line; 4.2.8: Twelve Data gold `XAUUSD_TD` is for the team only (Twelve Data personal plans = personal / internal use; showing it to app users needs a business plan): source `p9zd_v428.js` — when `__SPZ_GATE.role` is not `admin` / `editor` (reviewer accounts sign in as editor), a `loadState` wrapper moves its drawings to `XAUUSD` (once, new ids), swaps it out of the symbol / watch list / chart tabs / focus, removes it from `SYMBOLS` / `SYM`, and `tdFetch` / `tdBars` refuse; `openSymbol('XAUUSD_TD')` opens `XAUUSD` with an island note. The Worker refuses `/api/chart/td` for other tokens too (`staff_only`, 403) — Mac copy updated (backup `line-qr-worker.before-2026-12-04b.js`), must be pasted into Cloudflare; 4.2.7: source `p9zc_v427.js` — (1) **Replay / backtest**: top-bar button `#btnReplay` (phones: `[data-rpopen]` in the dock strip) → big island question `islAsk()` (show / hide the drawings) → pick the start candle on the chart (gold line, or −100 / −300 / −1,000 bars, or a date input) → `repBegin(i)` swaps the global `bars` / `times` for a slice of `REP.full`; play / pause, step ±1, ×1 / ×2 / ×5 / ×10 (`#repBar`, Space / → / ←), paper trading (buy / sell / close, SL = 1 ATR, TP 1:1 / 1:2 / 1:3 or off; SL checked before TP inside a candle), results card `#repStats` (trades, win rate, net, profit factor, average R, max drawdown, equity line), island edge + badge `#repIsl`; while it runs `saveState` does nothing (sandbox), `applyBar` / `tdMerge` put live candles into `REP.full`, `histMore` is off, a market / TF change (`loadChart` wrapper) restores the real chart and keeps nothing; on exit the island asks whether to keep what was drawn (hidden drawings are merged back). Multi-chart layouts: not allowed. (2) **Upgrade page** (display only, no payment): `#btnUpgrade` gold pill → `#upPage` full screen with a tab look (กราฟ · แพ็กเกจ): plans `PLANS` Free / Pro ฿149 (฿1,490/yr) / Ultra ฿299 (฿2,990/yr, Elliott Wave suite, "คุ้มที่สุด") / Academy ฿990 (30 students), monthly / yearly switch, animated SVG demos (wave, replay, SMC, divergence), price bars vs TradingView Essential / Plus / Premium (their Dec 2026 monthly prices at ~34 THB/USD, labelled as a different product), comparison table `UP_ROWS`, FAQ, CTA = island note (IG @spczterminal); current plan from `__SPZ_GATE.role`. (3) **Divergence** block `#dvBox` in the ƒx sheet (localStorage `spz.chart.div`): sources RSI / AO / MACD line / Stoch %K / CCI / EWO / %R / OBV (picking one turns its pane on), regular + hidden, pivot look-back 3/5/8, range 30/60/100, drawn on the price (`drawProjections` wrapper) and in the oscillator pane (`drawPaneLabels` wrapper, pane tops from `paneSize`), alert on new ones. (4) New technique tools: SMC `smcidm` (IDM, swept), `smceq` (EQH / EQL with an equal check 0.1 ATR), `smcsw` (HH / HL / LH / LL from the pivots); OB `obrej` (rejection block = the wick); ICT `ictpo3` (Power of 3: Asia accumulation 20:00–00:00, London manipulation 02:00–05:00, NY distribution 07:00–16:00 NY time + midnight open; ≤ 1H); Wyckoff `wyrange` (trading range box: creek / ice / middle, broke up / down). (5) Icons: `TICON` of the 27 basic tools redrawn in the SPACEZ style (diamond nodes `DM`, soft fills `SF`); the magnet menu gets an icon per mode (`toolAct` wrapper, `MAG_IC`). (6) Voice wave: `HTMLMediaElement.prototype.play` + `speechSynthesis.speak` hooks → `#island.vspk` (glowing edge; bars in the message icon slot, or over the logo when compact). Debug `SPZ_CHART.rep()`, `.repBegin(i)`, `.div()`, `.up()`, `.vw()`; 4.2.6: owner's choices — (1) a "Techniques" button on the left bar right after the Elliott group (`[data-tech="open"]`, gold, count badge; phones: in the dock strip after the pointer) opens `#techPanel` (cards SMC · Order Blocks · ICT · Supply & Demand · Wyckoff · Candlestick patterns, each with its switch, automatic options and its own draw tools; Elliott card = always on); every technique switched on adds ITS OWN group after Elliott (`TECH_ORDER` smc, ob, ict, sd, wy, cd in `catSync`; OB tools moved out of SMC into `ob`), the new group glows with a dot for 6 s (`NEW426`); the ƒx sheet's `#styBox` is now only a link to the panel (`styPaint` redefined, `[data-techopen]`); one assistant card, tabs only for the techniques that are on (+ Wyckoff and แท่งเทียน tabs). (2) Shift locks the angle to 0° / 45° / 90° steps in screen pixels from the point before (placing or dragging a point of any tool with 2+ points; `pointAt` wrapper + `shAnchor`; horizontal keeps the exact price, vertical the exact time; Shift pressed on a handle re-dispatches the press without Shift so the point is dragged instead of an area select; gold dashed guide + "⇧ ล็อกมุม 45°" pill). (3) Standard extras computed in a `styCompute` wrapper: SMC internal structure (`smc.int`, i-BOS / i-CHoCH) and strong / weak high-low (`smc.swl`), Breaker Blocks + 50% line of auto OBs (`ob.brk`), ICT IFVG (`ict.ifvg`) and BPR (`ict.bpr`), Wyckoff auto ranges (`wyDetect`: climax-based accumulation, distribution = same search on the price turned upside down; PS·SC·AR·ST·Spring·Test·SOS·LPS / PSY·BC·AR·ST·UTAD·Test·SOW·LPSY, phases A–E strip, current phase + "what usually comes next" in the card), candlestick patterns (`cdAt`/`cdAll`: doji family, hammer / hanging man / inverted hammer / shooting star, engulfing, harami, piercing / dark cloud, tweezers, morning / evening star, three soldiers / crows; at turning points by default, confirmed / waiting / failed by the next candle). New tools: `obbrk` Breaker Block (1 click), `wyacc` / `wydis` Wyckoff schematics (8 clicks, each event sticks to its candle's high / low, "done" from the 4th point, range box + phase strip), `cdchk` (1 click: the candle's pattern + meaning). Alerts also for breakers / IFVG / BPR zones and for fresh patterns (★★+) and Wyckoff Spring / UTAD / SOS / SOW (voice `voice/sty_cd|sty_wy-<lang>.mp3` if added, else the computer voice). Source `p9zb_v426.js`; debug `SPZ_CHART.tech()` / `.sty()` / `.cdAt(i)`; 4.2.5: an analysis style switched on in the ƒx sheet also brings its own tools and assistant (`p9za_v425.js`, owner chose "add after Elliott"): left-bar groups after Elliott — `TOOLCATS` gets `smc` / `ict` / `sd` only while that style is on (`catSync` in a `renderTools` wrapper; names SMC / ICT / S/D under the icons): SMC `smcbos` (2 pts, BOS vs CHoCH picked from the auto structure before it), `smcob` (1 click, candle range until a close goes through, mean threshold, fresh / tested / broken), `smcpd` (2 pts, premium / equilibrium / discount), `smcliq` (1 click near a high / low, sweep mark); ICT `ictfvg` (1 click on the middle candle — `startCreate` wrapper refuses a candle without a gap; shrinks while filled, CE line), `ictote` (2 pts: 0.5 / 0.62 / 0.705 / 0.79 + −0.27 / −0.62), `ictkz` (1 click: kill zone or Silver Bullet window in NY time, intraday only); S/D `sdzone` (2 pts on the base candles: proximal = body, distal = wick, RBR/DBR/RBD/DBD, 1–3 stars from the departure, touches, broken) — all drawn from `smtModel(d)` every frame (`drawObj` / `bodyHit` / `handlesOf` wrappers; big areas are grabbed by their lines; default colour `#d1d4dc` = colour by direction); automatic S/D zones re-detected with the same `sdModel` (pattern + stars); assistant card `#styCard` (`aw-card sty-card2`, tabs SMC / ICT / OB / S/D, rows scroll the chart, folds to `#styChip`; phones start folded; shifts right when the wave assistant card is open) and alerts every 1 s when the price enters an OB / FVG / zone / OTE band or sweeps liquidity (island + chime + rule voice, pack clips `voice/sty_<ob|fvg|sd|ote|liq>-<lang>.mp3` if they exist, else the computer voice; bell `STY.alert`); 4.2.4: indicator panes always keep a linear price scale (`subLinear` in `p9z_v424.js`, run after `applyScale` and in `subGuard`) — with "L" on, panes rebuilt after a timeframe change took log mode, which made AO flat blocks, put numbers like -4,000,000 on its axis and broke the two-finger stretch; **analysis styles** in the ƒx sheet (`#styBox` above `#indList`, state localStorage `spz.chart.sty`): Elliott Wave = default, plus SMC (BOS / CHoCH on closes, HH/HL/LH/LL, EQH/EQL, premium / equilibrium / discount), ICT (FVG that shrink while filled, skipped across closed-market gaps; BSL / SSL + sweeps; PDH/PDL or PWH/PWL; kill-zone boxes in New York time; OTE 62–79%), Order Blocks (lowest-low / highest-high candle before each break, until a close goes through) and Supply & Demand (1–3 base candles + a strong move away; tested = lighter); all computed by `styCompute()` from the candles (cache `SC`, swing size `STY.len` 3/5/8/13), drawn by `drawStyles(g)` through a `drawProjections` wrapper; "draw a zone yourself" chips pick the rectangle tool and name / colour the next box (`STYP`, `finishCreate` wrapper); 4.2.3: coming back to the chart (another tab / app, the computer woke up) plays the SPACEZ island moment once the island is free (`backHome` in `p9y_v423.js`; respects the Settings switch, not for a flick under 2 s); indicator panes: ONE set of limits for every way the price axis moves — mouse drag on the axis, drag inside the pane, two fingers, Option + two fingers, the chart moving sideways (`subFit`: 0.6×–4× of the values on screen, zoomed out all values stay in view, zoomed in the view stays inside them; `subGuard` runs on window pointer / mouse / touch / wheel events right after the chart library's own handlers + on time-range changes; the 4.2.2 1.2-s "back to auto" interval is gone), the lowest indicator pane keeps its bars above the floating dock (`subDock`: bottom scale margin = the part the dock covers); 4.2.2: one top row on wide screens (≥ 761 px): price + % in the market button, + / layout / drawing-set buttons next to the timeframe (`#tbAct`), the chart-tab row only with 2+ tabs (`#app.ct1row.ct1tab` → `--ctabs-h:0`), OHLC line without the market name (switch `spz.chart.legName`), `ctTop` measures from the top bar when the tab row is hidden; tap the OHLC line → switches pop-up `#legPop`; indicator panes: two fingers on their axis stretch with limits (≥ 35% of the values on screen — the old unlimited stretch made AO look flat / cut off), Option + two fingers move the pane, double-click an axis = auto, "A" = all panes auto, a pane that lost its values goes auto; tap an indicator name in its pane → its row in the ƒx list (`p9x_v422.js`). **Code protection: the build is now app.js → esbuild → javascript-obfuscator 4.1.1 (`obf.json`: base64 string array, light control-flow flattening, self-defending, `domainLock` = terminal.spacezblack.workers.dev, spacez001.github.io, localhost, 127.0.0.1) → copyright line → gzip → encrypt `app.pack.gz` into app.bin**; gate.js unpacks gzip with DecompressionStream (Safari 16.4+ / Chrome 80+); build script + obf.json in the chart folder `📦 โค้ดต้นฉบับ (SOURCE)/chart-src-4.2.2/`; 4.2.1: updates by itself — `updCheck` asks every 2 min + on focus / online; a waiting version is applied when calm (`updTry`: not drawing / dragging / typing, no sheet open, ~4 s idle, island notice "กำลังอัปเดตใน 4 วินาที", tap = now; hidden tab at once); every reload (auto or Ctrl/Cmd+R) comes back to the same place — sessionStorage `spz.chart.resume` (market, TF, visible range, hand-set price range, picked drawing, a half-drawn count with its placed points) saved on pagehide, restored by `resApply` (p9w_v421.js; p8_boot `ask` → `UPD.w`); **the chart ships MINIFIED**: build app.js, then `npx esbuild@0.25.12 app.js --minify --legal-comments=none --banner:js="/*! SPACEZ Chart <ver> · © SPACEZ · all rights reserved … */" --outfile=app.min.js` and encrypt **app.min.js** (not app.js) into app.bin; `chart/app.min.js` is gitignored too; developer-tools / view-source keys blocked for everyone but the admin; 4.2.0: Dynamic Island for Twelve Data gold gets its 24-hour change / high / low / price line from the chart candles (`tdStats`, `setQuoteFromChart` wrapper + 1.5 s check); counts drawn inside counts now WARN when they sit in the wrong place — red island + rule voice (clips `st_tri` / `st_dia` / `st_need5` / `st_need3` / `st_dir`, missing files fall back to voice/any) + a red dashed box with the reason on the chart; triangle only as 4, B, X, last of a combination or E; diagonal only as 1, 5, A (zigzag) or C; inside a diagonal waves 1-3-5 may be 5 waves or zigzags; fires only when the inside count really is that wave (`c.exact`: starts at its start or covers ≥ 70%); `stExpect` / `stCheck` redefined with codes, `stBadOf`, `ruleList` / `packPlay` / `ewRuleMarks` wrappers in `p9v_v420.js`; 4.1.9: Twelve Data gold (`XAUUSD_TD`) leaves out the hours gold does not trade — Twelve Data sends them as near-flat candles: a candle wholly inside Fri 17:00 → Sun 18:00 New York or the daily 17:00–18:00 New York break is dropped (`tdShut` / `nyOff`, US DST rule), 30 min–4 h candles under 6% of the median range are dropped (holiday half-days, newest 3 kept), daily: Saturday dropped, Sunday joins Monday (`tdParse` / `tdBars` / `tdMerge` redefined in `p9u_v419.js`); Elliott helper lines (impulse channels, guide, focus view) show only while drawing / dragging a point; a just-finished count is "quiet" (`EWQ.id`) until it is tapped again or the focus button is pressed; Settings switch "show helper lines after finishing" (localStorage `spz.chart.ewAfter`, default off; on = the old always-on channels); 4.1.8: the profile-sheet QR now points to the Cloudflare address https://terminal.spacezblack.workers.dev/chart/ (owner's request; QR 37×37 level Q, decoded OK); 4.1.7: source `p9t_v417.js` — QR code of the site (`QR_URL` https://spacez001.github.io/TERMINAL/chart/, pre-made path `QR_D`, 33×33, level Q, small S logo in the middle; made with Python segno) as a card at the bottom of the profile sheet (`.qr-card`) → pop-up `#qrPop` with save picture (1080×1350 PNG `qrPng()`), copy link, share; decoded OK with OpenCV; 4.1.6: source `p9s_v416.js` — impulse channel fills fade in / out along the channel and are lighter (gradient in `drawImpChan` → `one()`, p9d_v33.js), so overlapping channels no longer make loud blocks; island: spaced soft vertical line after SPACEZ (`.isl-sep` flex:none), edge colour chosen in Settings → Dynamic Island (`ISL_PAL`: titanium default, gold·blue, champagne, midnight, aurora, rose gold, market colour; localStorage `spz.chart.isl` {pal, fx}), new brand moment (`islBrandFx` redefined: rest blurs away, SPACEZ glides to the middle and opens its tracking, letters `<i>` light up one by one, light sweep `.isl-sweep`, glint `.isl-glint`, settles back; "play it now" button); profile picture kept with the account — Worker `POST /api/chart/pic` {token, pic | get} in KV `chart:pic:u:<user>` / `chart:pic:admin` (≤ 60 KB data URL), `pfSetPic` pushes, `picPull` on load; 4.1.5: source `p9r_v415.js` — the impulse channel button and the triangle-lines button had no picture (`ICON.channel` was missing; also `export`, `lay`), the "channels to show" panel is cards with a small drawing (`chanMini`, `.pp-chan2`); the dock sits above the time axis (`.dock` bottom +38px, `--dk` = dock + 42px) and folding it shows no hint; wave labels: small = 10.5/10, new extra small `xs` = 9.5/9 (`EW_FS`, size chips in the wave menu), circled labels tighter (`ewLabelSize` override) for all five Elliott tools; Dynamic Island edge gold + Apple blue (`ISL_COL`, `Island.update` wrapper) and every 3 min "SPACEZ" glides to the middle with a light sweep then slides back (`islBrandFx`, classes `bfx` / `bback`); market search = Favourites (starred, `ST.watch`) first, a short "suggested" list (`SR_TOP`, Twelve Data gold first), "see all markets" (`D.srAll`); Twelve Data gold is starred once (localStorage `spz.chart.tdpin`); 4.1.4: Twelve Data gold `XAUUSD_TD` (src 'td', Worker `POST /api/chart/td` with the secret TWELVEDATA_KEY + edge cache; live 1-minute candle on a time-of-day plan `TD_PLAN` quiet 600 s 07:00–19:00 Thai / busy 75 s 19:00–06:55, nothing in the last 5 min before the daily reset 07:00 Thai = 00:00 UTC; `tdBars` / `tdLive` / `tdMerge` in `p9q_v414.js`); layout menu "Copy the count to…" (`data-cpto`) moves all drawings to another gold feed and `snapPasted` lines wave labels up with that feed's highs / lows (±2 bars), other drawings shift by the median gap; profile pill `#btnProfile.pfp` (name + role colour) and a profile picture per account (`ST.profile.pics`, 192 px JPEG, this browser only); greeting voice files `chart/voice/hello/<code>-th|en.mp3` (welcome, welcome-back, hello-admin, hello-reviewer, trial-ending, goodbye) played with a sound wave in the island (`islWelcome` override, `.iw-wave`); 4.1.3: trackpad on the chart body like TradingView — two fingers up / down = time zoom around the pointer, sideways = pan, Option (⌥) + up / down = move the price (the earlier padPan); price axis unchanged; one profile name per account (`ST.profile.acc` + `names`, `syncName` override; admin defaults to "แอดมิน") — source `p9p_v413.js`; 4.1.2: wave 4 that goes past the START of wave 1 (`w4Past0`) breaks every motive pattern — red mark + dotted level, rule `w40` first in `ruleList`, focus-card row, `diaKind` returns null for it; the rule voice also speaks while drawing, right after each label is clicked (`ruleWatch` wrapper checks `D.creating.obj.pts.slice(0, committed)` and stores what it said in `RW.map`) — source `p9o_v412.js`; 4.1.1: gate only (reviewer tab = account); 4.1.0: gate v2 — one row of six icon tiles like the TERMINAL gate, moving background (aurora + stars + drifting price line), admin tab = the 50-field code (import .txt / paste 50 / show-hide / clear; body `key50`, checked by the Worker against `CHART_ADMIN50` = PBKDF2 fingerprint made from the codes file by `🔒 …/make-chart-admin50.js`, re-run it if the codes are regenerated) with a "Connected Users key" fallback link; everyone (admin too) signs in again every 3 days; member accounts can have an end date (`expiresAt`) and allowed sites (`sites.terminal/chart`) set in Connected Users (part-74) — after the end date the account is deleted (login / token check / list / cron `accSweep`) and both sites close; without a date the Chart is the 15 Dec trial; `/api/acc/login` takes `site` (`no_site` / `expired` errors). App: profile sheet (top right) has the account card + sign out (`p9n_v410.js`, `accHTML`), the member name fills the profile name (`ST.profile.autoName`), and right after signing in the Dynamic Island opens a "usable until" card for ~5 s (`islWelcome`, class `.island.wel`); 4.0.0: **sign-in gate + encrypted code** — `index.html` loads only `gate.js` (TERMINAL-style sign-in card: LINE · Telegram · Member · Reviewer · Editor · Admin); it POSTs to the Worker `/api/chart/login` (admin key / editor code / `acc.` account / linked LINE-Telegram session) → token in localStorage `spz.chart.gate`, then `/api/chart/key` → AES-GCM key → decrypts `app.bin` ("SPZC1" + iv + ciphertext) and runs it. Admin stays signed in (365 days), Editor / Reviewer sign in again every 3 days, everyone else is a trial until 15 Dec 2026 (Worker `CHART_TRIAL_END`, then 403 `trial_over`). Chart key = HMAC-SHA256(BRAIN_CODE_KEY, "spacez-chart-v1"), so no new Worker secret. **`chart/app.js` (readable) is gitignored and must never be committed** — only `app.bin`. To ship a change: build app.js in the Mac chart folder, then `node "🔒 SPACEZ PRIVATE (…)/encrypt-chart.js" <.brain_code_key from the Brain tgz> app.js app.bin`, copy gate.js / index.html / sw.js / styles.css / app.bin (not app.js) into `chart/`. Settings has an Account row (`accHTML`, sign out = `__SPZ_GATE.logout()`); 3.9.5: triangle rule is strict — `triBad` flags a leg the moment it passes the end of the leg two before (no barrier tolerance); rule warning on the island is two calm red waves (`islWave`), no shake; 3.9.4: the owner's ElevenLabs voice pack in `chart/voice/<code>-en.mp3` / `-th.mp3` (15 codes in `VPACK`; missing ones fall back to `any`, then the computer's voice) is the default sound (`RV.src = 'pack'`); `ruleList` gives each broken rule its clip and also checks wave 3 past wave 1, diagonal wave 4 vs wave 2, diagonal shape, expanding triangle, A-B-C B > 138% and C short; 3.9.3: sound + red island when a count breaks a NEW rule after a drawing is finished or a point let go (`ruleList` = same checks as the red marks, `ruleWatch` hooked after `render`, `.island.alert`); the voice is the computer's own (speechSynthesis, Thai / English / both, labels said as plain letters / numbers by `rvLab`) or the owner's own MP3 per language kept in IndexedDB `spz-chart-audio` (never in the repo); settings in the Settings sheet (`rvHTML`, localStorage `spz.chart.ruleVoice`); changing the scale type in Settings keeps a held view (`applyScale` wrapper); 3.9.2: log scale fixed — the chart library's priceScale().setVisibleRange() takes its inner log numbers, so every range now goes through `psSet()` / `psX()` (log maths on log prices; this was the black screen and "A" switching on by itself), the L button carries a held range over (`scaleAct` wrapper); the chart always runs to the bottom and the dock floats over it (`--dk` lifts the chart's chips / bars), folding it morphs into the corner button `#dockFab` with a hint (`dockMorph`, `dockHint`); wave assistant "count this part" (`awRangeHTML`, `AWP` picker, localStorage `spz.chart.awRange`, `AW.run` on the bars up to the end of the part); thin scrollbars; island ring above its picture; background art: aurora hidden (`hide`), new `nebula` / `dusk`; 3.9.1: two-finger scroll over a card scrolls the card, the price window follows the candles instead of going black / "slid off screen" (`ScaleGuard.check`), two fingers up / down on the time axis zoom the time, labels are collected per frame and placed at its end (`TAGL.q` / `tagFlush`, around wave labels, Fibonacci level names, price pills and the HTML cards), barrier triangle (`triKind` / `triName` / `triBad`), points out of time order marked red, softer focus veil, the dock folds to a round button bottom-right (`#dockFab`, localStorage `spz.chart.dockMin`), one chart runs up under the top bar (`#app.ctfull`, `--ct-top`, `ctTop()`), calmer island live dot; 3.9.0: loading notes show in the Dynamic Island (`Toast` → `Island.flash`), impulse channels picked one by one (`d.chs` a/b/c, `d.choff`, panel `D.panel='chan'`, own colour each), wave / channel / target labels step aside instead of piling up (`TAGL` in `tag()`), broken rules in red on the chart + the extended wave named next to its label (`ewRuleMarks`), triangle named contracting / running / expanding, tap a wave line = look at that wave, two-finger pan can't slide off the candles (black screen), gold daily history to 2000 from `data/xau_hist_1d.json` (Yahoo GC=F, levelled to PAXG; `goldLong`), copy / paste drawings between layouts or markets (layout menu, localStorage `spz.chart.clip`); 3.8.4: infographic drawing follows the pattern the points make — `igPattern()` / `igSvg()`: impulse + extended wave, contracting / expanding diagonal, zigzag, regular / expanded / running flat, contracting / expanding / running triangle, W-X-Y; 3.8.3: card ✕ hides the card for that count only (`D.efHide`), measuring mode `D.measOn` plays the next picked wave at once, comet glow, W-X-Y zones; 3.8.2: `placeEwCard()` measures the wave-assistant card so the focus card never covers it; 3.8.1: `diaKind()` names contracting / expanding diagonals when wave 4 overlaps wave 1, updates apply by themselves; 3.8: focus-card infographic `efInfoHTML` + inner code / diagonal / extension check, "how it is measured" `Meas`, channel 1–3 // 2, free trackpad pan `padPan`, after-set zone only when `ST.aw.after`, magnet free in empty space; drawing layouts: ST.dsets; 3.6 "Data providers" switch `pvOf()`; 3.7 chart library from `vendor/` (no CDN), spot gold from Swissquote via `xau_spot` in market_lite.json written by `fetch_market.py`, tap a target for its popover, wave glow, triangle rule checks, new icons).

## Added 2026-11-29 (afternoon)

- **IC 60-day study plan** ("SPACEZ IC PLAN 60" block before `</body>` of `IC_License.html`, classes `p60-`): big menu buttons
  inserted under the hero (plan · continue day X · formulas · words to memorise · mock exams), a small "continue" button bottom-left,
  and a full-screen plan page on `#plan` · `#plan/day-N` · `#plan/formulas` · `#plan/vocab` · `#plan/mock`. 7 phases / 60 days
  (`PH`, `D`), each day = what to learn + content cloned from this page (sec01b chapter by code, sec02 calc-card by badge, sec04
  ref-card by number, sec03) + words (`V`, 97 terms) + practice drawn from the 600 questions of IC_1–6 (fetched, `var RAW`, matched
  by keyword `KW`) + spaced review (day −1/−3/−7) + notes. Mock exams come after day 60 (not counted). Progress: localStorage
  `spz.ic60.v1` (done, notes, start date, practice best, words known). The overlay sizes itself to the visible width (the page
  underneath is ~28 px wider than a phone because of hidden pop-up cards). The old 14-day plan in sec00 is untouched.
- SPACEZ apps (part-86 `APPS`): new cards "SPACEZ Chart" (`chart/`) and "IC 60-day study plan" (`IC_License.html#plan`), icons
  `chart` / `plan`. **The site loads `assets/js/min/`** — after editing a part, rebuild its min with esbuild ≥ 0.25.12
  (`npx esbuild assets/js/part-NN.js --minify --outfile=assets/js/min/part-NN.js`; 0.25.12+ reproduces the committed files byte for byte).
- 2026-11-29 (evening): IC 60-day plan day pages show all their reading inline and open (`readBlock` → `.p60-rs`); no jump buttons; review days
  pull memory tips + traps (`chaptersOf`), formulas (`formulasOf`) and table cards (`refsOf`); day 59 shows the weakest phase (`weakHTML`).
- 2026-11-29 (night): IC plan menu "สรุปก่อนสอบ" `#plan/cram` (`CRAM` data, `cramHTML`, white A4 `cramDoc()` printed in an iframe by `cramPrint()`);
  ready PDF `assets/docs/IC_Plain_Cram_A4.pdf` is rendered by Playwright from `window.__SPZ_IC60.cramDoc()` — regenerate it after editing `CRAM`.
- 2026-11-29 (late): IC page has ONE plan — section 00's 14-day card became the 60-day plan card (`#stPlan60`, filled by p60 `paintMenu`);
  plan days open with a numbered "วันนี้ทำ N อย่าง" list (`.p60-today`), exam-part chip (`PART_Q`), numbered reading parts; day 1 = sec01 + `introHTML`.
- 2026-12-03: IC plan day page v2 (same p60 block): bigger reading text, ref-card rows stacked (label on top), formulas and worked answers
  shown calculator-style (`prettyTxt` / `prettyEl`: ÷ instead of /, spaces around + − × =; quiz explanations one "=" per line `eqLines`);
  a tick circle per step in "วันนี้ทำ N อย่าง" + progress bar (localStorage `spz.ic60.v1` `.st[day]`); the sub-topic "example exam question"
  pop-ups now sit inline as "ลองทำ" boxes (`.p60-sub`, pick an answer → answer + วิธีคิด); new step "ฝึกกดเครื่องคิดเลข" on calculation days
  (`CALC_D`: 9–16, 18–20, 34, 35, 42–44, 50, 55, 58) with 31 random-number generators (`CG`: formula, memory hook, answer, key-by-key steps
  with M+ / MR for a simple calculator), best score `.cbest[day]`.

## Added 2026-12-02 — accounts: reviewers, per-account switches, look-up passwords

- **Reviewer = an account now.** Admin makes reviewer accounts (role `reviewer`, Worker `ACC_ROLES`) in Connected Users; the
  Reviewer tab of the TERMINAL gate (part-46 `tryReviewer`, fields `#cagRevUser/#cagRevPass`) and of the Chart gate signs in with
  username + password. The old shared reviewer code (= Editor code) no longer works in that tab; the Editor tab is unchanged.
  A reviewer account opens the editor tier + sessionStorage `spz.role = reviewer` (part-74 `apply`). Chart login returns `as`.
- **Roles in Connected Users (part-74):** Member · Student (one type; old `student` accounts show as members), Reviewer, Editor.
  Per-account switches `perms {brain, exams, elliott, autowave, print}` (elliott + autowave added later on 2026-12-02; classroom content now checks 'elliott') (Worker `accPerms`: editor / reviewer on unless off, member off unless on).
  Site side: `window.__SPZ_CAN(perm)` and `window.__SPZ_READKEY()` in part-46; `PERM_OF` = brain→brain, exams + elliott→exams,
  printreport→print in `isLockedRoute`; part-82 (Brain), part-65 (classroom), part-86 (exam room), part-49 (Print Report) use them.
  Worker: `isEditorAccountKey(request, env, perm)`, brain code key = 'brain', classroom content = 'exams', print-report analysis =
  'print'. A switched-off item still shows (lock badge `.cag-perm-off` in the panel; lock veil on menu links).
  Member accounts now also see the admin panel with only Market Brain / exam room / Print Report. Connected Users stays admin-only
  (its panel tile has a soft moving edge). Editor / reviewer / member printing = drafts (print guard, unchanged).
- **Passwords can be looked up:** create / reset seal the password (AES-GCM, key HMAC(BRAIN_CODE_KEY, "spacez-accpw-v1"), `a.pwEnc`);
  `POST /api/admin/accounts/reveal` (admin key). Eye button in the account detail; older accounts need one reset first.
- **Connected Users layout:** page up to 1680px wide, three columns (create + grouped list · account detail · account types card
  `typesHTML`); groups by role with counts; "my note" (admin-only, `note`) shown under each name; every change asks first
  (`confirmBox` / `ask`), delete asks twice.
- **Report forms:** `window.__SPZ_ACCPICK` (part-74) = pick a reviewer account (its kept password is filled) or make a new one; used
  in the reviewer form (part-95, now username + password box) and the official letter page 2 (part-98). `window.__SPZ_ACCADM` =
  ready / list / create / reset / reveal.
- TERMINAL gate: the reviewer tab no longer shows a gold frame while another tab is chosen (end of part-30.css).
- The Worker must be pasted into Cloudflare again (backup `line-qr-worker.before-2026-12-02.js`). Chart sw 4.1.1 (gate only).

## Added 2026-12-03 — greeting voice on the site

- `assets/js/part-100.js` + `css/part-100.css` (loaded after part-99): the owner's recorded voice (`assets/voice/hello/terminal-<code>-th|en.mp3`,
  language = `<html lang>`). First tap of a tab session (sessionStorage `spz.voice.greeted`): `welcome` (first visit on this device,
  localStorage `spz.voice.seen`) / `welcome-back`, or the role greeting if already signed in. Sign-in by hand (a tap in the last 20 s;
  a session restored on load does not count): `hello-admin` / `-editor` / `-reviewer` (sessionStorage `spz.role`) / `-member` (account,
  LINE, Telegram, Facebook, Google). Sign-out: `goodbye`. Market Brain first open per tab (`__spzNav.at() === 'brain'` + `__SPZ_CAN('brain')`):
  `brain`. While playing, a glass pill top centre (`.spzv`) shows a sound wave + mute button; muted = localStorage `spz.voice.off`
  (the pill then shows briefly with a "turn on" button). `window.__SPZ_VOICE` = play / muted / setMuted / role.

## Added 2026-12-03 (night) — SPACEZ Chart invitation + evaluation form

- **Official documents (part-98):** new kind `chart` (group invite) "เชิญทดลองใช้และประเมินแอป SPACEZ Chart" (65 kinds now): slots `field` / `period`, its QR + link go to the chart (`CHART` = SITE + "/chart/", `qrUrl()`), page 2 = `page2Chart()` (how to open the chart, Reviewer-tab sign-in box, what to try), reply form `RPX.chartTrial`; picking it turns page 2 + the sign-in box on (like `brain`).
- **Reviewer form (part-95):** "What is being evaluated" chooser `D.prod` = terminal / chart (`data-rv-prod`); chart = its own link + QR, type line, purpose, sign-in steps (`PRODW.stepsC`), tips, parts (`SCOPE_CHART`, `D.scopeC`), item sets `SETS_CHART` (chart = 25 items in 5 groups · Elliott Wave expert · UX/UI · custom), guide heading "วิธีเข้าใช้งานแอป SPACEZ Chart".

## Added 2026-12-03 (late) — Print Report tab bar, letter PDF set, member plans

- **Print Report chooser = a tab bar across the top** (part-99 `mountBar` / `barHTML`, `.p99-bar`, sticky at 96px, end of part-99.css):
  row 1 = the four groups (market / official documents / classroom / elsewhere, `data-p99b-tab`), row 2 = the group's items as chips
  that scroll sideways (`data-p99-pick` = CAT index → `choose()`). The old card chooser `.p99-ch` is hidden while the bar is mounted.
- **Official letter "download the whole set as one PDF"** (part-98 `pkHTML` / `pdfSet` / `pdfBuild`, jsPDF 2.5.1 from cdnjs): ticks for
  letter / reply form / page-2 guide / evaluation form (`D.pkF`, `FORMK` = eval, expert, brain, chart). Each `.lt-page` is drawn by
  html2canvas into an exact A4 page; the evaluation form is rendered off-screen by part-95 `sheetHTML(ctx, { prod, user, code })` (the
  second argument swaps product / user / code only for that render) and cut between rows / blocks (never right after a heading).
  Safari printing: Safari ignores `@page{margin:0}`, so `html.spz-safari` gets `zoom:.86` on `.lt-page` in `@media print` (6 sheets → 1 per page).
- **Member plans** (Worker `ACC_PLANS`, part-74 `PLANS` / `planChips` / `planTag` — keep both tables the same): member · student (นักเรียนในคลาส:
  elliott + classexam) · elliott (elliott + autowave) · pro (elliott + autowave + exams + print) · ultra (all, Brain included) · academy
  (elliott + autowave + exams + classexam). A plan sets the switches; a hand-flipped switch is kept in `a.perms` until the plan is changed
  (update with `plan` and no `perms` clears them). Old role `student` = plan student. New switch `classexam` (staff default off).
- **Classroom exam with the site account** (Worker `POST /api/cexam/acclogin {token}` → `handleCexAccLogin`; part-71 `ACCX` / `accAuto`):
  an account with `classexam` on goes straight to "your exams" — its exam record is `cex:u:A-<account>` (no password, so the EW- login
  form cannot open it; `acc` field in the admin list). Without the switch the page shows a note + the usual EW- form.
- **Student evaluation report** (part-49 `evAccFill`, `examAcc`): an account-linked student prints the account username (+ its kept password
  via `__SPZ_ACCADM.reveal` when available) and the QR opens `#/classexam` without `?cx=`.
- The Worker must be pasted into Cloudflare again for the plans + account exam (backup `line-qr-worker.before-2026-12-03.js`).
- **System-status voice (2026-12-04, part-100 second half):** the owner's clips `assets/voice/hello/terminal-status-<code>-th|en.mp3`
  (13 recorded; `report` not yet — silent until the file is added). `say(code)` plays only after a tap, never in a hidden tab or
  when muted (same `spz.voice.off` switch, now labelled "site voice"), and waits for a playing clip (queue of 3). Triggers: offline /
  online (window events), slow (> 8 s) / down (5xx or no answer while online) on Worker sign-in calls and expired (`/api/acc/me` 401
  or a login error `expired`) — all from a `fetch` wrapper; locked = `.cag-toast.show`; data-new / data-late (> 30 h, once per tab)
  from `spz:snapshot`; error = data/market*.json fails while online (once per tab); maint = an announcement whose text mentions
  maintenance (once per text); update = service-worker `controllerchange` (then reload when idle 30 s); report = `spz:docready`
  (part-98 fires it after the letter-set PDF). The executive board's Data freshness card has "ตรวจระบบ" (`data-bd-sys`, part-93) →
  `__SPZ_VOICE.syscheck()`: check → ok / offline / down / error / data-late / slow. Note: the market-data cron runs far less than its
  30-min schedule (GitHub queues it — about once a day lately), hence the 30-hour "late" line.

## Added 2026-12-04 (evening) — legal clean-up (owner's orders after the data / IP check)

- **New pages:** `SPACEZ_PRIVACY.html` (PDPA privacy notice, TH/EN, controller = the developer, contact IG @spczterminal) and
  `SPACEZ_SOURCES.html` (every data source, what it feeds, the credits / citations they ask for, FRED notice, other people's marks).
  Language from localStorage `ma.lang`. Linked from the site footer, the first-visit notice (#spzGate), the sign-in card
  (#spzAuthGate), the chart menu + chart sign-in card, and every stand-alone page below.
- **`assets/js/part-101.js` + `css/part-101.css` (loaded after part-100), "SPACEZ COMPLIANCE":** `html.spz-exstaff` when
  `window.__SPZ_EXSTAFF()` (part-46) is true; CSS hides every IC / CEWA / exam-room / Exam Arena link for everyone else (menu card,
  `#cagBtnArena`, apps cards, search results, home link); writes localStorage `spz.staff` = {r: admin|editor, exp: +3 days} for the
  stand-alone pages; large "practice material · not the real exam · not affiliated with EWI / SEC" notice in #exams and #arena
  (`.spzc-ex`) and a confirm pop-up `#spzcAsk` before any CEWA / IC set opens (link clicks + the random-set `window.open`);
  footer credits line (FRED® not-endorsed notice, Rates By Exchange Rate API link, ECB / Frankfurter, Binance, IMF / OECD / BIS / BLS).
- **part-46:** `canPerm('brain')` = admin only (Market Brain admin-only for every role); `canPerm('exams')` = admin + editor
  (not reviewer accounts / `spz.role` reviewer, not member plans); 'arena' added to LOCKED_ROUTES with PERM_OF arena → exams;
  'desk' (Decision Desk) moved to ADMIN_ONLY_ROUTES and out of MEMBER_ROUTES. New `window.__SPZ_EXSTAFF`, `window.__SPZ_ISREV`.
- **part-26:** the public CORS proxies (cors.lol, r.jina.ai, allorigins, codetabs) and the direct Yahoo call are gone — `viaProxy`
  always rejects, `proxyAllowed()` false (keyless ticker trickle rests); prices come from data/market.json, a visitor's own Finnhub
  key still gives live US quotes; history callers (Pro Desk real data, briefing, AutoWave) already fall back to local data / null.
- **Labels:** "CEWA International" → "CEWA" / "สไตล์ CEWA", "IC Thailand" → "IC Plain" (part-15 menu chips, part-46 admin tile,
  part-74 perms text, part-86 exam room texts + route title).
- **Stand-alone pages** got a "SPACEZ NOTICE 2026-12-04" block (script `inject_notice.py`, kept in the chart source folder; idempotent):
  CEWA*.html ×70, IC_1–6, IC_License, SPACEZ_EXAM_PORTAL = team gate in `<head>` (hides the page unless `spz.staff` is valid;
  only a door sign — the files and their git history are still public) + start pop-up `#spzNt` + pill `#spzNp` + view-source /
  devtools keys blocked for non-admin; SPACEZ_VOCAB_LAB / SPACEZ_ISLAND / SPACEZ_TAX_TERMINAL = notice pill + privacy / sources links
  (island + tax show the pill only). The island game still reads `var RAW` from IC_1–6 by fetch (unchanged).
- Worker (Mac copy, backup `line-qr-worker.before-2026-12-04c.js`): `/api/chart/td` refuses reviewer tokens too (`rec.as === 'reviewer'`).
  Must be pasted into Cloudflare.

## Added 2026-12-04 (night) — owner's answers after the legal clean-up

- **Reviewers have the IC / CEWA exam rooms back** (part-46 `canPerm('exams')`: editor tier incl. reviewer accounts /
  `spz.role` reviewer; part-101 writes `spz.staff` r 'editor' for them, so the stand-alone gates open). Market Brain stays
  admin-only; licensed data (Yahoo stocks in the Chart, Twelve Data gold) stays team-only.
- **Bubble Radar = admin + editor only** (Cboe / FINRA data): left MEMBER_ROUTES, `PERM_OF.bubble = 'team'`, new
  `canPerm('team')` = admin or editor tier and not a reviewer.
- **Island game:** the 600 IC questions are read only when `spz.staff` is valid (admin / editor / reviewer, `teamIC()`); everyone
  else plays `Q_PUBLIC` = 60 original questions (18 / 12 / 30, all 13 topics, answers spread A–D), a 60-question full set
  (`startMock(60)`, 90 min) instead of the 100 one, a note (`pubNote()`) and a footer without the IC guide link.
- **Telegram watchlist bot files are encrypted** (`scripts/tgstore.py`): `data/watchlist.json` + `data/telegram_links.json` hold
  `{"v":2,"enc":…}` (AES-256-GCM, key = HMAC-SHA256(TELEGRAM_BOT_TOKEN, "spz-tg-private-v1"), IV derived from the contents so
  unchanged data gives the same file); `telegram_links.json` also has `site`: per linked browser
  sha256("spz.tg.uid|"+uid) → its own {chat_id, tickers} encrypted with sha256("spz.tg.key|"+uid). part-39 `loadWatchlist`
  reads that (old plain files still work). telegram_bot.py / alerts_telegram.py / alerts_line.py use tgstore; it pip-installs
  `cryptography` itself on GitHub Actions (the repo token has no `workflow` scope, so workflow files cannot be pushed).
  The bot rewrites the plain files on its next run. If TELEGRAM_BOT_TOKEN is ever changed, the stored links / lists cannot
  be opened any more (people re-link). The old plain values remain in git history.
- The three open questions were answered the same night (see the next section).

## Added 2026-12-04 (late night) — owner's answers: 1 = ข, 2 = ยืนยันเข้ารหัส, 3 = ก

- **IC / CEWA are encrypted in the repo.** CEWA*.html ×70, IC_1–6.html, IC_License.html and SPACEZ_EXAM_PORTAL.html keep their names
  but are now small locked pages carrying the real page as `"SPZX1" + iv + AES-256-GCM(gzip(html))` (base64 in `<script id="spzEnc">`);
  `assets/docs/IC_Plain_*.pdf` became `*.pdf.bin`. `assets/js/spz-exlock.js` (public, no key) opens a locked page with
  localStorage `spz.exk` = {k, exp}; inside an opened page it also opens same-origin fetches of other locked pages and turns clicks on
  the IC PDFs into decrypted downloads; without a key it shows a "team only" card (and reloads when the key lands in another tab).
  It is also loaded (library mode, `window.__SPZ_EX` = key / has / open / fetchText) by SPACEZ_TERMINAL.html (part-92 printall opens
  IC_License through it) and SPACEZ_ISLAND.html (team question set). Exam key = HMAC-SHA256(BRAIN_CODE_KEY, "spacez-exams-v1"):
  part-101 `syncExKey()` gets the Brain key from `GET /api/brain/code-key` with `__SPZ_READKEY()` only when `__SPZ_EXSTAFF()` is true
  (admin / editor / reviewer), derives the exam key, keeps only that for 3 days, removes it on sign-out. No Worker change was needed.
  **Readable sources are private:** `🔒 SPACEZ PRIVATE/exam-sources-2026-12-04.tgz` (plain/ + `exenc.js` + README). To change a set:
  edit plain/, `node exenc.js <.brain_code_key> plain <repo>`, commit only the locked files, save a new archive.
- **Git history was rewritten (2026-12-04 night):** every old version of those files, the plain IC PDFs, the old portal versions under
  `index.html`, and the old plain `data/watchlist.json` / `data/telegram_links.json` were stripped (`git filter-repo --strip-blobs-with-ids`,
  HEAD tree unchanged, 1300 → 1263 commits, force-pushed with lease). All commit hashes changed again — any old clone must
  `git fetch && git reset --hard origin/main` (never push from an old clone). Full backup before the rewrite:
  `🔒 SPACEZ PRIVATE/terminal-history-before-exam-encrypt-2026-12-04.bundle`. GitHub may still serve old commits by their old hash for a
  while (GitHub Support can purge cached views); copies people downloaded before cannot be recalled.
- **Market Brain reviewer version** (Brain source `za_review.js`, built between `z_stock` and `f_pf`; archive
  `brain-sources-2026-12-04.tgz`): when the viewer is a reviewer (`__SPZ_ISREV()`, not admin) the Brain keeps only `REV_TABS`
  (fc, track, macro, infl, liq, growth, alert, thai, guide, print), `revScrub()` removes the copyrighted FRED series (hy, sent, mich,
  mort) before computing, replaces market.json with an empty shell (no Yahoo quotes / stocks / flows / FX / charts), drops ETF closes,
  bubble.json, brain_wf, px / wpb / analog / world picks, the S&P-based and Moody's / ICE alert rules + their S&P returns, track.spx and
  the liquidity–S&P comparison (chart cut from `XV.liq`); print = handbook + custom (those tabs); a banner (`revBanner()`) explains.
  The admin's Brain is unchanged. part-46 `canPerm('brain')` = admin, or a reviewer (editor tier) whose account switch is not off.
  part-98: the Market Brain invitation's "parts to review" table lists the reviewer-version tabs + a note.
- **Economic calendar = official schedules only** (`scripts/fetch_econ.py`, run by the brain-data job; the ForexFactory / Faireconomy
  feed is gone): FRED release calendars (`RELEASES`: CPI 10, jobs 50, PPI 46, retail 9, PCE 54, GDP 53, housing 27,
  claims 180, JOLTS 192, industrial production 13 (durable goods left out: no FRED calendar id that passed the check) — each page must contain `kw` or the release is skipped and logged in `errors`), the
  Fed FOMC calendar page, and `CB_DATES` (ECB, BoE, BoJ, BOT decision days 2026–2027, checked on each bank's site 2026-12-04 —
  **add 2028 when they publish it**). Released figures (`actual` / `prev`) from FRED csv with each release's reference period (`lag`).
  No forecasts (`estimate` always null). Same file shape plus `event_th` and `src`; part-58 shows `event_th` in Thai and new notes.
  SPACEZ_SOURCES.html and the Brain footer name the new sources.

## Added 2026-12-05 — voice pack v2 (ElevenLabs paid month)

- The owner subscribed to **ElevenLabs Starter** (ElevenCreative, paid with her own card, 5 Dec 2026 ≈ 11:11 Thai time; first period ends
  5 Jan 2027 11:11). Voices made in a paid month may be used commercially for good; free-plan voices may not. **Every** site / chart clip was
  re-made in one voice: "Brielle - Podcast girl extremely natural" (voice_id `6u6JbqKdaQy89ENzLSju`, Voice Library), model `eleven_v4`,
  Thai + English, through the ElevenLabs connector (flow `c8phsnzk1R5CibuvLLrI`). ~19,600 of 30,838 credits used.
- TERMINAL: `assets/voice/hello/terminal-*.mp3` (21 codes re-made + `status-report`, which part-100 already played). Chart: see the chart
  4.3.1 entry (rule clips, greetings, the missing st_* / sty_* / trial-ending clips, and new imp_w40 / pat_* / replay / trade / connection /
  update notes in `v4/p9zg_v431.js`).
- **Proof folder on the Mac:** `~/Documents/🎙 SPACEZ VOICE (เสียงพากย์)/` — LICENSE PROOF (plan, dates, voice, model, every generation id +
  time, SHA-256 of every file), SCRIPTS.csv (file → words), the clips by app, the untouched ElevenLabs downloads (RAW), and `🧾 ใบเสร็จ
  (RECEIPTS)` for the invoice she downloads herself. Not in the repo.
- To add a clip later: generate it **while a paid plan is active** (otherwise it is free-plan = non-commercial), same voice + model, add it to
  the proof folder and the LICENSE PROOF list.
- `SPACEZ_SOURCES.html` voice row: "AI voice made with ElevenLabs · Brielle (Voice Library) · paid plan (Dec 2026)".
- She may cancel the plan any time (Subscription → Billing → Cancel Plan); the clips stay licensed.

## Added 2026-12-05 (later) — voice pack v2, round 2 + site voice settings

- Round 2 of the ElevenLabs paid month (same voice Brielle, `eleven_v4`, flow `c8phsnzk1R5CibuvLLrI`, ~9,700 credits): 101 more clips —
  chart: `chart/voice/cal/` (soon, now, 11 US news names, 9 Thai-only clock times), `chart/voice/tip/` (15 tool tips), trade / replay /
  screenshot / auto-count / voice-on notes, `hello/hello-editor|member`; TERMINAL: `terminal-rev-guide`, `-exams`, `-classroom`,
  `-adm-acc-new|reset|del`, `-adm-saved`, `-signin-fail`, `-copied`. Proof list updated in the Mac voice folder.
- **part-100** (edited): voice groups — `catOf(code)` → hello / sys / cal / admin, checked in `play()` against localStorage
  `spz.voice.cat` (missing = on); `play('@path/name')` plays a clip outside the greeting folder (`@chart/voice/cal/nfp` →
  chart/voice/cal/nfp-th.mp3); `define(code, label, file, gap)` lets other modules use the status queue; a reviewer's greeting is
  followed once per tab by `rev-guide`; route welcomes (once per tab, only if the page opened — no locked card): brain, exams / arena →
  `exams`, stockclass / elliott → `classroom`. `__SPZ_VOICE` gained define / cats / catOn / setCat / tapped / busy / stop.
- **`assets/js/part-102.js` + `css/part-102.css`** (after part-101), "SPACEZ VOICE v2": round speaker button `.spzvb` bottom-right above
  the status button (amber when muted) → panel `.spzvp` "เสียงพูดของเว็บ": master switch (= `spz.voice.off`), groups hello / sys / cal /
  admin (admin row only for the admin), next US news line, "ทดลองฟัง". US economic news voice from `data/econ.json` (same rules as the
  chart, clips from `chart/voice/cal/`, dedupe localStorage `spz.voice.cal`); admin voices from Worker `/api/admin/*` POST answers
  (accounts create / update delete / resetPassword / other saves, not reveal / list); `signin-fail` when a `#cagErr…` box shows a
  wrong-code text after a tap; `copied` after `navigator.clipboard.writeText` / `execCommand('copy')` within 5 s of a tap.
  `window.__SPZ_VOICE2` = cal / calTick / calLoad / open / close.
- Round 3 (2026-12-05 18:51 Thai time, ~1,000 credits, 524 left): `chart/voice/num/` (68 word clips) for chart 4.3.3 — numbers are said by
  joining them (see the chart 4.3.3 entry). Proof list updated (3 rounds, 331 files).

## Added 2026-12-07

- **Market Brain "Thai spending" tab** (`thcons`, after Thailand; new Brain source `zb_thcons.js`, built between `za_review` and `f_pf`;
  CSS "2026-12-07" block at the end of part-83.css, prefix `bz-tc-`; sources archive `brain-sources-2026-12-07.tgz`). Admin only (not in
  `REV_TABS`). Why Thai shops are quiet: hero verdict + 6 KPIs, Q3/2026 growth by part (NESDC), 9 factor cards with a 1–5 pressure score
  (`TC_F`: debt, cost of living, jobs, credit, tourists, online / cheap imports, confidence, K-shape, ageing) and their sources, what holds
  spending up (`TC_UP`), each factor on a chart (BIS debt + 80% line, CPI vs policy rate, arrivals `TC_ARR`, online share, 65+, savings),
  all factors on one z-score chart + Pearson correlation with household consumption growth (same year / year before, 2006–2025 without
  2020–21, `tcRead()` explains the strongest links), groups of Thais (`TC_WHO`), 2027 outlook (`TC_FC` BOT / NESDC / MoC, 3 paths, live
  watch list), notes for Thai stocks (learning only), dated sources `TCS` (facts read 2026-12-07 — **update `TC_*` when NESDC / BOT
  publish new numbers**). Print: in all / full / economy, new type `threp` "Thai economy & spending report" (thcons + thai), "Print this
  page" works on the tab.
- **Data:** `scripts/fetch_brain_ext.py` `build_thcons` → `brain_ext.json` key `thcons`: BIS `WS_TC` household debt % GDP (`hh_debt`,
  quarterly, dates = middle month of the quarter), BIS real house prices (`house_real`), World Bank yearly `wb` (cons_g, gdp_g, cons_sh,
  age65, unemp, save, arrivals, cpi_a).
- **World outlook scenario cards (p_world.js):** `phEdge()` — when growth or inflation momentum is within 0.1 of zero the "now" card says
  "Borderline" and the card next door says "right next door"; the help fold explains that the big % = 6-month odds, ✓ = early signs,
  "now" = today's quadrant (owner asked why a 22% card was "now" while a 50% card had 4 ✓ — not a bug).
- Local Brain test: route **all** Worker calls (CORS `*` + `Access-Control-Allow-Headers: *`) and block service workers, or the admin key
  is dropped and the Brain asks for it.
- **Data licences (owner's order, 2026-12-07):** Binance market data is used under the Binance Vision Terms of Use (updated Aug 2026):
  CC BY-NC-SA 4.0 — credit Binance, non-commercial only (commercial use needs a written enterprise agreement with Binance), no implied
  endorsement, shared derivative works (chart pictures) keep the licence. Twelve Data = the free Basic plan: internal non-display use, not commercial, 800
  requests a day / 8 a minute (the Worker's schedule uses ~650) — never publish pictures or prices from it (public display needs a business
  plan, Venture from about $149/month). `SPACEZ_SOURCES.html` (Binance + Twelve Data rows) and the chart
  (4.3.7) say so; the Mac manual 09_BEFORE_CHARGING_MONEY.md lists it as a must-do before charging money.

## Added 2026-12-10

- **Greeting voice (part-100):** "สวัสดีค่ะ แอดมิน" sounded broken because the same greeting could start twice a moment apart (first tap +
  the sign-in check finishing / the role flickering while the admin key is checked) and each start stopped the clip already playing.
  `greetRole` now skips the same greeting while it plays and for 30 s after (`lastGreet`, `audio.__code`), no greeting cuts another, and
  `recheck` waits 900 ms (was 350) for the role to settle. min/part-100.js rebuilt with esbuild 0.25.12.
- **Chart 4.3.9:** replay drawings safe across reloads / self-updates (see the chart entry above).
- Mac manual `📖 คู่มือระบบ/10_LEGAL_TEAM.md` = the owner's "legal team" checklist (data licences, code / look, voices / pictures, exams,
  documents, PDPA, posts / investment talk, before income); the `spacez-legal-team` skill uses the same rules.

## Added 2026-12-13

- **SPACEZ Chart 4.4.2** (2026-12-14): price badge + its menu, pictures without grid / price line, pill in the island colour + date, data-credit switch.
- **SPACEZ Chart 4.4.1** (evening): the picture's island pill now floats on the chart (one piece, edge to edge), owner's request.
- **SPACEZ Chart 4.4.0** (see the chart line above): cleaner save-picture sheet + island-style picture header, saved chart frames for before / after
  pictures, and a safer put-back after making a picture (the owner saw the price scale go missing after closing the sheet; not reproduced in tests —
  ask her for a screenshot if it happens again).
- Desk cards (not in the repo): PDFs + build scripts in `~/Documents/📄 SPACEZ REPORTS (เอกสารดาวน์โหลด)/🪧 การ์ดตั้งโต๊ะ (DESK CARDS)/`.

## Added 2026-12-14

- **SPACEZ Chart 4.4.3** (see the chart line above): ALT in the price-label words, 12 new premium label effects, an Alternate-count (ALT) menu for
  every Elliott count, a prettier picked-wave light and 8 more Dynamic Island edges.

## Added 2026-12-15

- **SPACEZ Chart 4.4.4** (see the chart line above).
- **ElevenLabs:** the connector now uses the owner's other account — **Starter (paid), active** (usage 15 Dec: ~6,100 + this batch of 40,000; credits reset
  11 Jan 2027). Clips made now are commercial-use. A voice test flow `A3vxoORtjZWQrOeahqCK` compares Brielle with KawaIIchan (`orJJwOpc1v9dJbhXKsPq`, Japanese
  anime-style) — **the owner chose to stay with Brielle** (`6u6JbqKdaQy89ENzLSju`). New clips flow `WHTr4FGBHW1TUicWX4Tc`.
- **TERMINAL admin voice (part-102 + min rebuilt with esbuild 0.25.12):** `adm-acc-plan`, `adm-acc-perm`, `adm-acc-exp`, `adm-acc-role`, `adm-acc-off`,
  `adm-acc-on` (picked from the fields of an `accounts/update` body), `adm-broadcast` (`broadcast`), `adm-exam-new` (`cexam/create`, `cexam/sets/create`),
  `adm-key` (`key/rotate`), `adm-ebook` (`ebook/upload`); files `assets/voice/hello/terminal-adm-*-th|en.mp3`.
- **Member data check (owner's question):** Binance markets (PAXG gold, crypto, the new USDT/fiat pairs) are fine for members while the site is free
  (CC BY-NC-SA: credit, non-commercial); Twelve Data gold stays team-only; the other FX pairs (USDJPY, USDCAD, GBPUSD …) come through the price Worker
  (OANDA / Yahoo, personal use) and stay team-only — Binance has no JPY / CAD / GBP pairs. A short tester without Twelve Data = a **Reviewer account with
  an end date** (chart: not team → no Twelve Data / Yahoo markets, every tool works).

## Added 2026-12-16

- **SPACEZ Chart 4.4.5** (see the chart line above): the owner picked Dynamic Island ideas 2 · 5 · 7 · 8 (touch card, news countdown, replay P&L
  strip, island at the bottom on phones), then asked (00:01) for a speaker button, a fix for "the voice wave shows but nothing is heard", a softer
  rainbow orb + an opening effect, and chart data separated per account.
- **Economic calendar fix:** since 2026-12-11 FRED refused the User-Agent of `fetch_econ.py` ("Mozilla/5.0 (spacez-terminal economic calendar)" —
  every release page timed out), so `data/econ.json` kept only the central-bank days (no CPI / NFP in the site calendar or the chart countdown). The
  script now sends the same UA as `fetch_brain.py` (answered at once), tries twice, and a release whose calendar cannot be read keeps its events from
  the last good file (`_old_events`). `data/econ.json` was rebuilt from the Claude cloud session.
- Shipping from the Claude cloud session works too (its clone of the repo can push) when the Mac is offline; pull on the Mac afterwards.

## Added 2026-12-16 (afternoon)

- **SPACEZ Chart 4.4.6 — Market Brain in the chart (admin only)** (see the chart line above). Owner: "bring the Market Brain's values and
  forecasts into SPACEZ Chart, admin only, to help forecast gold — first version, as good as possible". Numbers match the Brain page in % terms
  (same data files + same formulas); the Yahoo / FRED-derived numbers stay admin-only and out of saved pictures.

## Added 2026-12-16 (evening)

- **Market Brain quality check (`scripts/brain_qc.py`, called from `brain_px.py`, brain-data job).** The owner had three outside AIs review
  chart 4.4.6; all asked first for proof that the % are honest. `brain_px.backtest()` now also returns its walk-forward points; `brain_qc.quality()`
  writes `px.<asset>.qc` (read only by the chart — the Brain page's numbers did not change): per horizon `dir` (Brier raw / Platt-corrected / past
  up-rate, reliability bins, balanced accuracy, `use`), `band` (normal vs fat tails vs fat tails + skew: pinball, coverage 68 / 95, breaks above /
  below, quantiles `zall`), `reg` (by regime) and `sw` (tested "no mean reversion in trends, no momentum in ranges": not better, not used); `touch`
  and `race` checks against daily highs / lows (`yf_daily(..., hl=True)`, ticks > 6 daily sigmas cut); `regime` today. Anything fitted for year Y uses
  only results known before 1 Jan Y. `brain_qc.macro_test()` (gold, once a day — reuses `macro_bt` when `at` = today, to keep the job under its
  20 minutes) tests the chart's macro piece with data known on each day: none / old (broad dollar) / dxy / roll (5-year betas). Result 16 Dec 2026:
  every version made gold worse (direction 59 → 55 % at 3M) → `use` null → off in the chart. `px.ledger` = one compact line per asset per day
  (date, price, per horizon [e, q2.5, q16, q50, q84, q97.5 in bp, chance up x10]), daily for 60 days, weekly after, kept ~13 months, never rewritten.
- Findings (16 Dec 2026): gold direction ≈ coin flip at every horizon; gold 68 % ranges held 70 / 67 % at 1W / 1M but only 59 / 53 / 52 % at
  3 / 6 / 12M (the rally broke above); bitcoin 3M+ direction is a real edge (Brier 0.22–0.16 vs 0.27 base); S&P / Nasdaq % are honest but only
  the usual up-rate; touch formula said 27 % and 26–30 % happened (USD/THB 44 % — Yahoo FX highs / lows look wrong, so no correction there).

## Added 2026-12-16 (night)

- **SPACEZ Chart 4.4.8 + 4.4.9** shipped (see the chart version line). The owner's round-1 list (card row, plain Brain scenarios,
  magnet, island step + lock, lower bars, even number voice, premium profile, 8 backgrounds + own picture, trend-based Fibonacci time,
  tidier wave-4 labels) and round-2 list (account sync, empty start for new non-admin charts, packages page, six more techniques).
- **Worker `POST /api/chart/sync`** (`handleChartSync`, Mac copy of `line-qr-worker.js`; written in the cloud session while the Mac was
  offline, backup of the version before it = `line-qr-worker.before-2026-12-16.js`): KV `chart:sync:<who>` (who = `u:<username>` or
  `admin`) = {rev, at, it:{"set|market|id": drawing}, del:{key: time}, sl:{set: name}}; a drawing is replaced only by a newer `updated`;
  a tombstone wins over anything not newer; tombstones older than 90 days are dropped; ≤ ~4 MB per account (`too_big`). Answers `same`
  when nobody else wrote since the caller's `rev`. Until the owner pastes this Worker into Cloudflare the chart shows "ยังซิงก์ไม่ได้ ·
  รอเปิดระบบที่เซิร์ฟเวอร์" and keeps drawings on the device as before. KV free plan = 1,000 writes a day for the whole account; the chart
  pushes at most every 15 s and only after a change.
- New voice clips (ElevenLabs Starter, paid, active; Brielle, eleven_v4, flow `WHTr4FGBHW1TUicWX4Tc`, 16 Dec 2026 ~16:23 Thai):
  `chart/voice/lock_on`, `lock_off`, `tip/fibtime3` (th + en). Generation ids + SHA-256 are in the cloud session's
  `manifest-4.4.8.txt`; copy them into the Mac voice proof folder when the Mac is online.


## Added 2026-12-17 — SPACEZ Chart 4.5.0 (owner's long list, 17:47 Thai)

- **Long / Short** (`p9zy_v450.js`): prop-bar button `p5pos` (the colour button is removed for orders) → panel with typed entry / TP / SL
  (checked for the right side), "use current price", R:R chips (TP from the SL), profit-side / stop-side colours, fill strength, text size
  S–XL, alert + voice switches. Kept on the drawing as `d.pos` {tc, sc, op, fs, al, vo, st wait|open|done, res {k tp|sl, t, p}};
  last style in localStorage `spz.chart.pos`. Drawn by `ordDraw` (gradient zones, status chip beside the entry label, hit marker).
  `posTick` (0.7 s) follows every order from its entry time with live prices — no right-edge limit — waiting → open (voice `pos_open`)
  → TP / SL (island card via `htShow` with `mine`, voice `pos_tp` / `pos_sl`); the 4.4.5 touch card no longer handles orders itself.
  Debug `SPZ_CHART.pos()`, `.posSim(fromPrice)`.
- **Whole-count label** (`d.whole` {l, cu, dg 0|1|2 degrees up, alt, fr cap|ring|box|none, pos end|mid, c, cm}): prop-bar `p5whole` →
  choices per pattern (`WH_OPT`: 12345 → 1 3 5 A C; ABC → W Y X A B C 2 4 D E Z; triangle → 4 B X E Y Z; WXY(XZ) → 2 4 B X A W Y / Z),
  label drawn in the higher degree's notation (`whText`), framed capsule like ALT, optional "ALT :" and a bracket over the whole count;
  clickable (`WHB` + `bodyHit` wrapper). Voice `whole_set`.
- **Projection path / arrow** `d.pfx` flow · comet · beads · chev · wave · neon, `d.pfs` s|f (panel tiles are live canvases);
  **zone box** `d.rad` 0–60 or 'pill'. `cleanDrawing` keeps all new fields.
- **Island** (`p9zy_v450b.js`): click burst + mouse light removed; `islBrandFx` redeclared = the SPACEZ mark (owner's logo traced to
  `SPZ_LOGO_D`, viewBox 0 0 64 100; copy in the chart folder `icons/spacez-mark.svg`) draws itself, fills, SPACEZ opens beside it, one
  sweep (classes lx0–lx3, lxb); Settings → Dynamic Island "island icon" planet / SPACEZ mark (localStorage `spz.chart.islic`).
  Full pages: `#upPage` / `#admPage` are moved inside `#app` and `html.fp-open` lifts the top bar (only the island stays visible) above them.
- **Techniques**: helper box at the top of the technique panel — scan (a light sweeps the chart, findings pop), confluence bands
  (`tqConfOf`: findings of ≥ 2 technique families within 0.35 ATR, ★ = families, localStorage `spz.chart.tq`), guided tour
  (`#tqTour`, spotlight veil, ‹ › keys, restores the view). `alZones` remaps breakers / IFVG / BPR to their own clips; `tqEvents` (2 s, needs
  the alert bell) speaks BOS / CHoCH / kill zone / S-R / pivot / trend-line break / pattern confirmed / harmonic PRZ / confluence (≥ 3).
  Debug `SPZ_CHART.tq()`, `.tqScan()`, `.tqTour()`, `.lx()`, `.islIc(k)`.
- **Ranks + admin console** (`p9zy_v450c.js`): ranks admin (locked, everything) · editor · reviewer · elite · ultra · pro · free. Rights =
  `tech, tech2, wave, div, replay (x|d daily only|a), alert, sync, bgimg, tf, scr2, lay (max charts)`; Market Brain stays admin-only and
  Twelve Data / Yahoo stay admin + editor (data licences — not in the table). The chart asks `POST /api/chart/me` (start, every 5 min,
  on focus) and caches it in localStorage `<LS_KEY>.plan`; **until the new Worker is live nothing is limited**. Gates: window-capture click
  listener + wrappers on `AW.toggle`, `Layout.set`, `setTF`, `scr2Open`, `syPull/syPush`; `planEnforce` switches off what is outside the
  plan. Profile: rank card (crest with the mark) + "Admin console" for the admin; members see their rights.
  Console: unlock = admin key (same as Connected Users) → Worker op `unlock` → 20-minute session `atok` kept in memory only; tabs users
  (search, filters, detail: chart package, role, on/off, end date, sites, TERMINAL package, name, note, reveal / reset password, delete
  with two confirms), ranks & rights table (save → KV `chart:ranks`), create users (count, role, packages, end date, sites → copy list).
  Debug `SPZ_CHART.plan()`, `.planSet(rank)`, `.adm()`.
- **Worker** (Mac copy updated, backup `line-qr-worker.before-2026-12-17.js`; must be pasted into Cloudflare — this paste also turns on
  the 4.4.9 sync): account field `cplan` (free/pro/ultra/elite, in create / update / `accPublic`); handlers `handleAcc{List,Create,Update,Reveal}`
  take a third argument `pre` (already authorised by the chart console); new `POST /api/chart/me` and `POST /api/chart/admin`
  (`CHART_PLANS`, `CHART_RANKS`, `CHART_FEATS`, `CHART_RANK_DEF`, KV `chart:ranks`, sessions `chart:adm:<sha256>` TTL 20 min bound to the
  SHA-256 of the chart token). Existing member accounts have no `cplan` = **Free** once the Worker is live — set packages in the console.
- 46 new voice clips (ElevenLabs Starter, paid, active; Brielle, eleven_v4, flow `WHTr4FGBHW1TUicWX4Tc`, 17 Dec 2026 18:22–18:24 Thai):
  `pos_tp|sl|open`, `whole_set`, `sty_bos|choch|kz|brk|ifvg|bpr`, `tq_sr|pv|tl|cp|hm|conf|scan|tour|none`, `adm_open|lock|saved`, `plan_lock`;
  the console also reuses the TERMINAL admin clips through `../../assets/voice/hello/terminal-…`. Proof: Mac voice folder (round 6).

## Added 2026-12-17 (night) — SPACEZ Chart 4.5.1 (owner's notes after trying 4.5.0, 20:24 Thai)

- New piece `p9zz_v451.js` (after `p9zy_v450c.js` in build.sh). Redeclares `whDraw`, `wholePanelHTML`, `islBrandFx` on purpose.
- **One ALT button** in the prop bar of an Elliott count: the 4.5.0 `p5whole` button is removed; ALT opens a panel with two tabs —
  "ALT ป้ายคลื่น" (the 4.4.3 per-label alternate, `D.panel = 'alt'`, laid out in cards by `a451Cards`) and "ALT ทั้งชุด · ดีกรีใหญ่"
  (the whole-count label, `D.panel = 'whole'`); last tab in localStorage `spz.chart.altTab`; a small gold badge on ALT shows the
  whole label. Panel class `.a451p` (sticky header + tabs, up to 76% of the chart). The old chips forced every `<i>` to 9 px boxes
  (`.pp-chips button i`), which made the degree / frame / ALT previews look broken — all previews are now one calm size.
- **Whole-count label** (`d.whole`): new `sd` ('up' / 'dn', none = auto: a count whose first leg goes up → below, down → above; for
  'end' auto = beyond the last point) and `bk` (none = brace, 'line' = straight line with end ticks, 'arrow' = two-way arrows; label sits
  on the line) for `pos: 'mid'` = one horizontal line from the first to the last point. "ALT : W" draws ALT, ":" and W in their own
  colours. Live SVG preview of the count with the label at the top of the tab (`whPrevSVG`, same rules as `whDraw`).
- **Degree colours** (`DPAL`): v2 ladder (default) Subminuette `#8a93a3` → Minuette `#86a5c7` → Minute `#4fc0dc` → Minor `#4b8dff` →
  Intermediate `#8667ff` → Primary `#c057f5` → Cycle `#ff6aa6` → Supercycle `#ffc43d` (quiet/cool → bold/warm, gold = biggest, no
  candle green/red); v1 = the old colours. `DEG[k].col` is set at load; counts whose colour is still the other set's default for their
  degree are moved (`dpMigrate` every 5 s via `syLocal()`, bumps `updated` so sync carries it). Chooser "ชุดสีดีกรี" in the degree
  menu (`degHTML` wrapper, `[data-dp451]`), localStorage `spz.chart.degpal`.
- **Island logo moment** (overlay `.isl-lz`, classes `lz0`–`lz6`, ~4.6 s): mark draws itself → metal fill + two elliptical light rings
  → SPACEZ opens → sheen through the mark + star at its tip → mark and name glide into the island's own icon / name (`lzHome`) → hand-over.
  The island icon is now the SPACEZ mark by default (if `spz.chart.islic` was never set) and is repainted every second (the island
  rebuilds its icon at times). Resting mark uses the metal gradient `#spzMetal451`.
- Debug: `SPZ_CHART.dpal(k)`, `.dpMig()`, `.wh451(id, patch)`, `.altTab(k)`, `.lx()`.

## Added 2026-12-17 (late night) — SPACEZ Chart 4.5.2 (owner's notes 23:17 Thai)

- New piece `p9zz_v452.js` (after `p9zz_v451.js`); it redeclares `islBrandFx`, `islIcRow` and `tqDrawScan` on purpose.
- **Island logo moment v3** ("eclipse rise", overlay `.isl-lz3`, classes `lz30`–`lz35`, ~4 s): the SPACEZ mark ALONE in the middle — dark
  silhouette with a bright rim against a light growing behind it, a fine anamorphic streak and star dust drawn in, chrome fills from the top
  (`lz3-wipe`, spring scale), one sheen + a star at the tip, then the mark glides into the island's icon slot (`lz3Home`). The owner found the
  4.5.1 rings + "SPACEZ" text ugly. Island icon = the mark for everyone once (`spz.chart.islic2` flag); Settings lists the mark first,
  planet second.
- **Degree colours** (`DPAL.v2` in `p9zz_v451.js`) a little deeper: sub `#747f91` · mnu `#6389b8` · mnt `#22aecb` · min `#3a72f2` ·
  int `#7150f2` · pri `#ad3fe6` · cyc `#e8448a` · sup `#f4b228`; `v2a` = the 4.5.1 ladder (its counts move over too); chooser labels
  "ไล่ระดับ" / "ดั้งเดิม".
- **Background art:** `hole` = the TERMINAL Stock Universe black hole (`bhSprite452`, port of part-77 `bhSprite`) + turning disk specks on a
  faint violet deep-space backdrop; `milky` and new `neb` (เนบิวลา) = gas clouds from seeded value-noise fBm with domain warp (`gasTex`,
  ≤ 560 px wide, drawn once per size into `bgBig`), stars with diffraction spikes (`spikeStar`). Other scenes unchanged.
- **Technique scan HUD** (`TQS.dur` 2.6 s): grid on the scanned side, corner brackets, beam with ruler ticks + glint, lock-on reticles with tags
  (`TQ_TAG`), read-out pill with progress at the top centre under the top bar (`ctTop()`). The technique helper box (scan · confluence ·
  tour) and the confluence bands are admin-only (`tqBoxHTML` / `tqDrawConf` wrappers); the wave assistant is admin + editors only
  (`chartTeam()`; `html.aw452-lock` hides `[data-act="autowave"]`, `#awCard`, `#awChip`; `AW.toggle` / `AW.run` wrappers; turned off for others).
- **Clock** bottom right always on (time + date; `Clock.tick` replaced, `ST.clock` ignored); Settings section only chooses the clock's date
  format (`spz.chart.clkdf`: iso / th / dmy / wd). The chart's own date format row stays, relabelled.
- **Price-label words:** "Critical Level" first in `PL_PRESETS` (the horizontal-line words already had it).
- Debug: `SPZ_CHART.lz3()`, `.clk(k)`, `.bgCache()`.

## Added 2026-12-21 — SPACEZ Chart 4.5.3 (owner's notes 18 Dec, 01:04 Thai)

- New piece `p9zz_v453.js` (after `p9zz_v452.js` in build.sh). It redeclares `pushUndo`, `popUndo`, `undo`, `redo` and `islBrandFx` on purpose.
- **Undo / redo like TradingView / Word:** a pair of buttons `#tbUndo` (`.tb-ur`) in the top row after `#tbAct` on a computer. When the
  top row has no room before the island (`urPlace`, room measured every 1 s, needs 74 px, +10 to come back), the pair floats at the
  chart's top right, left of the price axis (`.tb-ur.flt`). Phones keep the dock-strip buttons. While the pair shows, `html.ur453` hides
  the left-rail undo / redo. A glass tooltip `.ur-tip` says what will be undone / redone ("ย้าย เส้นแนวโน้ม", `hzDesc` diff by drawing
  id), the key (⌘Z / ⇧⌘Z on Mac, Ctrl+Z / Ctrl+Y elsewhere) and the steps left. With nothing left the button is dim (`.off`; rail /
  dock buttons get `.dim`). The island says "ย้อนกลับ · <what>".
- **History:** steps are kept per drawing set + market (`hzKey()`; the replay sandbox gets its own `rep:` key), at most 100 (`HZ_MAX`).
  Besides the existing explicit steps, a settle check (`hzSettle`, 0.65 s after the last `changed()`, plus a 1.5 s backstop on `D.ver`)
  makes a step for any change made without one (panels, ALT, whole label, orders …). It only does this within 4 s of the person's own
  input and ignores `updated` / `pos.st` / `pos.res`. Cloud sync (`cs9Apply`) and the degree-colour move (`dpMigrate`) never become
  steps. While a drawing is being placed, undo takes back the last point (one point left → the drawing is cancelled) and redo puts it
  back. Debug: `SPZ_CHART.hz()`, `.undo()`, `.redo()`.
- **Island logo moment v4** (`islBrandFx`, ~6.4 s): the 4.5.2 eclipse-rise mark → the mark lifts away upward with a light trail (`lz36`,
  `.lz3-trail`) → SPACEZ opens in the middle letter by letter with a sweep and a glint (`lz36w`, `--bx` measured with the wide letter
  spacing). On phones that hide the name the word still shows; if there is no room it fades out where it stood (`lz37`). Then the market
  name and price come back one by one (`bback`). A tap on the island stops it. Debug: `SPZ_CHART.lz()`.


## Added 2026-12-24 — Elliott Wave Classroom v3 + World outlook as buttons

- **Menu 08 Elliott Wave Classroom** (`assets/js/part-103.js` + `css/part-103.css`, loaded after part-102; prefix `ew3-`;
  `window.__SPZ_EW3` = html / after / click / lede / open / view / units / state). part-65 `renderShellOne` hands room 'ew' to it (falls back to
  the old layout if part-103 is missing); the Stock Classroom ('stk') still uses part-65's own layout. Home = progress ring + "start / continue"
  + 11 coloured units (`UNITS`, lesson ids; a lesson not listed lands in the last unit). Lesson = the same Worker content and drawings, cut at
  its own H3 headings into numbered topics: "ทีละหัวข้อ" (default) or "ทั้งบท", previous / next topic, next lesson ticks the lesson off, 3 text
  sizes. localStorage `spz.ewc.v1` {done, last, mode, fs}. Drawings with more than 13 labels scroll sideways on phones (`ew3-wide`).
  Use `div`, not `<section>` / `<footer>`, inside pages: the site's global section padding and part-88's footer logic hit nested ones.
- **Market Brain → World outlook** (Brain source `zc_world3.js`, built between `zb_thcons` and `f_pf`; sources archive
  `brain-sources-2026-12-24.tgz`; CSS block "2026-12-24" at the end of part-83.css, prefix `bz-w3`): the long page is now 8 buttons, one section
  at a time (`W3S`: sum, own, scen, mine, grp, map, chart, how). `vWorld3()` cuts up the original `vWorld()` HTML, so numbers and formulas are
  unchanged; `XV.world(true)` (print / PDF) still returns the full original page. Summary has 4 answer cards; stocks are one line each
  (`w3List`, tap = full card); scenarios one at a time or all four. Open section in sessionStorage `spz.brain.wsec`; buttons use `data-wsec`,
  a link from another tab uses `data-go="world" data-wsecgo="own"`.

## Added 2026-12-25 — two classrooms to choose from, Stock Classroom v3, new legal pages

- **Room chooser** (`window.__SPZ_ROOMS(cur)`, part-104): "อยากเรียนอะไร" = two cards at the top of the home view of both rooms —
  Stock Classroom (`#/stockclass`, free for everyone) and Elliott Wave Classroom (`#/elliott`, needs access). Menu groups are renamed to match
  (part-15: `room:'free' | 'need'`, chips เรียนฟรี / ต้องมีสิทธิ์); menus 01–07 carry the chapter names. The lock card and lock badge for
  Elliott / auto wave count now say "ต้องมีสิทธิ์" instead of "admin only" (part-46 `lockNeed`, `toastRoom`, `toastRoomWhy`). Access rules are unchanged.
- **Stock Classroom v3** (`assets/js/part-104.js` + `css/part-104.css`, after part-103; prefix `sk3-`; `window.__SPZ_SK3` = view / go(id) / home / room …):
  87 lessons in one map — step 1 the 7-chapter course (`c-<route>`), step 2 the 26 step-by-step lessons (`l-<id>`, part-84), step 3 the 54 library
  lessons (`sk-…`, Worker `/api/classroom/public`). Same reading shell as the Elliott room: one topic at a time or the whole lesson, 3 text
  sizes, previous / next, progress. The blocks that used to sit under a chapter (open an account, style test, 4 kinds of stock, glossary, 13
  signals, 4 markets, 10-step tour) are now topics of that chapter (`EXTRA`; the same DOM nodes are moved, parked in `.sk3-keep`).
  Storage: `spz.stkc.v1`; ticks stay in `spz.course.v1` (part-89) and `spz.sks2` (part-84), so nobody loses progress.
- **part-103 is a factory** now: `__SPZ_EW3.make(cfg)` builds a room, `.kit` = shared helpers; per-page state is on `root.__ew3`.
  part-89 (`__SPZ_COURSE` steps / ch / quiz / calc / isDone / setDone / reset), part-84 (`bodyHTML`, `__SPZ_SK2`) and part-65 (`__SPZ_STKLIB`) expose
  their content to part-104; part-89's old chooser, bands and pill switch themselves off when `__SPZ_SK3` exists.
- **Light theme:** the step-by-step drawings (`#skStart .v …`) got their own light colours at the end of part-104.css (numbers were dark on dark).
- **Print the whole site** (part-92): opens every topic first (`html.spa-all`), skips the room shell, topic headings print as "1. …".
- **Legal pages:** `SPACEZ_PRIVACY.html` + `SPACEZ_SOURCES.html` rewritten on `assets/css/spz-legal.css` + `assets/js/spz-legal.js` (tabs between the
  two, quick-summary tiles, contents list, TH / EN, follows the site theme). The data controller is shown as "โฟกัส · ผู้พัฒนา SPACEZ TERMINAL" +
  Instagram @spczterminal (owner's request). **Before charging money put the full legal name and a contact address back** (PDPA notice).
  All credit / licence lines are kept — do not shorten them.
- Small old bugs fixed: glossary filter bar shows Thai for Thai visitors (part-14); the big drawings of "รู้จัก 4 ตลาด" had shrunk to 16 px (part-87.css).

## Added 2026-12-25 (b) — SPACEZ Chart 4.6.0 (owner's list, 25 Dec 00:19 Thai)

- **Why the "clean" gold looked like Binance:** when Twelve Data did not answer, the app silently drew the PAXG token under the same name
  (PAXG high / low error vs a broker ≈ $7 per hourly candle). Now the stand-in is the live spot index and a chip `.lg-sub` under the
  OHLC line says so (`feed.sub`).
- **New gold `XAUUSD_SPOT`** (shown as XAUUSD, first in the search, starred once — localStorage `spz.chart.spotpin`), feed kind `bxi`:
  Binance Futures index price (`indexPriceKlines` + `wss://fstream.binance.com/market/ws/xauusdt@markPrice@1s`, field `i`; the old `/ws/`
  path sends nothing). Typical hourly high / low error ≈ $0.9 vs a broker feed. `BX.K` = daily gap index − spot; for the team it is refreshed from
  `xau_log` in `data/market_lite.json` (Swissquote readings, `xau_log()` in `fetch_market.py`), everyone else keeps the last knot.
  `XAUUSDT_F` = the 24-hour contract with real volume. Silver, platinum, palladium, copper, WTI, Brent and natural gas use the same index feed.
  PAXG is labelled PAXG, Twelve Data "XAUUSD 2". Binance Futures answers 451 to the cloud / GitHub Actions: only browsers can read it.
- **History `chart/hist/*.bin`** (121 pieces + `x.json`, 26 MB; AES-GCM + gzip, key inside app.bin): 1h, 15m, 5m, 1m candles 11 Jun 2004 → 23 Dec 2026;
  daily from 30 Aug 2000 for the team (Yahoo), monthly averages 1960–2004. Admin, editors and reviewers scroll without limit (420,000 candles per
  timeframe), others 60,000 and only the live source. Sources + licences: `SPACEZ_SOURCES.html` and `tools/goldhist/README.md` in the chart source.
  `chart/sw.js` keeps the pieces in their own cache `spacez-chart-hist-1` across updates.
- **Points stay on their candle** (`lPt` / `lPtFind`): a point put on a high / low is looked up again on every timeframe.
- **Own icon per market** (`icArt`, `icHTML`), "go to" row in the timeframe menu (first candle · date · latest).
- **Market Brain in the chart (admin):** two new first tabs for gold. "Summary": headline, today's likely swing, five desk checks, levels with the
  chance to touch them today, looking ahead 1W–6M, if / then, next releases. "Institutional": HAR range model, order flow + open
  interest, VWAP + volume profile, trend-fund flip prices, CFTC positioning, long / short accounts + order book, macro, hours, news impact; each card
  has a plain reading and its test result. Live: price every 2 s, flow every 10 s. On intraday charts these tabs draw today's 80 % range, VWAP, most traded
  price and flip prices instead of the months-long cone (switch "วาดเส้นเหล่านี้บนกราฟ"). Test numbers: 4,353 days, 80 % range held 80.1 %;
  trend and fund positioning did NOT improve direction — the page says so, keep it that way. Debug `SPZ_CHART.pro()`, `.bx()`, `.lp(id, i)`.
- Before charging money: the Binance feeds, the HistData weeks (17 Dec 2010–13 Jan 2011, no clear licence) and the CC0 set's origin must be re-checked.
- **Economic calendar 2027:** on 24 Dec FRED still had no 2027 release dates, so the site calendar and the chart countdown would have missed the
  8 Jan jobs report and 13 Jan CPI. `scripts/fetch_econ.py` `PUBLISHED` = the agencies' own 2027 dates (BLS, Census, BEA), used per
  release only while FRED has none for that year. Add 2028 when published.

## Added 2026-12-25 (c) — SPACEZ Chart 4.7.0: wave assistant v4 (owner's note 21:41 Thai, with a photo of the card)

- Owner: the top of the wave-assistant card should look better and be smarter; she likes the structure tree ("like code"), only make it prettier; a better
  "also show the system's count" button; add whatever Elliott Wave can use. She did not limit how.
- New piece `p9zz_v470.js` (after `p9zz_v460c.js`), card class `.w7`, styles `#sty470`; redeclares `leadCardHTML`, `treeHTML`, `renderAwCard` on purpose. State `W7`,
  localStorage `spz.chart.wva` {tab, shut}. Still admin + editors only.
- **Top** (`w7Facts`, `w7Head`, `w7Say`, `w7Map`): headline "กำลังเดินคลื่น (V)" + one plain sentence, map of the count (real price faint behind, inner counts in their degree
  colours, now dot, target box, support line), "we are in" path from the big wave to the small one, three tiles (textbook score, risk : reward to the near edge of the
  target against the last point, usual time window from wave-time ratios). Tabs: `w7Ladder` (all levels high → low with the price in it, the owner's planned point, the inner target,
  confirmation points = end of the inner wave 1 and the B / X / D of the correction before), `w7Plan` (if right / if wrong + risk bar), `w7ChkHTML` (`w7Checks`: rules vs guidelines,
  incl. alternation by shape, wave 4 near the inner wave 4, time balance, AO momentum in % of price). The score counts textbook points — it is NOT a probability; keep it so.
- **Tree** (`w7Rows`): indent guides in the degree colours, fold / expand, filter by fine / look / wrong, "now" row, quick fix buttons on notes (`w7Fix`: line up a start / end with the
  bigger wave's point together with the counts that share it, or put a count one degree lower; undo works). `stCheck` messages carry codes `so`, `eo`, `dg` for this.
- **Bottom:** switch "ให้ระบบช่วยนับ" + does the system see the next leg the same way (`w7Cmp`). The system's share is now called "น้ำหนัก / weight" (it was "โอกาส", but it is only a score share).
- The card is not re-drawn between a press and its click (`W7.hold`). Debug `SPZ_CHART.wva()`, `.wvaFix(kind, id)`.

## Added 2026-12-25 (d) — SPACEZ Chart 4.8.0: who holds what (CFTC COT) (owner's request 22:16 Thai, from an EWI post)

- **Data:** `scripts/fetch_cot.py` → `data/cot/<market>.json` (24 markets, reports since 3 Oct 2000) + `data/cot/index.json` (newest numbers of all, official release calendar).
  It is started from `fetch_brain_ext.py` (brain-data job, twice a day) and stages its own files, because workflow files cannot be pushed. Files are only written when something changed;
  a failed or thin download never replaces them. Source: CFTC Public Reporting API (public domain, credit "CFTC"; the CFTC seal must not be used).
- **Formula, checked against EWI's own labels** (47.79 / −54.63, 10.76 / −13.33, 13.52 / −16.10, 13.91): (long − short) ÷ (open interest − non-commercial spreading), from the
  **Futures-and-Options COMBINED** legacy report. The futures-only report does not match.
- **Since 16 Dec 2026 the CFTC publishes twice a week** (Monday's positions on Wednesday, Wednesday's on Friday; before: Tuesday's on Friday). "1 week" = the report closest to 7 days earlier;
  3-year statistics use one report per calendar week. Every report keeps `asOfDate` and `releaseDate` (shutdowns 2013 / 2018–19 / 2025, ION 2023, holidays are in `LATE` / the rule).
  The official calendar in `OFFICIAL` runs to Dec 2027 — add 2028 when published.
- **Chart:** `v4/p9zz_v480.js`, prefix `ct`, state `CT`, localStorage `spz.chart.cot`; indicator key `cot` (own pane: % · 0–100 · Z, second view = fund groups), card `#ctCard`
  (overview, wave points, all markets, how to read), button `#btnCot` (phones: `[data-cotopen]` in the dock strip). `lay448` and `prCot` are redeclared there on purpose.
  Pane = release dates (no look-ahead, also in replay); wave-point tags and the comparison use the extreme within a week of the turn.
- **Access:** `ctOK()` = role admin or editor (reviewers sign in as editor). Members get no button, no list row and no download. The JSON files themselves are public data on a public site.
- **Tested** (`tools/cottest` in the chart source, 2003–2026, counted from the day after release): it describes who is still in; it does not predict direction. The card says so — keep it.
  Debug `SPZ_CHART.cot()`, `.cotOpen()`, `.cotMap(n)`.

## Added 2026-12-26 — SPACEZ Chart 4.8.1: the positioning indicator made easy (owner: "ให้มันดูง่ายกว่านี้ … Plot ในกราฟ … ไม่รู้ว่ามันดูยังไง")

- `v4/p9zz_v481.js` (after `p9zz_v480.js`) + small hooks in `p9zz_v480.js`. New default `CT.ez`: ONE bar 0–100 (the large specs' place in their 3-year range, turned
  round for USD/JPY-type pairs so it always means "bets on THIS chart rising"), three colours: green = sold out, orange = hands full, blue = in between.
  The same green / orange also colours the price chart behind the candles (`ctBands`, switch `CT.bg`), also in saved pictures (not when indicators are off there).
- Colour rule = the tested one, do not change one without the other: orange from 85 until back under 75, green from 15 until back over 25 (`ctLevel`; test `tools/cottest/bands.py`,
  numbers in `CT_EZ`). It does not predict direction (up-rate half a year later ≈ the usual one); green was near 7 of gold's 13 big lows. `ctHelps(k)` = false → the card says
  "background only" (gas, dollar index, bitcoin, ether, peso …). Texts must keep saying so.
- Small card (`ctEzHTML`): one number, one sentence (`ctEasy`), what the colours mean, buttons to the 4.8.0 tabs (`CT.big`; "แบบง่าย" goes back). On the pane: วิธีดู · ละเอียด (the old
  two-colour view with % / 0–100 / Z / groups).
- Guided tour (`ctTourStart`, `#ctTour`, 4 steps on real places of the chart: what the bars are → a green spot → an orange spot that kept rising → now + how to use it with a wave
  count). It opens the weekly chart and puts timeframe, view and a held price scale back at the end; not in replay. localStorage `spz.chart.cot` gained ez, big, bg, ezSeen.
- Debug `SPZ_CHART.cotEz()`, `.cotTour()`, `.cotTourGo(i)`, `.cotTourEnd()`.

## Added 2026-12-27 — SPACEZ Chart 4.9.1: the wave assistant grows to the right (owner's notes 26 Dec 18:01 and 27 Dec 01:33 Thai)

- Owner: "ตรวจโครงสร้างทั้งหมด" looks great, like code; let the frame open to the right and make it prettier; then "I can't find where to press, make the button stand out".
  4.9.0 was built but never published; 4.9.1 has both.
- New piece `v4/p9zz_v490.js` (after `p9zz_v481.js`), state `W8`, localStorage `spz.chart.wvaw` {w, seen}, styles `#sty490`; redeclares `w7Rows` and `treeHTML` on purpose; hooks in `p9zz_v470.js`
  (`w8Frame`, `w8Tops`).
- **Expand:** a violet pill "ขยาย" in the card's title bar and a big button "ขยายดูแบบเต็ม" on the structure box (`w8Full(from)`): one press = as wide as the screen allows (`w8Max`), press again = the width
  before. Phones: the sheet becomes full screen (`.w8-ph`). The right edge can still be dragged (`.w8-grip`, double tap = next size); from 880 px there are two columns; the width is remembered.
- **Tree:** line numbers, degree colours, columns for shape · move · time · ratio when there is room (container query `w8t`), hover lights the count on the chart, tap a label = go to that wave, copy as text.
- Debug `SPZ_CHART.wvaFull()`, `.wvaW(px)`, `.wvaText()`, `.wvaLeg(id, i)`.
- **For AI sessions:** when the Mac is linked, read `~/Documents/🆘 กู้เว็บคืน (RECOVERY KIT)/4 สถานะงานล่าสุด (STATUS).md` first and update it after every task (owner's order, 26 Dec 2026).

## Added 2026-12-27 (morning) — SPACEZ Chart 4.9.2: fold the left side, three views of the structure (owner's note 07:55 Thai, with a photo)

- Owner: let the left side of the wide wave assistant fold away so only the structure tree shows, start with both sides every time; the tree is
  beautiful like code — make it nicer still and add more.
- New piece `v4/p9zz_v492.js` (after `p9zz_v490.js`), state `W9`, styles `#sty492`; redeclares `w8Frame` and `treeHTML` on purpose; `p9zz_v490.js` calls `w9Score`, `w9Bar`, `w9Peek`, `w9Apply`.
- **Fold:** switch "สรุป + ผัง | ผังอย่างเดียว" in the title bar, a violet handle between the two sides, and a slim rail (wave now, score, risk : reward) that opens it again (`w9Solo`). Never
  remembered: a card opened again starts with both sides. While the card leaves less than 380 px of chart, the focus card `#ewCard` is hidden (it used to cover the tree).
- **Editor window with tabs** (localStorage `spz.chart.wvview`): tree · time line (`w9Time`: one lane per degree, zoom into a wave, hatched = inside not counted, dashed = usual end) · Fibonacci
  rulers (`w9Fib`, `w9Rels`: price and time ratios; "on a number" = within 4 %). Every count has a textbook score (`w9Chk` = `w7Checks` for that count), press = reasons + rulers under the line.
  Status bar at the bottom. The score is not a probability; keep it so.
- Debug `SPZ_CHART.wvaSolo()`, `.wvaView('tree'|'time'|'fib')`, `.wvaZoom('<id>:<wave>')`.

## Added 2026-12-29 — SPACEZ Chart 4.10.0: living black hole, top plan "Singularity", Free draws but is not told (owner's notes 21:37 + 21:46 Thai)

- **Background art "black hole"** (`v4/p9zz_v4100.js`, engine `BHX`, canvas `#bhgl` between `#bgfx` and `#chart`): the WebGL2 one of the new-look demo 3 (rays bent once per size → gas per frame → soft copy → picture, see-through).
  Settings (`BHC`, localStorage `spz.chart.hole` {s light, z size, p place, m moving, c colour, st star speed, v candles first}): colour `mkt` (default) = open market up green, down red, unchanged gold, or a fixed one (`BHP`);
  stars drift and shooting stars; "กราฟเด่น" = `#bhveil`, a soft dark strip that follows the candles so the price always stands in front. Rests when hidden, on another screen or while the chart is dragged; fewer dots on a slow
  machine; no WebGL2 → the 4.5.2 drawing.
- **Packages** (`v4/p9zz_v4100b.js`): new first card "Singularity" ฿5,990 / month (฿59,900 / year), key `hole`, 27 perks in 5 groups (`BHF`, third field 1 = "soon"); the same canvas moves into the card while the page is open. The other four
  plans are unchanged. Display only. **Before charging:** the perks that cost the owner time (live class, count reviews, one-to-one help) and every "soon" item must really exist.
- **Rank `hole`:** crest, rank card with the hole, island edge "ขอบฟ้าเหตุการณ์" (`ISL_PAL.hole`, admin + this rank). The Worker (Mac copy, backup `line-qr-worker.before-2026-12-29.js`) knows the plan; the console offers it only after the new
  Worker is pasted into Cloudflare. The same Worker no longer treats Twelve Data's per-minute limit as "out until tomorrow".
- **Free / Pro (rank right `wave` off):** every Elliott drawing tool, ALT and whole-count label work, but nothing tells where price may go: `ewTips()` gates the next-wave guide, targets / support / invalidation, channels, focus card, ratios, rule
  marks and rule voice, auto-placed Fibonacci. A small lock button "เป้าหมาย" leads to the packages. Admin table label of `wave` renamed accordingly.
- **"ข้อมูลสำรอง" chip:** tap = what it is, the reason (`TDX`), try again, open live spot gold.
- Debug `SPZ_CHART.hole({c:'red'})`, `.holeFix(q)`, `.ewTips()`, `.tdx()`.

## Added 2026-12-31 — classrooms easier to walk through, pointed diagonals (owner's notes 05:58 Thai)

- **The room chooser is gone** ("อยากเรียนอะไร · ห้องเรียนหุ้น / ห้องเรียน Elliott Wave" inside both rooms; owner: "we are already in the room"). The top menu offers both.
- **Elliott Wave Classroom (part-103, `cfg.tabs`)**: a bar on top = level tabs (พื้นฐาน · ระดับกลาง · ขั้นสูง · อ้างอิง, thin line = progress) → the units of that level → one unit with its lessons. In a lesson a
  level tab only shows that level's units (`peek`), a unit tab opens its first unread lesson. **Stock Classroom (part-104)**: its three steps are tabs too (`data-sk3-tab`, `tab`).
- **Lesson page (both rooms):** topics hang under the open lesson in the left list (`[data-ew3-st]`), "previous topic / lesson" is a strip on top of the page (`[data-ew3-hd]`), "next" is the big button at the
  bottom, "หัวข้อที่ 2 จาก 7" + bars in between (`[data-ew3-pos]`, `.ew3-pb`).
- **`assets/js/part-105.js` + `css/part-105.css`** (after part-104): `window.__SPZ_DG.swap(body)`, called by part-103 `after()`. Re-shapes every contracting diagonal in the lessons into a rising blade with a sharp tip
  (3 above 1, 5 above 3, wave 4 dips into wave 1; 3 < 1, 5 < 3, 4 < 2), fills the expanding ones, draws the two small "Motive waves" pictures new. The lesson texts / drawings in the Worker's KV are unchanged: a drawing is
  recognised by the `d` of its first guide line (table `G`), so a new diagonal drawing in the lessons needs a line there. Exercises 05, 10, 14, 19 keep their drawings (their texts quote prices).

## Added 2026-12-31 (b) — SPACEZ Chart 4.11.0: who may use what, a livelier black hole, three backgrounds

- ⛔ **LOCKED by the owner (31 Dec 2026): the moving black hole background (`v4/p9zz_v4100.js`, `BHX` / `BHC`) must never be deleted, replaced or redrawn. Ask her first, every time.** New things go on top through its hooks:
  `X.fx(env)` (drawn over the hole), `X.scene(env)` (another place with the same engine), `BHX.aim / fps / full / clock`.
- **Rights (`v4/p9zy_v450c.js`, `p9zz_v4110.js`):** `PL_FEATS` = tips · rules · alt · wave · t_smc … t_cd · tech2 · scan · div · voice · alert · news · cot · replay · sync · bgimg · tf · scr2 · lay. `planCan(k)` is the one question every gate asks;
  `planRow()` = this session's row (server row → client default `PL_DEF[rank]`; an older server's row is read through `'tips' in p`). Market Brain (`brain`, admin only) and licensed prices stay outside the table: data licences.
  Reviewer default = "draw only" (alt, sync, own picture, finer timeframes, 2 charts; nothing spoken, warned about, targeted). `planQuiet()` = reviewer / team / own set: what is off is hidden (`html.pn-*`), paid plans keep the lock.
- **Console › Ranks & rights:** one rank at a time or the table; ready-made sets `R5_PK` (draw · guard · tech · full), copy from a rank, "see the app as this rank". One account can have its own set (`cperm`, account card and when creating).
  The admin's rights are complete; his switches only change this browser (`SELF`, localStorage `<LS_KEY>.viewas`, what was on is kept in `snap` and put back; pill `#viewAs`).
- **Worker (Mac copy only, backup `line-qr-worker.before-2026-12-31.js`):** `CHART_FEATS`, `CHART_RANK_DEF`, `chartCleanOwn`, KV `chart:ranks` v 2, `/api/chart/me` sends `own`. Must be pasted into Cloudflare; until then the new defaults already work in the
  app, but the console cannot save the new switches and says so.
- **Black-hole effects (`p9zz_v4110b.js`, `HFX`):** streams of matter (`BHC.fe` 0–3), a star torn apart every minute or so with flare, jets and a ring (`BHC.sw`), big bang on a new opening (`BHC.bb`, once per tab: sessionStorage `spz.chart.bang`). Settings › the hole's own box.
- **Backgrounds** `ring` (ringed planet) · `gala` (colliding galaxies) · `sea` (sea of light): `SCENE`. They share light / candles-first / movement with the hole's settings.
- Debug `SPZ_CHART.rights()`, `.viewAs('reviewer')`, `.planPull()`, `.fx.bang()`, `.fx.star()`, `.shot('hole'|'ring'|'gala'|'sea', {T, star, bang})`. Tests: chart source `tests/v4110/` (they run the real Worker code; `WORKER` file path inside).

## Added 2026-12-31 (c) — sign-in: three doors, people make their own account, ONE rank for both sites (TERMINAL + Chart 4.12.0 / 4.13.0)

- **Sign-in card (part-46 on TERMINAL, `chart/gate.js` on the chart; shared helpers `assets/js/spz-login.js` = `window.__SPZ_LOGIN`)**: Member · Reviewer · Team (Editor / Admin inside). Member = Google button + LINE + Telegram (first time = an
  account is made by itself, rank Free, own ID `SPZ-123456`, shown with a copy button) or a username the admin made. "แต่ละยศทำอะไรได้บ้าง" opens the rights table. Signed in on one site = signed in on the other (localStorage `spz.acc.token`), sign-out ends both.
- **One rank per account** (free · pro · ultra · elite · hole · reviewer · editor), set in Connected Users (part-74 `RANKS`) or the chart console; Worker `ACC_RANKS` turns it into role + chart package + TERMINAL plan. The three old choices are folded away under "ตั้งแผนเฉพาะ".
  Students / juniors = Free. Market Brain is in no plan (admin; reviewers keep their own version).
- **Worker (Mac only, never in the repo; backup `line-qr-worker.before-2026-12-31b.js`)**: `GET /api/acc/options` (public: Google client ID, sign-ups open?, rights per rank), `POST /api/acc/google`, `/api/acc/app` (LINE / Telegram → account), `acc:ext:*`, `acc:signup` {open, rank, cid}, at most 150 new accounts a day, `chart:fest`.
  **Must be pasted into Cloudflare**: with the old one the Google button stays hidden, sign-ups and "festival for everyone" do not save, and ordinary members still meet the old 15 Dec trial end.
- **Google client ID**: pasted by the owner in the chart console › การสมัคร (public by design). Origins `https://terminal.spacezblack.workers.dev` and `https://spacez001.github.io`. Google refuses in-app browsers (LINE, Facebook, Instagram): the card then says "open in Safari / Chrome".
- Privacy page: what is kept from Google (name, e-mail, picture address), the ID.
- 4.12.0: black hole › "ดูดสสาร" and stray stars are off by default (switches stay), two looks for the hole.

## Added 2026-12-31 (d) — SPACEZ Chart 4.14.0 (taken back the same day)

- 4.14.0 had made every festival a full background. The owner did not like them ("เอาของเทศกาลออกหมดเลย … มันไม่สวย"): **they are gone from the app, do not bring festival backgrounds back.** The old pieces lie in the chart source under `old/`.
- Still in use from 4.14.0: the backgrounds `sea` and `neb` (`v4/p9zz_v4150s.js`, tiles `chart/fest/sea.jpg`, `neb.jpg`), the one-card profile `pf5()` (now in `p9zz_v4150d.js`), and the rule for **music** (`p9zz_v4120b.js`): made in the browser from public-domain
  tunes or own notes, no recordings, no copyrighted songs; it starts only when the browser lets sound out (`unlock()`), once a day after the first tap, never when the app's voice switch is off.

## Added 2026-12-31 (e) — SPACEZ Chart 4.15.0: festivals and announcements on the Dynamic Island (owner's note 09:29 Thai)

- Owner: festivals only at the Dynamic Island, prettier than the logo moment; an announcement menu like the festival menu: from when until when, who sees it, which effect, about 20 effects with colours and tricks.
- Its 26 effects and its stage lasted one hour: the owner found them goofy ("มันดูเอ๋อ ไม่สวยซักอัน"). **Replaced by 4.16.0, see (f); do not bring them back** (source folder `old/`). What follows about festivals, announcements and the Worker is still true; the file letters are now `p9zz_v4160d.js` / `e`.
- **Festivals** (`p9zz_v4150c.js`): console › เทศกาล (KV `chart:fest`, now also fx / colours / entrance / size / strength). On its days: greeting on opening once a day, calm light, countdown in the last 5 minutes, 10 … 1 inside the island, fireworks at zero. A person switches it off on the card or in ตั้งค่า › ไดนามิกไอแลนด์.
  An old saved festival background is swapped for the person's own one when the layout loads (`loadState` wrapper).
- **Announcements**: console › ประกาศ (`p9zz_v4150d.js`; 6 ready-made ones `AN_TPL`): Thai + English words, button with a link, start and end (day + time), everyone / chosen ranks / chosen accounts, how often (`rep`: once, every opening, every hour), stays until "รับทราบ" or closes by itself (`ack`), effect, colours, entrance, sound.
  The app asks the Worker every 2 minutes (`planLoad`), so others see a new one within about 2 minutes.
- **Worker** (Mac copy only, backup `line-qr-worker.before-2026-12-31c.js`; must be pasted into Cloudflare): KV `chart:ann`, admin op `ann` (read / save, at most 60), `chartAnnFor` sends each person only their own ones that run now or start within 10 minutes, never the list of receivers. With an older Worker the console says so and
  the announcement shows on that device only (localStorage `spz.chart.annloc`).

## Added 2026-12-31 (f) — SPACEZ Chart 4.16.0: the island show made new, quiet luxury (owner's note 10:47 Thai)

- Owner: premium, luxury; the island squeezes, then opens out, then the message comes up beautifully; the edge keeps the colour each person chose, or changes colour first and then opens; several ways to choose from; the announcement page new.
  Rule for anything added here: real materials and light, deep black, one accent, slow and exact movement. No cartoon particles, no neon, no emoji.
- **`v4/p9zz_v4160.js` `ILX`** = one WebGL2 engine that draws the island as an object: black body, a lit metal edge from a 256-colour strip (`ILX.strip`), soft shadow; the body may be up to 4 rounded boxes that melt together. Inside: 12 materials `vec3 mat(p,h,d,t,m)`: onyx plate marble silk dial star orbit glass dust willow water carbon.
  `COL` = a material's own three colours (light, body, highlight). `XT` = how dark it gets behind the words; keep it, the words must stay readable.
- **`p9zz_v4160b.js` `ILP.pose(mo, t, G, cc)`** = where everything is t seconds after the start, a plain function of time (springs in closed form), used by the island, the console stage and the tests alike. Movements: sq squeeze and open · ln line of light · ir from a point · dl two halves · dr a drop leaves the island, the price stays · dn soft pour. `back()` = the way home.
  `cc` = a light runs down both sides of the closed island and leaves the new colour behind it before it opens; on the way home it turns back.
- **`p9zz_v4160c.js`** `ISH` = the stage: `#islfx` behind the island, the words in `#ishx` in front of it; classes ixh (island hidden, the picture stands in), ixk (price stays), ixa (only the light on the closed island: `ISH.amb({c, every})`). `LXS` = the 12 looks (name, words, movement, letters, sound …), `LXC` = 10 edge metals, `LX_OLD` = where a 4.15.0 look goes.
  Look fields, same as the Worker's `chartLook`, so **no new Worker is needed**: `fx` material · `c` '' = each person's own edge, else three colours · `tx` '' or five letters words(2)+movement(2)+letters(1) · `sz`. Words: bl tr sw mk wd pn (pen of light). `edgeStrip()` copies the person's `ISL_PAL` edge: a new edge there needs a line here.
- Serif letters for Thai and Latin: Taviraj 300 / 500 (SIL OFL, `chart/vendor/fonts/` with its licence), loaded only when used.
- **`p9zz_v4160e.js`** console › ประกาศ and เทศกาล: list · stage that stays in sight · settings (look, edge colour, when, who, how often, fine tuning folded). Class prefix `xv-` (`lx-` is taken by the island logo).
- Debug `SPZ_CHART.ish.show({fx:'marble', c:SPZ_CHART.ilx.LXC.gold, title:'…'})`, `.ish.stop()`, `.ilx`. Tests: chart source `tests/v4160/` (show, all, con, mid, tab, di, old, sfx, pic, enc).

## Added 2026-12-31 (g) — SPACEZ Chart 4.17.0 (owner's note 11:52 Thai, with a photo of the console)

- Owner: metal, marble, watch dial and gold river "look old"; satin is the best, orbit and lit glass are fine; clean, plain luxury like an iPhone or like the coloured line round her own island; choose the trick first, then the background; a ready-made announcement
  must be played with first and only go out after a confirmation. **Do not bring the metal / marble / dial / gold river / water / carbon back** (source `old/v4160`). Letters are the system's own (only satin keeps the serif); primary buttons in the console are white.
- **Backgrounds** (`ILX.KEYS`): onyx (plain black) · rim (the person's own edge colours glow inwards) · glass · mist · aura · wave · beam · hori · gray · silk · star · orbit; willow only for festivals. **Tricks** (`ILP.MO`, 12): dn cu ln wv sl dr dd dl be pu sq ir; `ILP.keeps()` = the island stays
  (sl, dr, dd). Changing the background keeps the trick. `LX_OLD` moves looks saved with 4.15.0 / 4.16.0. Tiles that play a trick: `<canvas data-ilm="cu">`.
- **Announcements are drafts** (`p9zz_v4160e.js`): `ANN.web` = on the server, `ANN.dr` = drafts on this device (localStorage `spz.chart.anndraft`), `ANN.wk` = on the desk, `ANN.tmp` = an untouched ready-made one (not kept). Only `anSave()` talks to the server, and only from the card `xcAsk()`
  ("ยืนยัน ส่งขึ้นเว็บ"); stop, delete and the festivals ask the same way. Same Worker calls and fields as before: **no new Worker**.
- **All users** (`p9zz_v4170b.js`): numbers that are filters, a card per person (or a list, by itself from 25 people on), calmer account panel. The later wrappers of `admUsersHTML` in 4110 / 4130 are replaced by it.
- **Select area:** "ล็อก (n)" / "ปลดล็อก (n)" for the whole selection.
- **Save picture** (`p9zz_v4170.js`): themes `a_<place>` put the app's places behind the chart, `a_img` a picture of one's own (IndexedDB `spz-chart-bg`, key `sh`, never uploaded; needs the right `bgimg`); "same as screen" brings the chart's background along. `Share.frame` is async now. The black hole is only
  photographed through `BHX.still`, its code is untouched.
- **Saved frames:** only those of the open market (`frFam`: all gold feeds are one market), with a small drawing, timeframe and days; a frame of another timeframe opens that timeframe.
- Tests: chart source `tests/v4170/` (con, users, share, area, tricks, all, tab, di, mid, old, sfx, pic, enc). Debug `SPZ_CHART.shp`, `.Share`, `.ann.ANN`.

## Added 2026-12-31 (h) — SPACEZ Chart 4.18.0 (owner's voice note 13:05 Thai)

- **Phone screen made new** (`v4/p9zz_v4180p.js`, class `ph18` on `#app`, screens up to 760 px): the Dynamic Island is always at the top, in the true middle. **The island at the bottom (4.4.5) is gone for good: the owner found it ugly.** Row 1 profile · island · more; row 2 market · timeframe · ƒx;
  tapping the island (or "more") opens the control centre inside it (`PH_T` tiles press the old buttons, so rights and locks stay in one place); the bar at the bottom = watch · explore · draw · chart · menu, "draw" slides the tool strip out. Debug `SPZ_CHART.ph('cc'|'draw')`.
- **Indicators at their name** (`p9zz_v4180i.js`): point at a name → eye · settings · ✕; click the name = hide / show, on a phone a tap brings the buttons with words. A hidden pane folds to a 27 px strip (`ST.ind[k].hid`).
- **Wave assistant by rank**: right `wa` = x none · 1 2 3 5 10 20 light, times a day · u light without a limit · a full. Defaults Free 3, Pro 10, Ultra and up full, reviewer none (Claude's choice, the owner can change it). The light one (`WL`, `#wlCard`, classes `w18-`) shows ONE count without targets,
  or checks the rules of the person's own count; used up → "อัปเกรดเพื่อใช้ต่อ". The count per day is kept in the browser (`<LS_KEY>.wl`), so it is a gentle limit, not a lock. `planCan('wave')` = level a.
- **Locks open a card** (`upCard`): what it is, which package has it, what else comes with it. The assistant no longer says "นับคลื่นอัตโนมัติเสร็จแล้วค่ะ" (owner's order).
- **Greetings per rank** and news when the admin changes a rank while the app is open (`rankNews`): 32 new clips in `chart/voice/` and `voice/hello/` (ElevenLabs Starter, paid, Brielle, eleven_v4, 31 Dec 2026).
- **All users:** the date stands under "2 วันก่อน" and under "อีก 45 วัน"; the exact time is in the person's panel.
- **Worker** (Mac copy only, backup `line-qr-worker.before-2026-12-31d.js`): `CHART_FEATS.wa`, `chartWa()`. Works without it (defaults above); it must be pasted into Cloudflare before the console can change the number of times a day. The packages page and the sign-in table read the numbers from `/api/acc/options`.
- Tests: chart source `tests/v4180/` (lite, ind, phone, phone2, phone3, roles, news, con, enc). Debug `SPZ_CHART.wl()`, `.planLock(k)`, `.hello(G)`, `.rankNews(a,b)`, `.it(k,on)`.

## Added 2026-12-31 (i) — SPACEZ Chart 4.18.1 + 4.19.0, one sign-in for both sites (owner's note 15:58 Thai)

- **Festivals (4.18.1):** New Year set "28 Dec to 5 Jan" did not play because the date box put both days in the same year. An end before the start now means next year (`fvSpan`), old saved tables are read that way too. The festival tunes are
  files now (`chart/music/*.mp3`, made from the app's own notes with `tests/v4190/render.js`; the browser synth stays as a fallback) and start after the first tap. Console › เทศกาล has a "ใกล้ถึงแล้ว" box (next three, days left, one button turns
  everything on); the admin gets one line on the island a day when a switched-off festival is less than 7 days away.
- **Reviewers may use almost what Ultra has** (`PL_DEF.reviewer`; not: second screen, licensed price feeds, CFTC card, Market Brain in the chart). Ready-made set "วาดอย่างเดียว" in the console = the old rights.
- **How long an account lasts** (`p9zz_v4190.js`, prefix `ex` / `lf`): the profile card says when it was signed in and until when. In the last 3 days (accounts of up to 10 days) or 7 days (longer ones) the CLOSED island shows two short lines for
  about 10 s and goes back to the price: every hour, then 30, 15, 10, 4 and 2 minutes near the end (`exEvery`). It never opens by itself for this.
- **At the end:** an account made by the admin is deleted (Worker, as before); the sign-in card then says so and offers "ใช้ต่อแบบ Free". Somebody who signed up alone (Google / LINE / Telegram) goes back to Free instead (`accDue`).
- **The opened island:** timeframe buttons and the two sites (`i9…`). On a phone the same rows stand in the control centre.
- **One sign-in:** chart → TERMINAL: part-46 `passIn()` asks the Worker (`POST /api/chart/pass`) who the chart's sign-in (localStorage `spz.chart.gate`) belongs to; only that answer opens a tier. Accounts get a short sign-in for this tab
  (part-74 `pass`, sessionStorage `spz.passtok`); the admin / Editor code get the tier and may READ with `cht.<chart token>` (sessionStorage `spz.cht`, `__SPZ_READKEY`). Saving anything still asks for the admin key. TERMINAL → chart:
  `chart/gate.js` `boot()` takes over the admin key, Editor code or account of the tab; the 50 codes also open the chart (`chartFrom50`). Signing out on one side ends both. The 3-day rule for the team is unchanged.
- **Google sign-in:** Google Cloud project `spacez-terminal` (owner's account), web client "SPACEZ web", published. The client ID is public and built into the Worker as a fallback; the secret is not used anywhere, never write it down.
- **Worker** (Mac copy only, backup `line-qr-worker.before-2026-12-31e.js`; must be pasted into Cloudflare): `/api/chart/pass`, `isChartStaffKey`, `accDue`, dates in `/api/chart/me`, new reviewer defaults (KV table v 3; an untouched old reviewer
  row heals by itself), `GOOGLE_CID`. With the older Worker the app works as before, only the second sign-in for the team and the Google button need the new one.
- Tests: chart source `tests/v4190/` (fest, fcon, mid, life, pass = both sites with the real Worker code).

## Added 2026-12-31 (j) — SPACEZ TERMINAL, the new look (owner's order 16:01 Thai: "put the real data into the new one", same Dynamic Island as the chart)

- **`assets/nl/`** = a frame around the old site, not a second site. The old pages, router (part-15), sign-in, print, voice and admin tools are untouched. `first.js` (head) puts `html.nl` on before the first paint; `app.js` builds the frame inside
  a shadow root (`#spzNL`: side menu on an orbit, page, right-hand dial, Dynamic Island, phone tabs); `scene.js` = the moving sky (black hole · dawn · aurora, WebGL2) in `#sky`; `skin.css` = what the frame does to the document
  (an old page becomes a glass slab, `html.nl-old`); `tint.css` = made by a script: the old lime written out in `assets/css` takes the frame's light. **Ship the `.min` files**: `npx esbuild@0.25.12 assets/nl/app.js --minify --legal-comments=none
  --outfile=assets/nl/app.min.js`, same for scene.js, app.css, tint.css, and skin.css with `--bundle "--external:*.woff2"`. After a change raise `SPZ_NLV` in `first.js`.
- **Own pages** (map `OWN` in app.js; the document only has an empty `<section class="nl-stub">` for them): home · markets · stocks · economy · news · learn · waves · reports · tools · menu · settings · me. Every other route is the old page in the slab, with its neighbours as chips on top (`GRP`).
  Locks: `window.__SPZ_LOCKED(id)` (part-46). State localStorage `spz.nl.v1`. Debug `window.SPZ_NL`.
- **Data:** `data/home.json` (packed closes of 7 assets, weekly lines of every stock, official US series, radar scores) by `scripts/build_home.py`, run at the end of `fetch_market.py`; `market_lite.json`, `econ.json`; live gold + bitcoin from Binance in the browser (same line-up with spot as the chart).
- **Island:** size, edge and movement of the chart's; the edge colour is the one chosen in the chart (localStorage `spz.chart.isl`). Lines take turns (market breadth, next big release, account ending within 3 days, the admin's announcement of the strip kind); opened = 7 markets, announcement, door to SPACEZ Chart, on a phone also the control tiles.
- **Old look:** Settings › "ใช้หน้าตาเดิม" or `?look=old` (localStorage `spz.look`); there a small button "ใช้หน้าตาใหม่" leads back (`?look=new`). The new look is dark only (part-14 keeps the light choice for the old look). Browsers without color-mix / shadow DOM keep the old look.
- part-16: the first-visit notice names no outdated sources any more; part-74: account state has `expiresAt` / `lastLoginAt`.

## Added 2026-12-31 (k) — new look 1.1.0 + SPACEZ Chart 4.20.0 (owner's note 22:54 + 23:16 Thai)

- **New look, sources:** `assets/nl/app.js` is built from parts that live on the Mac (`~/Documents/🔒 SPACEZ PRIVATE (ห้ามอัปขึ้น GitHub)/new-look-src/`: `p/*.js`, `build.sh`, `mkshow.py`; the parts are not secret, they are just the
  easier form). Without them edit `assets/nl/app.js` itself. `show.js` is made by `mkshow.py` from the chart's island show: never edit it by hand. After any change raise `SPZ_NLV` in `first.js`.
- **Pages:** `home` = the new first page (before `overview`, which was the first page until now); `people` = users + rank codes (admin; the old Connected Users page is behind "ตั้งสิทธิ์ทีละข้อ"); `menu`, `me`, `settings` are new. At the end of a page the wheel /
  a swipe goes on to the next one (`FLOW`, switch in Settings).
- **Left menu:** scrolls, pinned pages, team area; shape straight or curved = Settings › รูปแบบเมนูซ้าย (`S.nav` 'line' | 'arc'). **Skies:** `hole` and `dawn` stay as they are (owner), `neb`, `ring`, `gala` are new; the camera stays in one place on every page so nothing gets blurred. Pages with
  many boxes are ONE glass pane; panes never melt into each other any more (owner's order).
- **Dynamic Island:** the 16 edge colours of the chart (same localStorage `spz.chart.isl`), the site voice speaks inside it (part-100's pill is hidden), the chart's announcement and festival show plays on TERMINAL too. `POST /api/isle` every 3 minutes. An announcement or festival has a place `si`: chart · term · both
  (console of the chart › "แสดงที่ไหน"); nothing chosen = chart, as before.
- **Rank codes** (`KEY-XXXXX-XXXXX`): made in ผู้ใช้ในระบบ › รหัสสิทธิ์ (one person / everybody / a code of your own · how many people · until when it can be typed · which rank · for how many days). Typed in Settings, in "บัญชีของฉัน" or in the chart's profile; the rank changes on both sites at once. When the days are over the account
  goes back to the rank it had. Printing a code or an account = an A4 letter with name, sign-in, QR and the owner's signature.
- **Pictures:** everyone can put a profile picture, it follows the account on both sites (Worker `/api/acc/pic`). **Signature:** Settings › ลายเซ็นของฉัน (admin only; `__SPZ_SIGN`, kept by the Worker for the admin). The signature files must never be in this repo.
- **Worker** (Mac copy only, backup `line-qr-worker.before-2026-12-31f.js`; must be pasted into Cloudflare): `/api/acc/redeem`, `/api/acc/pic`, `/api/isle`, `/api/admin/codes`, `/api/admin/sign`, field `si`, `back` in `/api/chart/me`. With the older Worker the site works; the code box, pictures on both sites and the
  island show on TERMINAL say that the server is an older version or stay quiet.
- Chart 4.20.0: new piece `v4/p9zz_v4200.js` (code box in the profile, reopens itself when the role changes, `chart/?adm=ann|fest|users`), chooser in `p9zz_v4160e.js`. Debug `SPZ_NL.show`, `.AN`, `.voice`, `.U`.

## Added 2027-01-01 — new look 1.1.1: giving somebody access is two big buttons (owner's note 00:05 Thai: "make it easier, where do I make the code?")

- ผู้ใช้ในระบบ starts with **สร้างผู้ใช้ให้เลย** (username + password) and **สร้างรหัสสิทธิ์ (โค้ด)** (they sign in themselves and type it). Both ask three things: for whom, which rank (starts on ผู้ประเมิน), how long; everything else is under "ตัวเลือกเพิ่ม" (`U.mo`). Then: print the letter,
  or copy a ready message. The signature can be added inside the letter window. พิมพ์รายงาน › เอกสารทางการ has "หนังสือแจ้งสิทธิ์เข้าใช้" as its first chip (part-99 `CAT`, leads to `#/people`).
- The owner says "โค้ด" for the rank code and "ผู้ใช้" for an account: keep these words on the buttons.

## Added 2027-01-01 (b) — SPACEZ Chart 4.21.0: nothing drawn gets lost or doubled (owner's note 00:13 Thai)

- Owner: going between the two sites the labels looked doubled / like old data. Her export of 00:11 showed: all 27 drawings on her gold chart there, but 10 old copies of the PAXG gold counts next to the originals (made 15 Dec by a member sign-in on another browser, sent up when that old copy was opened as admin).
- New piece `v4/p9zz_v4210.js` ("KP"). **`layoutPut()` (p3_util.js) is the only way to write the layout**; never write `LS_KEY` directly. It first takes in what another window wrote (`<LS_KEY>.w` = who wrote last), drawing by drawing. Before, any old window saved its whole copy over the newer one, and the account sync read "missing" as "deleted".
- **A drawing counts as deleted only when it was really removed** (`KP.gone`, `<LS_KEY>.gone`); missing for any other reason = it comes back from the account. Windows only tell each other "I have written" (BroadcastChannel type `kp` with the account key); the old message with the drawings themselves is gone (it mixed drawing sets).
- Dated copies in IndexedDB `spz-chart-keep` (newest 40 + first of each day for 60 days). Profile › **เส้นของฉัน** = which market holds how many, bring back missing ones, take doubles out (same set + market + kind + `created`), for the admin also charts of other accounts in this browser. Doubles from 3 on: the island asks once.
- A device not used for a while opens on the market drawn on last (`sl._v` in the sync copy; no new Worker).
- Tests: chart source `tests/v4210/keep.js` (1 old window, 2 sets, 3 doubles, 4 full storage, 5 other device, 6 undo + replay, 9 a real export). Debug `SPZ_CHART.kp`.

## Added 2027-01-01 (c) — new look 1.2.0 + SPACEZ Chart 4.21.1 (owner's note 00:13 Thai)

- **Left menu:** ONE capsule (`#cap`, spring `SPR`, WAAPI transforms only) travels to the pressed row first, the page changes two frames later (`navPress`), so the movement is never cut by the page being built. The curved shape is a real circle (`arcG / arcT / arcPut`): rows
  are moved and turned as one piece, wider lane `.arcn{--L}`. Never animate top / left / width there again.
- **First page = a welcome page** (`P.home`, `.open` stage without the glass pane): greeting, one big sentence, two buttons, four live numbers as plain text, four text rows with a thin icon. Owner: airy, mostly text, only a little infographic. Keep boxes and charts off it (they belong to ภาพรวม).
- **Pictures of people who sign in with LINE / Google / Telegram:** `pImg` puts the picture over the first letter (a broken address leaves the letter), badge of the sign-in door in the users list (`PVB`), side chip, บัญชีของฉัน, and in the chart (`PEX`, when no own picture is set). The Worker already kept the address
  (`a.pic`, renewed at every sign-in): no new Worker. Somebody who has not signed in since then shows the letter until the next sign-in.
- Test: private folder `new-look-src/i15.js` (LINE + Telegram account, both sites, real Worker code).

## Added 2027-01-01 (d) — new look 1.3.0 (owner's note 03:10 Thai, with a photo of her screen)

- **First page of a visit** (`INTRO`, `introOn / introPull / introEnd` in app.js; classes `.intro`, `.introx`, `html.nl-intro`): only the two lines and the sky. The first scroll (swipe, key, click) brings the menu, the island and the rest, and they stay. Once per visit: sessionStorage `spz.nl.in`; a reload does not ask again, a new window does.
  part-46 waits with the sign-in card (`html.nl-wait / nl-intro`), festival and announcement shows wait too (`isBusy`).
- **Headline** = one white line, one line in the red of the black hole (`.l1`, `.l2`; `--h1..3` set in `sky()`: red with the hole, the sky's own strong colour with the other skies). On a repaint the two lines are never drawn again, only the numbers under them.
- **Black hole:** on the first page further right and lower, and it goes up half as fast as the page is scrolled. `scene.js` works the rays out in the hole's own frame on a window a little larger than the screen (`WM`, `spots()`), so moving the picture costs nothing and never gets blurry; only another size (z) is worked out again. Keep `z` the same on all pages.
- **Curved menu:** flatter (`arcG` A = 34, was 66) with air at both ends, so the first row is never cut. `--L` 290 / 258.
- **Pages inside a menu:** the side menu unfolds the pages of `GRP` under the open menu (`SUBG`, `subOpen`, rows `li.nvx`, chevron `.cv`), one menu at a time; up to 1080 px wide (phone, small tablet) they are chips on top of the page (`subTabs`). Old pages have "สรุป" as their first chip. A new page only has to be added to `GRP`.
- **พอร์ตฝึก (`#/portfolio`, `P.port`, `RAIL.port`):** play money, ten parts of 10,000 baht; the price at which a part was bought is kept (`S.pfc`), so it shows gain / loss since bought, today, spread and the last year. The right-hand bar of หุ้น shows what is held; a stock's own bar lists it under "ใส่พอร์ตฝึก". Kept on the device only (localStorage `spz.nl.v1`).
- Tests: `new-look-src/tests` i18 (first page), i19 (menus, portfolio), i20 (stranger, English, other skies), i21 (phone, 1024).

## Added 2027-01-01 (e) — new look 1.3.1 + SPACEZ Chart 4.21.2: codes like a promotion (owner's notes 11:23 + 11:33 Thai)

- **Three separate things on a code** (ผู้ใช้ในระบบ › สร้างรหัสสิทธิ์): for how many days the rank lasts once typed · until when it can be typed · how many accounts. All three are open in the form, one plain sentence at the bottom says what will happen; "แก้เวลา / จำนวน" changes a code
  that is already out. When the days are over the account goes back to its own rank AND its own end date; an Ultra code still running under a Singularity code comes back first (`accBack`, nested `a.back`). Renewing = the person's card › "ต่ออายุสิทธิ์นี้"; "คืนเป็น … ตอนนี้เลย" takes it back.
- **One person, one time** (`once`, on by default for Pro / Ultra / Elite / Singularity codes, off for reviewer / Editor): once per account and once per browser (localStorage `spz.dev`, a random number for both sites), also across codes made together (`g`, KV `CODESET:`); days do not add up while a code's rank runs;
  another account in the same browser waits (KV `code:dev:`). The Worker keeps short keyed marks only (`codeMark`), deletes them within 30 days (`codeSweep`); the same network is only shown to the admin. It cannot stop somebody with several devices and accounts: the number of places is the real limit.
- **Who used it:** picture, name, when typed, until when, then back to which rank (card of the code, list of users, the person's card) and "สิทธิ์จากโค้ด" in the owner's own บัญชีของฉัน.
- **Access letter** (`DOC`, `docUI`, `docHTML`): "เรียนใคร" = a name · everybody · members · students · lecturers · empty; a code for many people gets its own wording; the two dates stand in two boxes; signature on / off (off is advised for public posts); picture of the letter (html2canvas, needs the font in this page: `srb()`);
  "รูปลงเฟส" = 1080 × 1350 drawn by `postDraw`, with ready words (`postTxt`). The words shrink a little (never under 13.8 px) until it is one page.
- **Signature button:** the file input now stands in the page (Safari drops the answer of one that does not), a full browser storage no longer loses it (`__SPZ_SIGN.mem`, part-98), "เซ็นบนจอ" = sign with a finger or the mouse.
- **Worker** (Mac copy only, backup `line-qr-worker.before-2027-01-01.js`; must be pasted into Cloudflare): `/api/acc/redeem` takes `dev`; errors `set_used`, `one_person`, `dev_busy`, `running`; `back: true` in accounts/update; a rank set by hand no longer keeps the code's end date; the admin's private note is not sent to the
  account's owner any more. With the older Worker codes work as before, without "one person, one time".
- Tests: private folder `new-look-src/tests` i22 (codes), i24 (letter, post, signature), i25 (one page for every rank, full storage), i26 (code typed in the chart); Worker `t7.mjs`.

## Added 2027-01-01 (f) — documents, one set of packages, one sign-in page (new look 1.4.0, SPACEZ Chart 4.21.4)

- **Only the admin prints documents** (owner's order 13:03, it replaces "Editor / reviewer print drafts"): `canPerm('print')` = admin; part-92 stops every other way (button, Ctrl+P, picture, PDF). Who may **look** at the documents menu is a switch per account (`docs`, Worker `accPerms`: Editor on, everybody else off), the same switch in
  ผู้ใช้ในระบบ (TERMINAL) and in the chart's Admin Console (`v4/p9zz_v4213.js`). A viewer sees the sheets with "ดูอย่างเดียว" over them (part-99 `viewOnly`). Reviewers' Market Brain has no print tab.
- **Packages** (owner approved 13:20): `#/membership` in the new look = `P.plans` (app.js, `PLK` prices, `PLCD` words, `plRows` table): Free 0 · Pro 299 · Ultra 990 · Elite 1,990 · Singularity 5,990 a month, yearly = 10 months; courses Crypto Lab 10,990 · Stock Lab 20,000 · Wave Academy 34,999 (Ultra included). The old TERMINAL prices
  (300 / 699 / 899) are gone; part-52 draws the same for the old look (**change both together**; `__SPZ_MEMBERSHIP_TIERS` there only feeds the old rights picker). Display only, nothing is paid: "สนใจแพ็กนี้" leads to Instagram. Door: `upBtn` under เมนูทั้งหมด, `upCard` on the phone's menu page. The chart's own packages page stays as it is.
  Rights behind it: Pro = Elliott classroom (Worker plan `wave`), the automatic wave count starts at Ultra; accounts that were Pro before keep it until a rank is set again.
- **Sign-in:** both sites have the same full page over the moving black hole. TERMINAL: part-46 markup, styles at the end of `assets/nl/skin.css` (`#spzAuthGate.out` = signed out; signed in it is still the old panel), `html.nl-gate` lifts the sky in front of the page. Chart: `chart/gate.js`. **Both styles come from one sheet** (Mac private
  folder `new-look-src/signin.css` + `signin.py` + `ed17.py`): change it there, not in one of the two. The old look keeps the old card.
- **The chart's sign-in page updates itself** (`selfUpdate()` in gate.js, `chart/sw.js`, part-88 `freshChart()`): a browser that had stopped at an early-December sign-in page kept it for weeks (six tiles, no Google). Somebody signed in on TERMINAL opens the chart without signing in again.
- On phones `#page table tr>:nth-child(n+4)` hides table columns: a table that needs all of them has to say so (see `.plt`).

## Added 2027-01-01 (g) — the switch between the two sites, the code at the end of the packages page (new look 1.4.1, SPACEZ Chart 4.21.5)

- **Opened Dynamic Island, both sites:** TERMINAL | Chart is one switch (`.i9-s[data-at]`, capsule `.i9-k`): the gold capsule with the green dot "อยู่ที่นี่" stands on the site you are on, slides to the other one when pressed, then the page changes. One sheet for both (Mac `new-look-src/switch_css.py`, written into `app.css` and the chart's
  `p9zz_v4190.js`): change it there, not in one of the two.
- **A code is typed at the very end of the packages page** (owner 14:43): `codeBox(1)` in `P.plans` (TERMINAL) and `.cd20.end` in the chart's own packages page (`p9zz_v4200.js`); the button "มีโค้ดแล้ว กรอกที่ล่างสุดของหน้านี้" under the headline leads to it. The box in Settings / the chart's profile stays, because older pictures say "ตั้งค่า".
  The letter, the post picture, the post words and the message to copy all say "แพ็กเกจ" now.
- **How-to clip (1 Jan 2027, 60 s, 9:16)**: on the Mac only, `🎬 SPACEZ VIDEO (คลิปโปรโมต)`; filmed from the real pages with simulated prices (`clip-source-2027-01-01.tgz` has the recorder, the camera and the sound script).

## Added 2027-01-01 (h) — SPACEZ Chart 4.21.6: pips on the range tool, no flat rows on holidays (owner's note 23:14 Thai, with a photo)

- **Date & price range tool:** the card also says pips and points (`msPips`, sizes from the order ticket's `cSpec`: gold 1 pip = 0.10, 1 point = 0.01; currencies 1 pip = 10 points; oil and indices only points; crypto and shares nothing). The card goes under the box when there is no room above it.
- **Gold on holidays:** `tdShut()` (piece `v4/p9zz_v4216.js`, used by XAUUSD, XAUUSD 2 and the other live-index metals / energy) now also knows the holidays (`hdYear(y)`: New Year, Good Friday, Christmas Eve 13:45 → next open, early close of US holidays 14:30, Fridays 13:00, day after Thanksgiving 14:45, New York time). The dates are worked out for every year; the hours are where a broker's own
  1-minute history stopped 2018 – 2026 (1,112 of 3.16 million minutes fall inside, 9 of them moved). The saved history pieces are filtered the same way from 11 Dec 2025 on. PAXG and the 24-hour contract keep trading on holidays and are not touched.
- Test: chart source `tests/v4216/pips.js old|new [ph]`.

## Added 2027-01-01 (i) — SPACEZ Chart 4.21.7: PAXG, XAUT and the currency pairs also leave out closed hours (owner's note 23:34 Thai)

- New piece `v4/p9zz_v4217.js`: `CLS` = Binance symbol → `au` (PAXG, XAUT: gold's hours and holidays, `tdShut`) or `fx` (EURUSD, ZAR, MXN, BRL, TRY, IDR: Friday 17:00 → Sunday 17:00 New York, 25 Dec, 1 Jan, `fxShut`). The cut is made where the candles come in (`bnKlines`, `bnBefore`, `bnKlineWS`), with more pages fetched so the number of
  candles stays the same. While the market is shut the price on top of the open chart is the price of its last candle. Not touched: coins, and `XAUUSDT_F` (the 24-hour gold contract: that is the one to open for weekend trading).
- Silver, platinum, palladium, copper, WTI, Brent and natural gas already follow the calendar since 4.21.6 (checked on real hourly candles 3 Nov 2026 – 1 Jan 2027: no flat hour left).
- Test: chart source `tests/v4217/shut.js old|new [ph]`.
