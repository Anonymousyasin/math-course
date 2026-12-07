# MathCourse Learning Infrastructure Upgrade

## 1. Audit of the existing system

- **Stack:** static HTML/CSS/JS, no framework, no build step, no dependencies,
  no backend. Pages are opened from Vercel or a local static server.
- **Curriculum:** `data.js` exposes the global `MATH_LEVELS` array
  (6 levels → 486 subjects as `[name, strand]` pairs). Courses are separate
  HTML pages under `courses/`, driven by `course.js` and per-course lab files.
- **Storage:** `localStorage`. Existing keys are `mathcourse-theme` and
  `mathcourse-<course>-progress-v1` (counting, place value, addition
  subtraction, multiplication division).
- **Routing:** multi-page. The catalog links to course pages; course pages use
  hash routing for modules.
- **Rendering:** plain HTML + CSS. No LaTeX or math-rendering library exists.
- **Design:** mobile-first CSS with light/dark tokens in `style.css`.

## 2. Compatibility plan

- Keep every existing page and script working. No existing file is replaced.
- The upgrade is a new surface: `study.html` + `js/` modules + `study.css`.
- New JS stays classic-script + global namespace (`window.MC`) to preserve the
  no-build, file-friendly pattern. Modules never depend on `MATH_LEVELS` being
  present; curriculum data is injected or read when available.
- New storage is namespaced under `mathcourse.v2.*`. Old progress keys are
  read for migration but never deleted or rewritten.
- No backend, no auth, no network calls. Everything is local-first.

## 3. Architecture

```
study.html                  Learning hub (hash-routed views)
study.css                   Hub styles (reuses style.css tokens)
js/core/schema.js           Versioned record types, ids, validation
js/core/storage.js          Namespaced persistence, backups, migrations
js/core/events.js           Cross-system event bus
js/data/concepts.js         Concept registry (data, not logic)
js/data/graph-links.js      Curated subject ↔ concept and prerequisite metadata
js/data/proofs.js           Proof exercises
js/engines/generators.js    Seeded, parameterized question templates
js/engines/problem-engine.js Adaptive selection + practice modes
js/engines/assessment.js    Mastery, spaced repetition, mistake notebook
js/content/math-render.js   LaTeX subset → native MathML
js/content/proof.js         Proof task engine + step verification
js/content/notebook.js      Research notebook
js/graph/graph-model.js     Builds the graph from curriculum + concept data
js/graph/graph-algorithms.js Paths, closures, analytics
js/graph/graph-view.js      Canvas visualization (pan/zoom/drag/filter)
js/study-app.js            UI controller for study.html
```

Single shared data model: curriculum (`MATH_LEVELS`) → concepts
(`concepts.js`) → questions (static or generated) → attempts → mastery /
reviews / mistakes → graph state. Every system reads and writes the same
records through `storage.js`.

## 4. Data model (v2)

- `MC.Schema.SCHEMA_VERSION = 1` for the `mathcourse.v2` namespace.
- Record types: `Concept`, `Question`, `Attempt`, `Mastery`, `Review`,
  `Mistake`, `Note`, `GraphEdge`, `Session`.
- Stable ids: concepts are `concept:<slug>`, subjects `subject:<slug>`,
  generated questions `gen:<template>:<seed>`, attempts `att:<timestamp>:<n>`.
- Every persisted collection is validated on read; invalid records are
  dropped and reported, never silently merged.

## 5. Storage and integrity

- Keys: `mathcourse.v2.<collection>`; metadata:
  `mathcourse.v2.meta` (schema version, updatedAt).
- Before the first v2 write, a backup of the legacy progress keys is stored
  under `mathcourse.v2.backup.<timestamp>`. Legacy keys remain untouched.
- Import is incremental: existing course completion becomes `legacyProgress`
  records; nothing is overwritten if v2 data already exists.
- Recovery: `MC.Storage.backup()` / `restoreBackup(id)`, exposed in the UI.

## 6. Systems and how each requirement is met

### Assessment & mastery
- Question metadata follows the requested fields, with defaults filled.
- Adaptive selection uses rolling per-topic accuracy (last 5) with a
  hysteresis band, mixes due reviews, avoids recent fingerprints.
- Mastery 0–100: weighted accuracy (difficulty weight), hint penalty,
  retention decay, smoothed with a prior. Bands as specified.
- Spaced repetition: SM-2-style intervals influenced by mastery and lapses.
- Mistakes: full record with error category (from distractor tags when
  available, otherwise `unclassified`), occurrence count, retry links.

### Research-level infrastructure
- Statement registry supports all requested statement types.
- Proof interface supports completion, error detection, ordering, and step
  verification. Algebraic steps are checked by an exact-arithmetic
  equivalence checker where possible; everything else is labelled
  *pedagogical feedback*, never claimed as formal verification.
- LaTeX: a documented subset rendered to native MathML (offline-capable,
  no dependency). Unsupported commands are shown verbatim with a warning.
- Advanced course metadata is a data structure rendered per subject.
- Research notebook: CRUD, tags, concept links, search, JSON export/import.

### Interactive problem engine
- Two sources: static questions in the curriculum, and seeded generators.
- ~20 generator families across arithmetic, fractions, decimals, percentages,
  algebra, geometry, calculus, sets, linear algebra, probability, logic.
- Every generated question is self-checked (substitution, exact arithmetic,
  independent recomputation) before it is shown; failures are rejected.
- Hints are three levels; the solution is never shown before an attempt
  unless requested.
- Modes: Quick (5), Standard (15), Intensive (30), Mastery (adaptive),
  Revision (mistakes), Mixed (multi-subject), Exam (timed), Proof.
- Workspace: expression input with live MathML preview, scratchpad,
  step-by-step solution, hint access, question navigation.
- Analytics: attempts, accuracy, difficulty distribution, weak topics,
  average time, mastery progression.

### Knowledge graph
- Hierarchy: curriculum → level → subject → module/topic → concept.
- Relationship types: prerequisiteOf, dependsOn, extends, generalizes,
  specializes, relatedTo, appliedIn, equivalentTo, contrastsWith.
- Auto-discovery suggests edges from shared concepts/tokens; suggestions
  require approval and never become authoritative automatically.
- Canvas view with pan/zoom/drag, search, level and relation filters,
  prerequisite/downstream highlighting, and study-state colors.
- Learning path derived from the graph (topological prerequisite closure),
  marking essential vs recommended prerequisites.
- Analytics: totals, connected/isolated, missing prerequisites, completed,
  mastered, needs revision, most connected, suggested next.

## 7. Staging

1. Audit + plan (this document).
2. Core data model, storage, migrations, event bus.
3. Problem engine (generators, validation, adaptive selection, modes).
4. Assessment engine (mastery, spaced repetition, mistakes).
5. Research infrastructure (math renderer, proofs, notebook).
6. Knowledge graph (model, algorithms, canvas view).
7. Integration (study.html, cross-system flows).
8. Testing, performance, documentation, completion report.

Each stage ends with automated tests and a regression run of the four
existing course suites.

## 8. Explicit limitations (honest scope)

- LaTeX support is a documented subset rendered to MathML, not a full TeX
  engine.
- Proof verification is exact for algebraic equality steps (polynomial
  identities), propositional equivalences (exhaustive truth tables), and
  single-variable equation steps (solution-set comparison). Other proof
  feedback is pedagogical, clearly labelled.
- The concept graph is seeded from curated data files. Adding a subject to
  `data.js` registers it automatically, but concept-level prerequisite
  metadata still needs to be added as data (or approved from suggestions).
- No backend, accounts, or cloud sync: data lives in this browser, with
  JSON export/import and local backups.
