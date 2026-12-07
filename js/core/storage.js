/*
 * MathCourse v2 local-first persistence.
 *
 * - Namespaced keys: mathcourse.v2.<name>
 * - Legacy v1 progress keys are read for migration and never modified.
 * - Backups are written before the first migration write.
 * - Every collection is validated on load; invalid records are quarantined.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const Schema = MC.Schema;
  const Util = MC.Util;

  const PREFIX = "mathcourse.v2";
  const BACKUP_PREFIX = `${PREFIX}.backup`;
  const META_KEY = `${PREFIX}.meta`;
  const LEGACY_PROGRESS = /^mathcourse-(?!theme$).+-progress-v1$/;

  let memoryStore = Object.create(null);
  let storageAvailable = null;
  let lastReport = { rejected: [], errors: [] };

  function backend() {
    if (storageAvailable === null) {
      storageAvailable = false;
      try {
        const probe = "__mc_probe__";
        global.localStorage.setItem(probe, "1");
        global.localStorage.removeItem(probe);
        storageAvailable = true;
      } catch {
        storageAvailable = false;
      }
    }
    return storageAvailable ? global.localStorage : null;
  }

  function rawGet(key) {
    const store = backend();
    return store ? store.getItem(key) : memoryStore[key] ?? null;
  }

  function rawSet(key, value) {
    const store = backend();
    if (store) {
      try {
        store.setItem(key, value);
        return true;
      } catch (error) {
        lastReport.errors.push(String(error && error.message));
        return false;
      }
    }
    memoryStore[key] = value;
    return true;
  }

  function rawRemove(key) {
    const store = backend();
    if (store) store.removeItem(key);
    else delete memoryStore[key];
  }

  function key(name) {
    return `${PREFIX}.${name}`;
  }

  function keys() {
    const store = backend();
    if (!store) return Object.keys(memoryStore);
    const result = [];
    for (let i = 0; i < store.length; i += 1) {
      const item = store.key(i);
      if (item && item.startsWith(PREFIX)) result.push(item);
    }
    return result;
  }

  function read(name, fallback) {
    const raw = rawGet(key(name));
    if (raw === null || raw === undefined) return fallback;
    try {
      return JSON.parse(raw);
    } catch (error) {
      lastReport.errors.push(`Could not parse ${name}: ${error.message}`);
      return fallback;
    }
  }

  function write(name, value) {
    return rawSet(key(name), JSON.stringify(value));
  }

  function remove(name) {
    rawRemove(key(name));
  }

  /**
   * Load and validate an array collection.
   * Invalid records are quarantined under mathcourse.v2.quarantine.<name>.
   */
  function load(collection) {
    const items = read(collection, []);
    if (!Array.isArray(items)) {
      lastReport.errors.push(`${collection} is not an array`);
      return [];
    }
    const valid = [];
    const rejected = [];
    items.forEach((item) => {
      const errors = Schema.validate(collection, item);
      if (errors.length) rejected.push({ item, errors });
      else valid.push(item);
    });
    if (rejected.length) {
      quarantine(collection, rejected);
      lastReport.rejected.push({ collection, count: rejected.length });
    }
    return valid;
  }

  function quarantine(collection, rejected) {
    const existing = read(`quarantine.${collection}`, []);
    const merged = Array.isArray(existing) ? existing : [];
    rejected.forEach((entry) => {
      merged.push({ at: Util.now(), ...entry });
    });
    write(`quarantine.${collection}`, merged.slice(-100));
  }

  function save(collection, items) {
    if (!Array.isArray(items)) throw new Error("Collection must be an array");
    const valid = [];
    const rejected = [];
    items.forEach((item) => {
      const errors = Schema.validate(collection, item);
      if (errors.length) rejected.push({ item, errors });
      else valid.push(item);
    });
    if (rejected.length) quarantine(collection, rejected);
    return write(collection, valid);
  }

  /** Upsert by id (or topicKey for singleton-style records). */
  function upsert(collection, record, keyField = "id") {
    const items = load(collection);
    const index = items.findIndex(
      (item) => item[keyField] === record[keyField]
    );
    if (index >= 0) items[index] = { ...items[index], ...record };
    else items.push(record);
    save(collection, items);
    return record;
  }

  function meta() {
    return read("meta", null) || {
      schemaVersion: 0,
      createdAt: null,
      migratedAt: null,
      backupId: null,
    };
  }

  function setMeta(patch) {
    const next = { ...meta(), ...patch, updatedAt: Util.now() };
    write("meta", next);
    return next;
  }

  function legacyKeys() {
    const store = backend();
    if (!store) return [];
    const result = [];
    for (let i = 0; i < store.length; i += 1) {
      const item = store.key(i);
      if (item && LEGACY_PROGRESS.test(item)) result.push(item);
    }
    return result;
  }

  function backup(label = "manual") {
    const snapshot = {};
    keys().forEach((item) => {
      if (item.startsWith(BACKUP_PREFIX)) return;
      snapshot[item] = rawGet(item);
    });
    const id = `${BACKUP_PREFIX}.${Util.now()}.${label.replace(
      /[^a-z0-9-]/gi,
      "-"
    )}`;
    rawSet(id, JSON.stringify(snapshot));
    return id;
  }

  function listBackups() {
    return keys()
      .filter((item) => item.startsWith(BACKUP_PREFIX))
      .map((item) => {
        let data = {};
        try {
          data = JSON.parse(rawGet(item) || "{}");
        } catch {
          data = {};
        }
        return {
          id: item,
          keys: Object.keys(data).length,
          at: Number(item.split(".").pop()) || null,
        };
      });
  }

  function restoreBackup(backupId) {
    const raw = rawGet(backupId);
    if (!raw) return false;
    const snapshot = JSON.parse(raw);
    Object.entries(snapshot).forEach(([item, value]) => rawSet(item, value));
    return true;
  }

  /**
   * Migrate legacy v1 progress into the v2 namespace.
   * Idempotent: runs once, never touches legacy keys.
   */
  function init() {
    const current = meta();
    if (current.schemaVersion >= Schema.SCHEMA_VERSION) {
      return { migrated: false, meta: current };
    }

    const legacy = legacyKeys();
    const backupId = legacy.length ? backup("legacy") : null;
    const imported = read("legacyProgress", []);
    const existing = Array.isArray(imported) ? [...imported] : [];
    const at = Util.now();

    legacy.forEach((item) => {
      const courseKey = item;
      if (existing.some((record) => record.courseKey === courseKey)) return;
      let modules = [];
      try {
        const parsed = JSON.parse(rawGet(item) || "[]");
        if (Array.isArray(parsed)) modules = parsed;
      } catch {
        modules = [];
      }
      existing.push({
        id: `legacy:${courseKey}`,
        courseKey,
        modules,
        importedAt: at,
      });
    });

    write("legacyProgress", existing);
    const next = setMeta({
      schemaVersion: Schema.SCHEMA_VERSION,
      createdAt: current.createdAt || at,
      migratedAt: at,
      backupId,
    });
    return { migrated: true, imported: existing.length, backupId, meta: next };
  }

  function exportAll() {
    const data = { schemaVersion: Schema.SCHEMA_VERSION, collections: {} };
    Schema.COLLECTIONS.forEach((collection) => {
      data.collections[collection] = read(collection, []);
    });
    data.notes = read("notes", []);
    data.meta = meta();
    data.exportedAt = Util.now();
    return data;
  }

  function importAll(payload, options = {}) {
    const mode = options.mode === "replace" ? "replace" : "merge";
    if (!payload || typeof payload !== "object") {
      return { ok: false, error: "Payload is not an object" };
    }
    if (!payload.collections || typeof payload.collections !== "object") {
      return { ok: false, error: "Payload has no collections" };
    }
    const backupId = backup("pre-import");
    const report = { ok: true, imported: 0, skipped: 0, backupId };

    Object.entries(payload.collections).forEach(([collection, items]) => {
      if (!Array.isArray(items)) return;
      const current = mode === "replace" ? [] : load(collection);
      const byId = new Map(current.map((item) => [item.id || item.topicKey || item.courseKey, item]));
      items.forEach((item) => {
        const errors = Schema.validate(collection, item);
        if (errors.length) {
          report.skipped += 1;
          return;
        }
        byId.set(item.id || item.topicKey || item.courseKey, item);
        report.imported += 1;
      });
      save(collection, [...byId.values()]);
    });

    if (payload.meta && payload.meta.schemaVersion) {
      setMeta({ schemaVersion: Schema.SCHEMA_VERSION });
    }
    return report;
  }

  function clearAll(options = {}) {
    if (options.backup !== false) backup("pre-clear");
    keys().forEach((item) => {
      if (item.startsWith(BACKUP_PREFIX) && !options.includeBackups) return;
      if (item === META_KEY) return;
      rawRemove(item);
    });
    return true;
  }

  MC.Storage = {
    PREFIX,
    key,
    available: () => backend() !== null,
    init,
    meta,
    setMeta,
    read,
    write,
    remove,
    load,
    save,
    upsert,
    backup,
    listBackups,
    restoreBackup,
    exportAll,
    importAll,
    clearAll,
    keys,
    legacyKeys,
    report: () => ({ ...lastReport }),
    _resetReport() {
      lastReport = { rejected: [], errors: [] };
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
