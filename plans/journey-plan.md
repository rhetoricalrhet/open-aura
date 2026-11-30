# Journey Through a Migraine: plan

Part of Open Aura. Working name: **Journey Through a Migraine** (page title; the project brand stays Open Aura). A new, separate experience: one moment of one aura, seen at every scale, from your own eyes inward. The current simulator and guide stay as they are.

Status: phases 0 and 1 built (prototype published 29 November 2026): calibration, true-size aura, one timeline, and a continuous zoom from your eyes through the visual pathway into the brain, on desktop and phone. Phase 2 built the same day: all seven levels, with the treatment picker shown at every level. Phase 3 built: tap anything at any level to inspect it, a pin that links a spot in your vision to its place on the brain, and Ask (Claude) about what you tapped; plus sources per level and an About panel with the evidence key and review log. Phase 5 (film mode) built early: a narrated 9-scene tour using the browser's own speech, with captions, pause, skip and mute; journey.html#film offers it directly; narration was later recorded with an ElevenLabs voice. Phase 4 built: a guess before each level's explanation (on by default, can be turned off in Settings), with feedback and a score at the end. Also added: 20 reviewed ready-made answers (the Questions button on each level, and under every tap), so visitors outside Claude get answers too, and a Motion setting (reduced: no flicker or pulsing, no camera flights). Next: test with five people.

## 1. What we keep, what we add

| | Keeps working as now | New |
|---|---|---|
| Guide (`migraine-aura.html`) | Yes: chapters, 3D tour, review, quizzes | Gets a "Try the Journey" link once the Journey is good enough |
| Simulator (`aura-simulator.html`) | Yes: six scenes, sticky timeline, treatment map | Gets the same link. It stays the "lab" where you can tweak everything |
| Journey Through a Migraine (`journey.html`) | — | A new page and a new artifact with its own link |

Rule: the Journey may reuse code from the simulator and `brain3d.js`, but no change for the Journey is allowed to break the existing pages. Shared code gets exported, not rewritten. If a shared function has to change, both old pages are retested before publishing.

## 2. The experience in one paragraph

You calibrate once (card on the screen, how far away you sit), then stare at a cross while the aura grows across your screen at its real size for your eyes. Then you zoom in, without cuts, along one path: your eyes, the visual pathway, the brain, the cortex surface, the tissue, the brain's lining, the pain relay. One timeline drives everything: at 18:00 the zigzag in your vision, the wavefront on the brain and the first pain nerve firing are the same moment at different zooms. Each stop starts with a quick prediction. Point at anything and ask "why?" and the tutor answers about that spot at that moment. A narrated film mode plays the whole journey in about 3 minutes.

## 3. The seven levels

Each level is labelled with how much is measured versus drawn, using three tags:
- **Data:** measured in people or from real anatomy.
- **Model:** computed from published numbers.
- **Illustration:** drawn to explain; not recorded in people.

| # | Level | What you see | Tag | Built from |
|---|---|---|---|---|
| 1 | Your eyes | The aura at true angular size around a fixation cross | Model (Horton & Hoyt log map) | Existing simulator field renderer |
| 2 | Visual pathway | Eyes, optic nerves crossing, tracts, LGN, radiations; the affected half of vision travels to the opposite hemisphere | Data (anatomy, schematic) | Existing `buildPath()` in `brain3d.js` |
| 3 | The brain | The wave rolling across the real fsaverage brain | Data (anatomy) + Model (wave) | Existing 3D brain and wave |
| 4 | The cortex surface | Close-up of V1: the wave crossing the cortex's map of line angles makes the zigzags | Illustration, based on orientation maps measured in animals | New |
| 5 | The tissue | Cells firing then falling silent; potassium and glutamate spreading | Illustration, from animal recordings | New |
| 6 | The brain's lining | Irritants seeping up; pain nerves switching on about 15 min later (rats) | Illustration + animal timing | Existing pain layer, new close-up |
| 7 | The pain relay | Trigeminal ganglion, brainstem, thalamus; the headache begins | Data (anatomy, schematic) + Model (timing) | Existing pain pathway |

Treatments appear as an overlay at every level, so you see where each one acts (for example, preventives at level 5, triptans at levels 6–7). This reuses the treatment data and effects already in `brain3d.js`.

## 4. How it works (technical design)

**One scene, one camera, one scale dial.**
- A single three.js scene holds every level. A "zoom" value from 1 to 7 moves the camera along a spline path. Each level's objects fade in and out over a range of the dial, so you never see a cut.
- Level 1 is the existing 2D aura renderer drawn into a canvas, used as a texture on a plane in front of the camera. Zooming out from it, the camera pulls back through the eye and follows the optic pathway into the brain. This is the key transition and the main risk.
- Input: scroll, pinch or drag along a zoom rail on the side of the screen; play and scrub on the timeline at the bottom, as in the simulator.

**One state.**
- A single state object holds time, side, starting point, speed, treatment, zoom level and calibration. Every view reads from it; nothing keeps its own copy. That makes "every view shows the same moment" true by construction, and gives the tutor one thing to read.
- The hash stores the zoom level (for example `#brain`, `#lining`), so each stop can be bookmarked.

**True-scale calibration.**
- Card step: you match an on-screen rectangle to a bank card (85.6 mm wide), which gives pixels per millimetre.
- Distance step: you choose how far you sit (default 50 cm). Pixels per degree = distance × tan(1°) × pixels per mm.
- Stored in the browser only. Without calibration the page uses a reasonable default and says so.
- The view goes full screen when available, but works without it.

**Desktop and phone, both first-class.**
Both are required from phase 1 onward; no phase is done until it works on both.
- *Desktop (landscape, mouse or trackpad):* the scene fills the window; a zoom rail on the right edge; the timeline across the bottom; the tutor and prediction cards slide in from the right without covering the centre of the scene.
- *Phone (portrait, touch):* the scene fills the screen; pinch or a vertical swipe moves through levels; a slim zoom rail on the right edge with the level name; the timeline across the bottom, clear of the home bar; cards come up as a bottom sheet that can be swiped away. Landscape on phones also works, laid out like desktop.
- *True scale on phones:* the card calibration works the same way. The default distance is 30 cm instead of 50 cm, because people hold phones closer. The aura at true size often fills most of a phone screen, which is accurate and part of the point.
- *Touch rules:* tap targets at least 44 px; no hover-only information; pinch zooms the journey, not the page; edge swipes are left to the phone.
- *Performance budget:* a steady 60 frames per second on a recent laptop and an iPhone or Android phone from the last ~4 years, and at least 30 on older ones. Levels load on demand, phones get lighter materials and fewer particles, and rendering pauses when the page is hidden.
- *Testing:* every phase is checked at desktop width, phone portrait and phone landscape, plus one real phone, not only an emulator.

**Reuse.**
- From `brain3d.js`: brain data loading, geodesic waves, scenarios, the visual pathway, the pain pathway, the treatment table and effects, the tutor. Export what the Journey needs on `window.AuraBrain`, without changing what existing pages call.
- From the simulator: the log-map maths and field renderer, moved into a small shared file only if both pages can use it unchanged.

**New pieces.**
- Camera path and fade system.
- Level 4 (orientation-map zigzags): a procedural pinwheel map, where the wave front's crossing of orientation columns draws the zigzag. Labelled as an illustration.
- Level 5 (tissue): a particle and cell scene, labelled as an illustration.
- Prediction checkpoints.
- Ask-by-pointing: a click picks an object or brain region (raycast), and the tutor receives "the learner is pointing at X at minute T" plus the state.
- Narration: the `tts` capability reads a script keyed to zoom and time, with the text on screen.

## 5. Phases

Each phase ends with something you can open and try. Later phases depend on the go decision after phase 1.

### Phase 0: groundwork (small)
- Create `journey.html` with the state object, timeline bar and calibration screen.
- Export the needed pieces from `brain3d.js`. Retest the guide and simulator.
- Done when: the page loads, calibration works on desktop and phone, and the timeline drives a placeholder.

### Phase 1: the two-level prototype (the real test)
- Level 1 at true scale, plus one continuous zoom out through the eye into the 3D brain, on one timeline.
- Done when: the transition is smooth on a laptop and on a real phone (portrait and landscape), and five people try it, at least two of them on a phone.
- **Go or no-go:** does the transition feel like one continuous thing, and do testers explain why the aura stays on one side better than with the current simulator? If not, rethink before building more.

### Phase 2: the full path
- Add levels 2, 4, 5, 6 and 7, and the treatment overlay at each level.
- Done when: you can zoom from vision to headache and back at any minute without a cut, and every level shows its Data / Model / Illustration tag.

### Phase 3: point and ask
- Clicking any object links it across levels (for example, a point in vision lights up on the brain).
- Ask-by-pointing with the tutor.
- Done when: pointing works at every level and the tutor's answers mention the right place and minute.

### Phase 4: predict first
- One prediction checkpoint per level, with feedback after you watch. The guide's existing quiz pattern is reused.
- Done when: every level opens with a prediction and progress is remembered.

### Phase 5: film mode
- A narrated, auto-playing version of about 3 minutes, using the same scene. Pause at any point to explore.
- Done when: it plays start to finish with narration and on-screen text.

### Phase 6: finish
- An independent accuracy review of all new text and every level's tag, as we did for the guide.
- Accessibility (keyboard, screen-reader text for each level), and a final pass on older laptops and older phones against the performance budget.
- Publish as its own artifact and add links from the guide and simulator.

## 6. Safety and accuracy rules

- **Flicker:** the shimmer stays at or below about 3 per second, with a photosensitivity notice before the true-scale view. Reduced-motion settings stop the shimmer entirely.
- **Labels:** every level carries its Data / Model / Illustration tag, and illustrations say what they are based on.
- **Medical framing:** treatment overlays keep the "teaching model, not advice" line, and the red-flag warnings stay one tap away.
- **Sources:** every new claim gets a reference in the notes, checked before publishing.

## 7. How we'll know it worked

- **The five-sentence test:** after 5 minutes, a newcomer explains aura to headache in five sentences, including why it stays on one side and why a triptan during the aura doesn't help. Compare against people who used the current simulator for 5 minutes.
- **The recognition test (for people with aura):** "Did that look like your aura, at the right size and speed?"
- **Retention:** the same questions a week later.
- Keep it small and informal: 5–10 people per round is enough to steer.

## 8. Risks

| Risk | What we'd do |
|---|---|
| The seamless zoom from 2D vision into 3D feels clumsy | It is the phase 1 test. Fallback: a short cinematic transition instead of free zoom |
| Phones can't render all levels smoothly | Performance budget from phase 1; levels load on demand; simpler materials and fewer particles on phones |
| Touch gestures clash (pinch the journey vs zoom the page, swipe vs scroll) | One gesture model decided in phase 1 and tested on real phones |
| Levels 4–5 look authoritative but are illustrations | Strong tags, plain wording, and the accuracy review |
| True-scale calibration is fiddly | Skippable, with a sensible default |
| Scope grows | Each phase is usable on its own; stop after any phase if it's good enough |

## 9. Decisions for you

Decided:
- **Name:** Journey Through a Migraine (part of Open Aura).
- **Devices:** desktop and phone are both required in every phase.

Still open:
1. **Sharing:** private like the guide, or a public link like the simulator?
2. **Narration voice:** the built-in Claude voice for now, or a custom voice later?

## 10. Rough size

- Phase 0: one short session.
- Phase 1: one to two sessions, plus testing with a few people.
- Phases 2–3: the biggest chunk, several sessions.
- Phases 4–6: a few sessions.
