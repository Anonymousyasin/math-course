(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const randInt = (min, max) =>
    Math.floor(Math.random() * (max - min + 1)) + min;
  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  /* ------------------------------------------------------------------ */
  /* Equal groups                                                       */
  /* ------------------------------------------------------------------ */

  const equalTarget = $("#equal-target");
  const equalStage = $("#equal-stage");
  const equalEquation = $("#equal-equation");
  const equalFeedback = $("#equal-feedback");
  const equalCheck = $("#equal-check");
  const equalNew = $("#equal-new");
  const equalLab = $("#equal-groups-lab");
  const equalState = { groups: 1, size: 1 };
  let equalTargetValue = 12;

  function equalTotal() {
    return equalState.groups * equalState.size;
  }

  function renderEqual() {
    if (!equalStage) return;
    equalStage.replaceChildren();

    for (let g = 0; g < equalState.groups; g += 1) {
      const box = document.createElement("div");
      box.className = "equal-group-box";
      box.setAttribute("aria-label", `group ${g + 1} of ${equalState.size}`);
      for (let i = 0; i < equalState.size; i += 1) {
        const dot = document.createElement("span");
        dot.className = "equal-dot";
        dot.setAttribute("aria-hidden", "true");
        box.append(dot);
      }
      equalStage.append(box);
    }

    if (equalEquation) {
      equalEquation.textContent = `${equalState.groups} × ${equalState.size} = ${equalTotal()}`;
    }
  }

  function newEqualRound() {
    if (!equalLab) return;
    equalTargetValue = shuffle([6, 8, 10, 12, 15, 16, 18, 20, 24])[0];
    equalState.groups = 1;
    equalState.size = 1;
    if (equalTarget) equalTarget.textContent = String(equalTargetValue);
    if (equalFeedback) {
      equalFeedback.textContent =
        "Adjust the groups and the group size until the total matches the target.";
      equalFeedback.className = "feedback";
    }
    renderEqual();
  }

  equalLab?.addEventListener("click", (event) => {
    const add = event.target.closest("[data-equal-add]");
    const sub = event.target.closest("[data-equal-sub]");
    if (!add && !sub) return;

    const unit = (add || sub).dataset[add ? "equalAdd" : "equalSub"];
    const delta = add ? 1 : -1;

    if (unit === "g") {
      equalState.groups = Math.min(8, Math.max(1, equalState.groups + delta));
    } else {
      equalState.size = Math.min(8, Math.max(1, equalState.size + delta));
    }

    if (equalFeedback) {
      equalFeedback.textContent = "";
      equalFeedback.className = "feedback";
    }
    renderEqual();
  });

  equalCheck?.addEventListener("click", () => {
    if (!equalFeedback) return;
    const total = equalTotal();
    if (total === equalTargetValue) {
      equalFeedback.textContent = `Yes! ${equalState.groups} groups of ${equalState.size} make ${equalTargetValue}. This is also ${equalState.size} groups of ${equalState.groups} — the same product.`;
      equalFeedback.className = "feedback is-good";
    } else if (total < equalTargetValue) {
      equalFeedback.textContent = `Not yet: ${total} is ${equalTargetValue - total} short of ${equalTargetValue}. Add a group or add to each group.`;
      equalFeedback.className = "feedback is-bad";
    } else {
      equalFeedback.textContent = `Too many: ${total} is ${total - equalTargetValue} over ${equalTargetValue}. Remove a group or shrink the groups.`;
      equalFeedback.className = "feedback is-bad";
    }
  });

  equalNew?.addEventListener("click", newEqualRound);
  newEqualRound();

  /* ------------------------------------------------------------------ */
  /* Array                                                              */
  /* ------------------------------------------------------------------ */

  const arrayGrid = $("#array-grid");
  const arrayEquation = $("#array-equation");
  const arrayNote = $("#array-note");
  const arrayRowsOut = $("#array-rows");
  const arrayColsOut = $("#array-cols");
  const arrayLab = $("#array-lab");
  let arrayRows = 2;
  let arrayCols = 3;

  function renderArray() {
    if (!arrayGrid) return;
    arrayGrid.style.gridTemplateColumns = `repeat(${arrayCols}, 1fr)`;
    arrayGrid.replaceChildren();
    for (let i = 0; i < arrayRows * arrayCols; i += 1) {
      const cell = document.createElement("span");
      cell.className = "array-cell";
      cell.setAttribute("aria-hidden", "true");
      arrayGrid.append(cell);
    }
    if (arrayRowsOut) arrayRowsOut.textContent = String(arrayRows);
    if (arrayColsOut) arrayColsOut.textContent = String(arrayCols);
    if (arrayEquation) {
      arrayEquation.textContent = `${arrayRows} × ${arrayCols} = ${arrayRows * arrayCols}`;
    }
    if (arrayNote) {
      arrayNote.textContent = `Turn it: ${arrayCols} × ${arrayRows} = ${arrayRows * arrayCols} too.`;
    }
  }

  arrayLab?.addEventListener("click", (event) => {
    const add = event.target.closest("[data-array-add]");
    const sub = event.target.closest("[data-array-sub]");
    if (!add && !sub) return;
    const unit = (add || sub).dataset[add ? "arrayAdd" : "arraySub"];
    const delta = add ? 1 : -1;
    if (unit === "r") arrayRows = Math.min(8, Math.max(1, arrayRows + delta));
    if (unit === "c") arrayCols = Math.min(8, Math.max(1, arrayCols + delta));
    renderArray();
  });

  renderArray();

  /* ------------------------------------------------------------------ */
  /* Fact family                                                        */
  /* ------------------------------------------------------------------ */

  const mfactNumbers = $("#mfact-numbers");
  const mfactQuestion = $("#mfact-question");
  const mfactOptions = $("#mfact-options");
  const mfactFeedback = $("#mfact-feedback");
  const mfactList = $("#mfact-family-list");
  const mfactNew = $("#mfact-new");
  const mfactScore = $("#mfact-score");
  let mfactA = 4;
  let mfactB = 6;
  let mfactCorrect = 0;

  function newMFact() {
    if (!mfactNumbers) return;
    mfactA = randInt(2, 9);
    mfactB = randInt(2, 9);
    if (mfactA === mfactB) mfactB = (mfactB % 9) + 1;
    const whole = mfactA * mfactB;

    mfactNumbers.replaceChildren();
    [mfactA, mfactB, whole].forEach((value, index) => {
      const chip = document.createElement("span");
      chip.className = index === 2 ? "fact-number whole" : "fact-number";
      chip.textContent = String(value);
      chip.setAttribute(
        "aria-label",
        index === 2 ? `product ${value}` : `factor ${value}`
      );
      mfactNumbers.append(chip);
    });

    if (mfactQuestion) {
      mfactQuestion.textContent =
        "Which equation belongs to this fact family?";
    }
    if (mfactList) mfactList.replaceChildren();
    if (mfactFeedback) {
      mfactFeedback.textContent = "";
      mfactFeedback.className = "feedback";
    }

    const trueEquations = [
      `${mfactA} × ${mfactB} = ${whole}`,
      `${mfactB} × ${mfactA} = ${whole}`,
      `${whole} ÷ ${mfactA} = ${mfactB}`,
      `${whole} ÷ ${mfactB} = ${mfactA}`,
    ];
    const correct = trueEquations[randInt(0, trueEquations.length - 1)];
    const wrongPool = [
      `${whole} × ${mfactA} = ${mfactB}`,
      `${mfactA} ÷ ${mfactB} = ${whole}`,
      `${mfactB} × ${whole} = ${mfactA}`,
      `${whole} ÷ ${mfactB} = ${mfactA + 1}`,
      `${mfactA} + ${whole} = ${mfactB}`,
      `${whole} ÷ ${mfactA} = ${mfactA}`,
    ].filter((equation) => !trueEquations.includes(equation));

    const options = shuffle([correct, ...shuffle(wrongPool).slice(0, 3)]);
    mfactOptions?.replaceChildren();
    options.forEach((equation) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "option-btn";
      button.textContent = equation;
      button.dataset.mfactAnswer = equation === correct ? "true" : "false";
      mfactOptions.append(button);
    });
  }

  mfactOptions?.addEventListener("click", (event) => {
    const button = event.target.closest(".option-btn");
    if (!button || !mfactFeedback) return;
    if (mfactOptions.dataset.solved === "true") return;

    if (button.dataset.mfactAnswer === "true") {
      mfactOptions.dataset.solved = "true";
      button.classList.add("correct");
      mfactOptions.querySelectorAll(".option-btn").forEach((item) => {
        item.disabled = true;
      });
      mfactCorrect += 1;
      if (mfactScore) mfactScore.textContent = `${mfactCorrect} correct`;
      mfactFeedback.textContent = `Yes. ${mfactA} and ${mfactB} are the factors; ${
        mfactA * mfactB
      } is the product. All four equations use the same three numbers.`;
      mfactFeedback.className = "feedback is-good";
      if (mfactList) {
        mfactList.replaceChildren();
        [
          `${mfactA} × ${mfactB} = ${mfactA * mfactB}`,
          `${mfactB} × ${mfactA} = ${mfactA * mfactB}`,
          `${mfactA * mfactB} ÷ ${mfactA} = ${mfactB}`,
          `${mfactA * mfactB} ÷ ${mfactB} = ${mfactA}`,
        ].forEach((equation) => {
          const item = document.createElement("li");
          item.textContent = equation;
          mfactList.append(item);
        });
      }
    } else {
      button.classList.add("wrong");
      mfactFeedback.textContent =
        "Not in this family. Check each number against the two factors and the product.";
      mfactFeedback.className = "feedback is-bad";
    }
  });

  mfactNew?.addEventListener("click", () => {
    if (mfactOptions) delete mfactOptions.dataset.solved;
    newMFact();
  });
  newMFact();

  /* ------------------------------------------------------------------ */
  /* Division with remainders                                           */
  /* ------------------------------------------------------------------ */

  const remainderProblem = $("#remainder-problem");
  const remainderStage = $("#remainder-stage");
  const remainderReadout = $("#remainder-readout");
  const remainderFeedback = $("#remainder-feedback");
  const remainderGroup = $("#remainder-group");
  const remainderNew = $("#remainder-new");
  const remainderLab = $("#remainder-lab");
  let remainderDividend = 23;
  let remainderDivisor = 5;
  let remainderGroups = 0;

  function remainderLeft() {
    return remainderDividend - remainderGroups * remainderDivisor;
  }

  function renderRemainder() {
    if (!remainderStage) return;
    remainderStage.replaceChildren();

    for (let g = 0; g < remainderGroups; g += 1) {
      const row = document.createElement("div");
      row.className = "remainder-row";
      for (let i = 0; i < remainderDivisor; i += 1) {
        const dot = document.createElement("span");
        dot.className = "remainder-dot";
        dot.setAttribute("aria-hidden", "true");
        row.append(dot);
      }
      const label = document.createElement("span");
      label.className = "remainder-label";
      label.textContent = `group ${g + 1}`;
      row.append(label);
      remainderStage.append(row);
    }

    const left = remainderLeft();
    if (left > 0) {
      const row = document.createElement("div");
      row.className = "remainder-row is-leftover";
      for (let i = 0; i < left; i += 1) {
        const dot = document.createElement("span");
        dot.className = "remainder-dot";
        dot.setAttribute("aria-hidden", "true");
        row.append(dot);
      }
      const label = document.createElement("span");
      label.className = "remainder-label";
      label.textContent = "left over";
      row.append(label);
      remainderStage.append(row);
    }

    if (remainderReadout) {
      remainderReadout.textContent = `${remainderGroups} group${
        remainderGroups === 1 ? "" : "s"
      } of ${remainderDivisor}, ${left} left`;
    }
    if (remainderProblem) {
      remainderProblem.textContent = `${remainderDividend} ÷ ${remainderDivisor}`;
    }
    if (remainderGroup) {
      remainderGroup.textContent = `Make a group of ${remainderDivisor}`;
      remainderGroup.disabled = left < remainderDivisor;
    }
  }

  function newRemainderRound() {
    if (!remainderLab) return;
    remainderDividend = randInt(12, 29);
    remainderDivisor = randInt(3, 6);
    remainderGroups = 0;
    if (remainderFeedback) {
      remainderFeedback.textContent =
        "Form as many full groups as you can. Whatever cannot fill a group is the remainder.";
      remainderFeedback.className = "feedback";
    }
    renderRemainder();
  }

  remainderGroup?.addEventListener("click", () => {
    if (remainderLeft() < remainderDivisor) return;
    remainderGroups += 1;
    renderRemainder();

    const left = remainderLeft();
    if (left < remainderDivisor && remainderFeedback) {
      remainderFeedback.textContent = `${remainderDividend} ÷ ${remainderDivisor} = ${remainderGroups} remainder ${left}. Check: ${remainderGroups} × ${remainderDivisor} + ${left} = ${remainderDividend}.`;
      remainderFeedback.className = "feedback is-good";
    }
  });

  remainderNew?.addEventListener("click", newRemainderRound);
  newRemainderRound();
})();
