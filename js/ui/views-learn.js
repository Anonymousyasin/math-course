/*
 * Study Hub views: dashboard, practice workspace, and review/mistakes.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const UI = MC.UI;
  const Views = (MC.Views = MC.Views || {});
  const { h, chip, statCard, meter, panel, field, button, empty, renderText, timeAgo } = UI;

  const DIFFICULTY_LABEL = {
    beginner: "Beginner",
    easy: "Easy",
    intermediate: "Intermediate",
    advanced: "Advanced",
    expert: "Expert",
  };

  function currentMastery() {
    const records = MC.Assessment.masteryMap();
    const map = {};
    Object.values(records).forEach((record) => {
      map[record.topicKey] = record.score;
    });
    return map;
  }

  function dueKeys() {
    return MC.Assessment.dueReviews().map((item) => item.topicKey);
  }

  function splitTopic(key) {
    return MC.Assessment.splitTopic(key);
  }

  function topicPractice(ctx, topicKey, mode = "quick") {
    const { subject, topic } = splitTopic(topicKey);
    ctx.startSession({ mode, subject, topic, mastery: currentMastery() });
  }

  /* ------------------------------------------------------------------ */
  /* Dashboard                                                          */
  /* ------------------------------------------------------------------ */

  Views.dashboard = {
    render(root, ctx) {
      const stats = MC.Assessment.analytics();
      const graphStats = MC.GraphAlgorithms.analytics(ctx.graph, {
        mastery: currentMastery(),
        dueTopicKeys: dueKeys(),
      });
      const revision = MC.Assessment.dailyRevision(6);
      const attempts = MC.Storage.load("attempts").slice(-6).reverse();

      root.append(
        h(
          "div",
          { class: "stack" },
          h(
            "div",
            { class: "stat-grid" },
            statCard(Math.round(stats.averageMastery), "Average mastery"),
            statCard(stats.totalAttempts, "Questions answered"),
            statCard(`${Math.round(stats.accuracy * 100)}%`, "Accuracy"),
            statCard(stats.dueReviews, "Reviews due"),
            statCard(stats.unresolvedMistakes, "Open mistakes"),
            statCard(graphStats.mastered, "Concepts mastered")
          ),
          h(
            "div",
            { class: "grid-2" },
            panel(
              "Today's revision",
              revision.length ? `${revision.length} ready` : "Nothing due",
              revision.length
                ? h(
                    "div",
                    {},
                    revision.map((item) =>
                      h(
                        "div",
                        { class: "review-item" },
                        h(
                          "div",
                          {},
                          h("div", { class: "topic-name" }, `${item.subject} · ${item.topic}`),
                          h(
                            "div",
                            { class: "topic-meta" },
                            `${item.reason} · mastery ${Math.round(item.mastery)}`
                          )
                        ),
                        chip(`${item.overdueDays}d overdue`, item.overdueDays > 2 ? "warn" : "")
                      )
                    )
                  )
                : empty("You are up to date. Practise something new to schedule reviews."),
              button("Start revision", {
                variant: "solid",
                disabled: !revision.length,
                onClick: () =>
                  ctx.startSession({
                    mode: "revision",
                    length: Math.min(12, Math.max(5, revision.length * 2)),
                    dueTopics: revision.map((item) => item.topicKey),
                    weakTopics: stats.weakTopics.map((item) => item.topicKey),
                    mastery: currentMastery(),
                  }),
              })
            ),
            panel(
              "Weak topics",
              "Lowest mastery first",
              stats.weakTopics.length
                ? h(
                    "div",
                    {},
                    stats.weakTopics.slice(0, 5).map((item) =>
                      h(
                        "div",
                        { class: "topic-row" },
                        h("div", { class: "topic-name" }, item.topic),
                        h(
                          "div",
                          { class: "topic-meta" },
                          `${item.subject} · ${Math.round(item.score)} / 100`
                        ),
                        meter(item.score, item.score < 40 ? "bad" : "warn"),
                        h(
                          "div",
                          { style: { gridColumn: "1 / -1", marginTop: "6px" } },
                          button("Practise", {
                            onClick: () => topicPractice(ctx, item.topicKey),
                          })
                        )
                      )
                    )
                  )
                : empty("No weak topics yet. Answer some questions to build a profile.")
            )
          ),
          panel(
            "Suggested next concepts",
            "Derived from the knowledge graph and your mastery",
            graphStats.suggestedNext.length
              ? h(
                  "div",
                  { class: "grid-2" },
                  graphStats.suggestedNext.slice(0, 6).map((item) =>
                    h(
                      "div",
                      { class: "review-item" },
                      h(
                        "div",
                        {},
                        h("div", { class: "topic-name" }, item.label),
                        h(
                          "div",
                          { class: "topic-meta" },
                          `mastery ${item.mastery} · prerequisite readiness ${item.readiness}%`
                        )
                      ),
                      button("View in graph", {
                        onClick: () => {
                          ctx.state.graphFocus = item.id;
                          ctx.navigate("graph");
                        },
                      })
                    )
                  )
                )
              : empty("No suggestions yet. Add mastery or explore the graph.")
          ),
          panel(
            "Recent activity",
            "",
            attempts.length
              ? h(
                  "div",
                  {},
                  attempts.map((attempt) =>
                    h(
                      "div",
                      { class: "review-item" },
                      h(
                        "div",
                        {},
                        h("div", { class: "topic-name" }, attempt.topic),
                        h(
                          "div",
                          { class: "topic-meta" },
                          `${attempt.subject} · ${DIFFICULTY_LABEL[attempt.difficulty] || attempt.difficulty} · ${timeAgo(attempt.at)}`
                        )
                      ),
                      chip(attempt.correct ? "correct" : "missed", attempt.correct ? "ok" : "bad")
                    )
                  )
                )
              : empty("Nothing answered yet. Start a quick practice session.")
          )
        )
      );
    },
  };

  /* ------------------------------------------------------------------ */
  /* Practice                                                           */
  /* ------------------------------------------------------------------ */

  function proofCoordinates(questionId) {
    const rest = String(questionId).replace(/^proof:/, "");
    const index = rest.lastIndexOf(":");
    return { exerciseId: rest.slice(0, index), taskIndex: Number(rest.slice(index + 1)) };
  }

  function isProofQuestion(question) {
    return question && question.type === "proof";
  }

  function maybeRenderLatexPreview(input, preview) {
    input.addEventListener("input", () => {
      const value = input.value.trim();
      if (!value) {
        preview.replaceChildren();
        return;
      }
      try {
        MC.MathRender.renderInto(preview, value);
      } catch {
        preview.textContent = value;
      }
    });
  }

  function renderInput(question, state) {
    const type = question.type;
    const answer = question.answer || {};

    if (type === "multiple-choice" || type === "true-false" || (type === "proof" && answer.kind === "choice")) {
      const choices = question.choices || [];
      const wrap = h("div", { class: "choices", role: "radiogroup" });
      choices.forEach((choice, index) => {
        const revealed = state.answered && state.result;
        const isCorrect = revealed && choice.id === question.answer.value;
        const isWrong =
          revealed && state.selectedChoice === choice.id && !isCorrect;
        const btn = h(
          "button",
          {
            type: "button",
            class: `choice-btn ${state.selectedChoice === choice.id ? "is-selected" : ""} ${
              isCorrect ? "is-correct" : isWrong ? "is-wrong" : ""
            }`.trim(),
            role: "radio",
            "aria-checked": String(state.selectedChoice === choice.id),
            disabled: Boolean(state.answered),
            on: {
              click: () => {
                state.selectedChoice = choice.id;
                UI.qsa(".choice-btn", wrap).forEach((el) => {
                  el.classList.toggle("is-selected", el.dataset.choice === choice.id);
                  el.setAttribute("aria-checked", String(el.dataset.choice === choice.id));
                });
              },
            },
            dataset: { choice: choice.id },
          },
          h("span", { class: "choice-key", "aria-hidden": "true" }, String.fromCharCode(65 + index)),
          h("span", {}, choice.label)
        );
        wrap.append(btn);
      });
      return { element: wrap, response: () => state.selectedChoice };
    }

    if (type === "multiple-select") {
      const wrap = h("div", { class: "choices" });
      const selected = new Set();
      question.choices.forEach((choice, index) => {
        const btn = h(
          "button",
          {
            type: "button",
            class: "choice-btn",
            disabled: Boolean(state.answered),
            on: {
              click: () => {
                if (selected.has(choice.id)) selected.delete(choice.id);
                else selected.add(choice.id);
                btn.classList.toggle("is-selected", selected.has(choice.id));
              },
            },
          },
          h("span", { class: "choice-key", "aria-hidden": "true" }, String.fromCharCode(65 + index)),
          h("span", {}, choice.label)
        );
        wrap.append(btn);
      });
      return { element: wrap, response: () => [...selected] };
    }

    if (type === "ordering" || (type === "proof" && answer.kind === "ordering")) {
      const wrap = h("div", { class: "ordering-list" });
      const items = state.order ? [...state.order] : (question._orderItems || []);
      if (!items.length) {
        question._orderItems = (state.orderItems || []).slice();
      }
      const order = state.order || (state.order = [...(state.orderItems || [])]);
      order.forEach((id, index) => {
        const label = state.orderLabels?.[id] || id;
        wrap.append(
          h(
            "div",
            { class: "ordering-item" },
            h("span", { class: "choice-key" }, String(index + 1)),
            h("span", { class: "step-text" }, label),
            h(
              "span",
              { style: { display: "flex", gap: "4px" } },
              button("↑", {
                disabled: index === 0 || Boolean(state.answered),
                onClick: () => {
                  [order[index - 1], order[index]] = [order[index], order[index - 1]];
                  state.rerender();
                },
              }),
              button("↓", {
                disabled: index === order.length - 1 || Boolean(state.answered),
                onClick: () => {
                  [order[index + 1], order[index]] = [order[index], order[index + 1]];
                  state.rerender();
                },
              })
            )
          )
        );
      });
      return { element: wrap, response: () => order };
    }

    if (type === "fill-blanks") {
      const wrap = h("div", { class: "stack" });
      const inputs = answer.value.map((_, index) => {
        const input = h("input", { type: "text", placeholder: `Blank ${index + 1}`, disabled: Boolean(state.answered) });
        wrap.append(field(`Blank ${index + 1}`, input));
        return input;
      });
      return { element: wrap, response: () => inputs.map((input) => input.value) };
    }

    if (type === "matching") {
      const wrap = h("div", { class: "stack" });
      const selects = {};
      const rightValues = Object.values(answer.value);
      Object.keys(answer.value).forEach((left) => {
        const select = h("select", { disabled: Boolean(state.answered) });
        select.append(h("option", { value: "" }, "Choose…"));
        rightValues.forEach((right) => select.append(h("option", { value: right }, right)));
        selects[left] = select;
        wrap.append(field(left, select));
      });
      return {
        element: wrap,
        response: () =>
          Object.fromEntries(Object.entries(selects).map(([left, select]) => [left, select.value])),
      };
    }

    // numerical, algebraic, equation, text, proof completion
    const input = h("input", {
      type: "text",
      placeholder: answer.kind === "number" ? "Number or fraction" : "Your answer",
      autocomplete: "off",
      disabled: Boolean(state.answered),
      "aria-label": "Your answer",
    });
    const preview = h("div", { class: "math-preview", "aria-live": "polite" });
    maybeRenderLatexPreview(input, preview);
    return {
      element: h("div", { class: "stack" }, input, preview),
      input,
      response: () => input.value,
    };
  }

  function renderWorkspace(root, ctx) {
    const session = ctx.state.session;
    const previous = ctx.state.workspace;
    const question =
      previous && previous.answered && previous.question
        ? previous.question
        : MC.ProblemEngine.nextQuestion(session);
    if (!question) {
      finishSession(ctx);
      return;
    }

    const state = ctx.state.workspace;
    if (!state || state.questionId !== question.id) {
      const orderItems = question.answer?.kind === "ordering" ? question.answer.value : [];
      const labels = {};
      if (question.type === "proof") {
        const { exerciseId } = proofCoordinates(question.id);
        const exercise = MC.Proof.get(exerciseId);
        (exercise?.steps || []).forEach((step) => {
          labels[step.id] = step.text;
        });
      }
      ctx.state.workspace = {
        questionId: question.id,
        question,
        selectedChoice: null,
        order: orderItems.length ? UtilShuffle(orderItems) : [],
        orderItems,
        orderLabels: labels,
        answered: false,
        result: null,
        hints: [],
        rerender: () => renderPractice(root, ctx),
      };
    }
    const workspace = ctx.state.workspace;

    const answered = Boolean(workspace.answered);
    const { element, response } = renderInput(question, workspace);


    const feedback = h("div", {});
    if (workspace.result) {
      const result = workspace.result;
      const boxClass = result.correct ? "ok" : "bad";
      const box = h(
        "div",
        { class: `feedback-box ${boxClass}` },
        h("strong", {}, result.correct ? "Correct." : "Not quite."),
        h("div", {}, result.feedback || ""),
        !result.correct
          ? h("div", { style: { marginTop: "6px" } }, `Correct answer: ${result.expected}`)
          : null,
        question.explanation
          ? h("p", { style: { margin: "10px 0 0" } }, question.explanation)
          : null,
        question.steps && question.steps.length
          ? h(
              "ol",
              { class: "solution-steps" },
              question.steps.map((step) =>
                h("li", {}, h("strong", {}, `${step.title}: `), step.detail)
              )
            )
          : null,
        result.verification
          ? h(
              "p",
              { class: "small", style: { marginTop: "8px" } },
              `Verification: ${result.verification}${result.detail ? ` — ${result.detail}` : ""}`
            )
          : null
      );
      feedback.append(box);
      feedback.append(
        h(
          "div",
          { class: "btn-row" },
          button(
            MC.ProblemEngine.isComplete(session) ? "See summary" : "Next question",
            {
              variant: "solid",
              onClick: () => {
                if (MC.ProblemEngine.isComplete(session)) {
                  finishSession(ctx);
                } else {
                  ctx.state.workspace = null;
                  renderPractice(root, ctx);
                }
              },
            }
          )
        )
      );
    }

    const submit = button("Submit answer", {
      variant: "solid",
      disabled: answered,
      onClick: () => {
        const proof = isProofQuestion(question);
        const checker = proof
          ? (q, value) => {
              const { exerciseId, taskIndex } = proofCoordinates(q.id);
              return MC.Proof.checkTask(exerciseId, taskIndex, value);
            }
          : undefined;
        const raw = response();
        const result = MC.ProblemEngine.submitAnswer(session, raw, {
          checker,
          rawResponse: Array.isArray(raw) ? raw.join(", ") : String(raw ?? ""),
          hintsUsed: workspace.hints.length,
        });
        if (!result) return;
        MC.Assessment.recordQuestionAttempt({
          question: result.question,
          correct: result.correct,
          response: Array.isArray(raw) ? raw.join(", ") : String(raw ?? ""),
          hintsUsed: workspace.hints.length,
          errorTag: result.answer?.errorTag || null,
          elapsedMs: result.answer?.elapsedMs,
        });
        workspace.answered = true;
        workspace.result = result;
        MC.Storage.write("activeSession", MC.ProblemEngine.serializeSession(session));
        if (MC.ProblemEngine.isComplete(session)) finishSession(ctx, true);
        else renderPractice(root, ctx);
      },
    });

    const hintButton = button(
      workspace.hints.length >= 3 ? "No more hints" : `Hint (${workspace.hints.length}/3)`,
      {
        disabled: answered || workspace.hints.length >= 3,
        onClick: () => {
          const hint = MC.ProblemEngine.requestHint(session);
          if (hint) workspace.hints.push(hint.hint);
          renderPractice(root, ctx);
        },
      }
    );

    const bar = h(
      "div",
      { class: "session-bar" },
      h("span", { class: "progress-text" }, `${session.label} · question ${session.index} / ${session.length}`),
      h(
        "span",
        { class: "small muted" },
        `Score ${session.answers.filter((a) => a.correct).length} / ${session.answers.length}`
      ),
      session.deadline
        ? h("span", { class: "chip warn" }, `Time left ${Math.ceil(MC.ProblemEngine.remainingMs(session) / 60000)} min`)
        : null,
      h(
        "span",
        { style: { marginLeft: "auto" } },
        button("End session", {
          onClick: () => {
            finishSession(ctx);
          },
        })
      )
    );

    root.append(
      h(
        "div",
        {},
        bar,
        h(
          "article",
          { class: "question-card" },
          h(
            "div",
            { class: "question-meta" },
            chip(question.subject),
            chip(question.topic),
            chip(DIFFICULTY_LABEL[question.difficulty] || question.difficulty, "info"),
            chip(question.type),
            chip(`~${question.estimatedSeconds}s`)
          ),
          (() => {
            const p = h("p", { class: "question-prompt" });
            renderText(p, question.prompt);
            return p;
          })(),
          element,
          h(
            "details",
            { class: "proof-task" },
            h("summary", {}, "Scratchpad"),
            h("textarea", {
              class: "code-block",
              placeholder: "Work it out here — this is not graded.",
              value: workspace.scratch || "",
              on: {
                input: (event) => {
                  workspace.scratch = event.target.value;
                },
              },
            })
          ),
          h(
            "ul",
            { class: "hint-list" },
            workspace.hints.map((hint, index) => h("li", {}, `Hint ${index + 1}: ${hint}`))
          ),
          h(
            "div",
            { class: "btn-row" },
            submit,
            hintButton,
            button("Skip", {
              onClick: () => {
                session.current = null;
                ctx.state.workspace = null;
                renderPractice(UI.qs("#app"), ctx);
              },
            })
          ),
          feedback
        )
      )
    );
  }

  function UtilShuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function finishSession(ctx, completed = false) {
    const session = ctx.state.session;
    if (session) {
      if (!session.endedAt) session.endedAt = Date.now();
      const summary = MC.ProblemEngine.sessionSummary(session);
      const sessions = MC.Storage.load("sessions");
      sessions.push(summary);
      MC.Storage.save("sessions", sessions.slice(-200));
      ctx.state.summary = summary;
    }
    ctx.state.session = null;
    ctx.state.workspace = null;
    MC.Storage.remove("activeSession");
    if (MC.Events) MC.Events.emit("session:completed", ctx.state.summary);
    renderPractice(UI.qs("#app"), ctx);
  }

  function renderSummary(root, ctx) {
    const summary = ctx.state.summary;
    const byTopic = {};
    (summary.topics || []).forEach((key) => {
      byTopic[key] = byTopic[key] || { correct: 0, total: 0 };
    });
    const answers = MC.Storage.load("attempts").slice(-summary.total);
    answers.forEach((answer) => {
      const row = byTopic[answer.topicKey] || (byTopic[answer.topicKey] = { correct: 0, total: 0 });
      row.total += 1;
      if (answer.correct) row.correct += 1;
    });

    root.append(
      h(
        "section",
        { class: "panel session-summary" },
        h("p", { class: "section-kicker" }, "Session complete"),
        h("div", { class: "big-score" }, `${summary.correct} / ${summary.total}`),
        h(
          "p",
          { class: "muted" },
          `${Math.round(summary.accuracy * 100)}% accuracy · ${summary.hintsUsed} hints · ${Math.round(summary.elapsedMs / 60000)} min`
        ),
        Object.keys(byTopic).length
          ? h(
              "div",
              { style: { maxWidth: "560px", margin: "18px auto 0", textAlign: "left" } },
              Object.entries(byTopic).map(([key, row]) => {
                const { subject, topic } = splitTopic(key);
                return h(
                  "div",
                  { class: "topic-row" },
                  h("div", { class: "topic-name" }, topic),
                  h("div", { class: "topic-meta" }, `${subject} · ${row.correct}/${row.total}`),
                  meter(row.total ? (row.correct / row.total) * 100 : 0)
                );
              })
            )
          : null,
        h(
          "div",
          { class: "btn-row", style: { justifyContent: "center" } },
          button("Practise again", {
            variant: "solid",
            onClick: () => {
              ctx.state.summary = null;
              ctx.startSession({
                mode: summary.mode,
                mastery: currentMastery(),
                dueTopics: dueKeys(),
              });
            },
          }),
          button("Review mistakes", {
            onClick: () => {
              ctx.state.summary = null;
              ctx.navigate("review");
            },
          }),
          button("Dashboard", {
            onClick: () => {
              ctx.state.summary = null;
              ctx.navigate("dashboard");
            },
          })
        )
      )
    );
  }

  function renderLauncher(root, ctx) {
    const state = ctx.state;
    const modes = Object.entries(MC.ProblemEngine.MODES);
    const subjects = Object.keys(MC.Generators.stats().bySubject).sort();
    const activeSession = MC.Storage.read("activeSession", null);

    root.append(
      h(
        "div",
        { class: "stack" },
        activeSession
          ? h(
              "div",
              { class: "panel" },
              h("strong", {}, "Unfinished session"),
              h(
                "p",
                { class: "muted small" },
                `${activeSession.label} · question ${activeSession.index} / ${activeSession.length}`
              ),
              h(
                "div",
                { class: "btn-row" },
                button("Resume", {
                  variant: "solid",
                  onClick: () => {
                    state.session = MC.ProblemEngine.deserializeSession(activeSession);
                    renderPractice(UI.qs("#app"), ctx);
                  },
                }),
                button("Discard", {
                  onClick: () => {
                    MC.Storage.remove("activeSession");
                    renderPractice(UI.qs("#app"), ctx);
                  },
                })
              )
            )
          : null,
        panel(
          "Choose a practice mode",
          "",
          h(
            "div",
            { class: "mode-grid" },
            modes.map(([id, mode]) =>
              h(
                "button",
                {
                  type: "button",
                  class: `mode-card ${state.selectedMode === id ? "is-active" : ""}`,
                  on: {
                    click: () => {
                      state.selectedMode = id;
                      renderPractice(UI.qs("#app"), ctx);
                    },
                  },
                },
                h("strong", {}, mode.label),
                h("span", {}, mode.description),
                mode.timed ? h("span", { class: "chip warn", style: { marginTop: "6px" } }, "timed") : null,
                mode.adaptive ? h("span", { class: "chip info", style: { marginTop: "6px" } }, "adaptive") : null
              )
            )
          )
        ),
        panel(
          "Options",
          "",
          h(
            "div",
            { class: "form-row" },
            field(
              "Subject",
              (() => {
                const select = h("select", {
                  on: {
                    change: (event) => {
                      state.selectedSubject = event.target.value;
                    },
                  },
                });
                select.append(h("option", { value: "" }, "All subjects"));
                subjects.forEach((subject) =>
                  select.append(h("option", { value: subject }, subject))
                );
                select.value = state.selectedSubject || "";
                return select;
              })()
            ),
            field(
              "Difficulty",
              (() => {
                const select = h("select", {
                  on: {
                    change: (event) => {
                      state.selectedDifficulty = event.target.value;
                    },
                  },
                });
                select.append(h("option", { value: "" }, "Adaptive (from mastery)"));
                MC.Schema.DIFFICULTIES.forEach((difficulty) =>
                  select.append(h("option", { value: difficulty }, DIFFICULTY_LABEL[difficulty]))
                );
                select.value = state.selectedDifficulty || "";
                return select;
              })()
            )
          ),
          h(
            "div",
            { class: "btn-row" },
            button("Start session", {
              variant: "solid",
              onClick: () => {
                const mode = state.selectedMode || "quick";
                const stats = MC.Assessment.analytics();
                ctx.startSession({
                  mode,
                  subject: state.selectedSubject || null,
                  difficulty: state.selectedDifficulty || null,
                  mastery: currentMastery(),
                  dueTopics: dueKeys(),
                  weakTopics: stats.weakTopics.map((item) => item.topicKey),
                  seed: Date.now(),
                });
              },
            })
          )
        )
      )
    );
  }

  function renderPractice(root, ctx) {
    root.replaceChildren();
    if (ctx.state.summary) {
      renderSummary(root, ctx);
      return;
    }
    if (ctx.state.session) {
      renderWorkspace(root, ctx);
      return;
    }
    renderLauncher(root, ctx);
  }

  Views.practice = { render: renderPractice };

  /* ------------------------------------------------------------------ */
  /* Review                                                             */
  /* ------------------------------------------------------------------ */

  Views.review = {
    render(root, ctx) {
      const due = MC.Assessment.dailyRevision(8);
      const mistakes = MC.Assessment.mistakes({
        unresolvedOnly: ctx.state.showResolved ? false : true,
        errorCategory: ctx.state.mistakeCategory || null,
      });
      const categories = MC.Assessment.mistakeCategories();
      const reviews = Object.values(MC.Assessment.reviewMap()).sort(
        (a, b) => a.dueAt - b.dueAt
      );

      root.append(
        h(
          "div",
          { class: "stack" },
          panel(
            "Daily revision",
            due.length ? `${due.length} topics due` : "Nothing due",
            due.length
              ? h(
                  "div",
                  {},
                  due.map((item) =>
                    h(
                      "div",
                      { class: "review-item" },
                      h(
                        "div",
                        {},
                        h("div", { class: "topic-name" }, `${item.subject} · ${item.topic}`),
                        h(
                          "div",
                          { class: "topic-meta" },
                          `${item.reason} · mastery ${Math.round(item.mastery)} · interval ${item.intervalDays}d`
                        )
                      ),
                      h(
                        "div",
                        {},
                        button("Practise", {
                          onClick: () => topicPractice(ctx, item.topicKey),
                        })
                      )
                    )
                  )
                )
              : empty("No reviews are due. They will appear here as your mastery decays or mistakes accumulate."),
            button("Start revision session", {
              variant: "solid",
              disabled: !due.length,
              onClick: () =>
                ctx.startSession({
                  mode: "revision",
                  length: Math.min(12, Math.max(5, due.length * 2)),
                  dueTopics: due.map((item) => item.topicKey),
                  mastery: currentMastery(),
                }),
            })
          ),
          panel(
            "Mistake notebook",
            `${mistakes.length} shown`,
            h(
              "div",
              { class: "form-row", style: { marginBottom: "12px" } },
              field(
                "Category",
                (() => {
                  const select = h("select", {
                    on: {
                      change: (event) => {
                        ctx.state.mistakeCategory = event.target.value || null;
                        ctx.refresh();
                      },
                    },
                  });
                  select.append(h("option", { value: "" }, "All categories"));
                  categories.forEach((item) =>
                    select.append(
                      h("option", { value: item.category }, `${item.category} (${item.count})`)
                    )
                  );
                  select.value = ctx.state.mistakeCategory || "";
                  return select;
                })()
              ),
              field(
                "Resolved",
                (() => {
                  const select = h("select", {
                    on: {
                      change: (event) => {
                        ctx.state.showResolved = event.target.value === "yes";
                        ctx.refresh();
                      },
                    },
                  });
                  select.append(h("option", { value: "no" }, "Unresolved only"));
                  select.append(h("option", { value: "yes" }, "Include resolved"));
                  select.value = ctx.state.showResolved ? "yes" : "no";
                  return select;
                })()
              )
            ),
            mistakes.length
              ? h(
                  "div",
                  { class: "stack" },
                  mistakes.map((mistake) =>
                    h(
                      "details",
                      { class: "mistake-card" },
                      h(
                        "summary",
                        {},
                        h("span", {}, mistake.topic),
                        chip(mistake.errorCategory, mistake.errorCategory === "unclassified" ? "" : "warn"),
                        chip(`${mistake.occurrences}×`, "bad"),
                        h("span", { class: "topic-meta" }, timeAgo(mistake.lastAt))
                      ),
                      h(
                        "div",
                        { class: "mistake-body" },
                        h("p", {}, mistake.prompt),
                        h(
                          "div",
                          { class: "answer-compare" },
                          h(
                            "div",
                            {},
                            h("span", { class: "label" }, "Your answer"),
                            h("div", {}, String(mistake.wrong))
                          ),
                          h(
                            "div",
                            {},
                            h("span", { class: "label" }, "Correct answer"),
                            h("div", {}, String(mistake.correctAnswer))
                          )
                        ),
                        mistake.explanation ? h("p", {}, mistake.explanation) : null,
                        h(
                          "div",
                          { class: "btn-row" },
                          button("Retry similar", {
                            variant: "solid",
                            onClick: () =>
                              ctx.startSession({
                                mode: "quick",
                                subject: mistake.subject,
                                topic: mistake.topic,
                                mastery: currentMastery(),
                              }),
                          }),
                          button(mistake.resolvedAt ? "Reopen" : "Mark resolved", {
                            onClick: () => {
                              MC.Assessment.resolveMistake(mistake.id, !mistake.resolvedAt);
                              ctx.refresh();
                            },
                          })
                        )
                      )
                    )
                  )
                )
              : empty("No mistakes recorded. Wrong answers appear here automatically.")
          ),
          panel(
            "Upcoming reviews",
            "Spaced repetition schedule",
            reviews.length
              ? h(
                  "div",
                  {},
                  reviews.slice(0, 10).map((review) => {
                    const due = review.dueAt <= Date.now();
                    return h(
                      "div",
                      { class: "review-item" },
                      h(
                        "div",
                        {},
                        h("div", { class: "topic-name" }, splitTopic(review.topicKey).topic),
                        h(
                          "div",
                          { class: "topic-meta" },
                          `interval ${review.intervalDays}d · ease ${review.ease.toFixed(2)} · ${due ? "due now" : MC.UI.timeAgo(review.dueAt).replace("ago", "from now")}`
                        )
                      ),
                      chip(due ? "due" : "scheduled", due ? "warn" : "")
                    );
                  })
                )
              : empty("No reviews scheduled yet.")
          )
        )
      );
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
