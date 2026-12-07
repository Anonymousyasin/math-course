/*
 * Assessment engine.
 *
 * - Mastery 0–100 per topic from weighted, repeated evidence.
 * - Spaced-repetition scheduling (SM-2 style) influenced by mastery.
 * - Mistake notebook with error categories and occurrence counts.
 * - Analytics for dashboards.
 *
 * Speed is deliberately not part of the mastery formula.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Schema = MC.Schema;
  const Util = MC.Util;
  const DAY = 86400000;
  const MAX_ATTEMPTS = 5000;

  function storage() {
    if (!MC.Storage) throw new Error("Storage is required");
    return MC.Storage;
  }

  function topicKeyOf(question) {
    return `${question.subject}::${question.topic}`;
  }

  function splitTopic(topicKey) {
    const [subject, topic] = String(topicKey).split("::");
    return { subject: subject || "General", topic: topic || topicKey };
  }

  /** Mild forgetting-curve decay; mastery retains most of its value. */
  function decay(score, days) {
    if (!days || days <= 0) return score;
    const halfLife = 10 + score / 5; // 10–30 days
    const retained = Math.exp((-days * Math.LN2) / halfLife);
    return score * (0.85 + 0.15 * retained);
  }

  function masteryBand(score) {
    return Schema.masteryBand(score);
  }

  function masteryMap() {
    const map = {};
    storage()
      .load("mastery")
      .forEach((record) => {
        map[record.topicKey] = record;
      });
    return map;
  }

  function masteryFor(topicKey) {
    const record = masteryMap()[topicKey];
    if (!record) return 0;
    const days = Util.daysBetween(record.lastAt || Date.now(), Date.now());
    return Math.round(decay(record.score, days) * 10) / 10;
  }

  function reviewMap() {
    const map = {};
    storage()
      .load("reviews")
      .forEach((record) => {
        map[record.topicKey] = record;
      });
    return map;
  }

  /* ------------------------------------------------------------------ */
  /* Mastery update                                                     */
  /* ------------------------------------------------------------------ */

  function updateMastery(question, outcome) {
    const store = storage();
    const topicKey = topicKeyOf(question);
    const records = store.load("mastery");
    const index = records.findIndex((record) => record.topicKey === topicKey);
    const previous =
      index >= 0
        ? records[index]
        : {
            topicKey,
            score: 0,
            attempts: 0,
            correct: 0,
            hintTotal: 0,
            history: [],
          };

    const days = previous.lastAt
      ? Util.daysBetween(previous.lastAt, outcome.at)
      : 0;
    const base = decay(previous.score, days);
    const weight = Schema.DIFFICULTY_WEIGHT[question.difficulty] ?? 0.5;
    const hintFactor = 1 - 0.1 * Math.min(outcome.hintsUsed || 0, 3);
    const credit = outcome.correct ? (0.55 + 0.45 * weight) * hintFactor : 0;
    const target = 100 * credit;
    const alpha = outcome.correct ? 0.12 + 0.08 * weight : 0.18;
    let score = Util.clamp(base + alpha * (target - base), 0, 100);

    // Retention bonus: a correct answer to a question that was due for
    // revision is stronger evidence than a fresh first attempt.
    if (
      outcome.correct &&
      outcome.reviewDueAt &&
      outcome.at >= outcome.reviewDueAt
    ) {
      score = Util.clamp(score + Math.min(5, 5 * weight), 0, 100);
    }

    const record = {
      topicKey,
      score: Math.round(score * 10) / 10,
      attempts: previous.attempts + 1,
      correct: previous.correct + (outcome.correct ? 1 : 0),
      hintTotal: (previous.hintTotal || 0) + (outcome.hintsUsed || 0),
      lastAt: outcome.at,
      history: [
        ...(previous.history || []).slice(-29),
        {
          at: outcome.at,
          score: Math.round(score * 10) / 10,
          correct: Boolean(outcome.correct),
          difficulty: question.difficulty,
          hintsUsed: outcome.hintsUsed || 0,
        },
      ],
    };

    if (index >= 0) records[index] = record;
    else records.push(record);
    store.save("mastery", records);
    return record;
  }

  /* ------------------------------------------------------------------ */
  /* Spaced repetition                                                  */
  /* ------------------------------------------------------------------ */

  function scheduleReview(topicKey, options = {}) {
    const store = storage();
    const records = store.load("reviews");
    const index = records.findIndex((record) => record.topicKey === topicKey);
    const previous =
      index >= 0
        ? records[index]
        : {
            topicKey,
            intervalDays: 0,
            ease: 2.3,
            reps: 0,
            lapses: 0,
            dueAt: options.at || Date.now(),
          };

    const mastery = options.mastery ?? masteryFor(topicKey);
    const importance = Util.clamp(options.importance ?? 0.5, 0, 1);
    let ease = previous.ease;
    let reps = previous.reps;
    let lapses = previous.lapses;
    let interval;

    if (!options.correct) {
      lapses += 1;
      ease = Math.max(1.3, ease - 0.2);
      reps = 0;
      interval = 1;
    } else {
      reps += 1;
      ease = Math.min(2.8, ease + 0.05);
      if (reps === 1) interval = 1;
      else if (reps === 2) interval = 3;
      else interval = Math.round(Math.max(1, previous.intervalDays) * ease);
    }

    const masteryFactor = 0.6 + mastery / 100; // 0.6–1.6
    const importanceFactor = 1 - 0.3 * importance;
    interval = Util.clamp(
      Math.round(interval * masteryFactor * importanceFactor),
      1,
      180
    );

    const record = {
      topicKey,
      intervalDays: interval,
      ease,
      reps,
      lapses,
      mastery,
      dueAt: (options.at || Date.now()) + interval * DAY,
      lastAt: options.at || Date.now(),
    };

    if (index >= 0) records[index] = record;
    else records.push(record);
    store.save("reviews", records);
    return record;
  }

  function dueReviews(now = Date.now()) {
    return storage()
      .load("reviews")
      .filter((record) => record.dueAt <= now)
      .sort((a, b) => a.dueAt - b.dueAt)
      .map((record) => ({
        ...record,
        ...splitTopic(record.topicKey),
        mastery: masteryFor(record.topicKey),
        overdueDays: Math.max(0, Math.floor((now - record.dueAt) / DAY)),
      }));
  }

  /* ------------------------------------------------------------------ */
  /* Mistakes                                                           */
  /* ------------------------------------------------------------------ */

  function recordMistake(question, outcome) {
    const store = storage();
    const mistakes = store.load("mistakes");
    const correctAnswer = MC.ProblemEngine
      ? MC.ProblemEngine.expectedFor(question)
      : String(question.answer?.value ?? "");
    const fingerprint = Util.hash(
      `${question.topic}|${question.prompt}|${correctAnswer}`
    );
    const id = `mistake:${fingerprint}`;
    const index = mistakes.findIndex((item) => item.id === id);
    const errorCategory = outcome.errorTag || "unclassified";

    if (index >= 0) {
      const previous = mistakes[index];
      mistakes[index] = {
        ...previous,
        wrong: outcome.response,
        occurrences: previous.occurrences + 1,
        lastAt: outcome.at,
        errorCategory,
        resolvedAt: null,
      };
    } else {
      mistakes.push({
        id,
        questionId: question.id,
        subject: question.subject,
        topic: question.topic,
        topicKey: topicKeyOf(question),
        prompt: question.prompt,
        wrong: outcome.response,
        correctAnswer,
        explanation: question.explanation,
        errorCategory,
        occurrences: 1,
        firstAt: outcome.at,
        lastAt: outcome.at,
        resolvedAt: null,
      });
    }
    store.save("mistakes", mistakes);
    return mistakes.find((item) => item.id === id);
  }

  function mistakes(filter = {}) {
    return storage()
      .load("mistakes")
      .filter((item) => {
        if (filter.topicKey && item.topicKey !== filter.topicKey) return false;
        if (filter.unresolvedOnly && item.resolvedAt) return false;
        if (filter.errorCategory && item.errorCategory !== filter.errorCategory) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.lastAt - a.lastAt);
  }

  function resolveMistake(id, resolved = true) {
    const store = storage();
    const items = store.load("mistakes");
    const item = items.find((entry) => entry.id === id);
    if (!item) return null;
    item.resolvedAt = resolved ? Date.now() : null;
    store.save("mistakes", items);
    return item;
  }

  function mistakeCategories() {
    const counts = {};
    storage()
      .load("mistakes")
      .forEach((item) => {
        counts[item.errorCategory] = (counts[item.errorCategory] || 0) + 1;
      });
    return Object.entries(counts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }

  /* ------------------------------------------------------------------ */
  /* Record an attempt across all systems                               */
  /* ------------------------------------------------------------------ */

  function recordQuestionAttempt(input) {
    const question = input.question;
    const at = input.at || Date.now();
    const topicKey = topicKeyOf(question);
    const review = reviewMap()[topicKey];
    const outcome = {
      correct: Boolean(input.correct),
      hintsUsed: input.hintsUsed || 0,
      elapsedMs: input.elapsedMs || 0,
      response: input.response,
      errorTag: input.errorTag || null,
      at,
      reviewDueAt: review ? review.dueAt : null,
    };

    const masteryRecord = updateMastery(question, outcome);
    const reviewRecord = scheduleReview(topicKey, {
      correct: outcome.correct,
      mastery: masteryRecord.score,
      importance: input.importance,
      at,
    });
    const mistake = outcome.correct
      ? null
      : recordMistake(question, outcome);

    // Append a compact attempt log, trimming old entries.
    const attempts = storage().load("attempts");
    attempts.push({
      id: `att:${at}:${Util.hash(question.id + String(attempts.length))}`,
      questionId: question.id,
      topicKey,
      subject: question.subject,
      topic: question.topic,
      difficulty: question.difficulty,
      correct: outcome.correct,
      hintsUsed: outcome.hintsUsed,
      elapsedMs: outcome.elapsedMs,
      errorTag: outcome.errorTag,
      at,
    });
    storage().save(
      "attempts",
      attempts.length > MAX_ATTEMPTS
        ? attempts.slice(attempts.length - MAX_ATTEMPTS)
        : attempts
    );

    if (MC.Events) {
      MC.Events.emit("mastery:updated", masteryRecord);
      MC.Events.emit("review:scheduled", reviewRecord);
      if (mistake) MC.Events.emit("mistake:recorded", mistake);
    }

    return { mastery: masteryRecord, review: reviewRecord, mistake };
  }

  /* ------------------------------------------------------------------ */
  /* Daily revision + analytics                                        */
  /* ------------------------------------------------------------------ */

  function dailyRevision(limit = 8, now = Date.now()) {
    const due = dueReviews(now);
    const mistakesByTopic = {};
    mistakes({ unresolvedOnly: true }).forEach((item) => {
      mistakesByTopic[item.topicKey] =
        (mistakesByTopic[item.topicKey] || 0) + item.occurrences;
    });

    return due
      .map((item) => ({
        ...item,
        reason: mistakesByTopic[item.topicKey]
          ? `${mistakesByTopic[item.topicKey]} recorded mistake(s)`
          : "due for review",
        priority:
          (100 - item.mastery) +
          (mistakesByTopic[item.topicKey] || 0) * 5 +
          item.overdueDays,
      }))
      .sort((a, b) => b.priority - a.priority)
      .slice(0, limit);
  }

  function analytics() {
    const store = storage();
    const mastery = store.load("mastery");
    const attempts = store.load("attempts");
    const mistakesList = store.load("mistakes");
    const correct = attempts.filter((a) => a.correct).length;
    const byTopic = mastery
      .map((record) => {
        const band = masteryBand(record.score);
        return {
          topicKey: record.topicKey,
          ...splitTopic(record.topicKey),
          score: Math.round(record.score * 10) / 10,
          band: band.label,
          bandKey: band.key,
          attempts: record.attempts,
          correct: record.correct,
          accuracy: record.attempts
            ? record.correct / record.attempts
            : 0,
        };
      })
      .sort((a, b) => a.score - b.score);

    const difficultyCounts = {};
    attempts.forEach((attempt) => {
      difficultyCounts[attempt.difficulty] =
        (difficultyCounts[attempt.difficulty] || 0) + 1;
    });

    const timeByDifficulty = {};
    Schema.DIFFICULTIES.forEach((difficulty) => {
      const items = attempts.filter((a) => a.difficulty === difficulty);
      timeByDifficulty[difficulty] = items.length
        ? Math.round(Util.mean(items.map((a) => a.elapsedMs)) / 1000)
        : 0;
    });

    const last7 = attempts.filter((a) => Date.now() - a.at < 7 * DAY);

    return {
      totalAttempts: attempts.length,
      totalCorrect: correct,
      accuracy: attempts.length ? correct / attempts.length : 0,
      averageMastery: mastery.length
        ? Util.mean(mastery.map((r) => r.score))
        : 0,
      masteredTopics: byTopic.filter((t) => t.bandKey === "mastered").length,
      weakTopics: byTopic.filter((t) => t.score < 60 && t.attempts > 0),
      topics: byTopic,
      difficultyCounts,
      timeByDifficulty,
      last7DaysAttempts: last7.length,
      unresolvedMistakes: mistakesList.filter((m) => !m.resolvedAt).length,
      dueReviews: dueReviews().length,
      mistakeCategories: mistakeCategories(),
    };
  }

  function reset() {
    const store = storage();
    ["mastery", "reviews", "mistakes", "attempts"].forEach((collection) =>
      store.save(collection, [])
    );
  }

  MC.Assessment = {
    DAY,
    topicKeyOf,
    splitTopic,
    decay,
    masteryBand,
    masteryFor,
    masteryMap,
    reviewMap,
    updateMastery,
    scheduleReview,
    dueReviews,
    recordMistake,
    mistakes,
    resolveMistake,
    mistakeCategories,
    recordQuestionAttempt,
    dailyRevision,
    analytics,
    reset,
  };
})(typeof window !== "undefined" ? window : globalThis);
