# Study Hub — user & developer guide

The Study Hub (`study.html`) is the learning layer on top of the course
catalog. It is local-first: all data lives in this browser under the
`mathcourse.v2.*` keys. Nothing is sent anywhere.

## Opening it

- From the catalog header: **Study hub**.
- Directly: `study.html` (or `study.html#practice`, `#review`, `#graph`, …).

## Practice

1. Open **Practice**.
2. Choose a mode: Quick (5), Standard (15), Intensive (30), Mastery
   (adaptive), Revision, Mixed, Exam (timed), or Proof.
3. Optionally choose a subject and difficulty. "Adaptive" starts from your
   mastery.
4. Answer the question, then press **Submit**.
   - **Hint** gives up to three levels of help.
   - The explanation and solution steps appear after submitting.
5. At the end you get a session summary. Unfinished sessions can be resumed.

Generated questions come from parameterized templates in
`js/engines/generators/`. Every generated question is validated and, where
possible, independently verified before it is shown.

## Mastery and revision

- Every topic gets a mastery score from 0 to 100:
  - 0–39 not understood, 40–59 developing, 60–74 basic, 75–89 proficient,
    90–100 mastered.
- The score uses weighted accuracy, question difficulty, hint usage, repeated
  evidence, and retention. Speed is not used.
- Reviews are scheduled with a spaced-repetition algorithm. **Review** shows
  what is due and why.
- Wrong answers are collected in the **mistake notebook**. Each entry keeps the
  question, your answer, the correct answer, the explanation, the error
  category, and how often the mistake has occurred. You can retry a similar
  question or mark it resolved.

## Research notebook

Open **Notebook** to write discoveries, conjectures, proof sketches, problems,
and open questions. Notes can be linked to concepts and tagged, searched,
exported as JSON, and imported again. Every update keeps a short revision
history.

## Knowledge graph

Open **Graph**.

- Drag to pan, scroll or pinch to zoom, drag nodes to rearrange.
- Search, filter by learning level or relationship type.
- Tap a node for details, incoming prerequisites, and outgoing dependents.
- **Highlight chain** dims everything except the prerequisite chain and its
  downstream consequences.
- **Generate learning path** builds a study sequence from the graph's
  prerequisite edges, marking essential vs recommended steps and your current
  knowledge gaps.
- **Suggested relationships** are discovered automatically from shared terms
  and naming patterns. They stay suggestions until you approve or reject them.

Node states: not started, in progress, mastered, needs revision, and locked by
prerequisites.

## Library and proofs

**Library** lists every registered mathematical statement (definitions,
axioms, theorems, lemmas, conjectures, open problems, …) with LaTeX rendered
natively. The Proofs tab lists proof exercises; **Start proof practice** opens
them in Practice.

Proof feedback is labelled honestly: algebraic steps are checked as exact
polynomial identities, propositional equivalences by exhaustive truth tables,
and equation steps by exact solution-set comparison where possible. Everything
else is pedagogical feedback, not formal verification.

## Data and backups

**Data** shows what is stored, lets you create/restore local backups, export
and import JSON, and clear study data. A backup is always taken before
destructive actions. Legacy course progress keys are never modified.

## Adding content

- **New subject in the catalog:** add it to `data.js`. It appears in the graph
  automatically on the next load.
- **New concept:** add an entry to `js/data/concepts.js` (id, name, subject,
  level, topic, prerequisites).
- **New prerequisite between subjects:** add it to
  `js/data/graph-links.js`. Subject prerequisites are currently curated for
  most of the catalog; subjects without metadata stay visible in the graph and
  are reported by the analytics instead of being guessed.
- **New question family:** create a template with
  `MC.Generators.define({ id, subject, topic, generate(rng, difficulty) {…}, verify(question) {…} })`
  in a file under `js/engines/generators/` and load it in `study.html`.
- **New statement or proof:** add data in `js/data/statements.js` or
  `js/data/proofs.js`.

## Supported LaTeX subset

Fractions, roots, superscripts/subscripts, sums, integrals, limits, matrices,
cases, Greek letters, set/logic symbols, `\text`, `\mathbb`, binomials,
overlines, and `\left…\right` delimiters. Unsupported commands render literally
with a warning instead of failing.

## Architecture

See `docs/UPGRADE-PLAN.md` for the data model, storage rules, and design
decisions. All modules are classic scripts on the `MC` namespace, so the app
still runs without a build step.
