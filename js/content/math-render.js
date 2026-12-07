/*
 * LaTeX subset → native MathML.
 *
 * Supported (documented subset): inline and display math, fractions, roots,
 * superscripts, subscripts, sums/integrals/limits, matrices, cases, set and
 * logic symbols, Greek letters, text, binomials, overlines, delimiters.
 *
 * Unsupported commands render as literal text with a visible warning; they
 * never throw. This is intentionally a subset, not a full TeX engine.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const NS = "http://www.w3.org/1998/Math/MathML";

  const GREEK = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε",
    zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ",
    lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ",
    tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
    Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  };

  const SYMBOLS = {
    cdot: "⋅", times: "×", div: "÷", pm: "±", mp: "∓", ast: "∗",
    le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", approx: "≈",
    equiv: "≡", propto: "∝", lt: "<", gt: ">", sim: "∼", cong: "≅",
    in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", supset: "⊃",
    supseteq: "⊇", cup: "∪", cap: "∩", setminus: "∖", emptyset: "∅",
    forall: "∀", exists: "∃", nexists: "∄", neg: "¬", land: "∧", lor: "∨",
    implies: "⇒", iff: "⇔", to: "→", rightarrow: "→", leftarrow: "←",
    Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", mapsto: "↦",
    infty: "∞", partial: "∂", nabla: "∇", ell: "ℓ", hbar: "ℏ",
    ldots: "…", cdots: "⋯", vdots: "⋮", ddots: "⋱",
    angle: "∠", triangle: "△", square: "□", circ: "∘", bullet: "•",
    langle: "⟨", rangle: "⟩", lvert: "|", rvert: "|", lVert: "‖", rVert: "‖",
    prime: "′", degree: "°",
  };

  const FUNCTIONS = [
    "sin", "cos", "tan", "cot", "sec", "csc", "arcsin", "arccos", "arctan",
    "sinh", "cosh", "tanh", "log", "ln", "exp", "lim", "max", "min", "sup",
    "inf", "det", "dim", "ker", "gcd", "deg",
  ];

  const BLACKBOARD = {
    R: "ℝ", N: "ℕ", Z: "ℤ", Q: "ℚ", C: "ℂ", P: "ℙ", F: "𝔽", H: "ℍ",
  };

  const BIG_OPERATORS = { sum: "∑", prod: "∏", int: "∫", iint: "∬", oint: "∮", bigcup: "⋃", bigcap: "⋂" };

  const SPACES = { ",": "0.17em", ";": "0.28em", ":": "0.22em", "!": "-0.17em", quad: "1em", qquad: "2em", " ": "0.25em" };

  /* ------------------------------------------------------------------ */
  /* Tokenizer                                                          */
  /* ------------------------------------------------------------------ */

  function tokenize(source) {
    const text = String(source ?? "");
    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === "\\") {
        let j = i + 1;
        if (j < text.length && /[a-zA-Z]/.test(text[j])) {
          while (j < text.length && /[a-zA-Z]/.test(text[j])) j += 1;
          tokens.push({ type: "command", value: text.slice(i + 1, j) });
        } else if (j < text.length) {
          tokens.push({ type: "command", value: text[j] });
          j += 1;
        } else {
          tokens.push({ type: "char", value: "\\" });
        }
        i = j;
      } else if (ch === "{") {
        tokens.push({ type: "open" });
        i += 1;
      } else if (ch === "}") {
        tokens.push({ type: "close" });
        i += 1;
      } else if (ch === "^" || ch === "_") {
        tokens.push({ type: ch });
        i += 1;
      } else if (ch === "&") {
        tokens.push({ type: "align" });
        i += 1;
      } else if (/\s/.test(ch)) {
        let j = i;
        while (j < text.length && /\s/.test(text[j])) j += 1;
        tokens.push({ type: "space" });
        i = j;
      } else {
        tokens.push({ type: "char", value: ch });
        i += 1;
      }
    }
    return tokens;
  }

  /* ------------------------------------------------------------------ */
  /* Parser → semantic nodes                                            */
  /* ------------------------------------------------------------------ */

  function parse(tokens) {
    let pos = 0;
    const warnings = [];

    const peek = () => tokens[pos];

    function readGroupText() {
      // Reads a balanced { ... } and returns its raw text.
      if (!peek() || peek().type !== "open") return "";
      pos += 1;
      let depth = 1;
      let text = "";
      while (pos < tokens.length && depth > 0) {
        const token = tokens[pos];
        if (token.type === "open") depth += 1;
        if (token.type === "close") depth -= 1;
        if (depth > 0) {
          if (token.type === "char") text += token.value;
          else if (token.type === "command") text += `\\${token.value}`;
          else if (token.type === "open") text += "{";
          else if (token.type === "close") text += "}";
          else if (token.type === "align") text += "&";
          else if (token.type === "^") text += "^";
          else if (token.type === "_") text += "_";
          else if (token.type === "space") text += " ";
        }
        pos += 1;
      }
      return text;
    }

    function parseArg() {
      if (!peek()) return { type: "mrow", children: [] };
      if (peek().type === "open") {
        pos += 1;
        const children = parseList((token) => token.type === "close");
        if (peek() && peek().type === "close") pos += 1;
        return { type: "mrow", children };
      }
      const atom = parseAtom();
      return { type: "mrow", children: atom ? [atom] : [] };
    }

    function argText() {
      const node = parseArg();
      return flattenText(node);
    }

    function flattenText(node) {
      if (!node) return "";
      if (node.type === "text") return node.value;
      if (node.children) return node.children.map(flattenText).join("");
      return node.value || "";
    }

    function parseList(stop) {
      const nodes = [];
      while (pos < tokens.length) {
        const token = peek();
        if (token.type === "space") {
          pos += 1;
          continue;
        }
        if (stop && stop(token)) break;
        if (token.type === "close") break;
        if (token.type === "align") {
          pos += 1;
          nodes.push({ type: "align" });
          continue;
        }
        if (token.type === "command" && token.value === "\\") {
          pos += 1;
          nodes.push({ type: "rowbreak" });
          continue;
        }
        if (token.type === "command" && token.value === "end") break;
        if (token.type === "command" && token.value === "right") break;
        const atom = parseAtom();
        if (!atom) continue;
        nodes.push(applyScripts(atom));
      }
      return nodes;
    }

    function applyScripts(base) {
      let sub = null;
      let sup = null;
      while (peek() && (peek().type === "^" || peek().type === "_")) {
        const kind = peek().type;
        pos += 1;
        const arg = parseArg();
        if (kind === "^") sup = arg;
        else sub = arg;
      }
      if (!sub && !sup) return base;
      if (base.type === "bigop") {
        if (sub && sup) return { type: "munderover", base: base.node, under: sub, over: sup };
        if (sub) return { type: "munder", base: base.node, under: sub };
        return { type: "mover", base: base.node, over: sup };
      }
      if (sub && sup) return { type: "msubsup", base, sub, sup };
      if (sub) return { type: "msub", base, sub };
      return { type: "msup", base, sup };
    }

    function parseAtom() {
      const token = peek();
      if (!token) return null;

      if (token.type === "open") {
        pos += 1;
        const children = parseList((t) => t.type === "close");
        if (peek() && peek().type === "close") pos += 1;
        return { type: "mrow", children };
      }

      if (token.type === "char") {
        pos += 1;
        if (/\d/.test(token.value)) {
          let digits = token.value;
          while (peek() && peek().type === "char" && /[\d.]/.test(peek().value)) {
            digits += peek().value;
            pos += 1;
          }
          return { type: "mn", value: digits };
        }
        if (/[a-zA-Z]/.test(token.value)) {
          return { type: "mi", value: token.value };
        }
        const operators = { "-": "−", "*": "∗", "'": "′" };
        return { type: "mo", value: operators[token.value] || token.value };
      }

      if (token.type === "^" || token.type === "_") {
        // Script without a base: attach to an empty row.
        return { type: "mrow", children: [] };
      }

      if (token.type === "command") {
        pos += 1;
        const name = token.value;

        if (GREEK[name]) return { type: "mi", value: GREEK[name] };
        if (SYMBOLS[name]) return { type: "mo", value: SYMBOLS[name] };
        if (BIG_OPERATORS[name]) {
          return { type: "bigop", node: { type: "mo", value: BIG_OPERATORS[name] } };
        }
        if (["lim", "max", "min", "sup", "inf"].includes(name)) {
          return { type: "bigop", node: { type: "mo", value: name } };
        }
        if (FUNCTIONS.includes(name)) {
          return { type: "mo", value: name, function: true };
        }
        if (SPACES[name] !== undefined) {
          return { type: "mspace", width: SPACES[name] };
        }

        switch (name) {
          case "frac":
          case "dfrac":
          case "tfrac":
            return { type: "mfrac", numerator: parseArg(), denominator: parseArg() };
          case "binom": {
            const top = parseArg();
            const bottom = parseArg();
            return {
              type: "mrow",
              children: [
                { type: "mo", value: "(", fence: true },
                { type: "mfrac", numerator: top, denominator: bottom, lineThickness: "0" },
                { type: "mo", value: ")", fence: true },
              ],
            };
          }
          case "sqrt": {
            if (peek() && peek().type === "char" && peek().value === "[") {
              // The tokenizer keeps [ as a char.
              pos += 1;
              const index = parseList((t) => t.type === "char" && t.value === "]");
              if (peek()) pos += 1;
              return { type: "mroot", base: parseArg(), index: { type: "mrow", children: index } };
            }
            return { type: "msqrt", base: parseArg() };
          }
          case "text":
          case "textrm":
          case "mathrm": {
            const text = readGroupText();
            return { type: "mtext", value: text };
          }
          case "mathbb": {
            const text = readGroupText();
            return { type: "mi", value: BLACKBOARD[text] || text };
          }
          case "operatorname": {
            const text = readGroupText();
            return { type: "mo", value: text, function: true };
          }
          case "left": {
            const openToken = peek();
            pos += 1;
            let open = "{";
            if (openToken) {
              if (openToken.type === "char") open = openToken.value;
              else if (openToken.type === "command") open = SYMBOLS[openToken.value] || openToken.value;
            }
            const children = parseList(
              (t) => t.type === "command" && t.value === "right"
            );
            let close = "}";
            if (peek() && peek().type === "command" && peek().value === "right") {
              pos += 1;
              const closeToken = peek();
              pos += 1;
              if (closeToken) {
                if (closeToken.type === "char") close = closeToken.value;
                else if (closeToken.type === "command") close = SYMBOLS[closeToken.value] || closeToken.value;
              }
            }
            const map = { ".": "", "{": "{", "}": "}", "|": "|" };
            return {
              type: "mrow",
              children: [
                ...(open === "." ? [] : [{ type: "mo", value: map[open] || open, fence: true, stretchy: true }]),
                ...children,
                ...(close === "." ? [] : [{ type: "mo", value: map[close] || close, fence: true, stretchy: true }]),
              ],
            };
          }
          case "overline": {
            const body = parseArg();
            return { type: "mover", base: body, over: { type: "mo", value: "¯" } };
          }
          case "underline": {
            const body = parseArg();
            return { type: "munder", base: body, under: { type: "mo", value: "_" } };
          }
          case "begin": {
            const env = readGroupText();
            const rows = [];
            let currentRow = [];
            let currentCell = [];
            const flushCell = () => {
              currentRow.push({ type: "mrow", children: currentCell });
              currentCell = [];
            };
            const flushRow = () => {
              flushCell();
              rows.push(currentRow);
              currentRow = [];
            };
            while (pos < tokens.length) {
              const t = peek();
              if (t.type === "command" && t.value === "end" && tokens[pos + 1]?.type === "open") {
                const saved = pos;
                pos += 1;
                const closing = readGroupText();
                if (closing === env) break;
                pos = saved;
              }
              if (t.type === "align") {
                pos += 1;
                flushCell();
                continue;
              }
              if (t.type === "command" && t.value === "\\") {
                pos += 1;
                flushRow();
                continue;
              }
              if (t.type === "close") {
                pos += 1;
                continue;
              }
              const atom = parseAtom();
              if (atom) currentCell.push(applyScripts(atom));
            }
            if (currentCell.length || currentRow.length) flushRow();
            const fenced = ["pmatrix", "bmatrix", "vmatrix", "cases", "matrix", "aligned", "array"];
            if (!fenced.includes(env)) {
              warnings.push(`Environment ${env} rendered as a plain table.`);
            }
            return {
              type: "mtable",
              environment: env,
              rows,
              fences:
                env === "pmatrix"
                  ? ["(", ")"]
                  : env === "bmatrix"
                    ? ["[", "]"]
                    : env === "vmatrix"
                      ? ["|", "|"]
                      : env === "cases"
                        ? ["{", ""]
                        : null,
            };
          }
          case "\\":
            return { type: "rowbreak" };
          case "{":
            return { type: "mo", value: "{" };
          case "}":
            return { type: "mo", value: "}" };
          case "%":
          case "$":
          case "&":
          case "#":
          case "_":
            return { type: "mo", value: name };
          default:
            warnings.push(`Unsupported command \\${name} rendered literally.`);
            return { type: "mtext", value: `\\${name}`, warning: true };
        }
      }

      pos += 1;
      return null;
    }

    const tree = { type: "math", children: parseList() };
    return { tree, warnings };
  }

  /* ------------------------------------------------------------------ */
  /* Semantic nodes → MathML                                            */
  /* ------------------------------------------------------------------ */

  function createMathML(document, node) {
    const el = (name) => document.createElementNS(NS, name);
    switch (node.type) {
      case "math": {
        const math = el("math");
        math.setAttribute("xmlns", NS);
        math.setAttribute("display", node.display ? "block" : "inline");
        node.children.forEach((child) => math.append(createMathML(document, child)));
        return math;
      }
      case "mrow": {
        const row = el("mrow");
        (node.children || []).forEach((child) => row.append(createMathML(document, child)));
        return row;
      }
      case "mn": {
        const mn = el("mn");
        mn.textContent = node.value;
        return mn;
      }
      case "mi": {
        const mi = el("mi");
        mi.textContent = node.value;
        return mi;
      }
      case "mo": {
        const mo = el("mo");
        mo.textContent = node.value;
        if (node.fence) mo.setAttribute("fence", "true");
        if (node.stretchy) mo.setAttribute("stretchy", "true");
        return mo;
      }
      case "mtext": {
        const mtext = el("mtext");
        mtext.textContent = node.value;
        if (node.warning) {
          mtext.setAttribute("mathcolor", "#b45309");
          mtext.setAttribute("title", node.value);
        }
        return mtext;
      }
      case "mspace": {
        const space = el("mspace");
        space.setAttribute("width", node.width);
        return space;
      }
      case "mfrac": {
        const frac = el("mfrac");
        if (node.lineThickness) frac.setAttribute("linethickness", node.lineThickness);
        frac.append(createMathML(document, node.numerator));
        frac.append(createMathML(document, node.denominator));
        return frac;
      }
      case "msqrt": {
        const sqrt = el("msqrt");
        sqrt.append(createMathML(document, node.base));
        return sqrt;
      }
      case "mroot": {
        const root = el("mroot");
        root.append(createMathML(document, node.base));
        root.append(createMathML(document, node.index));
        return root;
      }
      case "msup": {
        const sup = el("msup");
        sup.append(createMathML(document, node.base));
        sup.append(createMathML(document, node.sup));
        return sup;
      }
      case "msub": {
        const sub = el("msub");
        sub.append(createMathML(document, node.base));
        sub.append(createMathML(document, node.sub));
        return sub;
      }
      case "msubsup": {
        const sub = el("msubsup");
        sub.append(createMathML(document, node.base));
        sub.append(createMathML(document, node.sub));
        sub.append(createMathML(document, node.sup));
        return sub;
      }
      case "munder": {
        const under = el("munder");
        under.append(createMathML(document, node.base));
        under.append(createMathML(document, node.under));
        return under;
      }
      case "mover": {
        const over = el("mover");
        over.append(createMathML(document, node.base));
        over.append(createMathML(document, node.over));
        return over;
      }
      case "munderover": {
        const both = el("munderover");
        both.append(createMathML(document, node.base));
        both.append(createMathML(document, node.under));
        both.append(createMathML(document, node.over));
        return both;
      }
      case "bigop":
        return createMathML(document, node.node);
      case "mtable": {
        const table = el("mtable");
        if (node.environment === "cases" || node.environment === "aligned") {
          table.setAttribute("columnalign", "left");
        }
        node.rows.forEach((row) => {
          const tr = el("mtr");
          row.forEach((cell) => {
            const td = el("mtd");
            td.append(createMathML(document, cell));
            tr.append(td);
          });
          table.append(tr);
        });
        if (!node.fences) return table;
        const row = el("mrow");
        if (node.fences[0]) {
          const open = el("mo");
          open.textContent = node.fences[0];
          open.setAttribute("fence", "true");
          open.setAttribute("stretchy", "true");
          row.append(open);
        }
        row.append(table);
        if (node.fences[1]) {
          const close = el("mo");
          close.textContent = node.fences[1];
          close.setAttribute("fence", "true");
          close.setAttribute("stretchy", "true");
          row.append(close);
        }
        return row;
      }
      case "align":
      case "rowbreak":
        return el("mspace");
      default: {
        const fallback = el("mtext");
        fallback.textContent = String(node.value || "");
        return fallback;
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                         */
  /* ------------------------------------------------------------------ */

  function render(latex, options = {}) {
    const document = options.document || global.document;
    if (!document) throw new Error("MathRender needs a document");
    const { tree, warnings } = parse(tokenize(latex));
    tree.display = Boolean(options.display);
    const math = createMathML(document, tree);
    math.setAttribute("class", options.className || "math");
    math.setAttribute("data-warnings", warnings.join(" | "));
    return math;
  }

  function renderInto(element, latex, options = {}) {
    const math = render(latex, { ...options, document: element.ownerDocument });
    element.replaceChildren(math);
    return math;
  }

  function renderToString(latex, options = {}) {
    const math = render(latex, options);
    return math.outerHTML;
  }

  MC.MathRender = {
    render,
    renderInto,
    renderToString,
    parse,
    tokenize,
    supported: {
      fractions: true,
      roots: true,
      scripts: true,
      bigOperators: true,
      matrices: true,
      cases: true,
      text: true,
      blackboard: true,
      greek: true,
      logic: true,
      sets: true,
      delimiters: true,
      piecewise: true,
      vectors: "via \\begin{pmatrix} or \\langle",
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
