/*
 * Question-type coverage: true/false, multiple select, fill-in-the-blanks,
 * and matching, beyond the default multiple-choice and numeric families.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const G = MC.Generators;

  /* Evaluate a linear expression like "2x + 6" or "x + 3 + x + 3". */
  function evalLinear(text, x) {
    const clean = String(text).replace(/\s+/g, "").replace(/−/g, "-");
    const terms = clean.match(/[+-]?[^+-]+/g) || [];
    let total = 0;
    terms.forEach((term) => {
      if (term.includes("x")) {
        const coef = term.replace("x", "");
        total += (coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : Number(coef)) * x;
      } else {
        total += Number(term);
      }
    });
    return total;
  }

  /* ------------------------------------------------------------------ */
  /* True / False                                                       */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.trueFalse",
    subject: "Arithmetic",
    topic: "Number facts",
    objective: "Test a number sentence for truth",
    concepts: ["concept:multiplication", "concept:addition"],
    difficulties: ["beginner", "easy", "intermediate"],
    generate(rng, difficulty) {
      const a = rng.int(2, difficulty === "intermediate" ? 12 : 9);
      const b = rng.int(2, 9);
      const product = a * b;
      const truth = rng() < 0.5;
      let claimed = product;
      if (!truth) {
        claimed = rng.pick([product + b, product - a, a + b, product + 1]);
        if (claimed === product) claimed = product + 1;
      }
      return G.buildTrueFalse(rng, {
        prompt: `True or false: ${a} × ${b} = ${claimed}.`,
        value: claimed === product,
        difficulty,
        estimatedSeconds: 30,
        objective: "Decide whether a number sentence is true",
        hints: [
          "Compute the left side first.",
          `${a} × ${b} = ${product}.`,
          `Compare ${product} with ${claimed}.`,
        ],
        steps: [
          { title: "Compute", detail: `${a} × ${b} = ${product}.` },
          { title: "Compare", detail: `${product} ${claimed === product ? "=" : "≠"} ${claimed}.` },
        ],
        explanation:
          claimed === product
            ? `The sentence is true: ${a} × ${b} = ${product}.`
            : `The sentence is false: ${a} × ${b} = ${product}, not ${claimed}.`,
      });
    },
    verify(question) {
      const match = question.prompt.match(/(\d+) × (\d+) = (\d+)/);
      const correct = question.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const actual = Number(match[1]) * Number(match[2]) === Number(match[3]);
      return correct.label === (actual ? "True" : "False");
    },
  });

  /* ------------------------------------------------------------------ */
  /* Multiple select                                                    */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "algebra.multiSelect",
    subject: "Algebra",
    topic: "Equivalent expressions",
    objective: "Identify all equivalent forms of an expression",
    concepts: ["concept:expression", "concept:like-terms"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const k = rng.int(2, 6);
      const correct = [`2x + ${2 * k}`, `x + ${k} + x + ${k}`];
      const distractors = [
        { label: `2x + ${k}`, errorTag: "forgot-to-distribute" },
        { label: `2x + ${2 * k + 1}`, errorTag: "off-by-one" },
        { label: `x + ${2 * k}`, errorTag: "forgot-the-other-x" },
      ];
      return G.buildMultiSelect(rng, {
        prompt: `Select every expression equivalent to 2(x + ${k}).`,
        correct,
        distractors,
        difficulty: "easy",
        estimatedSeconds: 50,
        objective: "Distribute and recognize equivalent expressions",
        hints: [
          "Multiply each term inside the parentheses by 2.",
          `2 × x = 2x and 2 × ${k} = ${2 * k}.`,
          "An expression is equivalent if it has the same value for every x.",
        ],
        steps: [
          { title: "Distribute", detail: `2(x + ${k}) = 2x + ${2 * k}.` },
          { title: "Rewrite another way", detail: `x + ${k} + x + ${k} is the same as ${2}x + ${2 * k}.` },
          { title: "Reject the rest", detail: "Expressions with a different constant or coefficient are not equivalent." },
        ],
        explanation: `2(x + ${k}) expands to 2x + ${2 * k}, which is also x + ${k} + x + ${k}.`,
      });
    },
    verify(question) {
      const match = question.prompt.match(/2\(x \+ (\d+)\)/);
      if (!match) return false;
      const k = Number(match[1]);
      return question.choices.every((choice) => {
        const equivalent = [2, 3, 5].every((x) => evalLinear(choice.label, x) === 2 * (x + k));
        return equivalent === choice.correct;
      });
    },
  });

  /* ------------------------------------------------------------------ */
  /* Fill in the blanks                                                 */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "fractions.fillBlanks",
    subject: "Fractions",
    topic: "Equivalent fractions",
    objective: "Find a missing numerator in an equivalent fraction",
    concepts: ["concept:fraction", "concept:equivalence"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const denominator = rng.int(2, 8);
      const numerator = rng.int(1, denominator - 1);
      const factor = rng.int(2, 4);
      const missing = numerator * factor;
      return G.buildFillBlanks(rng, {
        prompt: `Fill in the blank: ${numerator}/${denominator} = ?/${denominator * factor}.`,
        blanks: [String(missing)],
        difficulty: "easy",
        estimatedSeconds: 35,
        objective: "Use the equivalence rule to find a missing part",
        hints: [
          "The denominator was multiplied by something. What was it?",
          `${denominator} × ${factor} = ${denominator * factor}.`,
          `Multiply the numerator by the same ${factor}.`,
        ],
        steps: [
          { title: "Compare denominators", detail: `${denominator} × ${factor} = ${denominator * factor}.` },
          { title: "Do the same to the numerator", detail: `${numerator} × ${factor} = ${missing}.` },
          { title: "Check", detail: `${numerator} × ${denominator * factor} = ${missing} × ${denominator}.` },
        ],
        explanation: `${numerator}/${denominator} = ${missing}/${denominator * factor} because both parts were multiplied by ${factor}.`,
      });
    },
    verify(question) {
      const match = question.prompt.match(/(\d+)\/(\d+) = \?\/(\d+)/);
      if (!match) return false;
      const [n, d, newD] = match.slice(1).map(Number);
      return n * newD === Number(question.answer.value[0]) * d;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Matching                                                           */
  /* ------------------------------------------------------------------ */

  const FORMULAS = {
    "Area of a rectangle": "length × width",
    "Area of a triangle": "½ × base × height",
    "Area of a circle": "πr²",
    "Perimeter of a rectangle": "2(length + width)",
  };

  G.define({
    id: "geometry.matching",
    subject: "Geometry",
    topic: "Area and perimeter formulas",
    objective: "Match geometric quantities with their formulas",
    concepts: ["concept:area", "concept:perimeter"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const entries = rng.shuffle(Object.entries(FORMULAS)).slice(0, 4);
      const pairs = Object.fromEntries(entries);
      return G.buildMatching(rng, {
        prompt: "Match each geometric quantity with its formula.",
        pairs,
        difficulty: "easy",
        estimatedSeconds: 60,
        objective: "Recall area and perimeter formulas",
        hints: [
          "Area measures square units inside; perimeter measures distance around.",
          "A triangle is half a rectangle with the same base and height.",
          "A circle's area uses radius squared.",
        ],
        steps: [
          { title: "Rectangle", detail: "Area = length × width; perimeter = 2(length + width)." },
          { title: "Triangle", detail: "Area = ½ × base × height." },
          { title: "Circle", detail: "Area = πr²." },
        ],
        explanation:
          "Area formulas count square units; perimeter formulas add the side lengths.",
      });
    },
    verify(question) {
      const values = Object.values(question.answer.value);
      return (
        Object.entries(question.answer.value).every(
          ([left, right]) => FORMULAS[left] === right
        ) && new Set(values).size === values.length
      );
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
