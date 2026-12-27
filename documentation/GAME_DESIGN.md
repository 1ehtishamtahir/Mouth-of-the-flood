# Mouth of the Flood — Game Design Document

## 1. High-Concept Pitch
- **Title**: Mouth of the Flood *(working title; trademark clearance pending)*
- **Genre**: Radio-horror deduction puzzle
- **Tagline**: *Two boats. One frequency. Something else is listening.*
- **Platform**: Solo desktop and mobile web browser (offline single-HTML and static web build)
- **Session Length**: 3–5 minutes per rescue chart

---

## 2. Setting & Cast
Set at **Station 08** in a fictional South Asian flooded delta during a midnight storm. A damaged radio repeater has begun replaying spliced fragments of the dispatcher's own transmissions.

| Character | Role | Visual Silhouette | Turn Order |
|---|---|---|---|
| **Dispatcher (Player)** | Operator at Station 08 console | First-person console view | Every turn (`#1`–`#8`) |
| **Noor** | Clinic skiff skipper | Angular rain hood | Odd calls (`#1, #3, #5, #7`) |
| **Pip** | Rooftop rescue ferry skipper | Round cap | Even calls (`#2, #4, #6, #8`) |
| **The Flood (Repeater)** | Rule-based acoustic adversary | Backlit 3-slot tape buffer | Evaluates after every call (`#2`–`#7`) |

---

## 3. Core Rules & Player Contract

1. **Eight Crossings**: Noor and Pip alternate moves across 4 crossings each (8 calls total).
2. **Three Route Codes**: **Bell** (`0`), **Mill** (`1`), and **Jetty** (`2`).
3. **Flooded Closures**: Each turn's column on the tide chart marks **1 flooded route** for the active boat. That button is locked, leaving **2 legal safe routes**.
4. **Rolling 3-Call Tape**: Every transmitted order enters a 3-call sliding memory window (including the current transmission).
5. **Two-Source Counterfeit Rule**:
   - The flood steals the **waiting boat's name** from one call on tape and its **next flooded route** from a **different** call on tape.
   - If both sources exist simultaneously in the 3-call window, the flood broadcasts a counterfeit command to the waiting boat.
   - Once Noor completes her 4th crossing on call `#7`, she is docked on dry shoreline and cannot be targeted on call `#8`.
6. **Counterplay**:
   - **Deterministic Preview**: Selecting any route previews both the authentic transmission and any resulting counterfeit (highlighting exact source call numbers `#n` and `#m`) before committing.
   - **Single Jammer (`1 / 1`)**: Suppresses one counterfeit broadcast, but the player's outgoing transmission **still enters the tape**.
   - **Free Rewind**: Restores any earlier snapshot (including jammer state) and increments the assistance counter.
   - **Hint**: Queries the built-in solver for a guaranteed safe next move and increments the assistance counter.

---

## 4. Curated Rescue Charts & Pacing

| Mission | Chart Code | Winning Paths / 256 | Sample Winning Sequence (`!` = Jam) | Design Role |
|---|---|---:|---|---|
| **01 · First Light** | `20120120` | 28 | `01!012011` or `0200!2011` | Teaches the two-call splice on turn 2 (`Bell` → preview `Mill` → counterfeit `Noor, Mill`) |
| **02 · Undertow** | `20100102` | 12 | `12211!210` | Mid-density chart requiring lookahead across the 3-call window |
| **03 · Black Tide** | `20112102` | 4 | `0202!0210` | Tight puzzle where most branches trap the player without jammer discipline |

### Target First-Run Pacing (`First Light`)
- **0–10s**: Read the 8-column closure rail; select `Bell` for Noor and hear `"Noor, Bell."`
- **10–30s**: Transmit; preview `Mill` for Pip and hear `"Pip, Mill"` followed by slowed `"Noor, Mill"` with source badges `#1` and `#2`.
- **30–60s**: Switch to `Jetty` to watch the forgery disappear, or spend the jammer on `Mill`.
- **1–3 min**: Track which call is about to age out of the 3-call window; rewind if trapped.
- **3–5 min**: Dock Noor on call `#7`, bring Pip home on `#8`, and unlock the **Adaptive Chart** button.

---

## 5. Ending Variants
- **Perfect Radio Silence**: Both boats dock with the jammer unused (`fuse === true`).
- **One Fuse Well Spent**: Both boats dock after spending the single jammer (`fuse === false`).
- **Boat Lost**: An unjammed counterfeit sinks the waiting boat (`"You sent me into the flood."`), displaying the exact two source calls (`#n`, `#m`) with a one-click rewind CTA.

---

## 6. Art Direction & UI Tokens

| Token | Hex | Usage |
|---|---|---|
| **Petrol** | `#031617` | Station console background |
| **Amber** | `#FFAE54` | Active turn, selected route, outgoing transmission |
| **Mint** | `#86D5BF` | Safe status, metadata labels, completed crossings |
| **Coral** | `#FF9878` | Counterfeit warning, danger states, stolen word indicators |
| **Parchment** | `#F6EFD6` | Primary body copy and headlines |

- **Typography**: `Georgia` for display titles and narrative headings; `system-ui` for controls/body; `monospace` for tide chart columns, call numbers, and station logs.
- **3D Visual Layer (Three.js)**: Real-time midnight flooded delta rendered in Three.js with animated petrol water waves, submerged rooftops, rotating lighthouse beacon, 3D Bell/Mill/Jetty channel buoys (coral red for flooded closures, mint/amber for safe paths), two 3D lantern-lit rescue skiffs (Noor & Pip) animating across 4 crossings, dry shoreline docking, capsize/sink animation on unjammed counterfeits, jammer shockwave rings, and `prefers-reduced-motion` support.
- **Console HUD Upgrades**: Thin SVG connectors from stolen syllables to tape slots, Noor/Pip side-profile silhouettes, and struck-through jammed transcripts.

---

## 7. Audio Direction
- **Core Principle**: Reuse the **exact same voice clips** for authentic and forged orders so players hear the physical theft of their own words.
- **Counterfeit Signature**: Slow forged clips to `0.79×` playback rate with `preservesPitch = false`.
- **Voice Bank (9 Base Clips)**: `Noor`, `Pip`, `Bell`, `Mill`, `Jetty`, `"I can see the lighthouse."`, `"We made it. Both of us."`, `"Wait. Did you say that twice?"`, `"You sent me into the flood."`
- **Accessibility**: Every spoken event is captioned in text; muting never blocks solvability.

---

## 8. Scope Cut List
**Excluded by design**: multiplayer, user accounts, microphone input, voice cloning, live LLM chat, rigid-body boat physics, open-world free-roam navigation, inventory, leaderboards, and procedural music.
