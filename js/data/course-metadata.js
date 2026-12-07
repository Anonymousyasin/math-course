/*
 * Advanced course metadata for selected subjects across the curriculum.
 * References point at the statement and proof registries.
 */
(function (global) {
  "use strict";
  const M = global.MC.CourseMetadata;

  M.define({
    subject: "Multiplication & Division",
    level: "foundations",
    strand: "Number",
    prerequisites: ["Addition & Subtraction"],
    preparation:
      "Fluent addition and subtraction within 100, and the idea of equal groups.",
    objectives: [
      "Model multiplication as equal groups and arrays.",
      "Distinguish sharing from grouping in division.",
      "Use fact families to connect multiplication and division.",
      "Multiply a multi-digit number by a one-digit factor.",
      "Interpret remainders in context.",
    ],
    exercises: [
      {
        concept: "concept:multiplication",
        generators: ["arithmetic.mul", "arithmetic.trueFalse"],
      },
      {
        concept: "concept:division",
        generators: ["arithmetic.div", "arithmetic.divRemainder"],
      },
      { concept: "concept:area", generators: ["geometry.matching"] },
    ],
    relatedSubjects: ["Fractions: Concepts & Equivalence", "Place Value"],
  });

  M.define({
    subject: "Algebra I",
    level: "middle-school",
    strand: "Algebra",
    prerequisites: ["Pre-Algebra"],
    preparation:
      "Comfort with arithmetic expressions, negative numbers, and the order of operations.",
    objectives: [
      "Solve linear equations and inequalities.",
      "Read and write algebraic expressions.",
      "Graph lines and interpret slope.",
      "Solve systems of two linear equations.",
    ],
    definitions: ["statement:definition-prime"],
    exercises: [
      { concept: "concept:linear-equation", generators: ["algebra.linear"] },
      { concept: "concept:like-terms", generators: ["algebra.simplify", "algebra.multiSelect"] },
      { concept: "concept:system-equations", generators: ["algebra.system"] },
    ],
    relatedSubjects: ["Geometry", "Algebra II"],
  });

  M.define({
    subject: "Calculus I",
    level: "high-school",
    strand: "Analysis",
    prerequisites: ["Precalculus"],
    preparation:
      "Functions, graphs, trigonometry, and comfort with symbolic manipulation.",
    objectives: [
      "Compute limits from tables, graphs, and algebra.",
      "Differentiate polynomials and simple functions.",
      "Interpret the derivative as a rate of change.",
      "Use the fundamental theorem of calculus.",
    ],
    definitions: ["statement:definition-continuity", "statement:definition-limit"],
    theorems: ["statement:theorem-ftc"],
    proofs: ["proof:sum-first-n"],
    applications: [
      "Velocity and acceleration as derivatives.",
      "Area and accumulation as integrals.",
    ],
    exercises: [
      { concept: "concept:limit", generators: ["calculus.limit"] },
      { concept: "concept:derivative", generators: ["calculus.derivative"] },
      { concept: "concept:integral", generators: ["calculus.integral"] },
    ],
    relatedSubjects: ["Calculus II", "Differential Equations", "Real Analysis"],
  });

  M.define({
    subject: "Linear Algebra",
    level: "undergraduate",
    strand: "Algebra",
    prerequisites: ["Algebra II"],
    preparation:
      "Basic algebra, coordinate geometry, and willingness to write definitions carefully.",
    objectives: [
      "Work with vectors, matrices, and linear systems.",
      "Compute determinants and eigenvalues.",
      "Explain bases, dimension, and linear transformations.",
    ],
    exercises: [
      { concept: "concept:determinant", generators: ["linearAlgebra.det2"] },
      { concept: "concept:vector", generators: ["geometry.distance"] },
    ],
    relatedSubjects: [
      "Abstract Algebra",
      "Functional Analysis",
      "Differential Equations",
    ],
  });

  M.define({
    subject: "Real Analysis",
    level: "undergraduate",
    strand: "Analysis",
    prerequisites: ["Calculus II", "Discrete Mathematics"],
    preparation:
      "Calculus fluency and comfort writing short proofs.",
    objectives: [
      "Work with the ε–δ definitions of limit and continuity.",
      "Prove elementary facts about sequences and series.",
      "Distinguish rigorous proof from computation.",
      "Use the fundamental theorem of calculus rigorously.",
    ],
    definitions: ["statement:definition-limit", "statement:definition-continuity"],
    theorems: ["statement:theorem-ftc"],
    proofs: ["proof:sqrt2-irrational"],
    applications: [
      "Foundations for probability and differential equations.",
      "Rigorous justification of calculus.",
    ],
    exercises: [
      { concept: "concept:limit", generators: ["calculus.limit", "calculus.series"] },
      { concept: "concept:real-analysis", generators: ["calculus.integral"] },
    ],
    furtherReading: ["statement:reference-rudin"],
    relatedSubjects: [
      "Topology",
      "Measure & Integration",
      "Complex Analysis",
    ],
  });

  M.define({
    subject: "Abstract Algebra",
    level: "undergraduate",
    strand: "Algebra",
    prerequisites: ["Linear Algebra"],
    preparation:
      "Proof-writing experience and familiarity with sets and functions.",
    objectives: [
      "Define and recognize groups, rings, and fields.",
      "Prove basic facts from the axioms.",
      "Use symmetry as a source of examples.",
    ],
    definitions: ["statement:definition-group"],
    proofs: ["proof:infinitely-many-primes"],
    relatedSubjects: [
      "Group Theory (Introduction)",
      "Number Theory",
      "Galois Theory",
    ],
  });

  M.define({
    subject: "Number Theory",
    level: "undergraduate",
    strand: "Number Theory",
    prerequisites: ["Abstract Algebra"],
    preparation:
      "Proof techniques, especially contradiction and induction.",
    objectives: [
      "Prove the infinitude of primes.",
      "Work with divisibility, parity, and prime factorization.",
      "Explain why √2 is irrational.",
      "Connect number theory to modern applications.",
    ],
    definitions: ["statement:definition-prime"],
    theorems: ["statement:theorem-infinite-primes", "statement:corollary-sqrt2"],
    proofs: ["proof:sqrt2-irrational", "proof:infinitely-many-primes"],
    applications: ["Cryptography", "statement:application-rsa"],
    exercises: [
      { concept: "concept:prime", generators: ["arithmetic.divRemainder"] },
    ],
    relatedSubjects: ["Abstract Algebra", "Analytic Number Theory"],
  });

  M.define({
    subject: "Topology",
    level: "undergraduate",
    strand: "Geometry",
    prerequisites: ["Real Analysis"],
    preparation:
      "Limits, sets, and the habit of checking definitions against examples.",
    objectives: [
      "Work with open sets, continuity, and compactness.",
      "Compare metric spaces with general topological spaces.",
      "Build intuition with manifolds and quotient spaces.",
    ],
    definitions: ["statement:definition-continuity"],
    relatedSubjects: [
      "Algebraic Topology",
      "Riemannian Geometry",
      "Measure & Integration",
    ],
  });
})(typeof window !== "undefined" ? window : globalThis);
