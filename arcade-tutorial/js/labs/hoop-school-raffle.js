// Lab: a school fair raffle, practising the random helpers from Homegrown
// Basketball's rng.js: a whole number in a range, a pick from a list, a
// weighted pick and a fair shuffle, all taking the random function as a
// parameter so tests can control every roll.
import { expect, fn, sameList, sequence } from "./checks.js";

// A fake random function that also counts how often it was called.
function counted(...values) {
  const next = sequence(...values);
  const rng = () => {
    rng.calls += 1;
    return next();
  };
  rng.calls = 0;
  return rng;
}

export default {
  firstTab: "js",
  intro: `
    <p>The school fair is running a raffle. Families buy tickets, the
    head teacher draws winners, and the prizes are handed out in a random
    order. Every bit of luck comes from one <strong>random
    function</strong>, <code>rng</code>, that returns a number from 0 up
    to (but not including) 1, just like <code>Math.random</code>.</p>
    <p>These are the helpers Homegrown Basketball keeps in
    <code>rng.js</code>. Each one takes <code>rng</code> as its first
    parameter instead of calling <code>Math.random</code> itself, so the
    tests can hand in a fake that returns exactly the numbers they want.
    Write each as a top-level <strong>function declaration</strong>.
    There's no preview to build: the tests check the functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>School Fair Raffle</h1>
`,
    js: `function randInt(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function weighted(rng, weights) {
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) return 0;
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= Math.max(0, weights[i]);
    if (roll < 0) return i;
  }
  return weights.length - 1;
}

function shuffle(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>School Fair Raffle</h1>
<p>Bonus: add a Draw button that uses Math.random to pick a winner.</p>
`,
    js: `// rng is a function like Math.random: each call gives a number from 0
// up to (but not including) 1.

function randInt(rng, low, high) {
}

function pick(rng, list) {
}

function weighted(rng, weights) {
}

function shuffle(rng, list) {
}
`,
  },
  stories: [
    "<code>randInt(rng, low, high)</code> returns a whole number from <code>low</code> to <code>high</code>, <strong>both included</strong>, using one call to <code>rng()</code>: <code>low + Math.floor(rng() * (high - low + 1))</code>.",
    "<code>pick(rng, list)</code> returns one item of <code>list</code>, chosen with one call to <code>rng()</code>.",
    "<code>weighted(rng, weights)</code> picks an <strong>index</strong> into <code>weights</code> (a family's ticket count, say), so bigger weights win more often. Treat any negative weight as 0. Add up the total; if it's 0 or less, return 0 without calling <code>rng()</code>. Otherwise make <code>roll = rng() * total</code>, walk the list subtracting each weight, and return the first index where <code>roll</code> drops <strong>below</strong> 0. If none does (rounding), return the last index.",
    "<code>shuffle(rng, list)</code> returns a <strong>new</strong> array with the same items in a random order, leaving <code>list</code> untouched. Use the Fisher-Yates shuffle: copy the list, then for <code>i</code> from the last index down to 1, pick <code>j = Math.floor(rng() * (i + 1))</code> and swap the items at <code>i</code> and <code>j</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const randInt = fn(t, "randInt");
        const cases = [[0, 1, 6, 1], [0.999, 1, 6, 6], [0.5, 1, 6, 4], [0.25, 10, 13, 11]];
        cases.forEach(([roll, low, high, want]) => {
          const got = randInt(sequence(roll), low, high);
          expect(
            got === want,
            `With rng() giving ${roll}, randInt(rng, ${low}, ${high}) ` +
              `should be ${want}, not ${got}.`,
          );
        });
      },
      text: "<code>randInt</code> covers its whole range, both ends included: a roll of 0 gives <code>low</code> and 0.999 gives <code>high</code>.",
    },
    {
      run: (t) => {
        const pick = fn(t, "pick");
        const prizes = ["teddy", "cake", "kite"];
        expect(pick(sequence(0), prizes) === "teddy", "A roll of 0 should pick the first prize.");
        expect(pick(sequence(0.5), prizes) === "cake", "A roll of 0.5 should pick the middle prize.");
        expect(pick(sequence(0.99), prizes) === "kite", "A roll of 0.99 should pick the last prize.");
      },
      text: "<code>pick</code> can return every item of the list, first to last.",
    },
    {
      run: (t) => {
        const weighted = fn(t, "weighted");
        // Tickets: Patel 5, Okafor 3, Byrne 2 (a total of 10).
        const tickets = [5, 3, 2];
        const cases = [[0, 0], [0.49, 0], [0.5, 1], [0.79, 1], [0.8, 2], [0.99, 2]];
        cases.forEach(([roll, want]) => {
          const got = weighted(sequence(roll), tickets);
          expect(
            got === want,
            `Tickets [5, 3, 2] with a roll of ${roll} should pick index ` +
              `${want}, not ${got}.`,
          );
        });
      },
      text: "With tickets <code>[5, 3, 2]</code>, rolls below 0.5 pick index 0, from 0.5 to below 0.8 index 1, and the rest index 2.",
    },
    {
      run: (t) => {
        const weighted = fn(t, "weighted");
        const got = weighted(sequence(0.3), [-4, 2, 0, 2]);
        expect(
          got === 1,
          `Negative weights count as 0: [-4, 2, 0, 2] with a roll of 0.3 ` +
            `should pick index 1, not ${got}.`,
        );
        const zero = weighted(sequence(0.9), [4, 0, 1]);
        expect(zero === 2, "A weight of 0 can never be picked: [4, 0, 1] with 0.9 should pick index 2.");
      },
      text: "Negative and zero weights are never picked.",
    },
    {
      run: (t) => {
        const weighted = fn(t, "weighted");
        const rng = counted();
        const got = weighted(rng, [0, 0, -1]);
        expect(got === 0, `With no tickets sold at all, weighted should return 0, not ${got}.`);
        expect(rng.calls === 0, "With nothing to pick from, weighted shouldn't call rng() at all.");
        const once = counted(0.6);
        weighted(once, [1, 1, 1]);
        expect(once.calls === 1, `weighted should call rng() exactly once, not ${once.calls} times.`);
      },
      text: "<code>weighted</code> returns 0 without rolling when every weight is 0 or less, and otherwise rolls exactly once.",
    },
    {
      run: (t) => {
        const shuffle = fn(t, "shuffle");
        const prizes = ["teddy", "cake", "kite", "book"];
        const got = shuffle(sequence(0, 0, 0), prizes);
        expect(
          Array.isArray(got) && sameList(got, ["cake", "kite", "book", "teddy"]),
          "With every roll 0, Fisher-Yates swaps index 3 with 0, then 2 " +
            "with 0, then 1 with 0, giving [cake, kite, book, teddy], not " +
            `${JSON.stringify(got)}.`,
        );
        const same = shuffle(sequence(0.99, 0.99, 0.99), prizes);
        expect(
          sameList(same, prizes),
          "With every roll 0.99, each item swaps with itself, so the order " +
            `stays the same, not ${JSON.stringify(same)}.`,
        );
      },
      text: "<code>shuffle</code> follows Fisher-Yates exactly: all rolls of 0 turn <code>[teddy, cake, kite, book]</code> into <code>[cake, kite, book, teddy]</code>.",
    },
    {
      run: (t) => {
        const shuffle = fn(t, "shuffle");
        const prizes = ["teddy", "cake", "kite", "book", "scarf"];
        const rng = counted(0.1, 0.7, 0.4, 0.2);
        const got = shuffle(rng, prizes);
        expect(
          sameList(prizes, ["teddy", "cake", "kite", "book", "scarf"]),
          "shuffle changed the list it was given. Copy it first with [...list].",
        );
        expect(got !== prizes, "shuffle should return a new array, not the one it was given.");
        expect(
          sameList([...got].sort(), [...prizes].sort()),
          "The shuffled list should hold exactly the same prizes.",
        );
        expect(
          rng.calls === 4,
          `Five prizes need exactly four rolls, not ${rng.calls}.`,
        );
      },
      text: "<code>shuffle</code> leaves the original list alone, keeps every item, and rolls once per swap (four rolls for five prizes).",
    },
  ],
};
