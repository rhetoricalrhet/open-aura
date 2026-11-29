# Open Aura: the ambitious plan (v1, revised after review)

*Written 29 November 2026 by an AI research assistant for the Open Aura Project, and revised the same day after an independent adversarial review. This is a research plan, not medical advice. Anything that touches treatment, devices or diagnosis is marked **[For researchers and clinicians to evaluate]**. No human specialist has reviewed it.*

Companion files: [`hypotheses-v1.md`](hypotheses-v1.md) covers what's unknown about the biology. [`opportunities-v1.md`](opportunities-v1.md) covers where people are being let down today.

Labels: **[Established]** means well supported. **[Evidence]** means at least one study found in this search, with limits noted. **[Speculation]** means our own reasoning, untested. **(unverified)** means it came from a search snippet or the reviewer and wasn't checked at the source.

---

## 0. What changed after review

An independent reviewer (an AI subagent that saw only this file) tried to break the first draft. Its main corrections were checked and adopted:

1. **The novelty claim was too strong.** Converting aura reports into paths across the cortex was already done in 2009 (Dahlem & Hadjikhani, "reverse retinotopic mapping"), and phone aura apps exist. What may be new is narrower: **repeated, standardised tap-based field testing on a phone during aura, pooled across many people.** We now call it "scaling and standardising", never "first". See section 2.
2. **The primary goal is now a validated aura outcome measure.** Cortical paths become an exploratory extra. A phone only covers the central visual field, and anatomy-based cortical maps are only validated near the centre of vision.
3. **"Tracing the edge works for both" was wrong.** Zigzags (positive) and blind spots (negative) can separate, so they must be logged separately.
4. **Prediction literature updated to 2024–2026**; it previously cited only a 2018 trial.
5. **Regulation and data protection section added** (section 6). A tool that interprets results for a doctor can count as a medical device.
6. **Move 6 (drug targets) cut to one line**, and Move 7 (AI telling aura from stroke) parked. Only a "red flags: get urgent care" message stays.
7. **Checked and kept:** the FDA summary for the Cerena device does say it "has not been shown to be effective when treating during the aura phase." The reviewer had doubted this claim; it is verified in the decision summary.

---

## 1. Starting from first principles

**The question:** if very capable AI did the thinking, what would actually stop us from solving migraine aura?

A very capable AI removes most of the cost of reading, designing, coding and analysing. What's left is what intelligence alone can't produce:

1. **Measurements from real human brains during real auras.** These are rare. The first intracranial recording of a human aura was a single case in 2025 (McLeod et al., *Headache* 2025).
2. **Experiments.** Biology has to be tested, not deduced.
3. **Permission and trust.** Ethics approval, data access, regulators, clinicians and participants.
4. **Human timescales.** Trials and approvals take years.

**So the plan is built around opening those bottlenecks, with AI doing everything else.**

| Level | Goal | Missing data |
|---|---|---|
| Explain | Why the wave starts today, here, in this person | The wave's path and timing in many humans |
| Predict | Hours or days of warning | Continuous body signals linked to accurately timed auras |
| Stop | Abort or prevent a wave | Validated aura outcome measures; closed-loop trials |
| Raise the threshold | Lower lifetime susceptibility | A causal understanding of why the threshold is low |

---

## 2. Novelty check: phone-based field testing during aura

**Idea.** During an aura, the phone runs a short test every few minutes. The person fixes their gaze on a central dot and taps the edge of the zigzag and, separately, the edge of the blind spot. That gives a timed, standardised record of where the disturbance is and how it moves.

**Prior work:**

| Prior work | What it did | How the idea differs |
|---|---|---|
| Lashley 1941 | Mapped and timed his own aura by hand | One person, pencil and paper |
| Wilkinson and colleagues, 1990s (reviewed in *Vision* 2021) | Trained 6 people to map auras in real time; found recall unreliable | Small, manual |
| Hadjikhani et al., PNAS 2001 | fMRI during aura in 3 patients; the spreading signal began in visual area V3A, not V1 | Scanner, few attacks |
| **Dahlem & Hadjikhani, PLoS ONE 2009** | **Mapped aura percepts onto the cortex ("reverse retinotopic mapping")** using Lashley's drawings and one person's precise field recordings with fMRI maps. Concluded the human wave is a small, short-lived "particle-like" segment covering about 1.7% of one hemisphere, in weakly susceptible cortex | **Already did the percept-to-cortex step**, in very few people |
| Hansen et al., *Brain* 2013 | One person drew their aura every minute in over 1,000 attacks over 18 years | One person, drawings |
| Case report, *Front Med* 2022 | Clinic perimetry during an episode caught a temporary half-field defect | One patient, clinic machine |
| NTNU / St. Olavs "Migraine Aura" app | Asks users to describe symptoms "every 1-2 minutes"; anonymous research database. The listing mentions "stimulus images" but no field test | Seems to use text and choices; **check inside the app before assuming** |
| AuraLog (iOS app) | Logs aura progression with photo simulations (from the reviewer, **unverified**) | Logging, not field testing |
| Gazerani, Petrušić & DosSantos, *Front Neurol* 2026 | Perspective proposing event-triggered digital symptom mapping plus wearables during aura | Proposal only; no perimetry |

**Verdict.** The concept is not new: aura percepts have been mapped onto the cortex before, and aura apps exist. **What we found no published example of** is repeated, standardised, fixation-anchored tap testing on a phone during aura, collected from many people in a shared format. [Speculation] That narrower step is still valuable. Dahlem & Hadjikhani's model rests on very few people, so testing it needs many people's data. Before any public claim: (1) open the NTNU app and check what its "stimulus images" do; (2) ask a specialist or librarian to search conference abstracts.

**Scientific limits** (from the review):
- **Field of view.** A phone at 30–40 cm covers only about ±15–20° to each side. Zigzags often travel out to 30–60°, so much of the path goes off-screen. The design has to accept that it records the central part plus the person's own report of the rest.
- **Cortical maps from anatomy** are validated only near the centre of vision (about 8–12°). The error also gets largest right at the centre, where cortical magnification is steepest. Any cortical path is therefore exploratory and limited to the central field.
- **Which brain area.** Hadjikhani 2001 found the spreading signal began in V3A. Mapping onto a V1 template may describe the wrong area.
- **The percept is not the wave.** Zigzags and blind spots can separate, and some waves produce no percept at all. The wave's speed matches the percept (about 3 mm/min), but its shape and size may not. Log positive and negative edges separately.
- **Fixation.** Steady gaze over many minutes during aura is hard, and a front camera can't check gaze to about 1°. Expect noise.
- **Can people do it?** Nobody has shown people can respond every 1–2 minutes during aura. Expect dropout as the aura goes on, and design for a few taps, not a full test.
- **One eye or both.** Aura normally affects the same side of both eyes, but a problem in one eye can mean an eye or circulation issue. A quick check covering each eye once per attack can flag that for medical attention. **[For researchers and clinicians to evaluate]**

---

## 3. The moves

### Move 1: An aura capture engine, aiming at a validated aura outcome measure
- **What:** One-tap start at aura onset. Quick fixation-anchored taps for the zigzag edge and the blind-spot edge, short symptom prompts, headache timing and side, and context (sleep, cycle, illness). Raw data the person can show a doctor, **with no automated interpretation** (see section 6).
- **Build on what exists:** the Visual Aura Rating Scale (VARS), a 5-item diagnostic screen where a score of 5 or more identified aura with 96% sensitivity and 98% specificity in derivation. It's for diagnosis, not tracking change, but it's a validated starting point. Also the 2010 *Cephalalgia* recommendations on aura trial methodology, with sample case report forms (from the reviewer; **unverified** at source). And match the NTNU app's format if possible.
- **Validation:** test–retest reliability, agreement with hand drawings, and, where a partner can arrange it, agreement with clinic perimetry.
- **Unlocks:** an aura outcome measure for trials (v1, H19); data for v1 hypotheses H8, H10 and H17; and an exploratory test of Dahlem & Hadjikhani's wave-segment model across many people.

### Move 2: Personal cortical models (exploratory)
- **What:** Use one MRI to estimate a person's visual-cortex map, then fit wave simulations to their recorded central-field auras.
- **Evidence:** [Evidence] Benson et al. 2012 and 2014 predicted the V1 map from anatomy, with accuracy comparable to 10–25 minutes of functional mapping centrally. Error rises sharply beyond about 8°. A deep-learning tool (deepRetinotopy) exists as a 2026 preprint.
- **Honest limits:** the start site and the tissue's susceptibility are unknown, and the data are sparse, noisy and biased to the centre. Expect the model to be poorly constrained, meaning many settings fit the data equally well. Treat this as hypothesis-generating. Re-using clinical MRI scans needs its own consent and governance.

### Move 3: Prediction from everyday signals
- **What:** Link wearable data to accurately timed auras and test early-warning signals (v1, H2).
- **Evidence [Evidence, updated]:**
  - Stubberud et al., *J Headache Pain* 2026: machine-learning forecasts of headache from wearable heart rate, heart rate variability and skin temperature plus app data. An AUC of about 0.84 for next-day forecasts comes from a secondary post (**unverified**). The most important features included recent headache history, not just body signals.
  - A small 2024 study (n=10) found differences on nights before migraine, but limited prediction performance.
  - Earlier personal models reached over 84% balanced accuracy in some individuals, but cross-person models performed below 50%.
  - More studies are under way, including NCT05755945 and a 2025 nocturnal-wearable preprint.
- **What this means:** forecasting looks possible for some people, works best when personalised, and **nothing yet is aura-specific**. A pilot of 100 auras is too small for firm prediction models. Treat early analyses as feasibility only.

### Move 4: Warning plus response (closed loop) [For researchers and clinicians to evaluate]
- **What:** If prediction works, test whether acting on a warning helps, using approaches clinicians choose.
- **Evidence:** [Established] The Cerena single-pulse TMS device received FDA de novo authorisation in 2013 (DEN130022) for pain in migraine with aura. The FDA summary reports 37.7% vs 16.7% pain-free at 2 hours in a post-hoc analysis of 113 of 201 enrolled patients, and 34.0% vs 10.0% at 24 hours. It states the device "has not been shown to be effective when treating during the aura phase." The published trial (Lipton et al., *Lancet Neurol* 2010) used a different analysis population: 39% (32/82) vs 22% (18/82) pain-free at 2 hours, treated during aura (verified at the abstract in the Journey accuracy review, 29 November 2026).
- **Why it matters:** treatment timing relative to the aura is poorly understood. Accurate timing data is exactly what Move 1 provides.

### Move 5: Mine existing large datasets
- **What:** Run the stroke, hormone and gene questions (v1 H5, H6, H14–16) on existing data.
- **Evidence:** UK Biobank aura status is self-reported, and its aura case count in the migraine GWAS is small, about 1,333 (snippet, **unverified**). An All of Us analysis linked migraine with aura to stroke (OR 1.33, snippet, **unverified**) using diagnosis codes, which often misclassify aura.
- **Needs:** an accredited researcher and institution to apply for access.

### Move 6: Raising the threshold
Long-term. Once Moves 1–5 show why the threshold is low in different people, search for targets. Current lab models of human brain tissue have no proven ability to model the CSD threshold, so this is not planned now. [For researchers and clinicians to evaluate]

### Move 7 (parked): Reach everyone
AI that tells aura from stroke would be a high-risk medical device and needs formal clinical development. For now the project only shows a clear **"red flags: get urgent care"** message: first-ever episode, sudden onset, weakness or speech trouble, symptoms in one eye only, onset after 50, or anything unusual.

---

## 4. Order and dependencies

```
Partner (NTNU team or headache centre) ─┐
                                        ├──> Move 1 (capture engine → aura outcome measure)
                                        │        ├──> Move 3 (prediction) ──> Move 4 (closed loop)
                                        │        └──> Move 2 (personal models, exploratory)
                                        └──> Move 5 (existing datasets)
```

| Phase | Goal | Done when |
|---|---|---|
| 0 | Check inside the NTNU app; contact its team; specialist novelty check | A researcher has replied |
| 1 | Prototype; test on your own auras for usability only | Taps are possible during your auras; dropout understood |
| 2 | Ethics-approved pilot with a partner | 20–50 people, 100+ auras; reliability measured |
| 3 | Validate the outcome measure; exploratory cortical and prediction analyses | Pre-registered results, positive or negative |
| 4 | Scale; dataset studies; trial design | A paper and an open (properly de-identified) dataset |

---

## 5. Who does what

- **AI:** literature monitoring, hypothesis work, app design and code, modelling, analysis, and drafting protocols, consent forms, papers and emails.
- **You:** the trusted human centre. Usability testing on your own auras, approvals, outreach, and the public face of the project. Your own data should be used for building the tool, not as study evidence, because a founder in their own study is a conflict of interest that a partner should manage.
- **Partners:** ethics approval, clinical oversight, data access, scans, trials and credibility.

---

## 6. Regulation, privacy and safety

- **Medical device boundary.** Software that interprets data to support diagnosis can be regulated as a medical device (EU MDR Rule 11, UK MHRA, FDA guidance on clinical decision support). Until a qualified sponsor owns it, the app should record and display raw data only: no automated "this looks like aura" conclusions.
- **Privacy.** The NTNU app was exempt from some approvals because its data are anonymous. Spatial maps linked with wearables, and especially MRI, are not anonymous. They are special-category health data under GDPR, and fall under HIPAA if a US covered entity is involved. Keep data on the device by default, collect the minimum, get explicit consent, and store research data with an institution.
- **Safety.** Never use the app while driving or operating machinery. The app must never delay seeking care. Red-flag symptoms (Move 7) show first, before any test.
- **Scientific honesty.** Pre-register analyses, publish negative results, and don't claim "first".

---

## 7. Sources

Found by web search on 29 November 2026. Verified at the level of abstract, listing or decision summary unless marked **(unverified)**.

**Aura mapping and novelty**
- Dahlem MA, Hadjikhani N, "Migraine Aura: Retracting Particle-Like Waves in Weakly Susceptible Cortex", *PLoS ONE* 2009;4(4):e5007, doi:10.1371/journal.pone.0005007: https://pmc.ncbi.nlm.nih.gov/articles/PMC2659426 (read via a fetch agent; first part verbatim)
- Hadjikhani N et al., PNAS 2001: https://pmc.ncbi.nlm.nih.gov/articles/PMC31895/ (V3A onset confirmed by a separate fact-check in the Journey accuracy review, 29 November 2026)
- Wilkinson F, "Aura Mapping", *Vision* 2021: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8628888/
- Hansen JM et al., *Brain* 2013;136:3589–95: https://pubmed.ncbi.nlm.nih.gov/24264937/
- Lashley 1941, described in secondary sources: https://hekint.org/2021/10/01/the-migraine-aura-and-royal-astronomers/
- Case report, perimetry during a migraine episode, *Front Med* 2022: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9649920/
- Gazerani P, Petrušić I, DosSantos MF, *Front Neurol* 2026;17:1967778: https://pmc.ncbi.nlm.nih.gov/articles/PMC13736842
- NTNU / St. Olavs "Migraine Aura" app (listing read in full; app not opened): https://apps.apple.com/app/id1572253748
- AuraLog app (**unverified**): https://apps.apple.com/app/id6744613084
- Dahlem, personalised neuromodulation work (**unverified**): https://centaur.reading.ac.uk/39622
- McLeod et al., *Headache* 2025, doi:10.1111/head.14907, PMID 40055980

**Aura measures**
- Visual Aura Rating Scale (VARS): https://research.regionh.dk/da/publications/the-visual-aura-rating-scale-vars-for-migraine-aura-diagnosis/
- Aura trial methodology recommendations, *Cephalalgia* 2010 (**unverified**): https://pubmed.ncbi.nlm.nih.gov/20713554/

**Cortical maps from anatomy**
- Benson NC et al. 2012: https://pmc.ncbi.nlm.nih.gov/articles/PMC3494819
- Benson NC et al., *PLoS Comput Biol* 2014: https://pmc.ncbi.nlm.nih.gov/articles/PMC3967932
- Benson & Winawer, *eLife* 2018: https://elifesciences.org/articles/40224.pdf
- deepRetinotopy, 2026 preprint: https://elifesciences.org/reviewed-preprints/110784

**Prediction**
- Stubberud et al., *J Headache Pain* 2026: https://pubmed.ncbi.nlm.nih.gov/41913100/ (the AUC figure is **unverified**)
- Kapustynska et al. 2024 (n=10): https://epublications.vu.lt/object/elaba:205027857/205027857.pdf
- Sleep data from wearables for early migraine detection (personal vs cross-person models): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5981434/
- Nocturnal wearable study, 2025 preprint: https://pmc.ncbi.nlm.nih.gov/articles/PMC12687821/
- NCT05755945: https://clinicaltrials.gov/study/NCT05755945
- NCT02910921 (Fitbit, 2018): https://clinicaltrials.gov/study/NCT02910921

**Devices**
- FDA De Novo DEN130022, Cerena TMS (decision summary read in full): https://fda.innolitics.com/device/DEN130022
- Lipton RB et al., *Lancet Neurol* 2010 (figures verified at the abstract in a separate check): https://pubmed.ncbi.nlm.nih.gov/20206581/

**Large datasets**
- All of Us, migraine and stroke, 2025: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12521163/
- Migraine GWAS, UK Biobank aura count: https://pmc.ncbi.nlm.nih.gov/articles/PMC8837554
