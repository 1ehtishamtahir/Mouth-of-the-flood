# Mouth of the Flood — Playtest & QA Protocol

## 1. Purpose
Automated tests (`verify.js`, `bench.js`, `test.py`) verify mathematical solvability, adaptive bands, and DOM integrity, but cannot measure **comprehension, audio intelligibility, fairness, or replay desire**. This protocol defines the structured human playtest and cross-browser QA gates required before release.

---

## 2. Counterbalanced Study Design

- **Sample Size**: 10–20 consenting participants (mixing puzzle enthusiasts and newcomers). No personal identifying data is published; assign each participant an anonymous ID.
- **Primary Comparison (`splice` vs. `replay`)**:
  - Alternate which condition each participant plays first (AB / BA counterbalancing).
  - Use identical UI, identical rule explanation, and matched chart sets.
  - Hide the experiment condition label from the player.
- **Secondary Comparison (Audio vs. Muted)**:
  - If sample size permits, split initial first-reveal sessions into **sound-on** vs. **muted** groups to measure whether hearing the `0.79×` spliced voice accelerates two-source attribution or increases memorability.
- **Blind First-24h Smoke Test**:
  - Before any major refactor, run 3 blind testers on `Mouth-of-the-Flood.html` with zero verbal coaching. After the first counterfeit preview, ask: *"Which two calls made that order?"*

---

## 3. Go / No-Go Decision Thresholds

| Metric | Target Threshold | Action on Failure |
|---|---|---|
| **Time to first decision** | Median `< 20 seconds` | Preselect `Bell` on turn 1 with a single-line prompt |
| **Explain the forgery** | `≥ 8 / 10` identify both clip sources by call 3 | Draw visual connectors to both tape slots and slow replay further |
| **First rescue completion** | `≥ 7 / 10` finish within 5 minutes (assists allowed) | Widen solution bands and add guided recovery prompt |
| **Voluntary replay** | `≥ 6 / 10` start a second chart without prompting | Revise chart variety and contrast before investing in extra art |
| **Voice intelligibility** | `≥ 4 / 5` distinguish all 5 call words (`Noor`, `Pip`, `Bell`, `Mill`, `Jetty`) | Re-record/re-trim confused phonemes and test on laptop speakers |
| **Runtime reliability** | `0` soft locks; `< 100 ms` input response; `30+ fps` when animating | Strip heavy animations, preload/split media, retest |

---

## 4. Post-Session Interview Prompts
Record whether the player voluntarily started a second chart **before** asking any questions:

1. *"What did the flood steal?"*
2. *"Which order would you change?"*
3. *"Did anything feel unfair?"*
4. *"Which moment would you show someone?"*
5. *"Would you play again?"*

Collect `1–5` Likert ratings for **Enjoyment**, **Clarity**, **Fairness**, and **Surprise**. Report denominators and individual failures transparently.

---

## 5. Telemetry Schema (`Playtest.csv`)
Log every session into `kit/data/Playtest.csv` using the 16-column schema:

```csv
Anonymous ID,Condition,Chart,Sound enabled,Seconds to choose,Identified both sources by turn 3,Finished in 5 min,Rewinds,Hints,Voluntarily started next chart,Enjoyment 1-5,Clarity 1-5,Fairness 1-5,Surprise 1-5,What felt unfair,Memorable moment
```

---

## 6. Cross-Browser & Failure-Mode QA Checklist

- [ ] **Desktop Browsers**: Chrome, Firefox, Safari (latest stable).
- [ ] **Mobile & Touch**: Physical mobile viewport (`360px` width, zero horizontal scroll, large touch targets).
- [ ] **Keyboard & Accessibility**: Tab navigation, visible `:focus-visible` outlines, focus restoration after `draw()`, screen-reader `aria-live="polite"` announcements, `prefers-reduced-motion`.
- [ ] **Audio Resilience**:
  - Rapidly clicking routes cancels previous clips (`serial` counter).
  - `Rewind` and `Restart` immediately stop active audio.
  - Muted play and missing/blocked audio files remain 100% winnable.
- [ ] **Clean Hosting Check**: Full playthrough of the hosted URL in a signed-out incognito browser under throttled network conditions.
