/*
 * MathCourse v2 data schema, stable ids, and record validation.
 * Every engine shares these record shapes.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Util = MC.Util;

  const DIFFICULTIES = ["beginner", "easy", "intermediate", "advanced", "expert"];
  const DIFFICULTY_WEIGHT = {
    beginner: 0.2,
    easy: 0.4,
    intermediate: 0.6,
    advanced: 0.8,
    expert: 1,
  };
  const COGNITIVE_LEVELS = [
    "recall",
    "understanding",
    "application",
    "analysis",
    "evaluation",
    "creation",
  ];
  const QUESTION_TYPES = [
    "multiple-choice",
    "multiple-select",
    "true-false",
    "numerical",
    "algebraic",
    "equation",
    "fill-blanks",
    "matching",
    "ordering",
    "proof",
    "multi-step",
    "word-problem",
    "error-identification",
  ];
  const RELATION_TYPES = [
    "prerequisiteOf",
    "dependsOn",
    "extends",
    "generalizes",
    "specializes",
    "relatedTo",
    "appliedIn",
    "equivalentTo",
    "contrastsWith",
  ];
  const STATEMENT_TYPES = [
    "definition",
    "axiom",
    "proposition",
    "lemma",
    "theorem",
    "corollary",
    "proof",
    "counterexample",
    "conjecture",
    "open-problem",
    "historical-note",
    "application",
    "reference",
  ];
  const MASTERY_BANDS = [
    { max: 39, key: "not-understood", label: "Not understood" },
    { max: 59, key: "developing", label: "Developing" },
    { max: 74, key: "basic", label: "Basic understanding" },
    { max: 89, key: "proficient", label: "Proficient" },
    { max: 100, key: "mastered", label: "Mastered" },
  ];

  const COLLECTIONS = [
    "concepts",
    "questions",
    "attempts",
    "mastery",
    "reviews",
    "mistakes",
    "notes",
    "edges",
    "sessions",
    "legacyProgress",
  ];

  function isPlainObject(value) {
    return (
      value !== null && typeof value === "object" && !Array.isArray(value)
    );
  }

  function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
  }

  function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function oneOf(value, allowed) {
    return allowed.includes(value);
  }

  function slugify(text) {
    return Util.slug(text);
  }

  function makeId(prefix, ...parts) {
    const body = parts
      .filter((part) => part !== undefined && part !== null && part !== "")
      .map((part) => slugify(part))
      .join(":");
    return body ? `${prefix}:${body}` : `${prefix}:${Util.uid()}`;
  }

  function masteryBand(score) {
    const value = Util.clamp(Number(score) || 0, 0, 100);
    return MASTERY_BANDS.find((band) => value <= band.max) || MASTERY_BANDS[4];
  }

  /* ------------------------------------------------------------------ */
  /* Question                                                           */
  /* ------------------------------------------------------------------ */

  function makeChoice(id, label, options = {}) {
    return {
      id,
      label,
      correct: Boolean(options.correct),
      errorTag: options.errorTag || null,
      feedback: options.feedback || "",
    };
  }

  function makeQuestion(input = {}) {
    const type = oneOf(input.type, QUESTION_TYPES)
      ? input.type
      : "multiple-choice";
    const choices = Array.isArray(input.choices)
      ? input.choices.map((choice, index) =>
          makeChoice(
            choice.id || `c${index + 1}`,
            choice.label,
            choice
          )
        )
      : [];
    const hints = Array.isArray(input.hints) ? input.hints.filter(Boolean) : [];
    while (hints.length < 3) hints.push("");

    return {
      id: input.id || Util.uid("q"),
      source: input.source === "static" ? "static" : "generated",
      generatorId: input.generatorId || null,
      seed: isFiniteNumber(input.seed) ? input.seed : null,
      subject: input.subject || "Unclassified",
      topic: input.topic || "General",
      module: input.module || null,
      objective: input.objective || "",
      difficulty: oneOf(input.difficulty, DIFFICULTIES)
        ? input.difficulty
        : "easy",
      cognitive: oneOf(input.cognitive, COGNITIVE_LEVELS)
        ? input.cognitive
        : "application",
      type,
      estimatedSeconds: isFiniteNumber(input.estimatedSeconds)
        ? Math.max(10, Math.round(input.estimatedSeconds))
        : 60,
      prerequisites: Array.isArray(input.prerequisites)
        ? input.prerequisites.filter(Boolean)
        : [],
      prompt: input.prompt || "",
      choices,
      answer: input.answer || { kind: "text", value: "" },
      explanation: input.explanation || "",
      hints: hints.slice(0, 3),
      steps: Array.isArray(input.steps) ? input.steps : [],
      verification: input.verification || {
        method: "unverified",
        checked: false,
      },
    };
  }

  function validateQuestion(question) {
    const errors = [];
    if (!isPlainObject(question)) return ["not an object"];
    if (!isNonEmptyString(question.id)) errors.push("id");
    if (!isNonEmptyString(question.subject)) errors.push("subject");
    if (!isNonEmptyString(question.topic)) errors.push("topic");
    if (!oneOf(question.difficulty, DIFFICULTIES)) errors.push("difficulty");
    if (!oneOf(question.cognitive, COGNITIVE_LEVELS)) errors.push("cognitive");
    if (!oneOf(question.type, QUESTION_TYPES)) errors.push("type");
    if (!isNonEmptyString(question.prompt)) errors.push("prompt");
    if (!isPlainObject(question.answer)) errors.push("answer");
    if (!isFiniteNumber(question.estimatedSeconds))
      errors.push("estimatedSeconds");

    const answer = question.answer || {};
    if (answer.kind === "choice") {
      if (!Array.isArray(question.choices) || question.choices.length < 2) {
        errors.push("choices");
      } else {
        const correct = question.choices.filter((choice) => choice.correct);
        const required = question.type === "multiple-select" ? 1 : 1;
        if (correct.length < required) errors.push("correct-choice");
        if (question.type !== "multiple-select" && correct.length !== 1) {
          errors.push("single-correct-choice");
        }
        const ids = new Set(question.choices.map((choice) => choice.id));
        if (ids.size !== question.choices.length) errors.push("choice-ids");
      }
    }
    if (answer.kind === "number" && !isFiniteNumber(answer.value)) {
      errors.push("numeric-answer");
    }
    if (
      ["text", "expression", "equation"].includes(answer.kind) &&
      !isNonEmptyString(String(answer.value))
    ) {
      errors.push("answer-value");
    }
    return errors;
  }

  function validateConcept(concept) {
    const errors = [];
    if (!isPlainObject(concept)) return ["not an object"];
    if (!isNonEmptyString(concept.id)) errors.push("id");
    if (!isNonEmptyString(concept.name)) errors.push("name");
    if (!isNonEmptyString(concept.subject)) errors.push("subject");
    if (!Array.isArray(concept.prerequisites)) errors.push("prerequisites");
    return errors;
  }

  function validateEdge(edge) {
    const errors = [];
    if (!isPlainObject(edge)) return ["not an object"];
    if (!isNonEmptyString(edge.from)) errors.push("from");
    if (!isNonEmptyString(edge.to)) errors.push("to");
    if (!oneOf(edge.type, RELATION_TYPES)) errors.push("type");
    if (edge.from === edge.to) errors.push("self-loop");
    return errors;
  }

  function validateAttempt(attempt) {
    const errors = [];
    if (!isPlainObject(attempt)) return ["not an object"];
    if (!isNonEmptyString(attempt.id)) errors.push("id");
    if (!isNonEmptyString(attempt.questionId)) errors.push("questionId");
    if (!isNonEmptyString(attempt.topic)) errors.push("topic");
    if (typeof attempt.correct !== "boolean") errors.push("correct");
    if (!isFiniteNumber(attempt.at)) errors.push("at");
    return errors;
  }

  function validateMistake(mistake) {
    const errors = [];
    if (!isPlainObject(mistake)) return ["not an object"];
    if (!isNonEmptyString(mistake.id)) errors.push("id");
    if (!isNonEmptyString(mistake.topic)) errors.push("topic");
    if (!isNonEmptyString(mistake.correctAnswer)) errors.push("correctAnswer");
    if (!isFiniteNumber(mistake.occurrences)) errors.push("occurrences");
    return errors;
  }

  function validateNote(note) {
    const errors = [];
    if (!isPlainObject(note)) return ["not an object"];
    if (!isNonEmptyString(note.id)) errors.push("id");
    if (!isNonEmptyString(note.title)) errors.push("title");
    if (typeof note.body !== "string") errors.push("body");
    if (!isFiniteNumber(note.updatedAt)) errors.push("updatedAt");
    return errors;
  }

  function validateMastery(record) {
    const errors = [];
    if (!isPlainObject(record)) return ["not an object"];
    if (!isNonEmptyString(record.topicKey)) errors.push("topicKey");
    if (!isFiniteNumber(record.score)) errors.push("score");
    if (record.score < 0 || record.score > 100) errors.push("score-range");
    return errors;
  }

  function validateReview(record) {
    const errors = [];
    if (!isPlainObject(record)) return ["not an object"];
    if (!isNonEmptyString(record.topicKey)) errors.push("topicKey");
    if (!isFiniteNumber(record.dueAt)) errors.push("dueAt");
    if (!isFiniteNumber(record.intervalDays)) errors.push("intervalDays");
    return errors;
  }

  const VALIDATORS = {
    concepts: validateConcept,
    questions: validateQuestion,
    attempts: validateAttempt,
    mastery: validateMastery,
    reviews: validateReview,
    mistakes: validateMistake,
    notes: validateNote,
    edges: validateEdge,
    sessions: (session) =>
      isPlainObject(session) && isNonEmptyString(session.id)
        ? []
        : ["id"],
    legacyProgress: (record) =>
      isPlainObject(record) && isNonEmptyString(record.courseKey)
        ? []
        : ["courseKey"],
  };

  MC.Schema = {
    SCHEMA_VERSION: 1,
    DIFFICULTIES,
    DIFFICULTY_WEIGHT,
    COGNITIVE_LEVELS,
    QUESTION_TYPES,
    RELATION_TYPES,
    STATEMENT_TYPES,
    MASTERY_BANDS,
    COLLECTIONS,
    masteryBand,
    slugify,
    makeId,
    makeQuestion,
    makeChoice,
    validateQuestion,
    validateConcept,
    validateEdge,
    validateAttempt,
    validateMistake,
    validateNote,
    validateMastery,
    validateReview,
    validate(collection, record) {
      const validator = VALIDATORS[collection];
      return validator ? validator(record) : [];
    },
    isPlainObject,
    isNonEmptyString,
    isFiniteNumber,
  };
})(typeof window !== "undefined" ? window : globalThis);
