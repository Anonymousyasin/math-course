/*
 * Study Hub controller: bootstraps the shared data layer and routes between
 * the workspace views (dashboard, practice, review, notebook, graph, library,
 * data).
 */
(function (global) {
  "use strict";

  const MC = global.MC;
  const Views = MC.Views;

  const state = {
    session: null,
    summary: null,
    workspace: null,
    selectedMode: "quick",
    selectedSubject: "",
    selectedDifficulty: "",
    mistakeCategory: null,
    showResolved: false,
    graphController: null,
    graphFocus: null,
    graph: null,
    notebook: null,
    library: null,
    confirmClear: false,
  };

  let graph = null;
  let app = null;

  function currentView() {
    const hash = (global.location.hash || "#dashboard").replace(/^#/, "");
    return Views[hash] ? hash : "dashboard";
  }

  function render(options = {}) {
    const view = currentView();
    if (view !== "graph" && state.graphController) {
      try {
        state.graphController.destroy();
      } catch {
        /* ignore */
      }
      state.graphController = null;
    }
    MC.UI.qsa("[data-view-link]").forEach((link) => {
      const active = link.dataset.viewLink === view;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    app.replaceChildren();
    Views[view].render(app, context);
    if (options.scroll !== false) {
      global.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function refresh() {
    render({ scroll: false });
  }

  function navigate(view) {
    if (global.location.hash === `#${view}`) {
      render({ scroll: false });
    } else {
      global.location.hash = view;
    }
  }

  const context = {
    state,
    navigate,
    refresh,
    startSession(options) {
      const session = MC.ProblemEngine.createSession(options);
      state.session = session;
      state.summary = null;
      state.workspace = null;
      MC.Storage.write("activeSession", MC.ProblemEngine.serializeSession(session));
      navigate("practice");
    },
    get graph() {
      return graph;
    },
    set graph(value) {
      graph = value;
    },
  };

  function initTheme() {
    const root = document.documentElement;
    const toggle = document.getElementById("theme-toggle");
    const meta = document.querySelector('meta[name="theme-color"]');
    const systemDark = global.matchMedia("(prefers-color-scheme: dark)");
    let stored = null;
    try {
      stored = localStorage.getItem("mathcourse-theme");
    } catch {
      stored = null;
    }
    root.dataset.theme =
      stored === "light" || stored === "dark"
        ? stored
        : systemDark.matches
          ? "dark"
          : "light";

    const sync = () => {
      const dark = root.dataset.theme === "dark";
      const label = dark ? "Switch to light mode" : "Switch to dark mode";
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("title", label);
      if (meta) meta.setAttribute("content", dark ? "#0e1013" : "#faf9f6");
    };
    sync();
    toggle.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("mathcourse-theme", root.dataset.theme);
      } catch {
        /* theme still applies for this visit */
      }
      sync();
    });
  }

  function init() {
    app = document.getElementById("app");
    MC.Storage.init();
    graph = MC.GraphModel.build();
    state.graph = graph;

    initTheme();

    global.addEventListener("hashchange", () => render());
    document.getElementById("year").textContent = new Date().getFullYear();

    const backToTop = document.getElementById("back-to-top");
    global.addEventListener(
      "scroll",
      () => {
        backToTop.hidden = global.scrollY < 640;
      },
      { passive: true }
    );
    backToTop.addEventListener("click", () => {
      global.scrollTo({ top: 0, behavior: "smooth" });
    });

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
