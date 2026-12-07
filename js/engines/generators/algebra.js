/*
 * Algebra question templates: linear equations, quadratics, factoring,
 * simplifying, and 2×2 systems.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const G = MC.Generators;

  function signed(n, body = "") {
    if (n === 0) return "";
    const sign = n < 0 ? " − " : " + ";
    const abs = Math.abs(n);
    const coef = abs === 1 && body ? "" : String(abs);
    return `${sign}${coef}${body}`;
  }

  function quadraticText(b, c) {
    return `x²${signed(b, "x")}${signed(c)}`;
  }

  function pairText(p, q) {
    const sorted = [p, q].sort((a, b) => a - b);
    return `x = ${sorted[0]} or x = ${sorted[1]}`;
  }

  /* ------------------------------------------------------------------ */
  /* Linear equation                                                     */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "algebra.linear",
    subject: "Algebra",
    topic: "Linear equations",
    objective: "Solve one-step and two-step linear equations",
    concepts: ["concept:equation", "concept:inverse-operations"],
    difficulties: ["easy", "intermediate", "advanced"],
    generate(rng, difficulty) {
      const a = rng.int(2, difficulty === "advanced" ? 9 : 5);
      const x = rng.int(-9, 9) || 3;
      const b = rng.int(-12, 12);
      const c = a * x + b;
      return G.buildNumeric(rng, {
        prompt: `Solve for x: ${a}x${signed(b)} = ${c}.`,
        type: "equation",
        value: x,
        display: String(x),
        difficulty,
        estimatedSeconds: 55,
        objective: "Undo operations in reverse order to isolate the variable",
        hints: [
          "Undo the addition or subtraction first.",
          "Then undo the multiplication by dividing both sides by the coefficient.",
          "Check by substituting your value back into the original equation.",
        ],
        steps: [
          { title: `Undo ${b >= 0 ? "adding" : "subtracting"} ${Math.abs(b)}`, detail: `${a}x = ${c} ${b >= 0 ? "−" : "+"} ${Math.abs(b)} = ${a * x}.` },
          { title: `Divide by ${a}`, detail: `x = ${a * x} ÷ ${a} = ${x}.` },
          { title: "Check", detail: `${a}(${x})${signed(b)} = ${c}.` },
        ],
        explanation: `Subtract ${b} from both sides, then divide by ${a}: x = ${x}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+)x(?:\s*([+−])\s*(\d+))?\s*=\s*(-?\d+)/);
      if (!match) return false;
      const a = Number(match[1]);
      const b = match[2] ? (match[2] === "−" ? -1 : 1) * Number(match[3]) : 0;
      const c = Number(match[4]);
      return a * q.answer.value + b === c;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Quadratic equations                                                */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "algebra.quadratic",
    subject: "Algebra",
    topic: "Quadratic equations",
    objective: "Solve factorable quadratic equations",
    concepts: ["concept:quadratic", "concept:factorization"],
    difficulties: ["intermediate", "advanced"],
    generate(rng) {
      let p = rng.int(-9, 9) || -3;
      let q = rng.int(-9, 9) || 4;
      if (p === q) q = p === 9 ? 8 : p + 1;
      const b = -(p + q);
      const c = p * q;
      const correct = pairText(p, q);
      const wrongs = [
        pairText(-p, q),
        pairText(p + 1, q - 1),
        pairText(-p, -q),
      ].filter((label, index, all) => label !== correct && all.indexOf(label) === index);
      return G.buildChoice(rng, {
        prompt: `Solve ${quadraticText(b, c)} = 0.`,
        correct,
        distractors: wrongs.slice(0, 3).map((label, index) => ({
          label,
          errorTag: index === 2 ? "sign-error" : "factoring-error",
        })),
        difficulty: "advanced",
        estimatedSeconds: 80,
        objective: "Use the zero-product property after factoring",
        hints: [
          "Find two numbers whose product is the constant term and whose sum is the x coefficient.",
          `The numbers are ${p} and ${q}.`,
          "Set each factor equal to zero.",
        ],
        steps: [
          { title: "Factor", detail: `x²${signed(b, "x")}${signed(c)} = (x ${p >= 0 ? "− " + p : "+ " + -p})(x ${q >= 0 ? "− " + q : "+ " + -q}).` },
          { title: "Zero-product property", detail: "A product is zero only if a factor is zero." },
          { title: "Solve each factor", detail: `x = ${p} or x = ${q}.` },
        ],
        explanation: `The factors are (x − ${p}) and (x − ${q}), so x = ${p} or x = ${q}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/x²(.*?) = 0/);
      if (!match) return false;
      const body = match[1].replace(/\s/g, "");
      const terms = body.match(/([+−]\d*)x|([+−]\d+)/g) || [];
      let b = 0;
      let c = 0;
      terms.forEach((term) => {
        if (term.includes("x")) {
          const value = term.replace("x", "").replace("−", "-");
          b = value === "+" ? 1 : value === "-" ? -1 : Number(value);
        } else {
          c = Number(term.replace("−", "-"));
        }
      });
      const roots = q.choices.find((choice) => choice.correct).label.match(/x = (-?\d+) or x = (-?\d+)/);
      if (!roots) return false;
      const values = [Number(roots[1]), Number(roots[2])];
      return values.every((x) => Math.abs(x * x + b * x + c) < 1e-9);
    },
  });

  /* ------------------------------------------------------------------ */
  /* Factoring                                                          */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "algebra.factor",
    subject: "Algebra",
    topic: "Factoring",
    objective: "Factor a monic quadratic",
    concepts: ["concept:factorization", "concept:quadratic"],
    difficulties: ["intermediate", "advanced"],
    generate(rng) {
      let p = rng.int(1, 9);
      let q = rng.int(1, 9);
      if (p === q) q = p === 9 ? 8 : p + 1;
      const b = p + q;
      const c = p * q;
      const correct = `(x + ${p})(x + ${q})`;
      return G.buildChoice(rng, {
        prompt: `Factor ${quadraticText(b, c)}.`,
        correct,
        distractors: [
          { label: `(x − ${p})(x − ${q})`, errorTag: "sign-error" },
          { label: `(x + ${p})(x − ${q})`, errorTag: "sign-error" },
          { label: `(x + ${p + q})(x + 1)`, errorTag: "sum-product-confusion" },
        ],
        difficulty: "intermediate",
        estimatedSeconds: 70,
        objective: "Factor by finding a factor pair with the right sum",
        hints: [
          "Look for two numbers that multiply to the constant and add to the x coefficient.",
          `The pair is ${p} and ${q}.`,
          "Check by expanding your factors.",
        ],
        steps: [
          { title: "Find the pair", detail: `${p} × ${q} = ${c} and ${p} + ${q} = ${b}.` },
          { title: "Write the factors", detail: correct },
          { title: "Check", detail: `Expanding gives x²${signed(b, "x")}${signed(c)}.` },
        ],
        explanation: `${c} factors as ${p} × ${q}, and ${p} + ${q} = ${b}, so the factorization is ${correct}.`,
      });
    },
    verify(question) {
      const match = question.prompt.match(/Factor x²(.*?)\.$/);
      const correct = question.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const b = Number((match[1].match(/[+−]\s*\d*x/) || ["+0x"])[0].replace(/\s/g, "").replace("−", "-").replace("x", ""));
      const c = Number((match[1].match(/[+−]\s*\d+$/) || ["+0"])[0].replace(/\s/g, "").replace("−", "-"));
      const parts = [...correct.label.matchAll(/\(x\s*([+−])\s*(\d+)\)/g)];
      if (parts.length !== 2) return false;
      const p = (parts[0][1] === "−" ? -1 : 1) * Number(parts[0][2]);
      const qFactor = (parts[1][1] === "−" ? -1 : 1) * Number(parts[1][2]);
      return p * qFactor === c && p + qFactor === b;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Simplifying                                                        */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "algebra.simplify",
    subject: "Algebra",
    topic: "Simplifying expressions",
    objective: "Combine like terms",
    concepts: ["concept:expression", "concept:like-terms"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const a = rng.int(2, 7);
      const b = rng.int(1, 6);
      const c = rng.int(1, a - 1 || 1);
      const d = rng.int(1, 9);
      const xCoef = a - c;
      const constant = b + d;
      const xText = xCoef === 1 ? "x" : `${xCoef}x`;
      const correct = `${xText}${signed(constant)}`;
      return G.buildChoice(rng, {
        prompt: `Simplify ${a}x + ${b} − ${c}x + ${d}.`,
        correct,
        distractors: [
          { label: `${xText}${signed(b - d)}`, errorTag: "constant-sign-error" },
          { label: `${a + c}x${signed(constant)}`, errorTag: "added-coefficients" },
          { label: `${xText}${signed(constant + 1)}`, errorTag: "arithmetic-slip" },
        ],
        difficulty: "easy",
        estimatedSeconds: 40,
        objective: "Combine like terms while keeping signs",
        hints: [
          "Group the x terms together and the numbers together.",
          `${a}x − ${c}x = ${xCoef}x and ${b} + ${d} = ${constant}.`,
          "A minus sign belongs to the term after it.",
        ],
        steps: [
          { title: "Group like terms", detail: `(${a}x − ${c}x) + (${b} + ${d}).` },
          { title: "Combine", detail: `${xCoef}x + ${constant}.` },
        ],
        explanation: `${a}x − ${c}x = ${xCoef}x and ${b} + ${d} = ${constant}, so the expression is ${correct}.`,
      });
    },
    verify(q) {
      // Evaluate the original and the chosen answer at x = 2 and x = 5.
      const original = q.prompt.match(/Simplify (\d+)x \+ (\d+) − (\d+)x \+ (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!original || !correct) return false;
      const [a, b, c, d] = original.slice(1).map(Number);
      const clean = correct.label.replace(/\s+/g, "").replace(/−/g, "-");
      const answer = clean.match(/^(-?\d*)x([+-]\d+)?$/);
      if (!answer) return false;
      const coef = answer[1] === "" ? 1 : answer[1] === "-" ? -1 : Number(answer[1]);
      const constant = answer[2] ? Number(answer[2]) : 0;
      const evalOriginal = (x) => (a - c) * x + b + d;
      const evalAnswer = (x) => coef * x + constant;
      return [2, 5, -3].every((x) => evalOriginal(x) === evalAnswer(x));
    },
  });

  /* ------------------------------------------------------------------ */
  /* 2×2 system                                                         */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "algebra.system",
    subject: "Algebra",
    topic: "Systems of equations",
    objective: "Solve a 2×2 linear system",
    concepts: ["concept:linear-system", "concept:equation"],
    difficulties: ["intermediate", "advanced"],
    generate(rng) {
      const x = rng.int(-6, 6) || 2;
      const y = rng.int(-6, 6) || 3;
      const sum = x + y;
      const diff = x - y;
      const correct = `(${x}, ${y})`;
      return G.buildChoice(rng, {
        prompt: `Solve the system: x + y = ${sum} and x − y = ${diff}.`,
        correct,
        distractors: [
          { label: `(${sum}, ${diff})`, errorTag: "used-the-givens" },
          { label: `(${-x}, ${-y})`, errorTag: "sign-error" },
          { label: `(${y}, ${x})`, errorTag: "swapped-values" },
        ],
        difficulty: "intermediate",
        estimatedSeconds: 80,
        objective: "Solve a system by elimination",
        hints: [
          "Add the two equations to eliminate y.",
          "Then divide by 2 to get x, and substitute back for y.",
          "Check both equations with your pair.",
        ],
        steps: [
          { title: "Add the equations", detail: `(x + y) + (x − y) = ${sum} + ${diff}, so 2x = ${2 * x}.` },
          { title: "Solve for x", detail: `x = ${x}.` },
          { title: "Substitute", detail: `${x} + y = ${sum}, so y = ${y}.` },
          { title: "Check", detail: `${x} − ${y} = ${diff}.` },
        ],
        explanation: `Adding eliminates y: 2x = ${2 * x}, so x = ${x} and y = ${y}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/x \+ y = (-?\d+) and x − y = (-?\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const sum = Number(match[1]);
      const diff = Number(match[2]);
      const pair = correct.label.match(/\((-?\d+), (-?\d+)\)/);
      if (!pair) return false;
      const x = Number(pair[1]);
      const y = Number(pair[2]);
      return x + y === sum && x - y === diff;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
