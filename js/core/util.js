/*
 * MathCourse shared utilities.
 * Classic script: attaches to the global MC namespace (no build step).
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});

  const Util = {
    clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    },

    now() {
      return Date.now();
    },

    uid(prefix = "id") {
      const random = Math.random().toString(36).slice(2, 8);
      return `${prefix}_${Date.now().toString(36)}_${random}`;
    },

    clone(value) {
      if (value === undefined) return undefined;
      if (typeof structuredClone === "function") {
        try {
          return structuredClone(value);
        } catch {
          /* fall through to JSON */
        }
      }
      return JSON.parse(JSON.stringify(value));
    },

    slug(text) {
      return String(text)
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    },

    sum(values) {
      return values.reduce((total, value) => total + value, 0);
    },

    mean(values) {
      return values.length ? Util.sum(values) / values.length : 0;
    },

    groupBy(items, keyFn) {
      const groups = new Map();
      items.forEach((item) => {
        const key = keyFn(item);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
      });
      return groups;
    },

    unique(items) {
      return [...new Set(items)];
    },

    escapeHtml(text) {
      return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    },

    formatNumber(value, digits = 2) {
      if (!Number.isFinite(value)) return String(value);
      const rounded = Number(value.toFixed(digits));
      return String(rounded);
    },

    formatDate(timestamp) {
      const date = new Date(timestamp);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(date.getDate()).padStart(2, "0")}`;
    },

    daysBetween(a, b) {
      return Math.abs(b - a) / 86400000;
    },

    debounce(fn, wait = 200) {
      let timer = null;
      return function debounced(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), wait);
      };
    },

    /** Mulberry32: small, fast, deterministic PRNG for generated questions. */
    rng(seed) {
      let state = seed >>> 0;
      const next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      next.int = (min, max) =>
        Math.floor(next() * (max - min + 1)) + min;
      next.pick = (items) => items[next.int(0, items.length - 1)];
      next.shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
          const j = next.int(0, i);
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };
      return next;
    },

    /** Stable hash used for question fingerprints and ids. */
    hash(text) {
      let value = 2166136261;
      const source = String(text);
      for (let i = 0; i < source.length; i += 1) {
        value ^= source.charCodeAt(i);
        value = Math.imul(value, 16777619);
      }
      return (value >>> 0).toString(36);
    },
  };

  MC.Util = Util;
})(typeof window !== "undefined" ? window : globalThis);
