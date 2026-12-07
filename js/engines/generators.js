/*
 * Parameterized question-template framework.
 *
 * A template is pure data + a generate(rng, difficulty) function that
 * returns a question description. The framework normalizes it through the
 * shared schema, assigns stable ids, and runs the template's independent
 * `verify` function when one exists. A question that fails verification is
 * rejected rather than shown.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Schema = MC.Schema;
  const Util = MC.Util;

  const templates = new Map();
  const DIFFICULTY_ORDER = Schema.DIFFICULTIES;

  function difficultyIndex(value) {
    return Math.max(0, DIFFICULTY_ORDER.indexOf(value));
  }

  function nearestDifficulty(requested, supported) {
    if (!supported || !supported.length) return requested || "easy";
    if (supported.includes(requested)) return requested;
    const target = difficultyIndex(requested || "easy");
    return [...supported].sort(
      (a, b) =>
        Math.abs(difficultyIndex(a) - target) -
        Math.abs(difficultyIndex(b) - target)
    )[0];
  }

  function define(template) {
    if (!template || !template.id) throw new Error("Template needs an id");
    if (typeof template.generate !== "function") {
      throw new Error(`Template ${template.id} needs generate()`);
    }
    if (templates.has(template.id)) {
      throw new Error(`Duplicate template ${template.id}`);
    }
    templates.set(template.id, {
      difficulties: DIFFICULTY_ORDER,
      concepts: [],
      ...template,
    });
    return templates.get(template.id);
  }

  function get(id) {
    return templates.get(id) || null;
  }

  function list(filter = {}) {
    return [...templates.values()].filter((template) => {
      if (filter.subject && template.subject !== filter.subject) return false;
      if (filter.topic && template.topic !== filter.topic) return false;
      if (
        filter.difficulty &&
        !template.difficulties.includes(filter.difficulty)
      ) {
        return false;
      }
      return true;
    });
  }

  /** Builds a multiple-choice question input with shuffled options. */
  function buildChoice(rng, spec) {
    const correctLabel = spec.correct;
    const wrong = (spec.distractors || []).map((item) =>
      typeof item === "string" ? { label: item } : item
    );
    const entries = [
      { label: correctLabel, correct: true },
      ...wrong,
    ];
    const shuffled = rng.shuffle(entries);
    const choices = shuffled.map((entry, index) => ({
      id: `c${index + 1}`,
      label: entry.label,
      correct: Boolean(entry.correct),
      errorTag: entry.errorTag || null,
      feedback: entry.feedback || "",
    }));
    const correctChoice = choices.find((choice) => choice.correct);
    return {
      type: spec.type || "multiple-choice",
      prompt: spec.prompt,
      choices,
      answer: { kind: "choice", value: correctChoice.id },
      explanation: spec.explanation,
      hints: spec.hints,
      steps: spec.steps || [],
      estimatedSeconds: spec.estimatedSeconds,
      cognitive: spec.cognitive || "application",
      objective: spec.objective,
      prerequisites: spec.prerequisites,
      difficulty: spec.difficulty,
    };
  }

  /** Builds a numeric-answer question input. */
  function buildNumeric(rng, spec) {
    return {
      type: spec.type || "numerical",
      prompt: spec.prompt,
      choices: [],
      answer: {
        kind: "number",
        value: spec.value,
        tolerance: spec.tolerance ?? 0,
        display: spec.display ?? String(spec.value),
        unit: spec.unit || "",
      },
      explanation: spec.explanation,
      hints: spec.hints,
      steps: spec.steps || [],
      estimatedSeconds: spec.estimatedSeconds,
      cognitive: spec.cognitive || "application",
      objective: spec.objective,
      prerequisites: spec.prerequisites,
      difficulty: spec.difficulty,
    };
  }

  /** Builds a short-text answer question input. */
  function buildText(rng, spec) {
    return {
      type: spec.type || "algebraic",
      prompt: spec.prompt,
      choices: [],
      answer: {
        kind: spec.kind || "text",
        value: spec.value,
        accepted: spec.accepted || [],
      },
      explanation: spec.explanation,
      hints: spec.hints,
      steps: spec.steps || [],
      estimatedSeconds: spec.estimatedSeconds,
      cognitive: spec.cognitive || "application",
      objective: spec.objective,
      prerequisites: spec.prerequisites,
      difficulty: spec.difficulty,
    };
  }

  /** Builds a true/false question input. */
  function buildTrueFalse(rng, spec) {
    return buildChoice(rng, {
      ...spec,
      correct: spec.value ? "True" : "False",
      distractors: [{ label: spec.value ? "False" : "True", errorTag: "negated-truth" }],
      type: "true-false",
    });
  }

  /** Builds a multiple-select question input. */
  function buildMultiSelect(rng, spec) {
    const entries = [
      ...spec.correct.map((label) => ({ label, correct: true })),
      ...(spec.distractors || []).map((item) =>
        typeof item === "string" ? { label: item } : { ...item, correct: false }
      ),
    ];
    const shuffled = rng.shuffle(entries);
    const choices = shuffled.map((entry, index) => ({
      id: `c${index + 1}`,
      label: entry.label,
      correct: Boolean(entry.correct),
      errorTag: entry.errorTag || null,
      feedback: entry.feedback || "",
    }));
    return {
      type: "multiple-select",
      prompt: spec.prompt,
      choices,
      answer: {
        kind: "multi-choice",
        value: choices.filter((choice) => choice.correct).map((choice) => choice.id),
      },
      explanation: spec.explanation,
      hints: spec.hints,
      steps: spec.steps || [],
      estimatedSeconds: spec.estimatedSeconds,
      cognitive: spec.cognitive || "analysis",
      objective: spec.objective,
      prerequisites: spec.prerequisites,
      difficulty: spec.difficulty,
    };
  }

  /** Builds a fill-in-the-blanks question input. */
  function buildFillBlanks(rng, spec) {
    return {
      type: "fill-blanks",
      prompt: spec.prompt,
      choices: [],
      answer: { kind: "fill-blanks", value: spec.blanks },
      explanation: spec.explanation,
      hints: spec.hints,
      steps: spec.steps || [],
      estimatedSeconds: spec.estimatedSeconds,
      cognitive: spec.cognitive || "application",
      objective: spec.objective,
      prerequisites: spec.prerequisites,
      difficulty: spec.difficulty,
    };
  }

  /** Builds a matching question input from a plain object of pairs. */
  function buildMatching(rng, spec) {
    return {
      type: "matching",
      prompt: spec.prompt,
      choices: [],
      answer: { kind: "matching", value: spec.pairs },
      explanation: spec.explanation,
      hints: spec.hints,
      steps: spec.steps || [],
      estimatedSeconds: spec.estimatedSeconds,
      cognitive: spec.cognitive || "understanding",
      objective: spec.objective,
      prerequisites: spec.prerequisites,
      difficulty: spec.difficulty,
    };
  }

  function generate(id, options = {}) {
    const template = get(id);
    if (!template) throw new Error(`Unknown template ${id}`);
    const seed =
      Number.isFinite(options.seed) && options.seed > 0
        ? Math.floor(options.seed)
        : Math.floor(Math.random() * 2147483646) + 1;
    const difficulty = nearestDifficulty(
      options.difficulty,
      template.difficulties
    );
    const rng = Util.rng(seed);
    const input = template.generate(rng, difficulty);
    if (!input) throw new Error(`Template ${id} returned nothing`);

    const question = Schema.makeQuestion({
      ...input,
      id: `gen:${id}:${seed}`,
      source: "generated",
      generatorId: id,
      seed,
      subject: template.subject,
      topic: template.topic,
      difficulty,
      prerequisites: Util.unique([
        ...(template.concepts || []),
        ...(input.prerequisites || []),
      ]),
    });

    const errors = Schema.validateQuestion(question);
    if (errors.length) {
      throw new Error(
        `Generated question from ${id} is invalid: ${errors.join(", ")}`
      );
    }

    if (typeof template.verify === "function") {
      const verified = template.verify(question, rng);
      if (!verified) {
        throw new Error(`Generated question from ${id} failed verification`);
      }
      question.verification = {
        method: template.verificationMethod || "template-verify",
        checked: true,
      };
    } else {
      question.verification = {
        method: "exact-computation",
        checked: false,
      };
    }

    return { question, template };
  }

  function stats() {
    const bySubject = {};
    [...templates.values()].forEach((template) => {
      bySubject[template.subject] = (bySubject[template.subject] || 0) + 1;
    });
    return { total: templates.size, bySubject };
  }

  MC.Generators = {
    define,
    get,
    list,
    generate,
    stats,
    buildChoice,
    buildNumeric,
    buildText,
    buildTrueFalse,
    buildMultiSelect,
    buildFillBlanks,
    buildMatching,
    nearestDifficulty,
    _templates: templates,
  };
})(typeof window !== "undefined" ? window : globalThis);
