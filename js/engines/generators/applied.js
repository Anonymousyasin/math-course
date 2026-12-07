/*
 * Applied question families: multi-step arithmetic, two-step word problems,
 * and error identification.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const G = MC.Generators;

  /* ------------------------------------------------------------------ */
  /* Multi-step arithmetic                                              */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.multiStep",
    subject: "Arithmetic",
    topic: "Order of operations",
    objective: "Evaluate a multi-step expression",
    concepts: ["concept:order-of-operations", "concept:addition", "concept:multiplication"],
    difficulties: ["easy", "intermediate"],
    generate(rng, difficulty) {
      const a = rng.int(2, difficulty === "intermediate" ? 7 : 5);
      const b = rng.int(2, 9);
      const c = rng.int(2, 9);
      const d = rng.int(1, 9);
      const value = a * (b + c) - d;
      return G.buildNumeric(rng, {
        prompt: `Evaluate ${a} × (${b} + ${c}) − ${d}.`,
        type: "multi-step",
        value,
        display: String(value),
        difficulty,
        estimatedSeconds: 50,
        objective: "Apply the order of operations",
        hints: [
          "Parentheses first.",
          `${b} + ${c} = ${b + c}.`,
          `Then ${a} × ${b + c} = ${a * (b + c)}, and finally subtract ${d}.`,
        ],
        steps: [
          { title: "Parentheses", detail: `${b} + ${c} = ${b + c}.` },
          { title: "Multiply", detail: `${a} × ${b + c} = ${a * (b + c)}.` },
          { title: "Subtract", detail: `${a * (b + c)} − ${d} = ${value}.` },
        ],
        explanation: `${a} × (${b} + ${c}) − ${d} = ${a} × ${b + c} − ${d} = ${value}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) × \((\d+) \+ (\d+)\) − (\d+)/);
      if (!match) return false;
      const [a, b, c, d] = match.slice(1).map(Number);
      return a * (b + c) - d === q.answer.value;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Two-step word problem                                              */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "wordProblems.twoStep",
    subject: "Arithmetic",
    topic: "Word problems",
    objective: "Solve a two-step real-world problem",
    concepts: ["concept:multiplication", "concept:subtraction", "concept:problem-solving"],
    difficulties: ["easy", "intermediate"],
    generate(rng, difficulty) {
      const boxes = rng.int(2, difficulty === "intermediate" ? 8 : 6);
      const per = rng.int(3, 9);
      const sold = rng.int(1, Math.min(9, boxes * per - 1));
      const left = boxes * per - sold;
      return G.buildNumeric(rng, {
        prompt: `A shop has ${boxes} boxes with ${per} pencils in each. It sells ${sold} pencils. How many pencils are left?`,
        type: "word-problem",
        value: left,
        display: String(left),
        unit: "pencils",
        difficulty,
        estimatedSeconds: 65,
        objective: "Choose operations for a two-step story",
        hints: [
          "First find how many pencils there are in all.",
          `${boxes} × ${per} = ${boxes * per}.`,
          `Then subtract the ${sold} sold.`,
        ],
        steps: [
          { title: "Total pencils", detail: `${boxes} × ${per} = ${boxes * per}.` },
          { title: "Remove the sold", detail: `${boxes * per} − ${sold} = ${left}.` },
        ],
        explanation: `${boxes} × ${per} = ${boxes * per} pencils in all, and ${boxes * per} − ${sold} = ${left} left.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) boxes with (\d+) pencils.*sells (\d+)/);
      if (!match) return false;
      const [boxes, per, sold] = match.slice(1).map(Number);
      return boxes * per - sold === q.answer.value;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Error identification                                               */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.errorIdentification",
    subject: "Arithmetic",
    topic: "Division with remainders",
    objective: "Check a division claim for a valid remainder",
    concepts: ["concept:division", "concept:remainder"],
    difficulties: ["intermediate"],
    generate(rng) {
      const divisor = rng.int(3, 9);
      const quotient = rng.int(2, 9);
      const trueRemainder = rng.int(0, divisor - 1);
      const dividend = divisor * quotient + trueRemainder;
      const hasError = rng() < 0.5;
      const claimedRemainder = hasError
        ? trueRemainder + divisor
        : trueRemainder;
      const claimedQuotient = quotient;
      const correct = hasError
        ? "The remainder is not less than the divisor."
        : "Nothing is wrong.";
      return G.buildChoice(rng, {
        prompt: `A student writes ${dividend} ÷ ${divisor} = ${claimedQuotient} remainder ${claimedRemainder}. What is wrong?`,
        correct,
        distractors: [
          { label: "The quotient must be less than the remainder.", errorTag: "quotient-remainder-confusion" },
          { label: "The remainder must be greater than the divisor.", errorTag: "reversed-rule" },
        ],
        difficulty: "intermediate",
        estimatedSeconds: 45,
        objective: "Apply the rule remainder < divisor",
        hints: [
          "Check the remainder against the divisor.",
          "A remainder of the divisor's size would make another full group.",
          `Here the divisor is ${divisor} and the claimed remainder is ${claimedRemainder}.`,
        ],
        steps: [
          { title: "Recompute", detail: `${dividend} ÷ ${divisor} = ${quotient} remainder ${trueRemainder}.` },
          { title: "Compare", detail: `The claimed remainder is ${claimedRemainder}.` },
          { title: "Rule", detail: "The remainder must always be less than the divisor." },
        ],
        explanation: hasError
          ? `${dividend} ÷ ${divisor} is ${quotient} remainder ${trueRemainder}, not remainder ${claimedRemainder}: the remainder cannot be ≥ ${divisor}.`
          : `${dividend} ÷ ${divisor} = ${quotient} remainder ${trueRemainder} is correct: ${trueRemainder} < ${divisor}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) ÷ (\d+) = (\d+) remainder (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const dividend = Number(match[1]);
      const divisor = Number(match[2]);
      const qClaim = Number(match[3]);
      const rClaim = Number(match[4]);
      const valid = divisor * qClaim + rClaim === dividend && rClaim < divisor;
      return correct.label === (valid ? "Nothing is wrong." : "The remainder is not less than the divisor.");
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
