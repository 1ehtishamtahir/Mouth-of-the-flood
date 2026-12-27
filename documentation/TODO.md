# Mouth of the Flood — Master To-Do List

> Updated after every completed work item. Aligned with [`BUILD_PLAN.md`](BUILD_PLAN.md).

---

## Completed Foundation & Documentation

- [x] Initialize local git repo on `main` and configure GitHub profile (`1ehtishamtahir`)
- [x] Push initial `documentation/` deliverables to GitHub (`45b8295`)
- [x] Deep-analyze all project files, rules engine, and 6,561-chart benchmark → [`ANALYSIS.md`](ANALYSIS.md) (`60834d6`)
- [x] Create 104-hour phased engineering & release build plan → [`BUILD_PLAN.md`](BUILD_PLAN.md) (`35deed1`)
- [x] Create animated `README.md` with custom Station 08 SVGs (`assets/banner.svg`, `splice-demo.svg`, `divider.svg`) (`fce43c9`)
- [x] Create [`GAME_DESIGN.md`](GAME_DESIGN.md) (`be716cb`)
- [x] Create [`ARCHITECTURE.md`](ARCHITECTURE.md) (`adbd66d`)
- [x] Create [`PLAYTEST_PROTOCOL.md`](PLAYTEST_PROTOCOL.md) (`df2216d`)
- [x] Create [`SUBMISSION_GUIDE.md`](SUBMISSION_GUIDE.md) (`9714cf7`)
- [x] Create [`LICENSES_AND_PROVENANCE.md`](LICENSES_AND_PROVENANCE.md) (`2472202`)
- [x] Create [`RISK_REGISTER.md`](RISK_REGISTER.md) (`d47c668`)
- [x] Sort all `.md` documentation into `documentation/` and add [`INDEX.md`](INDEX.md) (`7a3fd23`, `bfa194a`, `c3a4d0e`)
- [x] Create master [`TODO.md`](TODO.md) and [`AGENT_LOG.md`](AGENT_LOG.md)

---

## Phase 0 — Unpack, Baseline & Tooling (Dec 27–28)

- [ ] Register on Ultimate AI Game Hackathon page & lock live form requirements *(manual user step)*
- [x] Unpack `documentation/Flood-Developer-Kit.zip` into modular `src/`, `scripts/`, `tests/`, and `data/` (`2fb6a2b`, `4512a06`, `a00e0e4`, `3c6cda4`)
- [x] Fix hardcoded `/tmp/game.png` path in Playwright test for Windows + Linux portability (`a00e0e4`)
- [x] Run baseline verification (`build-offline.py` byte-for-byte parity, `verify.js`, `bench.js`, `check.js`) — all PASS *(Playwright `e2e.py` pending `pip install playwright`)*
- [ ] Run 3-player blind first-reveal check on `Mouth-of-the-Flood.html` *(human playtest)*

---

## Phase 1 — Engine Separation & Core Systems (Dec 29 – Jan 1)

- [x] Export `words` and `names` from zero-DOM `src/engine/core.js` (`b9fc929`)
- [x] Implement pure DFS hint solver & counterfactual diff helper in `src/engine/solver.js` (`6e93636`)
- [x] Implement versioned replay serializer/validator (`src/engine/replay.js`) + `tests/phase1.test.js` (`c9488a1`, `3495a2c`)
- [x] Wire `src/ui/` + `src/audio/` modules and hidden `?mode=replay` A/B playtest flag into the Three.js 3D app (`e4d5c5b`, `da1b036`)
- [x] Tighten first-turn tutorial & onboarding copy with guided 2-turn coaching + full-screen 3D HUD overhaul (`0363c5a`, `d7def0c`, `63f5025`, `395c23b`, `6fb57bb`)

---

## Phase 2 — Three.js 3D Delta World & Station 08 Console HUD (Jan 2–6)

- [x] Set up Three.js 3D scene core (`src/scene/deltaScene.js`): WebGLRenderer, midnight petrol fog, camera, resize, WebGL fallback, `prefers-reduced-motion` (`2811a54`, `a3547f2`)
- [x] Build animated 3D flooded water, submerged rooftops, rotating lighthouse beacon & storm rain/mist (`src/scene/water.js`) (`d97b6dc`)
- [x] Build 3D Bell/Mill/Jetty channels, 4-tier buoys (coral flooded vs mint/amber safe), splice pulse & jammer shockwave FX (`src/scene/channels.js`) (`1763db5`)
- [x] Build 3D rescue skiffs (Noor & Pip) with lanterns, wakes, smooth crossing travel, dry shoreline dock on turn 6, and capsize/sink animation (`src/scene/boats.js`) (`ccc7ab3`)
- [x] Add SVG source-to-syllable connectors (`#n`, `#m`), Noor/Pip silhouettes, and jammed strike-through transcript (`src/ui/visuals.js`, `src/ui/app.js`) (`8e1d263`, `550a663`, `da1b036`)
- [x] Add 3D raycasted buoy hover/click selection, storm lightning, counterfeit 3D radio interference arcs, dynamic threat/victory camera & impact shake (`036f18d`, `bb76ec7`, `95f8f61`)
- [x] Add live Station 08 radio oscilloscope (`src/ui/oscilloscope.js`) and keyboard shortcuts (`1`/`2`/`3`, `Enter`, `J`, `Z`, `H`, `R`, `M`) (`4d3e160`, `0ec36a4`)
- [x] Build Vite production bundle (`dist/web/`) + verify Node regression & offline build parity *(manual visual/device QA at 360px/1280px & 30+ fps check remaining)*

---

## Phase 3 — Audio Pipeline & Final Voice Production (Jan 7–10)

- [x] Harden `src/audio/player.js` (per-channel levels, serial cancellation, graceful silent fallback, procedural Web Audio squelch & jammer burst FX) (`e4d5c5b`, `cfecd78`, `2d67b62`)
- [x] Complete voice rights & provenance ledger (`data/voice-ledger.json`) (`8c4b161`)
- [x] Audit all 9 WAV clips & all 6 counterfeit splice pairs (`scripts/audit-audio.py`) — PASS (`fc9f097`)
- [x] Retain `scripts/audio-flite.py` + `src/audio/Flite-Notice.txt` as reproducible local fallback *(optional upgrade: swap `0.wav`–`8.wav` with recorded/licensed ElevenLabs takes when ready)*

---

## Phase 4 — Gameplay Polish, Adaptive Tuning & Playtesting (Jan 11–21)

- [x] Add distinct ending variants (perfect silence vs. jammed win vs. loss recap) (`b839537`, `2a21d19`)
- [x] Verify safe tape replay (past calls only invoke `audio.say()` and never mutate state or advance turn) (`da1b036`)
- [x] Add counterfactual route-change review on loss (`findRecoveryTurn` in `solver.js` + HUD callout) (`6e5e90e`, `b839537`)
- [x] Add deterministic solvable Daily Seed (`src/engine/daily.js` + `Daily` nav button + `tests/phase4.test.js`) (`58ad5a7`, `7e0b4a5`, `75f9425`)
- [x] Add live `?qa=1` FPS/input-latency HUD, 1-click Playtest CSV row export, 1,000-turn latency QA test (`max 2.12ms < 100ms`), and `scripts/analyze-playtest.py` (`76f749a`, `4d4c74f`, `10f02db`, `f9de0bd`)
- [ ] Run 5-novice outside playtest, fix top confusion point, and retest with 2 novices *(requires real human participants)*
- [ ] Run 10–20 participant counterbalanced study (`splice` vs `replay`, audio vs muted) logged in `data/Playtest.csv` *(requires real human participants; grade with `python scripts/analyze-playtest.py`)*

---

## Phase 5 — Feature Freeze, Hosting & Submission (Jan 22–31)

- [ ] Feature freeze (Jan 22)
- [ ] Cross-browser QA (Chrome, Firefox, Safari, physical mobile touch)
- [ ] Build static web bundle (`dist/web/`) + single-file offline backup (`dist/Mouth-of-the-Flood.html`, `≤ 5.2 MB`)
- [ ] Add GitHub Actions CI running Node + Playwright tests and root `LICENSE` file
- [ ] Deploy public staging build (GitHub Pages) and test in signed-out incognito browser
- [ ] Export 10-slide presentation PDF (`< 50 MB`) and finalize `README.md`
- [ ] Capture gameplay trailer MP4 (`< 300 MB`), upload to YouTube, verify public link
- [ ] Submit on hackathon portal by **29 Jan 2027, 18:00 PKT** and retest all links through Jan 31
