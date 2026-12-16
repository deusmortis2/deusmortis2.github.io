// Lab: a museum's galleries as text rows and a list of doorways,
// practising Hollowcrown's room templates, tile lookups and room links.
import { expect, fn, sameList } from "./checks.js";

const gallery = [
  "########",
  "#..D...#",
  "#......#",
  "#.,,,,.#",
  "#...D..#",
  "########",
];

const museumLinks = [
  ["hall", 3, "egypt"],
  ["hall", 1, "dinos", "locked"],
  ["egypt", 1, "gems"],
  ["dinos", 3, "gems"],
];

const rowsOf = (grid) => grid.map((row) => row.join(""));

export default {
  firstTab: "js",
  intro: `
    <p>A natural history museum wants a simple map for its app. Each gallery
    is drawn as rows of text, just like Hollowcrown's room templates:
    <code>#</code> is a wall, <code>.</code> is floor, <code>,</code> is
    carpet, <code>D</code> is a display case and <code>S</code> is a
    staircase. Galleries are joined by doorways in a list that names each
    link only once.</p>
    <p>Directions are numbers, in the game's order: <strong>0 down, 1 up,
    2 left, 3 right</strong>. Write each function as a top-level
    <strong>function declaration</strong>. The <code>legend</code> and
    <code>doorways</code> data in the starter are yours to use.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Museum Floor Plan</h1>
`,
    js: `const legend = {
  "#": { solid: true },
  ".": {},
  ",": {},
  "D": { solid: true },
  "S": { stairs: true },
};

const doorways = {
  0: [[3, 5], [4, 5]],
  1: [[3, 0], [4, 0]],
  2: [[0, 2], [0, 3]],
  3: [[7, 2], [7, 3]],
};

function parseRoom(rows) {
  return rows.map((row) => row.split(""));
}

function tileAt(grid, c, r) {
  if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) return "#";
  return grid[r][c];
}

function isSolid(ch) {
  const info = legend[ch];
  return !info || Boolean(info.solid);
}

function opposite(dir) {
  return [1, 0, 3, 2][dir];
}

function linksOf(links, id) {
  const out = {};
  links.forEach((link) => {
    const [a, dir, b, type] = link;
    if (a === id) out[dir] = { to: b, type: type || "open" };
    if (b === id) out[opposite(dir)] = { to: a, type: type || "open" };
  });
  return out;
}

function carveDoors(grid, roomLinks) {
  Object.keys(roomLinks).forEach((dir) => {
    const ch = roomLinks[dir].type === "locked" ? "l" : ".";
    doorways[dir].forEach(([c, r]) => { grid[r][c] = ch; });
  });
  return grid;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Museum Floor Plan</h1>
<p>Bonus: draw a gallery here with coloured squares.</p>
`,
    js: `// What each character means. A character that isn't here is solid.
const legend = {
  "#": { solid: true },
  ".": {},
  ",": {},
  "D": { solid: true },
  "S": { stairs: true },
};

// The wall cells each doorway replaces, by direction, as [column, row].
// Every gallery is 8 columns by 6 rows.
const doorways = {
  0: [[3, 5], [4, 5]],
  1: [[3, 0], [4, 0]],
  2: [[0, 2], [0, 3]],
  3: [[7, 2], [7, 3]],
};

function parseRoom(rows) {
}

function tileAt(grid, c, r) {
}

function isSolid(ch) {
}

function opposite(dir) {
}

function linksOf(links, id) {
}

function carveDoors(grid, roomLinks) {
}
`,
  },
  stories: [
    "<code>parseRoom(rows)</code> turns an array of strings into a <strong>grid</strong>: an array of rows, each an array of one-character strings, so <code>grid[r][c]</code> is the tile at column <code>c</code>, row <code>r</code>. Each call makes brand-new arrays.",
    "<code>tileAt(grid, c, r)</code> returns that tile, or <code>\"#\"</code> for any position outside the grid, so the edge of the map behaves like a wall.",
    "<code>isSolid(ch)</code> is <code>true</code> when <code>legend</code> marks the character <code>solid</code>, and also for any character the legend doesn't know (the safe choice). Otherwise it's <code>false</code>.",
    "<code>opposite(dir)</code> gives the reverse direction: down and up swap (0 and 1), and so do left and right (2 and 3).",
    "<code>linksOf(links, id)</code> takes the museum's list of links, each <code>[a, dir, b]</code> or <code>[a, dir, b, type]</code>, meaning \"leave gallery <code>a</code> in direction <code>dir</code> to reach <code>b</code>\". It returns an object keyed by direction, with <code>{ to, type }</code> for each exit of gallery <code>id</code>. A link also works backwards: gallery <code>b</code> gets an exit in the <code>opposite</code> direction leading to <code>a</code>. <code>type</code> is <code>\"open\"</code> when the link doesn't give one.",
    "<code>carveDoors(grid, roomLinks)</code> takes a grid and the result of <code>linksOf</code>, and replaces the wall cells listed in <code>doorways</code> for each exit with <code>\".\"</code> (or <code>\"l\"</code>, a locked door, when the link's type is <code>\"locked\"</code>). It changes the grid it was given and returns it.",
  ],
  tests: [
    {
      run: (t) => {
        const parseRoom = fn(t, "parseRoom");
        const grid = parseRoom(gallery);
        expect(Array.isArray(grid) && grid.length === 6, "parseRoom should return one array per row (6 here).");
        expect(Array.isArray(grid[0]) && grid[0].length === 8, "Each row should be an array of 8 characters.");
        expect(grid[1][3] === "D" && grid[3][2] === ",", "grid[1][3] should be \"D\" (row 1, column 3).");
        expect(parseRoom(gallery) !== grid, "Each call should make new arrays.");
      },
      text: "<code>parseRoom</code> turns rows of text into a grid of characters.",
    },
    {
      run: (t) => {
        const parseRoom = fn(t, "parseRoom");
        const tileAt = fn(t, "tileAt");
        const grid = parseRoom(gallery);
        return tileAt(grid, 3, 1) === "D" && tileAt(grid, 1, 1) === "." &&
          tileAt(grid, 7, 5) === "#" && tileAt(grid, 2, 3) === ",";
      },
      text: "<code>tileAt</code> reads the tile at a column and row.",
    },
    {
      run: (t) => {
        const parseRoom = fn(t, "parseRoom");
        const tileAt = fn(t, "tileAt");
        const grid = parseRoom(gallery);
        return tileAt(grid, -1, 2) === "#" && tileAt(grid, 8, 2) === "#" &&
          tileAt(grid, 3, -1) === "#" && tileAt(grid, 3, 6) === "#";
      },
      text: "Outside the grid, <code>tileAt</code> gives <code>\"#\"</code>.",
    },
    {
      run: (t) => {
        const isSolid = fn(t, "isSolid");
        expect(isSolid("#") === true && isSolid("D") === true, "Walls and display cases are solid.");
        expect(isSolid(".") === false && isSolid(",") === false && isSolid("S") === false, "Floor, carpet and stairs aren't solid (return false, not undefined).");
        expect(isSolid("?") === true && isSolid("x") === true, "Characters missing from the legend should count as solid.");
      },
      text: "<code>isSolid</code> follows the legend, and unknown characters are solid.",
    },
    {
      run: (t) => {
        const opposite = fn(t, "opposite");
        return opposite(0) === 1 && opposite(1) === 0 &&
          opposite(2) === 3 && opposite(3) === 2;
      },
      text: "<code>opposite</code> swaps down with up and left with right.",
    },
    {
      run: (t) => {
        const linksOf = fn(t, "linksOf");
        const hall = linksOf(museumLinks, "hall");
        expect(hall && hall[3] && hall[3].to === "egypt" && hall[3].type === "open", "The hall's right exit (3) should lead to egypt, type \"open\".");
        expect(hall[1] && hall[1].to === "dinos" && hall[1].type === "locked", "The hall's up exit (1) should lead to dinos, type \"locked\".");
        expect(sameList(Object.keys(hall).sort(), ["1", "3"]), "The hall should have exactly two exits.");
      },
      text: "<code>linksOf</code> finds a gallery's exits in the links where it comes first.",
    },
    {
      run: (t) => {
        const linksOf = fn(t, "linksOf");
        const egypt = linksOf(museumLinks, "egypt");
        expect(egypt[2] && egypt[2].to === "hall", "Egypt should get a left exit (2) back to the hall.");
        expect(egypt[1] && egypt[1].to === "gems", "Egypt's up exit (1) should lead to gems.");
        const gems = linksOf(museumLinks, "gems");
        expect(gems[0] && gems[0].to === "egypt" && gems[2] && gems[2].to === "dinos", "Gems should have a down exit to egypt and a left exit to dinos.");
        const dinos = linksOf(museumLinks, "dinos");
        expect(dinos[0] && dinos[0].type === "locked", "A link's type works backwards too: dinos' down exit is locked.");
        expect(sameList(Object.keys(linksOf(museumLinks, "shop")), []), "A gallery with no links gets an empty object.");
      },
      text: "Links work backwards too, in the opposite direction.",
    },
    {
      run: (t) => {
        const parseRoom = fn(t, "parseRoom");
        const linksOf = fn(t, "linksOf");
        const carveDoors = fn(t, "carveDoors");
        const grid = parseRoom(gallery);
        const out = carveDoors(grid, linksOf(museumLinks, "hall"));
        expect(out === grid, "carveDoors should change the grid it's given and return it.");
        const rows = rowsOf(grid);
        expect(rows[2] === "#......." && rows[3] === "#.,,,,..", "The right exit should open cells (7, 2) and (7, 3).");
        expect(rows[0] === "###ll###", "The locked up exit should become \"l\" at (3, 0) and (4, 0).");
        expect(rows[5] === "########", "Walls with no exit stay as they were.");
      },
      text: "<code>carveDoors</code> opens a doorway for each exit, and marks locked ones with <code>\"l\"</code>.",
    },
  ],
  title: "Museum Floor Plan",
};
