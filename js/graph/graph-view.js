/*
 * Interactive knowledge-graph view on a 2D canvas.
 *
 * Designed for low-power mobile devices: a capped node budget, a bounded
 * force layout computed once per filter change, and redraws only when the
 * user interacts. Pan, zoom, drag, search, filters, and chain highlighting
 * are supported. The pure layout/filter helpers are exported for testing.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Util = MC.Util;

  const KIND_RADIUS = {
    curriculum: 18,
    level: 13,
    subject: 8,
    module: 5.5,
    topic: 4.5,
    concept: 6.5,
  };

  const RELATION_COLORS = {
    prerequisiteOf: "#0b7a55",
    dependsOn: "#3056d3",
    extends: "#7c5ce0",
    generalizes: "#7c5ce0",
    specializes: "#7c5ce0",
    relatedTo: "#8a8c82",
    appliedIn: "#c77a1e",
    equivalentTo: "#0f8b62",
    contrastsWith: "#d9536f",
  };

  const STATE_COLORS = {
    "not-started": "#b9b4a8",
    "in-progress": "#3056d3",
    mastered: "#0b7a55",
    "needs-revision": "#f2a93b",
    locked: "#d8d2c5",
  };

  /* ------------------------------------------------------------------ */
  /* Pure helpers                                                       */
  /* ------------------------------------------------------------------ */

  function filterGraph(graph, options = {}) {
    const level = options.level || "all";
    const relationType = options.relationType || "all";
    const search = (options.search || "").trim().toLowerCase();
    const maxNodes = options.maxNodes || 260;

    const matched = new Set();
    if (search) {
      graph.nodes.forEach((node) => {
        if (node.label.toLowerCase().includes(search)) matched.add(node.id);
      });
      // Add immediate neighbours for context.
      [...matched].forEach((id) => {
        (graph.outgoing.get(id) || []).forEach((edge) => matched.add(edge.to));
        (graph.incoming.get(id) || []).forEach((edge) => matched.add(edge.from));
      });
    }

    const allowedLevels = new Set();
    if (level !== "all") {
      allowedLevels.add(MC.GraphModel.levelId(level));
      graph.nodes.forEach((node) => {
        if (node.level === level) allowedLevels.add(node.id);
      });
      allowedLevels.add("curriculum:mathcourse");
    }

    const candidates = [...graph.nodes.values()].filter((node) => {
      if (level !== "all" && !allowedLevels.has(node.id)) return false;
      if (search && !matched.has(node.id)) return false;
      return true;
    });

    const kept = candidates
      .sort((a, b) => {
        const degreeA = (graph.outgoing.get(a.id) || []).length + (graph.incoming.get(a.id) || []).length;
        const degreeB = (graph.outgoing.get(b.id) || []).length + (graph.incoming.get(b.id) || []).length;
        return degreeB - degreeA;
      })
      .slice(0, maxNodes);
    const keptIds = new Set(kept.map((node) => node.id));

    const edges = graph.edges.filter((edge) => {
      if (!keptIds.has(edge.from) || !keptIds.has(edge.to)) return false;
      if (edge.kind === "hierarchy") return true;
      if (relationType !== "all" && edge.type !== relationType) return false;
      return true;
    });

    return {
      nodes: kept,
      edges,
      truncated: candidates.length > maxNodes,
      totalCandidates: candidates.length,
    };
  }

  function computeLayout(nodes, edges, options = {}) {
    const width = options.width || 800;
    const height = options.height || 600;
    const iterations = options.iterations || 70;
    const seed = options.seed || 7;
    const rng = Util.rng(seed);
    const positions = new Map();
    const ids = nodes.map((node) => node.id);
    const count = ids.length;
    if (!count) return { positions, bounds: { minX: 0, minY: 0, maxX: width, maxY: height } };

    // Deterministic initial placement on a sunflower spiral.
    ids.forEach((id, index) => {
      const angle = index * 2.399963;
      const radius = Math.sqrt(index / Math.max(1, count)) * Math.min(width, height) * 0.42;
      positions.set(id, {
        x: width / 2 + Math.cos(angle) * radius + (rng() - 0.5) * 4,
        y: height / 2 + Math.sin(angle) * radius + (rng() - 0.5) * 4,
        vx: 0,
        vy: 0,
      });
    });

    const ideal = Math.max(34, Math.min(width, height) / Math.sqrt(count + 1) * 1.6);
    const edgePairs = edges
      .map((edge) => [edge.from, edge.to])
      .filter(([a, b]) => positions.has(a) && positions.has(b));

    for (let iteration = 0; iteration < iterations; iteration += 1) {
      const cooling = 1 - iteration / iterations;
      // Repulsion.
      for (let i = 0; i < count; i += 1) {
        const a = positions.get(ids[i]);
        for (let j = i + 1; j < count; j += 1) {
          const b = positions.get(ids[j]);
          let dx = a.x - b.x;
          let dy = a.y - b.y;
          let distance = Math.hypot(dx, dy);
          if (distance < 0.01) {
            dx = (rng() - 0.5) * 2;
            dy = (rng() - 0.5) * 2;
            distance = Math.hypot(dx, dy) || 1;
          }
          const force = (ideal * ideal) / (distance * distance);
          const fx = (dx / distance) * force;
          const fy = (dy / distance) * force;
          a.vx += fx;
          a.vy += fy;
          b.vx -= fx;
          b.vy -= fy;
        }
      }
      // Attraction along edges.
      edgePairs.forEach(([aId, bId]) => {
        const a = positions.get(aId);
        const b = positions.get(bId);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 1;
        const force = (distance * distance) / ideal;
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      });
      // Gravity + integration.
      ids.forEach((id) => {
        const node = positions.get(id);
        node.vx += (width / 2 - node.x) * 0.012;
        node.vy += (height / 2 - node.y) * 0.012;
        node.x += Util.clamp(node.vx * cooling, -30, 30);
        node.y += Util.clamp(node.vy * cooling, -30, 30);
        node.vx *= 0.5;
        node.vy *= 0.5;
        node.x = Util.clamp(node.x, 10, width - 10);
        node.y = Util.clamp(node.y, 10, height - 10);
      });
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    positions.forEach(({ x, y }) => {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    });
    return { positions, bounds: { minX, minY, maxX, maxY } };
  }

  /* ------------------------------------------------------------------ */
  /* Canvas controller                                                  */
  /* ------------------------------------------------------------------ */

  function palette() {
    const style =
      global.getComputedStyle && global.document
        ? global.getComputedStyle(global.document.documentElement)
        : null;
    const read = (name, fallback) =>
      (style && style.getPropertyValue(name).trim()) || fallback;
    return {
      text: read("--text", "#191814"),
      muted: read("--muted", "#6b675e"),
      border: read("--border", "#e6e2d8"),
      surface: read("--surface", "#ffffff"),
      accent: read("--accent", "#3056d3"),
      background: read("--bg", "#faf9f6"),
    };
  }

  function create(canvas, graph, options = {}) {
    if (!canvas || !canvas.getContext) {
      throw new Error("GraphView needs a canvas");
    }
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D context unavailable");
    const colors = palette();
    const isSmall =
      (global.innerWidth || 1024) < 700;
    const state = {
      graph,
      options,
      level: options.level || "all",
      relationType: options.relationType || "all",
      search: options.search || "",
      mastery: options.mastery || {},
      dueTopicKeys: options.dueTopicKeys || [],
      maxNodes: options.maxNodes || (isSmall ? 150 : 260),
      zoom: 1,
      panX: 0,
      panY: 0,
      visible: { nodes: [], edges: [], truncated: false },
      positions: new Map(),
      highlighted: null,
      upstream: new Set(),
      downstream: new Set(),
      dragging: null,
      pointer: null,
      pointers: new Map(),
      pinchDistance: null,
      frame: null,
      destroyed: false,
    };

    function cssSize() {
      const rect = canvas.getBoundingClientRect
        ? canvas.getBoundingClientRect()
        : { width: 800, height: 600 };
      return { width: rect.width || 800, height: rect.height || 600 };
    }

    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const { width, height } = cssSize();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function rebuild() {
      state.visible = filterGraph(graph, {
        level: state.level,
        relationType: state.relationType,
        search: state.search,
        maxNodes: state.maxNodes,
      });
      const { width, height } = cssSize();
      const layout = computeLayout(state.visible.nodes, state.visible.edges, {
        width,
        height,
        iterations: isSmall ? 45 : 70,
        seed: 11,
      });
      state.positions = layout.positions;
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      draw();
      if (options.onFilter) {
        options.onFilter({
          visible: state.visible.nodes.length,
          total: graph.nodes.size,
          truncated: state.visible.truncated,
        });
      }
    }

    function toWorld(sx, sy) {
      return {
        x: (sx - state.panX) / state.zoom,
        y: (sy - state.panY) / state.zoom,
      };
    }

    function hitTest(sx, sy) {
      const world = toWorld(sx, sy);
      let best = null;
      let bestDistance = Infinity;
      state.visible.nodes.forEach((node) => {
        const position = state.positions.get(node.id);
        if (!position) return;
        const radius = (KIND_RADIUS[node.kind] || 5) + 4;
        const distance = Math.hypot(position.x - world.x, position.y - world.y);
        if (distance <= radius && distance < bestDistance) {
          best = node;
          bestDistance = distance;
        }
      });
      return best;
    }

    function draw() {
      if (state.destroyed) return;
      const { width, height } = cssSize();
      context.clearRect(0, 0, width, height);

      context.save();
      context.translate(state.panX, state.panY);
      context.scale(state.zoom, state.zoom);

      const active = state.highlighted;
      const inChain = (id) =>
        !active ||
        id === active ||
        state.upstream.has(id) ||
        state.downstream.has(id);

      // Edges.
      state.visible.edges.forEach((edge) => {
        const a = state.positions.get(edge.from);
        const b = state.positions.get(edge.to);
        if (!a || !b) return;
        const faded = active && !(inChain(edge.from) && inChain(edge.to));
        context.globalAlpha = faded ? 0.12 : edge.kind === "hierarchy" ? 0.28 : 0.7;
        context.strokeStyle =
          edge.kind === "hierarchy"
            ? colors.border
            : RELATION_COLORS[edge.type] || colors.muted;
        context.lineWidth = edge.kind === "hierarchy" ? 1 : 1.6;
        if (edge.type === "relatedTo") context.setLineDash([4, 4]);
        else context.setLineDash([]);
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.stroke();
      });
      context.setLineDash([]);
      context.globalAlpha = 1;

      // Nodes.
      state.visible.nodes.forEach((node) => {
        const position = state.positions.get(node.id);
        if (!position) return;
        const radius = KIND_RADIUS[node.kind] || 5;
        let fill;
        if (node.kind === "concept") {
          const study = MC.GraphModel.studyState(node, graph, {
            mastery: state.mastery,
            dueTopicKeys: state.dueTopicKeys,
          });
          fill = STATE_COLORS[study] || colors.muted;
        } else if (node.kind === "level" || node.kind === "curriculum") {
          fill = colors.accent;
        } else if (node.kind === "subject") {
          fill = "#0b7a55";
        } else if (node.kind === "module") {
          fill = "#7c5ce0";
        } else {
          fill = colors.muted;
        }
        context.globalAlpha = inChain(node.id) ? 1 : 0.15;
        context.beginPath();
        context.arc(position.x, position.y, radius, 0, Math.PI * 2);
        context.fillStyle = fill;
        context.fill();
        if (node.id === state.highlighted) {
          context.lineWidth = 2.5;
          context.strokeStyle = colors.text;
          context.stroke();
        } else if (node.kind === "concept") {
          const study = MC.GraphModel.studyState(node, graph, {
            mastery: state.mastery,
            dueTopicKeys: state.dueTopicKeys,
          });
          if (study === "locked") {
            context.setLineDash([2, 2]);
            context.lineWidth = 1.2;
            context.strokeStyle = colors.muted;
            context.stroke();
            context.setLineDash([]);
          }
        }
      });

      // Labels.
      const showConceptLabels = state.zoom > 1.05;
      state.visible.nodes.forEach((node) => {
        const position = state.positions.get(node.id);
        if (!position) return;
        const important = ["curriculum", "level", "subject"].includes(node.kind);
        if (!important && !showConceptLabels) return;
        if (!inChain(node.id)) return;
        const radius = KIND_RADIUS[node.kind] || 5;
        context.globalAlpha = 1;
        context.fillStyle = colors.text;
        context.font = `${important ? "600 11px" : "10px"} system-ui, sans-serif`;
        context.textAlign = "center";
        const label =
          node.label.length > 26 ? `${node.label.slice(0, 25)}…` : node.label;
        context.fillText(label, position.x, position.y + radius + 11);
      });

      context.restore();
    }

    function schedule() {
      if (state.frame) return;
      state.frame = global.requestAnimationFrame
        ? global.requestAnimationFrame(() => {
            state.frame = null;
            draw();
          })
        : (draw(), null);
    }

    function highlight(nodeId) {
      state.highlighted = nodeId;
      if (nodeId) {
        const chain = MC.GraphAlgorithms.highlightChain(graph, nodeId);
        state.upstream = chain.upstream;
        state.downstream = chain.downstream;
      } else {
        state.upstream = new Set();
        state.downstream = new Set();
      }
      schedule();
    }

    function selectNode(node) {
      highlight(node.id);
      if (options.onSelect) options.onSelect(node);
    }

    /* Pointer interaction ------------------------------------------- */
    function localPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function onPointerDown(event) {
      canvas.setPointerCapture?.(event.pointerId);
      const point = localPoint(event);
      state.pointers.set(event.pointerId, point);
      if (state.pointers.size === 2) {
        const [a, b] = [...state.pointers.values()];
        state.pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
        state.dragging = null;
        return;
      }
      const node = hitTest(point.x, point.y);
      state.dragging = node
        ? { node, offset: { x: 0, y: 0 } }
        : { pan: true, startX: point.x - state.panX, startY: point.y - state.panY };
      state.pointer = point;
    }

    function onPointerMove(event) {
      const point = localPoint(event);
      if (state.pointers.has(event.pointerId)) {
        state.pointers.set(event.pointerId, point);
      }
      if (state.pointers.size === 2) {
        const [a, b] = [...state.pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (state.pinchDistance) {
          const factor = distance / state.pinchDistance;
          state.zoom = Util.clamp(state.zoom * factor, 0.35, 3.2);
          state.pinchDistance = distance;
          schedule();
        }
        return;
      }
      if (!state.dragging) return;
      if (state.dragging.pan) {
        state.panX = point.x - state.dragging.startX;
        state.panY = point.y - state.dragging.startY;
      } else {
        const world = toWorld(point.x, point.y);
        const position = state.positions.get(state.dragging.node.id);
        if (position) {
          position.x = world.x;
          position.y = world.y;
        }
      }
      schedule();
    }

    function onPointerUp(event) {
      const point = localPoint(event);
      state.pointers.delete(event.pointerId);
      if (state.pointers.size < 2) state.pinchDistance = null;
      if (state.dragging && !state.dragging.pan) {
        const node = state.dragging.node;
        const position = state.positions.get(node.id);
        const moved =
          position && Math.hypot(position.x - toWorld(point.x, point.y).x, position.y - toWorld(point.x, point.y).y) > 0;
        if (!moved) selectNode(node);
      }
      state.dragging = null;
    }

    function onWheel(event) {
      event.preventDefault();
      const point = localPoint(event);
      const world = toWorld(point.x, point.y);
      const factor = event.deltaY < 0 ? 1.12 : 0.89;
      state.zoom = Util.clamp(state.zoom * factor, 0.35, 3.2);
      state.panX = point.x - world.x * state.zoom;
      state.panY = point.y - world.y * state.zoom;
      schedule();
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    resize();
    rebuild();

    return {
      rebuild,
      draw: schedule,
      resize() {
        resize();
        rebuild();
      },
      setFilter(filter = {}) {
        if (filter.level !== undefined) state.level = filter.level;
        if (filter.relationType !== undefined) state.relationType = filter.relationType;
        if (filter.search !== undefined) state.search = filter.search;
        if (filter.mastery !== undefined) state.mastery = filter.mastery;
        if (filter.dueTopicKeys !== undefined) state.dueTopicKeys = filter.dueTopicKeys;
        rebuild();
      },
      highlight,
      clearHighlight: () => highlight(null),
      select(id) {
        const node = graph.nodes.get(id);
        if (node) selectNode(node);
      },
      visibleNodes: () => state.visible.nodes,
      visibleEdges: () => state.visible.edges,
      truncated: () => state.visible.truncated,
      destroy() {
        state.destroyed = true;
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerUp);
        canvas.removeEventListener("wheel", onWheel);
      },
    };
  }

  MC.GraphView = { create, computeLayout, filterGraph, KIND_RADIUS, RELATION_COLORS, STATE_COLORS };
})(typeof window !== "undefined" ? window : globalThis);
