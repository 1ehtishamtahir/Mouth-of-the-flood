# Mouth of the Flood — Licenses, AI Disclosure & Asset Provenance

## 1. Asset & Tool Provenance Ledger

| Asset / Layer | Origin / Tool | Current Status | Rights & Distribution Notes |
|---|---|---|---|
| **Game Engine & UI Code** (`core.js`, `template.html`, `build.py`, tests) | Authored with ChatGPT / Codex assistance | Included in prototype & kit | Original to this project. **No open-source license selected yet** — choose and add a root `LICENSE` file before public release. |
| **Research, Design & Docs** (`Flood-Research.docx`, CSV/JSON datasets, 18 SVGs) | Authored with ChatGPT / Codex assistance | Included in repository | Public comparator URLs cited in `References.csv`; no third-party assets copied. |
| **Key Art Backdrop** (`exec-0bb16622-aa5c-421b-ae08-1e92a7b632f8.png`, `1536×1024`) | OpenAI image generation | Embedded in `Mouth-of-the-Flood.html` & `Flood-Research.docx` | Keep artwork rights distinct from source code license; verify platform terms before public distribution. |
| **Animated README SVGs** (`assets/banner.svg`, `splice-demo.svg`, `divider.svg`) | Original authored vector graphics | Committed in `assets/` | Original to this repository. |
| **Placeholder Voice Clips** (`0.wav`–`8.wav`, 9 files) | Local **Flite** (`libflite` + `cmu_us_slt`) via `audio.py` | Embedded in prototype HTML | Temporary placeholder speech. Full Debian/CMU attribution notice preserved in `kit/source/Flite-Notice.txt`. |
| **Final Production Voice Clips** | Planned: own recorded voice **or** licensed paid ElevenLabs takes | **Not yet produced** | **Zero ElevenLabs content exists in the current build.** |

---

## 2. AI Usage Disclosure (Runtime vs. Production)

- **Runtime AI**: Classical deterministic algorithms only (`core.js` splice rule, exhaustive DFS hint solver, rejection-sampled adaptive chart director). **No runtime LLM, no neural inference, no cloud API calls, no microphone capture, and no player voice recording.**
- **Production AI**: ChatGPT / Codex assisted research, design, implementation, testing, documentation, and concept scoring; OpenAI image generation produced the initial key art.

---

## 3. ElevenLabs / Voice Licensing Guardrails (If Used for Final Release)

Per the project's documented licensing audit (`intel.csv` / `Flood-Research.docx` Section 13):
1. **Free-tier restriction**: Free-plan ElevenLabs outputs carry noncommercial and attribution conditions. Do **not** ship free-tier clips in the final submission.
2. **Paid/Grant requirement**: Regenerate all final clips on an eligible paid plan (Starter ~$6 / Creator ~$22) or verified sponsor credit grant, and archive plan/receipt proof.
3. **Standalone redistribution**: Verify redistribution rights separately before committing raw voice samples into a public repository; keep `audio.py` (Flite) as a clean reproducible local fallback.
4. **Sponsor claim rule**: Claim ElevenLabs sponsor integration **only after** final voice clips are genuinely produced on ElevenLabs and the workflow is documented in both `README.md` and the trailer.

---

## 4. Pre-Release Compliance Checklist

- [ ] Select and commit an explicit root `LICENSE` file for code (keeping art and voice rights explicitly separated if needed).
- [ ] Verify trademark clearance or finalize title if publishing beyond the hackathon.
- [ ] Confirm zero API keys, credentials, or personal playtest identifiers exist in git history.
- [ ] Keep `Flite-Notice.txt` included for as long as any Flite-generated WAV remains in the repo.
