# Big-picture questions: training report

## The problem

Almost every question came from one sentence on one slide. On easy, students got definitions, fill-ins and single facts instead of the main ideas of the lecture.

The engine is still rule-based, with no API, network or packages. Exports and question fields are unchanged. Big-picture questions add a few new fields: `kind: 'theme'`, `broad`, `theme` and `nslides`.

## How it was measured

- **Lectures.** I wrote 12 full lectures of 18 to 25 slides each, as they look after PDF text extraction: titles, bullets, fragments, objectives, summaries, case studies, numbers and references.
  - 8 were for tuning: biology, psychology, economics, history, operating systems, immunology, ecology and organisational behaviour.
  - 4 were held out: chemistry, political science, thermodynamics and pharmacology.
  - Each lecture has a gold file listing its themes, core concepts and trivia. I wrote the gold files before running the engine on them.
- **Scope.** `test/themes.js` gives every question a scope using the gold file and the slide text. The engine's own claims are not used.
  - TRIVIA: about a gold trivia item, or a bare number.
  - THEME: about a theme or core concept, with a model answer that draws on 2 or more slides.
  - CORE: about a theme or core concept, answered from one slide.
  - DETAIL: anything else.
- **Quality.** Pass/fail is judged by hand on a fixed sample: seed 101, difficulties 1, 3 and 5, written and multiple choice.
- **Commands.** `node test/themes.js`, `node test/themes.js --heldout`, `node test/run.js` (the older short-note tests) and `node test/train.js` (the scorer).

## Results

Share of questions at each scope, out of 10 questions per set, averaged over 3 seeds and both formats.

**Tuning lectures**

| Difficulty | THEME before | THEME after | TRIVIA before | TRIVIA after | Theme coverage after |
|---|---|---|---|---|---|
| 1 | 13% | **64%** | 8% | **0%** | 82% |
| 2 | 7% | **64%** | 8% | **0%** | 79% |
| 3 | 9% | **51%** | 8% | 0% | 82% |
| 4 | 7% | **39%** | 9% | 2% | 82% |
| 5 | 10% | **40%** | 8% | 1% | 85% |

**Held-out lectures** (lectures the rules were not built from)

| Difficulty | THEME before | THEME after | THEME+CORE after | TRIVIA after | Coverage after |
|---|---|---|---|---|---|
| 1 | 18% | **67%** | 99% | 0% | 94% |
| 2 | 13% | **63%** | 98% | 0% | 94% |
| 3 | 14% | **53%** | 96% | 3% | 90% |
| 4 | 1% | **40%** | 91% | 8% | 85% |
| 5 | 12% | **44%** | 94% | 5% | 88% |

All the scope targets you set are met on both sets.

**Quality** (well-formed and answerable, hand-labelled):

- **Tuning lectures:** 98% of 301 (messy decks 99%). The older short-note fixtures: 100% of 125.
- **Held-out lectures:**
  - **First, blind look: 47% (67 of 142).** This is the honest number for brand-new notes.
  - That look found a few general bugs:
    - dash bullets with no space ("-Half-life") were left in, which broke every question on the pharmacology deck;
    - en-dash names were split apart ("Brønsted–Lowry", "Kelvin–Planck");
    - accented letters were dropped;
    - "heat" was wrongly turned into "heats";
    - capitals were kept or lost in the wrong places.
  - After fixing those, the same lectures score **79% (120 of 151)**. They are no longer blind, so treat 79% as optimistic. The 90% target is **not met** on held-out lectures.
- **Speed:** 100,000 characters of lecture text takes about 0.5 s (limit 1 s). Short notes take about 0.26 s.

**Marking** for big-picture answers (within 10 points of the target range): a big-picture answer in the student's own words scored 85–100, a thin but correct one 59–70, a single narrow detail 41–51, a wrong answer 0–14, and a blank or "I don't know" 0. All the original marking tests still pass.

## Same lecture, before and after

**History, difficulty 1 (French Revolution)**

| Before | After |
|---|---|
| In your own words, what is tennis Court Oath? | What were the main causes of the French Revolution? |
| In your own words, what are causes? | What were the main consequences of the French Revolution? |
| In your own words, what is revisionists (Cobban, Furet)? | What is the Old Regime, and why is it important in the French Revolution? |
| In your own words, what does french Revolution do? | What are social tensions, and why are they important in the French Revolution? |
| In your own words, what is rousseau? | Explain the main idea of fiscal crisis. |
| What does long-term do? | In your own words, what was radicalization? |
| In your own words, what is Assembly reformed France? | (no filler: 6 questions rather than trivia) |

**Pharmacology (held out), difficulty 1**

| Before | After |
|---|---|
| Explain why -Oral drugs often have lower bioavailability. | What is absorption, and why is it important in pharmacokinetics? |
| What does -Half-life do? | What is half-life, and why is it important in pharmacokinetics? |
| Which key term completes this? -Most drugs _____ by passive diffusion… | Explain the main idea of steady state and dosing. |
| What do -Pharmacokinetics do? | What is metabolism, and why is it important in pharmacokinetics? |

**Pharmacology, difficulty 5 (after):**

- Explain half-life in depth: what it is, why it matters, and how it relates to steady state and dosing.
- Explain why oral drugs often have lower bioavailability.
- When is steady state reached?
- Explain distribution in depth: what it is, why it matters, and how it relates to absorption.

## Root causes fixed

- **The engine never looked at the deck as a whole.** It now reads the lecture slide by slide: titles, section-divider slides, objectives and agenda slides (removed), summary slides (given more weight) and example or case-study slides (treated as detail). Each concept is scored across the whole deck: how many slides it appears on, whether it is a heading, and whether it shows up in the objectives or summary. The top scorers become the themes.
- **Model answers came from a single sentence.** Theme questions now build their model answer from the best sentences on several slides. The concept's own definition comes first, then supporting sentences from its own slide, its section and the summary, with near-duplicates removed. Each key idea comes from a different sentence.
- **Question types were all slide-level.** New question types:
  - "What is X, and why is it important in ⟨topic⟩?" and "Explain the main idea of X".
  - "Describe how X works overall" (for processes only).
  - "How is X related to Y?" (when two themes are explained together).
  - "What is the main difference between A and B?" (from "A vs B" slides).
  - "What were the main causes / consequences of ⟨topic⟩?" (from summary lines).
  - Multiple choice "Which statement best describes X?", where the wrong options describe the other themes.
- **Difficulty only changed the wording.** It now controls scope.
  - Easy is 70% big-picture questions, and the rest must be about defined or heading-level concepts.
  - Case studies, numbers, one-off names and fill-ins of minor words are dropped on easy.
  - Hard allows mechanisms and details but still drops number trivia.
- **Marking.** For big-picture answers, covering 3 of the 4–5 key ideas earns full credit at difficulty 1–3 (4 of 5 at difficulty 4–5). A student is not penalised for leaving out details, and a single narrow detail gets partial credit.
- **Many smaller general fixes:**
  - a definition sentence starting with "those of a group" was mistaken for a back-reference to earlier text, so it was skipped;
  - "e.g." examples no longer become key ideas;
  - wrong options in multiple choice can no longer be true of the same subject;
  - "What does X do?" is skipped when X does several things in the notes;
  - "what is ⟨adjective⟩" definitions such as "Collusion is illegal" are no longer used;
  - articles and plurals now follow how the notes themselves write the term;
  - "authority figure" is no longer cut to "authority".

## The quality scorer

I added scope features: whether a question is big-picture, how many slides its answer uses, how many sentences it has, how many names it contains, the difficulty, and the theme question type. I retrained on 1,007 hand labels.

On held-out data at a 0.5 cut-off:
- held-out lectures: precision 60%, recall 81%;
- all held-out data: precision 59%, recall 65%.

It catches only about 1 in 5 bad questions. The failures on new lectures are mostly grammar and term errors, and these simple features can't see them. So the scorer is still used **only to rank questions** (`QMIN = 0`), and the rules do the real work.

## What it still can't do well

- **New notes still produce bad questions.** Quality was 47% blind and 79% after fixes, against a 90% target. The remaining errors on held-out lectures:
  - **Articles and agreement:** "What is the weak acid", "What do pharmacokinetics do".
  - **Weak cross-theme links:** "How is democracy related to governments?" when the slides never connect them.
  - **"What does X do?" for properties:** "What does buffer capacity do?"
  - **Junk words as wrong options:** "Drugs cross", "Routes".
  - **Abbreviations:** "large vd" instead of "large Vd".
- **Themes need words, not meaning.** It groups slides by shared terms, headings and section dividers. It can't tell that "bad harvests" and "fiscal crisis" are both short-term causes unless a summary slide says so.
- **Some themes only get one slide.** In history-style decks with one slide per topic, many "theme" questions end up one-slide (CORE) questions.
- **Theme multiple choice tests the main statement**, not the whole multi-slide answer.
- **Model answers sometimes miss the defining idea.** For example, monopolistic competition is explained through "entry and zero profit" but not "differentiated products", because that slide is only fragments.
- **English only, no scanned PDFs, no calculation questions.**
