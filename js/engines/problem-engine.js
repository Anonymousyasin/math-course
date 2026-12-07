/*
 * Adaptive problem engine.
 *
 * - Builds practice sessions from registered generator templates.
 * - Adapts difficulty from rolling performance (never from one answer).
 * - Mixes due revision topics with current material.
 * - Avoids repeating identical questions.
 * - Checks every supported answer kind.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Util = MC.Util;

  const MODES = {
    quick: { label: "Quick practice", length: 5, description: "Five focused questions." },
    standard: { label: "Standard practice", length: 15, description: "Fifteen questions with mixed difficulty." },
    intensive: { label: "Intensive practice", length: 30, description: "Thirty questions for a deep session." },
    mastery: { label: "Mastery challenge", length: 20, adaptive: true, targetMastery: 90, description: "Adaptive questions aimed at mastery." },
    revision: { label: "Revision mode", length: 10, description: "Previously incorrect questions." },
    mixed: { label: "Mixed practice", length: 12, description: "Questions across multiple subjects." },
    exam: { label: "Exam simulation", length: 20, timed: true, durationSec: 1200, description: "Twenty questions in twenty minutes." },
    proof: { label: "Proof challenge", length: 5, source: "proof", description: "Proof-focused exercises." },
  };

  const RECENT_LIMIT = 6;
  const WINDOW = 5;
  const UP_THRESHOLD = 4; // correct out of the window
  const DOWN_THRESHOLD = 2;
  const MIN_SAMPLES = 4;

  function topicKey(subject, topic) {
    return `${subject}::${topic}`;
  }

  function topicKeyOf(question) {
    return topicKey(question.subject, question.topic);
  }

  function difficultyIndex(difficulty) {
    return MC.Schema.DIFFICULTIES.indexOf(difficulty);
  }

  function stepDifficulty(current, direction) {
    const list = MC.Schema.DIFFICULTIES;
    const index = Util.clamp(
      difficultyIndex(current) + direction,
      0,
      list.length - 1
    );
    return list[index];
  }

  function startingDifficulty(masteryScore) {
    if (!Number.isFinite(masteryScore)) return "easy";
    if (masteryScore < 40) return "easy";
    if (masteryScore < 75) return "intermediate";
    if (masteryScore < 90) return "advanced";
    return "expert";
  }

  /* ------------------------------------------------------------------ */
  /* Answer normalization and checking                                  */
  /* ------------------------------------------------------------------ */

  function normalizeText(value) {
    return String(value ?? "")
      .trim()
      .toLowerCase()
      .replace(/\\left|\\right/g, "")
      .replace(/[−–]/g, "-")
      .replace(/\s+/g, "");
  }

  function parseNumericResponse(value) {
    const text = String(value ?? "")
      .trim()
      .replace(/,/g, "")
      .replace(/[−–]/g, "-")
      .replace(/^\+/, "");
    if (!text) return NaN;
    const fraction = text.match(
      /^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/
    );
    if (fraction) {
      const denominator = Number(fraction[2]);
      return denominator === 0 ? NaN : Number(fraction[1]) / denominator;
    }
    if (/^-?\d+(?:\.\d+)?$/.test(text)) return Number(text);
    return NaN;
  }

  function choiceLabel(question, id) {
    return question.choices.find((choice) => choice.id === id)?.label ?? id;
  }

  function expectedFor(question) {
    const answer = question.answer || {};
    if (answer.kind === "choice") return choiceLabel(question, answer.value);
    if (answer.kind === "number") {
      return answer.display ?? String(answer.value);
    }
    if (Array.isArray(answer.value)) return answer.value.join(", ");
    return String(answer.value ?? "");
  }

  function checkAnswer(question, response) {
    const answer = question.answer || {};
    const expected = expectedFor(question);
    switch (answer.kind) {
      case "choice": {
        const selected =
          typeof response === "string"
            ? response
            : response?.choiceId ?? response?.value;
        const correct = selected === answer.value;
        return {
          correct,
          expected,
          normalized: selected,
          feedback: correct
            ? "Correct."
            : question.choices.find((choice) => choice.id === selected)
                ?.feedback || "That choice does not match the correct answer.",
        };
      }
      case "multi-choice": {
        const selected = Array.isArray(response) ? [...response].sort() : [];
        const wanted = [...answer.value].sort();
        const correct =
          selected.length === wanted.length &&
          selected.every((value, index) => value === wanted[index]);
        return { correct, expected, normalized: selected.join(",") };
      }
      case "number": {
        const value = parseNumericResponse(response);
        const tolerance =
          answer.tolerance === undefined ? 0 : Number(answer.tolerance);
        const correct =
          Number.isFinite(value) &&
          Math.abs(value - Number(answer.value)) <= tolerance + 1e-12;
        return {
          correct,
          expected,
          normalized: Number.isFinite(value) ? value : String(response),
          feedback: correct
            ? "Correct."
            : Number.isFinite(value)
              ? `That is ${value}. Compare it with the value you expected.`
              : "Enter a number, fraction, or decimal.",
        };
      }
      case "text":
      case "expression":
      case "equation": {
        const accepted = [answer.value, ...(answer.accepted || [])].map(
          normalizeText
        );
        const normalized = normalizeText(response);
        const correct = accepted.includes(normalized);
        return {
          correct,
          expected,
          normalized,
          feedback: correct
            ? "Correct."
            : "That does not match the expected form. Check equivalent expressions.",
        };
      }
      case "fill-blanks": {
        const values = Array.isArray(response) ? response : [response];
        const wanted = answer.value;
        const correct =
          values.length === wanted.length &&
          values.every(
            (value, index) => normalizeText(value) === normalizeText(wanted[index])
          );
        return { correct, expected: wanted.join(", ") };
      }
      case "matching": {
        const pairs = answer.value; // { leftId: rightId }
        const responsePairs = response || {};
        const keys = Object.keys(pairs);
        const correct =
          keys.length === Object.keys(responsePairs).length &&
          keys.every((key) => responsePairs[key] === pairs[key]);
        return {
          correct,
          expected: keys.map((key) => `${key}→${pairs[key]}`).join(", "),
        };
      }
      case "ordering": {
        const wanted = answer.value;
        const values = Array.isArray(response) ? response : [];
        const correct =
          values.length === wanted.length &&
          values.every((value, index) => value === wanted[index]);
        return { correct, expected: wanted.join(" → ") };
      }
      default:
        return {
          correct: normalizeText(response) === normalizeText(answer.value),
          expected,
          normalized: normalizeText(response),
        };
    }
  }

  /* ------------------------------------------------------------------ */
  /* Session                                                            */
  /* ------------------------------------------------------------------ */

  function templatePool(session) {
    let pool = MC.Generators.list({});
    if (session.subject) {
      const filtered = pool.filter((t) => t.subject === session.subject);
      if (filtered.length) pool = filtered;
    }
    if (session.topic) {
      const filtered = pool.filter((t) => t.topic === session.topic);
      if (filtered.length) pool = filtered;
    }
    return pool;
  }

  function masteryOf(session, topic) {
    const value = session.mastery && session.mastery[topic];
    return Number.isFinite(value) ? value : 50;
  }

  function weightOf(session, template) {
    const key = topicKey(template.subject, template.topic);
    let weight = 1 + (100 - masteryOf(session, key)) / 40;
    if (session.dueTopics && session.dueTopics.includes(key)) weight += 1.2;
    if (session.weakTopics && session.weakTopics.includes(key)) weight += 0.8;
    if (session.seenTemplates && session.seenTemplates.has(template.id)) {
      weight *= 0.35;
    }
    return weight;
  }

  function pickTemplate(session) {
    const pool = templatePool(session);
    if (!pool.length) return null;
    const weighted = pool.map((template) => ({
      template,
      weight: weightOf(session, template),
    }));
    const total = weighted.reduce((sum, item) => sum + item.weight, 0);
    let roll = session.rng() * total;
    for (const item of weighted) {
      roll -= item.weight;
      if (roll <= 0) return item.template;
    }
    return weighted[weighted.length - 1].template;
  }

  function difficultyFor(session, template) {
    const key = topicKey(template.subject, template.topic);
    return session.difficultyByTopic[key] || session.startDifficulty || "easy";
  }

  function createSession(options = {}) {
    const mode = MODES[options.mode] ? options.mode : "quick";
    const definition = MODES[mode];
    const seed = options.seed || Math.floor(Math.random() * 1e9) + 1;
    const mastery = options.mastery || {};
    const scores = Object.values(mastery).filter(Number.isFinite);
    const average = scores.length ? Util.mean(scores) : NaN;
    return {
      id: `session:${Date.now().toString(36)}:${seed}`,
      mode,
      label: definition.label,
      length: options.length || definition.length,
      timed: Boolean(definition.timed),
      durationSec: options.durationSec || definition.durationSec || null,
      adaptive: Boolean(definition.adaptive) || mode === "mastery",
      answersSinceAdapt: {},
      source: options.source || definition.source || "generated",
      subject: options.subject || null,
      topic: options.topic || null,
      seed,
      rng: Util.rng(seed),
      mastery,
      dueTopics: options.dueTopics || [],
      weakTopics: options.weakTopics || [],
      startDifficulty:
        options.difficulty || startingDifficulty(average),
      difficultyByTopic: {},
      recentByTopic: {},
      seenTemplates: new Set(),
      recentFingerprints: new Set(),
      index: 0,
      answers: [],
      current: null,
      startedAt: Date.now(),
      deadline: definition.timed
        ? Date.now() + (options.durationSec || definition.durationSec) * 1000
        : null,
      endedAt: null,
    };
  }

  function remainingMs(session) {
    if (!session.deadline) return null;
    return Math.max(0, session.deadline - Date.now());
  }

  function isExpired(session) {
    return Boolean(session.deadline && Date.now() >= session.deadline);
  }

  function isComplete(session) {
    if (session.endedAt) return true;
    if (session.index >= session.length) return true;
    if (isExpired(session)) return true;
    return false;
  }

  function nextQuestion(session, options = {}) {
    if (session.current) return session.current.question;
    if (isComplete(session)) return null;

    // Proof sessions draw from the proof registry instead of generators.
    if (session.source === "proof" && MC.Proof) {
      const tasks = [];
      MC.Proof.list().forEach((exercise) => {
        exercise.tasks.forEach((task, index) => {
          tasks.push({ exercise, index });
        });
      });
      const unseen = tasks.filter(
        (task) => !session.seenTemplates.has(`proof:${task.exercise.id}:${task.index}`)
      );
      const pick = (unseen.length ? unseen : tasks)[session.index % Math.max(1, (unseen.length ? unseen : tasks).length)];
      if (pick) {
        const question = MC.Proof.toQuestion(pick.exercise.id, pick.index);
        session.seenTemplates.add(`proof:${pick.exercise.id}:${pick.index}`);
        session.current = {
          question,
          templateId: "proof",
          hintLevel: 0,
          shownAt: Date.now(),
          startedAt: Date.now(),
        };
        session.index += 1;
        if (MC.Events) {
          MC.Events.emit("question:shown", { sessionId: session.id, question });
        }
        return question;
      }
    }

    let chosen = null;
    let question = null;
    let fallback = null;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const template = pickTemplate(session);
      if (!template) break;
      if (!fallback) fallback = template;
      const difficulty = difficultyFor(session, template);
      const seed = session.rng.int(1, 2147483646);
      try {
        const generated = MC.Generators.generate(template.id, {
          seed,
          difficulty,
        });
        const fingerprint = `${template.id}:${generated.question.prompt}`;
        if (session.recentFingerprints.has(fingerprint)) continue;
        session.recentFingerprints.add(fingerprint);
        session.seenTemplates.add(template.id);
        chosen = template;
        question = generated.question;
        break;
      } catch (error) {
        if (global.console) console.warn("Generator rejected:", error.message);
      }
    }

    if (!question) {
      if (!fallback) return null;
      const seed = session.rng.int(1, 2147483646);
      const generated = MC.Generators.generate(fallback.id, {
        seed,
        difficulty: difficultyFor(session, fallback),
      });
      chosen = fallback;
      question = generated.question;
    }

    session.current = {
      question,
      templateId: chosen.id,
      hintLevel: 0,
      shownAt: Date.now(),
      startedAt: Date.now(),
    };
    session.index += 1;
    if (MC.Events) {
      MC.Events.emit("question:shown", { sessionId: session.id, question });
    }
    return question;
  }

  function requestHint(session) {
    if (!session.current) return null;
    const hints = session.current.question.hints || [];
    const level = Math.min(session.current.hintLevel + 1, 3);
    session.current.hintLevel = level;
    return {
      level,
      hint: hints[level - 1] || "No further hint is available for this question.",
      exhausted: level >= 3,
    };
  }

  function submitAnswer(session, response, options = {}) {
    if (!session.current) return null;
    const { question, templateId, hintLevel } = session.current;
    const result =
      typeof options.checker === "function"
        ? options.checker(question, response)
        : checkAnswer(question, response);
    const key = topicKeyOf(question);
    const elapsedMs =
      options.elapsedMs ?? Math.max(0, Date.now() - session.current.startedAt);
    const answer = {
      questionId: question.id,
      templateId,
      subject: question.subject,
      topic: question.topic,
      topicKey: key,
      difficulty: question.difficulty,
      correct: result.correct,
      response: options.rawResponse ?? response,
      hintsUsed: hintLevel,
      elapsedMs,
      at: Date.now(),
      verification: result.verification || null,
      errorTag:
        question.choices?.find(
          (choice) =>
            choice.id ===
            (typeof response === "string" ? response : response?.choiceId)
        )?.errorTag || null,
    };
    session.answers.push(answer);

    const recent = session.recentByTopic[key] || [];
    recent.push({ correct: result.correct, difficulty: question.difficulty });
    while (recent.length > RECENT_LIMIT) recent.shift();
    session.recentByTopic[key] = recent;

    // Adapt only with enough evidence, and only in adaptive sessions.
    // At least three answers must accumulate between changes (hysteresis),
    // so a single lucky or unlucky streak cannot swing the difficulty.
    const sinceChange = (session.answersSinceAdapt[key] || 0) + 1;
    session.answersSinceAdapt[key] = sinceChange;
    if (
      session.adaptive &&
      recent.length >= MIN_SAMPLES &&
      sinceChange >= 3
    ) {
      const window = recent.slice(-WINDOW);
      const correct = window.filter((item) => item.correct).length;
      const current = difficultyFor(session, {
        subject: question.subject,
        topic: question.topic,
      });
      if (correct >= UP_THRESHOLD) {
        session.difficultyByTopic[key] = stepDifficulty(current, 1);
        session.answersSinceAdapt[key] = 0;
      } else if (correct <= DOWN_THRESHOLD) {
        session.difficultyByTopic[key] = stepDifficulty(current, -1);
        session.answersSinceAdapt[key] = 0;
      }
    }

    const response2 = {
      correct: result.correct,
      expected: result.expected,
      feedback: result.feedback || "",
      question,
      answer,
      hintLevel,
      verification: result.verification || null,
      detail: result.detail || "",
      sessionComplete: isComplete(session),
    };

    if (MC.Events) {
      MC.Events.emit("attempt:recorded", {
        sessionId: session.id,
        mode: session.mode,
        answer,
        question,
      });
    }

    session.current = null;
    if (isComplete(session) && !session.endedAt) {
      session.endedAt = Date.now();
      if (MC.Events) MC.Events.emit("session:completed", sessionSummary(session));
    }
    return response2;
  }

  function sessionSummary(session) {
    const total = session.answers.length;
    const correct = session.answers.filter((a) => a.correct).length;
    return {
      id: session.id,
      mode: session.mode,
      label: session.label,
      total,
      correct,
      accuracy: total ? correct / total : 0,
      hintsUsed: session.answers.reduce((sum, a) => sum + a.hintsUsed, 0),
      elapsedMs: (session.endedAt || Date.now()) - session.startedAt,
      topics: Util.unique(session.answers.map((a) => a.topicKey)),
      startedAt: session.startedAt,
      endedAt: session.endedAt,
    };
  }

  function serializeSession(session) {
    const { rng, seenTemplates, recentFingerprints, ...rest } = session;
    return {
      ...rest,
      seenTemplates: [...seenTemplates],
      recentFingerprints: [...recentFingerprints],
    };
  }

  function deserializeSession(data) {
    return {
      ...data,
      rng: Util.rng(data.seed),
      seenTemplates: new Set(data.seenTemplates || []),
      recentFingerprints: new Set(data.recentFingerprints || []),
    };
  }

  MC.ProblemEngine = {
    MODES,
    topicKey,
    topicKeyOf,
    startingDifficulty,
    normalizeText,
    parseNumericResponse,
    checkAnswer,
    expectedFor,
    createSession,
    nextQuestion,
    submitAnswer,
    requestHint,
    isComplete,
    isExpired,
    remainingMs,
    sessionSummary,
    serializeSession,
    deserializeSession,
  };
})(typeof window !== "undefined" ? window : globalThis);
