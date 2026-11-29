# Open Aura Project: AI hypothesis pass, version 1

*Written 28 November 2026. This is a first draft by an AI research assistant, critiqued by a second, independent AI reviewer. No human expert has reviewed it yet. Treat it as a list of ideas worth checking, not as findings.*

> **Not medical advice.** Nothing here is advice about your own care. Wherever an idea touches on treatment, it is flagged **[For researchers and clinicians to evaluate]**.

---

## 1. Summary

The study guide's confidence map (`migraine-aura.html`, the "What science still doesn't know", "Frontier" and "Confidence map" chapters) lists six big open questions. For each one, this pass:

1. checked the recent literature (2023–2026 where it exists),
2. proposed testable hypotheses that draw on more than one field,
3. sent the hypotheses to a separate AI reviewer that had not seen the reasoning behind them. Its only job was to break them,
4. kept, changed or dropped each one, and ranked the survivors.

We started with **19 hypotheses**. The reviewer recommended **dropping 2** and merging 2 into one. It also found that **5 were not new**: they had already been proposed or tested, often by name. Those 5 are kept here as "replicate or extend" ideas, so 16 survive in the table. Being honest about that matters. Much of what looks like a fresh idea to a newcomer has a paper behind it already.

**The three strongest ideas:**

1. **Early-warning signals in wearables (H2).** Before an aura, does your body's data get "wobblier" and "stickier"? In maths terms, do heart-rate variability, skin temperature and sleep show rising variance and autocorrelation? This sign, called "critical slowing down", shows up before tipping points in many complex systems. People have proposed it for migraine, but nobody seems to have tested it on aura with wearable data. It's cheap, it's new, and a patient-run project could collect the data.
2. **Multicentre capture of auras in epilepsy monitoring units (H18).** The first electrode recording of the aura wave in a human brain was published in 2025, in one patient. A shared protocol across epilepsy surgery centres, using amplifiers that can record very slow (DC) signals, is the only route to "ground truth" for several other questions.
3. **Bigger aura, more likely headache? (H8).** If the wave causes the headache by releasing substances that build up, auras covering more of the brain should be followed by headache more often. A structured aura recorder that logs size, duration and timing could test this inside each person. Attacks where headache starts *during* the aura are the pre-agreed result that would count against the idea.

**Side finding:** a few citations in the study guide's Frontier chapter did not check out as written (see section 6). They were not edited here.

---

## 2. How to read this file

Every claim carries one of three labels:

- **[Established]**: measured repeatedly, by more than one method.
- **[Evidence]**: published data, but limited (animals, small samples, one method, or one patient).
- **[Speculation]**: the hypothesis itself, or a reasoning step that no one has directly tested.

**Testability** (1–5): how easy a fair test would be with current tools. 5 means it could start this year.
**Novelty** (1–5): how new the idea is. 1 means it has already been proposed or tested, and we're suggesting a replication or a better test.
**Patient-run?**: whether a patient-led project (structured self-recording, an "aura recorder" tool, trigger or wearable logging) could collect useful data for it.

---

## 3. Ranked survivors

Ranked by testability plus novelty, with ties broken by how much the result would change understanding.

| Rank | ID | Hypothesis (short) | Question | Test. | Nov. | Patient-run? |
|---|---|---|---|---|---|---|
| 1 | H2 | Wearable signals show "critical slowing down" before aura | Q1 Why today? | 4 | 4 | **Yes** (core) |
| 2 | H18 | Multicentre DC-capable recordings of auras in epilepsy units | Q6 Recordings | 3 | 3 | No (researchers) |
| 3 | H8 | Bigger or longer aura → headache more likely and sooner (within-person) | Q3 Aura→pain | 4 | 3 | **Yes** (core) |
| 4 | H19 | Validated aura-specific outcome measure | Q6 / treatment research | 4 | 3 | **Yes** (core) |
| 5 | H6 | The aura-linked HMOX2 variant affects CSD threshold under low oxygen | Q2 Why me? | 3 | 4 | No |
| 6 | H16 | The stroke excess concentrates in people with a right-to-left shunt | Q5 Stroke | 3 | 3 | No |
| 7 | H4 | In shunt-positive people, straining (Valsalva) triggers aura more than matched exertion | Q1 Why today? | 3 | 3 | Partly |
| 8 | H14+15 | Shared genes vs. aura "dose": one study, two competing predictions | Q5 Stroke | 3–4 | 2 | Partly (long-term counts) |
| 9 | H5 | Aura-specific gene signals add prediction beyond a general migraine score | Q2 Why me? | 4 | 2 | No |
| 10 | H1 | Energy-deficit tipping: sleep loss, fasting, exertion and low oxygen add up | Q1 Why today? | 3 | 2 | **Yes** |
| 11 | H3 | Onset sites track neuron density (needs individual brain maps) | Q1 Why visual cortex? | 2 | 3 | Partly (drawings) |
| 12 | H11 | Early-attack perfusion MRI looks for "silent" waves in migraine without aura | Q4 Silent CSD | 2 | 3 | No |
| 13 | H12 | A blood (vesicle) signature of CSD | Q4 Silent CSD | 1 | 5 | No |
| 14 | H17 | Large-sample test of the "narrow wave segment" model from aura drawings | Q6 Recordings | 3 | 1 | **Yes** |
| 15 | H10 | Headache side vs. aura side, recorded prospectively | Q3 Aura→pain | 5 | 1 | **Yes** (cheap) |
| 16 | H9 | Parallel pathways: test by abolishing aura and watching headache | Q3 Aura→pain | 3 | 1 | Partly |

**Dropped:** H7 (lifetime hormone and age gating, as framed) and H13 (home full-band EEG). See section 5.

**What a patient-run project could own outright:** H2, H8, H19, H10, H17 and H1. All six need the same core tool: a **time-stamped aura recorder**. It would capture where the aura is in the visual field, drawn every minute or two, plus its size, its duration, a "cover each eye" check, headache onset and side, prodrome symptoms and medication timing. It would run alongside **passive wearable data** and **trigger and cycle logging**. One well-designed tool serves six hypotheses.

---

## 4. The questions, one by one

### Q1. What starts the wave on a particular day, and why usually in the visual cortex?

**What we know**
- [Established] Aura comes from a wave of spreading depolarization (cortical spreading depression, CSD) that moves at about 3 mm/min. This has been shown by drawings (Lashley 1941), fMRI (Hadjikhani et al. 2001) and, in 2025, an intracranial electrode recording in one patient (McLeod et al. 2025).
- [Evidence] Self-reported triggers rarely reproduce aura in the lab. Exposing 27 people with aura to their own triggers produced aura in only 3. Light alone produced none; exercise did best (Hougaard et al. 2013). A systematic review found no safe, reliable way to provoke aura (Lindblad et al. 2017).
- [Evidence] Low oxygen (hypoxia) provoked definite aura in 3 of 15 people and possible aura in 4 more (Arngrim et al. 2016).
- [Evidence] In mice, low brain glycogen (stored sugar) or 6 hours of sleep loss lowers the CSD threshold. Glucose or lactate reverses this (Kilic et al. 2018). In rats, acute sleep deprivation lowers the threshold but chronic partial sleep loss does not (Negro et al. 2020).
- [Evidence] The hypothalamus changes activity in the 24–48 hours before attacks (Schulte & May 2016, one patient; Schulte et al. 2020, 7 patients, 27 attacks).
- [Evidence] Small wearable studies predict next-day migraine only modestly, and in some people only (EmbracePlus study, 10 people, 2025; biofeedback time-series study, 2026).

#### H2. Critical slowing down before aura (rank 1)
- **Idea [Speculation].** An aura is a "tipping point": the brain flips from its normal state into the CSD state. In many systems that tip (lakes, ecosystems, heart rhythms), the approach shows up as rising variance and rising autocorrelation. The system recovers more slowly from small knocks. If migraine works this way, wearable signals (heart-rate variability, skin temperature, sleep, resting heart rate) should show these changes in the 24–72 hours before an aura, whatever the trigger.
- **Why it's interesting.** It doesn't need anyone to know what the trigger was. It could explain why the same trigger causes aura one day and not the next: what matters is how close the brain already is to the edge.
- **Evidence.** The idea was proposed for migraine by Dahlem and colleagues (Dahlem et al. 2013, *PLoS ONE*; the "dynamical network biomarkers" preprint), and they suggested the prodrome is the early-warning phase. The hypothalamic timing data fit a 48-hour run-up. The reviewer found **no published test on wearable data around aura**.
- **Test.** Each participant wears a consumer device for 6–12 months and records auras with time stamps. Before analysing anything, fix the indicators (rolling variance, lag-1 autocorrelation) and the window lengths. Compare pre-aura windows with matched control windows in the same person, against "surrogate" null data (shuffled versions that keep the signal's basic statistics). Adjust for menstrual cycle phase. Compare attacks with and without aura.
- **Difficulty.** Moderate. The analysis is standard in other fields. The hard part is enough aura events per person, which means long follow-up or many participants.
- **Critique.** These indicators are sensitive to analysis choices (window length, detrending, gaps). Prodrome behaviour, such as sleeping more or moving less, changes autonomic signals for reasons that have nothing to do with tipping. Cycle effects on heart-rate variability and temperature are large. Aura events are few.
- **Verdict: KEEP, with changes.** Pre-register everything, use surrogate-data nulls, adjust for cycle, and include attacks without aura for comparison. **Patient-run: yes, core.**

#### H1. Energy-deficit tipping (rank 10)
- **Idea [Speculation].** Sleep loss, skipped meals, hard exercise and low oxygen are different routes to one thing: low local energy reserve in the cortex. They add together.
- **Evidence.** The mouse glycogen and sleep result (Kilic et al. 2018), aura provoked by hypoxia (Arngrim et al. 2016) and by exercise (Hougaard et al. 2013). Sleep fragmentation predicted migraine 2 days later in a case-crossover study (Bertisch et al. 2020). The reviewer verified that study; this pass did not recheck it.
- **Test.** Within-person case-crossover analysis of logged sleep, meal timing, exertion and altitude, modelling whether the factors add up. Add a "negative control" exposure (something that shouldn't matter) and use exposures timed more than 48 hours before the attack, so prodrome behaviour can't masquerade as a trigger.
- **Difficulty.** Low cost, moderate rigour.
- **Critique.** Prodrome symptoms such as fatigue and food cravings change sleep and eating, so cause and effect can run backwards. The four factors are correlated with each other. The originally proposed "brain scan days before an attack" arm can't be scheduled, because nobody knows when an attack is coming. Lactate seen on a brain scan isn't the same as the glycogen reserve. Case-crossover trigger studies already exist (e.g. Peris et al. 2017). What's new is only the "shared energy deficit" framing.
- **Verdict: KEEP, with changes.** Drop the brain-scan arm, pre-register an additive model, model reverse causation. **Patient-run: yes.** Logging cycle phase here also rescues the testable piece of dropped H7.

#### H4. Microemboli in people with a shunt (rank 7)
- **Idea [Speculation].** In people with a right-to-left shunt (such as a patent foramen ovale, PFO), some auras are triggered by tiny emboli. Straining (the Valsalva manoeuvre: bearing down, lifting heavy things) briefly pushes more blood through the shunt, so it should precede auras more often than equally hard exertion without straining.
- **Evidence.** In mice, small air bubbles or particles injected into the carotid artery reliably triggered CSD without causing a stroke (Nozari et al. 2010) [Evidence, animal]. A PFO is found in about 47% of people with aura vs 17% of controls in one echocardiography study (Schwerzmann et al. 2005), though other studies disagree.
- **Test.** Time-stamped prospective logging of straining vs non-straining exertion before auras, comparing shunt-positive and shunt-negative people, and comparing the two kinds of exertion within shunt-positive people.
- **Critique.** The PREMIUM trial of PFO closure missed its main goal. A post-hoc look at people with mostly aura attacks looked better, but that's a weak kind of evidence. Straining overlaps with exertion. Exertion is common, so it will often precede auras by chance. Shunt grading methods vary. **[For researchers and clinicians to evaluate]:** nothing here implies closing a PFO helps aura.
- **Verdict: KEEP, with changes** (matched-intensity exertion comparison). **Patient-run: partly.** Logging is patient-run; shunt status needs a clinical test.

#### H3. Why the visual cortex: neuron density (rank 11)
- **Idea [Speculation].** Aura usually starts in the back of the brain because that cortex packs the most neurons, with the highest energy demand relative to support from astrocytes (helper cells that buffer potassium and supply energy).
- **Evidence.** V1, the primary visual cortex, is the most neuron-dense area in primates (Collins et al. 2010, verified by the reviewer). A man who drew more than 1,000 of his own auras over 18 years showed most started near the centre of vision, but there were several distinct starting sites (Hansen et al. 2013). The 2001 fMRI study placed the start in V3A, not V1 (Hadjikhani et al. 2001).
- **Critique.** Visual symptoms are simply the most *noticeable*. CSD elsewhere may go unnoticed, which confounds "starts in the visual cortex" with "is noticed when it starts in the visual cortex". Mapping drawings onto a template brain is off by centimetres, because everyone's visual areas differ. The centre of vision takes up a large share of V1 ("cortical magnification"), so central onsets will line up with dense V1 whatever the cause.
- **Verdict: KEEP, with changes.** Use each person's own visual-area map from fMRI, and compare against a null model that accounts for magnification. **Patient-run: partly** (drawings), but the brain scan needs a lab.

### Q2. Why do only about a third of people with migraine get aura, and why does aura come and go?

**What we know**
- [Established] Familial hemiplegic migraine is caused by single genes (CACNA1A, ATP1A2, SCN1A), and mice carrying those mutations tip into CSD more easily.
- [Evidence] The 2022 migraine genome study (102,084 cases) found 123 risk loci. Three variants *seem* specific to migraine with aura, in or near **HMOX2, CACNA1A and MPPED2**. Two seem specific to migraine without aura (Hautakangas et al. 2022). The authors hedge these as "seem specific". A 2023 study added more aura-associated loci, including one near ABO (Bjørnsdóttir et al. 2023, verified by the reviewer).
- [Evidence] Common gene variants overall seem to play a *smaller* role in aura than in migraine without aura (Malik et al. 2015). Yet a general migraine risk score is higher in people with typical aura (Gormley et al. 2018; both verified by the reviewer).
- [Evidence] Female hormones raised CSD susceptibility in hemiplegic-migraine mice, and removing the ovaries abolished the sex difference (Eikermann-Haerter et al. 2009).

#### H6. HMOX2 and oxygen sensing (rank 5)
- **Idea [Speculation].** HMOX2 makes heme oxygenase-2, an enzyme that produces carbon monoxide (CO) in the brain and blood vessels and has been proposed as an oxygen sensor. Maybe the aura-linked variant changes how cortex or vessels respond to mild low oxygen, lowering the CSD threshold when oxygen dips. That would tie the gene finding to the hypoxia provocation result (Arngrim et al. 2016).
- **Evidence.** Indirect only. This pass found **no published work linking HMOX2 to CSD or aura**. The connection is our inference.
- **Critique.** HMOX2's oxygen-sensor role is disputed. Mice lacking the gene kept normal oxygen sensing in the carotid body (Ortega-Sáenz et al. 2006, verified by the reviewer). Breathing CO caused headache but not migraine attacks in people with migraine without aura (Ghanizada et al. 2018, verified by the reviewer). Most importantly, nobody has shown the variant acts *through* HMOX2: the gene nearest a genetic signal isn't always the one it affects. A human genotype-by-hypoxia study would need a large sample.
- **Verdict: KEEP, with changes.** Step 1 is computational and cheap: "colocalisation" and eQTL analysis, which checks whether the aura variant changes HMOX2 activity in brain or vessel tissue, using public datasets. Only if that holds, step 2: CSD threshold under low oxygen in Hmox2-knockout mice. **Patient-run: no.**

#### H5. Aura-specific gene signals add prediction (rank 9)
- **Original idea:** aura is "mainly set by" aura-specific common variants. **The reviewer showed this is too strong:** Malik 2015 and Gormley 2018 contradict it, and three to seven loci explain very little.
- **Reframed [Speculation]:** aura-specific signals add predictive value *on top of* a general migraine risk score.
- **Test.** In a biobank with carefully recorded aura subtype (Nordic cohorts that took part in the 2022 study), test whether adding aura-specific variants improves prediction, in people who weren't used for discovery.
- **Critique.** Biobank aura labels are noisy (self-report, diagnostic codes). Aura frequency is rarely recorded. Risk scores travel poorly across ancestries. Small loci suffer the "winner's curse": their effects look bigger in the study that found them.
- **Verdict: KEEP, reframed.** **Patient-run: no**, though a project with well-recorded aura phenotypes would make future gene studies better.

### Q3. Does the aura cause the headache?

**What we know**
- [Evidence, animal] CSD opens pannexin-1 channels and sets off an inflammatory cascade that activates the meningeal pain nerves about 15–20 minutes later (Karatas et al. 2013; Zhang et al. 2010). A 2025 mouse study traced pro- and anti-inflammatory signalling from neurons through astrocytes, with a possible route to the meninges (Kaya et al. 2025). A 2024 mouse study found fluid draining from visual cortex towards the trigeminal ganglion, with protein concentrations in the CSF more than doubling after CSD (University of Rochester report).
- [Evidence, human] Timing is messy. Headache started during the aura in about 30% of diary-recorded auras (Viana et al. 2014 abstract). It was already present during the aura in 73% of provoked attacks (Hansen et al. 2012, verified by the reviewer). Most patients had *different* aura–headache sequences across three attacks (Viana et al. 2017). One person had more than 1,000 auras with no headache at all (Hansen et al. 2013).
- [Evidence] Levcromakalim caused migraine headache, but not aura, in people who normally have aura without headache (2024 crossover study, 8 people). So their headache machinery works; the aura just doesn't switch it on.
- [Evidence] Leading researchers call the link "mysterious" and full of conflicting data (Hougaard, Ayata, Brennan, van den Maagdenberg & Ashina 2025).

#### H8. Bigger or longer aura, more likely headache (rank 3)
- **Idea [Speculation].** If headache follows when CSD-released substances build up enough to reach the meninges, then *within one person*, auras covering more cortex should be followed by headache more often, and sooner.
- **Test.** The aura recorder logs aura extent (how much of the visual field is drawn, minute by minute, converted roughly to cortical area), duration, and headache onset time. Analyse within each person. **Pre-specified falsifier:** a high share of attacks where headache begins during the aura's first minutes counts against a simple build-up model.
- **Critique.** Hansen 2012's 73% "headache during aura" figure already strains the idea. Size estimates are subjective. Early medication cuts headache short, so medication timing must be logged. Between-person differences swamp everything, so it has to be within-person.
- **Verdict: KEEP, with changes.** **Patient-run: yes, core.** Few labs have dense, time-stamped, within-person aura data. A patient project could.

#### H10. Headache side vs aura side (rank 15)
- **Idea.** If the wave drives the pain, headache should be on the same side as the hemisphere producing the aura, which is the opposite side to the visual-field aura.
- **Evidence.** Already studied. In the REFORM study, aura was on the opposite side of vision to the headache in 29.8% of cases and the same side in 8.4%. The rest were both-sided or not lateralised (2024, verified by the reviewer). That weakly supports the idea among one-sided cases. Retrospective reports of aura side and headache side are known to be unreliable (Viana et al. 2017).
- **Critique.** Most migraine headache is both-sided or switches sides. People confuse "one eye" with "one half of vision". **Novelty 1.**
- **Verdict: KEEP as a cheap replication.** Use prospective, time-stamped "cover each eye" prompts, and pre-specify how both-sided headaches are counted. **Patient-run: yes.**

#### H9. Parallel pathways (rank 16)
- **Idea.** Aura and headache are parallel outputs of an earlier hypothalamus/brainstem event.
- **Critique.** Not new: hypothalamic activation in the premonitory phase (Maniyar et al. 2014, verified by the reviewer), daily scanning (Schulte & May 2016), and reviews by Goadsby and colleagues. Diaries can't tell "parallel" from "serial with a silent early wave", because variable timing fits both.
- **Verdict: KEEP, recast.** It needs a discriminating prediction: if a treatment abolishes aura, does headache frequency stay the same? Tonabersat reportedly cut aura attacks but not attacks without aura (Hauge et al. 2009), which fits. That's one small trial. **[For researchers and clinicians to evaluate.]** **Patient-run: partly** (prodrome timing).

### Q4. Do people without aura have "silent" CSD?

**What we know**
- [Evidence] No robust human evidence either way. Perfusion MRI (arterial spin labelling, ASL) during attacks without aura in 13 women found no blood-flow change, but scans came late, about 16 hours in (Gil-Gouveia et al. 2017, verified by the reviewer). A 2025 vein-imaging study found no CSD-type signal in migraine without aura, but scans came at a median of 72 hours. A single PET case from 1994 showed spreading posterior low blood flow (Woods et al., not verified in this pass).
- [Evidence, animal] Neuron-derived vesicles from mouse cortex change their protein cargo after CSD (Bahçekapılı et al. 2025).

#### H11. Early-attack perfusion MRI (rank 12)
- **Idea [Speculation].** Silent CSD should leave a slowly moving low-flow zone, about 20–30% lower, that early perfusion MRI could catch.
- **Critique.** Getting people into a scanner within about an hour of onset is very hard. The expected drop is near the limit of ASL detection. Triptans affect blood vessels. Drugs used to provoke attacks change blood flow themselves.
- **Verdict: KEEP, with changes.** Use multi-delay ASL, baseline scans in advance, and serial scanning during the prodrome. **Patient-run: no.**

#### H12. A blood signature of CSD (rank 13)
- **Idea [Speculation].** Find a vesicle signature of CSD in people during aura, then look for it in attacks without aura.
- **Critique.** Brain-derived vesicles are rare in blood, and current methods can't prove they came from neurons. Pain, stress, nausea and drugs change blood vesicles too. An "aura" signature might really be a stress signature.
- **Verdict: KEEP as long-term, two-stage.** First validate against CSD confirmed by electrodes (in intensive-care or epilepsy patients). An EU-funded project (Dalkara group) is working on brain-derived vesicles in migraine with aura; no results were found. **Testability 1, novelty 5. Patient-run: no.**

### Q5. Why does aura raise stroke risk?

**What we know**
- [Established] Migraine with aura roughly doubles the relative risk of ischemic stroke (Schürks et al. 2009), though absolute risk in young people stays low.
- [Evidence] Mendelian randomisation results are mixed. One 2024 study found a modest genetic link between aura and *early-onset* stroke (genetic correlation about 0.21; odds ratios about 1.06–1.11, borderline p ≈ 0.04), but none with stroke at all ages. A 2021 study found no causal effect.
- [Evidence] In the Women's Health Study, raised stroke risk was confined to people with weekly or more frequent auras (Kurth et al. 2009, verified by the reviewer). In CAMERA-2, attack frequency didn't predict white-matter lesion progression (Palm-Meinders et al. 2012). Earlier CAMERA data linked posterior-circulation infarcts to attack frequency (Kruit et al. 2004).

#### H14 + H15 merged. Shared genes vs. aura "dose" (rank 8)
- **Idea.** Two competing explanations in one pre-registered study. (a) Shared genetic or vascular factors explain the risk, so genetic liability predicts stroke even with rare auras. (b) CSD itself contributes, so risk climbs with lifetime aura count and length.
- **Critique.** Genetic overlap with stroke was actually stronger for migraine *without* aura (Malik et al. 2015), the opposite of (a). Few genetic instruments exist for aura. The ABO locus affects both aura and blood clotting, which muddies the genetic analysis (pleiotropy). Lifetime aura counts are recalled, not recorded. People with frequent aura get different treatment, such as avoiding estrogen.
- **Verdict: KEEP, merged.** Use pleiotropy-robust methods excluding ABO, plus registries with prospectively recorded attack counts. **Patient-run: partly.** Today's careful aura counts become tomorrow's dose data.

#### H16. The stroke excess sits in people with a shunt (rank 6)
- **Idea [Speculation].** Most of the extra stroke risk comes from the subgroup with a right-to-left shunt.
- **Evidence.** In a selected series, large shunts were found in 84% of aura patients *with* stroke vs 38% *without* (verified by the reviewer). Population-level links between aura and stroke of unknown cause are weaker (meta-analysis OR 1.4, CI 0.9–2.0).
- **Critique.** Large cohorts rarely test for shunts. Testing usually happens *after* a stroke, which biases the sample. The aura-linked excess also includes heart attacks, which a shunt can't explain. So add heart attack as a "negative control" outcome: if shunt status "explains" heart attacks too, something else is going on.
- **Verdict: KEEP, with changes.** Use a nested case-control design in a cohort where shunts were measured before any stroke. **[For researchers and clinicians to evaluate]:** this says nothing about whether closing a shunt is useful. **Patient-run: no.**

### Q6. What do the 2025 recordings change, and what does the human aura wave really look like?

**What we know**
- [Evidence] **McLeod et al. 2025** (*Headache*): one 32-year-old with stereo-EEG electrodes for epilepsy surgery planning had a typical aura. Electrical suppression started in the left mesial occipital cortex and spread forward at about 3 mm/min, matching a right-sided scintillating scotoma. It's the first direct electrode recording of CSD during human aura, but it's one patient.
- [Evidence] **Gollion et al. 2025** (*J Cereb Blood Flow Metab*) is an **fMRI** study of 6 people with sensory auras, showing changes in both hemispheres spreading front to back. It is **not** an electrode recording (see section 6).
- [Evidence] Skeptics note that canonical, lab-style CSD hasn't been shown spreading widely in humans during aura (Alpay, Vuralli & Belen, "argument con"). In 2026, Ayata, Hougaard and colleagues argued in *Nature Reviews Neurology* that spreading depression appears across clinical neurology, often unrecognised.

#### H18. Multicentre epilepsy-unit capture (rank 2)
- **Idea.** Many epilepsy patients also have migraine with aura. A shared protocol across epilepsy surgery centres would flag them at admission, record with **DC-capable amplifiers** (many clinical systems filter out the very slow CSD signal), and use pre-agreed criteria for calling CSD. It could answer how far human CSD spreads, whether it follows the aura, and whether headache follows the wave's path. That last point is the ground truth that H8, H10, H11 and H17 all lack.
- **Critique.** Spontaneous auras during a 1–2 week stay are rare. Seizure medication is often withdrawn during these stays, which changes excitability. Depth electrodes rarely cover the occipital cortex. Spreading depolarisation after seizures is a confound. Deliberately provoking attacks raises ethical issues.
- **Verdict: KEEP, with changes.** **Patient-run: no**, though patient groups could advocate for it and help fund it.

#### H17. Testing the "narrow wave segment" model (rank 14)
- **Idea.** Human aura CSD may be a short, narrow wave fragment moving through weakly susceptible cortex, which would explain why people don't report symptoms all over. **This is not new.** Dahlem & Hadjikhani proposed it almost word for word in 2009, estimating a front about 35 mm long, and also predicted silent aura.
- **Value here.** A large sample of timed aura drawings could estimate the *distribution* of the model's "susceptibility" setting across people and attacks. Do aborted auras (Hansen et al. 2013) and C-shaped arcs fit? The aura simulator in this repo could even be adapted as a drawing interface.
- **Critique.** Drawings miss the periphery and scotomas people don't notice. Crowd-sourced timing is noisy. Without individual brain maps, the model fit is loose.
- **Verdict: KEEP as a quantitative test of existing work.** **Patient-run: yes.**

#### H19. A validated aura-specific outcome measure (rank 4)
- **Idea.** Aura frequency may change independently of headache: tonabersat reduced aura attacks (median 3.2 to 1.0 per 12 weeks) without changing attacks without aura (Hauge et al. 2009, 31 of 39 completers). If so, trials of CSD-targeting drugs need a reliable way to count and grade auras. No validated aura-specific instrument appears to exist. **[For researchers and clinicians to evaluate.]**
- **Test.** Build the aura recorder as a research instrument. Check that it gives consistent results when repeated (test-retest reliability), agrees with real-time drawings, and is sensitive to change.
- **Critique.** Auras average about one a month, so studies need long follow-up. People blur aura and attack counts. Placebo effects on reported aura are unknown.
- **Verdict: KEEP.** It's a methods contribution that makes the rest possible. **Patient-run: yes, core.**

---

## 5. Dropped ideas

| ID | Idea | Why dropped |
|---|---|---|
| H7 | Aura coming and going over life tracks estrogen changes plus an age-related decline in CSD spread | Too broad and largely already described. Aura relates to estrogen in the *opposite* direction from migraine without aura: high estrogen goes with aura, and withdrawal attacks are usually without aura. Aura also often appears in pregnancy and late life, which doesn't fit a steady decline. Exposure is confounded (combined contraception is withheld from people with aura), and "how easily CSD spreads" has no human measurement. **Salvaged piece:** prospective aura logging by cycle phase is folded into H1. |
| H13 | Home full-band (DC) scalp EEG to detect silent CSD | Earlier attempts were largely negative (Hofmeijer et al. 2018, "an illusion?"). Even in severe brain injury with big lesions, scalp signals were seen in only part of cases (Drenckhahn et al. 2012). Sweat, movement and electrode drift swamp the signal, and a narrow wave segment would make a tiny field. Kept only as a lab add-on to H18. |
| — | Endothelial or blood-clotting differences as the main stroke link | Not formally proposed. This pass didn't gather enough verified sources to write a fair hypothesis. A candidate for v2. |

---

## 6. Citation checks on the study guide

These items in `migraine-aura.html` (Frontier chapter) didn't verify as written. They were **not** edited here, because this task was limited to `research/`. A note was left for the main session.

1. **Gollion et al. 2025** is described as recording spreading depression with electrodes during sensory aura. It's an **fMRI** study of 6 patients.
2. **"Harriott & Ayata 2025, Nature Reviews Neurology"** wasn't found. The closest match is Ayata, Hougaard et al., "Tsunamis hiding in plain sight", *Nat Rev Neurol* 2026.
3. **"Moskowitz (2025)"** buildup argument: no 2025 Moskowitz paper was found. Related verified work: Levy & Moskowitz 2023; Hougaard et al. 2025 (*PLoS Biol*); Kaya et al. 2025 (*Brain*).
4. **"2025 commentary in the Journal of Headache and Pain"** (skeptics): the closest found is Alpay, Vuralli & Belen, "Is canonical SD a clinically relevant model of migraine? Argument con". The journal wasn't confirmed.

---

## 7. Method and limits

- The literature search used a web search tool (standard mode). "Verified" means a search returned a matching title, journal and identifier. In most cases that was an abstract or catalogue record, not the full paper. Numbers quoted from abstracts or secondary summaries should be checked against the full papers before anyone relies on them.
- The critique came from a separate AI reviewer that saw only the hypothesis statements and tests, not the reasoning or evidence. Sources it reported "from memory" and that weren't rechecked are marked **(unverified)** below.
- This is breadth-first. Each hypothesis deserves a proper review before any study is designed.
- Nothing here has been reviewed by a headache specialist.

---

## 8. References

**Aura mechanism and recordings**
- Lashley KS. Patterns of cerebral integration indicated by the scotomas of migraine. *Arch Neurol Psychiatry* 1941. (Classic; cited via the study guide, not re-checked.)
- Hadjikhani N, et al. Mechanisms of migraine aura revealed by functional MRI in human visual cortex. *PNAS* 2001. https://pmc.ncbi.nlm.nih.gov/articles/31895
- McLeod GA, Josephson CB, Engbers JDT, Cooke LJ, Wiebe S. Mapping the migraine: intracranial recording of cortical spreading depression in migraine with aura. *Headache* 2025. doi:10.1111/head.14907; PMID 40055980. https://www.iasp-pain.org/publications/pain-research-forum/papers-of-the-week/paper/mapping-the-migraine-intracranial-recording-of-cortical-spreading-depression-in-migraine-with-aura/
- Gollion C, et al. Somatosensory migraine auras evoked by bihemispheric cortical spreading depression events in human parietal cortex. *J Cereb Blood Flow Metab* 2025. https://research.regionh.dk/da/publications/somatosensory-migraine-auras-evoked-by-bihemispheric-cortical-spr/
- Hansen JM, Baca SM, VanValkenburgh P, Charles A. Distinctive anatomical and physiological features of migraine aura revealed by 18 years of recording. *Brain* 2013. PMID 24264937. https://pubmed.ncbi.nlm.nih.gov/24264937/
- Dahlem MA, Hadjikhani N. Migraine aura: retracting particle-like waves in weakly susceptible cortex. *PLoS ONE* 2009. doi:10.1371/journal.pone.0005007. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC2659426/
- Dahlem MA, et al. Migraine strikes as neuronal excitability reaches a tipping point. *PLoS ONE* 2013. https://pmc.ncbi.nlm.nih.gov/articles/PMC3757026 (verified by reviewer)
- Dahlem MA, et al. Understanding migraine using dynamical network biomarkers. arXiv:1404.6126. https://arxiv.org/pdf/1404.6126
- Dahlem MA. Migraine generator network and spreading depression dynamics as neuromodulation targets in episodic migraine. arXiv:1303.2256. https://arxiv.org/pdf/1303.2256
- Collins CE, et al. Neuron densities vary across and within cortical areas in primates. *PNAS* 2010. https://pmc.ncbi.nlm.nih.gov/articles/PMC2936588 (verified by reviewer)
- Ayata C, Hougaard A, et al. Tsunamis hiding in plain sight: spreading depression in clinical neurology. *Nat Rev Neurol* 2026;22(4). https://research.regionh.dk/en/publications/tsunamis-hiding-in-plain-sight-spreading-depression-in-clinical-n/
- Alpay B, Vuralli D, Belen HB [author initials not checked]. Is canonical SD a clinically relevant model of migraine? Argument con. (Journal not confirmed.) https://avesis.gazi.edu.tr/yayin/c1976ea9-8cb3-4a31-aa53-bd3a1f0a1ef4/is-canonical-sd-a-clinically-relevant-model-of-migraineargument-con
- Pro argument on CSD and aura (2025 debate piece). https://pmc.ncbi.nlm.nih.gov/articles/PMC12036166
- Drenckhahn C, et al. Correlates of spreading depolarization in human scalp electroencephalography. *Brain* 2012;135:853–868. doi:10.1093/brain/aws010. https://pmc.ncbi.nlm.nih.gov/articles/PMC3286336
- Hofmeijer J, et al. Detecting cortical spreading depolarization with full band scalp EEG: an illusion? *Front Neurol* 2018. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5788886/
- Dreier JP, et al. COSBID recommendations on recording, analysis and interpretation of spreading depolarization. *J Cereb Blood Flow Metab* 2017. https://pmc.ncbi.nlm.nih.gov/articles/PMC5435289

**Aura and headache**
- Hougaard A, Ayata C, Brennan KC, van den Maagdenberg AMJM, Ashina M. The mysterious link between migraine aura and migraine headache. *PLoS Biol* 2025;23(6):e3003168. doi:10.1371/journal.pbio.3003168. https://doaj.org/article/22f1a87d0bcf4501a2f5c94f3a538e10
- Kaya Z, Belder N, et al. (Dalkara T, senior). Spreading depolarization triggers pro- and anti-inflammatory signalling: a potential link to headache. *Brain* 2025;148(7):2522–2536. doi:10.1093/brain/awaf015. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12378585/
- Dalkara T, Kaya Z, Erdener ŞE. Review of inflammatory signalling from CSD to meninges. *J Headache Pain* 2024. https://link.springer.com/10.1186/s10194-024-01827-x
- Karatas H, et al. Spreading depression triggers headache by activating neuronal Panx1 channels. *Science* 2013. PMID 23449592. https://pubmed.ncbi.nlm.nih.gov/23449592/
- Zhang X, Levy D, Burstein R, et al. Activation of meningeal nociceptors by cortical spreading depression. *J Neurosci* 2010. (Cited via the study guide; not re-checked.)
- Levy D, Moskowitz MA. Review on CSF and meningeal signalling in migraine, 2023. https://pmc.ncbi.nlm.nih.gov/articles/PMC10926631
- University of Rochester Medical Center. Study reveals brain fluid dynamics as key to migraine mysteries (report on 2024 mouse study). https://www.urmc.rochester.edu/news/story/study-reveals-brain-fluid-dynamics-as-key-to-migraine-mysteries-new-therapies
- Viana M, et al. Clinical features of migraine aura: results from a prospective diary-aided study. *Cephalalgia* 2017. PMID 27573009. https://pubmed.ncbi.nlm.nih.gov/27573009/
- Viana M, et al. Conference abstracts on aura duration, succession and timing (*J Headache Pain* 2014–2015 supplements). https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4181881/ ; https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4715045/
- Hansen JM, et al. Migraine headache is present in the aura phase. *Neurology* 2012. https://pmc.ncbi.nlm.nih.gov/articles/PMC3511920 (verified by reviewer)
- REFORM study: aura and headache laterality. *J Headache Pain* 2024. doi:10.1186/s10194-024-01718-1 (verified by reviewer)
- Maniyar FH, et al. Brain activations in the premonitory phase of nitroglycerin-triggered migraine attacks. *Brain* 2014. PMID 24277718 (verified by reviewer)
- Schulte LH, May A. The migraine generator revisited: continuous scanning of the migraine cycle over 30 days and three spontaneous attacks. *Brain* 2016;139:1987–1993. https://typeset.io/pdf/the-migraine-generator-revisited-continuous-scanning-of-the-1dbaz18iwl.pdf
- Schulte LH, Mehnert J, May A. Longitudinal neuroimaging over 30 days: temporal characteristics of migraine. *Ann Neurol* 2020. https://fis.uke.de/portal/en/publications/longitudinal-neuroimaging-over-30-days-temporal-characteristics-of-migraine(d7379b73-0639-4611-a04f-3af726f069d9).html
- Effects of levcromakalim in patients with migraine aura without headache: an experimental study (2024). https://research.regionh.dk/da/publications/effects-of-levcromakalim-in-patients-with-migraine-aura-without-h/

**Triggers, provocation, energy and timing**
- Hougaard A, Amin FM, Hauge AW, Ashina M, Olesen J. Provocation of migraine with aura using natural trigger factors. *Neurology* 2013. doi:10.1212/WNL.0b013e31827f0f10. https://research-repository.griffith.edu.au/items/292864b5-2134-58a1-a9fa-dbab19a512f4
- Lindblad M, Hougaard A, Amin FM, Ashina M. Can migraine aura be provoked experimentally? A systematic review. *Cephalalgia* 2017. https://research.regionh.dk/da/publications/can-migraine-aura-be-provoked-experimentally-a-systematic-review-/
- Arngrim N, et al. Migraine induced by hypoxia: an MRI spectroscopy and angiography study. *Brain* 2016;139:723–737. PMID 26674653. https://pubmed.ncbi.nlm.nih.gov/26674653/
- CGRP infusion in migraine with aura (open-label, 34 patients). https://pmc.ncbi.nlm.nih.gov/articles/PMC10690017
- Second messenger signalling bypasses CGRP receptor blockade to provoke migraine attacks in humans. https://research.regionh.dk/da/publications/second-messenger-signalling-bypasses-cgrp-receptor-blockade-to-pr/
- Kilic K, et al. Inadequate brain glycogen or sleep increases spreading depression susceptibility. *Ann Neurol* 2018. PMID 29244233. https://pubmed.ncbi.nlm.nih.gov/29244233/
- Negro A, et al. Acute sleep deprivation enhances susceptibility to the migraine substrate cortical spreading depolarization. *J Headache Pain* 2020. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7339460/
- Bertisch SM, et al. Sleep and migraine case-crossover study. https://pmc.ncbi.nlm.nih.gov/articles/PMC7486262 (verified by reviewer; details not rechecked here)
- Peris F, et al. Towards improved migraine management: determining potential trigger factors in individual patients. *Cephalalgia* 2017. PMID 27179352 (verified by reviewer)
- van Oosterhout W, et al. Chronotypes and circadian timing in migraine. *Cephalalgia* 2018. https://pubmed.ncbi.nlm.nih.gov/28944680/

**Wearables**
- Can smartwatches predict migraines? Machine learning with wearable-derived nocturnal autonomic and sleep metrics (2025). https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12687821/
- Forecasting migraine with time-series machine learning from mobile health data (2026). https://pubmed.ncbi.nlm.nih.gov/41913100/
- Using sleep time data from wearable sensors for early detection of migraine attacks (2018). https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5981434/
- Mayo Clinic. A study of wearable devices to predict migraines. NCT05755945. https://clinicaltrials.gov/study/NCT05755945

**Genetics and hormones**
- Hautakangas H, et al. Genome-wide analysis of 102,084 migraine cases identifies 123 risk loci and subtype-specific risk alleles. *Nat Genet* 2022;54:152–160. doi:10.1038/s41588-021-00990-0. https://pmc.ncbi.nlm.nih.gov/articles/PMC8837554
- Bjørnsdóttir G, et al. Rare and common variant migraine genetics. *Nat Genet* 2023. doi:10.1038/s41588-023-01538-0 (verified by reviewer)
- Malik R, et al. Shared genetic basis for migraine and ischemic stroke. *Neurology* 2015. https://pmc.ncbi.nlm.nih.gov/articles/PMC4451048 (verified by reviewer)
- Gormley P, et al. Common variant burden contributes to the familial aggregation of migraine. 2018 (verified by reviewer; journal details not rechecked)
- Häppölä P, et al. Polygenic risk across migraine subtypes. *Cephalalgia* (verified by reviewer; year not rechecked)
- Eikermann-Haerter K, et al. Genetic and hormonal factors modulate spreading depression and transient hemiparesis in mouse models of familial hemiplegic migraine type 1. *J Clin Invest* 2009. https://pmc.ncbi.nlm.nih.gov/articles/PMC2613474
- Ortega-Sáenz P, et al. Carotid body chemosensory responses in mice deficient of TASK channels / HO-2 null mice. *J Gen Physiol* 2006. https://pmc.ncbi.nlm.nih.gov/articles/PMC2151578 (verified by reviewer)
- Ghanizada H, et al. Carbon monoxide inhalation in migraine without aura. *Cephalalgia* 2018 (verified by reviewer)
- Williams SE, et al. Hemoxygenase-2 is an oxygen sensor for a calcium-sensitive potassium channel. *Science* 2004 **(unverified)**

**Age**
- Changes of migraine aura with advancing age of patients. *J Headache Pain* 2023. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10394819/
- Early- vs late-onset aura in patients 45 and older. *J Headache Pain* 2012. https://link.springer.com/article/10.1007/s10194-012-0419-8

**Stroke, shunts and white matter**
- Schürks M, et al. Migraine and cardiovascular disease: systematic review and meta-analysis. *BMJ* 2009. (Cited via the study guide; not re-checked.)
- Kurth T, et al. Migraine frequency and risk of cardiovascular disease in women. *Neurology* 2009 (verified by reviewer)
- Palm-Meinders IH, et al. Structural brain changes in migraine (CAMERA-2). *JAMA* 2012 (verified by reviewer)
- Kruit MC, et al. Migraine as a risk factor for subclinical brain lesions. *JAMA* 2004. PMID 14747499 (verified by reviewer)
- Migraine with aura and early-onset ischemic stroke: Mendelian randomization. *Sci Rep* 2024. https://doaj.org/article/a4c1c63277e94c2899114cff9ccc2971 ; preprint https://www.medrxiv.org/content/10.1101/2024.08.01.24311334.full.pdf
- No causal effect of migraine on ischemic stroke (MR). *Neurol Ther* 2021. https://link.springer.com/article/10.1007/s40120-021-00310-y
- Nozari A, et al. Microemboli may link spreading depression, migraine aura, and patent foramen ovale. *Ann Neurol* 2010. https://pmc.ncbi.nlm.nih.gov/articles/PMC2921919
- Dalkara T, Nozari A, Moskowitz MA. Migraine aura pathophysiology: the role of blood vessels and microembolisation. *Lancet Neurol* 2010. https://pmc.ncbi.nlm.nih.gov/articles/PMC2921876
- Schwerzmann M, et al. Prevalence and size of directly detected patent foramen ovale in migraine with aura. *Neurology* 2005. PMID 16148260. https://pubmed.ncbi.nlm.nih.gov/16148260/
- Tobis JM, et al. PREMIUM trial of PFO closure in migraine. *JACC* 2017. PMID 29191325 (verified by reviewer)
- Shunt size in migraine with aura with and without stroke. PMID 16950197 (verified by reviewer; first author not confirmed)
- Migraine and cryptogenic stroke meta-analysis. https://pmc.ncbi.nlm.nih.gov/articles/PMC3707011 (verified by reviewer)

**Silent CSD and biomarkers**
- Gil-Gouveia R, et al. ASL perfusion during spontaneous migraine without aura. *Front Neurol* 2017. PMID 28701991 (verified by reviewer)
- Susceptibility-weighted imaging in migraine with and without aura: a case-control study (2025). https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12300388/
- Aura phenomena do not initiate migraine attacks: findings from neuroimaging. PMID 37449553. https://pubmed.ncbi.nlm.nih.gov/37449553/
- Hadjikhani N, Vincent M. Neuroimaging clues of migraine aura. *J Headache Pain* 2019. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6734229/
- Woods RP, Iacoboni M, Mazziotta JC. Bilateral spreading cerebral hypoperfusion during spontaneous migraine headache. *NEJM* 1994 **(unverified)**
- Bahçekapılı M, et al. Neuron-derived extracellular vesicles reflect adaptive neuronal responses to cortical spreading depolarization: a biomarker study for migraine. *J Headache Pain* 2025. PMID 41291440. https://pubmed.ncbi.nlm.nih.gov/41291440/
- CORDIS project 101067960 (brain-derived extracellular vesicles in migraine with aura). https://cordis.europa.eu/project/id/101067960

**Aura scoring and treatment-related research** *(for researchers and clinicians to evaluate)*
- Petrusic I, et al. Application of the Migraine Aura Complexity Score (MACS): clinical and neuroimaging study. *Front Neurol* 2019. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6813918/
- Hauge AW, et al. Efficacy and safety of tonabersat, a gap-junction modulator, in the prevention of migraine with aura. *Lancet Neurol* 2009. PMID 19570717. https://research.regionh.dk/en/publications/efficacy-and-safety-of-tonabersat-a-gap-junction-modulator-in-the/
- Sarrouilhe D, et al. Involvement of gap junction channels in the pathophysiology of migraine with aura. *Front Physiol* 2014. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3933780/
- Goadsby PJ, et al. Tonabersat in migraine prevention. *Cephalalgia* 2009 (verified by reviewer)
- Afridi SK, et al. Intranasal ketamine and aura. *Neurology* 2013 **(unverified)**

**Epilepsy overlap**
- Migraine and epilepsy shared channelopathy review. *Front Pharmacol* 2025. https://www.frontiersin.org/journals/pharmacology/articles/10.3389/fphar.2025.1649543/full
- Migraine: a borderland disease to epilepsy. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10811828/
