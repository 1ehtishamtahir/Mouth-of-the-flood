<div align="center">

![Mouth of the Flood — Station 08](assets/banner.svg)

<br/>

[![Offline Playable](https://img.shields.io/badge/Play-Offline_Single_HTML-ffae54?style=for-the-badge&labelColor=031617)](documentation/Mouth-of-the-Flood.html)
[![Engine](https://img.shields.io/badge/Engine-Pure_JS_(40_LOC)-86d5bf?style=for-the-badge&labelColor=031617)](documentation/ANALYSIS.md)
[![Charts Verified](https://img.shields.io/badge/Verified-6%2C561_Charts-ff9878?style=for-the-badge&labelColor=031617)](documentation/ANALYSIS.md#15-exhaustive-6561-chart-state-space-benchmark-benchjs--resultstxt)
[![Runtime Cost](https://img.shields.io/badge/Runtime_AI-%240_Inference-86d5bf?style=for-the-badge&labelColor=031617)](#ai-disclosure--provenance)
[![Build Plan](https://img.shields.io/badge/Roadmap-104h_Build_Plan-ffae54?style=for-the-badge&labelColor=031617)](documentation/BUILD_PLAN.md)

<p>
  <strong>Guide two rescue skiffs through a flooded delta where every radio order gives the water words it can steal.</strong><br/>
  Eight crossings. Three-call tape memory. One jammer. Zero servers, accounts, or API keys.
</p>

[Play Prototype](documentation/Mouth-of-the-Flood.html) · [Documentation Index](documentation/INDEX.md) · [Deep Analysis](documentation/ANALYSIS.md) · [Build Plan](documentation/BUILD_PLAN.md) · [Research Report (PDF)](documentation/Flood-Research.pdf)

</div>

![Divider](assets/divider.svg)

## The Core Mechanic — Two-Source Voice Splicing

At **Station 08**, **Noor** and **Pip** take turns crossing four channels each (**Bell**, **Mill**, **Jetty**). Every transmission enters a rolling **3-call repeater tape**. Whenever the flood can combine the **waiting boat's name** from one call with its **next flooded route** from a **different** call, it broadcasts a pitch-shifted (`0.79×`) counterfeit order to sink that boat.

![How the Flood Forges an Order](assets/splice-demo.svg)

### Player Counterplay
- **Preview before commit**: Select any route to hear both your outgoing call and any resulting counterfeit—with exact source indices (`#n`, `#m`)—before transmitting.
- **Change course**: Pick the alternate safe route so the forbidden word never enters the 3-call window.
- **Jam once (`1 / 1`)**: Suppress a fatal counterfeit, knowing your outgoing call **still enters the tape**.
- **Rewind & Hint**: Rewind freely to any previous snapshot, or query the built-in exhaustive DFS hint solver.

![Divider](assets/divider.svg)

## Instant Local Play

No build step, local server, microphone, or internet connection is required:

1. Clone or download this repository.
2. Open [`documentation/Mouth-of-the-Flood.html`](documentation/Mouth-of-the-Flood.html) in any modern desktop or mobile browser.

<details>
<summary><strong>First 30 Seconds Walkthrough (01 · First Light — Chart <code>20120120</code>)</strong></summary>

1. **Turn 1 (Noor)**: Select **Bell** → click **Transmit →**.
2. **Turn 2 (Pip)**: Select **Mill** to preview the first counterfeit splice (*"Noor (#1), Mill (#2)"* at `0.79×` speed).
3. **Avoid or Jam**: Switch to **Jetty** to make the counterfeit vanish, or click **Jam + send** to spend your single fuse.
4. **Win & Adapt**: Dock Noor on call `#7` and Pip on call `#8`, then click **New adaptive chart** to generate a verified puzzle tuned to your hint/rewind count.

</details>

![Divider](assets/divider.svg)

## Architecture & Runtime Loop

```mermaid
flowchart LR
    A[8-Digit Chart<br/>20120120] --> B[Preview Route<br/>choose]
    B --> C{3-Call Tape<br/>Splice Check}
    C -- Safe --> D[Transmit<br/>advance]
    C -- Forgery #n + #m --> E[Change Route /<br/>Jam + Send / Rewind]
    E --> D
    D --> F{Turn 8<br/>Complete?}
    F -- No --> B
    F -- Yes --> G[Adaptive Director<br/>Expert / Standard / Recovery]
    B -. Need Help .-> H[Exhaustive DFS<br/>Hint Solver]
```

| Subsystem | Implementation | Complexity / Guarantee |
|---|---|---|
| **Splice Adversary** | `core.js → advance()` | Pure immutable transition over 3-call sliding window |
| **Hint Solver** | `template.html → hint()` | Exhaustive DFS over $\le 2^8 = 256$ binary states |
| **Adaptive Director** | `core.js → nextChart()` | Rejection sampling + exact `countPaths()` verification into 3 difficulty bands |
| **Audio Engine** | `template.html → say()` | Serial-cancelled HTML5 Audio queue; `0.79×` pitch-drop reuse of exact clips |

![Divider](assets/divider.svg)

## Exhaustive State-Space Verification

All **$3^8 = 6,561$** possible 8-call charts were exhaustively benchmarked in `kit/source/bench.js` comparing the real `splice` rule against whole-call `replay` and `off`:

| Enemy Rule | Solvable ($\le 1$ Jam) | Solvable ($0$ Jams) | Greedy Policy Wins | Exact Random-Policy Clear |
|---|---:|---:|---:|---:|
| **`splice`** *(game rule)* | **5,499** (`83.81%`) | **2,439** (`37.17%`) | **3,024** (`46.09%`) | **9.22%** |
| **`replay`** *(control)* | 6,561 (`100%`) | 6,561 (`100%`) | 2,304 (`35.12%`) | 35.12% |
| **`off`** *(no enemy)* | 6,561 (`100%`) | 6,561 (`100%`) | 6,561 (`100%`) | 100% |

| Curated Rescue | Chart | Winning Paths / 256 | Sample Solution (`!` = Jam) | Difficulty Band |
|---|---|---:|---|---|
| **01 · First Light** | `20120120` | 28 | `01!012011` | Recovery (`≥ 28`) |
| **02 · Undertow** | `20100102` | 12 | `12211!210` | Standard (`10–27`) |
| **03 · Black Tide** | `20112102` | 4 | `0202!0210` | Expert (`1–9`) |

![Divider](assets/divider.svg)

## Repository Map

```text
Mouth-of-the-flood/
├── README.md                              # Project overview & animated visuals
├── assets/
│   ├── banner.svg                         # Animated Station 08 console hero banner
│   ├── splice-demo.svg                    # Animated two-call splice diagram
│   └── divider.svg                        # Animated radio-wave section divider
└── documentation/
    ├── INDEX.md                           # Master documentation index
    ├── ANALYSIS.md                        # Deep technical breakdown of game mechanics & all files
    ├── BUILD_PLAN.md                      # Phased 104-hour engineering & hackathon release plan
    ├── GAME_DESIGN.md                     # Full Game Design Document (rules, charts, art & audio)
    ├── ARCHITECTURE.md                    # State schema, invariants, solver, replay & hosting model
    ├── PLAYTEST_PROTOCOL.md               # Counterbalanced playtest design, thresholds & QA checklist
    ├── SUBMISSION_GUIDE.md                # Hackathon listing copy, trailer script, 10-slide deck & Q&A
    ├── LICENSES_AND_PROVENANCE.md         # AI disclosure, asset provenance & licensing guardrails
    ├── RISK_REGISTER.md                   # Risk register, red-team sensitivity & mock jury notes
    ├── Mouth-of-the-Flood.html            # Standalone offline browser prototype (5.05 MB)
    ├── Flood-Developer-Kit.zip            # Source code, WAV/PNG assets, tests, 18 SVG diagrams, CSV/JSON data
    ├── Flood-Research.docx                # 18-section GDD, research, architecture, risk & submission report
    └── Flood-Research.pdf                 # PDF export (~19 pages)
```

<details>
<summary><strong>Reproducing Builds, Tests & Research Scores (from <code>Flood-Developer-Kit.zip</code>)</strong></summary>

Extract [`documentation/Flood-Developer-Kit.zip`](documentation/Flood-Developer-Kit.zip), then run:

```bash
# Rebuild the standalone single-file HTML
cd kit/source
python build.py

# Run Node.js regression, benchmark & path verification
node verify.js    # 300 seeded adaptive checks + core rule assertions
node bench.js     # Full 6,561-chart comparison (splice vs replay vs off)
node check.js     # Winning path enumeration for curated/candidate charts
node select.js    # Filtered candidate chart pool

# Run Playwright Chromium E2E test (update /tmp/game.png path on Windows)
python test.py

# Reproduce 30-concept weighted scoring matrix & research CSVs
cd ..
python rank.py
```

</details>

![Divider](assets/divider.svg)

## AI Disclosure & Provenance

- **Runtime AI (`$0` inference)**: Zero runtime LLMs, neural models, or external APIs. Runtime intelligence is purely classical deterministic search (3-call splice rule, exhaustive DFS hint solver, rejection-sampled adaptive chart director).
- **Production Assistance**: Research, design, code, tests, documentation, and concept scoring were assisted by ChatGPT / Codex.
- **Key Art**: `1536×1024` backdrop produced via OpenAI image generation.
- **Voice Clips**: Current prototype embeds 9 temporary local **Flite CMU US SLT** TTS clips (`Flite-Notice.txt` included in the kit). No real player speech is collected, and no ElevenLabs audio is included in this build.

## Project Status

- **Done**: Offline single-file prototype, pure deterministic engine, exhaustive 6,561-chart benchmark, 300-run seeded adaptive verification, headless Chromium smoke tests, 30-concept research pack, and full documentation suite ([`documentation/INDEX.md`](documentation/INDEX.md)).
- **Next**: Modular `src/` unpack, animated delta wakes & source-to-syllable UI connectors, final licensed voice production, counterbalanced human playtesting (`Playtest.csv`), cross-browser QA, static hosting, and open-source license selection.
