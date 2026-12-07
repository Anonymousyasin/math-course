/*
 * Registry for mathematical statements: definitions, axioms, theorems,
 * lemmas, conjectures, open problems, and the rest.
 *
 * Data lives in js/data/statements.js; this file only provides structure
 * and lookup so new statements need no code changes.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Schema = MC.Schema;
  const registry = new Map();

  function define(statement) {
    if (!statement || !statement.id) throw new Error("Statement needs an id");
    if (!Schema.STATEMENT_TYPES.includes(statement.type)) {
      throw new Error(`Unknown statement type ${statement.type}`);
    }
    if (registry.has(statement.id)) {
      throw new Error(`Duplicate statement ${statement.id}`);
    }
    registry.set(statement.id, {
      title: statement.id,
      body: "",
      latex: "",
      subject: "General",
      concepts: [],
      references: [],
      ...statement,
    });
    return registry.get(statement.id);
  }

  function get(id) {
    return registry.get(id) || null;
  }

  function list(filter = {}) {
    return [...registry.values()].filter((statement) => {
      if (filter.type && statement.type !== filter.type) return false;
      if (filter.subject && statement.subject !== filter.subject) return false;
      if (
        filter.concept &&
        !(statement.concepts || []).includes(filter.concept)
      ) {
        return false;
      }
      return true;
    });
  }

  function byType() {
    const counts = {};
    registry.forEach((statement) => {
      counts[statement.type] = (counts[statement.type] || 0) + 1;
    });
    return counts;
  }

  MC.Statements = {
    define,
    get,
    list,
    byType,
    types: Schema.STATEMENT_TYPES,
    count: () => registry.size,
  };
})(typeof window !== "undefined" ? window : globalThis);
