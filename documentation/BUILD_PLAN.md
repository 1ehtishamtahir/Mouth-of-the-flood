# Mouth of the Flood — Engineering & Release Build Plan

**Target Event**: Ultimate AI Game Hackathon (Starfield Labs)  
**Target Submission**: 29 January 2027, 18:00 PKT (Hard deadline: 31 Jan 23:59 Warsaw / 1 Feb 03:59 PKT)  
**Effort Budget**: 104 solo hours (27 Dec 2026 – 31 Jan 2027)  
**Core Constraint**: Zero runtime backend, zero API keys, zero runtime LLM inference. Browser **Three.js 3D** scene + HTML/CSS/JS Station 08 console with deterministic rules, bounded search, and pre-rendered audio.

---

## 1. Target Repository Layout

Promote the kit prototype out of `documentation/Flood-Developer-Kit.zip` into a clean, version-controlled workspace while keeping `documentation/` intact:

```text
Mouth of the flood/
├── src/
│   ├── engine/
│   │   ├── core.js            # Pure state machine: start, advance, choices, countPaths, nextChart
│   │   ├── solver.js          # DFS hint solver + counterfactual "what-if" diff helper
│   │   └── replay.js          # Versioned replay serializer/validator (chart + [route, jam] pairs)
│   ├── audio/
│   │   ├── player.js          # Serial-cancelled HTML5 Audio queue, 0.79x splice pitch-shift, per-channel levels
│   │   └── clips/             # 0.wav..8.wav (local Flite fallback) + final licensed/ElevenLabs clips
│   ├── scene/
│   │   ├── deltaScene.js      # Three.js 3D renderer, camera, lighting, midnight fog, resize & reduced-motion
│   │   ├── water.js           # Animated 3D flooded delta water surface & storm rain/mist particles
│   │   ├── boats.js           # 3D skiff meshes (Noor & Pip), lanterns, wakes, docking & sink animations
│   │   └── channels.js        # 3D Bell/Mill/Jetty buoys, submerged rooftops, lighthouse beacon, splice/jam FX
│   ├── ui/
│   │   ├── app.js             # State controller (hist stack, assists, preview, commit, rewind, adapt)
│   │   ├── render.js          # Station 08 HUD overlay, focus restoration, ARIA live regions
│   │   ├── visuals.js         # Source-to-syllable SVG connectors (#n/#m) linking forged words to tape slots
│   │   └── styles.css         # Responsive console HUD overlay (360px–1300px+), reduced-motion, high-contrast tokens
│   ├── assets/
│   │   ├── backdrop.png       # Key art (1536x1024, optimized for web load <=5.2 MB total)
│   │   └── portraits/         # Noor (angular hood) & Pip (round cap) silhouettes
│   └── index.html             # Modular dev/hosted entry point
├── scripts/
│   ├── build-offline.py       # Compiles single-file offline backup (dist/Mouth-of-the-Flood.html)
│   ├── build-web.py           # Prepares static hosting bundle (dist/web/) for GitHub Pages
│   └── audio-flite.py         # Reproducible local placeholder TTS generator
├── tests/
│   ├── verify.js              # 300 seeded adaptive checks + core rule assertions
│   ├── bench.js               # 6,561-chart exhaustive benchmark
│   ├── check.js               # Curated chart solution enumerator
│   ├── replay.test.js         # Replay schema validation & illegal-input rejection tests
│   └── e2e.py                 # Cross-platform Playwright smoke suite (desktop 1300x820 + mobile 360x800)
├── data/                      # Playtest.csv, Roadmap.csv, Release.csv, asset/license ledger
├── documentation/             # Existing research report, PDF, original kit zip, prototype HTML
├── ANALYSIS.md
└── BUILD_PLAN.md
```

---

## 2. Phased Build Plan

### Phase 0 — Unpack, Baseline & Tooling (Days 1–2 | Dec 27–28 | 6h)
**Goal**: Establish a clean, reproducible dev environment and green automated baseline before changing any code.

- [ ] **0.1 Event Registration & Rules Lock**: Register on the hackathon page, confirm eligibility/team roster, and verify live submission form fields (title ≤80 chars, summary ≤280 chars, cover image, YouTube URL, public playable URL).
- [ ] **0.2 Extract Prototype into `src/` & `tests/`**: Unpack `kit/source/` files into the repository layout above without altering `core.js` behavior.
- [ ] **0.3 Fix Cross-Platform Test Runner**: Update `tests/e2e.py` to replace the hardcoded Linux `/tmp/game.png` path with `tempfile.gettempdir()` so Playwright runs cleanly on Windows and Linux.
- [ ] **0.4 Baseline Verification**: Run `node tests/verify.js`, `node tests/bench.js`, `node tests/check.js`, and `python tests/e2e.py`. Confirm 100% pass matching `adaptive.txt`, `results.txt`, and `tests.log`.
- [ ] **0.5 Blind 3-Player First-Reveal Check**: Run the existing `Mouth-of-the-Flood.html` with 3 blind testers without explaining rules. Record time to first move and whether they can name the two source calls after previewing `Bell` → `Mill`.

**Exit Gate**: All Node + Playwright tests pass locally; initial blind-test friction notes recorded.

---

### Phase 1 — Engine Separation & Core Systems (Days 3–6 | Dec 29 – Jan 1 | 12h)
**Goal**: Decouple pure game logic from DOM rendering and add testable replay, counterfactual, and playtest-mode primitives.

- [ ] **1.1 Separate Engine from View**: Split `template.html`'s inline `<script>` into `src/engine/core.js`, `src/engine/solver.js`, `src/ui/app.js`, and `src/ui/render.js`. Preserve `core.js` as a pure, zero-DOM module.
- [ ] **1.2 Counterfactual Diff Helper (`solver.js`)**: Add a pure function that, given a state and a blocked/fatal move, identifies which earlier call(s) in `tape` caused the splice and whether an alternative route on the current turn eliminates it.
- [ ] **1.3 Versioned Replay Format (`replay.js`)**: Implement import/export JSON schema `{ version: 1, map: "20120120", moves: [[route, jam], ...] }` with strict validation (8-digit `[0-2]` map, valid route/jam pairs, full `advance()` replay verification).
- [ ] **1.4 Playtest A/B Mode Hook**: Support a hidden query parameter (e.g., `?mode=replay` vs default `?mode=splice`) so the counterbalanced playtest can compare whole-call replay against cross-call splice on identical UI and charts without exposing condition labels.
- [ ] **1.5 Tutorial & First-Turn Onboarding Tightening**: Refine copy and guided first-turn prompt (`First Light`) based on Phase 0 blind-test results so a novice understands the two-source forgery by call 3.
- [ ] **1.6 Unit Regression Expansion**: Add `tests/replay.test.js` and verify `node tests/verify.js` still passes all 300 seeded adaptive checks.

**Exit Gate**: Zero DOM references in `src/engine/`; all Node tests pass; replay serialization rejects malformed inputs cleanly.

---

### Phase 2 — Three.js 3D Delta World & Station 08 Console HUD (Days 7–11 | Jan 2–6 | 15h)
**Goal**: Build an atmospheric **Three.js 3D** flooded delta scene paired with a legible Station 08 radio console HUD so every crossing, counterfeit, jam, and sink plays out in 3D space.

- [ ] **2.1 Three.js 3D Scene Core (`src/scene/deltaScene.js`)**: Set up WebGLRenderer, midnight petrol fog (`#031617`), camera framing the delta from Station 08, responsive resize handling, WebGL fallback, and `prefers-reduced-motion` static mode.
- [ ] **2.2 Animated 3D Flooded Water & Atmosphere (`src/scene/water.js`)**: Build vertex-animated petrol water waves, submerged delta rooftops, rotating distant lighthouse beacon, and storm rain/mist particles.
- [ ] **2.3 3D Channels, Buoys & Splice/Jam FX (`src/scene/channels.js`)**: Place Bell (`0`), Mill (`1`), and Jetty (`2`) 3D channel markers with 4 crossing tiers; illuminate flooded closures in coral red (`#FF9878`), safe channels in mint/amber, counterfeit preview pulses, and jammer shockwave rings.
- [ ] **2.4 3D Rescue Skiffs — Noor & Pip (`src/scene/boats.js`)**: Build distinct 3D skiffs with warm amber lanterns and wakes; smoothly animate each skiff forward on safe crossings, dock Noor at the dry lighthouse shoreline on turn 6 (`i === 7`), and trigger a dramatic capsize/sink animation on an unjammed counterfeit.
- [ ] **2.5 Source-to-Syllable Connectors & Console HUD (`src/ui/visuals.js`, `render.js`)**: Render SVG connectors + numbered badges (`#n`, `#m`) linking stolen counterfeit words directly to their 3-call tape slots, plus jammed strike-through transcript and Noor/Pip speaker silhouettes.
- [ ] **2.6 Accessibility & Responsive Hardening**: Restore keyboard focus predictably after `draw()`, maintain `< 100 ms` input and `30+ fps` WebGL performance, and verify `360px` mobile and `1280px+` desktop layouts.

**Exit Gate**: Full 3D Three.js delta animates crossings, closures, jams, docking, and sinks in sync with `core.js`; both stolen sources remain traceable without audio; `360px` and `1300px` checks pass.

---

### Phase 3 — Audio Pipeline & Final Voice Production (Days 12–15 | Jan 7–10 | 12h)
**Goal**: Harden browser audio playback and replace placeholder Flite clips with clear, licensed voice performances.

- [ ] **3.1 Audio Queue & Resilience (`audio/player.js`)**:
  - Ensure `stop()` / `serial` cancellation cleanly halts playback on `Restart`, `Rewind`, `Mute`, and rapid route previews.
  - Add per-channel volume controls (outgoing vs. counterfeit/effects) and graceful silent fallback when audio files fail or autoplay is blocked.
  - Keep `0.79x` pitch-shifted splice playback synchronized with highlighted source badges.
- [ ] **3.2 Voice Rights & Asset Ledger**: Document exact tool, plan tier, voice IDs, and commercial/redistribution rights in `data/licenses.md` **before** generating final clips (do not use free-tier ElevenLabs output with noncommercial restrictions for final release).
- [ ] **3.3 Produce & Trim Final Voice Bank**:
  - Generate or record the 5 core splice words (`Noor`, `Pip`, `Bell`, `Mill`, `Jetty`) with consistent cadence and clean trim boundaries, plus the 4+ situational/ending lines.
  - Audition all $2 \times 3 = 6$ possible spliced pairs on both headphones and laptop speakers to confirm zero landmark confusion.
- [ ] **3.4 Keep Local Fallback**: Retain `scripts/audio-flite.py` and `Flite-Notice.txt` as a documented reproducible fallback.

**Exit Gate**: 4 of 5 listeners distinguish all 5 call words on first listen; missing/muted audio sessions remain 100% playable.

---

### Phase 4 — Gameplay Polish, Adaptive Tuning & Playtesting (Days 16–26 | Jan 11–21 | 33h)
**Goal**: Validate fun, comprehension, and fairness with real players and finalize gameplay polish.

- [ ] **4.1 Distinct Ending Variants**: Differentiate perfect radio-silence victories (`fuse === true`), jammed victories (`fuse === false`), and loss recaps with matching captions and voice lines.
- [ ] **4.2 Safe Tape Replay**: Ensure clicking any past call in the 3-call tape replays its audio clip without mutating state or advancing the turn.
- [ ] **4.3 Counterfactual Review on Loss/Win**: Show which earlier route change avoids the fatal splice (using `solver.js`).
- [ ] **4.4 Optional Daily Seed (Could-Have)**: Add a deterministic date-seeded solvable chart **only if** all Must/Should tasks are bug-free; otherwise cut.
- [ ] **4.5 First Outside Playtest (5 Novices) + Confusion Fixes**: Run 5 fresh players, log results to `data/Playtest.csv`, fix top comprehension blocker, and retest with 2 new novices.
- [ ] **4.6 Counterbalanced Study (10–20 Participants)**: Compare `splice` vs `replay` on matched charts, plus muted vs audible first reveals. Evaluate against project thresholds:
  - Median time to first choice `< 20s`
  - `≥ 8/10` identify both stolen clip sources by turn 3
  - `≥ 7/10` finish first rescue within 5 minutes
  - `≥ 6/10` voluntarily start a second chart
- [ ] **4.7 Performance & Failure Testing**: Verify `< 100 ms` input response, `30+ fps` during animations on two devices, and zero soft locks under missing audio or rapid clicking.

**Exit Gate**: Playtest telemetry logged in `data/Playtest.csv`; all critical comprehension/logic bugs resolved.

---

### Phase 5 — Feature Freeze, Packaging, Hosting & Submission (Days 27–36 | Jan 22–31 | 26h)
**Goal**: Freeze code, verify cross-browser compatibility, publish public demo, and submit all required hackathon materials.

- [ ] **5.1 Feature Freeze (Jan 22)**: No new systems or untested assets after this date.
- [ ] **5.2 Cross-Browser & Device QA (Jan 23)**: Test on Chrome, Firefox, Safari, and touch mobile; log any browser-specific quirks.
- [ ] **5.3 Dual Build & Asset Optimization (Jan 24)**:
  - Run `scripts/build-web.py` (static assets for GitHub Pages) and `scripts/build-offline.py` (single-file offline backup `dist/Mouth-of-the-Flood.html`, target `≤ 5.2 MB` cold load).
  - Audit repository for license compliance, attribution ledger, and zero leaked secrets/keys.
  - Add GitHub Actions CI workflow running `node tests/verify.js`, `node tests/replay.test.js`, and Playwright `e2e.py` on push.
- [ ] **5.4 Public Staging Deploy (Jan 25)**: Deploy `dist/web/` to GitHub Pages (or equivalent static host) and verify full playthrough in a **signed-out incognito browser**.
- [ ] **5.5 Documentation & 10-Slide Deck (Jan 26)**:
  - Finalize root `README.md` with live demo URL, controls, screenshots, AI tool disclosure, licenses, test evidence, and known limits.
  - Export 10-slide presentation PDF (`< 50 MB`) following the documented sequence (impossible call → boats → chart/controls → 2 sources → counterfactual → comparators → search/director → voice pipeline → tests/limits → links).
- [ ] **5.6 Trailer Capture & Upload (Jan 27–28)**:
  - Record gameplay showing the two-call reveal (`Noor, Bell` + `Pip, Mill` → counterfeit `Noor, Mill`), rewind/Jetty recovery, jammer win, and adaptive chart generation.
  - Export MP4 (`< 300 MB`), upload to YouTube, and verify public playback.
- [ ] **5.7 Submission & Post-Submit Monitoring (Jan 29–31)**:
  - Submit on the hackathon portal by **29 Jan 2027, 18:00 PKT** and save confirmation receipt.
  - Retest all remote links (demo, repo, YouTube, PDF) in a clean browser on Jan 30–31.

---

## 3. Scope Guardrails & Cut List

### Hard Exclusions (Never Build in This Cycle)
- Multiplayer, user accounts, databases, or leaderboards
- Live microphone capture, voice cloning, or runtime LLM/cloud inference
- Full rigid-body physics boat simulation or open-world free-roam maps (3D Three.js uses deterministic cinematic channel paths)
- Procedural music or inventory systems

### Schedule-Slip Cut Order (If Behind Schedule)
1. **Cut first**: Daily seed (`Could`, 6h)
2. **Cut second**: Alternate ending variants & survivor portraits
3. **Cut third**: Extra 3D storm/rain particles & camera flourishes (keep core Three.js water, boats, buoys, and lighting)
4. **Cut fourth**: ElevenLabs sponsor takes (fall back to local recorded/Flite speech; remove sponsor claim)
5. **Never cut**: 3 verified charts (`20120120`, `20100102`, `20112102`), Three.js 3D delta scene, two-source splice preview with `#n`/`#m` labels, jammer/rewind, DFS hint solver, text captions, and clean hosted + offline HTML builds.
