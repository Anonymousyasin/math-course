/*
 * Set algebra and set-theoretic reasoning.
 *
 * Expressions are checked by exhaustive membership tables: an element either
 * belongs to each atomic set or not, and every set expression reduces to a
 * Boolean formula. This gives exact checks for identities such as
 * A ∪ (B ∩ C) = (A ∪ B) ∩ (A ∪ C) and for inferences such as
 * A ⊆ B, B ⊆ C ⊢ A ⊆ C.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});

  function normalize(text) {
    return String(text)
      .replace(/\\subseteq|\\subset/g, "⊆")
      .replace(/\\cup/g, "∪")
      .replace(/\\cap/g, "∩")
      .replace(/\\setminus/g, "∖")
      .replace(/\\emptyset|\\varnothing/g, "∅")
      .replace(/\\neg/g, "¬")
      .replace(/\\in/g, "∈");
  }

  function tokenize(source) {
    const text = normalize(source);
    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        tokens.push({ type: ch === "U" && i === text.length - 1 ? "universe" : "var", value: ch });
        i += 1;
        continue;
      }
      if ("∪∩∖¬∅()".includes(ch)) {
        tokens.push({ type: ch });
        i += 1;
        continue;
      }
      throw new Error(`Unexpected character ${ch}`);
    }
    return tokens;
  }

  function parse(source) {
    const tokens = tokenize(source);
    let position = 0;
    const peek = () => tokens[position];

    function expression() {
      let node = intersection();
      while (peek() && (peek().type === "∪" || peek().type === "∖")) {
        const op = tokens[position].type;
        position += 1;
        node = { type: op === "∪" ? "union" : "setminus", left: node, right: intersection() };
      }
      return node;
    }

    function intersection() {
      let node = factor();
      while (peek() && peek().type === "∩") {
        position += 1;
        node = { type: "intersection", left: node, right: factor() };
      }
      return node;
    }

    function factor() {
      const token = peek();
      if (!token) throw new Error("Unexpected end");
      if (token.type === "¬") {
        position += 1;
        return { type: "complement", value: factor() };
      }
      if (token.type === "(") {
        position += 1;
        const inner = expression();
        if (!peek() || peek().type !== ")") throw new Error("Missing )");
        position += 1;
        return inner;
      }
      if (token.type === "var") {
        position += 1;
        return { type: "var", name: token.value };
      }
      if (token.type === "universe") {
        position += 1;
        return { type: "universe" };
      }
      if (token.type === "∅") {
        position += 1;
        return { type: "empty" };
      }
      throw new Error(`Unexpected token ${token.type}`);
    }

    const ast = expression();
    if (position !== tokens.length) throw new Error("Trailing tokens");
    return ast;
  }

  function evaluate(ast, env) {
    switch (ast.type) {
      case "var":
        return Boolean(env[ast.name]);
      case "universe":
        return true;
      case "empty":
        return false;
      case "complement":
        return !evaluate(ast.value, env);
      case "union":
        return evaluate(ast.left, env) || evaluate(ast.right, env);
      case "intersection":
        return evaluate(ast.left, env) && evaluate(ast.right, env);
      case "setminus":
        return evaluate(ast.left, env) && !evaluate(ast.right, env);
      default:
        throw new Error(`Unknown node ${ast.type}`);
    }
  }

  function variables(ast, set = new Set()) {
    if (ast.type === "var") set.add(ast.name);
    if (ast.value) variables(ast.value, set);
    if (ast.left) variables(ast.left, set);
    if (ast.right) variables(ast.right, set);
    return [...set].sort();
  }

  function assignments(vars) {
    const rows = [];
    const total = 2 ** vars.length;
    for (let mask = 0; mask < total; mask += 1) {
      const env = {};
      vars.forEach((name, index) => {
        env[name] = Boolean((mask >> (vars.length - 1 - index)) & 1);
      });
      rows.push(env);
    }
    return rows;
  }

  function formatEnv(env) {
    return Object.entries(env)
      .map(([name, value]) => `${name}=${value ? "in" : "out"}`)
      .join(", ");
  }

  /** Exact equivalence of two set expressions. */
  function equivalent(a, b, maxVariables = 10) {
    let astA;
    let astB;
    try {
      astA = parse(a);
      astB = parse(b);
    } catch (error) {
      return { equivalent: null, method: "unparseable", detail: error.message };
    }
    const vars = [...new Set([...variables(astA), ...variables(astB)])].sort();
    if (vars.length > maxVariables) {
      return {
        equivalent: null,
        method: "too-many-sets",
        detail: `${vars.length} sets is too many for an exhaustive check.`,
      };
    }
    for (const env of assignments(vars)) {
      if (evaluate(astA, env) !== evaluate(astB, env)) {
        return {
          equivalent: false,
          method: "membership-table",
          detail: `They differ when ${formatEnv(env)}.`,
          counterexample: env,
        };
      }
    }
    return {
      equivalent: true,
      method: "membership-table",
      detail: `Exhaustive membership table over ${vars.length} set(s); every case agrees.`,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Statements: X = Y, X ⊆ Y                                           */
  /* ------------------------------------------------------------------ */

  function splitRelation(text) {
    const source = normalize(text);
    let depth = 0;
    for (let i = 0; i < source.length; i += 1) {
      const ch = source[i];
      if (ch === "(") depth += 1;
      else if (ch === ")") depth -= 1;
      else if (depth === 0 && (ch === "=" || ch === "⊆" || ch === "∈")) {
        return { left: source.slice(0, i), op: ch, right: source.slice(i + 1) };
      }
    }
    return { left: source, op: null, right: null };
  }

  function parseStatement(text) {
    const { left, op, right } = splitRelation(text);
    if (!op) return null;
    try {
      return { op, left: parse(left), right: parse(right), source: String(text) };
    } catch {
      return null;
    }
  }

  function statementValue(statement, env) {
    const left = evaluate(statement.left, env);
    const right = evaluate(statement.right, env);
    if (statement.op === "=") return left === right;
    if (statement.op === "⊆") return !left || right;
    if (statement.op === "∈") return right ? left : !left;
    return false;
  }

  /**
   * Does the conclusion follow from the premises?
   * Exact for statements over finitely many atomic sets.
   */
  function entails(premises, conclusion, maxVariables = 10) {
    const premiseStatements = (premises || []).map(parseStatement);
    const conclusionStatement = parseStatement(conclusion);
    if (conclusionStatement === null || premiseStatements.some((s) => s === null)) {
      return {
        valid: null,
        method: "unparseable",
        detail: "Use set expressions with = or ⊆, for example A ⊆ B.",
      };
    }
    const vars = [
      ...new Set(
        [...premiseStatements, conclusionStatement].flatMap((statement) => [
          ...variables(statement.left),
          ...variables(statement.right),
        ])
      ),
    ].sort();
    if (vars.length > maxVariables) {
      return {
        valid: null,
        method: "too-many-sets",
        detail: `${vars.length} sets is too many for an exhaustive check.`,
      };
    }
    for (const env of assignments(vars)) {
      const premisesHold = premiseStatements.every((statement) =>
        statementValue(statement, env)
      );
      if (premisesHold && !statementValue(conclusionStatement, env)) {
        return {
          valid: false,
          method: "membership-table",
          detail: `The premises hold but the conclusion fails when ${formatEnv(env)}.`,
          counterexample: env,
        };
      }
    }
    return {
      valid: true,
      method: "membership-table",
      detail: `Exhaustive membership table over ${vars.length} set(s); the premises imply the conclusion in every case.`,
    };
  }

  MC.SetLogic = { parse, evaluate, variables, equivalent, entails, parseStatement };
})(typeof window !== "undefined" ? window : globalThis);
