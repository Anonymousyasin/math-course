/*
 * Discrete mathematics templates: subsets, propositional logic, 2×2
 * determinants, dice probability, and complements.
 *
 * Also exposes MC.Logic, a tiny propositional-logic parser reused by the
 * proof engine.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const G = MC.Generators;

  /* ------------------------------------------------------------------ */
  /* Propositional logic                                                */
  /* ------------------------------------------------------------------ */

  const PRECEDENCE = { "↔": 1, "→": 2, "∨": 3, "∧": 4, "¬": 5 };

  function tokenize(source) {
    const tokens = [];
    let i = 0;
    const text = String(source);
    while (i < text.length) {
      const ch = text[i];
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        tokens.push({ type: "var", value: ch });
        i += 1;
        continue;
      }
      if ("¬!~".includes(ch)) {
        tokens.push({ type: "op", value: "¬" });
        i += 1;
        continue;
      }
      if ("∧&".includes(ch)) {
        tokens.push({ type: "op", value: "∧" });
        i += 1;
        continue;
      }
      if ("∨|".includes(ch)) {
        tokens.push({ type: "op", value: "∨" });
        i += 1;
        continue;
      }
      if ("→".includes(ch) || text.startsWith("->", i)) {
        tokens.push({ type: "op", value: "→" });
        i += text.startsWith("->", i) ? 2 : 1;
        continue;
      }
      if ("↔".includes(ch) || text.startsWith("<->", i)) {
        tokens.push({ type: "op", value: "↔" });
        i += text.startsWith("<->", i) ? 3 : 1;
        continue;
      }
      if (ch === "(") {
        tokens.push({ type: "(" });
        i += 1;
        continue;
      }
      if (ch === ")") {
        tokens.push({ type: ")" });
        i += 1;
        continue;
      }
      if (ch === "⊤" || ch === "T") {
        tokens.push({ type: "const", value: true });
        i += 1;
        continue;
      }
      if (ch === "⊥" || ch === "F") {
        tokens.push({ type: "const", value: false });
        i += 1;
        continue;
      }
      throw new Error(`Unexpected character ${ch}`);
    }
    return tokens;
  }

  function parse(text) {
    const tokens = tokenize(text);
    let position = 0;

    const peek = () => tokens[position];

    function parseExpression(minPrecedence) {
      let left = parseUnary();
      while (true) {
        const token = peek();
        if (!token || token.type !== "op") break;
        const precedence = PRECEDENCE[token.value];
        if (!precedence || precedence < minPrecedence) break;
        position += 1;
        const right = parseExpression(
          token.value === "→" ? precedence : precedence + 1
        );
        left = { type: "binary", op: token.value, left, right };
      }
      return left;
    }

    function parseUnary() {
      const token = peek();
      if (!token) throw new Error("Unexpected end of expression");
      if (token.type === "op" && token.value === "¬") {
        position += 1;
        return { type: "not", value: parseUnary() };
      }
      if (token.type === "(") {
        position += 1;
        const inner = parseExpression(1);
        const close = peek();
        if (!close || close.type !== ")") throw new Error("Missing )");
        position += 1;
        return inner;
      }
      if (token.type === "var") {
        position += 1;
        return { type: "var", name: token.value };
      }
      if (token.type === "const") {
        position += 1;
        return { type: "const", value: token.value };
      }
      throw new Error(`Unexpected token ${token.type}`);
    }

    const ast = parseExpression(1);
    if (position !== tokens.length) throw new Error("Trailing tokens");
    return ast;
  }

  function evaluate(ast, env = {}) {
    switch (ast.type) {
      case "var":
        if (!(ast.name in env)) throw new Error(`Missing value for ${ast.name}`);
        return Boolean(env[ast.name]);
      case "const":
        return ast.value;
      case "not":
        return !evaluate(ast.value, env);
      case "binary": {
        const left = evaluate(ast.left, env);
        const right = evaluate(ast.right, env);
        if (ast.op === "∧") return left && right;
        if (ast.op === "∨") return left || right;
        if (ast.op === "→") return !left || right;
        if (ast.op === "↔") return left === right;
        throw new Error(`Unknown operator ${ast.op}`);
      }
      default:
        throw new Error(`Unknown node ${ast.type}`);
    }
  }

  function variables(ast, set = new Set()) {
    if (ast.type === "var") set.add(ast.name);
    if (ast.type === "not") variables(ast.value, set);
    if (ast.type === "binary") {
      variables(ast.left, set);
      variables(ast.right, set);
    }
    return [...set].sort();
  }

  function truthTable(text) {
    const ast = parse(text);
    const vars = variables(ast);
    const rows = [];
    const total = 2 ** vars.length;
    for (let mask = 0; mask < total; mask += 1) {
      const env = {};
      vars.forEach((name, index) => {
        env[name] = Boolean((mask >> (vars.length - 1 - index)) & 1);
      });
      rows.push({ env, value: evaluate(ast, env) });
    }
    return { ast, vars, rows };
  }

  MC.Logic = { tokenize, parse, evaluate, variables, truthTable };

  /* ------------------------------------------------------------------ */
  /* Subsets                                                            */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "sets.subsets",
    subject: "Set theory",
    topic: "Subsets",
    objective: "Count the subsets of a finite set",
    concepts: ["concept:set", "concept:subset", "concept:power-set"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const n = rng.int(3, 6);
      const value = 2 ** n;
      return G.buildNumeric(rng, {
        prompt: `A set has ${n} elements. How many subsets does it have (including the empty set and the set itself)?`,
        value,
        display: String(value),
        difficulty: "easy",
        estimatedSeconds: 40,
        objective: "Use the power-set count 2ⁿ",
        hints: [
          "For each element, decide whether it is in the subset or not.",
          `That gives 2 choices per element, ${n} times.`,
          `Compute 2^${n}.`,
        ],
        steps: [
          { title: "Independent choices", detail: `Each of the ${n} elements is either in or out.` },
          { title: "Multiply", detail: `2 × 2 × … (${n} times) = ${value}.` },
        ],
        explanation: `There are 2^${n} = ${value} subsets.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/has (\d+) elements/);
      return match ? q.answer.value === 2 ** Number(match[1]) : false;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Truth values                                                       */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "logic.truth",
    subject: "Logic",
    topic: "Truth values",
    objective: "Evaluate compound propositions",
    concepts: ["concept:proposition", "concept:logic-connective"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const expressions = [
        "(P ∧ Q) ∨ ¬P",
        "P → Q",
        "¬(P ∨ Q)",
        "(P ∨ Q) ∧ ¬Q",
        "P ↔ (Q ∨ ¬P)",
      ];
      const expression = rng.pick(expressions);
      const P = rng() < 0.5;
      const Q = rng() < 0.5;
      const value = evaluate(parse(expression), { P, Q });
      const truth = (v) => (v ? "True" : "False");
      return G.buildChoice(rng, {
        prompt: `If P is ${truth(P).toLowerCase()} and Q is ${truth(
          Q
        ).toLowerCase()}, what is the truth value of ${expression}?`,
        correct: truth(value),
        distractors: [
          { label: truth(!value), errorTag: "negated-result" },
          { label: truth(P), errorTag: "used-one-variable" },
        ],
        difficulty: "easy",
        estimatedSeconds: 45,
        objective: "Evaluate connectives in the correct order",
        hints: [
          "Work inside the parentheses first.",
          "¬ flips a value; ∧ needs both true; ∨ needs at least one true.",
          `Substitute P = ${truth(P)}, Q = ${truth(Q)} and simplify.`,
        ],
        steps: [
          { title: "Substitute", detail: `P = ${truth(P)}, Q = ${truth(Q)}.` },
          { title: "Evaluate inner expressions", detail: "Follow parentheses, then ¬, then ∧, then ∨." },
          { title: "Result", detail: truth(value) },
        ],
        explanation: `With P = ${truth(P)} and Q = ${truth(Q)}, ${expression} is ${truth(value)}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/P is (true|false) and Q is (true|false), what is the truth value of (.*)\?$/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const value = evaluate(parse(match[3]), {
        P: match[1] === "true",
        Q: match[2] === "true",
      });
      return correct.label === (value ? "True" : "False");
    },
  });

  /* ------------------------------------------------------------------ */
  /* 2×2 determinant                                                    */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "linearAlgebra.det2",
    subject: "Linear algebra",
    topic: "Determinants",
    objective: "Compute a 2×2 determinant",
    concepts: ["concept:matrix", "concept:determinant"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const a = rng.int(-6, 6) || 2;
      const b = rng.int(-6, 6);
      const c = rng.int(-6, 6);
      const d = rng.int(-6, 6) || 3;
      const det = a * d - b * c;
      return G.buildNumeric(rng, {
        prompt: `Find the determinant of the matrix [[${a}, ${b}], [${c}, ${d}]].`,
        value: det,
        display: String(det),
        difficulty: "easy",
        estimatedSeconds: 40,
        objective: "Use det = ad − bc",
        hints: [
          "For [[a, b], [c, d]], the determinant is ad − bc.",
          `Here ad = ${a} × ${d} and bc = ${b} × ${c}.`,
          `Compute ${a * d} − ${b * c}.`,
        ],
        steps: [
          { title: "Main diagonal", detail: `${a} × ${d} = ${a * d}.` },
          { title: "Other diagonal", detail: `${b} × ${c} = ${b * c}.` },
          { title: "Subtract", detail: `${a * d} − ${b * c} = ${det}.` },
        ],
        explanation: `det = ${a}(${d}) − ${b}(${c}) = ${det}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/\[\[(-?\d+), (-?\d+)\], \[(-?\d+), (-?\d+)\]\]/);
      if (!match) return false;
      const [a, b, c, d] = match.slice(1).map(Number);
      return a * d - b * c === q.answer.value;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Dice probability                                                   */
  /* ------------------------------------------------------------------ */

  function diceCounts() {
    const counts = {};
    for (let a = 1; a <= 6; a += 1) {
      for (let b = 1; b <= 6; b += 1) {
        counts[a + b] = (counts[a + b] || 0) + 1;
      }
    }
    return counts;
  }

  function simplifyFraction(numerator, denominator) {
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const g = gcd(numerator, denominator);
    return [numerator / g, denominator / g];
  }

  G.define({
    id: "probability.diceSum",
    subject: "Probability",
    topic: "Classical probability",
    objective: "Count equally likely outcomes",
    concepts: ["concept:probability", "concept:sample-space"],
    difficulties: ["intermediate"],
    generate(rng) {
      const counts = diceCounts();
      const sum = rng.int(4, 10);
      const favorable = counts[sum];
      const [num, den] = simplifyFraction(favorable, 36);
      const correct = `${num}/${den}`;
      return G.buildChoice(rng, {
        prompt: `Two fair six-sided dice are rolled. What is the probability that the sum is ${sum}? Give a simplified fraction.`,
        correct,
        distractors: [
          { label: `${favorable}/12`, errorTag: "wrong-denominator" },
          { label: `${sum}/36`, errorTag: "used-sum-as-count" },
          { label: `${num}/${den + 1}`, errorTag: "unsimplified-neighbor" },
        ],
        difficulty: "intermediate",
        estimatedSeconds: 70,
        objective: "Count favorable outcomes over the sample space",
        hints: [
          "There are 36 equally likely ordered pairs.",
          `Count the pairs whose sum is ${sum}.`,
          `The probability is (favorable pairs) / 36, then simplify.`,
        ],
        steps: [
          { title: "Sample space", detail: "6 × 6 = 36 ordered outcomes." },
          { title: "Favorable outcomes", detail: `${favorable} pairs sum to ${sum}.` },
          { title: "Simplify", detail: `${favorable}/36 = ${correct}.` },
        ],
        explanation: `${favorable} of the 36 outcomes sum to ${sum}, so the probability is ${correct}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/sum is (\d+)/);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const favorable = diceCounts()[Number(match[1])];
      const [num, den] = correct.label.split("/").map(Number);
      return Math.abs(num / den - favorable / 36) < 1e-12;
    },
  });

  /* ------------------------------------------------------------------ */
  /* Complement probability                                             */
  /* ------------------------------------------------------------------ */

  G.define({
    id: "probability.complement",
    subject: "Probability",
    topic: "Complement rule",
    objective: "Use P(not A) = 1 − P(A)",
    concepts: ["concept:probability", "concept:complement"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const den = rng.pick([4, 5, 8, 10]);
      const num = rng.int(1, den - 1);
      const [n, d] = simplifyFraction(den - num, den);
      const correct = `${n}/${d}`;
      return G.buildChoice(rng, {
        prompt: `The probability that it rains is ${num}/${den}. What is the probability that it does not rain?`,
        correct,
        distractors: [
          { label: `${num}/${den}`, errorTag: "repeated-given" },
          { label: `${den - num}/${den + 1}`, errorTag: "changed-denominator" },
          { label: `${num}/${den - 1}`, errorTag: "changed-denominator" },
        ],
        difficulty: "easy",
        estimatedSeconds: 40,
        objective: "Apply the complement rule",
        hints: [
          "The two events, rain and no rain, cover all outcomes.",
          "Their probabilities add to 1.",
          `Compute 1 − ${num}/${den}.`,
        ],
        steps: [
          { title: "Complement rule", detail: "P(not A) = 1 − P(A)." },
          { title: "Common denominator", detail: `${den}/${den} − ${num}/${den} = ${den - num}/${den}.` },
          { title: "Simplify", detail: correct },
        ],
        explanation: `1 − ${num}/${den} = ${den - num}/${den} = ${correct}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/is (\d+)\/(\d+)\./);
      const correct = q.choices.find((choice) => choice.correct);
      if (!match || !correct) return false;
      const [num, den] = match.slice(1).map(Number);
      const [cnum, cden] = correct.label.split("/").map(Number);
      return Math.abs(cnum / cden - (1 - num / den)) < 1e-12;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
