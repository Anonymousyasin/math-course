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
  /* Fact family                                                        */
  /* ------------------------------------------------------------------ */

  const factNumbers = $("#fact-numbers");
  const factQuestion = $("#fact-question");
  const factOptions = $("#fact-options");
  const factFeedback = $("#fact-feedback");
  const factList = $("#fact-family-list");
  const factNew = $("#fact-new");
  const factScore = $("#fact-score");
  let factA = 3;
  let factB = 4;
  let factCorrectCount = 0;

  function newFactFamily() {
    if (!factNumbers) return;
    factA = randInt(2, 9);
    factB = randInt(2, 9);
    if (factA === factB) factB = (factB % 9) + 1;
    const whole = factA + factB;

    factNumbers.replaceChildren();
    [factA, factB, whole].forEach((value, index) => {
      const chip = document.createElement("span");
      chip.className = index === 2 ? "fact-number whole" : "fact-number";
      chip.textContent = String(value);
      chip.setAttribute(
        "aria-label",
        index === 2 ? `whole ${value}` : `part ${value}`
      );
      factNumbers.append(chip);
    });

    if (factQuestion) {
      factQuestion.textContent =
        "Which equation belongs to this fact family?";
    }
    if (factList) factList.replaceChildren();
    if (factFeedback) {
      factFeedback.textContent = "";
      factFeedback.className = "feedback";
    }

    const trueEquations = [
      `${factA} + ${factB} = ${whole}`,
      `${factB} + ${factA} = ${whole}`,
      `${whole} − ${factA} = ${factB}`,
      `${whole} − ${factB} = ${factA}`,
    ];
    const correct = trueEquations[randInt(0, trueEquations.length - 1)];
    const wrongPool = [
      `${whole} + ${factA} = ${factB}`,
      `${factA} − ${factB} = ${whole}`,
      `${factB} + ${whole} = ${factA}`,
      `${whole} − ${factB} = ${factA + 1}`,
      `${factA} + ${whole} = ${factB}`,
      `${whole} − ${factA} = ${factA}`,
    ].filter((equation) => !trueEquations.includes(equation));

    const options = shuffle([correct, ...shuffle(wrongPool).slice(0, 3)]);
    factOptions?.replaceChildren();
    options.forEach((equation) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "option-btn";
      button.textContent = equation;
      button.dataset.factAnswer = equation === correct ? "true" : "false";
      factOptions.append(button);
    });
  }

  factOptions?.addEventListener("click", (event) => {
    const button = event.target.closest(".option-btn");
    if (!button || !factFeedback) return;
    if (factOptions.dataset.solved === "true") return;

    if (button.dataset.factAnswer === "true") {
      factOptions.dataset.solved = "true";
      button.classList.add("correct");
      factOptions.querySelectorAll(".option-btn").forEach((item) => {
        item.disabled = true;
      });
      factCorrectCount += 1;
      if (factScore) factScore.textContent = `${factCorrectCount} correct`;
      factFeedback.textContent = `Yes. ${factA} and ${factB} are the parts; ${
        factA + factB
      } is the whole. All four equations use the same three numbers.`;
      factFeedback.className = "feedback is-good";
      if (factList) {
        factList.replaceChildren();
        [
          `${factA} + ${factB} = ${factA + factB}`,
          `${factB} + ${factA} = ${factA + factB}`,
          `${factA + factB} − ${factA} = ${factB}`,
          `${factA + factB} − ${factB} = ${factA}`,
        ].forEach((equation) => {
          const item = document.createElement("li");
          item.textContent = equation;
          factList.append(item);
        });
      }
    } else {
      button.classList.add("wrong");
      factFeedback.textContent =
        "Not in this family. Check each number against the two parts and the whole.";
      factFeedback.className = "feedback is-bad";
    }
  });

  factNew?.addEventListener("click", () => {
    if (factOptions) delete factOptions.dataset.solved;
    newFactFamily();
  });
  newFactFamily();

  /* ------------------------------------------------------------------ */
  /* Make ten                                                           */
  /* ------------------------------------------------------------------ */

  const makeTenProblem = $("#make-ten-problem");
  const makeTenFrame = $("#make-ten-frame");
  const makeTenPrompt = $("#make-ten-prompt");
  const makeTenFeedback = $("#make-ten-feedback");
  const makeTenNew = $("#make-ten-new");
  let makeTenA = 8;
  let makeTenB = 5;
  let makeTenMoved = 0;
  const makeTenCells = makeTenFrame
    ? [...makeTenFrame.querySelectorAll(".tenframe-cell")]
    : [];

  function renderMakeTen() {
    if (!makeTenFrame) return;
    makeTenCells.forEach((cell, index) => {
      cell.classList.toggle("fixed", index < makeTenA);
      cell.classList.toggle(
        "moved",
        index >= makeTenA && index < makeTenA + makeTenMoved
      );
      cell.setAttribute(
        "aria-pressed",
        String(index < makeTenA || (index >= makeTenA && index < makeTenA + makeTenMoved))
      );
      cell.disabled = index < makeTenA;
    });

    const left = makeTenB - makeTenMoved;
    if (makeTenA + makeTenMoved === 10) {
      makeTenPrompt.textContent = `You made 10. Now add the rest: 10 + ${left} = ${
        makeTenA + makeTenB
      }.`;
      makeTenFeedback.textContent = `Ten plus ${left} is easy because 10 is a friendly number.`;
      makeTenFeedback.className = "feedback is-good";
    } else {
      makeTenPrompt.textContent = `Tap ${10 - makeTenA - makeTenMoved} more ${
        10 - makeTenA - makeTenMoved === 1 ? "counter" : "counters"
      } to make 10.`;
      makeTenFeedback.textContent = `${left} of the ${makeTenB} counters are still waiting.`;
      makeTenFeedback.className = "feedback";
    }
  }

  function newMakeTen() {
    if (!makeTenFrame) return;
    makeTenA = randInt(6, 9);
    const need = 10 - makeTenA;
    makeTenB = randInt(need + 1, 9);
    makeTenMoved = 0;
    if (makeTenProblem) {
      makeTenProblem.textContent = `${makeTenA} + ${makeTenB}`;
    }
    renderMakeTen();
  }

  makeTenFrame?.addEventListener("click", (event) => {
    const cell = event.target.closest(".tenframe-cell");
    if (!cell || cell.disabled) return;
    const index = makeTenCells.indexOf(cell);
    if (makeTenA + makeTenMoved === 10) return;

    if (index === makeTenA + makeTenMoved - 1) {
      makeTenMoved -= 1;
    } else if (index >= makeTenA + makeTenMoved) {
      makeTenMoved += 1;
    } else {
      return;
    }
    renderMakeTen();
  });

  makeTenNew?.addEventListener("click", newMakeTen);
  newMakeTen();

  /* ------------------------------------------------------------------ */
  /* Column addition with carrying                                      */
  /* ------------------------------------------------------------------ */

  const carryBoard = $("#carry-board");
  const carryFeedback = $("#carry-feedback");
  const carryStep = $("#carry-step");
  const carryNew = $("#carry-new");
  let carryA = 47;
  let carryB = 25;
  let carryStage = 0;

  function columnGrid(rows) {
    const grid = document.createElement("div");
    grid.className = "column-grid";

    const corners = ["", "Hundreds", "Tens", "Ones"];
    corners.forEach((label) => {
      const cell = document.createElement("span");
      cell.className = "column-cell column-head";
      cell.textContent = label;
      grid.append(cell);
    });

    rows.forEach((row) => {
      const label = document.createElement("span");
      label.className = "column-label";
      label.textContent = row.label;
      grid.append(label);
      row.cells.forEach((cell) => {
        const span = document.createElement("span");
        span.className = `column-cell ${cell.className || ""}`.trim();
        span.textContent = cell.text ?? "";
        grid.append(span);
      });
    });

    return grid;
  }

  function renderCarry() {
    if (!carryBoard) return;
    const aTens = Math.floor(carryA / 10);
    const aOnes = carryA % 10;
    const bTens = Math.floor(carryB / 10);
    const bOnes = carryB % 10;
    const onesSum = aOnes + bOnes;
    const carry = carryStage >= 2 ? 1 : 0;
    const tensSum = aTens + bTens + carry;

    const rows = [
      {
        label: "carry",
        cells: [
          { text: "" },
          {
            text: carry ? "1" : "",
            className: carry ? "column-carry is-active" : "column-carry",
          },
          { text: "" },
        ],
      },
      {
        label: "A",
        cells: [
          { text: "" },
          { text: String(aTens), className: "column-term" },
          { text: String(aOnes), className: "column-term" },
        ],
      },
      {
        label: "B",
        cells: [
          { text: "" },
          { text: String(bTens), className: "column-term" },
          { text: String(bOnes), className: "column-term" },
        ],
      },
      {
        label: "sum",
        cells: [
          { text: "" },
          {
            text: carryStage >= 3 ? String(tensSum) : "",
            className: "column-sum",
          },
          {
            text:
              carryStage === 1
                ? String(onesSum)
                : carryStage >= 2
                  ? String(onesSum % 10)
                  : "",
            className: "column-sum",
          },
        ],
      },
    ];

    carryBoard.replaceChildren(columnGrid(rows));

    if (carryStage === 0) {
      carryStep.textContent = "Add the ones";
      carryFeedback.textContent = `Add the ones: ${aOnes} + ${bOnes}.`;
      carryFeedback.className = "feedback";
    } else if (carryStage === 1) {
      carryStep.textContent = "Regroup 10 ones";
      carryFeedback.textContent = `${aOnes} + ${bOnes} = ${onesSum}. That is ${Math.floor(
        onesSum / 10
      )} ten and ${onesSum % 10} ones. Regroup!`;
      carryFeedback.className = "feedback is-info";
    } else if (carryStage === 2) {
      carryStep.textContent = "Add the tens";
      carryFeedback.textContent = `You carried 1 ten. Now add the tens: ${aTens} + ${bTens} + 1.`;
      carryFeedback.className = "feedback";
    } else {
      carryStep.textContent = "Add the ones";
      carryStep.disabled = true;
      carryFeedback.textContent = `${carryA} + ${carryB} = ${carryA + carryB}. The carried ten joined the tens column.`;
      carryFeedback.className = "feedback is-good";
    }
  }

  function newCarry() {
    if (!carryBoard) return;
    const tensA = randInt(1, 4);
    const tensB = randInt(1, 4);
    const onesA = randInt(2, 9);
    const onesB = randInt(10 - onesA, 9);
    carryA = tensA * 10 + onesA;
    carryB = tensB * 10 + onesB;
    carryStage = 0;
    if (carryStep) carryStep.disabled = false;
    renderCarry();
  }

  carryStep?.addEventListener("click", () => {
    if (carryStage < 3) {
      carryStage += 1;
      renderCarry();
    }
  });
  carryNew?.addEventListener("click", newCarry);
  newCarry();

  /* ------------------------------------------------------------------ */
  /* Column subtraction with borrowing                                  */
  /* ------------------------------------------------------------------ */

  const borrowBoard = $("#borrow-board");
  const borrowFeedback = $("#borrow-feedback");
  const borrowStep = $("#borrow-step");
  const borrowNew = $("#borrow-new");
  let borrowA = 52;
  let borrowB = 27;
  let borrowStage = 0;

  function renderBorrow() {
    if (!borrowBoard) return;
    const aTens = Math.floor(borrowA / 10);
    const aOnes = borrowA % 10;
    const bTens = Math.floor(borrowB / 10);
    const bOnes = borrowB % 10;
    const borrowed = borrowStage >= 1;
    const onesTop = borrowed ? aOnes + 10 : aOnes;
    const tensTop = borrowed ? aTens - 1 : aTens;
    const onesDiff = onesTop - bOnes;
    const tensDiff = tensTop - bTens;

    const rows = [
      {
        label: "A",
        cells: [
          { text: "" },
          {
            text: String(tensTop),
            className: borrowed ? "column-term is-new" : "column-term",
          },
          {
            text: String(onesTop),
            className: borrowed ? "column-term is-new" : "column-term",
          },
        ],
      },
      {
        label: "B",
        cells: [
          { text: "" },
          { text: String(bTens), className: "column-term" },
          { text: String(bOnes), className: "column-term" },
        ],
      },
      {
        label: "difference",
        cells: [
          { text: "" },
          {
            text: borrowStage >= 3 ? String(tensDiff) : "",
            className: "column-sum",
          },
          {
            text: borrowStage >= 2 ? String(onesDiff) : "",
            className: "column-sum",
          },
        ],
      },
    ];

    borrowBoard.replaceChildren(columnGrid(rows));

    if (borrowStage === 0) {
      borrowStep.textContent = "Regroup 1 ten";
      borrowFeedback.textContent = `The ones are ${aOnes} − ${bOnes}, but ${aOnes} is too small. Borrow a ten.`;
      borrowFeedback.className = "feedback";
    } else if (borrowStage === 1) {
      borrowStep.textContent = "Subtract the ones";
      borrowFeedback.textContent = `${aTens} tens ${aOnes} ones became ${aTens - 1} tens ${aOnes + 10} ones. The value did not change.`;
      borrowFeedback.className = "feedback is-info";
    } else if (borrowStage === 2) {
      borrowStep.textContent = "Subtract the tens";
      borrowFeedback.textContent = `Ones: ${onesTop} − ${bOnes} = ${onesDiff}. Now subtract the tens.`;
      borrowFeedback.className = "feedback";
    } else {
      borrowStep.textContent = "Regroup 1 ten";
      borrowStep.disabled = true;
      borrowFeedback.textContent = `${borrowA} − ${borrowB} = ${borrowA - borrowB}. Borrowing renamed one ten as ten ones.`;
      borrowFeedback.className = "feedback is-good";
    }
  }

  function newBorrow() {
    if (!borrowBoard) return;
    const tensA = randInt(3, 9);
    const tensB = randInt(1, tensA - 1);
    const onesA = randInt(0, 8);
    const onesB = randInt(onesA + 1, 9);
    borrowA = tensA * 10 + onesA;
    borrowB = tensB * 10 + onesB;
    borrowStage = 0;
    if (borrowStep) borrowStep.disabled = false;
    renderBorrow();
  }

  borrowStep?.addEventListener("click", () => {
    if (borrowStage < 3) {
      borrowStage += 1;
      renderBorrow();
    }
  });
  borrowNew?.addEventListener("click", newBorrow);
  newBorrow();
})();
