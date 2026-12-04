# pit.js training report

The engine is still fully rule-based. It makes no API calls, uses no network and needs no packages. It exports the same functions and question fields as before. `node test/run.js` repeats every check below, and `node test/train.js` refits the quality scorer.

## Pass rates

A question passes if it reads as a real question, can be answered from the notes, and has a sensible answer key and options. Each fixture is run at difficulty 1, 3 and 5, in written and MC modes, and duplicate questions are counted once.

| Fixture | Before | After |
|---|---|---|
| 01 econ (prose) | 71% | 100% (26) |
| 02 photosynthesis | 78% | 100% (11) |
| 03 fuel cell (messy slides, contains "22 V Reality") | 40% | 100% (8) |
| 04 corrosion (messy slides, contains "Blueprint … http") | 83% | 100% (10) |
| 05 respiration (slides) | 75% | 100% (12) |
| 06 WW1 history | 80% | 100% (11) |
| 07 psychology bullets | 43% | 100% (19) |
| 08 materials (slides) | 84% | 100% (16) |
| 09 chemical equilibrium | 40% | 100% (6) |
| 10 climate (flattened slides) | 55% | 100% (11) |
| 11 networks (slides) | 62% | 100% (15) |
| 12 anatomy definition list | 40% | 100% (14) |
| 13 marketing (very messy slides) | 36% | 100% (10) |
| **Total** | **61% (101/165)** | **100% (169/169)** |
| Messy slides only | 64% | 100% |
| **Held-out notes** (4 unseen files: genetics, physics, accounting, geology) | **48% (36/75)** | **97% (63/65)** |

The tuning fixtures shaped the rules, so they overstate how good the engine is. The held-out number is the honest one.

Other checks:
- Marking tests: 13/13 within range. Own words scored 97–100, short but correct 68, half right 61–64, wrong or opposite 0, and blank or "I don't know" 0.
- Speed: 100,000 characters take about 280 ms.

## 10 examples, before → after

1. "In your own words, what is 22 V Reality?" → the slide title is no longer read as a definition. The fuel-cell notes now give "What happens if the membrane dries out?"
2. "In your own words, what is case?" (from "Case: Lululemon (see Canvas)") → dropped. The marketing notes now ask "What does targeting mean…" and "What happens if a segment is too small?"
3. MC options "Of activation, ohmic and concentration losses…" → each option now keeps its subject.
4. Distractors "learning disrupts", "memory holds", "interference happens" → only real terms are offered (Encoding, Retrieval, Sensory memory…).
5. "Which key term completes this? Newton's first _____ …" with the answer "law states" → only defined terms get blanked out.
6. "What happens if Q < K the reaction proceeds forward?" → "When is dynamic equilibrium reached?"
7. "In your own words, what is albedo?" with key ideas "think-pair-share / IPCC AR6" → credits and tutorial text are removed before questions are made.
8. "What does flow do?" → "What does a port number do?" Terms are no longer cut in half.
9. "In your own words, what is valve?" → "…what is a valve?" Articles are added where needed.
10. "What does the right ventricle do?" whose key ideas came from the left ventricle → the key ideas now come only from the right-ventricle clause ("deoxygenated blood / lungs").

There was one more giveaway: the right MC answer was often the only option starting with a capital letter ("Demand | opportunity cost | supply"). All options now use the same capitalisation, and an automatic check catches this.

## Root causes fixed (all general rules)

- **Slide furniture.** URLs, file names, credits, "Q3:", "Case:", "Activity", figure numbers and "·" bullets are removed before any question is made. Prompts already written as questions are dropped. "When …" statements are kept.
- **Fragments treated as definitions.** A definition must read like a sentence. Numbers, units, symbols and lists of fragments are rejected.
- **Clauses treated as terms** ("learning disrupts", "plates move", "segmentation groups customers"). The engine now checks key terms against a verb list and rejects ones that read like a clause. It only blanks out a term of three or more words when the notes define it.
- **Weak key ideas** ("process", "given", "able", "leads"). These filler words are removed. The cleanup keeps verb + object pairs and drops dangling verbs. Key ideas that only repeat the term are dropped. Each key idea comes from one sentence, and from the right side of a "while/whereas" contrast.
- **Broken question shapes.** What-if questions are only made from sentences that start with "If/When". The engine finds the main verb before building "What does X do?". It no longer builds a "do" question around a vague comparative subject ("a heavier object"). It recognises "is reached when", "X forms when", "was the trigger" and past-tense definitions.
- **Grammar.** The engine adds articles, keeps capitals only for real names, lowercases mid-sentence words, and uses "do/does" correctly.
- **Unnatural compare/relate pairs.** Compare questions only pair terms of the same kind. Relate questions need the first term to be the subject of the sentence. A term is never paired with a name that contains it.
- **MC.** Reason and result options are kept in separate pools. Options can't be duplicates, can't start with "of", can't be junk, and all use the same capitalisation.

## Quality scorer (the "training" step)

`qfeat()` in pit.js turns a finished question into 30 simple features: whether the answer reads as prose, stray capitals, slide furniture, digits and symbols, key ideas or options that end in or start with a verb, one-word key ideas, length, the question type, and a few others. `test/train.js` fits a class-balanced logistic regression on the 400+ hand labels in `fixtures/labels.json`. It then tests the fit on `heldout/labels.json`, which has 140 labelled questions from both engines. The learned weights are pasted into pit.js between the `/*QW*/` markers.

Results at a 0.5 cut-off on held-out data: 78% of the questions it keeps are good (precision), and it keeps 74% of the good questions (recall). It catches about half of the bad questions from the old engine. Lower cut-offs keep nearly every good question but catch fewer bad ones (0.3: precision 74%, recall 96%).

As a hard filter it did more harm than good on the new engine's output. On the held-out geology notes it removed 5 good "transform boundaries" questions and caught neither of the 2 bad ones. So it is used **for ranking only** (`QMIN = 0`): better-scoring questions are more likely to be picked. The rules are what actually fixed quality. With more labels, mostly of bad questions from real uploads, you could rerun `train.js --write` and switch the filter on.

## What it still can't handle well

- **Notes with no full sentences** (pure keyword lists, tables, equations, diagrams). The engine returns few or no questions rather than inventing them.
- **Scanned PDFs or images.** It has no text to work from.
- **Awkward "do" questions** for statements about a property ("What do heterozygous individuals do?"). This was 2 of the 65 held-out questions.
- **Key ideas are word-matched, not meaning-matched.** An answer that is correct but uses different words ("fixed price cap" instead of "legal maximum price") can lose some marks. Uncommon synonyms aren't recognised.
- **The question types are fixed** (define, why, what-if, effect, when, compare, relate, fill-in, MC). It can't write application or calculation questions.
- **English only.**
