// Lab: which garden beds a sprinkler or a hose can reach, practising the
// chess engine's 0x88 board: a padded 16-wide grid, the & 0x88 edge test,
// step offsets for knights and kings, and rays for sliding pieces.
import { expect, fn, sameList } from "./checks.js";

export default {
  firstTab: "js",
  intro: `
    <p>A community allotment has 64 vegetable beds in 8 rows of 8. The
    columns are lettered <code>a</code> to <code>h</code> and the rows
    numbered <code>1</code> to <code>8</code>, so the corner bed by the gate
    is <code>a1</code>, just like a chessboard.</p>
    <p>The planning app stores the beds the way the arcade's chess engine
    stores squares: as numbers on a <strong>0x88 board</strong>, where bed
    number = <code>row * 16 + column</code> (both counting from 0). Each row
    has 8 real beds and 8 pretend ones, so <code>i &amp; 0x88</code> is 0
    for every real bed and not 0 for anything off the plot. Write the
    functions as top-level <strong>function declarations</strong>; the
    tests only check the functions.</p>`,
  solution: {
    css: "",
    html: `<h1>Garden Sprinklers</h1>
`,
    js: `const columns = "abcdefgh";

function onPlot(i) {
  return (i & 0x88) === 0;
}

function bedName(i) {
  return columns[i & 7] + String((i >> 4) + 1);
}

function bedNumber(name) {
  return (Number(name[1]) - 1) * 16 + columns.indexOf(name[0]);
}

function sprinklerReach(i, steps) {
  return steps.map((step) => i + step).filter(onPlot);
}

function hoseReach(i, steps, sheds) {
  const reached = [];
  for (const step of steps) {
    let to = i + step;
    while (onPlot(to) && !sheds.includes(to)) {
      reached.push(to);
      to += step;
    }
  }
  return reached;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Garden Sprinklers</h1>
<p>Bonus: draw the 64 beds and colour the ones a sprinkler reaches.</p>
`,
    js: `// Bed number = row * 16 + column, both counting from 0.
// a1 is 0, h1 is 7, a2 is 16, h8 is 119.
const columns = "abcdefgh";

function onPlot(i) {
}

function bedName(i) {
}

function bedNumber(name) {
}

function sprinklerReach(i, steps) {
}

function hoseReach(i, steps, sheds) {
}
`,
  },
  stories: [
    "<code>onPlot(i)</code> returns <code>true</code> when <code>i</code> is a real bed and <code>false</code> otherwise, using the <code>i &amp; 0x88</code> test (no <code>if</code> on rows and columns).",
    "<code>bedName(i)</code> turns a bed number into its name: <code>0</code> is <code>\"a1\"</code>, <code>35</code> is <code>\"d3\"</code>, <code>119</code> is <code>\"h8\"</code>. The column is <code>i &amp; 7</code> and the row is <code>i &gt;&gt; 4</code>.",
    "<code>bedNumber(name)</code> does the opposite: <code>\"d3\"</code> gives <code>35</code>.",
    "<code>sprinklerReach(i, steps)</code> is for sprinklers that throw water in fixed jumps. It adds each step in <code>steps</code> to <code>i</code> and returns the results that are on the plot, in the same order as <code>steps</code>.",
    "<code>hoseReach(i, steps, sheds)</code> is for a hose that sprays in straight lines. For each step in turn it keeps adding the step, collecting every bed, until it goes off the plot or reaches a bed listed in <code>sheds</code> (a shed blocks the water and isn't watered itself).",
  ],
  tests: [
    {
      run: (t) => {
        const onPlot = fn(t, "onPlot");
        [0, 7, 16, 35, 112, 119].forEach((i) => {
          expect(onPlot(i) === true, `onPlot(${i}) should be true.`);
        });
        [8, 15, 24, 120, 128, 136, -1, -17].forEach((i) => {
          expect(onPlot(i) === false, `onPlot(${i}) should be false.`);
        });
      },
      text: "<code>onPlot</code> is true for real beds and false for the padding, below 0 and past the last row.",
    },
    {
      run: (t) => {
        const bedName = fn(t, "bedName");
        [[0, "a1"], [7, "h1"], [16, "a2"], [35, "d3"], [68, "e5"], [119, "h8"]]
          .forEach(([i, want]) => {
            const got = bedName(i);
            expect(got === want, `bedName(${i}) should be "${want}", not ${JSON.stringify(got)}.`);
          });
      },
      text: "<code>bedName</code> names beds: 0 is a1, 35 is d3, 119 is h8.",
    },
    {
      run: (t) => {
        const bedNumber = fn(t, "bedNumber");
        [["a1", 0], ["h1", 7], ["d3", 35], ["e5", 68], ["a8", 112], ["h8", 119]]
          .forEach(([name, want]) => {
            const got = bedNumber(name);
            expect(got === want, `bedNumber("${name}") should be ${want}, not ${got}.`);
          });
      },
      text: "<code>bedNumber</code> turns names back into numbers.",
    },
    {
      run: (t) => {
        const sprinklerReach = fn(t, "sprinklerReach");
        const knight = [33, 31, 18, 14, -33, -31, -18, -14];
        const middle = sprinklerReach(68, knight);
        expect(
          sameList(middle, [101, 99, 86, 82, 35, 37, 50, 54]),
          `From e5 (68) a knight-jump sprinkler reaches all eight beds. Got ${JSON.stringify(middle)}.`,
        );
        const corner = sprinklerReach(0, knight);
        expect(
          sameList(corner, [33, 18]),
          `From a1 (0) only b3 (33) and c2 (18) are on the plot. Got ${JSON.stringify(corner)}.`,
        );
      },
      text: "A sprinkler with knight-shaped jumps reaches 8 beds from the middle and only 2 from a corner.",
    },
    {
      run: (t) => {
        const sprinklerReach = fn(t, "sprinklerReach");
        const ring = [17, 16, 15, 1, -1, -15, -16, -17];
        const got = sprinklerReach(7, ring);
        expect(
          sameList(got, [23, 22, 6]),
          `A ring sprinkler on h1 (7) reaches h2, g2 and g1: [23, 22, 6]. Got ${JSON.stringify(got)}. ` +
            "Stepping right from h1 lands on 8, which is padding, not a2.",
        );
      },
      text: "Stepping off the right-hand edge doesn't wrap round to the next row.",
    },
    {
      run: (t) => {
        const hoseReach = fn(t, "hoseReach");
        const got = hoseReach(0, [16, 1], []);
        expect(
          sameList(got, [16, 32, 48, 64, 80, 96, 112, 1, 2, 3, 4, 5, 6, 7]),
          `From a1 a hose spraying up and right reaches the whole a column, then the whole first row. Got ${JSON.stringify(got)}.`,
        );
      },
      text: "<code>hoseReach</code> follows each direction to the edge of the plot.",
    },
    {
      run: (t) => {
        const hoseReach = fn(t, "hoseReach");
        const got = hoseReach(35, [17, -17, 15, -15], [69, 18]);
        expect(
          sameList(got, [52, 50, 65, 80, 20, 5]),
          `From d3 diagonally, with sheds on f5 (69) and c2 (18), the water reaches [52, 50, 65, 80, 20, 5]. Got ${JSON.stringify(got)}.`,
        );
      },
      text: "A shed stops the hose, and the shed's own bed stays dry.",
    },
  ],
  title: "Garden Sprinklers",
};
