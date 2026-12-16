// Lab: a cross-stitch pattern, practising Hollowcrown's sprites from
// strings: rows of characters plus a palette become a grid of colours,
// which can be mirrored, outlined, counted and drawn.
import { expect, fn, sameList, sameObject } from "./checks.js";

const palette = { g: "#3c8c34", r: "#e04060", y: "#f0d040" };

const tulip = [
  ".r.r.",
  ".rrr.",
  "..g..",
  ".gg..",
];

const R = "#e04060";
const G = "#3c8c34";

export default {
  firstTab: "js",
  intro: `
    <p>A craft shop sells cross-stitch kits, and wants a little tool that
    shows each pattern on screen. A pattern is written as rows of
    characters, one per stitch, with a <em>palette</em> that says which
    thread colour each character means. A <code>.</code> is bare fabric.</p>
    <p>Hollowcrown builds its hero the same way: Wren is drawn as strings
    like <code>'..kHHjHHHHHHhk..'</code> and a palette of hex colours, then
    mirrored for the other direction and given a dark outline. Write each
    function as a top-level <strong>function declaration</strong>. None of
    them may change the grid they're given.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Cross-Stitch Pattern</h1>
`,
    js: `function toGrid(rows, palette) {
  return rows.map((row) => {
    return row.split("").map((ch) => palette[ch] ?? null);
  });
}

function mirrored(grid) {
  return grid.map((row) => [...row].reverse());
}

function outline(grid, colour) {
  const filled = (r, c) => Boolean(grid[r] && grid[r][c]);
  return grid.map((row, r) => {
    return row.map((cell, c) => {
      if (cell) return cell;
      const near = filled(r, c - 1) || filled(r, c + 1) ||
        filled(r - 1, c) || filled(r + 1, c);
      return near ? colour : null;
    });
  });
}

function threadCount(grid) {
  const counts = {};
  grid.forEach((row) => {
    row.forEach((cell) => {
      if (cell) counts[cell] = (counts[cell] || 0) + 1;
    });
  });
  return counts;
}

function drawPattern(grid, ctx, size) {
  grid.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (!cell) return;
      ctx.fillStyle = cell;
      ctx.fillRect(c * size, r * size, size, size);
    });
  });
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Cross-Stitch Pattern</h1>
<p>Bonus: draw the tulip on a canvas with your drawPattern().</p>
`,
    js: `const palette = { g: "#3c8c34", r: "#e04060", y: "#f0d040" };

const tulip = [
  ".r.r.",
  ".rrr.",
  "..g..",
  ".gg..",
];

function toGrid(rows, palette) {
}

function mirrored(grid) {
}

function outline(grid, colour) {
}

function threadCount(grid) {
}

function drawPattern(grid, ctx, size) {
}
`,
  },
  stories: [
    "<code>toGrid(rows, palette)</code> turns the rows into a grid: an array of rows, each an array with the palette colour for every character, or <code>null</code> for a <code>.</code> or any character that isn't in the palette.",
    "<code>mirrored(grid)</code> returns a new grid flipped left to right (each row reversed), leaving the original alone.",
    "<code>outline(grid, colour)</code> returns a new grid with a one-stitch border: every empty cell with a filled cell directly beside it (left, right, above or below, not diagonally) becomes <code>colour</code>. Filled cells keep their colour. Look only at the <em>original</em> grid when deciding, so the border is never more than one stitch thick.",
    "<code>threadCount(grid)</code> returns an object counting the stitches of each colour, like <code>{ \"#e04060\": 5, \"#3c8c34\": 3 }</code>. Empty cells aren't counted.",
    "<code>drawPattern(grid, ctx, size)</code> draws on a canvas context: for each filled cell it sets <code>ctx.fillStyle</code> to the cell's colour, then calls <code>ctx.fillRect(c * size, r * size, size, size)</code>, going row by row. Empty cells draw nothing.",
  ],
  tests: [
    {
      run: (t) => {
        const toGrid = fn(t, "toGrid");
        const grid = toGrid(tulip, palette);
        expect(Array.isArray(grid) && grid.length === 4, "toGrid should return one array per row (4 for the tulip).");
        expect(sameList(grid[0], [null, R, null, R, null]), "Row 0 of the tulip should be [null, red, null, red, null].");
        expect(sameList(grid[3], [null, G, G, null, null]), "Row 3 should be [null, green, green, null, null].");
      },
      text: "<code>toGrid</code> turns characters into colours, and <code>.</code> into <code>null</code>.",
    },
    {
      run: (t) => {
        const toGrid = fn(t, "toGrid");
        const grid = toGrid(["rq", "?y"], palette);
        return sameList(grid, [[R, null], [null, "#f0d040"]]);
      },
      text: "Characters missing from the palette are bare fabric too.",
    },
    {
      run: (t) => {
        const mirrored = fn(t, "mirrored");
        const grid = [[R, null, null], [null, G, "#f0d040"]];
        const flipped = mirrored(grid);
        expect(sameList(flipped, [[null, null, R], ["#f0d040", G, null]]), "Each row should be reversed.");
        expect(sameList(grid, [[R, null, null], [null, G, "#f0d040"]]), "mirrored must not change the grid it's given.");
      },
      text: "<code>mirrored</code> flips the pattern left to right without changing the original.",
    },
    {
      run: (t) => {
        const outline = fn(t, "outline");
        const grid = [
          [null, null, null],
          [null, R, null],
          [null, null, null],
        ];
        const ring = outline(grid, "#000");
        expect(sameList(ring, [
          [null, "#000", null],
          ["#000", R, "#000"],
          [null, "#000", null],
        ]), "A single stitch should get a plus-shaped border (no diagonals).");
        expect(grid[0][1] === null, "outline must not change the grid it's given.");
      },
      text: "<code>outline</code> borders filled stitches on four sides, not diagonally.",
    },
    {
      run: (t) => {
        const outline = fn(t, "outline");
        const grid = [[R, null, null, null]];
        return sameList(outline(grid, "#000"), [[R, "#000", null, null]]);
      },
      text: "The border is exactly one stitch thick.",
    },
    {
      run: (t) => {
        const toGrid = fn(t, "toGrid");
        const threadCount = fn(t, "threadCount");
        const counts = threadCount(toGrid(tulip, palette));
        expect(sameObject(counts, { [G]: 3, [R]: 5 }), "The tulip uses 5 red stitches and 3 green, and no yellow.");
        expect(sameObject(threadCount([[null]]), {}), "An empty pattern gives {}.");
      },
      text: "<code>threadCount</code> counts the stitches of each colour.",
    },
    {
      run: (t) => {
        const drawPattern = fn(t, "drawPattern");
        const calls = [];
        // A stand-in for a canvas context that records what it's asked to do.
        const ctx = {
          fillRect: (...args) => calls.push([ctx.fillStyle, ...args]),
          fillStyle: "",
        };
        drawPattern([[R, null], [null, G]], ctx, 4);
        expect(calls.length === 2, "Only the two filled cells should be drawn.");
        expect(sameList(calls[0], [R, 0, 0, 4, 4]), "The red cell at row 0, column 0 should be fillRect(0, 0, 4, 4) in red.");
        expect(sameList(calls[1], [G, 4, 4, 4, 4]), "The green cell at row 1, column 1 should be fillRect(4, 4, 4, 4) in green.");
      },
      text: "<code>drawPattern</code> fills one square per stitch, in the stitch's colour.",
    },
  ],
  title: "Cross-Stitch Pattern",
};
