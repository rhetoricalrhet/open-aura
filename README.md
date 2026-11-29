# Migraine Aura Study Guide

A personal, evidence-based guide to migraine aura, built for learning and long-term retention.

## Files

| File | What it is |
|---|---|
| `migraine-aura.html` | The study guide: 15 chapters (phases, diagnosis, visual aura, cortical spreading depression, pain, variants, risk, aura vs stroke, treatment, open questions, 2024–26 frontier, confidence map, myths, glossary), a 3D lab with an 11-step guided tour (predict first, then watch), an AI tutor and an AI "explain it back" grader, plus learning tools: per-chapter predict/recall checks, a spaced-repetition daily review, sequence-ordering exercises, a mixed quiz and a personal aura journal. |
| `aura-simulator.html` | An interactive simulation of a typical visual aura. A wave moves at 2–5 mm/min across a flattened model of visual cortex and is mapped into the visual field with Schwartz's log-polar map (Horton & Hoyt 1991 values: k = 17.3 mm, a = 0.75°). Includes the 3D brain, kept in step with the timeline, and an AI tutor. |
| `brain3d.js` | Shared 3D module used by both pages: a see-through, anatomically schematic brain (three.js r128) with V1 along the calcarine sulcus, touch, motor and language areas, the visual pathway, and a CSD wave that spreads by geodesic distance. Scenarios: typical visual, visual then tingling (one wave or two), speech, and a silent wave. Shows a symptom timeline, a vision inset and a body map. Also contains the AI tutor, which can drive the model. |
| `research/` | AI-assisted research notes, such as `hypotheses-v1.md`, a critiqued list of testable hypotheses. |

Each page is one HTML file plus the shared `brain3d.js`. Serve the folder (for example `python3 -m http.server`) and open a page in a browser. Fonts and three.js load from public CDNs. The AI features use the claude.ai artifact runtime, so they only appear when a page is viewed as a Claude artifact.

## Notes

- Review progress and journal entries are stored in the browser's localStorage, not in these files.
- For learning only. Not medical advice.
