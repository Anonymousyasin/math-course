/*
 * Tiny synchronous event bus shared by the learning engines.
 * Events are in-memory only; persisted state belongs to MC.Storage.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const listeners = new Map();

  const Events = {
    on(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
      return () => Events.off(type, handler);
    },

    once(type, handler) {
      const off = Events.on(type, (detail) => {
        off();
        handler(detail);
      });
      return off;
    },

    off(type, handler) {
      listeners.get(type)?.delete(handler);
    },

    emit(type, detail) {
      const handlers = listeners.get(type);
      if (handlers) {
        [...handlers].forEach((handler) => {
          try {
            handler(detail);
          } catch (error) {
            // One failing listener must not stop the others.
            if (global.console) console.error(error);
          }
        });
      }
      const anyHandlers = listeners.get("*");
      if (anyHandlers) {
        [...anyHandlers].forEach((handler) => {
          try {
            handler({ type, detail });
          } catch (error) {
            if (global.console) console.error(error);
          }
        });
      }
    },

    clear() {
      listeners.clear();
    },

    count(type) {
      return type ? listeners.get(type)?.size || 0 : listeners.size;
    },
  };

  MC.Events = Events;
})(typeof window !== "undefined" ? window : globalThis);
