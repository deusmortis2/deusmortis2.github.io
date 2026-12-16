// Lab: bingo line checking, practising the same tools as winnerOf and
// emptyCells: a list of lines as data, find, every, flatMap, and pure
// functions that never change their input.
import { expect, fn, sameList } from "./checks.js";

function card(marks) {
  const cells = Array(25).fill(false);
  marks.forEach((i) => {
    cells[i] = true;
  });
  return Object.freeze(cells);
}

function hasLine(lines, line) {
  return lines.some((l) => sameList([...l].sort((a, b) => a - b), line));
}

export default {
  firstTab: "js",
  intro: `
    <p>A bingo card is a 5 by 5 grid. Squares are numbered 0 to 24, left to
    right and top to bottom, and <code>marked[i]</code> is
    <code>true</code> once square <code>i</code> has been called. Five
    marked squares in a row, column or diagonal is a bingo.</p>
    <p>This lab is all functions, no page: the tests call them directly.
    Write each one as a <strong>function declaration</strong> at the top
    level of script.js (<code>function bingoLines() { ... }</code>) so the
    tests can find it. The preview is yours to experiment in.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Bingo Checker</h1>
`,
    js: `function bingoLines() {
  const lines = [];
  for (let r = 0; r < 5; r += 1) {
    lines.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
    lines.push([0, 1, 2, 3, 4].map((c) => c * 5 + r));
  }
  lines.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return lines;
}

function winningLine(marked) {
  return bingoLines().find((line) => line.every((i) => marked[i])) ?? null;
}

function unmarked(marked) {
  return marked.flatMap((on, i) => (on ? [] : [i]));
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Bingo Checker</h1>
<p>The tests call your functions directly. Use this page for anything you like.</p>
`,
    js: `// Squares are numbered 0 to 24, left to right, top to bottom.
// marked is an array of 25 booleans: true means the square has been called.

function bingoLines() {
}

function winningLine(marked) {
}

function unmarked(marked) {
}
`,
  },
  stories: [
    "<code>bingoLines()</code> returns all 12 winning lines as arrays of 5 square numbers: 5 rows, 5 columns and the 2 diagonals. You can type them out or build them with loops.",
    "<code>winningLine(marked)</code> returns the first line in <code>bingoLines()</code> whose squares are all marked, or <code>null</code> if there isn't one.",
    "<code>unmarked(marked)</code> returns the numbers of the squares that aren't marked, smallest first.",
    "Neither function changes the array it's given.",
  ],
  tests: [
    {
      run: (t) => {
        const lines = fn(t, "bingoLines")();
        expect(
          Array.isArray(lines) && lines.length === 12,
          `bingoLines() should return an array of 12 lines, but it ` +
            `returned ${JSON.stringify(lines)?.slice(0, 60)}.`,
        );
        expect(
          lines.every((line) => Array.isArray(line) && line.length === 5),
          "Every line should be an array of 5 square numbers.",
        );
      },
      text: "<code>bingoLines()</code> returns 12 lines of 5 squares each.",
    },
    {
      run: (t) => {
        const lines = fn(t, "bingoLines")();
        [0, 1, 2, 3, 4].forEach((r) => {
          const row = [0, 1, 2, 3, 4].map((c) => r * 5 + c);
          const col = [0, 1, 2, 3, 4].map((c) => c * 5 + r);
          expect(hasLine(lines, row), `Row [${row}] is missing.`);
          expect(hasLine(lines, col), `Column [${col}] is missing.`);
        });
      },
      text: "It includes every row (like <code>[5, 6, 7, 8, 9]</code>) and every column (like <code>[2, 7, 12, 17, 22]</code>).",
    },
    {
      run: (t) => {
        const lines = fn(t, "bingoLines")();
        expect(
          hasLine(lines, [0, 6, 12, 18, 24]),
          "The diagonal [0, 6, 12, 18, 24] is missing.",
        );
        expect(
          hasLine(lines, [4, 8, 12, 16, 20]),
          "The diagonal [4, 8, 12, 16, 20] is missing.",
        );
      },
      text: "It includes both diagonals: <code>[0, 6, 12, 18, 24]</code> and <code>[4, 8, 12, 16, 20]</code>.",
    },
    {
      run: (t) => {
        const winningLine = fn(t, "winningLine");
        expect(
          winningLine(card([])) === null,
          "winningLine should return null for an empty card.",
        );
        expect(
          winningLine(card([10, 11, 12, 13])) === null &&
            winningLine(card([0, 1, 2, 3, 9, 14, 19])) === null,
          "winningLine should return null when no line is fully marked " +
            "(4 out of 5 isn't a bingo).",
        );
      },
      text: "<code>winningLine</code> returns <code>null</code> for an empty card and for cards with only near-misses.",
    },
    {
      run: (t) => {
        const line = fn(t, "winningLine")(card([3, 1, 6, 11, 16, 21, 24]));
        expect(
          Array.isArray(line) &&
            sameList([...line].sort((a, b) => a - b), [1, 6, 11, 16, 21]),
          `With column 1 marked, expected [1, 6, 11, 16, 21], got ` +
            `${JSON.stringify(line)}.`,
        );
      },
      text: "With column 1 marked (plus some other squares), it returns <code>[1, 6, 11, 16, 21]</code>.",
    },
    {
      run: (t) => {
        const line = fn(t, "winningLine")(card([4, 8, 12, 16, 20]));
        expect(
          Array.isArray(line) &&
            sameList([...line].sort((a, b) => a - b), [4, 8, 12, 16, 20]),
          `Expected the diagonal [4, 8, 12, 16, 20], got ` +
            `${JSON.stringify(line)}.`,
        );
      },
      text: "It finds the diagonal from the top right to the bottom left.",
    },
    {
      run: (t) => {
        const unmarked = fn(t, "unmarked");
        const most = Array.from({ length: 25 }, (_, i) => i)
          .filter((i) => ![0, 7, 24].includes(i));
        const result = unmarked(card(most));
        expect(
          sameList(result, [0, 7, 24]),
          `Expected [0, 7, 24], got ${JSON.stringify(result)}.`,
        );
        expect(
          sameList(unmarked(card(Array.from({ length: 25 }, (_, i) => i))), []),
          "A full card has no unmarked squares, so expect [].",
        );
      },
      text: "<code>unmarked</code> returns the unmarked squares in order (<code>[0, 7, 24]</code>), and <code>[]</code> for a full card.",
    },
    {
      run: (t) => {
        const source = [false, true, true, true, true, true, ...Array(19).fill(false)];
        const before = JSON.stringify(source);
        fn(t, "winningLine")(source);
        fn(t, "unmarked")(source);
        expect(
          JSON.stringify(source) === before,
          "The card changed. Make new arrays instead of changing the one " +
            "you're given.",
        );
      },
      text: "Neither function changes the card it's given.",
    },
  ],
};
