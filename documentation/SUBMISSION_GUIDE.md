# Mouth of the Flood — Hackathon Submission, Trailer & Deck Guide

## 1. Event Gates & Deadlines
- **Event**: Ultimate AI Game Hackathon (Starfield Labs)
- **Hard Close**: 31 January 2027, 23:59 Warsaw time (`1 February 2027, 03:59 PKT`)
- **Internal Target Submission**: **29 January 2027, 18:00 PKT**
- **Eligibility**: Free online entry, worldwide, age 18+, team of 1–6, original game built for the event, playable at no charge without API keys or login.

---

## 2. Listing Copy (Draft)

### Title (≤ 80 characters)
`Mouth of the Flood`

### Short Description (≤ 280 characters)
> Guide two boats through a flooded delta. Every order gives the water words it can steal. Hear a counterfeit, trace its source and change the call that made it possible. Eight crossings. One jammer.

### Long Description (100+ words)
> At Station 08 you have eight radio calls to guide two rescue boats through rising water. Each time you give a safe direction, the flood stores the recording. When it can take a waiting boat’s name from one call and a dangerous route from another, it issues a counterfeit command. You can hear that command before you commit. Change course, spend your single jammer, or rewind the moment you gave the flood the wrong word.
>
> The game keeps a three-call memory and labels both sources of each forgery. A local search checks every possible continuation when you ask for help. After a win, the number of hints and rewinds you used determines how many winning routes the next generated puzzle should offer. All speech is captioned. No microphone, account or external AI service is required to play.

---

## 3. Trailer Shot List (Target: ≤ 2:30, MP4 < 300 MB + Public YouTube Link)

| Timestamp | Visual & Audio Beat |
|---|---|
| **0:00–0:12** | Play `"Noor, Bell."` Then `"Pip, Mill."` Cut the visual on the slowed counterfeit `"Noor, Mill."` Voiceover / title card: *"I never sent that."* |
| **0:12–0:35** | Highlight the two numbered source calls (`#1`, `#2`) and Noor's submerged `Mill`. Transmit without jamming and show Noor lost to the fake. |
| **0:35–1:05** | Click **Rewind**, select **Jetty**, and show why the counterfeit disappears immediately. Skip menu montages. |
| **1:05–1:45** | Let an earlier word return in the 3-call window, spend the single **Jam + send** fuse, and dock both Noor and Pip safely. |
| **1:45–2:20** | Compare two distinct winning sequences from the same seed (`01!012011` vs `0200!2011`), then trigger **New adaptive chart** showing its verified solution band. |
| **2:20–2:30** | End card: Live demo URL, repository link, AI tool disclosure, and team credits. |

---

## 4. Ten-Slide Pitch Deck Sequence (Export Single PDF < 50 MB)

1. **Title & Impossible Call**: `"Noor, Bell"` + `"Pip, Mill"` → `"Noor, Mill"`.
2. **Who Needs Rescue**: Station 08, Noor & Pip, 8 crossings.
3. **Chart & Controls**: Tide rail, binary choices, preview box, jammer, rewind.
4. **The Two Source Fragments**: 3-call sliding tape window & source indices (`#n`, `#m`).
5. **Counterfactual Change**: Switching one route or rewinding to change inherited tape.
6. **Earlier Games & Distinction**: Position against *Unspoken*, *False Positive*, *MIMESIS*, *Signal Feed*.
7. **Search & Director**: Exhaustive 6,561-chart proof, DFS hint solver, 3 adaptive bands.
8. **Voice Production**: Exact-clip reuse at `0.79×`, caption parity, rights & workflow.
9. **Tests & Open Limits**: Node/Playwright pass evidence + playtest results and honest limits.
10. **Play Link, Repository & Team**: Public URL, GitHub repo, licenses, and credits.

---

## 5. Anticipated Judge Q&A

- **Why AI?** Bounded search guarantees every generated chart is solvable, counts exact winning paths for adaptive difficulty, and computes guaranteed recovery hints.
- **Why no runtime LLM?** A hallucinated coordinate breaks a strict deduction puzzle; deterministic rules keep every counterfeit auditable down to its two exact source calls.
- **What happens offline?** The single-file backup HTML embeds every art, audio, and script asset with zero network calls.
- **Why this game?** The same phrase that saves one boat can sink the other, and players hear the exact mechanism in two transmissions.

---

## 6. Pre-Submission Checklist

- [ ] Public playable URL tested in a signed-out incognito browser (no API keys or login).
- [ ] Local single-file HTML backup preserved.
- [ ] GitHub repository clean-clone tested with final `README.md` and license file.
- [ ] Cover image meets live form requirements.
- [ ] YouTube video link public and verified; local MP4 `< 300 MB` archived.
- [ ] 10-slide PDF `< 50 MB` verified.
- [ ] Sponsor integration claimed **only if** final voice clips were genuinely produced with ElevenLabs on an eligible licensed plan and documented.
- [ ] Submission receipt saved before **29 January 2027, 18:00 PKT**.
