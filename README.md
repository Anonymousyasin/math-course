# MathCourse

A comprehensive, searchable catalog of **486 mathematics subjects** — from early
arithmetic to research-level mathematics. Built with plain HTML, CSS, and
JavaScript, with no build step and no dependencies.

The first four full courses are live: **Counting & Number Sense**,
**Place Value**, **Addition & Subtraction**, and **Multiplication & Division**.
Each is a reading-first, one-module-at-a-time course with worked examples, labs,
checks, teaching notes, saved progress, and a final challenge.

**Live site:** https://mathcourseapp.vercel.app  
**Study hub:** https://mathcourseapp.vercel.app/study.html  
**Source:** https://github.com/Anonymousyasin/math-course  
**Local:** `http://localhost:8000`

The **Study Hub** (`study.html`) turns the course catalog into a personal
learning environment: adaptive practice with mastery tracking, spaced
revision, a mistake notebook, proof exercises, a research notebook, and an
interactive knowledge graph of the curriculum. It is local-first and needs no
account. See [`docs/STUDY-HUB.md`](docs/STUDY-HUB.md) and
[`docs/UPGRADE-PLAN.md`](docs/UPGRADE-PLAN.md).

---

## Catalog

Subjects are organized into six levels, from beginner to ultra advanced:

| Level | Subjects | What it covers |
| --- | ---: | --- |
| Early Foundations (K–5) | 32 | Counting, place value, fractions, decimals, shapes, measurement, early data |
| Middle School (6–8) | 36 | Integers, ratios, pre-algebra, linear equations, intro geometry, probability |
| High School (9–12) | 48 | Algebra I–II, geometry, trigonometry, precalculus, AP calculus, statistics, olympiad |
| Undergraduate | 99 | Calculus I–III, linear algebra, analysis, abstract algebra, topology, probability, optimization |
| Graduate | 147 | Measure theory, algebraic geometry, Lie theory, PDEs, stochastic processes, advanced statistics |
| Research & Ultra Advanced | 124 | Arithmetic geometry, perfectoid spaces, homotopy theory, mirror symmetry, quantum field theory |

Each subject is tagged with one of 12 topic strands: Number, Number Theory,
Algebra, Geometry, Analysis, Probability & Statistics, Discrete Mathematics,
Logic & Foundations, Applied Mathematics, Olympiad, Integrated, and
History & Philosophy.

### How the catalog was curated

- **School levels:** aligned with Common Core / K–12 progressions and Khan
  Academy's course ladder (Early Math → Arithmetic → Pre-Algebra → Algebra →
  Geometry → Trigonometry → Precalculus → Calculus → Multivariable Calculus →
  Differential Equations → Linear Algebra).
- **University levels:** modeled on standard mathematics major requirements
  (MIT Course 18 and comparable programs): calculus, linear algebra, analysis,
  algebra, differential equations, probability/statistics, and electives.
- **Research level:** organized around the **AMS Mathematics Subject
  Classification 2020 (MSC2020)** — 63 two-digit categories and 529 three-digit
  classes — and the standard glossary of mathematical areas.

The result is a curriculum map rather than a random list — students can see how
arithmetic connects upward to algebra, analysis, topology, and modern research.

---

## Features

- 🔍 **Instant search** across all 486 subjects, levels, and topic strands
- 🎚️ **Level filters** with live counts (All / Foundations → Research)
- 🌗 **Light & dark themes** with saved preference
- ⌨️ **Keyboard shortcuts** — press `/` to search, `Esc` to clear
- 📱 **Mobile-first responsive layout** — touch-friendly targets, safe-area
  support, and no input zoom on iOS
- ⚡ **Zero dependencies** — static HTML, CSS, and vanilla JS
- 🧭 **Accessible** — semantic sections, keyboard focus states, ARIA labels,
  reduced-motion support
- 🎓 **Four full courses** — Counting & Number Sense (9 modules, 8 labs,
  19 check questions), Place Value (8 modules, 3 labs, 16 check questions),
  Addition & Subtraction (8 modules, 4 labs, 16 check questions), and
  Multiplication & Division (8 modules, 4 labs, 16 check questions), each with
  worked examples, practice with answers, teaching notes, a 6-question final
  challenge, glossary, research notes, and browser-saved progress
- 🗺️ **Guided navigation** — course map, deep links (`#module-3`), previous and
  next controls, and a resume button that opens the first unfinished module

The Counting & Number Sense, Place Value, Addition & Subtraction, and
Multiplication & Division cards open their courses. Other subject cards are placeholders for now: clicking one shows
a “coming soon” notice. The catalog is the foundation for the remaining course
pages, lessons, and exercises.

### Counting & Number Sense course

Open the card on the catalog, or go directly to
`courses/counting-and-number-sense.html`. The course shows one module at a
time; deep links such as `#module-4` open that module directly.

| Module | Interactive |
| --- | --- |
| 01 · Counting principles | Firefly counting jar |
| 02 · Subitizing | Flash-pattern ten-frame |
| 03 · Compare & order | Balance challenge |
| 04 · Place value | Base-ten builder with regrouping |
| 05 · Number line | Draggable benchmark line |
| 06 · Parts & wholes | Make-ten number bonds |
| 07 · Skip counting | Interactive hundreds chart |
| 08 · Estimation | Estimation jar + rounding |
| 09 · Real-world number sense | Worked market problem, then the final challenge |

Progress is stored under `mathcourse-counting-progress-v1` in `localStorage`.
The course reuses the catalog’s `mathcourse-theme` preference.

### Place Value course

Open the card on the catalog, or go directly to `courses/place-value.html`.
Like the Counting course, it shows one module at a time and supports deep links
such as `#module-5`.

| Module | Interactive |
| --- | --- |
| 01 · Every digit has a job | Digit explorer: place and value |
| 02 · Bundle ten | Base-ten builder with regrouping |
| 03 · Tens and ones | Hands-on grouping practice |
| 04 · Hundreds and thousands | Periods and comma reading |
| 05 · Three ways to write a number | Standard, expanded, word form |
| 06 · Compare and order by place | Place-value comparison lab |
| 07 · Regroup, rename, reuse | Equivalent-name practice |
| 08 · Place value at work | Real-world data reasoning |

Progress is stored under `mathcourse-place-value-progress-v1`. The courses keep
separate progress records.

### Addition & Subtraction course

Open the card on the catalog, or go directly to
`courses/addition-and-subtraction.html`. It supports deep links such as
`#module-4`.

| Module | Interactive |
| --- | --- |
| 01 · Join and take away | Act-out practice with counters |
| 02 · Fact families | Fact-family finder |
| 03 · Make ten and doubles | Tap-to-fill ten-frame |
| 04 · Adding by place value | Expanded-form practice |
| 05 · Subtracting by place value | Expanded-form practice |
| 06 · Carrying | Step-by-step column addition |
| 07 · Borrowing | Step-by-step column subtraction |
| 08 · Word problems | Structure-sorting practice |

Progress is stored under `mathcourse-addition-subtraction-progress-v1`.

### Multiplication & Division course

Open the card on the catalog, or go directly to
`courses/multiplication-and-division.html`. It supports deep links such as
`#module-3`.

| Module | Interactive |
| --- | --- |
| 01 · Equal groups | Groups-and-size builder |
| 02 · Arrays | Row/column array builder |
| 03 · Times tables | Derive-from-pattern practice |
| 04 · Sharing and grouping | Story sorting practice |
| 05 · Fact families | ×/÷ fact-family finder |
| 06 · Multiplying by place | Expanded-form practice |
| 07 · Remainders | Group-making remainder lab |
| 08 · Word problems | Structure-sorting practice |

Progress is stored under `mathcourse-multiplication-division-progress-v1`.

### Course illustrations

The Counting course ships with ten custom SVG illustrations in
`assets/images/counting/`, the Place Value course with nine in
`assets/images/place-value/`, the Addition & Subtraction course with nine in
`assets/images/addition-subtraction/`, and the Multiplication & Division course
with nine in `assets/images/multiplication-division/`. Each `<img>` displays its SVG
immediately and probes for a matching PNG, so AI-generated replacements can be
dropped in without code changes or a broken-image flash. Detailed,
palette-matched prompts for the Counting images are in
[`IMAGE-PROMPTS.md`](IMAGE-PROMPTS.md).

---

## Study Hub

Open `study.html` (or the **Study hub** link in the catalog header). The hub
includes:

- **Adaptive problem engine** — 31 parameterized question families across
  arithmetic, fractions, decimals, percent, algebra, geometry, calculus, set
  theory, logic, linear algebra, and probability. Every generated question is
  validated and independently verified where possible.
- **Assessment & mastery** — per-topic mastery from weighted accuracy,
  difficulty, hints, repetition, and retention; never from speed.
- **Spaced repetition** — scheduled reviews with a daily revision queue.
- **Mistake notebook** — wrong answers with error categories, occurrence
  counts, explanations, and retry links.
- **Research infrastructure** — a LaTeX-subset → MathML renderer, a statement
  registry (definitions through open problems), proof exercises with honest
  verification labels, and a research notebook.
- **Knowledge graph** — curriculum → level → subject → module/topic → concept,
  with prerequisite/dependent chains and learning-path generation.

Data is stored in `localStorage` under `mathcourse.v2.*`. Existing course
progress keys are imported on first run and never modified. Backups, JSON
export/import, and restore are available on the **Data** tab.

## Run locally

```bash
# Python 3
python3 -m http.server 8000

# or Node.js
npx serve .

# or PHP
php -S localhost:8000
```

Then open **http://localhost:8000**.

---

## Deploy

The site is hosted on Vercel as a static project with no build step:

```bash
vercel --prod
```

Production: **https://mathcourseapp.vercel.app**

---

## Project structure

```
math-course/
├── index.html          # Catalog shell, hero, search, footer
├── style.css           # Design system, responsive layout, dark mode
├── data.js             # The full subject catalog (levels → subjects → strands)
├── app.js              # Rendering, search/filtering, theme, interactions
├── study.html          # Study hub (practice, review, notebook, graph, library)
├── study.css           # Study hub layout and components
├── js/
│   ├── core/           # Schema, local storage + migrations, event bus
│   ├── content/        # MathML renderer, statements, proofs, notebook
│   ├── data/           # Concepts, graph links, statements, proofs
│   ├── engines/        # Question generators, problem engine, assessment
│   ├── graph/          # Graph model, algorithms, canvas view
│   └── ui/             # Study hub views and DOM helpers
├── docs/
│   ├── UPGRADE-PLAN.md # Architecture and scope
│   └── STUDY-HUB.md    # User and developer guide
├── courses/
│   ├── counting-and-number-sense.html
│   ├── place-value.html
│   ├── addition-and-subtraction.html
│   └── multiplication-and-division.html
├── course.css          # Course components: labs, quizzes, controls
├── course-reader.css   # Reading edition: single-module layout and typography
├── course.js           # Router, progress, labs, quiz engine, image fallback
├── place-value.css     # Place Value charts, digit explorer, comparison lab
├── place-value.js      # Place Value labs
├── addition-subtraction.css  # Fact families, column math, ten-frame lab
├── addition-subtraction.js   # Addition & Subtraction labs
├── multiplication-division.css # Array/remainder labs, fact families
├── multiplication-division.js  # Multiplication & Division labs
├── assets/
│   └── images/
│       ├── counting/   # 10 SVG illustrations (+ generated PNG replacements)
│       ├── place-value/ # 9 SVG illustrations (+ generated PNG replacements)
│       ├── addition-subtraction/ # 9 SVG illustrations (+ PNG replacements)
│       └── multiplication-division/ # 9 SVG illustrations (+ PNG replacements)
├── IMAGE-PROMPTS.md    # Brand-consistent prompts for all course images
└── README.md
```

### Adding or editing subjects

Open `data.js` and add a `[name, strand]` pair to the relevant level:

```js
["Hyperbolic Geometry", "Geometry"],
```

Counts, filters, and the catalog totals update automatically.

---

## Roadmap

- [x] First complete course page: Counting & Number Sense
- [x] Second complete course page: Place Value
- [x] Third complete course page: Addition & Subtraction
- [x] Fourth complete course page: Multiplication & Division
- [x] Interactive labs, module checks, and saved progress
- [x] Study hub: adaptive practice, mastery, revision, notebook, knowledge graph
- [ ] Course pages for the remaining subjects
- [ ] Learning paths across levels
- [ ] Lessons, worked examples, and practice exercises for every course
- [ ] Exam-prep tracks (JEE, SAT, A-Level, Olympiad)
- [ ] Search by prerequisites and difficulty

---

## Contributing

Found a missing subject or a taxonomy mistake? Open an issue or pull request:
https://github.com/Anonymousyasin/math-course/issues

Please include a source or standard curriculum reference when suggesting
additions.

---

## License

MIT
