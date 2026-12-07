/*
 * Small DOM helpers shared by the Study Hub views.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});

  function h(tag, props = {}, ...children) {
    const element = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === false) return;
      if (key === "class") element.className = value;
      else if (key === "dataset") Object.assign(element.dataset, value);
      else if (key === "style" && typeof value === "object") Object.assign(element.style, value);
      else if (key === "on") Object.entries(value).forEach(([event, handler]) => element.addEventListener(event, handler));
      else if (key === "html") element.innerHTML = value;
      else if (key in element && key !== "list" && key !== "form") element[key] = value;
      else element.setAttribute(key, String(value));
    });
    append(element, children);
    return element;
  }

  function append(parent, children) {
    children.flat(Infinity).forEach((child) => {
      if (child === null || child === undefined || child === false) return;
      if (Array.isArray(child)) append(parent, child);
      else if (child instanceof global.Node) parent.append(child);
      else parent.append(document.createTextNode(String(child)));
    });
    return parent;
  }

  function clear(element) {
    while (element.firstChild) element.firstChild.remove();
    return element;
  }

  function qs(selector, root = document) {
    return root.querySelector(selector);
  }

  function qsa(selector, root = document) {
    return [...root.querySelectorAll(selector)];
  }

  function chip(label, variant = "") {
    return h("span", { class: `chip ${variant}`.trim() }, label);
  }

  function statCard(value, label) {
    return h("div", { class: "stat-card" }, h("strong", {}, value), h("span", {}, label));
  }

  function meter(value, variant = "") {
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    const bar = h("div", { class: `meter ${variant}`.trim(), role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(pct) });
    bar.append(h("span", { style: { width: `${pct}%` } }));
    return bar;
  }

  function panel(title, note, ...children) {
    const section = h("section", { class: "panel" });
    if (title) {
      const head = h("div", { class: "panel-head" }, h("h2", {}, title));
      if (note) head.append(h("span", { class: "panel-note" }, note));
      section.append(head);
    }
    append(section, children);
    return section;
  }

  function field(label, control) {
    return h("div", { class: "field" }, h("label", {}, label), control);
  }

  function button(label, options = {}) {
    return h(
      "button",
      {
        type: "button",
        class: `btn-mini ${options.variant || ""}`.trim(),
        on: options.onClick ? { click: options.onClick } : {},
        disabled: options.disabled,
      },
      label
    );
  }

  function empty(message) {
    return h("p", { class: "empty" }, message);
  }

  function toast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  /**
   * Render text that may contain inline $latex$ segments.
   */
  function renderText(container, text) {
    const source = String(text ?? "");
    const parts = source.split(/(\$[^$\n]+\$)/g);
    parts.forEach((part) => {
      if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
        try {
          container.append(
            MC.MathRender.render(part.slice(1, -1), {
              document: container.ownerDocument,
              className: "math inline",
            })
          );
        } catch {
          container.append(document.createTextNode(part));
        }
      } else if (part) {
        container.append(document.createTextNode(part));
      }
    });
    return container;
  }

  function download(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = h("a", { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function timeAgo(timestamp) {
    if (!timestamp) return "never";
    const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
    if (seconds < 60) return "just now";
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    if (days < 30) return `${days} d ago`;
    return new Date(timestamp).toLocaleDateString();
  }

  MC.UI = { h, append, clear, qs, qsa, chip, statCard, meter, panel, field, button, empty, toast, renderText, download, timeAgo };
})(typeof window !== "undefined" ? window : globalThis);
