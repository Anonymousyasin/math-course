/*
 * Mathematical statement registry data.
 * Each entry is a structured statement; no application logic lives here.
 */
(function (global) {
  "use strict";
  const S = global.MC.Statements;

  S.define({
    id: "statement:definition-group",
    type: "definition",
    title: "Group",
    subject: "Abstract algebra",
    concepts: ["concept:group", "concept:binary-operation"],
    body:
      "A group is a set G together with a binary operation · such that the operation is associative, has an identity element, and every element has an inverse.",
    latex:
      "\\forall a,b,c \\in G:\\ (a \\cdot b) \\cdot c = a \\cdot (b \\cdot c);\\ \\exists e:\\ e \\cdot a = a;\\ \\forall a\\ \\exists a^{-1}:\\ a \\cdot a^{-1} = e",
  });

  S.define({
    id: "statement:definition-limit",
    type: "definition",
    title: "Limit of a sequence",
    subject: "Real analysis",
    concepts: ["concept:limit", "concept:sequence", "concept:epsilon-delta"],
    body:
      "A sequence (aₙ) converges to L if for every ε > 0 there is an N such that for all n ≥ N, |aₙ − L| < ε.",
    latex:
      "\\lim_{n \\to \\infty} a_n = L \\iff \\forall \\varepsilon > 0\\ \\exists N\\ \\forall n \\ge N:\\ |a_n - L| < \\varepsilon",
  });

  S.define({
    id: "statement:definition-continuity",
    type: "definition",
    title: "Continuity at a point",
    subject: "Real analysis",
    concepts: ["concept:limit", "concept:continuity"],
    body:
      "A function f is continuous at a if f(a) is defined, the limit as x approaches a exists, and the limit equals f(a).",
    latex:
      "\\lim_{x \\to a} f(x) = f(a)",
  });

  S.define({
    id: "statement:definition-prime",
    type: "definition",
    title: "Prime number",
    subject: "Number theory",
    concepts: ["concept:prime", "concept:factorization"],
    body:
      "A prime is a whole number greater than 1 whose only positive divisors are 1 and itself.",
    latex: "p \\text{ prime} \\iff p > 1 \\text{ and } (d \\mid p \\Rightarrow d = 1 \\text{ or } d = p)",
  });

  S.define({
    id: "statement:axiom-induction",
    type: "axiom",
    title: "Principle of mathematical induction",
    subject: "Foundations",
    concepts: ["concept:induction", "concept:natural-numbers"],
    body:
      "If a property holds for 1 and, whenever it holds for n it holds for n + 1, then it holds for every natural number.",
    latex:
      "\\left(P(1) \\land \\forall n\\,(P(n) \\Rightarrow P(n+1))\\right) \\Rightarrow \\forall n\\, P(n)",
  });

  S.define({
    id: "statement:axiom-field-identity",
    type: "axiom",
    title: "Additive identity axiom",
    subject: "Algebra",
    concepts: ["concept:field", "concept:axiom"],
    body: "There exists an element 0 such that for every element a, a + 0 = a.",
    latex: "\\exists 0\\ \\forall a:\\ a + 0 = a",
  });

  S.define({
    id: "statement:proposition-even-sum",
    type: "proposition",
    title: "The sum of two even integers is even",
    subject: "Number theory",
    concepts: ["concept:parity", "concept:direct-proof"],
    body:
      "If m and n are even, then m + n is even.",
    latex: "m = 2a,\\ n = 2b \\Rightarrow m + n = 2(a+b)",
  });

  S.define({
    id: "statement:lemma-even-square",
    type: "lemma",
    title: "If n² is even then n is even",
    subject: "Number theory",
    concepts: ["concept:parity", "concept:contrapositive"],
    body:
      "The contrapositive is easier: if n is odd, n = 2k + 1, so n² = 4k² + 4k + 1 is odd.",
    latex: "n^2 \\equiv 0 \\pmod{2} \\Rightarrow n \\equiv 0 \\pmod{2}",
  });

  S.define({
    id: "statement:theorem-infinite-primes",
    type: "theorem",
    title: "There are infinitely many primes",
    subject: "Number theory",
    concepts: ["concept:prime", "concept:proof-by-contradiction"],
    body:
      "Suppose there were finitely many primes p₁, …, pₙ. Then N = p₁⋯pₙ + 1 leaves remainder 1 when divided by any pᵢ, so it has a prime factor not in the list. Contradiction.",
    latex: "N = p_1 p_2 \\cdots p_n + 1",
    references: ["statement:reference-euclid"],
  });

  S.define({
    id: "statement:theorem-pythagoras",
    type: "theorem",
    title: "Pythagorean theorem",
    subject: "Geometry",
    concepts: ["concept:triangle", "concept:pythagorean-theorem"],
    body:
      "In a right triangle with legs a and b and hypotenuse c, a² + b² = c².",
    latex: "a^2 + b^2 = c^2",
  });

  S.define({
    id: "statement:theorem-ftc",
    type: "theorem",
    title: "Fundamental theorem of calculus",
    subject: "Calculus",
    concepts: ["concept:derivative", "concept:integral"],
    body:
      "If f is continuous on [a, b] and F is an antiderivative of f, then the definite integral of f from a to b equals F(b) − F(a).",
    latex:
      "\\int_a^b f(x)\\,dx = F(b) - F(a), \\quad F'(x) = f(x)",
  });

  S.define({
    id: "statement:corollary-sqrt2",
    type: "corollary",
    title: "√2 is irrational",
    subject: "Number theory",
    concepts: ["concept:irrational-number", "concept:proof-by-contradiction"],
    body:
      "If √2 = p/q in lowest terms, then 2q² = p², so p and q are both even, contradicting lowest terms.",
    latex: "\\sqrt{2} \\notin \\mathbb{Q}",
  });

  S.define({
    id: "statement:counterexample-primes",
    type: "counterexample",
    title: "Not every prime is odd",
    subject: "Number theory",
    concepts: ["concept:prime", "concept:counterexample"],
    body: "The number 2 is prime and even, so the claim “all primes are odd” fails.",
    latex: "2 \\text{ is prime and } 2 \\equiv 0 \\pmod{2}",
  });

  S.define({
    id: "statement:conjecture-collatz",
    type: "conjecture",
    title: "Collatz conjecture",
    subject: "Number theory",
    concepts: ["concept:conjecture", "concept:iteration"],
    body:
      "Starting from any positive integer and repeatedly applying n ↦ n/2 if even, 3n + 1 if odd, eventually reaches 1. Open for every starting value.",
    latex:
      "T(n) = \\begin{cases} n/2 & n \\text{ even} \\\\ 3n+1 & n \\text{ odd} \\end{cases}",
  });

  S.define({
    id: "statement:open-riemann",
    type: "open-problem",
    title: "Riemann hypothesis",
    subject: "Number theory",
    concepts: ["concept:zeta-function", "concept:prime"],
    body:
      "Every nontrivial zero of the Riemann zeta function has real part 1/2. It remains open and implies strong bounds on the distribution of primes.",
    latex: "\\zeta(s) = 0,\\ 0 < \\Re(s) < 1 \\Rightarrow \\Re(s) = \\tfrac{1}{2}",
  });

  S.define({
    id: "statement:historical-euclid",
    type: "historical-note",
    title: "Euclid's Elements",
    subject: "History of mathematics",
    concepts: ["concept:axiom", "concept:proof"],
    body:
      "Euclid's Elements (c. 300 BCE) organized earlier Greek mathematics into definitions, postulates, and proved propositions. It is the classic model of an axiomatic system.",
  });

  S.define({
    id: "statement:application-rsa",
    type: "application",
    title: "RSA encryption",
    subject: "Number theory",
    concepts: ["concept:prime", "concept:modular-arithmetic"],
    body:
      "RSA uses the difficulty of factoring a product of two large primes. Multiplying is easy; recovering the factors is believed hard.",
    latex: "n = pq,\\ \\phi(n) = (p-1)(q-1),\\ ed \\equiv 1 \\pmod{\\phi(n)}",
  });

  S.define({
    id: "statement:reference-euclid",
    type: "reference",
    title: "Euclid, Elements, Book IX, Proposition 20",
    subject: "History of mathematics",
    body: "The classic proof that there are more primes than any given finite collection.",
  });

  S.define({
    id: "statement:reference-rudin",
    type: "reference",
    title: "Rudin, Principles of Mathematical Analysis",
    subject: "Real analysis",
    body:
      "A standard undergraduate text covering the real number system, limits, continuity, and integration.",
  });
})(typeof window !== "undefined" ? window : globalThis);
