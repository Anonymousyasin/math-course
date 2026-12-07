/*
 * Advanced course metadata: prerequisites, preparation, objectives, core
 * definitions, essential theorems, important proofs, applications, exercises,
 * further reading, and related subjects.
 *
 * Data lives in js/data/course-metadata.js; this file only validates and
 * resolves references.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const registry = new Map();

  const LIST_FIELDS = [
    "prerequisites",
    "objectives",
    "definitions",
    "theorems",
    "proofs",
    "applications",
    "exercises",
    "furtherReading",
    "relatedSubjects",
  ];

  function define(input) {
    if (!input || !input.subject) throw new Error("Course metadata needs a subject");
    if (registry.has(input.subject)) {
      throw new Error(`Duplicate course metadata for ${input.subject}`);
    }
    const record = {
      level: null,
      strand: null,
      preparation: "",
      ...input,
    };
    LIST_FIELDS.forEach((field) => {
      if (record[field] === undefined) record[field] = [];
      if (!Array.isArray(record[field])) {
        throw new Error(`${input.subject}: ${field} must be an array`);
      }
    });
    registry.set(record.subject, record);
    return record;
  }

  function get(subject) {
    return registry.get(subject) || null;
  }

  function list() {
    return [...registry.values()].sort((a, b) =>
      a.subject.localeCompare(b.subject)
    );
  }

  /**
   * Resolve statement/proof references and report anything missing.
   * Never throws when a registry is not loaded yet.
   */
  function resolve(subject) {
    const meta = get(subject);
    if (!meta) return null;
    const missing = [];
    const resolveIds = (ids, lookup, label) => {
      if (!lookup) return ids;
      return ids
        .map((id) => {
          const item = lookup(id);
          if (!item) {
            missing.push(`${label}:${id}`);
            return null;
          }
          return item;
        })
        .filter(Boolean);
    };

    const statements = MC.Statements || null;
    const proofs = MC.Proof || null;
    const definitions = resolveIds(meta.definitions, statements?.get, "statement");
    const theorems = resolveIds(meta.theorems, statements?.get, "statement");
    const proofsList = resolveIds(meta.proofs, proofs?.get, "proof");
    const furtherReading = resolveIds(
      meta.furtherReading,
      statements?.get,
      "statement"
    );

    return {
      ...meta,
      resolved: { definitions, theorems, proofs: proofsList, furtherReading },
      missing,
    };
  }

  function count() {
    return registry.size;
  }

  MC.CourseMetadata = { define, get, list, resolve, count, LIST_FIELDS };
})(typeof window !== "undefined" ? window : globalThis);
