/*
 * Proof-learning engine.
 *
 * Supports proof completion, missing-step identification, error detection,
 * and step ordering for direct, contradiction, induction, contrapositive,
 * and construction proofs.
 *
 * Verification is honest: algebraic steps are checked as polynomial
 * identities with exact rational arithmetic where possible; anything else is
 * explicitly labelled pedagogical feedback, never "formally verified".
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});

  /* ------------------------------------------------------------------ */
  /* Exact rational arithmetic                                          */
  /* ------------------------------------------------------------------ */

  function gcd(a, b) {
    return b ? gcd(b, a % b) : Math.abs(a);
  }

  function frac(n, d = 1) {
    if (d === 0) throw new Error("Division by zero");
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(Math.abs(n), Math.abs(d)) || 1;
    return { n: n / g, d: d / g };
  }

  const fAdd = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
  const fSub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
  const fMul = (a, b) => frac(a.n * b.n, a.d * b.d);
  const fDiv = (a, b) => {
    if (b.n === 0) throw new Error("Division by zero");
    return frac(a.n * b.d, a.d * b.n);
  };
  const fPow = (a, k) => {
    let result = frac(1);
    for (let i = 0; i < k; i += 1) result = fMul(result, a);
    return result;
  };
  const fEq = (a, b) => a.n === b.n && a.d === b.d;

  /* ------------------------------------------------------------------ */
  /* Expression parser                                                  */
  /* ------------------------------------------------------------------ */

  function tokenize(text) {
    const source = String(text)
      .replace(/−/g, "-")
      .replace(/·/g, "*")
      .replace(/×/g, "*")
      .replace(/÷/g, "/");
    const tokens = [];
    let i = 0;
    while (i < source.length) {
      const ch = source[i];
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      if (/\d/.test(ch)) {
        let j = i;
        while (j < source.length && /[\d.]/.test(source[j])) j += 1;
        tokens.push({ type: "number", value: Number(source.slice(i, j)) });
        i = j;
        continue;
      }
      if (/[a-zA-Z]/.test(ch)) {
        tokens.push({ type: "var", value: ch });
        i += 1;
        continue;
      }
      if ("+-*/^()".includes(ch)) {
        tokens.push({ type: ch });
        i += 1;
        continue;
      }
      throw new Error(`Unexpected character ${ch}`);
    }
    return tokens;
  }

  function parse(text) {
    const tokens = tokenize(text);
    let pos = 0;
    const peek = () => tokens[pos];

    function expr() {
      let node = term();
      while (peek() && (peek().type === "+" || peek().type === "-")) {
        const op = tokens[pos].type;
        pos += 1;
        node = { type: op === "+" ? "add" : "sub", left: node, right: term() };
      }
      return node;
    }

    function startsFactor(token) {
      return token && ["number", "var", "("].includes(token.type);
    }

    function term() {
      let node = power();
      while (peek()) {
        if (peek().type === "*" || peek().type === "/") {
          const op = tokens[pos].type;
          pos += 1;
          node = { type: op === "*" ? "mul" : "div", left: node, right: power() };
        } else if (startsFactor(peek())) {
          node = { type: "mul", left: node, right: power() };
        } else break;
      }
      return node;
    }

    function power() {
      const base = unary();
      if (peek() && peek().type === "^") {
        pos += 1;
        return { type: "pow", base, exponent: power() };
      }
      return base;
    }

    function unary() {
      if (peek() && peek().type === "-") {
        pos += 1;
        return { type: "neg", value: unary() };
      }
      return primary();
    }

    function primary() {
      const token = peek();
      if (!token) throw new Error("Unexpected end");
      if (token.type === "number") {
        pos += 1;
        return { type: "number", value: frac(token.value) };
      }
      if (token.type === "var") {
        pos += 1;
        return { type: "var", name: token.value };
      }
      if (token.type === "(") {
        pos += 1;
        const inner = expr();
        if (!peek() || peek().type !== ")") throw new Error("Missing )");
        pos += 1;
        return inner;
      }
      throw new Error(`Unexpected token ${token.type}`);
    }

    const ast = expr();
    if (pos !== tokens.length) throw new Error("Trailing tokens");
    return ast;
  }

  /* ------------------------------------------------------------------ */
  /* Polynomial conversion (single variable x)                          */
  /* ------------------------------------------------------------------ */

  function polyAdd(a, b, sign = 1) {
    const length = Math.max(a.length, b.length);
    const out = [];
    for (let i = 0; i < length; i += 1) {
      out[i] = fAdd(a[i] || frac(0), fMul(frac(sign), b[i] || frac(0)));
    }
    return out;
  }

  function polyMul(a, b) {
    const out = new Array(a.length + b.length - 1).fill(frac(0));
    a.forEach((coefA, i) => {
      b.forEach((coefB, j) => {
        out[i + j] = fAdd(out[i + j], fMul(coefA, coefB));
      });
    });
    return out;
  }

  function polyPow(a, k) {
    let result = [frac(1)];
    for (let i = 0; i < k; i += 1) result = polyMul(result, a);
    return result;
  }

  function toPoly(node, variable = "x") {
    switch (node.type) {
      case "number":
        return [node.value];
      case "var":
        return node.name === variable ? [frac(0), frac(1)] : null;
      case "neg": {
        const inner = toPoly(node.value, variable);
        return inner ? inner.map((c) => fMul(frac(-1), c)) : null;
      }
      case "add":
      case "sub": {
        const a = toPoly(node.left, variable);
        const b = toPoly(node.right, variable);
        if (!a || !b) return null;
        return polyAdd(a, b, node.type === "add" ? 1 : -1);
      }
      case "mul": {
        const a = toPoly(node.left, variable);
        const b = toPoly(node.right, variable);
        return a && b ? polyMul(a, b) : null;
      }
      case "div": {
        const a = toPoly(node.left, variable);
        const b = toPoly(node.right, variable);
        if (!a || !b || b.length !== 1 || b[0].n === 0) return null;
        return a.map((c) => fDiv(c, b[0]));
      }
      case "pow": {
        const base = toPoly(node.base, variable);
        const exponent = toPoly(node.exponent, variable);
        if (!base || !exponent || exponent.length !== 1) return null;
        const value = exponent[0];
        if (value.d !== 1 || value.n < 0 || value.n > 12) return null;
        return polyPow(base, value.n);
      }
      default:
        return null;
    }
  }

  function polyEqual(a, b) {
    const length = Math.max(a.length, b.length);
    for (let i = 0; i < length; i += 1) {
      if (!fEq(a[i] || frac(0), b[i] || frac(0))) return false;
    }
    return true;
  }

  function variablesOf(node, set = new Set()) {
    if (node.type === "var") set.add(node.name);
    if (node.left) variablesOf(node.left, set);
    if (node.right) variablesOf(node.right, set);
    if (node.value) variablesOf(node.value, set);
    if (node.base) variablesOf(node.base, set);
    if (node.exponent) variablesOf(node.exponent, set);
    return [...set].sort();
  }

  function evaluate(node, env) {
    switch (node.type) {
      case "number":
        return node.value;
      case "var":
        return env[node.name];
      case "neg":
        return fMul(frac(-1), evaluate(node.value, env));
      case "add":
        return fAdd(evaluate(node.left, env), evaluate(node.right, env));
      case "sub":
        return fSub(evaluate(node.left, env), evaluate(node.right, env));
      case "mul":
        return fMul(evaluate(node.left, env), evaluate(node.right, env));
      case "div":
        return fDiv(evaluate(node.left, env), evaluate(node.right, env));
      case "pow": {
        const exponent = evaluate(node.exponent, env);
        if (exponent.d !== 1 || exponent.n < 0 || exponent.n > 12) {
          throw new Error("Unsupported exponent");
        }
        return fPow(evaluate(node.base, env), exponent.n);
      }
      default:
        throw new Error("Unknown node");
    }
  }

  /**
   * Check whether two expression strings are equivalent.
   * Returns { equivalent, method, detail }.
   */
  function polyProportional(a, b) {
    const length = Math.max(a.length, b.length);
    const get = (poly, index) => poly[index] || frac(0);
    let ratio = null;
    for (let i = 0; i < length; i += 1) {
      const x = get(a, i);
      const y = get(b, i);
      if (x.n === 0 && y.n === 0) continue;
      if (x.n === 0 || y.n === 0) return false;
      const r = fDiv(y, x);
      if (!ratio) ratio = r;
      else if (!fEq(r, ratio)) return false;
    }
    return true;
  }

  function verifyEquationStep(before, after) {
    const split = (text) => {
      const parts = String(text).split("=");
      return parts.length === 2 ? parts : null;
    };
    const left = split(before);
    const right = split(after);
    if (!left || !right) {
      return {
        equivalent: false,
        method: "unverifiable",
        detail: "An equation step needs exactly one = sign on each side.",
      };
    }
    try {
      const diffA = { type: "sub", left: parse(left[0]), right: parse(left[1]) };
      const diffB = { type: "sub", left: parse(right[0]), right: parse(right[1]) };
      const vars = [...new Set([...variablesOf(diffA), ...variablesOf(diffB)])];
      const variable = vars.length === 1 ? vars[0] : "x";
      const polyA = vars.length <= 1 ? toPoly(diffA, variable) : null;
      const polyB = vars.length <= 1 ? toPoly(diffB, variable) : null;

      if (polyA && polyB) {
        if (polyProportional(polyA, polyB)) {
          return {
            equivalent: true,
            method: "equation-equivalence",
            detail:
              "Both equations reduce to proportional polynomials, so they have the same solution set.",
          };
        }
        return {
          equivalent: false,
          method: "equation-equivalence",
          detail:
            "The reduced equations are not proportional, so the solution set may have changed.",
        };
      }

      // Multivariate equations: compare the difference functions numerically.
      const samples = [
        Object.fromEntries(vars.map((name, i) => [name, frac(2 + i)])),
        Object.fromEntries(vars.map((name, i) => [name, frac(-3 - i)])),
        Object.fromEntries(vars.map((name, i) => [name, frac(5 + 2 * i, 2)])),
      ];
      let ratio = null;
      for (const env of samples) {
        const a = evaluate(diffA, env);
        const b = evaluate(diffB, env);
        if (a.n === 0 && b.n === 0) continue;
        if (a.n === 0 || b.n === 0) {
          return {
            equivalent: false,
            method: "numerical-sampling",
            detail: "One equation vanishes where the other does not.",
          };
        }
        const r = fDiv(b, a);
        if (!ratio) ratio = r;
        else if (!fEq(r, ratio)) {
          return {
            equivalent: false,
            method: "numerical-sampling",
            detail: "The two equations are not proportional.",
          };
        }
      }
      return {
        equivalent: true,
        method: "numerical-sampling",
        detail:
          "The equations agreed at the sampled points. This is evidence, not a formal proof.",
      };
    } catch (error) {
      return { equivalent: false, method: "unverifiable", detail: error.message };
    }
  }

  function verifyStep(before, after) {
    const textA = String(before);
    const textB = String(after);

    // Propositional-logic steps: exhaustive truth tables are exact.
    if (MC.Logic && /[¬∧∨→↔]/.test(textA + textB)) {
      const verdict = MC.Logic.equivalent(textA, textB);
      if (verdict.equivalent !== null) {
        return {
          ...verdict,
          method: verdict.method === "truth-table" ? "truth-table" : verdict.method,
        };
      }
    }

    // Set-theoretic identities: exhaustive membership tables.
    if (MC.SetLogic && /[∪∩∅⊆]|\\cup|\\cap/.test(textA + textB)) {
      const a = textA.split("=");
      const b = textB.split("=");
      if (a.length === 2 && b.length === 2) {
        const left = MC.SetLogic.equivalent(a[0], b[0]);
        const right = MC.SetLogic.equivalent(a[1], b[1]);
        if (left.equivalent !== null && right.equivalent !== null) {
          const equivalent = left.equivalent && right.equivalent;
          return {
            equivalent,
            method: "membership-table",
            detail: equivalent
              ? "Both sides of the identity agree in every membership case."
              : left.detail || right.detail,
          };
        }
      }
      const verdict = MC.SetLogic.equivalent(textA, textB);
      if (verdict.equivalent !== null) return verdict;
    }

    // Equation steps: compare the reduced equations exactly.
    if (textA.includes("=") || textB.includes("=")) {
      return verifyEquationStep(textA, textB);
    }

    let astA;
    let astB;
    try {
      astA = parse(textA);
      astB = parse(textB);
    } catch (error) {
      return { equivalent: false, method: "unverifiable", detail: error.message };
    }

    const allVars = [...new Set([...variablesOf(astA), ...variablesOf(astB)])];
    const variable = allVars.length === 1 ? allVars[0] : "x";
    const polyA = toPoly(astA, variable);
    const polyB = toPoly(astB, variable);
    if (polyA && polyB) {
      return {
        equivalent: polyEqual(polyA, polyB),
        method: "polynomial-identity",
        detail:
          "Expanded both sides with exact rational coefficients and compared them term by term.",
      };
    }

    const vars = allVars;
    const samples = [
      Object.fromEntries(vars.map((name, i) => [name, frac(2 + i)])),
      Object.fromEntries(vars.map((name, i) => [name, frac(-3 - i)])),
      Object.fromEntries(vars.map((name, i) => [name, frac(5 + 2 * i, 2)])),
      Object.fromEntries(vars.map((name, i) => [name, frac(7 + 3 * i, 3)])),
    ];
    let checked = 0;
    for (const env of samples) {
      try {
        const a = evaluate(astA, env);
        const b = evaluate(astB, env);
        if (!fEq(a, b)) {
          return {
            equivalent: false,
            method: "numerical-sampling",
            detail: `The expressions differ at ${JSON.stringify(env)}.`,
          };
        }
        checked += 1;
      } catch {
        /* skip sample where a denominator is zero */
      }
    }
    if (checked < 2) {
      return {
        equivalent: false,
        method: "unverifiable",
        detail: "Not enough valid sample points to compare.",
      };
    }
    return {
      equivalent: true,
      method: "numerical-sampling",
      detail: `Agreed at ${checked} rational sample points. This is pedagogical evidence, not a formal proof.`,
    };
  }

  /**
   * Does the conclusion follow from the premises?
   * Exact for propositional logic (truth tables) and set statements
   * (membership tables).
   */
  function verifyInference(premises, conclusion) {
    const list = (premises || []).map(String);
    const text = String(conclusion ?? "");

    if (MC.SetLogic && /[∪∩∅⊆]|\\cup|\\cap/.test(list.join("") + text)) {
      return MC.SetLogic.entails(list, text);
    }

    if (MC.Logic) {
      try {
        const parsedPremises = list.map((premise) => MC.Logic.parse(premise));
        const parsedConclusion = MC.Logic.parse(text);
        const vars = [
          ...new Set([
            ...parsedPremises.flatMap((ast) => MC.Logic.variables(ast)),
            ...MC.Logic.variables(parsedConclusion),
          ]),
        ].sort();
        if (vars.length <= 10) {
          const total = 2 ** vars.length;
          for (let mask = 0; mask < total; mask += 1) {
            const env = {};
            vars.forEach((name, index) => {
              env[name] = Boolean((mask >> (vars.length - 1 - index)) & 1);
            });
            const premisesHold = parsedPremises.every((ast) =>
              MC.Logic.evaluate(ast, env)
            );
            if (premisesHold && !MC.Logic.evaluate(parsedConclusion, env)) {
              return {
                valid: false,
                method: "truth-table",
                detail: `The premises hold but the conclusion is false when ${vars
                  .map((name) => `${name}=${env[name]}`)
                  .join(", ")}.`,
                counterexample: env,
              };
            }
          }
          return {
            valid: true,
            method: "truth-table",
            detail: `Exhaustive truth table over ${vars.length} variable(s); the premises imply the conclusion.`,
          };
        }
      } catch (error) {
        return { valid: null, method: "unparseable", detail: error.message };
      }
    }

    return {
      valid: null,
      method: "unverifiable",
      detail: "This inference is not in a form that can be checked automatically.",
    };
  }

  /* ------------------------------------------------------------------ */
  /* Proof registry and tasks                                           */
  /* ------------------------------------------------------------------ */

  const proofs = new Map();
  const METHODS = [
    "direct",
    "contradiction",
    "induction",
    "contrapositive",
    "construction",
    "contrapositive",
  ];

  function define(exercise) {
    if (!exercise || !exercise.id) throw new Error("Proof needs an id");
    if (proofs.has(exercise.id)) throw new Error(`Duplicate proof ${exercise.id}`);
    proofs.set(exercise.id, {
      method: "direct",
      concepts: [],
      subject: "Mathematics",
      tasks: [],
      steps: [],
      ...exercise,
    });
    return proofs.get(exercise.id);
  }

  function list(filter = {}) {
    return [...proofs.values()].filter((exercise) => {
      if (filter.subject && exercise.subject !== filter.subject) return false;
      if (filter.method && exercise.method !== filter.method) return false;
      return true;
    });
  }

  function get(id) {
    return proofs.get(id) || null;
  }

  function normalize(value) {
    return String(value ?? "")
      .trim()
      .toLowerCase()
      .replace(/[−–]/g, "-")
      .replace(/\s+/g, "")
      .replace(/\\left|\\right/g, "");
  }

  /**
   * Convert a proof task into a regular question so the practice engine can
   * serve it. The proof's own checker stays authoritative.
   */
  function toQuestion(exerciseId, taskIndex = 0) {
    const exercise = get(exerciseId);
    if (!exercise) return null;
    const task = exercise.tasks[taskIndex];
    if (!task) return null;

    const base = {
      id: `proof:${exercise.id}:${taskIndex}`,
      source: "static",
      subject: exercise.subject,
      topic: "Proof",
      module: exercise.title,
      objective: task.prompt,
      difficulty: task.difficulty || "advanced",
      cognitive: "analysis",
      type: "proof",
      estimatedSeconds: 180,
      prerequisites: exercise.concepts,
      prompt: `${exercise.statement}\n\n${task.prompt}`,
      explanation: task.explanation || "",
      hints: task.hints || ["", "", ""],
      steps: exercise.steps.map((step) => ({
        title: step.id,
        detail: step.text,
      })),
    };

    if (task.type === "identify-error") {
      const choices = exercise.steps.map((step) => ({
        id: step.id,
        label: step.text,
        correct: step.id === task.answer,
        errorTag: "proof-error",
      }));
      return MC.Schema.makeQuestion({
        ...base,
        choices,
        answer: { kind: "choice", value: task.answer },
      });
    }

    if (task.type === "order-steps") {
      return MC.Schema.makeQuestion({
        ...base,
        choices: [],
        answer: { kind: "ordering", value: task.answer },
      });
    }

    // complete-step and free-response tasks
    return MC.Schema.makeQuestion({
      ...base,
      choices: [],
      answer: {
        kind: "expression",
        value: task.answer,
        accepted: task.accepted || [],
      },
    });
  }

  /**
   * Check a proof task. Returns pedagogical/formal labelling with the result.
   */
  function checkTask(exerciseId, taskIndex, response) {
    const exercise = get(exerciseId);
    if (!exercise) return { correct: false, verification: "unknown" };
    const task = exercise.tasks[taskIndex];
    if (!task) return { correct: false, verification: "unknown" };

    if (task.type === "deduce") {
      const verdict = verifyInference(task.premises || [], response);
      const matches = normalize(response) === normalize(task.answer);
      const valid = verdict.valid === true || matches;
      return {
        correct: valid,
        verification: verdict.method,
        feedback: valid
          ? `The conclusion follows. ${verdict.detail}`
          : `This does not follow. ${verdict.detail}`,
        expected: task.answer,
        detail: verdict.detail,
      };
    }

    if (task.type === "identify-error") {
      return {
        correct: response === task.answer,
        verification: "pedagogical",
        feedback: task.explanation || "",
        expected: task.answer,
      };
    }

    if (task.type === "order-steps") {
      const values = Array.isArray(response) ? response : [];
      const correct =
        values.length === task.answer.length &&
        values.every((value, index) => value === task.answer[index]);
      return {
        correct,
        verification: "pedagogical",
        feedback: task.explanation || "",
        expected: task.answer.join(" → "),
      };
    }

    // complete-step: first try algebraic equivalence with the expected step.
    const expected = task.answer;
    if (task.verify && task.previous) {
      const verdict = verifyStep(task.previous, response);
      const matchesExpected = normalize(response) === normalize(expected);
      const correct = verdict.equivalent || matchesExpected;
      return {
        correct,
        verification: verdict.method,
        feedback: correct
          ? `Step accepted. ${verdict.detail}`
          : `This step does not follow. ${verdict.detail}`,
        expected,
        detail: verdict.detail,
      };
    }

    const accepted = [expected, ...(task.accepted || [])].map(normalize);
    const correct = accepted.includes(normalize(response));
    return {
      correct,
      verification: "pedagogical",
      feedback: correct
        ? "This matches the expected reasoning."
        : `Compare with: ${expected}`,
      expected,
    };
  }

  function progressFor(exerciseId) {
    const exercise = get(exerciseId);
    if (!exercise || !MC.Storage || !MC.ProblemEngine) return null;
    const attempts = MC.Storage.load("attempts").filter((a) =>
      String(a.questionId).startsWith(`proof:${exerciseId}:`)
    );
    return {
      tasks: exercise.tasks.length,
      attempted: new Set(attempts.map((a) => a.questionId)).size,
      correct: new Set(
        attempts.filter((a) => a.correct).map((a) => a.questionId)
      ).size,
    };
  }

  MC.Proof = {
    METHODS,
    define,
    list,
    get,
    toQuestion,
    checkTask,
    verifyStep,
    verifyInference,
    parse,
    progressFor,
    count: () => proofs.size,
  };
})(typeof window !== "undefined" ? window : globalThis);
