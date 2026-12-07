/*
 * Graph algorithms: prerequisite closure, downstream closure, topological
 * ordering, learning-path generation, and analytics.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Util = MC.Util;

  const PREREQ_TYPES = new Set(["prerequisiteOf", "dependsOn"]);

  function prereqEdgesIn(graph, nodeId) {
    return (graph.incoming.get(nodeId) || []).filter(
      (edge) => PREREQ_TYPES.has(edge.type) && edge.kind !== "hierarchy"
    );
  }

  function nextEdgesOut(graph, nodeId) {
    return (graph.outgoing.get(nodeId) || []).filter(
      (edge) => PREREQ_TYPES.has(edge.type) && edge.kind !== "hierarchy"
    );
  }

  function closure(graph, startId, direction, options = {}) {
    const includeStart = Boolean(options.includeStart);
    const seen = new Set();
    const stack = [startId];
    while (stack.length) {
      const current = stack.pop();
      if (seen.has(current)) continue;
      seen.add(current);
      const edges =
        direction === "up"
          ? prereqEdgesIn(graph, current)
          : nextEdgesOut(graph, current);
      edges.forEach((edge) => {
        const next = direction === "up" ? edge.from : edge.to;
        if (!seen.has(next)) stack.push(next);
      });
    }
    if (!includeStart) seen.delete(startId);
    return seen;
  }

  function ancestors(graph, nodeId, options) {
    return closure(graph, nodeId, "up", options);
  }

  function descendants(graph, nodeId, options) {
    return closure(graph, nodeId, "down", options);
  }

  function topologicalSort(graph, nodeIds) {
    const nodes = new Set(nodeIds);
    const indegree = new Map([...nodes].map((id) => [id, 0]));
    nodes.forEach((id) => {
      prereqEdgesIn(graph, id).forEach((edge) => {
        if (nodes.has(edge.from)) {
          indegree.set(id, (indegree.get(id) || 0) + 1);
        }
      });
    });
    const queue = [...nodes].filter((id) => indegree.get(id) === 0);
    const order = [];
    while (queue.length) {
      // Prefer the node with the smallest label for a stable order.
      queue.sort((a, b) =>
        String(graph.nodes.get(a)?.label || a).localeCompare(
          String(graph.nodes.get(b)?.label || b)
        )
      );
      const id = queue.shift();
      order.push(id);
      nextEdgesOut(graph, id).forEach((edge) => {
        if (!nodes.has(edge.to)) return;
        indegree.set(edge.to, indegree.get(edge.to) - 1);
        if (indegree.get(edge.to) === 0) queue.push(edge.to);
      });
    }
    // Cycles: append the rest deterministically.
    if (order.length < nodes.size) {
      [...nodes]
        .filter((id) => !order.includes(id))
        .sort()
        .forEach((id) => order.push(id));
    }
    return order;
  }

  /** Directed cycles among prerequisite edges. Empty means the data is a DAG. */
  function findCycles(graph, nodeIds) {
    const allowed = nodeIds ? new Set(nodeIds) : null;
    const color = new Map();
    const stack = [];
    const cycles = [];
    const visit = (id) => {
      color.set(id, 1);
      stack.push(id);
      nextEdgesOut(graph, id).forEach((edge) => {
        if (allowed && !allowed.has(edge.to)) return;
        const state = color.get(edge.to) || 0;
        if (state === 1) {
          const start = stack.indexOf(edge.to);
          cycles.push([...stack.slice(start), edge.to]);
        } else if (state === 0) {
          visit(edge.to);
        }
      });
      stack.pop();
      color.set(id, 2);
    };
    const ids = allowed ? [...allowed] : [...graph.nodes.keys()];
    ids.forEach((id) => {
      if (!color.get(id)) visit(id);
    });
    return cycles;
  }

  function shortestPath(graph, fromId, toId) {
    if (fromId === toId) return [fromId];
    const previous = new Map([[fromId, null]]);
    const queue = [fromId];
    while (queue.length) {
      const current = queue.shift();
      const edges = [
        ...(graph.outgoing.get(current) || []),
        ...(graph.incoming.get(current) || []),
      ];
      for (const edge of edges) {
        const next = edge.from === current ? edge.to : edge.from;
        if (previous.has(next)) continue;
        previous.set(next, current);
        if (next === toId) {
          const path = [toId];
          let step = toId;
          while (previous.get(step) !== null && previous.get(step) !== undefined) {
            step = previous.get(step);
            path.unshift(step);
          }
          return path;
        }
        queue.push(next);
      }
    }
    return [];
  }

  function masteryOf(graph, node, masteryMap) {
    return MC.GraphModel.masteryForConcept(node, masteryMap || {});
  }

  /**
   * Recommended learning sequence for a goal, derived from prerequisite
   * edges. Essential prerequisites come from concept metadata; subject-level
   * prerequisites are recommended.
   */
  function learningPath(graph, goalId, options = {}) {
    const goal = graph.nodes.get(goalId);
    if (!goal) return null;
    const mastery = options.mastery || {};
    const prerequisiteNodes = ancestors(graph, goalId);
    const ordered = topologicalSort(graph, [...prerequisiteNodes, goalId]);

    const essential = new Set();
    // The primary evidence depends on the goal: explicit concept prerequisites
    // for a concept, curated subject metadata for a subject. Everything else
    // reached in the closure is recommended rather than required.
    const primarySource =
      goal.kind === "subject" ? "subject-metadata" : "concept";
    prerequisiteNodes.forEach((id) => {
      nextEdgesOut(graph, id).forEach((edge) => {
        if (edge.from === id && edge.source === primarySource) essential.add(id);
      });
    });
    prereqEdgesIn(graph, goalId).forEach((edge) => {
      if (edge.source === primarySource) essential.add(edge.from);
    });

    const steps = ordered.map((id) => {
      const node = graph.nodes.get(id);
      const score = masteryOf(graph, node, mastery);
      return {
        id,
        label: node.label,
        kind: node.kind,
        level: node.level,
        mastery: Math.round(score * 10) / 10,
        essential: essential.has(id) || id === goalId,
        isGoal: id === goalId,
        state: MC.GraphModel.studyState(node, graph, {
          mastery,
          dueTopicKeys: options.dueTopicKeys || [],
        }),
      };
    });

    const gaps = steps.filter(
      (step) => !step.isGoal && step.mastery < 60
    );
    const missingNodes = (graph.meta.missing || [])
      .filter((edge) => edge.to === goalId || prerequisiteNodes.has(edge.from))
      .map((edge) => `${edge.from} → ${edge.to}`);

    return {
      goal: { id: goalId, label: goal.label, kind: goal.kind },
      steps,
      gaps,
      missingNodes,
      essentialCount: steps.filter((step) => step.essential).length,
    };
  }

  function degree(graph, nodeId) {
    return (
      (graph.outgoing.get(nodeId) || []).length +
      (graph.incoming.get(nodeId) || []).length
    );
  }

  function analytics(graph, options = {}) {
    const mastery = options.mastery || {};
    const dueTopicKeys = options.dueTopicKeys || [];
    const concepts = [...graph.nodes.values()].filter((n) => n.kind === "concept");
    const subjects = [...graph.nodes.values()].filter((n) => n.kind === "subject");

    const states = { "not-started": 0, "in-progress": 0, mastered: 0, "needs-revision": 0, locked: 0 };
    const rows = concepts.map((node) => {
      const state = MC.GraphModel.studyState(node, graph, { mastery, dueTopicKeys });
      states[state] = (states[state] || 0) + 1;
      return { node, state, mastery: masteryOf(graph, node, mastery) };
    });

    const connected = concepts.filter((node) => degree(graph, node.id) > 0);
    const isolated = concepts.filter((node) => degree(graph, node.id) === 0);
    const dangling = [];
    concepts.forEach((node) => {
      (graph.incoming.get(node.id) || []).forEach((edge) => {
        if (!graph.nodes.has(edge.from)) dangling.push(edge);
      });
      (node.prerequisites || []).forEach((prereq) => {
        if (!graph.nodes.has(prereq)) dangling.push({ from: prereq, to: node.id });
      });
    });

    const mostConnected = [...concepts]
      .sort((a, b) => degree(graph, b.id) - degree(graph, a.id))
      .slice(0, 10)
      .map((node) => ({ id: node.id, label: node.label, degree: degree(graph, node.id) }));

    const suggestedNext = rows
      .filter((row) => row.state === "not-started" || row.state === "in-progress")
      .map((row) => {
        const prereqs = (graph.incoming.get(row.node.id) || [])
          .filter((edge) => edge.type === "prerequisiteOf")
          .map((edge) => graph.nodes.get(edge.from))
          .filter((node) => node && node.kind === "concept");
        const readiness = prereqs.length
          ? Util.mean(prereqs.map((node) => masteryOf(graph, node, mastery)))
          : 100;
        return { ...row, readiness };
      })
      .filter((row) => row.readiness >= 40)
      .sort((a, b) => b.readiness - a.readiness || b.mastery - a.mastery)
      .slice(0, 8)
      .map((row) => ({
        id: row.node.id,
        label: row.node.label,
        mastery: Math.round(row.mastery * 10) / 10,
        readiness: Math.round(row.readiness),
      }));

    return {
      concepts: concepts.length,
      subjects: subjects.length,
      levels: [...graph.nodes.values()].filter((n) => n.kind === "level").length,
      edges: graph.edges.length,
      connected: connected.length,
      isolated: isolated.length,
      isolatedIds: isolated.map((node) => node.id),
      missingPrerequisites: dangling.length + (graph.meta.missing || []).length,
      completed: rows.filter((row) => row.mastery > 0).length,
      mastered: states.mastered,
      needsRevision: states["needs-revision"],
      locked: states.locked,
      states,
      mostConnected,
      suggestedNext,
      cycles: findCycles(graph).slice(0, 20),
    };
  }

  function highlightChain(graph, nodeId) {
    return {
      upstream: ancestors(graph, nodeId),
      downstream: descendants(graph, nodeId),
      nodeId,
    };
  }

  MC.GraphAlgorithms = {
    PREREQ_TYPES,
    prereqEdgesIn,
    nextEdgesOut,
    ancestors,
    descendants,
    topologicalSort,
    shortestPath,
    findCycles,
    learningPath,
    analytics,
    highlightChain,
    degree,
  };
})(typeof window !== "undefined" ? window : globalThis);
