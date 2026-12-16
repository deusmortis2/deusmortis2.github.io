// Lab: a robot lawnmower in a tiled garden, practising Hollowcrown's
// collision: centred boxes with half-widths, finding the tiles a box
// covers, and moving one axis at a time so the mower slides along edges.
import { expect, fn, sameObject } from "./checks.js";

// 6 columns by 5 rows of 16-pixel tiles.
const garden = [
  "######",
  "#..F.#",
  "#....#",
  "#.T..#",
  "######",
];

export default {
  firstTab: "js",
  intro: `
    <p>A robot lawnmower trundles round a garden. The garden is a grid of
    16-pixel tiles stored as rows of text: <code>#</code> is the fence,
    <code>F</code> a flower bed, <code>T</code> a tree and <code>.</code>
    lawn. The mower must never drive into the fence, a tree or the
    flowers.</p>
    <p>Hollowcrown stores every moving thing as a <strong>centred
    box</strong>: <code>x</code> and <code>y</code> are the middle, and
    <code>hw</code> and <code>hh</code> are <em>half</em> the width and
    height. Write the collision code the same way, each function as a
    top-level <strong>function declaration</strong>.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Robot Lawnmower</h1>
`,
    js: `const TS = 16;
const solidTiles = "#FT";

function overlap(a, b) {
  return Math.abs(a.x - b.x) < a.hw + b.hw &&
    Math.abs(a.y - b.y) < a.hh + b.hh;
}

function solidAt(garden, c, r) {
  if (r < 0 || r >= garden.length || c < 0 || c >= garden[0].length) {
    return true;
  }
  return solidTiles.includes(garden[r][c]);
}

function boxBlocked(garden, x, y, hw, hh) {
  const c0 = Math.floor((x - hw) / TS);
  const c1 = Math.floor((x + hw - 0.01) / TS);
  const r0 = Math.floor((y - hh) / TS);
  const r1 = Math.floor((y + hh - 0.01) / TS);
  for (let r = r0; r <= r1; r += 1) {
    for (let c = c0; c <= c1; c += 1) {
      if (solidAt(garden, c, r)) return { c, r };
    }
  }
  return null;
}

function move(garden, mower, dx, dy) {
  const hit = { x: false, y: false };
  if (dx) {
    if (boxBlocked(garden, mower.x + dx, mower.y, mower.hw, mower.hh)) {
      hit.x = true;
    } else {
      mower.x += dx;
    }
  }
  if (dy) {
    if (boxBlocked(garden, mower.x, mower.y + dy, mower.hw, mower.hh)) {
      hit.y = true;
    } else {
      mower.y += dy;
    }
  }
  return hit;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Robot Lawnmower</h1>
<p>Bonus: draw the garden and drive the mower with the arrow keys.</p>
`,
    js: `// Tiles are 16 pixels square. These characters can't be driven through.
const TS = 16;
const solidTiles = "#FT";

const garden = [
  "######",
  "#..F.#",
  "#....#",
  "#.T..#",
  "######",
];

function overlap(a, b) {
}

function solidAt(garden, c, r) {
}

function boxBlocked(garden, x, y, hw, hh) {
}

function move(garden, mower, dx, dy) {
}
`,
  },
  stories: [
    "<code>overlap(a, b)</code> takes two centred boxes (<code>{ x, y, hw, hh }</code>) and returns <code>true</code> when they overlap: the gap between their centres is less than the sum of their half-widths across, <em>and</em> less than the sum of their half-heights down. Boxes that only touch edges don't overlap.",
    "<code>solidAt(garden, c, r)</code> is <code>true</code> when the tile at column <code>c</code>, row <code>r</code> is one of <code>solidTiles</code>, and also for anywhere outside the garden.",
    "<code>boxBlocked(garden, x, y, hw, hh)</code> checks every tile a box would cover. The columns run from <code>Math.floor((x - hw) / TS)</code> to <code>Math.floor((x + hw - 0.01) / TS)</code>, and the rows likewise with <code>y</code> and <code>hh</code> (the <code>- 0.01</code> means a box whose edge sits exactly on a tile boundary doesn't count the next tile). Going row by row, then column by column, it returns <code>{ c, r }</code> for the first solid tile, or <code>null</code> if none are.",
    "<code>move(garden, mower, dx, dy)</code> tries the horizontal step first: if the box at <code>x + dx</code> isn't blocked, it adds <code>dx</code> to <code>mower.x</code>. Then it does the same for <code>dy</code> from wherever the mower now is. It returns <code>{ x, y }</code>, each <code>true</code> if that axis was blocked. A step of 0 is never blocked.",
  ],
  tests: [
    {
      run: (t) => {
        const overlap = fn(t, "overlap");
        const a = { hh: 4, hw: 5, x: 20, y: 20 };
        expect(overlap(a, { hh: 4, hw: 5, x: 28, y: 22 }) === true, "Boxes 8 apart across with half-widths 5 + 5 should overlap.");
        expect(overlap(a, { hh: 4, hw: 5, x: 30, y: 20 }) === false, "Boxes exactly touching edges (10 apart, half-widths 5 + 5) shouldn't overlap.");
        expect(overlap(a, { hh: 4, hw: 5, x: 22, y: 29 }) === false, "Boxes 9 apart down with half-heights 4 + 4 shouldn't overlap.");
      },
      text: "<code>overlap</code> compares centre gaps with the sums of the half-sizes.",
    },
    {
      run: (t) => {
        const solidAt = fn(t, "solidAt");
        expect(solidAt(garden, 0, 0) === true && solidAt(garden, 3, 1) === true && solidAt(garden, 2, 3) === true, "Fence, flowers and trees are solid.");
        expect(solidAt(garden, 1, 1) === false && solidAt(garden, 4, 2) === false, "Lawn isn't solid.");
        expect(solidAt(garden, -1, 2) === true && solidAt(garden, 6, 2) === true && solidAt(garden, 2, 5) === true, "Anywhere outside the garden counts as solid.");
      },
      text: "<code>solidAt</code> knows the fence, flowers and trees, and that outside is solid.",
    },
    {
      run: (t) => {
        const boxBlocked = fn(t, "boxBlocked");
        expect(boxBlocked(garden, 40, 40, 5, 4) === null, "A small box in the middle of the lawn at (40, 40) isn't blocked.");
        const hit = boxBlocked(garden, 48, 24, 5, 4);
        expect(hit && hit.c === 3 && hit.r === 1, "A box at (48, 24) covers the flower bed at column 3, row 1.");
      },
      text: "<code>boxBlocked</code> returns the solid tile a box covers.",
    },
    {
      run: (t) => {
        const boxBlocked = fn(t, "boxBlocked");
        // Right edge at exactly x = 48, the left side of the flower column.
        expect(boxBlocked(garden, 43, 24, 5, 4) === null, "A box whose right edge sits exactly on the flower bed's left edge isn't blocked.");
        expect(boxBlocked(garden, 43.5, 24, 5, 4) !== null, "Half a pixel further and it is.");
      },
      text: "A box that only touches a solid tile's edge isn't blocked.",
    },
    {
      run: (t) => {
        const boxBlocked = fn(t, "boxBlocked");
        // Covers columns 2 and 3 and rows 0 and 1: the fence comes first.
        const hit = boxBlocked(garden, 48, 16, 5, 4);
        return sameObject(hit, { c: 2, r: 0 });
      },
      text: "When several tiles are solid, it reports the first, going row by row.",
    },
    {
      run: (t) => {
        const move = fn(t, "move");
        const mower = { hh: 4, hw: 5, x: 40, y: 40 };
        const hit = move(garden, mower, 1.5, -1);
        expect(sameObject(hit, { x: false, y: false }), "A free move should return { x: false, y: false }.");
        expect(mower.x === 41.5 && mower.y === 39, "The mower should move to (41.5, 39).");
      },
      text: "<code>move</code> moves the mower when the way is clear.",
    },
    {
      run: (t) => {
        const move = fn(t, "move");
        // Just left of the flower bed; pushing right and down at once.
        const mower = { hh: 4, hw: 5, x: 42, y: 24 };
        const hit = move(garden, mower, 2, 2);
        expect(hit && hit.x === true && hit.y === false, "Right is blocked by the flowers but down is free: { x: true, y: false }.");
        expect(mower.x === 42 && mower.y === 26, "The mower should stay at x = 42 but slide down to y = 26.");
      },
      text: "Blocked on one axis, the mower still slides along the other.",
    },
    {
      run: (t) => {
        const move = fn(t, "move");
        // Tucked into the top-left corner of the lawn.
        const mower = { hh: 4, hw: 5, x: 21, y: 20 };
        const hit = move(garden, mower, -1, -1);
        expect(hit && hit.x === true && hit.y === true, "Pushing into a corner blocks both axes.");
        expect(mower.x === 21 && mower.y === 20, "The mower shouldn't move at all.");
        const still = move(garden, mower, 0, 0);
        return sameObject(still, { x: false, y: false });
      },
      text: "In a corner, both axes are blocked; a step of 0 is never blocked.",
    },
  ],
  title: "Robot Lawnmower",
};
