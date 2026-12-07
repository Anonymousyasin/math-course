/*
 * Arithmetic, fractions, decimals, and percent question templates.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const G = MC.Generators;

  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

  function uniqueDistractors(correct, candidates, fallback) {
    const seen = new Set([String(correct)]);
    const result = [];
    candidates.forEach((candidate) => {
      const label = String(candidate);
      if (!seen.has(label)) {
        seen.add(label);
        result.push(label);
      }
    });
    let extra = 1;
    while (result.length < 2) {
      const label = String(Number(correct) + (fallback || 0) + extra);
      if (!seen.has(label)) {
        seen.add(label);
        result.push(label);
      }
      extra += 1;
    }
    return result.slice(0, 3);
  }

  /* ------------------------------------------------------------------ */
  /* Addition                                                            */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.add",
    subject: "Arithmetic",
    topic: "Addition",
    objective: "Add whole numbers fluently",
    concepts: ["concept:addition", "concept:place-value"],
    difficulties: ["beginner", "easy", "intermediate", "advanced"],
    generate(rng, difficulty) {
      const ranges = {
        beginner: [1, 9],
        easy: [10, 99],
        intermediate: [100, 999],
        advanced: [1000, 9999],
      };
      const [min, max] = ranges[difficulty];
      const a = rng.int(min, max);
      const b = rng.int(min, max);
      const sum = a + b;
      return G.buildChoice(rng, {
        prompt: `What is ${a} + ${b}?`,
        correct: String(sum),
        distractors: uniqueDistractors(sum, [Math.max(1, sum - 10), sum + 10, Math.abs(a - b)]).map(
          (label, index) => ({
            label,
            errorTag: index === 0 ? "place-value" : index === 1 ? "off-by-ten" : "wrong-operation",
          })
        ),
        difficulty,
        estimatedSeconds: difficulty === "advanced" ? 75 : 45,
        objective: "Add whole numbers using place value",
        hints: [
          "Line up the ones digits before adding.",
          "Add ones first, then tens, then hundreds, carrying when a column passes nine.",
          `Break ${a} into its places and add each place to ${b}.`,
        ],
        steps: [
          { title: "Line up by place", detail: "Write the numbers so ones sit under ones, tens under tens." },
          { title: "Add the ones", detail: `The ones digits are ${a % 10} and ${b % 10}. Regroup if the total is ten or more.` },
          { title: "Add the remaining places", detail: "Continue left, adding any carried amount." },
          { title: "Result", detail: `${a} + ${b} = ${sum}.` },
        ],
        explanation: `${a} + ${b} = ${sum}. Adding by place keeps each digit in its correct column.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) \+ (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      return Number(match[1]) + Number(match[2]) === Number(correct.label);
    },
  });

  /* ------------------------------------------------------------------ */
  /* Subtraction                                                         */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.sub",
    subject: "Arithmetic",
    topic: "Subtraction",
    objective: "Subtract whole numbers fluently",
    concepts: ["concept:subtraction", "concept:place-value"],
    difficulties: ["beginner", "easy", "intermediate", "advanced"],
    generate(rng, difficulty) {
      const ranges = {
        beginner: [1, 9],
        easy: [10, 99],
        intermediate: [100, 999],
        advanced: [1000, 9999],
      };
      const [min, max] = ranges[difficulty];
      const a = rng.int(min, max);
      const b = rng.int(min, a);
      const difference = a - b;
      return G.buildChoice(rng, {
        prompt: `What is ${a} − ${b}?`,
        correct: String(difference),
        distractors: uniqueDistractors(difference, [
          difference + 10,
          Math.max(0, difference - 10),
          a + b,
        ]).map((label, index) => ({
          label,
          errorTag: index === 2 ? "wrong-operation" : "place-value",
        })),
        difficulty,
        estimatedSeconds: difficulty === "advanced" ? 75 : 45,
        objective: "Subtract whole numbers, regrouping when needed",
        hints: [
          "Start from the whole and subtract the part.",
          "If the top ones digit is too small, borrow one ten.",
          `Check your answer by adding it back to ${b}.`,
        ],
        steps: [
          { title: "Line up by place", detail: "Ones under ones, tens under tens." },
          { title: "Subtract the ones", detail: "Borrow a ten if the top digit is smaller." },
          { title: "Subtract the remaining places", detail: "Continue left with the regrouped values." },
          { title: "Check", detail: `${difference} + ${b} = ${a}, so the answer is correct.` },
        ],
        explanation: `${a} − ${b} = ${difference}. Adding the difference back to ${b} gives ${a}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) − (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      return Number(match[1]) - Number(match[2]) === Number(correct.label);
    },
  });

  /* ------------------------------------------------------------------ */
  /* Multiplication                                                      */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.mul",
    subject: "Arithmetic",
    topic: "Multiplication",
    objective: "Multiply whole numbers using place value",
    concepts: ["concept:multiplication", "concept:place-value"],
    difficulties: ["beginner", "easy", "intermediate", "advanced"],
    generate(rng, difficulty) {
      const ranges = {
        beginner: [1, 5],
        easy: [2, 9],
        intermediate: [10, 20],
        advanced: [21, 99],
      };
      const [min, max] = ranges[difficulty];
      const a = rng.int(min, max);
      const b = rng.int(difficulty === "advanced" ? 3 : 2, 9);
      const product = a * b;
      return G.buildChoice(rng, {
        prompt: `What is ${a} × ${b}?`,
        correct: String(product),
        distractors: uniqueDistractors(product, [
          a + b,
          product - b,
          product + a,
        ]).map((label, index) => ({
          label,
          errorTag: index === 0 ? "added-instead" : index === 1 ? "one-group-short" : "one-group-extra",
        })),
        difficulty,
        estimatedSeconds: difficulty === "advanced" ? 80 : 45,
        objective: "Multiply by decomposing into places",
        hints: [
          `Think of ${a} × ${b} as ${b} groups of ${a}.`,
          `Split ${a} into tens and ones, multiply each, and add.`,
          "Check with an estimate: the answer should be near a round product.",
        ],
        steps: [
          { title: "Expand", detail: `${a} = ${Math.floor(a / 10) * 10} + ${a % 10}.` },
          { title: "Multiply the tens", detail: `${Math.floor(a / 10) * 10} × ${b} = ${Math.floor(a / 10) * 10 * b}.` },
          { title: "Multiply the ones", detail: `${a % 10} × ${b} = ${(a % 10) * b}.` },
          { title: "Add the partial products", detail: `${Math.floor(a / 10) * 10 * b} + ${(a % 10) * b} = ${product}.` },
        ],
        explanation: `${a} × ${b} = ${product}. Multiplying each place and adding the partial products keeps the value correct.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) × (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      return Number(match[1]) * Number(match[2]) === Number(correct.label);
    },
  });

  /* ------------------------------------------------------------------ */
  /* Division                                                            */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.div",
    subject: "Arithmetic",
    topic: "Division",
    objective: "Divide whole numbers exactly",
    concepts: ["concept:division", "concept:fact-family"],
    difficulties: ["easy", "intermediate", "advanced"],
    generate(rng, difficulty) {
      const divisor = rng.int(2, difficulty === "advanced" ? 12 : 9);
      const quotient = rng.int(2, difficulty === "advanced" ? 30 : 12);
      const dividend = divisor * quotient;
      return G.buildChoice(rng, {
        prompt: `What is ${dividend} ÷ ${divisor}?`,
        correct: String(quotient),
        distractors: uniqueDistractors(quotient, [
          quotient + 1,
          quotient - 1,
          dividend - divisor,
        ]).map((label, index) => ({
          label,
          errorTag: index === 2 ? "subtracted-instead" : "off-by-one",
        })),
        difficulty,
        estimatedSeconds: 50,
        objective: "Use the inverse relationship between multiplication and division",
        hints: [
          `Ask: ${divisor} times what equals ${dividend}?`,
          "Estimate with a nearby product.",
          "Check your answer by multiplying it by the divisor.",
        ],
        steps: [
          { title: "Rewrite as a missing factor", detail: `${divisor} × ? = ${dividend}.` },
          { title: "Estimate", detail: `Try ${quotient}.` },
          { title: "Check", detail: `${divisor} × ${quotient} = ${dividend}.` },
        ],
        explanation: `${dividend} ÷ ${divisor} = ${quotient} because ${divisor} × ${quotient} = ${dividend}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) ÷ (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const dividend = Number(match[1]);
      const divisor = Number(match[2]);
      return divisor * Number(correct.label) === dividend;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Division with remainder                                             */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "arithmetic.divRemainder",
    subject: "Arithmetic",
    topic: "Division with remainders",
    objective: "Find a quotient and remainder",
    concepts: ["concept:division", "concept:remainder"],
    difficulties: ["intermediate", "advanced"],
    generate(rng, difficulty) {
      const divisor = rng.int(3, difficulty === "advanced" ? 9 : 6);
      const quotient = rng.int(3, difficulty === "advanced" ? 12 : 8);
      const remainder = rng.int(1, divisor - 1);
      const dividend = divisor * quotient + remainder;
      return G.buildChoice(rng, {
        prompt: `What is ${dividend} ÷ ${divisor}? Give the quotient and remainder.`,
        correct: `${quotient} r ${remainder}`,
        distractors: [
          { label: `${quotient + 1} r ${remainder}`, errorTag: "too-many-groups" },
          { label: `${quotient} r ${remainder + divisor}`, errorTag: "remainder-too-large" },
        ],
        difficulty,
        estimatedSeconds: 70,
        objective: "Interpret the remainder of a whole-number division",
        hints: [
          "Find the largest multiple of the divisor that fits.",
          "The remainder must be smaller than the divisor.",
          `Check: ${quotient} × ${divisor} + ${remainder} should equal ${dividend}.`,
        ],
        steps: [
          { title: "Find full groups", detail: `${divisor} × ${quotient} = ${divisor * quotient}, which is the largest multiple below ${dividend}.` },
          { title: "Find the remainder", detail: `${dividend} − ${divisor * quotient} = ${remainder}.` },
          { title: "Check the rule", detail: `${remainder} < ${divisor}, so no more full groups fit.` },
        ],
        explanation: `${dividend} ÷ ${divisor} = ${quotient} remainder ${remainder}, because ${quotient} × ${divisor} + ${remainder} = ${dividend}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+) ÷ (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const dividend = Number(match[1]);
      const divisor = Number(match[2]);
      const parts = correct.label.match(/(\d+) r (\d+)/);
      if (!parts) return false;
      return Number(parts[1]) * divisor + Number(parts[2]) === dividend;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Fractions: like denominators                                        */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "fractions.addLike",
    subject: "Fractions",
    topic: "Adding fractions",
    objective: "Add fractions with the same denominator",
    concepts: ["concept:fraction", "concept:addition"],
    difficulties: ["easy", "intermediate"],
    generate(rng, difficulty) {
      const denominator = rng.int(3, difficulty === "intermediate" ? 12 : 8);
      const a = rng.int(1, denominator - 1);
      const b = rng.int(1, denominator - 1);
      const numerator = a + b;
      const value = numerator / denominator;
      const simplified =
        gcd(numerator, denominator) > 1
          ? `${numerator / gcd(numerator, denominator)}/${denominator / gcd(numerator, denominator)}`
          : `${numerator}/${denominator}`;
      return G.buildNumeric(rng, {
        prompt: `What is ${a}/${denominator} + ${b}/${denominator}? Give your answer as a fraction or decimal.`,
        value,
        tolerance: 1e-9,
        display: simplified,
        difficulty,
        estimatedSeconds: 55,
        objective: "Add fractions with a common denominator",
        hints: [
          "The denominators match, so the pieces are the same size.",
          "Add the numerators and keep the denominator.",
          "Simplify if the numerator and denominator share a factor.",
        ],
        steps: [
          { title: "Keep the denominator", detail: `Both fractions count ${denominator}ths.` },
          { title: "Add the numerators", detail: `${a} + ${b} = ${numerator}.` },
          { title: "Simplify", detail: `${numerator}/${denominator} = ${simplified}.` },
        ],
        explanation: `${a}/${denominator} + ${b}/${denominator} = ${numerator}/${denominator} = ${simplified}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+)\/(\d+) \+ (\d+)\/(\d+)/);
      if (!match) return false;
      const value = Number(match[1]) / Number(match[2]) + Number(match[3]) / Number(match[4]);
      return Math.abs(value - q.answer.value) < 1e-9;
    },
  });

  G.define({
    id: "fractions.equivalent",
    subject: "Fractions",
    topic: "Equivalent fractions",
    objective: "Recognize equivalent fractions",
    concepts: ["concept:fraction", "concept:equivalence"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const denominator = rng.int(2, 8);
      const numerator = rng.int(1, denominator - 1);
      const factor = rng.int(2, 4);
      const correct = `${numerator * factor}/${denominator * factor}`;
      const wrongs = [
        `${numerator + factor}/${denominator + factor}`,
        `${numerator * factor}/${denominator + factor}`,
        `${numerator + 1}/${denominator + 1}`,
      ].filter((label) => label !== correct);
      return G.buildChoice(rng, {
        prompt: `Which fraction is equivalent to ${numerator}/${denominator}?`,
        correct,
        distractors: wrongs.slice(0, 3),
        difficulty: "easy",
        estimatedSeconds: 40,
        objective: "Use the equivalence rule for fractions",
        hints: [
          "Multiplying the numerator and denominator by the same number keeps the value.",
          "Check by cross-multiplying.",
          "A fraction equivalent to a/b satisfies a × d = c × b for c/d.",
        ],
        steps: [
          { title: "Choose a factor", detail: `Multiply both parts by ${factor}.` },
          { title: "Apply it", detail: `${numerator} × ${factor} = ${numerator * factor} and ${denominator} × ${factor} = ${denominator * factor}.` },
          { title: "Check", detail: `${numerator} × ${denominator * factor} = ${denominator} × ${numerator * factor}.` },
        ],
        explanation: `${numerator}/${denominator} = ${correct} because both parts were multiplied by ${factor}.`,
      });
    },
    verify(q) {
      const base = q.prompt.match(/equivalent to (\d+)\/(\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!base || !correct) return false;
      const parts = correct.label.match(/(\d+)\/(\d+)/);
      if (!parts) return false;
      return Number(base[1]) * Number(parts[2]) === Number(base[2]) * Number(parts[1]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* Decimals                                                            */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "decimals.add",
    subject: "Decimals",
    topic: "Adding decimals",
    objective: "Add decimals by aligning place values",
    concepts: ["concept:decimal", "concept:place-value"],
    difficulties: ["easy", "intermediate"],
    generate(rng, difficulty) {
      const scale = difficulty === "intermediate" ? 100 : 10;
      const a = rng.int(11, 99);
      const b = rng.int(11, 99);
      const sum = a + b;
      const show = (value) => (value / scale).toFixed(difficulty === "intermediate" ? 2 : 1);
      return G.buildNumeric(rng, {
        prompt: `What is ${show(a)} + ${show(b)}?`,
        value: sum / scale,
        tolerance: 1e-9,
        display: show(sum),
        difficulty,
        estimatedSeconds: 50,
        objective: "Align decimal places before adding",
        hints: [
          "Line up the decimal points.",
          "Add the hundredths, then tenths, then ones.",
          "Regroup exactly as with whole numbers.",
        ],
        steps: [
          { title: "Align", detail: "Write the decimals with the points in one column." },
          { title: "Add like places", detail: "Hundredths with hundredths, tenths with tenths." },
          { title: "Place the point", detail: `The sum is ${show(sum)}.` },
        ],
        explanation: `${show(a)} + ${show(b)} = ${show(sum)}. The decimal point stays aligned.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/([\d.]+) \+ ([\d.]+)/);
      if (!match) return false;
      return Math.abs(Number(match[1]) + Number(match[2]) - q.answer.value) < 1e-9;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Percent                                                             */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "percent.of",
    subject: "Percent",
    topic: "Percent of a number",
    objective: "Find a percent of a quantity",
    concepts: ["concept:percent", "concept:multiplication"],
    difficulties: ["easy", "intermediate"],
    generate(rng, difficulty) {
      const percent = rng.pick(
        difficulty === "intermediate" ? [15, 20, 25, 40, 60, 75] : [10, 20, 25, 50]
      );
      const step = 100 / gcd(percent, 100);
      const base = step * rng.int(1, Math.max(2, Math.floor(240 / step)));
      const value = (percent * base) / 100;
      return G.buildNumeric(rng, {
        prompt: `What is ${percent}% of ${base}?`,
        value,
        display: String(value),
        difficulty,
        estimatedSeconds: 45,
        objective: "Convert a percent to a fraction or decimal and multiply",
        hints: [
          "Percent means per hundred.",
          `${percent}% = ${percent}/100 = ${percent / 100}.`,
          `Multiply ${percent / 100} by ${base}.`,
        ],
        steps: [
          { title: "Write as a decimal", detail: `${percent}% = ${percent / 100}.` },
          { title: "Multiply", detail: `${percent / 100} × ${base} = ${value}.` },
        ],
        explanation: `${percent}% of ${base} is ${percent / 100} × ${base} = ${value}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+)% of (\d+)/);
      if (!match) return false;
      return Math.abs((Number(match[1]) / 100) * Number(match[2]) - q.answer.value) < 1e-9;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
