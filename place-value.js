(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const format = (value) => Number(value).toLocaleString("en-US");
  const randInt = (min, max) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  /* ------------------------------------------------------------------ */
  /* Digit explorer                                                     */
  /* ------------------------------------------------------------------ */

  const digitNumber = $("#digit-number");
  const digitReadout = $("#digit-readout");
  const digitNew = $("#digit-new");
  const PLACES = ["ones", "tens", "hundreds", "thousands"];

  function makeDigitNumber() {
    return randInt(1000, 9999);
  }

  function renderDigitNumber() {
    if (!digitNumber) return;
    const value = makeDigitNumber();
    const digits = String(value).split("");
    digitNumber.replaceChildren();

    digits.forEach((digit, index) => {
      const placeIndex = digits.length - 1 - index;
      const place = PLACES[placeIndex];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "digit-btn";
      button.dataset.index = String(index);
      button.dataset.place = place;
      button.dataset.value = String(Number(digit) * 10 ** placeIndex);
      button.setAttribute("aria-label", `Digit ${digit}, ${place} place`);
      button.innerHTML = `${digit}<span class="digit-place">${place}</span>`;
      digitNumber.append(button);
    });

    if (digitReadout) {
      digitReadout.textContent =
        "Tap a digit to see its place and its value.";
    }
  }

  digitNumber?.addEventListener("click", (event) => {
    const button = event.target.closest(".digit-btn");
    if (!button) return;

    digitNumber
      .querySelectorAll(".digit-btn")
      .forEach((item) => item.classList.toggle("is-active", item === button));

    const digit = button.textContent.trim().charAt(0);
    const place = button.dataset.place;
    const value = Number(button.dataset.value);

    if (digitReadout) {
      if (digit === "0") {
        digitReadout.innerHTML = `The <strong>0</strong> is in the <strong>${place}</strong> place. It has no value of its own, but it holds the place open so the other digits keep their positions.`;
      } else {
        digitReadout.innerHTML = `The <strong>${digit}</strong> is in the <strong>${place}</strong> place, so it is worth <strong>${format(value)}</strong>.`;
      }
    }
  });

  digitNew?.addEventListener("click", renderDigitNumber);
  renderDigitNumber();

  /* ------------------------------------------------------------------ */
  /* Compare two numbers by place                                       */
  /* ------------------------------------------------------------------ */

  const compareA = $("#compare-a");
  const compareB = $("#compare-b");
  const compareSymbol = $("#compare-place-symbol");
  const compareOptions = $("#compare-place-options");
  const compareFeedback = $("#compare-place-feedback");
  const compareNew = $("#compare-place-new");

  let left = 0;
  let right = 0;

  function firstDifference(a, b) {
    const da = String(a).padStart(4, "0").split("");
    const db = String(b).padStart(4, "0").split("");
    for (let i = 0; i < da.length; i += 1) {
      if (da[i] !== db[i]) {
        return {
          index: i,
          place: PLACES[da.length - 1 - i],
          a: da[i],
          b: db[i],
        };
      }
    }
    return null;
  }

  function renderCompare() {
    if (!compareA || !compareB) return;
    left = randInt(1000, 9999);
    right = randInt(1000, 9999);
    if (left === right) right += 1;

    compareA.textContent = format(left);
    compareB.textContent = format(right);
    if (compareSymbol) {
      compareSymbol.textContent = "?";
      compareSymbol.classList.remove("is-set");
      compareSymbol.setAttribute("aria-label", "comparison symbol not chosen");
    }
    compareFeedback.textContent = "";
    compareFeedback.className = "feedback";
    compareOptions
      ?.querySelectorAll(".option-btn")
      .forEach((button) => {
        button.classList.remove("correct", "wrong");
        button.disabled = false;
      });
  }

  compareOptions?.addEventListener("click", (event) => {
    const button = event.target.closest(".option-btn");
    if (!button || !compareFeedback) return;

    const answer = button.dataset.compare;
    const correct = left < right ? "<" : left > right ? ">" : "=";

    if (answer === correct) {
      button.classList.add("correct");
      if (compareSymbol) {
        compareSymbol.textContent = correct;
        compareSymbol.classList.add("is-set");
        compareSymbol.setAttribute(
          "aria-label",
          correct === "<"
            ? "less than"
            : correct === ">"
              ? "greater than"
              : "equal to"
        );
      }
      compareOptions
        .querySelectorAll(".option-btn")
        .forEach((item) => {
          item.disabled = true;
        });
      const diff = firstDifference(left, right);
      if (diff) {
        const relation = left < right ? "less than" : "greater than";
        compareFeedback.textContent = `${format(left)} is ${relation} ${format(right)}. The first place where the digits differ is the ${diff.place} place: ${diff.a} ${diff.place} versus ${diff.b} ${diff.place}.`;
      } else {
        compareFeedback.textContent = "The two numbers are equal.";
      }
      compareFeedback.className = "feedback is-good";
    } else {
      button.classList.add("wrong");
      compareFeedback.textContent =
        "Not quite. Start at the largest place and compare digits until they differ.";
      compareFeedback.className = "feedback is-bad";
    }
  });

  compareNew?.addEventListener("click", renderCompare);
  renderCompare();
})();
