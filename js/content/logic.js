/*
 * Propositional logic: tokenizer, parser, evaluator, and truth tables.
 * Used by the discrete-mathematics generators and the proof verifier.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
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
      if (ch === "→" || text.startsWith("->", i)) {
        tokens.push({ type: "op", value: "→" });
        i += text.startsWith("->", i) ? 2 : 1;
        continue;
      }
      if (ch === "↔" || text.startsWith("<->", i)) {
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

  /** Are two propositions logically equivalent? Exhaustive for ≤ 10 vars. */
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
        method: "too-many-variables",
        detail: `${vars.length} variables is too many for an exhaustive check.`,
      };
    }
    const total = 2 ** vars.length;
    for (let mask = 0; mask < total; mask += 1) {
      const env = {};
      vars.forEach((name, index) => {
        env[name] = Boolean((mask >> (vars.length - 1 - index)) & 1);
      });
      const left = evaluate(astA, env);
      const right = evaluate(astB, env);
      if (left !== right) {
        const assignment = vars.map((name) => `${name}=${env[name]}`).join(", ");
        return {
          equivalent: false,
          method: "truth-table",
          detail: `They differ when ${assignment}: ${left} vs ${right}.`,
          counterexample: env,
        };
      }
    }
    return {
      equivalent: true,
      method: "truth-table",
      detail: `Exhaustive truth table over ${vars.length} variable(s); all ${total} cases agree.`,
    };
  }

  MC.Logic = { tokenize, parse, evaluate, variables, truthTable, equivalent };
})(typeof window !== "undefined" ? window : globalThis);
