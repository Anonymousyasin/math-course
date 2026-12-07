/*
 * Personal mathematical research notebook.
 * Local-first CRUD with concept links, tags, search, revisions, and
 * JSON export/import. Works offline through MC.Storage.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Util = MC.Util;

  const KINDS = [
    "discovery",
    "conjecture",
    "proof",
    "problem",
    "question",
    "note",
  ];

  function storage() {
    if (!MC.Storage) throw new Error("Storage is required");
    return MC.Storage;
  }

  function all() {
    return storage().load("notes");
  }

  function save(notes) {
    storage().save("notes", notes);
  }

  function list(filter = {}) {
    const query = filter.query ? String(filter.query).toLowerCase() : "";
    return all()
      .filter((note) => {
        if (filter.kind && note.kind !== filter.kind) return false;
        if (filter.subject && note.subject !== filter.subject) return false;
        if (filter.tag && !(note.tags || []).includes(filter.tag)) return false;
        if (
          filter.conceptId &&
          !(note.conceptIds || []).includes(filter.conceptId)
        ) {
          return false;
        }
        if (query) {
          const haystack = [
            note.title,
            note.body,
            ...(note.tags || []),
            ...(note.conceptIds || []),
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  function get(id) {
    return all().find((note) => note.id === id) || null;
  }

  function create(input = {}) {
    const at = Util.now();
    const title = String(input.title || "Untitled note").trim() || "Untitled note";
    const note = {
      id: `note:${at.toString(36)}:${Util.hash(title + at)}`,
      title,
      body: String(input.body || ""),
      kind: KINDS.includes(input.kind) ? input.kind : "note",
      subject: input.subject || "General",
      conceptIds: Array.isArray(input.conceptIds) ? input.conceptIds : [],
      tags: Array.isArray(input.tags) ? input.tags : [],
      createdAt: at,
      updatedAt: at,
      history: [],
    };
    const notes = all();
    notes.push(note);
    save(notes);
    if (MC.Events) MC.Events.emit("note:created", note);
    return note;
  }

  function update(id, patch = {}) {
    const notes = all();
    const index = notes.findIndex((note) => note.id === id);
    if (index < 0) return null;
    const previous = notes[index];
    const next = {
      ...previous,
      ...patch,
      id: previous.id,
      createdAt: previous.createdAt,
      updatedAt: Util.now(),
      history: [
        ...(previous.history || []).slice(-19),
        {
          at: previous.updatedAt,
          title: previous.title,
          body: previous.body,
        },
      ],
    };
    if (patch.kind && !KINDS.includes(patch.kind)) next.kind = previous.kind;
    notes[index] = next;
    save(notes);
    if (MC.Events) MC.Events.emit("note:updated", next);
    return next;
  }

  function remove(id) {
    const notes = all();
    const next = notes.filter((note) => note.id !== id);
    if (next.length === notes.length) return false;
    save(next);
    if (MC.Events) MC.Events.emit("note:removed", { id });
    return true;
  }

  function linkConcept(id, conceptId) {
    const note = get(id);
    if (!note) return null;
    const conceptIds = Util.unique([...(note.conceptIds || []), conceptId]);
    return update(id, { conceptIds });
  }

  function unlinkConcept(id, conceptId) {
    const note = get(id);
    if (!note) return null;
    return update(id, {
      conceptIds: (note.conceptIds || []).filter((item) => item !== conceptId),
    });
  }

  function tags() {
    const counts = {};
    all().forEach((note) => {
      (note.tags || []).forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }

  function stats() {
    const notes = all();
    const byKind = {};
    KINDS.forEach((kind) => {
      byKind[kind] = notes.filter((note) => note.kind === kind).length;
    });
    return {
      total: notes.length,
      byKind,
      linked: notes.filter((note) => (note.conceptIds || []).length).length,
      lastUpdated: notes.reduce((max, note) => Math.max(max, note.updatedAt), 0),
    };
  }

  function exportJSON() {
    return JSON.stringify(
      { type: "mathcourse-notebook", version: 1, exportedAt: Util.now(), notes: all() },
      null,
      2
    );
  }

  function importJSON(text, options = {}) {
    let payload;
    try {
      payload = JSON.parse(text);
    } catch (error) {
      return { ok: false, error: `Invalid JSON: ${error.message}` };
    }
    const incoming = Array.isArray(payload) ? payload : payload.notes;
    if (!Array.isArray(incoming)) {
      return { ok: false, error: "No notes array found" };
    }
    const notes = all();
    const byId = new Map(notes.map((note) => [note.id, note]));
    let imported = 0;
    let skipped = 0;
    let updated = 0;
    incoming.forEach((note) => {
      if (!note || !note.id || typeof note.title !== "string") {
        skipped += 1;
        return;
      }
      const existing = byId.get(note.id);
      if (existing) {
        if (options.overwrite === false) {
          skipped += 1;
          return;
        }
        byId.set(note.id, { ...existing, ...note });
        updated += 1;
      } else {
        byId.set(note.id, note);
        imported += 1;
      }
    });
    save([...byId.values()]);
    return { ok: true, imported, updated, skipped };
  }

  function revisions(id) {
    const note = get(id);
    if (!note) return [];
    return [...(note.history || []), { at: note.updatedAt, title: note.title, body: note.body }];
  }

  MC.Notebook = {
    KINDS,
    list,
    get,
    create,
    update,
    remove,
    linkConcept,
    unlinkConcept,
    tags,
    stats,
    exportJSON,
    importJSON,
    revisions,
  };
})(typeof window !== "undefined" ? window : globalThis);
