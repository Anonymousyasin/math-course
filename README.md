# MathCourse

A comprehensive, searchable catalog of **486 mathematics subjects** — from early
arithmetic to research-level mathematics. Built with plain HTML, CSS, and
JavaScript, with no build step and no dependencies.

**Live preprint:** https://github.com/Anonymousyasin/math-course  
**Local:** `http://localhost:8000`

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

Subject cards are placeholders for now: clicking one shows a “coming soon”
notice. The catalog is the foundation for future course pages, lessons,
exercises, and progress tracking.

---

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

## Project structure

```
math-course/
├── index.html    # Page shell, hero, search, footer
├── style.css     # Design system, responsive layout, dark mode
├── data.js       # The full subject catalog (levels → subjects → strands)
├── app.js        # Rendering, search/filtering, theme, interactions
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

- [ ] Individual subject pages with syllabi and prerequisites
- [ ] Learning paths across levels
- [ ] Lessons, worked examples, and practice exercises
- [ ] Progress tracking and bookmarks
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
