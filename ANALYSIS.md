# Mouth of the Flood — Deep Project Analysis

This document provides a complete technical and structural analysis of **Mouth of the Flood** based on all deliverables in `documentation/` and inside `documentation/Flood-Developer-Kit.zip`.

---

## 1. Complete Working of the Game

### 1.1 Premise & Board Representation
- **Setting**: Station 08 in a fictional South Asian flooded delta.
- **Objective**: Guide two rescue skiffs—**Noor** (even turns: `0, 2, 4, 6`) and **Pip** (odd turns: `1, 3, 5, 7`)—through **4 crossings each** (8 turns total) without losing either boat.
- **Route Encoding**: Three named channels encoded as integers:
  - `0` = **Bell**
  - `1` = **Mill**
  - `2` = **Jetty**
- **Chart (`map`)**: An 8-digit base-3 string (for example, `20120120`).
  - Digit `map[i]` marks the **flooded (illegal)** route for the active boat on turn `i`.
  - That route button is disabled in the UI, leaving **exactly 2 legal choices** per turn (`choices(s)`).
  - Across 8 turns, every chart forms a binary decision tree of at most $2^8 = 256$ route sequences.

### 1.2 Exact Splice Rule (`core.js`)
Every move executes through the pure, immutable state-transition function `advance(s, route, jam = false, mode = 'splice')`:

1. **State Shape**: `{ map, i, tape, fuse, dead, attack }`
   - `map`: 8-digit ternary chart string.
   - `i`: current turn index (`0` to `8`).
   - `tape`: sliding window of up to the **3 most recent calls**, each `{ i, route }`.
   - `fuse`: boolean (`true` = single jammer available; `false` = jammer spent).
   - `dead`: boolean (`true` if the waiting boat sank on this turn).
   - `attack`: `null` or `[nameSourceTurn, routeSourceTurn]`.
2. **Input Validation**: Throws `Error('illegal move')` if `s.dead`, `s.i >= 8`, `route` is not an integer in `{0, 1, 2}`, `route === +s.map[s.i]`, or `jam && !s.fuse`.
3. **Tape Update**: Appends `{ i, route }` and slices to the last 3 calls:
   ```js
   tape = [...s.tape, { i, route }].slice(-3)
   ```
4. **Counterfeit Detection (`splice` mode)**:
   - Active boat = `i % 2`; waiting (idle) boat = `1 - (i % 2)`.
   - **Name source**: `name = tape.find(c => c.i % 2 !== i % 2)`. Because turns strictly alternate, within a 3-call window `[i-2, i-1, i]`, the waiting boat's name always comes from the immediately preceding call `i - 1` (and does not exist on turn `0`).
   - **Route source**: Checked only when `name` exists, `i < 7`, and `mode !== 'off'`.
     - Searches `tape` for a call `c` such that `c.i !== name.i` (must come from a **different** call than the name source) **and** `c.route === +s.map[i + 1]` (matches the waiting boat's next flooded route).
     - Structurally, in `[i-2, i-1, i]` where `name.i === i - 1`, the stolen route word can **only** come from the active boat's current call (`i`) or its previous call (`i - 2`).
   - On turn `7` (`i === 7`), `i < 7` is false because Noor already finished crossing 4 on turn `6` and is docked/safe.
5. **Jammer & Resolution**:
   - If `hit` is true (`!!clip`):
     - `jam === false`: `dead = true`, `attack = [name.i, clip.i]`. The waiting boat follows the forged command into its flooded channel and sinks.
     - `jam === true` (requires `fuse === true`): `dead = false`, `fuse = false`, `attack = [name.i, clip.i]`. The counterfeit is suppressed, **but the player's transmission still enters `tape`**.
   - Proactive jamming on a non-attack turn never changes `tape` and only wastes `fuse`, so minimal jamming (jamming only on fatal hits) is strictly optimal.

### 1.3 Concrete Turn-by-Turn Walkthrough (`01 · First Light` = `20120120`)
- **Turn 0 (Noor, blocked = `2` Jetty)**: Choosing `0` (**Bell**) records `[{0, Bell}]`. No second boat is on tape yet → safe.
- **Turn 1 (Pip, blocked = `0` Bell)**: Noor's next blocked route (`map[2]`) is `1` (**Mill**).
  - Previewing `1` (**Mill**): `tape` becomes `[{0, Bell}, {1, Mill}]`. The flood splices **Noor** (`#1`) + **Mill** (`#2`) → counterfeit **"Noor, Mill"** sinks Noor unless jammed.
  - Previewing `2` (**Jetty**): `tape` becomes `[{0, Bell}, {1, Jetty}]`. `Mill` is not on tape → safe.
- **Turn 2 (Noor, blocked = `1` Mill)** after Pip chose Jetty: Pip's next blocked route (`map[3]`) is `2` (**Jetty**).
  - Although `Jetty` is on tape at `#2`, `#2` is Pip's own call (`name.i === 1`), and `splice` forbids pairing a call with itself (`c.i !== name.i`). Choosing `0` (**Bell**) is therefore safe.
- **Turn 3 (Pip, blocked = `2` Jetty)**: Noor's next blocked route (`map[4]`) is `0` (**Bell**).
  - Choosing `0` (**Bell**) puts `#3` (Noor) and `#4` (Bell) in the window → triggers a counterfeit that can be survived by spending the jammer.
- **Turn 6 (Noor's 4th crossing)**: Noor docks safely (`"I can see the lighthouse."`).
- **Turn 7 (Pip's 4th crossing)**: Noor is immune; Pip completes crossing 4 (`"We made it. Both of us."`).

### 1.4 Interactive Runtime Loop (`template.html`)
1. **Speculative Preview (`choose(r)`)**:
   - Clicking a route button calls `advance(s, r)` without mutating `hist[]`.
   - Renders the outgoing order (`You · <Boat>, <Route>`), and if `attack` triggers, highlights the exact two stolen calls (`Fake · <IdleBoat> (#n), <Route> (#m)`), turns the transmit button crimson (`Send · lose <Boat>`), and enables `Jam + send` if `fuse` is intact.
   - Immediately plays the audio preview via `say()`.
2. **Audio Splicing & Pitch Shift (`say(ids)`)**:
   - Chains HTML5 `Audio` instances sequentially using a monotonic `serial` counter so rapid clicks cancel stale playback.
   - Authentic clips use IDs `0–8` at `1.0x` playback rate.
   - Counterfeit clips add `+10` (`10 + idleBoat`, `12 + forgedRoute`). When `k >= 10`, `say()` sets `preservesPitch = false` and `playbackRate = 0.79`, replaying the exact same WAV recordings slowed and pitch-dropped.
   - All speech is captioned in text inside an `aria-live="polite"` container; muting changes no game logic.
3. **Commit (`send(jam)`)**:
   - Pushes `advance(s, pick, jam)` onto `hist[]`.
   - Plays outgoing call + (if attacked) counterfeit call + situational outcome clip (`8` loss, `6` win, `7` jammed strike, `5` turn-7 lighthouse cue).
4. **Rewind (`#undo`)**:
   - Pops the top state from `hist[]`, restoring full state (`i`, `tape`, `fuse`, `dead`, `attack`), and increments `assists++`.
5. **Hint Solver (`hint()`)**:
   - Increments `assists++` and runs an exhaustive DFS (`solve(s)`) over the remaining binary tree (≤256 leaves) under minimal jamming.
   - Reports the first guaranteed winning move (`Try <Route> without jamming.` / `Try <Route> with the jammer.`) or `No safe ending from here. Rewind one or more calls.`
6. **Adaptive Chart Director (`adapt()` + `nextChart()`)**:
   - Enabled after a win. Uses `assists` (total hints + rewinds during the run) to target a solution-count band via `countPaths(start(map))`:
     - `0` assists → **Expert** (`1 ≤ n < 10` winning paths)
     - `1–2` assists → **Standard** (`10 ≤ n < 28` winning paths)
     - `> 2` assists → **Recovery** (`n ≥ 28` winning paths)
   - Performs up to 80 rejection-sampling attempts over random 8-digit base-3 strings (skipping `map === last` and `map[1] === map[2]`), falling back to one of the 3 curated charts if 80 samples miss.
   - Loads the result into `<select>` option index `3` and resets `assists = 0`.

### 1.5 Exhaustive 6,561-Chart State-Space Benchmark (`bench.js` & `results.txt`)
All $3^8 = 6,561$ possible 8-call charts were enumerated across three opponent modes (`splice`, `replay`—targeting a boat only if its own previous call matches its next closure—and `off`):

| Opponent Mode | Solvable (≤1 jam) | Solvable (0 jams) | Greedy Policy Clears | Exact Random-Policy Mean Clear |
|---|---:|---:|---:|---:|
| **`splice`** (actual game) | **5,499** (83.81%) | **2,439** (37.17%) | **3,024** (46.09%) | **9.22%** (`605.25 / 6,561`) |
| **`replay`** (control) | 6,561 (100%) | 6,561 (100%) | 2,304 (35.12%) | 35.12% (`2,304 / 6,561`) |
| **`off`** (no enemy) | 6,561 (100%) | 6,561 (100%) | 6,561 (100%) | 100% (`6,561 / 6,561`) |

- **1,062 charts (16.19%)** are mathematically unsolvable under `splice` even with the jammer.
- **3,060 charts (46.64%)** require spending the jammer.
- The three curated charts represent descending solution densities (out of 256 sequences):
  - **01 · First Light** (`20120120`): **28** winning paths
  - **02 · Undertow** (`20100102`): **12** winning paths
  - **03 · Black Tide** (`20112102`): **4** winning paths

---

## 2. File-by-File Analysis

### 2.1 Top-Level Deliverables (`documentation/`)

| File | Size | Analysis |
|---|---:|---|
| `documentation/Mouth-of-the-Flood.html` | 5,045,871 B | Standalone offline-playable single-file HTML build (68 lines). Verified byte-for-byte identical to the output of `kit/source/build.py`. Payload is ~90% embedded Base64 PNG (`~4.52 MB`), ~10% embedded Base64 WAVs (`~528 KB`), and <1% HTML/CSS/JS. Zero external requests. |
| `documentation/Flood-Research.docx` | 3,404,233 B | 18-section (~3,210 words, 160 paragraphs, 18 tables, 1 embedded PNG) master report covering Decision, Hackathon Rules, Competitive Evidence, Originality, 30-Concept Scoring, Red-Team Sensitivity, Game Design, Mechanics, Engineering, AI Role & Limits, 6,561-Chart Experiment, Audio & Art, Cost & Traffic Model, 104h Delivery Roadmap, Playtest Protocol, Risk Register & Mock Jury, Presentation/Trailer Plan, and 23 Indexed References. |
| `documentation/Flood-Research.pdf` | 971,396 B | ~19-page PDF export of `Flood-Research.docx`. |
| `documentation/Flood-Developer-Kit.zip` | 3,735,253 B | Complete archive containing 58 files across `kit/`, `kit/source/`, `kit/data/`, and `kit/diagrams/`. |

### 2.2 `kit/` Root Files (inside `Flood-Developer-Kit.zip`)

| File | Size | Analysis |
|---|---:|---|
| `kit/README.md` | 3,307 B | Build instructions (`python build.py`), Node verification commands, Playwright QA notes (including Linux `/tmp/game.png` path caveat), CSV/scoring reproduction (`python rank.py`), and provenance/licensing disclosures (ChatGPT/Codex assistance, OpenAI image generation, local Flite CMU SLT audio, no ElevenLabs content, no license chosen). |
| `kit/SUBMISSION.md` | 1,316 B | Draft hackathon listing copy (short description, long description, and pre-submission checklist including sponsor-claim requirements). |
| `kit/rank.py` | 1,221 B | Python 3 script that reads `data/concepts.txt`, computes weighted scores across 6 profiles (`Base`, `Equal`, `Play`, `AI`, `Execution`, `Solo`), sorts by `Base`, outputs `data/Concepts.csv`, and exports `games.json`, `winners.json`, and `intel.json` as UTF-8-BOM CSVs. |

### 2.3 `kit/source/` — Engine, UI, Build, Media & Tests

#### Code & Build Pipeline
| File | Size | Analysis |
|---|---:|---|
| `core.js` | 1,739 B | Pure rules engine exporting `start`, `advance`, `choices`, `countPaths`, and `nextChart`. Works both as a CommonJS Node module and inline browser `<script>`. |
| `template.html` | 8,616 B | Responsive HTML5/CSS3/JS UI shell (`42%/58%` grid collapsing below `850px`, petrol/amber/mint/coral palette) with placeholders `ART)`, `CORE`, and `AUDIO`. Implements preview, audio queue, DFS `hint()`, `adapt()`, undo/reset/mute, and station log. |
| `build.py` | 377 B | 3-line Python bundler that injects Base64 PNG, Base64 WAV array, and `core.js` into `template.html` to build `Mouth-of-the-Flood.html`. |
| `audio.py` | 430 B | Linux `ctypes` script calling `libflite.so.1` and `libflite_cmu_us_slt.so.1` to generate `0.wav`–`8.wav`. |

#### Media & License Assets
| File(s) | Size | Analysis |
|---|---:|---|
| `0.wav` – `8.wav` | 22.8–74.6 KB each (396 KB total) | 16 kHz, mono, 16-bit PCM WAVs generated via Flite CMU US SLT: `0.wav` (`0.81s`, "Noor"), `1.wav` (`0.71s`, "Pip"), `2.wav` (`0.83s`, "Bell"), `3.wav` (`0.92s`, "Mill"), `4.wav` (`0.88s`, "Jetty"), `5.wav` (`1.98s`, "I can see the lighthouse."), `6.wav` (`1.79s`, "We made it. Both of us."), `7.wav` (`2.33s`, "Wait. Did you say that twice?"), `8.wav` (`1.80s`, "You sent me into the flood."). |
| `generated_images/exec-0bb16622-aa5c-421b-ae08-1e92a7b632f8.png` | 3,390,293 B | `1536×1024` px OpenAI-generated key art used in both the console backdrop and the research document cover. |
| `Flite-Notice.txt` | 16,340 B | 432-line Debian/CMU Flite copyright and license attribution notice. |

#### Verification Scripts & Captured Outputs
| File | Size | Analysis |
|---|---:|---|
| `bench.js` | 728 B | Exhaustive 6,561-chart evaluator across `splice`, `replay`, and `off`; filters charts starting with `'2'` where solvable=1, greedy=0, noJam=0, and randomWinProb ∈ `[0.0625, 0.6)` (175 charts). |
| `select.js` | 729 B | Candidate-chart filter variant of `bench.js` narrowing to prefix `'201'` and randomWinProb ∈ `[0.01, 0.6)`. |
| `check.js` | 409 B | Enumerates all winning paths (with `!` indicating jam turns) for 8 candidate charts and logs total count + first 5 solutions. |
| `verify.js` | 685 B | Node `assert/strict` suite verifying 300 seeded `nextChart` selections (100 per band, LCG `seed=5921`) plus 4 unit assertions on `20120120` (first echo `[0,1]`, safe route `2`, jammer survival, illegal move rejection). |
| `test.py` | 1,224 B | Playwright Chromium E2E test verifying preview, loss, rewind, reset, winning all 3 curated charts (`01!012011`, `12211!210`, `0202!0210`), adaptive transition to `Expert`, `360×800` mobile layout (`scrollWidth === 360`), hint output, and zero `pageerror`s. |
| `results.txt` | 880 B | Captured stdout of `bench.js` and `check.js`. |
| `adaptive.txt` | 105 B | Captured stdout of `verify.js` (300 adaptive selections + core assertions passed). |
| `tests.log` | 33 B | Captured stdout of `test.py`: `Try Mill without jamming. 360 []`. |

### 2.4 `kit/data/` — Research, Scoring & Planning Datasets (14 Files)

| File | Size / Rows | Analysis |
|---|---:|---|
| `concepts.txt` | 5,987 B / 30 rows | Raw pipe-delimited database of 30 candidate game pitches with 10 single-digit ratings (`1–9`). |
| `Concepts.csv` | 7,391 B / 31 rows | Ranked output of `rank.py` across 6 weight models. **Mouth of the Flood** ranks #1 in 5 of 6 models (`87.2` Base) and #2 under `Play-heavy` (`84.5` vs **Chalk Predator** `87.0`). |
| `games.json` & `games.csv` | 6,486 B / 6,198 B (36 items) | Competitive catalog of 36 comparator games (`Title`, `Mechanic`, `Source`, `Inference`). |
| `winners.json` & `winners.csv` | 5,262 B / 5,062 B (20 items) | Analysis of 20 placed/awarded projects from 4 AI game jams (Hugging Face 2023, Leonardo.Ai GGJ 2024, Player2 Jam #1 and #4). |
| `winnerextra.json` | 198 B / 3 entries | Supplemental itch.io links for `Escape Protocol`, `Barotrauma AI NPCs`, and `Kirishima News Club`. |
| `intel.json` & `intel.csv` | 4,738 B / 4,420 B (15 items) | Structured intelligence log covering hackathon rules, ElevenLabs pricing/licensing, GitHub Pages bandwidth caps (100 GB/month), and AI game preprints. |
| `References.csv` | 1,251 B / 23 links | Indexed URL bibliography (`1–23`) matching citations in `Flood-Research.docx`. |
| `Release.csv` | 1,011 B / 11 features | MoSCoW (`Must` / `Should` / `Could`) feature breakdown totaling 104 solo hours with owner, pass test, and fallback. |
| `days.txt` | 2,373 B / 36 lines | Pipe-delimited daily tasks and acceptance checks for the 36-day schedule. |
| `Roadmap.csv` | 5,279 B / 36 days | Day-by-day execution plan (`2026-12-27` to `2027-01-31` PKT; 3h/day × 34 days + 1h × 2 days = 104h) with dependencies, blockers, fallbacks, and team owners. |
| `Playtest.csv` | 244 B / 1 row | Blank 16-column playtest telemetry/survey schema (header only), confirming zero human playtests have been recorded. |

### 2.5 `kit/diagrams/` — Design & Architecture Schematics (18 SVG Files)

| Diagram(s) | Coverage |
|---|---|
| `01.svg` – `05.svg` | **Concept & Core UX**: `01` Concept flow, `02` Player journey, `03` Core turn loop, `04` Delta schematic (`Bell`/`Mill`/`Jetty`), `05` State machine (`Ready`, `Preview`, `Resolve`, `Lost`, `Home`, `Rewind`). |
| `06.svg` – `07.svg` | **System & AI**: `06` Component architecture (`DOM`, `Engine`, `Speaker`, `Log`, `Solver`, `Hint`), `07` AI search branching & solution counting. |
| `08.svg` – `10.svg`, `13.svg` | **Rules & Splice Mechanics**: `08` Boat behavior, `09` Listener asymmetry (`Noor Bell` + `Pip Mill` → `Noor Mill`), `10` 3-call sliding memory window, `13` Consequence tree (Jammer / Sink / Safe / Undo). |
| `11.svg` – `12.svg`, `14.svg` – `16.svg` | **Pipelines & Resilience**: `11` Adaptive chart generator, `12` Voice production & rights pipeline, `14` Data flow & snapshots, `15` Build/test/static deployment pipeline, `16` Failure & recovery paths. |
| `17.svg` – `18.svg` | **Project Management**: `17` Roadmap milestones, `18` Scope & cut priorities. |

---

## 3. Documented Project State & Boundaries

- **Runtime AI vs. Production AI**: No LLM, neural model, or external API runs at runtime (`$0` inference cost). Runtime intelligence is classical deterministic search (exact 3-call splice rule, exhaustive DFS hint solver, rejection-sampled adaptive chart director). Generative AI was used offline during production (ChatGPT/Codex assistance and OpenAI key art).
- **Audio & Licensing State**: Current build ships with 9 local Flite CMU SLT placeholder WAVs (`Flite-Notice.txt` included). No ElevenLabs audio is present in the build, no open-source license has been selected, and the title has no trademark clearance.
- **Testing Boundary**: Automated logic tests (`verify.js`, `bench.js`) and Linux headless Chromium UI tests (`test.py`) pass with zero errors, while human playtesting (`Playtest.csv`), public hosting, cross-browser QA (Safari/Firefox/physical mobile), and planned visual/audio upgrades remain unexecuted.
