# Open Aura

**Live site: https://rhetoricalrhet.github.io/open-aura/**

Migraine aura, from the first shimmer to the headache: an evidence-based guide, an interactive simulator with a real 3D brain, and research notes. Built for learning first, and meant to grow into an open project that patients and researchers can use and improve.

- **Guide** (`migraine-aura.html`): learn the science and keep it, with a guided 3D tour and spaced review.
- **Simulator** (`aura-simulator.html`): watch one aura play out in six scenes, from what you see to where treatments act.
- **Journey Through a Migraine** (`journey.html`, prototype): one aura at its real size for your eyes, then a continuous zoom through seven levels: eyes, visual pathway, brain, cortex surface, tissue, brain lining and pain relay, with treatments shown at every level, a guess before each level, reviewed answers to common questions, and a reduced-motion setting. Uses `aura-field.js` (the aura drawing, copied from the simulator), `aura-micro.js` (the cortex, tissue and lining levels) and `brain3d.js`. Plan: `plans/journey-plan.md`.
- **Research** (`research/`): AI-assisted hypotheses, critiqued.

## Files

| File | What it is |
|---|---|
| `migraine-aura.html` | The study guide: 15 chapters (phases, diagnosis, visual aura, cortical spreading depression, pain, variants, risk, aura vs stroke, treatment, open questions, 2024–26 frontier, confidence map, myths, glossary), a 3D lab with a 15-step guided tour (predict first, then watch), an AI tutor and an AI "explain it back" grader, plus learning tools: per-chapter predict/recall checks, a spaced-repetition daily review, sequence-ordering exercises, a mixed quiz and a personal aura journal. |
| `aura-simulator.html` | An interactive simulation of a typical visual aura. A wave moves at 2–5 mm/min across a flattened model of visual cortex and is mapped into the visual field with Schwartz's log-polar map (Horton & Hoyt 1991 values: k = 17.3 mm, a = 0.75°). Includes the 3D brain, kept in step with the timeline, and an AI tutor. |
| `brain3d.js` | Shared 3D module used by both pages: a see-through real brain (three.js r128) with V1, V2, MT, touch, motor and language areas, a folded/inflated slider, blood-flow and pain-pathway layers (trigeminal nerves in the dura, ganglion, brainstem, thalamus) with a five-step wave-to-headache chain and treatment evidence, a reaction-diffusion "wave physics" mode (FitzHugh–Nagumo on the cortical surface, with Dahlem-style global brake and presets), the visual pathway, and a CSD wave that spreads by geodesic distance. Scenarios: typical visual, visual then tingling (one wave or two), speech, and a silent wave. Shows a symptom timeline, a vision inset and a body map. Also contains the AI tutor, which can drive the model. |
| `brain-fsavg6.js` | Brain data (base64 inside a script, because artifacts serve `.js` but not binary files) for the 3D module: FreeSurfer fsaverage (average of 40 MRI scans) downsampled to ico6 (40,962 vertices per hemisphere), midthickness and inflated surfaces, sulcal depth, histology-based area labels (Fischl 2008, Hinds 2008), and V1 visual-field coordinates. Modified from the original; see `licenses/brain-data-LICENSE.txt`. If it fails to load, `brain3d.js` falls back to a generated brain. |
| `licenses/brain-data-LICENSE.txt` | The FreeSurfer Software License with the required notice and a description of the changes. |
| `research/` | AI-assisted research notes, such as `hypotheses-v1.md`, a critiqued list of testable hypotheses. |

Each page is one HTML file plus the shared `brain3d.js`. Serve the folder (for example `python3 -m http.server`) and open a page in a browser. Fonts and three.js load from public CDNs. The AI features use the claude.ai artifact runtime, so they only appear when a page is viewed as a Claude artifact.

## Hosting the website

`docs/` is a standalone copy of the site that works on any static host, including GitHub Pages. Rebuild it after changing a page:

```bash
python3 tools/build-site.py
```

The script adds the standard page header that Claude artifacts add automatically, points links between pages at the local files, copies the scripts and brain data, and adds `docs/index.html` (from `home.html`). The AI features (tutor, Ask, teach-back grading, read-aloud) need Claude's artifact runtime, so on a plain website they hide themselves and everything else works.

To publish with GitHub Pages: in the repository's Settings → Pages, set the source to the `main` branch and the `/docs` folder. GitHub Pages on a private repository needs a paid GitHub plan; on a free plan the repository must be public.

## Film narration

`audio/film-01.mp3` to `film-09.mp3` are the Journey's film narration, generated with ElevenLabs (voice "Hartley", model eleven_v4) from the captions in `journey.html`. If a clip can't play, the page falls back to the browser's own speech. If you change a caption, regenerate its clip so the words still match.

**Social videos.** `tools/record-film.py` records the film frame by frame in a hidden browser (vertical, 1080×1920, with the narration laid back in), `tools/make-video-cards.py` renders the title and end cards, and `tools/make-social-videos.py` cuts the full film and a teaser into `exports/` (not committed). The videos open with `audio/video/film-01-video.mp3`, because the site's first line promises true size, which a video can't.

## Licence

- **Code:** MIT (`LICENSE`).
- **Written content, illustrations and research notes:** CC BY 4.0 (`LICENSE-CONTENT.md`). Share and adapt freely, with credit to Open Aura.
- **Brain data:** the FreeSurfer Software License (`licenses/brain-data-LICENSE.txt`).

Want to help? See `CONTRIBUTING.md`. Corrections with a source are especially welcome.

## Credits

3D brain data: FreeSurfer fsaverage, © The General Hospital Corporation (MGH), obtained via the MNE-Python fsaverage package, used and modified under the FreeSurfer Software License. This project is not endorsed by MGH. The conversion script is in `tools/fsconvert.py`.

## Notes

- Review progress and journal entries are stored in the browser's localStorage, not in these files.
- For learning only. Not medical advice.
