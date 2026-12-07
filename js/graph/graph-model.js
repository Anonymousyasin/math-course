/*
 * Builds the mathematical knowledge graph from data:
 *   curriculum → level → subject → module/topic → concept
 *
 * Nodes and edges come from data.js, concepts.js, and graph-links.js.
 * Approved/rejected edge overrides persist in MC.Storage.
 * Auto-discovered relationships are suggestions only until approved.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Util = MC.Util;

  const STOPWORDS = new Set([
    "the", "of", "and", "to", "in", "a", "an", "for", "with", "its", "introduction",
    "intro", "basic", "advanced", "topics", "selected", "mathematics", "math",
    "i", "ii", "iii", "iv", "v", "theory", "applied", "geometry", "algebra",
    "analysis", "number", "discrete", "probability", "statistics",
  ]);

  function subjectId(name) {
    return `subject:${Util.slug(name)}`;
  }

  function levelId(id) {
    return `level:${id}`;
  }

  function conceptId(id) {
    const raw = String(id);
    return raw.startsWith("concept:") ? raw : `concept:${Util.slug(raw)}`;
  }

  function topicId(subject, topic) {
    return `topic:${Util.slug(subject)}:${Util.slug(topic)}`;
  }

  function moduleId(subject, index) {
    return `module:${Util.slug(subject)}:${index + 1}`;
  }

  function tokensOf(label) {
    return String(label)
      .toLowerCase()
      .replace(/&/g, " and ")
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length >= 4 && !STOPWORDS.has(token));
  }

  function overrides() {
    if (!MC.Storage) return [];
    return MC.Storage.load("edges");
  }

  function saveOverride(edge) {
    if (!MC.Storage) return null;
    const record = {
      id: `${edge.from}->${edge.to}:${edge.type}`,
      from: edge.from,
      to: edge.to,
      type: edge.type,
      status: edge.status || "approved",
      source: edge.source || "user",
      confidence: edge.confidence ?? 1,
      reason: edge.reason || "",
      createdAt: Util.now(),
    };
    MC.Storage.upsert("edges", record);
    return record;
  }

  function build(options = {}) {
    const levels =
      options.levels ||
      (typeof MATH_LEVELS !== "undefined" ? MATH_LEVELS : global.MATH_LEVELS) ||
      [];
    const concepts = options.concepts || global.MC_CONCEPTS || [];
    const links = options.links || global.MC_GRAPH_LINKS || {};
    const edgeOverrides = options.overrides || overrides();

    const graph = {
      nodes: new Map(),
      edges: [],
      suggestions: [],
      outgoing: new Map(),
      incoming: new Map(),
      meta: {
        builtAt: Util.now(),
        missing: [],
        unlinkedConcepts: [],
        rejected: [],
      },
    };

    function addNode(node) {
      if (graph.nodes.has(node.id)) return graph.nodes.get(node.id);
      const record = {
        level: null,
        subject: null,
        topic: null,
        description: "",
        ...node,
      };
      graph.nodes.set(record.id, record);
      if (!graph.outgoing.has(record.id)) graph.outgoing.set(record.id, []);
      if (!graph.incoming.has(record.id)) graph.incoming.set(record.id, []);
      return record;
    }

    function addEdge(edge) {
      if (!edge.from || !edge.to || edge.from === edge.to) return null;
      if (!graph.nodes.has(edge.from) || !graph.nodes.has(edge.to)) {
        graph.meta.missing.push(edge);
        return null;
      }
      const id = `${edge.from}->${edge.to}:${edge.type}`;
      if (graph.edges.some((item) => item.id === id)) return null;
      const record = {
        id,
        kind: "relation",
        status: "approved",
        source: "metadata",
        confidence: 1,
        ...edge,
        id,
      };
      graph.edges.push(record);
      graph.outgoing.get(edge.from)?.push(record);
      graph.incoming.get(edge.to)?.push(record);
      return record;
    }

    /* Hierarchy ------------------------------------------------------- */
    addNode({
      id: "curriculum:mathcourse",
      kind: "curriculum",
      label: "MathCourse curriculum",
      description: "The full mathematics curriculum.",
    });

    levels.forEach((level) => {
      addNode({
        id: levelId(level.id),
        kind: "level",
        label: level.name,
        level: level.id,
        description: level.blurb,
      });
      addEdge({
        from: "curriculum:mathcourse",
        to: levelId(level.id),
        type: "contains",
        kind: "hierarchy",
        label: "level",
      });

      level.subjects.forEach(([name, strand]) => {
        addNode({
          id: subjectId(name),
          kind: "subject",
          label: name,
          level: level.id,
          strand,
          description: `${strand} · ${level.name}`,
        });
        addEdge({
          from: levelId(level.id),
          to: subjectId(name),
          type: "contains",
          kind: "hierarchy",
          label: "subject",
        });
      });
    });

    /* Concepts -------------------------------------------------------- */
    concepts.forEach((concept) => {
      const id = conceptId(concept.id);
      const node = addNode({
        id,
        kind: "concept",
        label: concept.name,
        level: concept.level || null,
        subject: concept.subject || null,
        topic: concept.topic || null,
        description: concept.description || "",
        prerequisites: (concept.prerequisites || []).map(conceptId),
        related: (concept.related || []).map(conceptId),
      });

      const subject = concept.subject ? graph.nodes.get(subjectId(concept.subject)) : null;
      if (subject) {
        const tId = topicId(concept.subject, concept.topic || "General");
        addNode({
          id: tId,
          kind: "topic",
          label: concept.topic || "General",
          level: subject.level,
          subject: concept.subject,
        });
        addEdge({
          from: subject.id,
          to: tId,
          type: "contains",
          kind: "hierarchy",
          label: "topic",
        });
        addEdge({
          from: tId,
          to: node.id,
          type: "contains",
          kind: "hierarchy",
          label: "concept",
        });
      } else {
        graph.meta.unlinkedConcepts.push(node.id);
      }

    });

    // Second pass: all concept nodes exist now, so edge order is irrelevant.
    concepts.forEach((concept) => {
      const id = conceptId(concept.id);
      (concept.prerequisites || []).forEach((prereq) => {
        addEdge({
          from: conceptId(prereq),
          to: id,
          type: "prerequisiteOf",
          source: "concept",
        });
      });
      (concept.related || []).forEach((related) => {
        addEdge({
          from: id,
          to: conceptId(related),
          type: "relatedTo",
          source: "concept",
        });
      });
    });

    /* Modules --------------------------------------------------------- */
    Object.entries(links.modules || {}).forEach(([subjectName, modules]) => {
      const subject = graph.nodes.get(subjectId(subjectName));
      if (!subject) return;
      modules.forEach((module, index) => {
        const id = moduleId(subjectName, index);
        addNode({
          id,
          kind: "module",
          label: module.title,
          level: subject.level,
          subject: subjectName,
        });
        addEdge({
          from: subject.id,
          to: id,
          type: "contains",
          kind: "hierarchy",
          label: "module",
        });
        (module.concepts || []).forEach((concept) => {
          addEdge({
            from: id,
            to: conceptId(concept),
            type: "contains",
            kind: "hierarchy",
            label: "covers",
          });
        });
      });
    });

    /* Subject prerequisites ------------------------------------------ */
    Object.entries(links.subjectPrerequisites || {}).forEach(
      ([subjectName, prerequisites]) => {
        prerequisites.forEach((prereqName) => {
          addEdge({
            from: subjectId(prereqName),
            to: subjectId(subjectName),
            type: "prerequisiteOf",
            source: "subject-metadata",
          });
        });
      }
    );

    /* Extra concept relations ---------------------------------------- */
    (links.conceptRelations || []).forEach((relation) => {
      addEdge({
        from: conceptId(relation.from),
        to: conceptId(relation.to),
        type: relation.type,
        source: "concept-metadata",
        confidence: relation.confidence ?? 1,
      });
    });

    /* Persisted overrides -------------------------------------------- */
    edgeOverrides.forEach((override) => {
      if (override.status === "rejected") {
        graph.meta.rejected.push(override.id);
        const index = graph.edges.findIndex((edge) => edge.id === override.id);
        if (index >= 0) {
          const [removed] = graph.edges.splice(index, 1);
          graph.outgoing.get(removed.from)?.splice(
            graph.outgoing.get(removed.from).findIndex((e) => e.id === removed.id),
            1
          );
          graph.incoming.get(removed.to)?.splice(
            graph.incoming.get(removed.to).findIndex((e) => e.id === removed.id),
            1
          );
        }
      } else {
        addEdge({ ...override, source: override.source || "user", status: "approved" });
      }
    });

    graph.meta.counts = summarize(graph);
    return graph;
  }

  function summarize(graph) {
    const byKind = {};
    graph.nodes.forEach((node) => {
      byKind[node.kind] = (byKind[node.kind] || 0) + 1;
    });
    return {
      nodes: graph.nodes.size,
      edges: graph.edges.length,
      byKind,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Suggestions                                                       */
  /* ------------------------------------------------------------------ */

  function suggestEdges(graph, options = {}) {
    const limit = options.limit || 40;
    const existing = new Set(graph.edges.map((edge) => `${edge.from}|${edge.to}|${edge.type}`));
    const rejected = new Set(graph.meta.rejected || []);
    const suggestions = [];
    const seen = new Set();

    function suggest(edge) {
      const key = `${edge.from}->${edge.to}:${edge.type}`;
      if (existing.has(`${edge.from}|${edge.to}|${edge.type}`)) return;
      if (rejected.has(key) || seen.has(key)) return;
      seen.add(key);
      suggestions.push({ ...edge, id: key, status: "suggested" });
    }

    const concepts = [...graph.nodes.values()].filter((node) => node.kind === "concept");
    const byToken = new Map();
    concepts.forEach((node) => {
      tokensOf(node.label).forEach((token) => {
        if (!byToken.has(token)) byToken.set(token, []);
        byToken.get(token).push(node);
      });
    });
    byToken.forEach((nodes, token) => {
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i];
          const b = nodes[j];
          const directed = graph.incoming.get(b.id)?.some((e) => e.from === a.id);
          if (directed) continue;
          suggest({
            from: a.id,
            to: b.id,
            type: "relatedTo",
            confidence: 0.4,
            reason: `shared term “${token}”`,
            source: "auto-discovery",
          });
        }
      }
    });

    const subjects = [...graph.nodes.values()].filter((node) => node.kind === "subject");
    subjects.forEach((a) => {
      subjects.forEach((b) => {
        if (a.id === b.id) return;
        const aName = a.label.toLowerCase();
        const bName = b.label.toLowerCase();
        if (
          bName === `introduction to ${aName}` ||
          bName === `${aName} (introduction)` ||
          bName === `${aName} (intro)`
        ) {
          suggest({
            from: a.id,
            to: b.id,
            type: "prerequisiteOf",
            confidence: 0.7,
            reason: `${b.label} is an introduction to ${a.label}`,
            source: "auto-discovery",
          });
        }
      });
    });

    return suggestions
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, limit);
  }

  function approveSuggestion(edge) {
    return saveOverride({ ...edge, status: "approved", source: "user-approved" });
  }

  function rejectSuggestion(edge) {
    return saveOverride({ ...edge, status: "rejected", source: "user-rejected" });
  }

  /* ------------------------------------------------------------------ */
  /* Study state                                                       */
  /* ------------------------------------------------------------------ */

  function scoreOf(value) {
    if (Number.isFinite(value)) return value;
    if (value && Number.isFinite(value.score)) return value.score;
    return 0;
  }

  function masteryForConcept(node, masteryMap = {}) {
    if (!node) return 0;
    if (Number.isFinite(masteryMap[node.id])) return masteryMap[node.id];
    const name = node.label.toLowerCase();
    const matches = Object.entries(masteryMap).filter(([key]) =>
      key.toLowerCase().includes(name)
    );
    if (matches.length) {
      return Util.mean(matches.map(([, value]) => scoreOf(value)));
    }
    if (node.subject) {
      const bySubject = Object.entries(masteryMap).filter(([key]) =>
        key.startsWith(`${node.subject}::`)
      );
      if (bySubject.length) {
        return Util.mean(bySubject.map(([, value]) => scoreOf(value)));
      }
    }
    return 0;
  }

  const GENERIC_TOPIC_TOKENS = new Set([
    "number", "numbers", "theory", "algebra", "geometry", "analysis",
    "general", "mathematics", "introduction", "basic", "advanced", "applied",
  ]);

  function stem(token) {
    if (/ies$/.test(token)) return token.replace(/ies$/, "y");
    if (/ces$/.test(token)) return token.replace(/ces$/, "x");
    if (/(ses|xes|zes|ches|shes)$/.test(token)) return token.replace(/es$/, "");
    return token.replace(/s$/, "");
  }

  function conceptDue(node, dueTopicKeys = []) {
    if (!node || !dueTopicKeys.length) return false;
    const name = node.label.toLowerCase();
    const tokens = name
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length >= 4 && !GENERIC_TOPIC_TOKENS.has(token))
      .map(stem);
    return dueTopicKeys.some((key) => {
      const lower = String(key).toLowerCase();
      if (lower.includes(name)) return true;
      if (node.subject && lower.startsWith(node.subject.toLowerCase())) return true;
      const keyTokens = lower.split(/[^a-z0-9]+/).map(stem);
      return tokens.some((token) => keyTokens.includes(token));
    });
  }

  function studyState(node, graph, options = {}) {
    const masteryMap = options.mastery || {};
    const dueTopicKeys = options.dueTopicKeys || [];
    if (node.kind !== "concept") {
      const children = graph.outgoing.get(node.id) || [];
      const scores = children.map((edge) =>
        masteryForConcept(graph.nodes.get(edge.to), masteryMap)
      );
      const average = scores.length ? Util.mean(scores) : 0;
      if (average >= 90) return "mastered";
      if (average > 0) return "in-progress";
      return "not-started";
    }

    const score = masteryForConcept(node, masteryMap);
    const due = conceptDue(node, dueTopicKeys);
    const prerequisites = (graph.incoming.get(node.id) || [])
      .filter((edge) => edge.type === "prerequisiteOf")
      .map((edge) => graph.nodes.get(edge.from))
      .filter((prereq) => prereq && prereq.kind === "concept");
    const prereqScores = prerequisites.map((prereq) =>
      masteryForConcept(prereq, masteryMap)
    );
    const weakest = prereqScores.length ? Math.min(...prereqScores) : 100;

    if (score >= 90) return due ? "needs-revision" : "mastered";
    if (score > 0) return due ? "needs-revision" : "in-progress";
    if (prerequisites.length && weakest < 40) return "locked";
    return "not-started";
  }

  MC.GraphModel = {
    build,
    summarize,
    suggestEdges,
    approveSuggestion,
    rejectSuggestion,
    saveOverride,
    overrides,
    masteryForConcept,
    conceptDue,
    studyState,
    subjectId,
    levelId,
    conceptId,
    topicId,
    moduleId,
    tokensOf,
  };
})(typeof window !== "undefined" ? window : globalThis);
