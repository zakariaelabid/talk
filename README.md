# MolecuLA talk: HZDR Science Conference, 9 Dec 2026 (Zakaria Elabid)

One offline file: `index.html`. Open it in Chrome, Edge or Firefox and press **F** for full screen.

## Clicker keys
- Next: → ↓ PgDn Space Enter (or a mouse click). Previous: ← ↑ PgUp Backspace
- B or . : black screen. F / F5: full screen
- N: speaker notes and sources. O: overview. Home/End: first/last slide
- **1–9, 0: jump straight to that slide** (0 = slide 10) — use it to skip the methods block if you are short on time

## Slides (10 slides, 25 clicks, about 9–10 min)
1. Title (name, HZDR/CASUS, title)
2. Chemical space is huge: the word-arrow analogy plays by itself. Click: the molecule-map question
3. **Architecture**: molecule → SELFIES → encoder (attention arcs light up) → μ, σ → z (8 slots × 32) → decoder writing one symbol at a time. Click: headline numbers
4. **Training objective**: the loss in two terms. Left panel: wrong symbols turn right as the reconstruction term is paid. Right panel: without KL the clouds are islands with gaps; with KL they overlap. Click: interpolation validity 1.00
5. **Latent geometry in 3-D**: a rotating cloud. Clicks: colour by cLogP → the direction and its iso-surfaces → a point walking along it
6. Shortcut check: the R² bars grow. Click: string-length effects removed
7. **Probing**: cLogP read with a straight line vs spiro atoms, where a straight line sweeps and never fits. Clicks: the curved read-out → the linear-vs-MLP bars for five descriptors
8. Steering: a playhead traces the traversal curve. Clicks: cLogP → TPSA → HBA → FractionCSP3
9. **One-step optimisation**: ŷ(z+εw) = ŷ(z) + ε‖w‖², so ε* is solved once. Click: one step against dozens of decode-and-measure rounds, plus the caveat
10. Takeaways, next steps, QR code to arXiv:2605.06303

**Timing.** The five methods slides (3, 4, 5, 7, 9) took the talk past the original 5–7 minutes. For a 6-minute version, present 1, 2, 3, 6, 8, 10 and jump with the number keys; for a 10-minute slot, run it straight through.

## Caveats
- Slide 5's cloud and slide 7's two scatter panels are **schematic**: synthetic points with the same qualitative structure, labelled as sketches on the slide. Every number on them is from the preprint.
- Slide 9's left panel (a search that wanders for dozens of rounds) is a schematic of the alternative, not a measured baseline.
- Slide 8's curves were traced from the Fig. 2 image in the preprint, so the live readout is approximate. Replace `tools/traversal.json` with the raw traversal data if you have it.
- The old deck said "reconstruction > 99 %". For the main model, sequence accuracy is 97.8 % and token accuracy is 99.5 %. The talk uses 97.8 %.
- The old deck listed SA-score as increasing steadily. The preprint calls it unstable, so it is left out.

## Rebuild
`python3 -I tools/assets.py <pptx media folder>` → `node build.mjs` → `CHROME=<chromium path> node tests/check.mjs`
Slides live in `src/slides.js` (story) and `src/methods.js` (the five methods slides); shared drawing helpers in `src/lib.js`.
