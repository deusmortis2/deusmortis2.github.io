// Lab: warehouse parcel labels and door badges, practising the chess
// engine's bit tricks: several small numbers packed into one integer with
// << and |, read back with >> and &, and a set of yes/no rights as bits.
import { expect, fn } from "./checks.js";

export default {
  firstTab: "js",
  intro: `
    <p>A warehouse prints a barcode on every parcel. The barcode holds one
    whole number, so four facts have to share it, the same way the arcade's
    chess engine packs a whole move into one integer:</p>
    <ul>
      <li><strong>aisle</strong>, 0 to 127, in the lowest 7 bits</li>
      <li><strong>shelf</strong>, 0 to 127, in the next 7 bits (shifted left by 7)</li>
      <li><strong>size</strong>, 0 to 7, in the next 3 bits (shifted left by 14)</li>
      <li><strong>rush</strong>, 0 to 3, in the top 2 bits (shifted left by 17)</li>
    </ul>
    <p>Staff badges work like the engine's castling rights: each door is one
    bit (<code>1</code> loading bay, <code>2</code> cold store,
    <code>4</code> office, <code>8</code> roof) and a badge is those bits
    added together. Write each function as a top-level
    <strong>function declaration</strong>.</p>`,
  solution: {
    css: "",
    html: `<h1>Warehouse Labels</h1>
`,
    js: `const loadingBay = 1;
const coldStore = 2;
const office = 4;
const roof = 8;

function packLabel(aisle, shelf, size, rush) {
  return aisle | (shelf << 7) | (size << 14) | (rush << 17);
}

function aisleOf(label) {
  return label & 127;
}

function shelfOf(label) {
  return (label >> 7) & 127;
}

function sizeOf(label) {
  return (label >> 14) & 7;
}

function rushOf(label) {
  return (label >> 17) & 3;
}

function canOpen(badge, door) {
  return (badge & door) !== 0;
}

function grant(badge, door) {
  return badge | door;
}

function revoke(badge, door) {
  return badge & ~door;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Warehouse Labels</h1>
<p>Bonus: a form that packs a label and shows its number.</p>
`,
    js: `// One bit per door.
const loadingBay = 1;
const coldStore = 2;
const office = 4;
const roof = 8;

function packLabel(aisle, shelf, size, rush) {
}

function aisleOf(label) {
}

function shelfOf(label) {
}

function sizeOf(label) {
}

function rushOf(label) {
}

function canOpen(badge, door) {
}

function grant(badge, door) {
}

function revoke(badge, door) {
}
`,
  },
  stories: [
    "<code>packLabel(aisle, shelf, size, rush)</code> returns one number holding all four, using <code>&lt;&lt;</code> to move each into place and <code>|</code> to combine them.",
    "<code>aisleOf</code>, <code>shelfOf</code>, <code>sizeOf</code> and <code>rushOf</code> each take a label and return their own part, using <code>&gt;&gt;</code> to move it back down and <code>&amp;</code> with a mask (<code>127</code>, <code>7</code> or <code>3</code>) to drop everything else.",
    "<code>canOpen(badge, door)</code> returns <code>true</code> if the badge has that door's bit.",
    "<code>grant(badge, door)</code> returns the badge with that door's bit added (granting it twice changes nothing).",
    "<code>revoke(badge, door)</code> returns the badge with that door's bit removed, using <code>&amp; ~door</code> (revoking a door it never had changes nothing).",
  ],
  tests: [
    {
      run: (t) => {
        const packLabel = fn(t, "packLabel");
        const got = packLabel(5, 3, 2, 1);
        expect(
          got === 164229,
          `packLabel(5, 3, 2, 1) should be 5 + 3 * 128 + 2 * 16384 + 1 * 131072 = 164229, not ${got}.`,
        );
        expect(packLabel(0, 0, 0, 0) === 0, "packLabel(0, 0, 0, 0) should be 0.");
        expect(
          packLabel(127, 127, 7, 3) === 524287,
          "packLabel(127, 127, 7, 3) should fill all 19 bits: 524287.",
        );
      },
      text: "<code>packLabel</code> puts each part in its own bits.",
    },
    {
      run: (t) => {
        const label = 164229;
        const parts = ["aisleOf", "shelfOf", "sizeOf", "rushOf"].map((name) => {
          return fn(t, name)(label);
        });
        expect(
          parts.join(",") === "5,3,2,1",
          `Label 164229 should read back as aisle 5, shelf 3, size 2, rush 1. Got ${parts.join(", ")}.`,
        );
      },
      text: "The four readers take label 164229 apart into 5, 3, 2 and 1.",
    },
    {
      run: (t) => {
        const packLabel = fn(t, "packLabel");
        const readers = ["aisleOf", "shelfOf", "sizeOf", "rushOf"].map((name) => {
          return fn(t, name);
        });
        const cases = [[127, 0, 0, 0], [0, 127, 0, 0], [0, 0, 7, 0], [0, 0, 0, 3],
          [64, 1, 7, 2], [1, 126, 3, 3], [99, 42, 5, 0]];
        cases.forEach((parts) => {
          const label = packLabel(...parts);
          const back = readers.map((read) => read(label));
          expect(
            back.join(",") === parts.join(","),
            `packLabel(${parts.join(", ")}) read back as ${back.join(", ")}. ` +
              "Check each reader's shift and mask.",
          );
        });
      },
      text: "Packing then reading gives back exactly what went in, even at the largest values.",
    },
    {
      run: (t) => {
        const canOpen = fn(t, "canOpen");
        const badge = 1 | 4;
        expect(
          canOpen(badge, 1) === true && canOpen(badge, 4) === true,
          "A badge of 5 (loading bay + office) should open doors 1 and 4.",
        );
        expect(
          canOpen(badge, 2) === false && canOpen(badge, 8) === false,
          "A badge of 5 shouldn't open the cold store (2) or the roof (8).",
        );
      },
      text: "<code>canOpen</code> checks one bit and returns a true or false.",
    },
    {
      run: (t) => {
        const grant = fn(t, "grant");
        expect(grant(5, 2) === 7, `grant(5, 2) should be 7, not ${grant(5, 2)}.`);
        expect(grant(5, 4) === 5, `grant(5, 4) should stay 5, not ${grant(5, 4)}.`);
        expect(grant(0, 8) === 8, `grant(0, 8) should be 8, not ${grant(0, 8)}.`);
      },
      text: "<code>grant</code> adds a door, and granting one twice changes nothing.",
    },
    {
      run: (t) => {
        const revoke = fn(t, "revoke");
        expect(revoke(15, 4) === 11, `revoke(15, 4) should be 11, not ${revoke(15, 4)}.`);
        expect(revoke(5, 2) === 5, `revoke(5, 2) should stay 5, not ${revoke(5, 2)}.`);
        expect(revoke(revoke(15, 1), 8) === 6, "Revoking 1 then 8 from 15 should leave 6.");
      },
      text: "<code>revoke</code> removes a door, and revoking one the badge never had changes nothing.",
    },
  ],
  title: "Warehouse Labels",
};
