# Mouth of the Flood — Risk Register & Red-Team Assessment

## 1. Project Risk Register

| Risk | Likelihood / Impact | Primary Mitigation | Owner |
|---|---|---|---|
| **Opaque forgery** (players cannot tell why a boat sank) | **High / High** | Highlight both source indices (`#n`, `#m`), draw visual connectors to tape slots, and preview safe alternatives before commit. | UI / Design |
| **Looks like a web form** (flat UI weakens atmosphere) | **High / High** | Add animated lantern wakes across 4 buoys per skiff, tape spool visuals, skipper silhouettes, and `prefers-reduced-motion` fallback. | Art / UI |
| **AI feels shallow** (judges expect an LLM) | **Medium / High** | Demonstrate exhaustive 6,561-chart verification, counterfactual DFS hint search, adaptive solution bands, and transparent production AI usage. | Engineering |
| **Solvable yet dull** (players clear once and stop) | **Medium / High** | Track unprompted second-chart starts in playtesting (`≥ 6/10` threshold) and curate contrasting charts before extra art polish. | Design |
| **Voice unintelligible** (route names confused in spliced playback) | **Medium / High** | Audition all 6 splice pairs on headphones and laptop speakers; require `≥ 4/5` listener word distinction; maintain full text captions. | Audio |
| **Licensing / sponsor claim mismatch** | **Medium / High** | Never ship free-tier ElevenLabs audio; claim sponsor integration only after paid/granted generation is completed and documented. | Producer / Audio |
| **Cross-browser / audio autoplay failure** | **Medium / Medium** | Swallow rejected `play()` promises cleanly, keep full text parity, and test Chrome, Firefox, Safari, and physical mobile before freeze. | QA / Engineering |
| **Schedule overrun** (< 104 solo hours available) | **Medium / High** | Follow strict cut order (drop daily seed → portraits/endings → animated wakes → ElevenLabs) while preserving core 3 charts and tests. | Producer |

---

## 2. Red-Team Sensitivity Analysis (`rank.py` / `Concepts.csv`)

Across 30 candidate pitches evaluated in `Concepts.csv`, **Mouth of the Flood** leads in 5 of 6 weighting scenarios (`87.2` Base) but loses to **Chalk Predator** under heavy gameplay weighting:

| Weight Scenario | Mouth of the Flood | Chalk Predator | Museum of Alibis | Leader |
|---|---:|---:|---:|---|
| **Base** | **87.2** | 83.3 | 80.0 | Mouth of the Flood |
| **Equal (4 criteria)** | **87.5** | 85.0 | 80.0 | Mouth of the Flood |
| **Gameplay-heavy (55%)** | 84.5 | **87.0** | 80.0 | Chalk Predator |
| **AI-heavy (55%)** | **88.5** | 87.0 | 80.0 | Mouth of the Flood |
| **Execution-heavy (55%)** | **88.5** | 83.0 | 80.0 | Mouth of the Flood |

**Key Red-Team Objections**:
- *Immediate kinetic appeal*: Chalk Predator's ambush loop is immediately tactile; Mouth of the Flood must make the two-call splice recognition equally immediate.
- *Muted playability paradox*: Because the puzzle works muted, audio must prove it speeds up attribution or deepens emotional impact during playtesting.
- *Scoring bias*: A 1-point cut to both Play and AI removes 4.0 points, erasing the 3.9-point lead over Chalk Predator.

---

## 3. Mock Jury Assessment (Current Prototype State)

- **Gameplay**: Core splice dilemma, jammer, and rewind mechanics work cleanly; human replay enjoyment remains untested.
- **AI**: Exact two-source recombination, exhaustive DFS hint solver, and 6,561-chart adaptive director are demonstrable and reproducible; no runtime learning model.
- **Technical Execution**: Automated Node + Linux headless Chromium checks pass with zero page errors; public hosting, final audio quality, and cross-browser QA remain open.
- **Code Quality**: Pure `advance()` state transition supports deterministic testing; UI/engine separation and CI automation are planned in Phase 1 / Phase 5 of `BUILD_PLAN.md`.
