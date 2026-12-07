(() => {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Constants                                                          */
  /* ------------------------------------------------------------------ */

  const TOTAL_SUBJECTS = MATH_LEVELS.reduce(
    (sum, level) => sum + level.subjects.length,
    0
  );
  const TOTAL_STRANDS = new Set(
    MATH_LEVELS.flatMap((level) => level.subjects.map(([, strand]) => strand))
  ).size;

  const SHORT_NAMES = {
    "middle-school": "Middle School",
    "high-school": "High School",
    undergraduate: "Undergraduate",
    graduate: "Graduate",
    research: "Research",
  };

  const state = { query: "", level: "all" };

  /* ------------------------------------------------------------------ */
  /* Elements                                                            */
  /* ------------------------------------------------------------------ */

  const catalogEl = document.getElementById("catalog");
  const pillsEl = document.getElementById("level-pills");
  const resultsInfo = document.getElementById("results-info");
  const searchInput = document.getElementById("search");
  const emptyState = document.getElementById("empty-state");
  const clearBtn = document.getElementById("clear-filters");
  const toast = document.getElementById("toast");
  const themeToggle = document.getElementById("theme-toggle");
  const backToTop = document.getElementById("back-to-top");
  const header = document.getElementById("site-header");

  const sections = [];

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  function renderPills() {
    const defs = [
      { id: "all", label: "All levels", count: TOTAL_SUBJECTS },
      ...MATH_LEVELS.map((level) => ({
        id: level.id,
        label: SHORT_NAMES[level.id] || level.name,
        count: level.subjects.length,
      })),
    ];

    const fragment = document.createDocumentFragment();

    defs.forEach((def) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill";
      btn.dataset.level = def.id;
      btn.setAttribute("aria-pressed", "false");

      const label = document.createElement("span");
      label.textContent = def.label;

      const count = document.createElement("span");
      count.className = "pill-count";
      count.textContent = def.count;

      btn.append(label, count);
      btn.addEventListener("click", () => {
        state.level =
          state.level === def.id && def.id !== "all" ? "all" : def.id;
        applyFilters();
      });

      fragment.append(btn);
    });

    pillsEl.append(fragment);
  }

  const COURSES = {
    "Counting & Number Sense": {
      href: "courses/counting-and-number-sense.html",
      id: "counting-and-number-sense",
      modules: 9,
    },
    "Place Value": {
      href: "courses/place-value.html",
      id: "place-value",
      modules: 8,
    },
    "Addition & Subtraction": {
      href: "courses/addition-and-subtraction.html",
      id: "addition-and-subtraction",
      modules: 8,
    },
    "Multiplication & Division": {
      href: "courses/multiplication-and-division.html",
      id: "multiplication-and-division",
      modules: 8,
    },
  };

  function createSubjectCard(level, name, strand) {
    const course = COURSES[name];
    const isCourse = Boolean(course);
    const card = document.createElement(isCourse ? "a" : "button");
    if (isCourse) {
      card.href = course.href;
    } else {
      card.type = "button";
    }
    card.className = "subject-card";
    card.dataset.level = level.id;
    card.dataset.strand = strand;
    card.dataset.search =
      `${name} ${strand} ${level.name} ${level.range}`.toLowerCase();
    card.title = isCourse
      ? `Open the ${name} course`
      : `${name} — course page coming soon`;
    if (isCourse) card.dataset.course = course.id;

    const nameEl = document.createElement("span");
    nameEl.className = "subject-name";
    nameEl.textContent = name;

    const meta = document.createElement("span");
    meta.className = "subject-meta";

    const tag = document.createElement("span");
    tag.className = "subject-tag";
    tag.textContent = isCourse
      ? `${course.modules} modules · Start now`
      : strand;

    const arrow = document.createElement("span");
    arrow.className = "subject-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = isCourse ? "→" : "↗";

    meta.append(tag, arrow);
    card.append(nameEl, meta);

    if (isCourse) {
      card.classList.add("subject-card-course");
      card.setAttribute(
        "aria-label",
        `${name} — open the ${course.modules}-module interactive course`
      );
    } else {
      card.addEventListener("click", () => {
        showToast(`“${name}” — course content coming soon.`);
      });
    }

    return card;
  }

  function renderCatalog() {
    const fragment = document.createDocumentFragment();

    MATH_LEVELS.forEach((level, index) => {
      const section = document.createElement("section");
      section.className = `level-section level-${level.id}`;
      section.id = level.id;
      section.setAttribute("aria-labelledby", `${level.id}-title`);

      const head = document.createElement("header");
      head.className = "level-head";
      head.innerHTML = `
        <div class="level-heading">
          <span class="level-symbol" aria-hidden="true"></span>
          <div>
            <p class="level-kicker"></p>
            <h2 id="${level.id}-title"></h2>
            <p class="level-blurb"></p>
          </div>
        </div>
        <span class="level-count"></span>
      `;

      head.querySelector(".level-symbol").textContent = level.symbol;
      head.querySelector(".level-kicker").textContent =
        `${String(index + 1).padStart(2, "0")} · ${level.range}`;
      head.querySelector("h2").textContent = level.name;
      head.querySelector(".level-blurb").textContent = level.blurb;

      const countEl = head.querySelector(".level-count");
      const grid = document.createElement("div");
      grid.className = "subject-grid";

      const cards = level.subjects.map(([name, strand]) =>
        createSubjectCard(level, name, strand)
      );

      grid.append(...cards);
      section.append(head, grid);
      fragment.append(section);

      sections.push({
        el: section,
        level,
        cards,
        countEl,
        total: level.subjects.length,
      });
    });

    catalogEl.append(fragment);
  }

  /* ------------------------------------------------------------------ */
  /* Filtering                                                           */
  /* ------------------------------------------------------------------ */

  function syncPills() {
    pillsEl.querySelectorAll(".pill").forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.level === state.level)
      );
    });
  }

  function applyFilters() {
    const query = state.query.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const filtering = tokens.length > 0 || state.level !== "all";
    let visibleTotal = 0;

    sections.forEach((section) => {
      const levelMatch =
        state.level === "all" || section.level.id === state.level;
      let visible = 0;

      section.cards.forEach((card) => {
        const matches =
          levelMatch &&
          tokens.every((token) => (card.dataset.search || "").includes(token));
        card.hidden = !matches;
        if (matches) visible += 1;
      });

      section.el.hidden = visible === 0;
      section.countEl.textContent = filtering
        ? `${visible} / ${section.total}`
        : `${section.total} ${section.total === 1 ? "subject" : "subjects"}`;

      visibleTotal += visible;
    });

    emptyState.hidden = visibleTotal !== 0;

    resultsInfo.textContent = "";

    if (!filtering) {
      const strong = document.createElement("strong");
      strong.textContent = String(TOTAL_SUBJECTS);
      resultsInfo.append(
        strong,
        ` subjects · ${MATH_LEVELS.length} levels · ${TOTAL_STRANDS} topic strands`
      );
    } else {
      const strong = document.createElement("strong");
      strong.textContent = String(visibleTotal);
      const suffix = visibleTotal === 1 ? " subject" : " subjects";
      const levelName =
        state.level === "all"
          ? "all levels"
          : MATH_LEVELS.find((level) => level.id === state.level)?.name ||
            state.level;
      resultsInfo.append(
        strong,
        `${suffix} found${
          query ? ` for “${state.query.trim()}”` : ""
        } · ${levelName}`
      );
    }

    syncPills();
  }

  function clearAll() {
    state.query = "";
    state.level = "all";
    searchInput.value = "";
    applyFilters();
  }

  /* ------------------------------------------------------------------ */
  /* Toast                                                               */
  /* ------------------------------------------------------------------ */

  let toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  /* ------------------------------------------------------------------ */
  /* Theme                                                               */
  /* ------------------------------------------------------------------ */

  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  function getStoredTheme() {
    try {
      return localStorage.getItem("mathcourse-theme");
    } catch {
      return null;
    }
  }

  const storedTheme = getStoredTheme();
  root.dataset.theme =
    storedTheme === "light" || storedTheme === "dark"
      ? storedTheme
      : systemDark.matches
        ? "dark"
        : "light";

  function syncThemeButton() {
    const dark = root.dataset.theme === "dark";
    const label = dark ? "Switch to light mode" : "Switch to dark mode";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
    if (themeMeta) {
      themeMeta.setAttribute("content", dark ? "#0e1013" : "#faf9f6");
    }
  }

  syncThemeButton();

  themeToggle.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("mathcourse-theme", next);
    } catch {
      /* storage unavailable — theme still applies for this visit */
    }
    syncThemeButton();
  });

  /* ------------------------------------------------------------------ */
  /* Scroll behaviour                                                    */
  /* ------------------------------------------------------------------ */

  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 8);
    backToTop.hidden = y < 640;
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  backToTop.addEventListener("click", () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  /* ------------------------------------------------------------------ */
  /* Search & keyboard                                                   */
  /* ------------------------------------------------------------------ */

  searchInput.addEventListener("input", (event) => {
    state.query = event.target.value;
    applyFilters();
  });

  // Safari's native clear button fires a separate "search" event.
  searchInput.addEventListener("search", (event) => {
    state.query = event.target.value;
    applyFilters();
  });

  clearBtn.addEventListener("click", () => {
    clearAll();
    searchInput.focus();
  });

  function isEditable(el) {
    return (
      el instanceof HTMLElement &&
      (el.matches("input, textarea, select") || el.isContentEditable)
    );
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !isEditable(event.target)) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }

    if (event.key === "Escape" && document.activeElement === searchInput) {
      if (searchInput.value) {
        searchInput.value = "";
        state.query = "";
        applyFilters();
      } else {
        searchInput.blur();
      }
    }
  });

  document
    .querySelectorAll('.main-nav a, .footer-nav a[href^="#"]')
    .forEach((link) => {
      link.addEventListener("click", () => {
        if (state.query || state.level !== "all") clearAll();
      });
    });

  /* ------------------------------------------------------------------ */
  /* Static values                                                       */
  /* ------------------------------------------------------------------ */

  document.getElementById("hero-count").textContent = TOTAL_SUBJECTS;
  document.getElementById("stat-subjects").textContent = TOTAL_SUBJECTS;
  document.getElementById("stat-topics").textContent = TOTAL_STRANDS;
  document.getElementById("year").textContent = new Date().getFullYear();

  const compactSearch = window.matchMedia("(max-width: 600px)");

  function syncSearchPlaceholder() {
    searchInput.placeholder = compactSearch.matches
      ? `Search ${TOTAL_SUBJECTS} subjects`
      : `Search ${TOTAL_SUBJECTS} subjects — try “topology” or “fractions”`;
  }

  syncSearchPlaceholder();
  compactSearch.addEventListener?.("change", syncSearchPlaceholder);

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */

  renderPills();
  renderCatalog();
  applyFilters();
})();
