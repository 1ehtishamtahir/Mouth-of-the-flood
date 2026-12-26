# Mouth of the Flood

> *Two boats. One frequency. Something else is listening.*

**Mouth of the Flood** is an offline-playable browser deduction and radio-horror puzzle game set at **Station 08** in a flooded delta. You have eight radio transmissions to guide two rescue skiffs—**Noor** and **Pip**—through rising water. Every safe order you send enters a three-call repeater tape. Whenever the flood can splice the **waiting boat's name** from one call with its **next flooded route** from a different call, it broadcasts a counterfeit order to sink that boat.

---

## Play Locally (No Install Required)

1. Download or clone this repository.
2. Open [`documentation/Mouth-of-the-Flood.html`](documentation/Mouth-of-the-Flood.html) in any modern desktop or mobile browser.
3. No server, account, microphone, API key, or internet connection is required—all artwork, audio clips, and game logic are bundled into the single HTML file.

**Quick start (`01 · First Light`):**
1. Select **Bell** for Noor and click **Transmit →**.
2. Preview **Mill** for Pip to hear the first counterfeit splice (*"Noor, Mill"* slowed to `0.79x`).
3. Switch to **Jetty** to eliminate the forgery, or spend your single **Jam + send** fuse.

---

## How It Works

- **Two alternating boats, eight crossings**: Noor moves on odd-numbered calls (`#1, #3, #5, #7`) and Pip moves on even-numbered calls (`#2, #4, #6, #8`). Each boat needs four safe crossings.
- **Three route codes**: `Bell` (`0`), `Mill` (`1`), and `Jetty` (`2`). Each turn locks one flooded route, leaving a binary choice between the two safe routes ($2^8 = 256$ route sequences per chart).
- **The three-call splice rule**:
  - The repeater remembers your **last three calls** (including the current transmission).
  - A counterfeit triggers only when the tape contains the **waiting boat's name** in one call and its **next flooded route** in a **different** call.
  - Once Noor completes her fourth crossing (`#7`), she is docked and immune on `#8`.
- **Counterplay**:
  - **Preview** every call before committing to hear and inspect any resulting counterfeit and its two exact source call numbers (`#n` and `#m`).
  - **Jammer (1 per chart)**: Blocks one counterfeit transmission, though your outgoing call still enters the tape.
  - **Rewind & Hint**: Rewind freely to any earlier snapshot, or use the built-in exhaustive DFS hint solver to find a guaranteed winning continuation.
- **Adaptive Chart Director**: Winning a chart unlocks **New adaptive chart**, which counts your hints and rewinds and generates a verified solvable chart matched to one of three solution-density bands:
  - **Expert** (`0` assists): `1–9` winning paths
  - **Standard** (`1–2` assists): `10–27` winning paths
  - **Recovery** (`3+` assists): `28+` winning paths

---

## Curated Charts & State-Space Verification

All $3^8 = 6,561$ possible 8-call charts were exhaustively enumerated in `kit/source/bench.js`:

| Mode | Solvable (≤1 Jam) | Solvable (0 Jams) | Greedy Policy Wins | Exact Random-Policy Mean |
|---|---:|---:|---:|---:|
| **`splice`** (actual game) | **5,499** (83.81%) | **2,439** (37.17%) | **3,024** (46.09%) | **9.22%** |
| **`replay`** (control) | 6,561 (100%) | 6,561 (100%) | 2,304 (35.12%) | 35.12% |
| **`off`** (no enemy) | 6,561 (100%) | 6,561 (100%) | 6,561 (100%) | 100% |

| Curated Rescue | Chart Code | Winning Routes / 256 | Sample Solution (`!` = Jam) |
|---|---|---:|---|
| **01 · First Light** | `20120120` | 28 | `01!012011` |
| **02 · Undertow** | `20100102` | 12 | `12211!210` |
| **03 · Black Tide** | `20112102` | 4 | `0202!0210` |

---

## Repository Structure

```text
.
├── README.md                              # Project overview & quick start
├── ANALYSIS.md                            # Deep technical breakdown of game mechanics & all files
├── BUILD_PLAN.md                          # Phased 104-hour engineering & release plan
└── documentation/
    ├── Mouth-of-the-Flood.html            # Compiled standalone offline browser prototype (5.05 MB)
    ├── Flood-Developer-Kit.zip            # Source code, audio/art assets, tests, 18 SVG diagrams, CSV/JSON datasets
    ├── Flood-Research.docx                # 18-section research, GDD, architecture, risk & submission report
    └── Flood-Research.pdf                 # PDF export of the research & design report
```

---

## Reproducing Builds, Tests & Research Scores

Extract [`documentation/Flood-Developer-Kit.zip`](documentation/Flood-Developer-Kit.zip) and run from the extracted `kit/` directory:

```bash
# 1. Rebuild the standalone HTML from kit/source/
cd kit/source
python build.py

# 2. Run Node.js logic, benchmark & regression checks
node verify.js    # 300 seeded adaptive checks + core rule assertions
node bench.js     # Exhaustive 6,561-chart comparison (splice vs replay vs off)
node check.js     # Winning path enumeration for curated/candidate charts
node select.js    # Filtered chart candidate pool

# 3. Run Playwright browser E2E smoke test (requires Playwright + Chromium)
# Note: test.py writes a screenshot to /tmp/game.png (update path on Windows)
python test.py

# 4. Reproduce the 30-concept scoring matrix & research CSVs (from kit/)
cd ..
python rank.py
```

---

## AI Disclosure & Provenance

- **Runtime AI (`$0` inference cost)**: No runtime language model, neural network, or cloud API is used. Runtime intelligence consists of classical deterministic game AI: the exact 3-call splice adversary, an exhaustive DFS counterfactual hint solver, and a rejection-sampled adaptive chart director.
- **Production Assistance**: Research, design, implementation, tests, documentation, and concept scoring were assisted by ChatGPT / Codex.
- **Artwork**: Key art (`1536×1024`) was generated with OpenAI image generation.
- **Audio**: Current prototype voice lines (`0.wav`–`8.wav`) are temporary local **Flite CMU US SLT** TTS clips (`Flite-Notice.txt` included in the developer kit). No real player speech is recorded, and no ElevenLabs audio is included in this build.

---

## Project Status

- **Completed**: Playable single-file prototype, deterministic engine, exhaustive 6,561-chart verification, 300-run seeded adaptive test suite, Linux headless Chromium smoke tests, competitive research pack, and full build plan ([`BUILD_PLAN.md`](BUILD_PLAN.md)).
- **In Progress / Open**: Unpacking source into modular `src/` layout, animated delta wakes & visual source-to-syllable connectors, licensed final voice production, human playtesting (`Playtest.csv`), cross-browser QA, public static hosting, and open-source license selection.
