# Contributing to Open Aura

Thank you for helping. Open Aura is an open project that explains migraine aura, from the first shimmer to the headache, with every claim labelled by how strong the evidence is. The most valuable contributions are **corrections from people who know the science**, and **feedback from people who have aura**.

## Ways to help

- **Report an error.** If a claim is wrong, out of date or overstated, open an [accuracy report](../../issues/new?template=accuracy.yml). Please include the exact text, what's wrong, and a source (ideally a primary paper or a guideline).
- **Share feedback.** Tried the site? Tell us what was clear, what was confusing, and whether it matched your own aura, with a [feedback report](../../issues/new?template=feedback.yml).
- **Suggest an idea.** New levels, scenarios, translations or accessibility fixes: open an [idea](../../issues/new?template=idea.yml).
- **Send a pull request.** Fixes to code, wording or accessibility are welcome. For larger changes, open an issue first so we can agree on the approach.

## Standards for content

Open Aura's value depends on being trustworthy, so content changes follow a few rules:

1. **Cite primary sources.** Prefer peer-reviewed papers, systematic reviews or guidelines (ICHD-3, national guidelines) over news or blogs. Give first author, year and journal.
2. **Label the evidence.** Every view says whether it shows *anatomy* (real structure), a *model* (computed from published measurements) or an *illustration* (drawn to explain, from animal studies or a hypothesis). Keep these labels honest.
3. **Say what isn't known.** Mark animal-only findings, single case reports and hypotheses as such. Don't round "often" up to "always".
4. **No medical advice.** Describe what research shows in general. Never tell a reader what they personally should take or do, and keep the red-flag guidance (seek urgent care for a first aura, sudden onset, weakness, vision loss in one eye, or aura over an hour) intact.
5. **Plain language.** Write for a curious reader with no medical training; define terms the first time.

## Working on the code

The pages are plain HTML and JavaScript with no build tools, written so they also run as Claude artifacts.

| File | What it is |
|---|---|
| `journey.html` | Journey Through a Migraine (seven zoom levels) |
| `aura-simulator.html` | The simulator |
| `migraine-aura.html` | The guide |
| `home.html` | The home page (published as `index.html`) |
| `brain3d.js` | Shared 3D brain, wave models, pain pathway, treatments |
| `aura-field.js`, `aura-micro.js` | The Journey's vision view and micro levels |
| `tools/build-site.py` | Builds the website into `docs/` |

To try your changes, serve the folder and open a page:

```bash
python3 -m http.server 8000
```

Then build the website before opening a pull request, because GitHub Pages serves `docs/`:

```bash
python3 tools/build-site.py
```

Please check your change on a phone-sized screen as well as a desktop, in both dark and light mode where the page has them.

## Licences

By contributing, you agree that your code is released under the MIT licence (`LICENSE`) and your written content under CC BY 4.0 (`LICENSE-CONTENT.md`). The brain data stays under the FreeSurfer licence.

## Conduct

Be kind and assume good faith. Many people here live with migraine; be careful with how you talk about symptoms and treatment. Harassment or dismissive comments about people's experiences aren't welcome and will be removed.
