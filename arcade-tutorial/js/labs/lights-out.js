// Lab: Lights Out, practising a board built by JavaScript, state in an
// array, row/column arithmetic and a render() that redraws from state.
import { expect, sameList, text } from "./checks.js";

const startOn = [1, 4, 5, 6, 9];

function lit(t) {
  return t
    .$$("#panel .light")
    .flatMap((light, i) => (light.classList.contains("on") ? [i] : []));
}

async function press(t, index) {
  t.$$("#panel .light")[index].click();
  await t.wait(30);
}

export default {
  firstTab: "js",
  intro: `
    <p><em>Lights Out</em> is a puzzle on a 4 by 4 panel of lights.
    Pressing a light flips it <strong>and</strong> the lights directly
    above, below, left and right of it (not diagonally, and never wrapping
    round an edge). The goal is to turn every light off.</p>
    <p>Build it like the tic-tac-toe board: an array holds the truth,
    JavaScript creates the buttons, and one <code>render()</code> function
    paints the array onto them after every change.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: `#panel {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  width: 280px;
}

.light {
  aspect-ratio: 1;
}

.light.on {
  background: gold;
}
`,
    html: `<h1>Lights Out</h1>
<p id="status">Turn every light off.</p>
<p>Moves: <span id="moves">0</span></p>
<div id="panel"></div>
`,
    js: `const start = [1, 4, 5, 6, 9];

const lights = Array(16).fill(false);
start.forEach((i) => {
  lights[i] = true;
});

const panel = document.getElementById("panel");
const buttons = [];
let moves = 0;

for (let i = 0; i < 16; i += 1) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "light";
  button.addEventListener("click", () => press(i));
  panel.append(button);
  buttons.push(button);
}

function flip(row, col) {
  if (row < 0 || row > 3 || col < 0 || col > 3) return;
  lights[row * 4 + col] = !lights[row * 4 + col];
}

function press(i) {
  const row = Math.floor(i / 4);
  const col = i % 4;
  flip(row, col);
  flip(row - 1, col);
  flip(row + 1, col);
  flip(row, col - 1);
  flip(row, col + 1);
  moves += 1;
  render();
}

function render() {
  buttons.forEach((button, i) => {
    const on = lights[i];
    button.classList.toggle("on", on);
    button.setAttribute("aria-pressed", String(on));
    const row = Math.floor(i / 4) + 1;
    const col = (i % 4) + 1;
    button.setAttribute(
      "aria-label",
      "Row " + row + ", column " + col + ": " + (on ? "on" : "off"),
    );
  });
  document.getElementById("moves").textContent = moves;
  if (lights.every((on) => !on)) {
    document.getElementById("status").textContent = "Solved!";
    buttons.forEach((button) => {
      button.disabled = true;
    });
  }
}

render();
`,
  },
  starter: {
    css: `#panel {
  width: 280px;
}

.light {
  aspect-ratio: 1;
}
`,
    html: `<h1>Lights Out</h1>
<p id="status">Turn every light off.</p>
<p>Moves: <span id="moves">0</span></p>
<div id="panel"></div>
`,
    js: `// The puzzle starts with these lights on (squares numbered 0 to 15,
// left to right, top to bottom).
const start = [1, 4, 5, 6, 9];

const lights = Array(16).fill(false);
start.forEach((i) => {
  lights[i] = true;
});
`,
  },
  stories: [
    "<code>#panel</code> is a CSS grid with four equal columns.",
    "Your JavaScript creates sixteen <code>&lt;button type=\"button\" class=\"light\"&gt;</code> inside <code>#panel</code> with a loop. The HTML tab has no buttons in it.",
    "A <code>render()</code> function updates every button from the <code>lights</code> array: the class <code>on</code> when lit, <code>aria-pressed</code> of <code>\"true\"</code> or <code>\"false\"</code>, and an <code>aria-label</code> like <code>Row 2, column 3: on</code> (rows and columns counted from 1).",
    "Pressing a light flips it and its up, down, left and right neighbours. Lights on the edge don't wrap: pressing square 3 must not touch square 4.",
    "Every press adds one to <code>#moves</code>.",
    "When every light is off, <code>#status</code> says <code>Solved!</code> and all the lights are disabled.",
  ],
  tests: [
    {
      run: (t) => {
        const lights = t.$$("#panel > button.light");
        expect(
          !/<button/i.test(t.code.html),
          "The HTML tab has a button in it. Make all the lights with a " +
            "loop in JavaScript instead.",
        );
        expect(
          lights.length === 16,
          `Expected 16 button.light elements in #panel, found ${lights.length}.`,
        );
        expect(
          lights.every((b) => b.type === "button"),
          "Give every light type=\"button\".",
        );
      },
      text: "<code>#panel</code> holds 16 <code>button.light</code> elements with <code>type=\"button\"</code>, all made by JavaScript.",
    },
    {
      run: (t) => {
        const panel = t.$("#panel");
        const s = t.style(panel);
        expect(
          s.display === "grid" &&
            s.gridTemplateColumns.trim().split(/\s+/).length === 4,
          "#panel should be a grid with four columns, for example " +
            "grid-template-columns: repeat(4, 1fr).",
        );
      },
      text: "<code>#panel</code> is a grid with four columns.",
    },
    {
      run: (t) => {
        const lights = t.$$("#panel .light");
        expect(
          sameList(lit(t), startOn),
          `At the start, lights ${startOn.join(", ")} should have the ` +
            `class on, but it's on ${lit(t).join(", ") || "none"}.`,
        );
        expect(
          lights.every((b, i) => {
            return b.getAttribute("aria-pressed") ===
              String(startOn.includes(i));
          }),
          "Every light's aria-pressed should be \"true\" when it's on and " +
            "\"false\" when it's off.",
        );
      },
      text: "At the start, exactly lights 1, 4, 5, 6 and 9 have the class <code>on</code>, and <code>aria-pressed</code> matches on every light.",
    },
    {
      run: (t) => {
        const lights = t.$$("#panel .light");
        const label = lights[6]?.getAttribute("aria-label");
        expect(
          label === "Row 2, column 3: on",
          `Light 6 should be labelled "Row 2, column 3: on", not ` +
            `"${label}".`,
        );
        expect(
          lights[0].getAttribute("aria-label") === "Row 1, column 1: off" &&
            lights[15].getAttribute("aria-label") === "Row 4, column 4: off",
          "Light 0 should be \"Row 1, column 1: off\" and light 15 " +
            "\"Row 4, column 4: off\".",
        );
      },
      text: "Each light's <code>aria-label</code> names its row, column and state, like <code>Row 2, column 3: on</code>.",
    },
    {
      run: async (t) => {
        await press(t, 0);
        expect(
          sameList(lit(t), [0, 5, 6, 9]),
          "Pressing square 0 should flip only 0, 1 and 4.",
        );
        expect(
          text(t.$("#moves")) === "1",
          "#moves should show 1 after one press.",
        );
      },
      text: "Pressing corner square 0 flips 0, 1 and 4 only, and <code>#moves</code> shows 1.",
    },
    {
      run: async (t) => {
        await press(t, 3);
        expect(
          sameList(lit(t), [1, 2, 3, 4, 5, 6, 7, 9]),
          "Pressing square 3 should flip 2, 3 and 7 only. Check it doesn't " +
            "wrap round to square 4 on the next row.",
        );
      },
      text: "Pressing square 3 flips 2, 3 and 7, and doesn't wrap round to square 4.",
    },
    {
      run: async (t) => {
        await press(t, 12);
        expect(
          sameList(lit(t), [1, 4, 5, 6, 8, 9, 12, 13]),
          "Pressing square 12 should flip 8, 12 and 13 only. Check it " +
            "doesn't wrap back to square 11.",
        );
      },
      text: "Pressing square 12 flips 8, 12 and 13, and doesn't wrap back to square 11.",
    },
    {
      run: async (t) => {
        await press(t, 0);
        await press(t, 0);
        expect(
          sameList(lit(t), startOn),
          "Pressing the same light twice should put every light back.",
        );
        expect(
          text(t.$("#moves")) === "2",
          "#moves should show 2 after two presses.",
        );
      },
      text: "Pressing the same light twice puts everything back, and counts two moves.",
    },
    {
      run: async (t) => {
        const before = text(t.$("#status"));
        await press(t, 5);
        expect(
          before !== "Solved!",
          "#status says Solved! before the puzzle is solved.",
        );
        expect(lit(t).length === 0, "Pressing square 5 should turn every light off.");
        expect(
          text(t.$("#status")) === "Solved!",
          "Once every light is off, #status should say Solved!",
        );
        expect(
          t.$$("#panel .light").every((b) => b.disabled),
          "Once it's solved, every light should be disabled.",
        );
      },
      text: "Pressing square 5 solves this puzzle: <code>#status</code> says <code>Solved!</code> and every light is disabled.",
    },
  ],
};
