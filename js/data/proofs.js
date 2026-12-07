/*
 * Proof exercises. Each exercise is data: steps plus tasks. The proof engine
 * checks them; no task logic lives here.
 */
(function (global) {
  "use strict";
  const P = global.MC.Proof;

  P.define({
    id: "proof:sqrt2-irrational",
    title: "√2 is irrational",
    subject: "Real analysis",
    method: "contradiction",
    concepts: ["concept:irrational-number", "concept:proof-by-contradiction", "concept:parity"],
    statement: "Prove that √2 is irrational.",
    steps: [
      { id: "s1", text: "Assume √2 is rational: √2 = p/q with integers p, q, q ≠ 0, and p/q in lowest terms.", role: "assumption" },
      { id: "s2", text: "Squaring gives 2 = p²/q², so p² = 2q².", role: "step" },
      { id: "s3", text: "Then p² is even, so p is even. Write p = 2k.", role: "step" },
      { id: "s4", text: "Substituting gives 4k² = 2q², so q² = 2k².", role: "step" },
      { id: "s5", text: "Then q² is even, so q is even.", role: "step" },
      { id: "s6", text: "But p and q are both even, contradicting that p/q is in lowest terms.", role: "contradiction" },
      { id: "s7", text: "Therefore √2 is irrational.", role: "conclusion" },
    ],
    tasks: [
      {
        type: "complete-step",
        prompt: "Step s3 says: p² is even, so p is even. Justify that step.",
        answer: "If p were odd, p = 2k + 1, so p² = 4k² + 4k + 1 would be odd. Since p² is even, p must be even.",
        accepted: [
          "the square of an odd number is odd, so p cannot be odd",
          "odd squared is odd, therefore p is even",
        ],
        hints: [
          "Try the contrapositive: what if p were odd?",
          "An odd number has the form 2k + 1.",
          "Square 2k + 1 and look at the parity of the result.",
        ],
        explanation:
          "The contrapositive of “p² even ⇒ p even” is “p odd ⇒ p² odd,” which is easy to check by expanding (2k+1)².",
        difficulty: "advanced",
      },
      {
        type: "order-steps",
        prompt: "Put the core of the proof in a valid order.",
        answer: ["s1", "s2", "s3", "s4", "s5", "s6"],
        hints: [
          "Start by assuming what you want to disprove.",
          "Each step should use the previous one.",
          "The contradiction comes last.",
        ],
        explanation:
          "Assume a lowest-terms fraction, square, derive that both parts are even, and contradict lowest terms.",
      },
    ],
  });

  P.define({
    id: "proof:sum-first-n",
    title: "1 + ⋯ + n = n(n+1)/2",
    subject: "Discrete mathematics",
    method: "induction",
    concepts: ["concept:induction", "concept:algebraic-manipulation"],
    statement: "Prove that 1 + 2 + ⋯ + n = n(n+1)/2 for every n ≥ 1.",
    steps: [
      { id: "i1", text: "Base case n = 1: the left side is 1 and the right side is 1(2)/2 = 1.", role: "base" },
      { id: "i2", text: "Inductive hypothesis: assume 1 + ⋯ + n = n(n+1)/2 for some n ≥ 1.", role: "hypothesis" },
      { id: "i3", text: "Then $1 + \\cdots + n + (n+1) = \\frac{n(n+1)}{2} + (n+1)$.", role: "step" },
      { id: "i4", text: "This simplifies to $\\frac{(n+1)(n+2)}{2}$, which is the formula with $n+1$ in place of $n$.", role: "step" },
      { id: "i5", text: "By induction, the formula holds for all n ≥ 1.", role: "conclusion" },
    ],
    tasks: [
      {
        type: "complete-step",
        prompt: "Complete the algebra in step i4: n(n+1)/2 + (n+1) = ?",
        answer: "(n+1)(n+2)/2",
        previous: "n(n+1)/2 + (n+1)",
        verify: "algebra",
        accepted: ["((n+1)(n+2))/2", "(n+1)*(n+2)/2"],
        hints: [
          "Factor out (n+1).",
          "n/2 + 1 = (n+2)/2.",
          "Multiply the two parts back out to check.",
        ],
        explanation:
          "n(n+1)/2 + (n+1) = (n+1)(n/2 + 1) = (n+1)(n+2)/2.",
        difficulty: "advanced",
      },
      {
        type: "complete-step",
        prompt: "What is the base case, and why is it needed?",
        answer: "At n = 1 both sides equal 1, so the statement holds; induction needs a starting point.",
        accepted: ["n=1 gives 1 = 1", "the base case anchors the induction"],
        hints: [
          "Substitute n = 1 into both sides.",
          "Induction propagates truth from one case to the next.",
          "Without a true starting case, the chain has no anchor.",
        ],
        explanation:
          "With the base case true and the inductive step valid, every case follows.",
        difficulty: "intermediate",
      },
    ],
  });

  P.define({
    id: "proof:infinitely-many-primes",
    title: "Infinitely many primes",
    subject: "Number theory",
    method: "contradiction",
    concepts: ["concept:prime", "concept:proof-by-contradiction"],
    statement: "Prove that there are infinitely many prime numbers.",
    steps: [
      { id: "p1", text: "Suppose, for contradiction, that there are finitely many primes: p₁, …, pₙ.", role: "assumption" },
      { id: "p2", text: "Consider $N = p_1 p_2 \\cdots p_n + 1$.", role: "construction" },
      { id: "p3", text: "For each pᵢ, N leaves remainder 1, so no pᵢ divides N.", role: "step" },
      { id: "p4", text: "But N > 1 has a prime factor by the fundamental theorem of arithmetic.", role: "step" },
      { id: "p5", text: "That prime factor is not in the list, contradicting completeness.", role: "contradiction" },
      { id: "p6", text: "Therefore there are infinitely many primes.", role: "conclusion" },
    ],
    tasks: [
      {
        type: "order-steps",
        prompt: "Order the proof correctly.",
        answer: ["p1", "p2", "p3", "p4", "p5", "p6"],
        explanation:
          "Assume finiteness, build N, show no listed prime divides it, yet it must have a prime factor, and reach a contradiction.",
      },
      {
        type: "complete-step",
        prompt: "Why does no pᵢ divide N = p₁⋯pₙ + 1?",
        answer: "Because N leaves remainder 1 when divided by any pᵢ; a divisor would have to divide 1 as well.",
        accepted: [
          "N is one more than a multiple of each prime, so the remainder is 1",
          "if a prime divided both the product and N it would divide 1",
        ],
        hints: [
          "The product p₁⋯pₙ is divisible by every pᵢ.",
          "N is that product plus one.",
          "A number that divides N and the product would divide their difference, 1.",
        ],
        explanation:
          "Common divisors are preserved under subtraction, and no prime divides 1.",
        difficulty: "advanced",
      },
    ],
  });

  P.define({
    id: "proof:flawed-cancellation",
    title: "Find the error: 1 = 2",
    subject: "Algebra",
    method: "direct",
    concepts: ["concept:algebraic-manipulation", "concept:counterexample"],
    statement: "The following “proof” claims that 1 = 2. Identify the invalid step.",
    steps: [
      { id: "f1", text: "Let a = b.", role: "assumption" },
      { id: "f2", text: "Multiply both sides by a: a² = ab.", role: "step" },
      { id: "f3", text: "Subtract b²: a² − b² = ab − b².", role: "step" },
      { id: "f4", text: "Factor: (a − b)(a + b) = b(a − b).", role: "step" },
      { id: "f5", text: "Divide both sides by (a − b): a + b = b.", role: "step" },
      { id: "f6", text: "Since a = b, 2b = b, so 2 = 1.", role: "conclusion" },
    ],
    tasks: [
      {
        type: "identify-error",
        prompt: "Which step is invalid?",
        answer: "f5",
        hints: [
          "Which step divides by an expression?",
          "What is the value of a − b given a = b?",
          "Division by zero is never allowed.",
        ],
        explanation:
          "In step f5 we divide by a − b, but a = b means a − b = 0. Division by zero is invalid, so the conclusion does not follow.",
        difficulty: "intermediate",
      },
    ],
  });

  P.define({
    id: "proof:solve-linear",
    title: "Solve 3x + 5 = 20",
    subject: "Algebra",
    method: "direct",
    concepts: ["concept:equation", "concept:inverse-operations"],
    statement: "Solve 3x + 5 = 20, justifying each step.",
    steps: [
      { id: "l1", text: "Start with $3x + 5 = 20$.", role: "given" },
      { id: "l2", text: "Subtract 5 from both sides: $3x = 15$.", role: "step" },
      { id: "l3", text: "Divide both sides by 3: $x = 5$.", role: "step" },
      { id: "l4", text: "Check: $3(5) + 5 = 20$.", role: "check" },
    ],
    tasks: [
      {
        type: "complete-step",
        prompt: "Subtract 5 from both sides of $3x + 5 = 20$.",
        previous: "3x + 5 = 20",
        answer: "3x = 15",
        verify: "equation",
        hints: [
          "Do the same thing to both sides.",
          "$5 - 5 = 0$ and $20 - 5 = 15$.",
          "The equation becomes $3x = 15$.",
        ],
        explanation: "Subtracting the same quantity from both sides preserves the solution set.",
        difficulty: "easy",
      },
      {
        type: "complete-step",
        prompt: "Divide both sides of $3x = 15$ by 3.",
        previous: "3x = 15",
        answer: "x = 5",
        verify: "equation",
        hints: [
          "Divide each side by the coefficient of x.",
          "$15 \\div 3 = 5$.",
          "The equation becomes $x = 5$.",
        ],
        explanation: "Dividing both sides by the same nonzero number preserves the solution set.",
        difficulty: "easy",
      },
    ],
  });

  P.define({
    id: "proof:demorgan",
    title: "De Morgan's law",
    subject: "Logic",
    method: "direct",
    concepts: ["concept:proposition", "concept:logic-connective", "concept:equivalence"],
    statement: "Show that $\\neg(P \\land Q)$ is logically equivalent to $\\neg P \\lor \\neg Q$.",
    steps: [
      { id: "d1", text: "Consider $\\neg(P \\land Q)$: it is false exactly when $P \\land Q$ is true.", role: "reasoning" },
      { id: "d2", text: "$P \\land Q$ is true exactly when both $P$ and $Q$ are true.", role: "reasoning" },
      { id: "d3", text: "So $\\neg(P \\land Q)$ is true exactly when at least one of $P$, $Q$ is false.", role: "step" },
      { id: "d4", text: "That is exactly the meaning of $\\neg P \\lor \\neg Q$.", role: "step" },
      { id: "d5", text: "The two propositions have the same truth value in every case, so they are equivalent.", role: "conclusion" },
    ],
    tasks: [
      {
        type: "complete-step",
        prompt: "Complete the equivalence: $\\neg(P \\land Q) \\equiv$ ?",
        previous: "¬(P ∧ Q)",
        answer: "¬P ∨ ¬Q",
        verify: "logic",
        hints: [
          "When is the left side false?",
          "It is false when both P and Q are true.",
          "Therefore it is true when P is false or Q is false.",
        ],
        explanation: "The exhaustive truth table confirms the two propositions agree in all four cases.",
        difficulty: "intermediate",
      },
    ],
  });


  P.define({
    id: "proof:set-subset-transitive",
    title: "Subset is transitive",
    subject: "Set theory",
    method: "direct",
    concepts: ["concept:set", "concept:subset", "concept:direct-proof"],
    statement: "Prove: if $A \\subseteq B$ and $B \\subseteq C$, then $A \\subseteq C$.",
    steps: [
      { id: "t1", text: "Assume $A \\subseteq B$ and $B \\subseteq C$.", role: "assumption" },
      { id: "t2", text: "Let $x \\in A$ be arbitrary.", role: "step" },
      { id: "t3", text: "Since $A \\subseteq B$, $x \\in B$.", role: "step" },
      { id: "t4", text: "Since $B \\subseteq C$, $x \\in C$.", role: "step" },
      { id: "t5", text: "Every element of $A$ is in $C$, so $A \\subseteq C$.", role: "conclusion" },
    ],
    tasks: [
      {
        type: "deduce",
        prompt: "From $A \\subseteq B$ and $B \\subseteq C$, what follows?",
        premises: ["A ⊆ B", "B ⊆ C"],
        answer: "A ⊆ C",
        accepted: ["A is a subset of C"],
        hints: [
          "Follow one element: if x is in A, where else is it?",
          "x ∈ A implies x ∈ B, and x ∈ B implies x ∈ C.",
          "That is exactly the meaning of A ⊆ C.",
        ],
        explanation:
          "Subset is transitive: membership propagates along the chain.",
        difficulty: "intermediate",
      },
    ],
  });

  P.define({
    id: "proof:modus-ponens",
    title: "Modus ponens",
    subject: "Logic",
    method: "direct",
    concepts: ["concept:proposition", "concept:logic-connective", "concept:direct-proof"],
    statement: "From $P \\to Q$ and $P$, conclude $Q$.",
    steps: [
      { id: "m1", text: "We are given $P \\to Q$: if $P$ is true then $Q$ is true.", role: "assumption" },
      { id: "m2", text: "We are given $P$ is true.", role: "assumption" },
      { id: "m3", text: "Applying the implication to the true statement $P$, $Q$ must be true.", role: "step" },
      { id: "m4", text: "Therefore $Q$.", role: "conclusion" },
    ],
    tasks: [
      {
        type: "deduce",
        prompt: "What follows from $P \\to Q$ and $P$?",
        premises: ["P → Q", "P"],
        answer: "Q",
        hints: [
          "The implication says: whenever P holds, Q holds.",
          "P is known to hold.",
          "So Q holds.",
        ],
        explanation:
          "This inference is called modus ponens. Its truth table has no case where both premises are true and Q is false.",
        difficulty: "easy",
      },
    ],
  });

})(typeof window !== "undefined" ? window : globalThis);
