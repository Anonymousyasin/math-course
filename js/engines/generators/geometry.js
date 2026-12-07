/*
 * Geometry question templates: rectangle area/perimeter, triangle area,
 * triangle angles, and coordinate distance.
 */
(function (global) {
  "use strict";

  const MC = (global.MC = global.MC || {});
  const G = MC.Generators;

  G.define({
    id: "geometry.rectangle",
    subject: "Geometry",
    topic: "Area and perimeter",
    objective: "Compute the area or perimeter of a rectangle",
    concepts: ["concept:area", "concept:perimeter"],
    difficulties: ["easy", "intermediate"],
    generate(rng, difficulty) {
      const length = rng.int(3, difficulty === "intermediate" ? 15 : 10);
      const width = rng.int(2, difficulty === "intermediate" ? 12 : 8);
      const askArea = rng() < 0.5;
      const value = askArea ? length * width : 2 * (length + width);
      return G.buildNumeric(rng, {
        prompt: `A rectangle has length ${length} and width ${width}. What is its ${
          askArea ? "area" : "perimeter"
        }?`,
        value,
        display: String(value),
        unit: askArea ? "square units" : "units",
        difficulty,
        estimatedSeconds: 45,
        objective: "Choose the correct formula for area or perimeter",
        hints: [
          askArea
            ? "Area is the number of unit squares inside: length × width."
            : "Perimeter is the distance around: two lengths plus two widths.",
          askArea ? `${length} × ${width}.` : `2 × (${length} + ${width}).`,
          "Label the answer with square units for area, plain units for perimeter.",
        ],
        steps: [
          { title: "Choose the formula", detail: askArea ? "A = length × width" : "P = 2(length + width)" },
          { title: "Substitute", detail: askArea ? `${length} × ${width}` : `2 × (${length} + ${width})` },
          { title: "Compute", detail: `${value}.` },
        ],
        explanation: `${askArea ? "Area" : "Perimeter"} = ${value} ${
          askArea ? "square units" : "units"
        }.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/length (\d+) and width (\d+).*?(area|perimeter)/);
      if (!match) return false;
      const l = Number(match[1]);
      const w = Number(match[2]);
      return q.answer.value === (match[3] === "area" ? l * w : 2 * (l + w));
    },
  });

  G.define({
    id: "geometry.triangleArea",
    subject: "Geometry",
    topic: "Triangle area",
    objective: "Use the triangle area formula",
    concepts: ["concept:area", "concept:triangle"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const base = rng.int(2, 12) * 2;
      const height = rng.int(3, 12);
      const area = (base * height) / 2;
      return G.buildNumeric(rng, {
        prompt: `A triangle has base ${base} and height ${height}. What is its area?`,
        value: area,
        display: String(area),
        unit: "square units",
        difficulty: "easy",
        estimatedSeconds: 40,
        objective: "Apply A = ½ b h",
        hints: [
          "A triangle is half of a rectangle with the same base and height.",
          "Multiply the base by the height, then divide by 2.",
          `${base} × ${height} ÷ 2.`,
        ],
        steps: [
          { title: "Formula", detail: "A = ½ × base × height" },
          { title: "Substitute", detail: `½ × ${base} × ${height}` },
          { title: "Compute", detail: `${area} square units.` },
        ],
        explanation: `A = ½ × ${base} × ${height} = ${area} square units.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/base (\d+) and height (\d+)/);
      return match ? q.answer.value === (Number(match[1]) * Number(match[2])) / 2 : false;
    },
  });

  G.define({
    id: "geometry.angles",
    subject: "Geometry",
    topic: "Triangle angles",
    objective: "Use the angle sum of a triangle",
    concepts: ["concept:triangle", "concept:angle"],
    difficulties: ["easy", "intermediate"],
    generate(rng) {
      const a = rng.int(30, 95);
      const b = rng.int(30, 145 - a);
      const missing = 180 - a - b;
      return G.buildNumeric(rng, {
        prompt: `A triangle has two angles measuring ${a}° and ${b}°. What is the third angle?`,
        value: missing,
        display: `${missing}°`,
        unit: "degrees",
        difficulty: "easy",
        estimatedSeconds: 35,
        objective: "Apply the triangle angle sum",
        hints: [
          "The angles of a triangle add to 180°.",
          `${a} + ${b} = ${a + b}.`,
          `180 − ${a + b}.`,
        ],
        steps: [
          { title: "Known sum", detail: `${a}° + ${b}° = ${a + b}°.` },
          { title: "Subtract from 180", detail: `180° − ${a + b}° = ${missing}°.` },
        ],
        explanation: `The third angle is 180° − ${a}° − ${b}° = ${missing}°.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/(\d+)° and (\d+)°/);
      return match ? Number(match[1]) + Number(match[2]) + q.answer.value === 180 : false;
    },
  });

  G.define({
    id: "geometry.distance",
    subject: "Geometry",
    topic: "Coordinate geometry",
    objective: "Find the distance between two points",
    concepts: ["concept:coordinate-plane", "concept:pythagorean-theorem"],
    difficulties: ["intermediate", "advanced"],
    generate(rng, difficulty) {
      const triples = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [8, 15, 17],
        [9, 12, 15],
      ];
      const [a, b, c] = rng.pick(
        difficulty === "advanced" ? triples : triples.slice(0, 3)
      );
      return G.buildNumeric(rng, {
        prompt: `Find the distance between (0, 0) and (${a}, ${b}).`,
        value: c,
        display: String(c),
        difficulty,
        estimatedSeconds: 55,
        objective: "Apply the distance formula",
        hints: [
          "The distance formula comes from the Pythagorean theorem.",
          `The legs are ${a} and ${b}.`,
          `Compute ${a}² + ${b}², then take the square root.`,
        ],
        steps: [
          { title: "Legs", detail: `Horizontal change ${a}, vertical change ${b}.` },
          { title: "Squares", detail: `${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b}.` },
          { title: "Square root", detail: `√${a * a + b * b} = ${c}.` },
        ],
        explanation: `√(${a}² + ${b}²) = √${a * a + b * b} = ${c}.`,
      });
    },
    verify(q) {
      const match = q.prompt.match(/\(0, 0\) and \((\d+), (\d+)\)/);
      if (!match) return false;
      return Math.abs(Math.hypot(Number(match[1]), Number(match[2])) - q.answer.value) < 1e-9;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
