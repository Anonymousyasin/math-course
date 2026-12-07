/*
 * Calculus question templates: polynomial derivatives, definite integrals,
 * limits, and geometric series.
 *
 * Polynomial text is generated and parsed locally so answers can be checked
 * numerically, independently of the symbolic computation that produced them.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const G = MC.Generators;

  const SUPER = { 2: "²", 3: "³", 4: "⁴", 5: "⁵" };

  function polyToText(coeffs) {
    let out = "";
    for (let degree = coeffs.length - 1; degree >= 0; degree -= 1) {
      const coef = coeffs[degree];
      if (!coef) continue;
      const abs = Math.abs(coef);
      const body =
        degree === 0
          ? ""
          : degree === 1
            ? "x"
            : `x${SUPER[degree] || `^${degree}`}`;
      const coefText = abs === 1 && degree > 0 ? "" : String(abs);
      const term = `${coefText}${body}`;
      if (!out) out = `${coef < 0 ? "−" : ""}${term}`;
      else out += `${coef < 0 ? " − " : " + "}${term}`;
    }
    return out || "0";
  }

  function parsePoly(text) {
    const s = String(text)
      .replace(/\s+/g, "")
      .replace(/−/g, "-")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3")
      .replace(/⁴/g, "^4");
    const terms = s.match(/[+-]?[^+-]+/g) || [];
    const coeffs = [];
    terms.forEach((raw) => {
      let term = raw;
      let sign = 1;
      if (term.startsWith("+")) term = term.slice(1);
      else if (term.startsWith("-")) {
        sign = -1;
        term = term.slice(1);
      }
      let degree = 0;
      let coefPart = term;
      const match = term.match(/^(.*?)x(?:\^(\d+))?$/);
      if (match) {
        degree = match[2] ? Number(match[2]) : 1;
        coefPart = match[1];
      }
      const coef = coefPart === "" ? 1 : Number(coefPart);
      if (!Number.isFinite(coef)) throw new Error(`Cannot parse ${raw}`);
      coeffs[degree] = (coeffs[degree] || 0) + sign * coef;
    });
    for (let i = 0; i < coeffs.length; i += 1) coeffs[i] = coeffs[i] || 0;
    return coeffs;
  }

  function evalPoly(coeffs, x) {
    let value = 0;
    for (let i = coeffs.length - 1; i >= 0; i -= 1) {
      value = value * x + coeffs[i];
    }
    return value;
  }

  /* ------------------------------------------------------------------ */
  /* Derivative                                                          */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "calculus.derivative",
    subject: "Calculus",
    topic: "Differentiation",
    objective: "Differentiate polynomials with the power rule",
    concepts: ["concept:derivative", "concept:power-rule"],
    difficulties: ["intermediate", "advanced"],
    generate(rng, difficulty) {
      const degree = difficulty === "advanced" ? 3 : 2;
      const coeffs = [];
      for (let i = 0; i <= degree; i += 1) {
        coeffs[i] = rng.int(i === 0 ? -6 : 1, i === 0 ? 6 : 4);
      }
      if (!coeffs[degree]) coeffs[degree] = 2;
      const derivative = coeffs
        .map((coef, index) => index * coef)
        .slice(1);
      const correct = polyToText(derivative);
      const notReduced = coeffs.map((coef, index) =>
        index === 0 ? 0 : index * coef
      );
      const flipped = derivative.map((coef) => -coef);
      const droppedConstant = derivative.map((coef, index) =>
        index === 0 ? 0 : coef
      );
      const wrongs = [notReduced, flipped, droppedConstant]
        .map(polyToText)
        .filter((label, index, all) => label !== correct && all.indexOf(label) === index);

      return G.buildChoice(rng, {
        prompt: `Find the derivative of f(x) = ${polyToText(coeffs)}.`,
        correct,
        distractors: wrongs.slice(0, 3).map((label, index) => ({
          label,
          errorTag: index === 0 ? "forgot-to-reduce-power" : index === 1 ? "sign-error" : "dropped-term",
        })),
        difficulty,
        estimatedSeconds: 70,
        objective: "Apply the power rule term by term",
        hints: [
          "Bring the exponent down as a multiplier.",
          "Then reduce the exponent by one.",
          "The derivative of a constant is zero.",
        ],
        steps: [
          { title: "Power rule", detail: "d/dx of a·xⁿ is n·a·xⁿ⁻¹." },
          { title: "Apply to each term", detail: polyToText(derivative) },
          { title: "Drop the constant", detail: "The derivative of a constant term is 0." },
        ],
        explanation: `Differentiating term by term gives f′(x) = ${correct}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/f\(x\) = (.*)\.$/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      try {
        const f = parsePoly(match[1]);
        const claimed = parsePoly(correct.label);
        const h = 1e-5;
        return [0.7, 1.3, -0.9].every((x) => {
          const numeric = (evalPoly(f, x + h) - evalPoly(f, x - h)) / (2 * h);
          return Math.abs(numeric - evalPoly(claimed, x)) < 1e-3;
        });
      } catch {
        return false;
      }
    },
  });

  /* ------------------------------------------------------------------ */
  /* Definite integral                                                   */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "calculus.integral",
    subject: "Calculus",
    topic: "Integration",
    objective: "Evaluate a definite integral",
    concepts: ["concept:integral", "concept:area"],
    difficulties: ["intermediate", "advanced"],
    generate(rng, difficulty) {
      const a = rng.int(1, difficulty === "advanced" ? 6 : 4);
      const b = rng.int(-5, 5);
      const upper = rng.int(2, 3);
      const exact = (a * upper * upper) / 2 + b * upper;
      return G.buildNumeric(rng, {
        prompt: `Evaluate the definite integral of ${a}x + ${b} from x = 0 to x = ${upper}.`,
        value: exact,
        tolerance: 1e-9,
        display: String(exact),
        difficulty,
        estimatedSeconds: 75,
        objective: "Use the fundamental theorem of calculus",
        hints: [
          "Find an antiderivative first.",
          `∫ (${a}x + ${b}) dx = ${a / 2}x² + ${b}x + C.`,
          `Evaluate at ${upper} and subtract the value at 0.`,
        ],
        steps: [
          { title: "Antiderivative", detail: `${a / 2}x² + ${b}x.` },
          { title: "Evaluate at upper bound", detail: `${a / 2}(${upper})² + ${b}(${upper}) = ${exact}.` },
          { title: "Evaluate at lower bound", detail: "At x = 0 the value is 0." },
          { title: "Subtract", detail: `${exact} − 0 = ${exact}.` },
        ],
        explanation: `The definite integral equals ${exact}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/integral of (\d+)x \+ (-?\d+) from x = (\d+) to x = (\d+)/);
      if (!match) return false;
      const [a, b, lo, hi] = match.slice(1).map(Number);
      const n = 2000;
      const h = (hi - lo) / n;
      let area = 0;
      for (let i = 0; i < n; i += 1) {
        const x0 = lo + i * h;
        const x1 = x0 + h;
        area += ((a * x0 + b) + (a * x1 + b)) / 2 * h;
      }
      return Math.abs(area - q.answer.value) < 1e-6;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Limit                                                              */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "calculus.limit",
    subject: "Calculus",
    topic: "Limits",
    objective: "Evaluate a removable-discontinuity limit",
    concepts: ["concept:limit", "concept:factorization"],
    difficulties: ["intermediate", "advanced"],
    generate(rng) {
      const a = rng.int(2, 9);
      const value = 2 * a;
      return G.buildNumeric(rng, {
        prompt: `Find the limit as x → ${a} of (x² − ${a * a}) / (x − ${a}).`,
        value,
        tolerance: 1e-9,
        display: String(value),
        difficulty: "advanced",
        estimatedSeconds: 80,
        objective: "Factor to remove a removable discontinuity",
        hints: [
          "Direct substitution gives 0/0, which is indeterminate.",
          `Factor x² − ${a * a} as (x − ${a})(x + ${a}).`,
          "Cancel the common factor, then substitute.",
        ],
        steps: [
          { title: "Notice 0/0", detail: `At x = ${a}, both numerator and denominator are 0.` },
          { title: "Factor", detail: `(x − ${a})(x + ${a}) / (x − ${a}).` },
          { title: "Cancel", detail: `x + ${a} for x ≠ ${a}.` },
          { title: "Substitute", detail: `${a} + ${a} = ${value}.` },
        ],
        explanation: `After cancelling, the limit is ${a} + ${a} = ${value}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/x → (\d+) of/);
      if (!match) return false;
      const a = Number(match[1]);
      const eps = 1e-6;
      const f = (x) => (x * x - a * a) / (x - a);
      const approx = (f(a + eps) + f(a - eps)) / 2;
      return Math.abs(approx - q.answer.value) < 1e-4;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Infinite geometric series                                          */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "calculus.series",
    subject: "Calculus",
    topic: "Series",
    objective: "Sum an infinite geometric series",
    concepts: ["concept:series", "concept:limit"],
    difficulties: ["intermediate", "advanced"],
    generate(rng) {
      const a = rng.int(1, 9);
      const value = 2 * a;
      return G.buildNumeric(rng, {
        prompt: `Find the sum of the infinite series ${a} + ${a}/2 + ${a}/4 + ${a}/8 + …`,
        value,
        tolerance: 1e-9,
        display: String(value),
        difficulty: "advanced",
        estimatedSeconds: 70,
        objective: "Apply the geometric series formula",
        hints: [
          "This is geometric with first term a and ratio r.",
          `Here a = ${a} and r = 1/2.`,
          "The sum is a / (1 − r) when |r| < 1.",
        ],
        steps: [
          { title: "Identify a and r", detail: `a = ${a}, r = 1/2.` },
          { title: "Check convergence", detail: "|1/2| < 1, so the series converges." },
          { title: "Use the formula", detail: `${a} / (1 − 1/2) = ${a} / (1/2) = ${value}.` },
        ],
        explanation: `The sum is a/(1 − r) = ${a}/(1/2) = ${value}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/series (\d+) \+/);
      if (!match) return false;
      const a = Number(match[1]);
      let partial = 0;
      for (let n = 0; n < 60; n += 1) partial += a / 2 ** n;
      return Math.abs(partial - q.answer.value) < 1e-6;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
