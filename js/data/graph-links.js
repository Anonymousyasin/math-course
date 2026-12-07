/*
 * Curated graph metadata: subject prerequisites, extra concept relations,
 * and module outlines for subjects that have full courses.
 *
 * This is data. Adding a subject or a relationship is a data edit; the graph
 * code discovers it automatically.
 */
(function (global) {
  "use strict";

  global.MC_GRAPH_LINKS = {
    /* subject name → prerequisite subject names (exact catalog names) */
    subjectPrerequisites: {
      "Place Value": ["Counting & Number Sense"],
      "Addition & Subtraction": ["Place Value"],
      "Multiplication & Division": ["Addition & Subtraction"],
      "Fractions: Concepts & Equivalence": ["Multiplication & Division"],
      "Decimals & Decimal Place Value": [
        "Fractions: Concepts & Equivalence",
        "Place Value",
      ],
      "Introduction to Percentages": ["Decimals & Decimal Place Value"],
      "Pre-Algebra": ["Addition & Subtraction", "Multiplication & Division"],
      "Algebra I": ["Pre-Algebra"],
      Geometry: ["Algebra I"],
      "Algebra II": ["Algebra I", "Geometry"],
      Trigonometry: ["Geometry", "Algebra II"],
      Precalculus: ["Algebra II", "Trigonometry"],
      "Calculus I": ["Precalculus"],
      "Calculus II": ["Calculus I"],
      "Calculus III": ["Calculus II"],
      "Linear Algebra": ["Algebra II"],
      "Differential Equations": ["Calculus II"],
      "Real Analysis": ["Calculus II"],
      "Abstract Algebra": ["Linear Algebra"],
      "Group Theory (Introduction)": ["Abstract Algebra"],
      "Number Theory": ["Abstract Algebra"],
      Topology: ["Real Analysis"],
      "Probability Theory": ["Calculus II"],
      "Complex Analysis": ["Real Analysis"],
      "Measure & Integration": ["Real Analysis"],
      "Functional Analysis": ["Measure & Integration", "Linear Algebra"],
      "Algebraic Topology": ["Topology", "Group Theory (Introduction)"],
      "Set Theory": ["Discrete Mathematics"],
      "Category Theory": ["Abstract Algebra", "Set Theory"],
      "Homotopy Theory": ["Algebraic Topology"],
      "Analytic Number Theory": ["Number Theory", "Complex Analysis"],
      "Riemannian Geometry": ["Topology"],
      "Stochastic Processes": ["Probability Theory"],
      "Numerical Analysis": ["Calculus II", "Linear Algebra"],
      "Partial Differential Equations": ["Differential Equations", "Real Analysis"],
      "Derived Algebraic Geometry": ["Algebraic Topology", "Abstract Algebra"],
    },

    /* Extra concept relationships beyond prerequisites. */
    conceptRelations: [
      { from: "concept:multiplication", to: "concept:addition", type: "extends" },
      { from: "concept:division", to: "concept:fraction", type: "equivalentTo" },
      { from: "concept:rational-number", to: "concept:fraction", type: "generalizes" },
      { from: "concept:decimal", to: "concept:fraction", type: "relatedTo" },
      { from: "concept:group", to: "concept:symmetry", type: "generalizes" },
      { from: "concept:ring", to: "concept:group", type: "extends" },
      { from: "concept:field", to: "concept:ring", type: "extends" },
      { from: "concept:topology", to: "concept:metric-space", type: "generalizes" },
      { from: "concept:manifold", to: "concept:topology", type: "extends" },
      { from: "concept:real-analysis", to: "concept:limit", type: "extends" },
      { from: "concept:probability-theory", to: "concept:probability", type: "extends" },
      { from: "concept:integral", to: "concept:area", type: "extends" },
      { from: "concept:derivative", to: "concept:differential-equation", type: "appliedIn" },
      { from: "concept:matrix", to: "concept:vector", type: "appliedIn" },
      { from: "concept:group", to: "concept:galois-theory", type: "appliedIn" },
      { from: "concept:prime", to: "concept:zeta-function", type: "relatedTo" },
      { from: "concept:even-odd", to: "concept:prime", type: "relatedTo" },
      { from: "concept:homotopy-theory", to: "concept:algebraic-topology", type: "extends" },
      { from: "concept:scheme-theory", to: "concept:algebraic-geometry", type: "extends" },
      { from: "concept:category-theory", to: "concept:set", type: "extends" },
      { from: "concept:expected-value", to: "concept:statistics", type: "appliedIn" },
      { from: "concept:combinatorics", to: "concept:probability", type: "appliedIn" },
      { from: "concept:complex-number", to: "concept:negative-number", type: "extends" },
      { from: "concept:limit", to: "concept:continuity", type: "prerequisiteOf" },
    ],

    /* Module outlines for subjects with complete courses. */
    modules: {
      "Place Value": [
        { title: "Every digit has a job", concepts: ["place-value"] },
        { title: "Bundle ten, make a new unit", concepts: ["place-value"] },
        { title: "Tens and ones", concepts: ["place-value"] },
        { title: "Hundreds and thousands", concepts: ["place-value"] },
        { title: "Three ways to write a number", concepts: ["place-value"] },
        { title: "Compare and order by place", concepts: ["place-value"] },
        { title: "Regroup, rename, reuse", concepts: ["place-value"] },
        { title: "Place value at work", concepts: ["place-value", "measurement"] },
      ],
      "Multiplication & Division": [
        { title: "Equal groups", concepts: ["multiplication"] },
        { title: "Arrays", concepts: ["multiplication", "area"] },
        { title: "Times tables", concepts: ["multiplication"] },
        { title: "Sharing and grouping", concepts: ["division"] },
        { title: "Fact families", concepts: ["fact-family"] },
        { title: "Multiply by place value", concepts: ["multiplication", "place-value"] },
        { title: "Remainders", concepts: ["division"] },
        { title: "Word problems", concepts: ["multiplication", "division"] },
      ],
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
