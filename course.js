(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const randInt = (min, max) =>
    Math.floor(Math.random() * (max - min + 1)) + min;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  /* ------------------------------------------------------------------ */
  /* Theme                                                              */
  /* ------------------------------------------------------------------ */

  const root = document.documentElement;
  const themeToggle = $("#theme-toggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  function storedTheme() {
    try {
      return localStorage.getItem("mathcourse-theme");
    } catch {
      return null;
    }
  }

  const savedTheme = storedTheme();
  root.dataset.theme =
    savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : systemDark.matches
        ? "dark"
        : "light";

  function syncThemeButton() {
    if (!themeToggle) return;
    const dark = root.dataset.theme === "dark";
    const label = dark ? "Switch to light mode" : "Switch to dark mode";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
    if (themeMeta) {
      themeMeta.setAttribute("content", dark ? "#0e1013" : "#faf9f6");
    }
  }

  syncThemeButton();

  themeToggle?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("mathcourse-theme", next);
    } catch {
      /* theme still applies for this visit */
    }
    syncThemeButton();
  });

  /* ------------------------------------------------------------------ */
  /* Header, toast, back to top                                         */
  /* ------------------------------------------------------------------ */

  const header = $("#site-header");
  const backToTop = $("#back-to-top");
  const toast = $("#toast");
  let toastTimer = null;

  function onScroll() {
    const y = window.scrollY;
    header?.classList.toggle("is-scrolled", y > 8);
    if (backToTop) backToTop.hidden = y < 640;
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  backToTop?.addEventListener("click", () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  /* ------------------------------------------------------------------ */
  /* Progress                                                           */
  /* ------------------------------------------------------------------ */

  const courseTitle =
    document.body.dataset.courseTitle || "Counting & Number Sense";
  const PROGRESS_KEY =
    document.body.dataset.progressKey || "mathcourse-counting-progress-v1";
  const moduleEls = $$(".lesson-module[data-module]");
  const moduleTotal = moduleEls.length;
  const completeButtons = $$("[data-complete]");
  const progressFill = $(".progress-ring .ring-fill");
  const progressText = $(".progress-text");
  const progressLabel = $("#progress-label");
  const ringLength = 69.12;

  let completed = new Set();

  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "[]");
    if (Array.isArray(raw)) {
      completed = new Set(
        raw.map(Number).filter((n) => Number.isInteger(n) && n > 0)
      );
    }
  } catch {
    completed = new Set();
  }

  function persistProgress() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify([...completed]));
    } catch {
      /* storage unavailable */
    }
  }

  function updateProgress() {
    const count = [...completed].filter((n) => n <= moduleTotal).length;

    completeButtons.forEach((button) => {
      const id = Number(button.dataset.complete);
      const done = completed.has(id);
      button.classList.toggle("is-complete", done);
      button.setAttribute("aria-pressed", String(done));
      const label = $(".complete-label", button);
      if (label) label.textContent = done ? "Completed" : "Mark complete";
      const module = $(`#module-${id}`);
      module?.classList.toggle("is-complete", done);
      const nav = $(`#nav-module-${id}`);
      nav?.classList.toggle("is-complete", done);
      const mapRow = $(`[data-map-module="${id}"]`);
      mapRow?.classList.toggle("is-complete", done);
    });

    if (progressFill) {
      progressFill.style.strokeDashoffset = String(
        ringLength * (1 - count / moduleTotal)
      );
    }
    if (progressText) progressText.textContent = `${count} / ${moduleTotal}`;
    if (progressLabel) {
      progressLabel.textContent = `${count} of ${moduleTotal} modules complete`;
    }
  }

  completeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const id = Number(button.dataset.complete);
      if (completed.has(id)) {
        completed.delete(id);
        showToast(`Module ${id} marked incomplete.`);
      } else {
        completed.add(id);
        showToast(`Module ${id} complete — nice work.`);
      }
      persistProgress();
      updateProgress();
    });
  });

  updateProgress();

  /* ------------------------------------------------------------------ */
  /* Single-module router                                               */
  /* ------------------------------------------------------------------ */

  const overviewView = $("#overview");
  const readerShell = $("#reader-shell");
  const finalView = $("#final-challenge");
  const referenceView = $("#reference");
  const navLinks = new Map(
    $$(".module-nav a").map((link) => [link.getAttribute("href"), link])
  );
  const baseTitle = `${courseTitle} — Interactive Course | MathCourse`;

  function parseRoute() {
    const hash = (window.location.hash || "").replace(/^#/, "");
    const moduleMatch = /^module-([1-9])$/.exec(hash);
    if (moduleMatch) return { view: "module", id: Number(moduleMatch[1]) };
    if (hash === "final-challenge" || hash === "final-quiz") {
      return { view: "final" };
    }
    if (hash === "reference" || hash === "glossary" || hash === "research") {
      return { view: "reference" };
    }
    return { view: "overview" };
  }

  let hasRouted = false;

  function showView(route) {
    const activeModule =
      route.view === "module" ? $(`#module-${route.id}`) : null;

    if (overviewView) overviewView.hidden = route.view !== "overview";
    if (readerShell) {
      readerShell.hidden =
        route.view === "overview" || route.view === "reference";
    }
    if (referenceView) referenceView.hidden = route.view !== "reference";
    if (finalView) finalView.hidden = route.view !== "final";

    moduleEls.forEach((module) => {
      module.hidden = module !== activeModule;
    });

    navLinks.forEach((link, href) => {
      const isActive =
        route.view === "module" && href === `#module-${route.id}`;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    let focusTarget = null;

    if (route.view === "module") {
      document.title = `${$(".lesson-title", activeModule)?.textContent} — ${courseTitle} | MathCourse`;
      navLinks
        .get(`#module-${route.id}`)
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
      focusTarget = activeModule?.querySelector(".lesson-title");
    } else {
      document.title = baseTitle;
      if (route.view === "overview") focusTarget = $(".overview-title");
      if (route.view === "final") focusTarget = $("#final-title");
      if (route.view === "reference") focusTarget = $(".reference-header h1");
    }

    if (hasRouted && focusTarget) {
      focusTarget.focus({ preventScroll: true });
    }
    hasRouted = true;

    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function navigate(hash) {
    if (window.location.hash === hash) {
      showView(parseRoute());
    } else {
      window.location.hash = hash;
    }
  }

  window.addEventListener("hashchange", () => showView(parseRoute()));
  showView(parseRoute());

  $("#resume-btn")?.addEventListener("click", () => {
    const next = moduleEls.find(
      (module) => !completed.has(Number(module.dataset.module))
    );
    navigate(next ? `#${next.id}` : "#final-challenge");
    if (next) {
      showToast(`Resuming with module ${next.dataset.module}.`);
    } else {
      showToast("All modules complete — the final challenge is ready.");
    }
  });

  $$("a[href^='#']").forEach((link) => {
    link.addEventListener("click", (event) => {
      const hash = link.getAttribute("href");
      if (!hash || hash === "#" || hash === "#course-main") return;
      event.preventDefault();
      navigate(hash);
    });
  });

  /* Keep the focused headings programmatically focusable. */
  $$(".lesson-title, #final-title").forEach((heading) =>
    heading.setAttribute("tabindex", "-1")
  );

  /* ------------------------------------------------------------------ */
  /* Quiz engine                                                        */
  /* ------------------------------------------------------------------ */

  function initQuizzes() {
    $$(".quiz-item").forEach((item) => {
      const options = $$(".option-btn", item);
      const feedback = $(".check-feedback", item);

      options.forEach((option) => {
        option.addEventListener("click", () => {
          if (item.dataset.solved === "true") return;

          if (option.dataset.correct === "true") {
            option.classList.add("correct");
            item.dataset.solved = "true";
            options.forEach((button) => {
              button.disabled = true;
            });
            if (feedback) {
              feedback.textContent =
                option.dataset.explain ||
                item.dataset.explain ||
                "Correct — that is the key idea.";
              feedback.className = "check-feedback is-good";
            }
            updateFinalScore();
          } else {
            option.classList.add("wrong");
            if (feedback) {
              feedback.textContent =
                option.dataset.hint ||
                item.dataset.hint ||
                "Not quite — look again and try another answer.";
              feedback.className = "check-feedback is-bad";
            }
          }
        });
      });
    });
  }

  const finalQuiz = $("#final-quiz");
  const finalScore = $("#final-score");
  const finalMessage = $("#final-message");

  function updateFinalScore() {
    if (!finalQuiz) return;
    const items = $$(".quiz-item", finalQuiz);
    const solved = items.filter((item) => item.dataset.solved === "true").length;
    if (finalScore) finalScore.textContent = `${solved} / ${items.length}`;
    if (!finalMessage) return;

    if (solved === items.length) {
      finalMessage.textContent =
        finalView?.dataset.success ||
        "Course master! You can explain the big ideas and use them with confidence.";
    } else if (solved >= 4) {
      finalMessage.textContent =
        "Strong work. Revisit any module where the idea still feels fuzzy, then try again.";
    } else if (solved >= 2) {
      finalMessage.textContent =
        "A good start. The explanations under each answer are your next mini-lesson.";
    } else {
      finalMessage.textContent =
        "Keep exploring. Work through the modules and come back — this challenge is meant to be retried.";
    }
  }

  $("#final-reset")?.addEventListener("click", () => {
    $$(".quiz-item", finalQuiz).forEach((item) => {
      delete item.dataset.solved;
      $$(".option-btn", item).forEach((option) => {
        option.classList.remove("correct", "wrong");
        option.disabled = false;
      });
      const feedback = $(".check-feedback", item);
      if (feedback) {
        feedback.textContent = "";
        feedback.className = "check-feedback";
      }
    });
    updateFinalScore();
    showToast("Challenge reset. Try again when ready.");
  });

  initQuizzes();
  updateFinalScore();

  /* ------------------------------------------------------------------ */
  /* 1. Counting lab                                                    */
  /* ------------------------------------------------------------------ */

  const countStage = $("#count-stage");
  const countValue = $("#count-value");
  const countMessage = $("#count-message");
  const countReset = $("#count-reset");
  let countTotal = 0;
  let counted = new Set();

  function renderCountingLab() {
    if (!countStage) return;
    countTotal = randInt(6, 12);
    counted = new Set();
    countStage.replaceChildren();

    for (let i = 0; i < countTotal; i += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "count-object";
      button.textContent = "✦";
      button.setAttribute("aria-label", `Firefly ${i + 1}`);
      button.setAttribute("aria-pressed", "false");
      button.dataset.index = String(i);
      countStage.append(button);
    }

    countValue.textContent = "0";
    countMessage.textContent =
      "Tap each firefly once. Count in any order — the total should stay the same.";
    countMessage.className = "feedback";
  }

  countStage?.addEventListener("click", (event) => {
    const button = event.target.closest(".count-object");
    if (!button) return;
    const index = Number(button.dataset.index);

    if (counted.has(index)) {
      counted.delete(index);
      button.classList.remove("counted");
      button.setAttribute("aria-pressed", "false");
    } else {
      counted.add(index);
      button.classList.add("counted");
      button.setAttribute("aria-pressed", "true");
    }

    countValue.textContent = String(counted.size);

    if (counted.size === countTotal) {
      countMessage.textContent = `You counted ${countTotal} fireflies. The last number you said is ${countTotal} — that is the cardinal number of the whole set.`;
      countMessage.className = "feedback is-good";
    } else if (counted.size === 0) {
      countMessage.textContent =
        "Tap each firefly once. Count in any order — the total should stay the same.";
      countMessage.className = "feedback";
    } else {
      countMessage.textContent = `${counted.size} counted, ${
        countTotal - counted.size
      } still to go. Tap a counted firefly to undo it.`;
      countMessage.className = "feedback";
    }
  });

  countReset?.addEventListener("click", renderCountingLab);
  renderCountingLab();

  /* ------------------------------------------------------------------ */
  /* 2. Subitizing                                                      */
  /* ------------------------------------------------------------------ */

  const subitizeStage = $("#subitize-stage");
  const subitizePrompt = $("#subitize-prompt");
  const subitizeOptions = $("#subitize-options");
  const subitizeFeedback = $("#subitize-feedback");
  const subitizeFlash = $("#subitize-flash");
  const subitizeAgain = $("#subitize-again");
  const subitizeNext = $("#subitize-next");
  const subitizeScore = $("#subitize-score");
  const subitizeCells = subitizeStage
    ? $$(".tenframe-cell", subitizeStage)
    : [];
  let subitizeCurrent = 0;
  let subitizeSplit = 0;
  let subitizeScoreValue = 0;
  let subitizeLocked = true;
  let subitizeTimer = null;

  function paintSubitizePattern(number) {
    subitizeSplit = number <= 5 ? number : number === 6 ? 3 : 5;
    subitizeCells.forEach((cell, index) => {
      cell.classList.toggle("filled", index < number);
      cell.classList.toggle(
        "part-b",
        index >= subitizeSplit && index < number
      );
    });
  }

  function hideSubitizePattern() {
    subitizeStage?.classList.add("is-hidden");
  }

  function showSubitizePattern() {
    subitizeStage?.classList.remove("is-hidden");
  }

  function setSubitizeOptions(enabled) {
    $$("button", subitizeOptions).forEach((button) => {
      button.disabled = !enabled;
    });
  }

  function newSubitizeRound() {
    window.clearTimeout(subitizeTimer);
    subitizeCurrent = randInt(3, 10);
    subitizeLocked = true;
    paintSubitizePattern(subitizeCurrent);
    hideSubitizePattern();
    subitizePrompt.textContent =
      "Press “Flash pattern”, look quickly, then choose how many dots you saw.";
    subitizeFeedback.textContent = "";
    subitizeFeedback.className = "feedback";
    setSubitizeOptions(false);
    if (subitizeFlash) subitizeFlash.disabled = false;
    if (subitizeAgain) subitizeAgain.disabled = true;
    if (subitizeNext) subitizeNext.disabled = true;
  }

  function flashSubitize(duration = 1150) {
    window.clearTimeout(subitizeTimer);
    showSubitizePattern();
    subitizePrompt.textContent = "Look…";
    if (subitizeFlash) subitizeFlash.disabled = true;
    if (subitizeAgain) subitizeAgain.disabled = true;
    subitizeTimer = window.setTimeout(() => {
      hideSubitizePattern();
      subitizeLocked = false;
      setSubitizeOptions(true);
      subitizePrompt.textContent = "How many dots did you see?";
      if (subitizeAgain) subitizeAgain.disabled = false;
    }, duration);
  }

  if (subitizeOptions) {
    for (let n = 1; n <= 10; n += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "num-btn";
      button.textContent = String(n);
      button.dataset.value = String(n);
      button.disabled = true;
      subitizeOptions.append(button);
    }
  }

  subitizeFlash?.addEventListener("click", () => flashSubitize());
  subitizeAgain?.addEventListener("click", () => flashSubitize(900));

  subitizeOptions?.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || subitizeLocked) return;

    subitizeLocked = true;
    const answer = Number(button.dataset.value);
    showSubitizePattern();
    setSubitizeOptions(false);

    if (answer === subitizeCurrent) {
      subitizeScoreValue += 1;
      button.classList.add("correct");
      subitizeFeedback.textContent =
        subitizeSplit < subitizeCurrent
          ? `Yes — ${subitizeCurrent}. You may have seen ${subitizeSplit} and ${
              subitizeCurrent - subitizeSplit
            } and combined them.`
          : `Yes — ${subitizeCurrent}. You recognized the group without counting.`;
      subitizeFeedback.className = "feedback is-good";
    } else {
      button.classList.add("wrong");
      subitizeFeedback.textContent = `It was ${subitizeCurrent}. ${
        subitizeSplit < subitizeCurrent
          ? `Look for ${subitizeSplit} and ${
              subitizeCurrent - subitizeSplit
            } inside the pattern.`
          : "Look at the whole group again."
      }`;
      subitizeFeedback.className = "feedback is-bad";
    }

    if (subitizeScore) {
      subitizeScore.textContent = `${subitizeScoreValue} correct`;
    }
    if (subitizeNext) subitizeNext.disabled = false;
  });

  subitizeNext?.addEventListener("click", newSubitizeRound);
  if (subitizeStage) newSubitizeRound();

  /* ------------------------------------------------------------------ */
  /* 3. Compare                                                         */
  /* ------------------------------------------------------------------ */

  const compareLeft = $("#compare-left");
  const compareRight = $("#compare-right");
  const compareSymbol = $("#compare-symbol");
  const compareOptions = $("#compare-options");
  const compareFeedback = $("#compare-feedback");
  const compareNext = $("#compare-next");
  const compareScore = $("#compare-score");
  let compareLeftCount = 0;
  let compareRightCount = 0;
  let compareScoreValue = 0;
  let compareLocked = false;

  function relationOf(left, right) {
    if (left < right) return "<";
    if (left > right) return ">";
    return "=";
  }

  function renderCompareGroup(el, count, label) {
    if (!el) return;
    el.replaceChildren();
    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement("span");
      dot.className = "compare-counter";
      dot.setAttribute("aria-hidden", "true");
      el.append(dot);
    }
    el.setAttribute("aria-label", `${label}: ${count} counters`);
  }

  function newCompareRound() {
    compareLocked = false;
    compareLeftCount = randInt(3, 12);
    compareRightCount =
      Math.random() < 0.18 ? compareLeftCount : randInt(3, 12);
    renderCompareGroup(compareLeft, compareLeftCount, "Left group");
    renderCompareGroup(compareRight, compareRightCount, "Right group");
    if (compareSymbol) {
      compareSymbol.textContent = "?";
      compareSymbol.classList.remove("is-set");
    }
    if (compareFeedback) {
      compareFeedback.textContent =
        "Count or subitize each group, then choose the correct comparison.";
      compareFeedback.className = "feedback";
    }
    $$("button", compareOptions).forEach((button) => {
      button.disabled = false;
      button.classList.remove("correct", "wrong");
    });
    if (compareNext) compareNext.disabled = true;
  }

  compareOptions?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-compare]");
    if (!button || compareLocked) return;

    const choice = button.dataset.compare;
    const answer = relationOf(compareLeftCount, compareRightCount);

    if (choice === answer) {
      compareLocked = true;
      button.classList.add("correct");
      if (compareSymbol) {
        compareSymbol.textContent = answer;
        compareSymbol.classList.add("is-set");
      }
      compareScoreValue += 1;
      if (compareScore) {
        compareScore.textContent = `${compareScoreValue} correct`;
      }
      compareFeedback.textContent = `${compareLeftCount} ${answer} ${compareRightCount}. The symbol opens toward the greater number.`;
      compareFeedback.className = "feedback is-good";
      $$("button", compareOptions).forEach((btn) => {
        btn.disabled = true;
      });
      if (compareNext) compareNext.disabled = false;
    } else {
      button.classList.add("wrong");
      compareFeedback.textContent = `Count again: the left group has ${compareLeftCount} and the right group has ${compareRightCount}. Which is greater?`;
      compareFeedback.className = "feedback is-bad";
    }
  });

  compareNext?.addEventListener("click", newCompareRound);
  if (compareLeft) newCompareRound();

  /* ------------------------------------------------------------------ */
  /* 4. Place value builder                                             */
  /* ------------------------------------------------------------------ */

  const placeTarget = $("#place-target-value");
  const placeBlocks = $("#place-blocks");
  const placeEquation = $("#place-equation");
  const placeFeedback = $("#place-feedback");
  const placeCheck = $("#place-check");
  const placeNew = $("#place-new");
  const tradeOnes = $("#trade-ones");
  const tradeTens = $("#trade-tens");
  const placeLab = $("#place-lab");
  const placeState = { h: 0, t: 0, o: 0 };
  let placeTargetValue = 243;
  let placeLocked = false;

  function placeTotal() {
    return placeState.h * 100 + placeState.t * 10 + placeState.o;
  }

  function renderPlace() {
    if (!placeBlocks) return;
    placeBlocks.replaceChildren();

    const groups = [
      { key: "h", count: placeState.h, className: "block-hundred", label: "hundreds" },
      { key: "t", count: placeState.t, className: "block-ten", label: "tens" },
      { key: "o", count: placeState.o, className: "block-one", label: "ones" },
    ];

    groups.forEach((group) => {
      if (group.count === 0) return;
      const wrapper = document.createElement("div");
      wrapper.className = "place-group";
      wrapper.setAttribute(
        "aria-label",
        `${group.count} ${group.label}`
      );
      for (let i = 0; i < group.count; i += 1) {
        const block = document.createElement("span");
        block.className = group.className;
        block.setAttribute("aria-hidden", "true");
        wrapper.append(block);
      }
      placeBlocks.append(wrapper);
    });

    if (placeBlocks.childElementCount === 0) {
      const empty = document.createElement("p");
      empty.className = "place-empty";
      empty.textContent = "Add blocks to build the target number.";
      placeBlocks.append(empty);
    }

    const total = placeTotal();
    if (placeEquation) {
      placeEquation.innerHTML = `<strong>${placeState.h}</strong> hundreds + <strong>${placeState.t}</strong> tens + <strong>${placeState.o}</strong> ones = <strong>${total}</strong><br>${placeState.h * 100} + ${placeState.t * 10} + ${placeState.o} = ${total}`;
    }

    if (tradeOnes) tradeOnes.disabled = placeState.o < 10;
    if (tradeTens) {
      tradeTens.disabled = placeState.t < 10 || placeState.h >= 9;
    }
  }

  function newPlaceRound() {
    placeTargetValue = randInt(120, 986);
    placeState.h = 0;
    placeState.t = 0;
    placeState.o = 0;
    placeLocked = false;
    if (placeTarget) placeTarget.textContent = String(placeTargetValue);
    if (placeFeedback) {
      placeFeedback.textContent =
        "Build the target with the fewest blocks. Trade ten of a smaller unit for one of the next unit.";
      placeFeedback.className = "feedback";
    }
    renderPlace();
  }

  placeLab?.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-place-add]");
    const subButton = event.target.closest("[data-place-sub]");
    if (placeLocked) return;

    if (addButton) {
      const unit = addButton.dataset.placeAdd;
      if (unit === "h" && placeState.h < 9) placeState.h += 1;
      if (unit === "t" && placeState.t < 19) placeState.t += 1;
      if (unit === "o" && placeState.o < 19) placeState.o += 1;
    }

    if (subButton) {
      const unit = subButton.dataset.placeSub;
      if (unit === "h" && placeState.h > 0) placeState.h -= 1;
      if (unit === "t" && placeState.t > 0) placeState.t -= 1;
      if (unit === "o" && placeState.o > 0) placeState.o -= 1;
    }

    if (addButton || subButton) {
      if (placeFeedback) {
        placeFeedback.textContent = "";
        placeFeedback.className = "feedback";
      }
      renderPlace();
    }
  });

  tradeOnes?.addEventListener("click", () => {
    if (placeState.o < 10) return;
    placeState.o -= 10;
    placeState.t += 1;
    if (placeFeedback) {
      placeFeedback.textContent =
        "Ten ones traded for one ten. The value did not change.";
      placeFeedback.className = "feedback is-info";
    }
    renderPlace();
  });

  tradeTens?.addEventListener("click", () => {
    if (placeState.t < 10 || placeState.h >= 9) return;
    placeState.t -= 10;
    placeState.h += 1;
    if (placeFeedback) {
      placeFeedback.textContent =
        "Ten tens traded for one hundred. The value did not change.";
      placeFeedback.className = "feedback is-info";
    }
    renderPlace();
  });

  placeCheck?.addEventListener("click", () => {
    const total = placeTotal();
    if (total !== placeTargetValue) {
      const difference = Math.abs(placeTargetValue - total);
      placeFeedback.textContent =
        total < placeTargetValue
          ? `Not yet — add ${difference} more. You have ${total}.`
          : `Too many by ${difference}. You have ${total}; the target is ${placeTargetValue}.`;
      placeFeedback.className = "feedback is-bad";
      return;
    }

    if (placeState.t >= 10 || placeState.o >= 10) {
      placeFeedback.textContent =
        "The value is right, but you can use fewer blocks. Trade ten ones for a ten, or ten tens for a hundred.";
      placeFeedback.className = "feedback is-info";
      return;
    }

    placeLocked = true;
    placeFeedback.textContent = `Exactly ${placeTargetValue}. You used ${placeState.h} hundreds, ${placeState.t} tens, and ${placeState.o} ones — the fewest base-ten blocks.`;
    placeFeedback.className = "feedback is-good";
    showToast(`Place value target ${placeTargetValue} built.`);
  });

  placeNew?.addEventListener("click", newPlaceRound);
  if (placeLab) newPlaceRound();

  /* ------------------------------------------------------------------ */
  /* 5. Number line                                                     */
  /* ------------------------------------------------------------------ */

  const lineLab = $("#line-lab");
  const lineTrack = $("#line-track");
  const lineInput = $("#line-input");
  const lineBubble = $("#line-bubble");
  const lineTarget = $("#line-target-value");
  const lineCheck = $("#line-check");
  const lineNew = $("#line-new");
  const lineFeedback = $("#line-feedback");
  const benchmarks = [0, 25, 50, 75, 100];
  let lineTargetValue = 37;
  let lineLocked = false;

  function updateLinePosition() {
    if (!lineInput || !lineTrack) return;
    const value = Number(lineInput.value);
    lineTrack.style.setProperty("--pos", `${value}%`);
    if (lineBubble) lineBubble.textContent = String(value);
    if (lineInput) {
      lineInput.setAttribute("aria-valuetext", String(value));
    }
  }

  function newLineRound() {
    lineTargetValue = shuffle([12, 18, 23, 31, 37, 42, 56, 63, 71, 82, 91, 96])[0];
    lineLocked = false;
    if (lineInput) {
      lineInput.value = "50";
      lineInput.disabled = false;
    }
    if (lineTarget) lineTarget.textContent = String(lineTargetValue);
    if (lineFeedback) {
      lineFeedback.textContent =
        "Drag the marker, or use the arrow keys. Use the benchmark ticks to help.";
      lineFeedback.className = "feedback";
    }
    if (lineCheck) lineCheck.disabled = false;
    updateLinePosition();
  }

  lineInput?.addEventListener("input", updateLinePosition);

  lineCheck?.addEventListener("click", () => {
    if (!lineInput || lineLocked) return;
    const value = Number(lineInput.value);
    const difference = Math.abs(value - lineTargetValue);

    if (difference <= 2) {
      lineLocked = true;
      lineFeedback.textContent = `Yes — ${lineTargetValue} is in the right place. It sits between ${
        benchmarks.filter((b) => b < lineTargetValue).pop()
      } and ${benchmarks.find((b) => b > lineTargetValue)}.`;
      lineFeedback.className = "feedback is-good";
      lineInput.disabled = true;
      if (lineCheck) lineCheck.disabled = true;
      showToast(`Number line target ${lineTargetValue} found.`);
    } else {
      const lower = benchmarks.filter((b) => b < lineTargetValue).pop();
      const upper = benchmarks.find((b) => b > lineTargetValue);
      const direction = value < lineTargetValue ? "right" : "left";
      lineFeedback.textContent = `Move ${direction}. ${lineTargetValue} is between ${lower} and ${upper}, about ${
        lineTargetValue - lower
      } past ${lower}. You are at ${value}.`;
      lineFeedback.className = "feedback is-bad";
    }
  });

  lineNew?.addEventListener("click", newLineRound);
  if (lineTrack) newLineRound();

  /* ------------------------------------------------------------------ */
  /* 6. Number bonds / ten-frame                                        */
  /* ------------------------------------------------------------------ */

  const bondFrame = $("#bond-frame");
  const bondPrompt = $("#bond-prompt");
  const bondOptions = $("#bond-options");
  const bondFeedback = $("#bond-feedback");
  const bondNext = $("#bond-next");
  const bondReset = $("#bond-reset");
  const bondScore = $("#bond-score");
  const bondWhole = $("#bond-whole");
  const bondPartA = $("#bond-part-a");
  const bondPartB = $("#bond-part-b");
  const bondCells = bondFrame ? $$(".bond-frame-cell", bondFrame) : [];
  let bondTargetPart = 6;
  let bondFilled = 0;
  let bondPhase = "fill";
  let bondScoreValue = 0;
  let bondLocked = false;

  function renderBond() {
    if (bondWhole) bondWhole.textContent = "10";
    if (bondPartA) bondPartA.textContent = String(bondFilled);
    if (bondPartB) {
      bondPartB.textContent = bondPhase === "done" ? String(10 - bondFilled) : "?";
      bondPartB.classList.toggle("is-unknown", bondPhase !== "done");
    }

    bondCells.forEach((cell, index) => {
      cell.classList.toggle("filled", index < bondFilled);
      cell.setAttribute("aria-pressed", String(index < bondFilled));
    });

    if (bondPrompt) {
      if (bondPhase === "fill") {
        const remaining = bondTargetPart - bondFilled;
        bondPrompt.textContent =
          remaining > 0
            ? `Tap ${remaining} more counter${remaining === 1 ? "" : "s"} to show ${bondTargetPart}.`
            : `You showed ${bondTargetPart}. Now find the missing part.`;
      } else if (bondPhase === "answer") {
        bondPrompt.textContent = `${bondFilled} are filled. How many more make 10?`;
      } else {
        bondPrompt.textContent = `${bondFilled} + ${10 - bondFilled} = 10. The whole is 10; the parts are ${bondFilled} and ${10 - bondFilled}.`;
      }
    }
  }

  function setBondOptions(enabled) {
    $$("button", bondOptions).forEach((button) => {
      button.disabled = !enabled;
    });
  }

  function renderBondOptions() {
    if (!bondOptions) return;
    bondOptions.replaceChildren();
    const correct = 10 - bondTargetPart;
    const choices = new Set([correct]);
    while (choices.size < 4) {
      choices.add(randInt(0, 10));
    }
    shuffle([...choices]).forEach((value) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "num-btn";
      button.textContent = String(value);
      button.dataset.bondAnswer = String(value);
      bondOptions.append(button);
    });
    setBondOptions(true);
  }

  function newBondRound() {
    bondTargetPart = randInt(2, 9);
    bondFilled = 0;
    bondPhase = "fill";
    bondLocked = false;
    bondOptions?.replaceChildren();
    if (bondFeedback) {
      bondFeedback.textContent = "";
      bondFeedback.className = "feedback";
    }
    if (bondNext) bondNext.disabled = true;
    renderBond();
  }

  function resetBondFrame() {
    bondFilled = 0;
    bondPhase = "fill";
    bondLocked = false;
    bondOptions?.replaceChildren();
    if (bondFeedback) {
      bondFeedback.textContent = "";
      bondFeedback.className = "feedback";
    }
    if (bondNext) bondNext.disabled = true;
    renderBond();
  }

  bondCells.forEach((cell) => {
    cell.addEventListener("click", () => {
      if (bondPhase !== "fill" || bondLocked) return;
      const index = Number(cell.dataset.index);
      if (index < bondFilled) {
        bondFilled = index;
      } else {
        bondFilled = Math.min(10, index + 1);
      }

      if (bondFilled === bondTargetPart) {
        bondPhase = "answer";
        renderBond();
        renderBondOptions();
      } else {
        renderBond();
      }
    });
  });

  bondOptions?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-bond-answer]");
    if (!button || bondPhase !== "answer" || bondLocked) return;

    const answer = Number(button.dataset.bondAnswer);
    const correct = 10 - bondTargetPart;

    if (answer === correct) {
      bondLocked = true;
      bondPhase = "done";
      button.classList.add("correct");
      setBondOptions(false);
      bondScoreValue += 1;
      if (bondScore) bondScore.textContent = `${bondScoreValue} correct`;
      bondFeedback.textContent = `${bondTargetPart} + ${correct} = 10. If you know one part, you can find the other.`;
      bondFeedback.className = "feedback is-good";
      renderBond();
      if (bondNext) bondNext.disabled = false;
    } else {
      button.classList.add("wrong");
      bondFeedback.textContent = `Count the empty cells. There are ${
        10 - bondTargetPart
      } empty, so the missing part is ${correct}.`;
      bondFeedback.className = "feedback is-bad";
    }
  });

  bondNext?.addEventListener("click", newBondRound);
  bondReset?.addEventListener("click", resetBondFrame);
  if (bondFrame) newBondRound();

  /* ------------------------------------------------------------------ */
  /* 7. Hundreds chart patterns                                         */
  /* ------------------------------------------------------------------ */

  const hundredsGrid = $("#hundreds-grid");
  const stepButtons = $$(".step-btn");
  const patternCaption = $("#pattern-caption");
  const patternQuestion = $("#pattern-question");
  const patternOptions = $("#pattern-options");
  const patternFeedback = $("#pattern-feedback");
  let patternStep = 2;
  let patternLocked = false;

  function buildHundredsChart() {
    if (!hundredsGrid) return;
    for (let n = 1; n <= 100; n += 1) {
      const cell = document.createElement("span");
      cell.className = "hundreds-cell";
      cell.textContent = String(n);
      cell.dataset.number = String(n);
      hundredsGrid.append(cell);
    }
  }

  const patternCopy = {
    1: "Counting by 1s visits every number in order. Each step is one more.",
    2: "Multiples of 2 are even. The ones digits repeat 2, 4, 6, 8, 0.",
    5: "Multiples of 5 end in 0 or 5. Every second multiple of 5 is also a multiple of 10.",
    10: "Multiples of 10 end in 0. The tens digit counts 1, 2, 3, … and the ones digit stays 0.",
  };

  function renderPatternQuestion() {
    if (!patternQuestion || !patternOptions) return;
    patternOptions.replaceChildren();
    patternFeedback.textContent = "";
    patternFeedback.className = "feedback";

    if (patternStep === 1) {
      patternQuestion.textContent =
        "Number talk: why does counting by 1s touch every number?";
      return;
    }

    const maxBase = Math.floor(90 / patternStep) * patternStep;
    const base = patternStep * randInt(2, Math.floor(maxBase / patternStep));
    const answer = base + patternStep;
    patternQuestion.textContent = `What comes next after ${base} when counting by ${patternStep}s?`;

    const choices = new Set([answer]);
    [answer - 1, answer + patternStep, answer - patternStep, answer + 1].forEach(
      (value) => {
        if (value > 0 && value <= 100 && choices.size < 4) choices.add(value);
      }
    );
    while (choices.size < 3) choices.add(randInt(1, 100));

    shuffle([...choices]).forEach((value) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "num-btn";
      button.textContent = String(value);
      button.dataset.patternAnswer = String(value);
      patternOptions.append(button);
    });

    patternLocked = false;
  }

  function setPatternStep(step) {
    patternStep = step;
    patternLocked = false;
    stepButtons.forEach((button) => {
      const active = Number(button.dataset.step) === step;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    $$(".hundreds-cell", hundredsGrid).forEach((cell) => {
      const n = Number(cell.dataset.number);
      const on = step === 1 || n % step === 0;
      cell.classList.toggle("highlight", on);
      cell.classList.toggle("alt", on && n % 10 === 0);
    });

    patternCaption.textContent = patternCopy[step];
    renderPatternQuestion();
  }

  patternOptions?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-pattern-answer]");
    if (!button || patternLocked) return;

    const baseMatch = patternQuestion.textContent.match(/after (\d+)/);
    const base = baseMatch ? Number(baseMatch[1]) : 0;
    const answer = base + patternStep;
    const choice = Number(button.dataset.patternAnswer);

    if (choice === answer) {
      patternLocked = true;
      button.classList.add("correct");
      patternFeedback.textContent = `Yes — ${answer}. Adding ${patternStep} each time is repeated addition.`;
      patternFeedback.className = "feedback is-good";
      $$("button", patternOptions).forEach((btn) => {
        btn.disabled = true;
      });
    } else {
      button.classList.add("wrong");
      patternFeedback.textContent = `Start at ${base} and add ${patternStep}. What is ${base} + ${patternStep}?`;
      patternFeedback.className = "feedback is-bad";
    }
  });

  stepButtons.forEach((button) => {
    button.addEventListener("click", () =>
      setPatternStep(Number(button.dataset.step))
    );
  });

  if (hundredsGrid) {
    buildHundredsChart();
    setPatternStep(2);
  }

  /* ------------------------------------------------------------------ */
  /* 8. Estimation jar                                                  */
  /* ------------------------------------------------------------------ */

  const estimateJar = $("#estimate-jar");
  const estimateInput = $("#estimate-input");
  const estimateCheck = $("#estimate-check");
  const estimateReveal = $("#estimate-reveal");
  const estimateNew = $("#estimate-new");
  const estimateFeedback = $("#estimate-feedback");
  const estimateAnswer = $("#estimate-answer");
  let estimateCount = 0;
  let estimateRevealed = false;

  function makeJar() {
    if (!estimateJar) return;
    estimateCount = randInt(34, 78);
    estimateRevealed = false;
    estimateJar.replaceChildren();
    estimateJar.classList.remove("is-revealed");

    for (let i = 0; i < estimateCount; i += 1) {
      const bead = document.createElement("span");
      bead.className = "jar-bead";
      bead.style.left = `${randInt(9, 127)}px`;
      bead.style.top = `${randInt(24, 160)}px`;
      bead.setAttribute("aria-hidden", "true");
      estimateJar.append(bead);
    }

    if (estimateAnswer) {
      estimateAnswer.hidden = true;
      estimateAnswer.textContent = "";
    }
    if (estimateInput) {
      estimateInput.value = "";
      estimateInput.disabled = false;
    }
    if (estimateCheck) estimateCheck.disabled = false;
    if (estimateReveal) estimateReveal.disabled = false;
    estimateFeedback.textContent =
      "Look at the jar. About how many beads are inside? A reasonable estimate is close, not exact.";
    estimateFeedback.className = "feedback";
  }

  function revealEstimate(message) {
    estimateRevealed = true;
    estimateJar?.classList.add("is-revealed");
    const tens = Math.floor(estimateCount / 10);
    const ones = estimateCount % 10;
    const grouping = `${tens} full group${tens === 1 ? "" : "s"} of ten${
      ones ? ` and ${ones} more` : ""
    }`;
    if (estimateAnswer) {
      estimateAnswer.hidden = false;
      estimateAnswer.textContent = `${estimateCount} beads — ${grouping}.`;
    }
    if (estimateInput) estimateInput.disabled = true;
    if (estimateCheck) estimateCheck.disabled = true;
    if (estimateReveal) estimateReveal.disabled = true;
    if (message) {
      estimateFeedback.textContent = message;
      estimateFeedback.className = "feedback is-good";
    }
  }

  estimateCheck?.addEventListener("click", () => {
    if (estimateRevealed) return;
    const value = Number(estimateInput.value);
    if (!Number.isFinite(value) || value <= 0) {
      estimateFeedback.textContent =
        "Type a whole-number estimate first — for example, 40.";
      estimateFeedback.className = "feedback is-bad";
      estimateInput.focus();
      return;
    }

    const difference = Math.abs(value - estimateCount);
    const tenPercent = Math.max(3, Math.round(estimateCount * 0.1));
    const quarter = Math.round(estimateCount * 0.25);

    if (difference <= tenPercent) {
      revealEstimate(
        `Excellent — ${value} is within 10% of ${estimateCount}. You used a strong benchmark.`
      );
    } else if (difference <= quarter) {
      revealEstimate(
        `Reasonable — ${value} is close to ${estimateCount}. Next time, group the beads into tens to refine it.`
      );
    } else {
      revealEstimate(
        `The jar holds ${estimateCount}. Your estimate of ${value} was ${
          value < estimateCount ? "too low" : "too high"
        } by ${difference}. Use a benchmark group of ten and compare.`
      );
      estimateFeedback.className = "feedback is-bad";
    }
  });

  estimateReveal?.addEventListener("click", () => {
    revealEstimate(
      `There are ${estimateCount} beads. Grouping by ten makes a large set easier to estimate and count.`
    );
  });

  estimateNew?.addEventListener("click", makeJar);
  if (estimateJar) makeJar();

  /* ------------------------------------------------------------------ */
  /* Image fallbacks                                                    */
  /* ------------------------------------------------------------------ */

  const upgradeToPng = (img) => {
    const png = img.dataset.png;
    if (!png || img.dataset.pngProbed) return;
    img.dataset.pngProbed = "true";

    const probe = new Image();
    probe.addEventListener("load", () => {
      if (probe.naturalWidth > 0) {
        img.src = png;
        img.dataset.imageUpgraded = "true";
      }
    });
    probe.src = png;
  };

  // Probe only when a figure is near the viewport, so generated PNGs keep the
  // page's lazy-loading behavior instead of all downloading up front.
  const pngObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              observer.unobserve(entry.target);
              upgradeToPng(entry.target);
            });
          },
          { rootMargin: "400px" }
        )
      : null;

  $$("img[data-png]").forEach((img) => {
    const svgSrc = img.getAttribute("src");

    const markMissing = () => {
      // A generated PNG that fails after the probe should never replace the
      // dependable SVG with a broken image.
      if (img.dataset.imageUpgraded === "true" && svgSrc) {
        delete img.dataset.imageUpgraded;
        img.src = svgSrc;
        return;
      }
      img.closest(".figure-media, .cover-frame")?.classList.add("media-missing");
    };

    // The SVG is the dependable base illustration. If it cannot load, there is
    // nothing left to show.
    img.addEventListener("error", markMissing);
    if (img.complete && img.naturalWidth === 0) markMissing();

    // If a generated PNG has been dropped in beside the SVG, upgrade to it
    // silently. A missing PNG is the normal state and leaves the SVG in place.
    if (pngObserver) pngObserver.observe(img);
    else upgradeToPng(img);
  });

  /* ------------------------------------------------------------------ */
  /* Misc                                                               */
  /* ------------------------------------------------------------------ */

  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
