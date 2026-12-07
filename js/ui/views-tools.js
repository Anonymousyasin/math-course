/*
 * Study Hub views: notebook, knowledge graph, library, and data tools.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const UI = MC.UI;
  const Views = (MC.Views = MC.Views || {});
  const { h, chip, meter, panel, field, button, empty, timeAgo, renderText } = UI;

  const STATE_COLORS = MC.GraphView.STATE_COLORS;
  const STATE_LABELS = {
    "not-started": "Not started",
    "in-progress": "In progress",
    mastered: "Mastered",
    "needs-revision": "Needs revision",
    locked: "Locked by prerequisites",
  };

  function masteryMap() {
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

  /* ------------------------------------------------------------------ */
  /* Notebook                                                           */
  /* ------------------------------------------------------------------ */

  Views.notebook = {
    render(root, ctx) {
      const state =
        ctx.state.notebook ||
        (ctx.state.notebook = { selectedId: null, query: "", kind: "" });
      const notes = MC.Notebook.list({
        query: state.query,
        kind: state.kind || undefined,
      });
      const selected =
        (state.selectedId && MC.Notebook.get(state.selectedId)) || notes[0] || null;
      if (selected) state.selectedId = selected.id;

      const listEl = h("div", { class: "note-list" });
      if (!notes.length) {
        listEl.append(empty("No notes yet. Start with a conjecture or a discovery."));
      }
      notes.forEach((note) => {
        listEl.append(
          h(
            "button",
            {
              type: "button",
              class: `note-item ${selected && note.id === selected.id ? "is-active" : ""}`,
              on: {
                click: () => {
                  state.selectedId = note.id;
                  ctx.refresh();
                },
              },
            },
            h("strong", {}, note.title),
            h(
              "span",
              {},
              `${note.kind} · ${timeAgo(note.updatedAt)}${
                note.conceptIds.length ? ` · ${note.conceptIds.length} links` : ""
              }`
            )
          )
        );
      });

      const editor = h("div", {});
      if (selected) {
        const titleInput = h("input", { type: "text", value: selected.title });
        const kindSelect = h("select", {});
        MC.Notebook.KINDS.forEach((kind) =>
          kindSelect.append(
            h("option", { value: kind, selected: kind === selected.kind }, kind)
          )
        );
        const subjectInput = h("input", { type: "text", value: selected.subject });
        const tagsInput = h("input", {
          type: "text",
          value: (selected.tags || []).join(", "),
          placeholder: "irrational, parity, induction",
        });
        const bodyInput = h("textarea", { value: selected.body });

        const linkWrap = h(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
          (selected.conceptIds || []).map((id) =>
            h(
              "span",
              { class: "chip info" },
              id.replace("concept:", ""),
              h(
                "button",
                {
                  type: "button",
                  class: "btn-mini",
                  style: { padding: "1px 6px" },
                  "aria-label": `Remove ${id}`,
                  on: {
                    click: () => {
                      MC.Notebook.unlinkConcept(selected.id, id);
                      ctx.refresh();
                    },
                  },
                },
                "×"
              )
            )
          )
        );
        const conceptSelect = h(
          "select",
          {
            on: {
              change: (event) => {
                if (!event.target.value) return;
                MC.Notebook.linkConcept(selected.id, event.target.value);
                ctx.refresh();
              },
            },
          }
        );
        conceptSelect.append(h("option", { value: "" }, "Link a concept…"));
        [...ctx.graph.nodes.values()]
          .filter((node) => node.kind === "concept")
          .sort((a, b) => a.label.localeCompare(b.label))
          .forEach((node) =>
            conceptSelect.append(h("option", { value: node.id }, node.label))
          );

        editor.append(
          h(
            "div",
            { class: "stack" },
            field("Title", titleInput),
            h(
              "div",
              { class: "form-row" },
              field("Kind", kindSelect),
              field("Subject", subjectInput)
            ),
            field("Tags (comma separated)", tagsInput),
            h(
              "div",
              { class: "stack" },
              h("span", { class: "small faint" }, "Linked concepts"),
              linkWrap,
              conceptSelect
            ),
            field("Note", bodyInput),
            h(
              "div",
              { class: "btn-row" },
              button("Save", {
                variant: "solid",
                onClick: () => {
                  const patch = {
                    title: titleInput.value.trim() || "Untitled note",
                    kind: kindSelect.value,
                    subject: subjectInput.value.trim() || "General",
                    tags: tagsInput.value
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                    body: bodyInput.value,
                  };
                  MC.Notebook.update(selected.id, patch);
                  UI.toast("Note saved.");
                  ctx.refresh();
                },
              }),
              button("Delete", {
                variant: "danger",
                onClick: () => {
                  MC.Notebook.remove(selected.id);
                  state.selectedId = null;
                  UI.toast("Note deleted.");
                  ctx.refresh();
                },
              }),
              h(
                "span",
                { class: "small faint", style: { alignSelf: "center" } },
                `${(selected.history || []).length} earlier revision(s)`
              )
            )
          )
        );
      } else {
        editor.append(empty("Select or create a note."));
      }

      root.append(
        h(
          "div",
          { class: "notebook-layout" },
          panel(
            "Research notebook",
            `${notes.length} notes`,
            h(
              "div",
              { class: "stack" },
              h("input", {
                type: "search",
                placeholder: "Search notes…",
                value: state.query,
                on: {
                  input: MC.Util.debounce((event) => {
                    state.query = event.target.value;
                    ctx.refresh();
                  }, 250),
                },
              }),
              h(
                "select",
                {
                  on: {
                    change: (event) => {
                      state.kind = event.target.value;
                      ctx.refresh();
                    },
                  },
                },
                h("option", { value: "" }, "All kinds"),
                MC.Notebook.KINDS.map((kind) =>
                  h("option", { value: kind, selected: kind === state.kind }, kind)
                )
              ),
              button("New note", {
                variant: "solid",
                onClick: () => {
                  const note = MC.Notebook.create({
                    title: "New mathematical idea",
                    body: "",
                    kind: "note",
                    subject: "General",
                  });
                  state.selectedId = note.id;
                  ctx.refresh();
                },
              }),
              listEl,
              h(
                "div",
                { class: "btn-row" },
                button("Export JSON", {
                  onClick: () => {
                    UI.download("mathcourse-notebook.json", MC.Notebook.exportJSON());
                    UI.toast("Notebook exported.");
                  },
                })
              )
            )
          ),
          panel("Editor", "", editor)
        )
      );
    },
  };

  /* ------------------------------------------------------------------ */
  /* Knowledge graph                                                    */
  /* ------------------------------------------------------------------ */

  function graphDetail(node, ctx) {
    if (!node) return empty("Tap a node to inspect it.");
    const mastery = masteryMap();
    const score = MC.GraphModel.masteryForConcept(node, mastery);
    const state = MC.GraphModel.studyState(node, ctx.graph, {
      mastery,
      dueTopicKeys: dueKeys(),
    });
    const incoming = (ctx.graph.incoming.get(node.id) || []).filter(
      (edge) => edge.kind !== "hierarchy"
    );
    const outgoing = (ctx.graph.outgoing.get(node.id) || []).filter(
      (edge) => edge.kind !== "hierarchy"
    );

    return h(
      "div",
      { class: "graph-detail" },
      h("h3", {}, node.label),
      h(
        "div",
        { class: "detail-meta" },
        chip(node.kind),
        node.subject ? chip(node.subject) : null,
        node.level ? chip(node.level) : null,
        node.kind === "concept" ? chip(STATE_LABELS[state], state === "mastered" ? "ok" : state === "needs-revision" ? "warn" : state === "locked" ? "" : "info") : null,
        node.kind === "concept" ? chip(`mastery ${Math.round(score)}`) : null
      ),
      node.description ? h("p", { class: "small muted" }, node.description) : null,
      h(
        "div",
        { class: "btn-row" },
        button("Highlight chain", {
          onClick: () => {
            ctx.state.graphController?.highlight(node.id);
            ctx.state.graphController?.draw();
          },
        }),
        node.kind === "concept"
          ? button("Learning path to here", {
              onClick: () => {
                ctx.state.graph.pathGoal = node.id;
                ctx.refresh();
              },
            })
          : null
      ),
      h(
        "h4",
        { style: { margin: "16px 0 4px", fontSize: "0.82rem" } },
        `Prerequisites (${incoming.filter((e) => e.type === "prerequisiteOf").length})`
      ),
      h(
        "ul",
        { class: "edge-list" },
        incoming
          .filter((edge) => edge.type === "prerequisiteOf")
          .slice(0, 12)
          .map((edge) =>
            h(
              "li",
              {},
              `← ${ctx.graph.nodes.get(edge.from)?.label || edge.from}`,
              edge.source === "concept" ? chip("essential", "ok") : chip("recommended")
            )
          )
      ),
      h(
        "h4",
        { style: { margin: "16px 0 4px", fontSize: "0.82rem" } },
        `Leads to (${outgoing.length})`
      ),
      h(
        "ul",
        { class: "edge-list" },
        outgoing.slice(0, 12).map((edge) =>
          h(
            "li",
            {},
            `→ ${ctx.graph.nodes.get(edge.to)?.label || edge.to} `,
            chip(edge.type)
          )
        )
      ),
      h(
        "div",
        { class: "btn-row" },
        button("Open notebook links", {
          onClick: () => {
            ctx.state.notebook = { selectedId: null, query: node.label, kind: "" };
            ctx.navigate("notebook");
          },
        })
      )
    );
  }

  function renderPath(container, ctx, goalId) {
    container.replaceChildren();
    if (!goalId) {
      container.append(empty("Choose a goal concept to generate a path."));
      return;
    }
    const path = MC.GraphAlgorithms.learningPath(ctx.graph, goalId, {
      mastery: masteryMap(),
      dueTopicKeys: dueKeys(),
    });
    if (!path) {
      container.append(empty("That goal is not in the graph."));
      return;
    }
    container.append(
      h(
        "p",
        { class: "small muted" },
        `${path.steps.length} steps · ${path.essentialCount} essential · ${path.gaps.length} knowledge gaps`
      ),
      h(
        "div",
        {},
        path.steps.map((step, index) =>
          h(
            "div",
            { class: `path-step ${step.essential ? "is-essential" : ""}` },
            h("span", { class: "path-index" }, String(index + 1).padStart(2, "0")),
            h(
              "span",
              { class: "path-label", style: { flex: "1" } },
              step.label,
              " ",
              h("span", { class: "small faint" }, step.essential ? "essential" : "recommended")
            ),
            chip(
              step.mastery >= 90 ? "mastered" : step.mastery > 0 ? `${Math.round(step.mastery)}` : "new",
              step.mastery >= 90 ? "ok" : step.mastery > 0 ? "warn" : ""
            )
          )
        )
      ),
      path.missingNodes.length
        ? h(
            "p",
            { class: "small bad", style: { color: "var(--bad)" } },
            `Missing graph references: ${path.missingNodes.join(", ")}`
          )
        : null,
      path.gaps.length
        ? h(
            "div",
            { class: "btn-row" },
            button("Practise weakest gap", {
              variant: "solid",
              onClick: () => {
                const gap = path.gaps[0];
                ctx.startSession({
                  mode: "quick",
                  mastery: masteryMap(),
                });
                UI.toast(`Practising toward ${gap.label}.`);
              },
            })
          )
        : null
    );
  }

  Views.graph = {
    render(root, ctx) {
      const state =
        ctx.state.graph ||
        (ctx.state.graph = {
          level: "all",
          relationType: "all",
          search: "",
          selectedId: ctx.state.graphFocus || null,
          pathGoal: ctx.state.graphFocus || null,
        });
      ctx.state.graphFocus = null;
      const graphStats = MC.GraphAlgorithms.analytics(ctx.graph, {
        mastery: masteryMap(),
        dueTopicKeys: dueKeys(),
      });

      const canvas = h("canvas", {
        id: "graph-canvas",
        role: "img",
        "aria-label": "Mathematical knowledge graph",
      });
      const detailEl = h("div", {});
      const pathEl = h("div", {});
      const suggestionsEl = h("div", {});

      const levelSelect = h(
        "select",
        {
          "aria-label": "Filter by learning level",
          on: {
            change: (event) => {
              state.level = event.target.value;
              ctx.state.graphController?.setFilter({ level: state.level });
            },
          },
        },
        h("option", { value: "all" }, "All levels"),
        (typeof MATH_LEVELS !== "undefined" ? MATH_LEVELS : []).map((level) =>
          h("option", { value: level.id, selected: level.id === state.level }, level.name)
        )
      );
      const relationSelect = h(
        "select",
        {
          "aria-label": "Filter by relationship type",
          on: {
            change: (event) => {
              state.relationType = event.target.value;
              ctx.state.graphController?.setFilter({ relationType: state.relationType });
            },
          },
        },
        h("option", { value: "all" }, "All relationships"),
        MC.Schema.RELATION_TYPES.map((type) =>
          h("option", { value: type, selected: type === state.relationType }, type)
        )
      );
      const searchInput = h("input", {
        type: "search",
        placeholder: "Search concepts…",
        value: state.search,
        on: {
          input: MC.Util.debounce((event) => {
            state.search = event.target.value;
            ctx.state.graphController?.setFilter({ search: state.search });
          }, 220),
        },
      });

      const goalSelect = h("select", { "aria-label": "Learning path goal" });
      [...ctx.graph.nodes.values()]
        .filter((node) => node.kind === "concept")
        .sort((a, b) => a.label.localeCompare(b.label))
        .forEach((node) =>
          goalSelect.append(
            h("option", { value: node.id, selected: node.id === state.pathGoal }, node.label)
          )
        );

      const suggestions = MC.GraphModel.suggestEdges(ctx.graph, { limit: 6 });
      suggestions.forEach((suggestion) => {
        suggestionsEl.append(
          h(
            "div",
            { class: "suggestion" },
            h(
              "div",
              {},
              `${ctx.graph.nodes.get(suggestion.from)?.label || suggestion.from} → ${
                ctx.graph.nodes.get(suggestion.to)?.label || suggestion.to
              }`
            ),
            h(
              "div",
              { class: "small faint" },
              `${suggestion.type} · confidence ${Math.round(suggestion.confidence * 100)}% · ${suggestion.reason}`
            ),
            h(
              "div",
              { class: "suggestion-actions" },
              button("Approve", {
                onClick: () => {
                  MC.GraphModel.approveSuggestion(suggestion);
                  ctx.graph = MC.GraphModel.build();
                  UI.toast("Relationship approved.");
                  ctx.refresh();
                },
              }),
              button("Reject", {
                onClick: () => {
                  MC.GraphModel.rejectSuggestion(suggestion);
                  UI.toast("Relationship rejected.");
                  ctx.refresh();
                },
              })
            )
          )
        );
      });
      if (!suggestions.length) suggestionsEl.append(empty("No new suggestions."));

      root.append(
        h(
          "div",
          { class: "stack" },
          h(
            "div",
            { class: "graph-layout" },
            h(
              "div",
              { class: "graph-stage" },
              h("div", { class: "graph-toolbar" }, searchInput, levelSelect, relationSelect),
              canvas,
              h(
                "div",
                { class: "graph-legend" },
                Object.entries(STATE_LABELS).map(([key, label]) =>
                  h(
                    "span",
                    {},
                    h("span", {
                      class: "legend-dot",
                      style: { background: STATE_COLORS[key] },
                    }),
                    label
                  )
                )
              )
            ),
            h(
              "div",
              { class: "stack" },
              panel("Selected node", "", detailEl),
              panel("Graph analytics", "", h(
                "div",
                { class: "stat-grid" },
                UI.statCard(graphStats.concepts, "Concepts"),
                UI.statCard(graphStats.subjects, "Subjects"),
                UI.statCard(graphStats.edges, "Edges"),
                UI.statCard(graphStats.isolated, "Isolated"),
                UI.statCard(graphStats.missingPrerequisites, "Missing prereqs"),
                UI.statCard(graphStats.mastered, "Mastered")
              ),
              h(
                "p",
                { class: "small faint", style: { marginTop: "10px" } },
                `Most connected: ${graphStats.mostConnected
                  .slice(0, 4)
                  .map((item) => `${item.label} (${item.degree})`)
                  .join(", ")}`
              ),
              graphStats.cycles.length
                ? h(
                    "p",
                    { class: "small", style: { color: "var(--bad)" } },
                    `Prerequisite cycles detected: ${graphStats.cycles
                      .slice(0, 2)
                      .map((cycle) => cycle.join(" → "))
                      .join(" | ")}`
                  )
                : null)
            )
          ),
          h(
            "div",
            { class: "grid-2" },
            panel(
              "Generate learning path",
              "Derived from prerequisite edges",
              h(
                "div",
                { class: "form-row" },
                field("Goal", goalSelect)
              ),
              h(
                "div",
                { class: "btn-row" },
                button("Generate path", {
                  variant: "solid",
                  onClick: () => {
                    state.pathGoal = goalSelect.value;
                    renderPath(pathEl, ctx, state.pathGoal);
                  },
                })
              ),
              h("div", { style: { marginTop: "12px" } }, pathEl)
            ),
            panel(
              "Suggested relationships",
              "Review before they become authoritative",
              suggestionsEl
            )
          )
        )
      );

      renderPath(pathEl, ctx, state.pathGoal);
      detailEl.append(graphDetail(state.selectedId ? ctx.graph.nodes.get(state.selectedId) : null, ctx));

      try {
        const controller = MC.GraphView.create(canvas, ctx.graph, {
          mastery: masteryMap(),
          dueTopicKeys: dueKeys(),
          level: state.level,
          relationType: state.relationType,
          search: state.search,
          onSelect(node) {
            state.selectedId = node.id;
            detailEl.replaceChildren(graphDetail(node, ctx));
          },
        });
        ctx.state.graphController = controller;
        if (state.selectedId) controller.select(state.selectedId);
      } catch (error) {
        canvas.replaceWith(
          h(
            "div",
            { class: "empty", style: { margin: "16px" } },
            "The canvas graph cannot be displayed in this environment, but the graph data and learning paths still work. ",
            h("span", { class: "small faint" }, String(error.message))
          )
        );
        if (graphStats.mostConnected.length) {
          detailEl.replaceChildren(
            h(
              "ul",
              { class: "edge-list" },
              graphStats.mostConnected.map((item) =>
                h("li", {}, `${item.label} · ${item.degree} connections`)
              )
            )
          );
        }
      }
    },
  };

  /* ------------------------------------------------------------------ */
  /* Library                                                            */
  /* ------------------------------------------------------------------ */

  function statementCard(statement, ctx) {
    const card = h(
      "details",
      { class: "statement-card" },
      h(
        "summary",
        {},
        chip(statement.type, "info"),
        h("span", {}, statement.title),
        h("span", { class: "small faint" }, statement.subject)
      )
    );
    const body = h("div", { class: "statement-body" });
    body.append(h("p", {}, mathText(statement.body)));
    if (statement.latex) {
      const math = h("div", { class: "statement-latex" });
      try {
        MC.MathRender.renderInto(math, statement.latex, { display: true });
      } catch (error) {
        math.textContent = statement.latex;
      }
      body.append(math);
    }
    if (statement.concepts && statement.concepts.length) {
      body.append(
        h(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "8px" } },
          statement.concepts.map((concept) => chip(concept.replace("concept:", "")))
        )
      );
    }
    body.append(
      h(
        "div",
        { class: "btn-row" },
        button("Save to notebook", {
          onClick: () => {
            const note = MC.Notebook.create({
              title: statement.title,
              body: `${statement.body}\n\n${statement.latex ? `$${statement.latex}$` : ""}`.trim(),
              kind: statement.type === "conjecture" ? "conjecture" : "note",
              subject: statement.subject,
              conceptIds: statement.concepts || [],
              tags: [statement.type],
            });
            UI.toast("Saved to the research notebook.");
            ctx.state.notebook = { selectedId: note.id, query: "", kind: "" };
          },
        })
      )
    );
    card.append(body);
    return card;
  }

  function proofCard(exercise, ctx) {
    const card = h(
      "details",
      { class: "statement-card" },
      h(
        "summary",
        {},
        chip(exercise.method, "warn"),
        h("span", {}, exercise.title),
        h("span", { class: "small faint" }, exercise.subject)
      )
    );
    const body = h("div", { class: "statement-body" });
    body.append(h("p", {}, mathText(exercise.statement)));
    body.append(
      h(
        "div",
        { class: "proof-layout", style: { marginTop: "10px" } },
        exercise.steps.map((step, index) =>
          h(
            "div",
            { class: "proof-step" },
            h("span", { class: "proof-index" }, String(index + 1)),
            h("span", {}, mathText(step.text), " ", h("span", { class: "small faint" }, `(${step.role})`))
          )
        )
      )
    );
    body.append(
      h(
        "p",
        { class: "small muted", style: { marginTop: "10px" } },
        `Tasks: ${exercise.tasks.map((task) => task.type.replace(/-/g, " ")).join(", ")}. Algebraic steps are checked exactly; other feedback is pedagogical.`
      )
    );
    body.append(
      h(
        "div",
        { class: "btn-row" },
        button("Start proof practice", {
          variant: "solid",
          onClick: () => ctx.startSession({ mode: "proof", mastery: masteryMap() }),
        }),
        button("Save proof to notebook", {
          onClick: () => {
            MC.Notebook.create({
              title: exercise.title,
              body: `${exercise.statement}\n\n${exercise.steps.map((s) => `- ${s.text}`).join("\n")}`,
              kind: "proof",
              subject: exercise.subject,
              conceptIds: exercise.concepts,
              tags: [exercise.method, "proof"],
            });
            UI.toast("Proof saved to the notebook.");
          },
        })
      )
    );
    card.append(body);
    return card;
  }

  function mathText(text) {
    const span = h("span", {});
    renderText(span, text);
    return span;
  }

  function statementRefs(items) {
    if (!items || !items.length) return null;
    return h(
      "ul",
      { class: "edge-list" },
      items.map((statement) =>
        h("li", {}, h("strong", {}, statement.title), " ", chip(statement.type, "info"))
      )
    );
  }

  function courseMetadataCard(meta) {
    const section = (title, body) =>
      body
        ? h(
            "div",
            { style: { marginTop: "14px" } },
            h("h4", { style: { margin: "0 0 4px", fontSize: "0.85rem" } }, title),
            body
          )
        : null;

    return h(
      "div",
      {},
      h("h3", { style: { margin: "0" } }, meta.subject),
      h(
        "div",
        { class: "detail-meta" },
        meta.level ? chip(meta.level) : null,
        meta.strand ? chip(meta.strand) : null,
        chip(`${meta.prerequisites.length} prerequisites`)
      ),
      meta.prerequisites.length
        ? h("p", { class: "small muted" }, `Prerequisites: ${meta.prerequisites.join(", ")}`)
        : null,
      meta.preparation ? h("p", { class: "small" }, meta.preparation) : null,
      section(
        "Learning objectives",
        meta.objectives.length
          ? h("ul", { class: "hint-list" }, meta.objectives.map((item) => h("li", {}, item)))
          : null
      ),
      section("Core definitions", statementRefs(meta.resolved.definitions)),
      section("Essential theorems", statementRefs(meta.resolved.theorems)),
      section(
        "Important proofs",
        meta.resolved.proofs.length
          ? h(
              "ul",
              { class: "edge-list" },
              meta.resolved.proofs.map((proof) =>
                h("li", {}, proof.title, " ", chip(proof.method))
              )
            )
          : null
      ),
      section(
        "Applications",
        meta.applications.length
          ? h("ul", { class: "hint-list" }, meta.applications.map((item) => h("li", {}, item)))
          : null
      ),
      section(
        "Advanced exercises",
        meta.exercises.length
          ? h(
              "ul",
              { class: "edge-list" },
              meta.exercises.map((exercise) =>
                h(
                  "li",
                  {},
                  chip(exercise.concept || "exercise"),
                  " ",
                  (exercise.generators || []).map((generator) => chip(generator, "info"))
                )
              )
            )
          : null
      ),
      section("Further reading", statementRefs(meta.resolved.furtherReading)),
      section(
        "Related subjects",
        meta.relatedSubjects.length
          ? h(
              "div",
              { style: { display: "flex", flexWrap: "wrap", gap: "5px" } },
              meta.relatedSubjects.map((subject) => chip(subject))
            )
          : null
      ),
      meta.missing.length
        ? h(
            "p",
            { class: "small", style: { color: "var(--bad)" } },
            `Missing references: ${meta.missing.join(", ")}`
          )
        : null
    );
  }

  Views.library = {
    render(root, ctx) {
      const state =
        ctx.state.library || (ctx.state.library = { tab: "statements", type: "all" });
      const tabs = h(
        "div",
        { class: "btn-row", style: { marginTop: 0 } },
        button("Statements", {
          variant: state.tab === "statements" ? "solid" : "",
          onClick: () => {
            state.tab = "statements";
            ctx.refresh();
          },
        }),
        button("Proofs", {
          variant: state.tab === "proofs" ? "solid" : "",
          onClick: () => {
            state.tab = "proofs";
            ctx.refresh();
          },
        }),
        button("Courses", {
          variant: state.tab === "courses" ? "solid" : "",
          onClick: () => {
            state.tab = "courses";
            ctx.refresh();
          },
        })
      );

      const content = h("div", { class: "stack" });
      if (state.tab === "courses") {
        const profiles = MC.CourseMetadata.list();
        if (!profiles.length) {
          content.append(empty("No course metadata yet."));
        } else {
          const active = state.courseSubject || profiles[0].subject;
          const subjectSelect = h(
            "select",
            {
              on: {
                change: (event) => {
                  state.courseSubject = event.target.value;
                  ctx.refresh();
                },
              },
            },
            profiles.map((profile) =>
              h(
                "option",
                { value: profile.subject, selected: profile.subject === active },
                profile.subject
              )
            )
          );
          content.append(
            h("div", { class: "form-row" }, field("Subject", subjectSelect)),
            courseMetadataCard(MC.CourseMetadata.resolve(active))
          );
        }
      } else if (state.tab === "proofs") {
        const exercises = MC.Proof.list();
        if (!exercises.length) content.append(empty("No proof exercises yet."));
        exercises.forEach((exercise) => content.append(proofCard(exercise, ctx)));
      } else {
        const typeSelect = h(
          "select",
          {
            on: {
              change: (event) => {
                state.type = event.target.value;
                ctx.refresh();
              },
            },
          },
          h("option", { value: "all" }, "All statement types"),
          MC.Statements.types.map((type) =>
            h("option", { value: type, selected: type === state.type }, type)
          )
        );
        const statements = MC.Statements.list(
          state.type === "all" ? {} : { type: state.type }
        );
        content.append(
          h("div", { class: "form-row" }, field("Filter by type", typeSelect))
        );
        if (!statements.length) content.append(empty("No statements match."));
        statements.forEach((statement) => content.append(statementCard(statement, ctx)));
      }

      root.append(
        h(
          "div",
          {},
          panel(
            "Mathematical library",
            `${MC.Statements.count()} statements · ${MC.Proof.count()} proof exercises · ${MC.CourseMetadata.count()} course profiles`,
            tabs,
            h("div", { style: { marginTop: "16px" } }, content)
          )
        )
      );
    },
  };

  /* ------------------------------------------------------------------ */
  /* Data                                                               */
  /* ------------------------------------------------------------------ */

  Views.data = {
    render(root, ctx) {
      const meta = MC.Storage.meta();
      const counts = MC.Schema.COLLECTIONS.map((collection) => ({
        collection,
        count: MC.Storage.load(collection).length,
      }));
      const backups = MC.Storage.listBackups().slice(-5).reverse();
      const legacy = MC.Storage.load("legacyProgress");
      const exportArea = h("textarea", {
        class: "code-block",
        readonly: true,
        value: "",
      });
      const importArea = h("textarea", {
        class: "code-block",
        placeholder: "Paste an exported JSON payload here…",
      });

      function runImport(mode) {
        let payload;
        try {
          payload = JSON.parse(importArea.value || "{}");
        } catch (error) {
          UI.toast(`Invalid JSON: ${error.message}`);
          return;
        }
        const report = MC.Storage.importAll(payload, { mode });
        UI.toast(
          report.ok
            ? mode === "replace"
              ? `Replaced with ${report.imported} records.`
              : `Imported ${report.imported} records.`
            : report.error
        );
        ctx.refresh();
      }

      root.append(
        h(
          "div",
          { class: "stack" },
          panel(
            "Local data",
            "Everything is stored in this browser",
            h(
              "div",
              { class: "stat-grid" },
              UI.statCard(MC.Storage.available() ? "Yes" : "Memory", "localStorage"),
              UI.statCard(meta.schemaVersion || 0, "Schema version"),
              UI.statCard(backups.length, "Recent backups"),
              UI.statCard(legacy.length, "Legacy courses imported")
            ),
            h(
              "p",
              { class: "small muted" },
              `Last migrated: ${meta.migratedAt ? new Date(meta.migratedAt).toLocaleString() : "never"}`
            ),
            legacy.length
              ? h(
                  "div",
                  { class: "small muted" },
                  legacy.map((record) =>
                    h("div", {}, `${record.courseKey} → modules ${record.modules.join(", ") || "none"}`)
                  )
                )
              : null
          ),
          panel(
            "Collections",
            "",
            h(
              "div",
              { class: "stat-grid" },
              counts.map((item) => UI.statCard(item.count, item.collection))
            )
          ),
          h(
            "div",
            { class: "grid-2" },
            panel(
              "Backup & restore",
              "Snapshots are stored locally",
              backups.length
                ? h(
                    "div",
                    {},
                    backups.map((backup) =>
                      h(
                        "div",
                        { class: "review-item" },
                        h(
                          "div",
                          {},
                          h("div", { class: "topic-name" }, backup.id.split(".").slice(-1)[0]),
                          h("div", { class: "topic-meta" }, `${backup.keys} keys · ${new Date(backup.at).toLocaleString()}`)
                        ),
                        button("Restore", {
                          onClick: () => {
                            MC.Storage.restoreBackup(backup.id);
                            UI.toast("Backup restored.");
                            ctx.refresh();
                          },
                        })
                      )
                    )
                  )
                : empty("No backups yet."),
              h(
                "div",
                { class: "data-actions" },
                button("Create backup now", {
                  variant: "solid",
                  onClick: () => {
                    const id = MC.Storage.backup("manual");
                    UI.toast(`Backup created: ${id.split(".").slice(-1)[0]}`);
                    ctx.refresh();
                  },
                })
              )
            ),
            panel(
              "Export & import",
              "Move your data between devices",
              h(
                "div",
                { class: "stack" },
                exportArea,
                h(
                  "div",
                  { class: "data-actions" },
                  button("Load export", {
                    onClick: () => {
                      exportArea.value = JSON.stringify(MC.Storage.exportAll(), null, 2);
                    },
                  }),
                  button("Download JSON", {
                    onClick: () => {
                      UI.download("mathcourse-data.json", JSON.stringify(MC.Storage.exportAll(), null, 2));
                    },
                  })
                ),
                importArea,
                h(
                  "div",
                  { class: "data-actions" },
                  button("Import (merge)", {
                    variant: "solid",
                    onClick: () => runImport("merge"),
                  }),
                  button("Import (replace)", {
                    variant: "danger",
                    onClick: () => runImport("replace"),
                  })
                )
              )
            )
          ),
          panel(
            "Danger zone",
            "A backup is always taken first",
            h(
              "p",
              { class: "small muted" },
              "Clearing removes the v2 study data from this browser. Legacy course progress keys are never touched."
            ),
            h(
              "div",
              { class: "data-actions" },
              button(
                ctx.state.confirmClear ? "Click again to confirm" : "Clear study data",
                {
                  variant: "danger",
                  onClick: () => {
                    if (!ctx.state.confirmClear) {
                      ctx.state.confirmClear = true;
                      ctx.refresh();
                      return;
                    }
                    MC.Storage.clearAll();
                    ctx.state.confirmClear = false;
                    UI.toast("Study data cleared. A backup was saved.");
                    ctx.refresh();
                  },
                }
              )
            )
          )
        )
      );
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
