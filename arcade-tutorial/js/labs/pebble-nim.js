// Lab: a perfect (and imperfect) opponent for a pebble game, practising
// recursion, max/min search and the tic-tac-toe CPU's deliberate mistakes.
import { expect, fn, sameList, sequence } from "./checks.js";

export default {
  firstTab: "js",
  intro: `
    <p><em>Pebbles</em> is a two-player game. There's one pile of pebbles.
    On your turn you take 1, 2 or 3 of them (never more than are left).
    Whoever takes the <strong>last</strong> pebble wins.</p>
    <p>Write a CPU for it the way the arcade's tic-tac-toe CPU works: search
    every possible future with recursion, play the best move, but blunder
    on purpose some of the time. As in the Bingo lab, write each function as
    a top-level <strong>function declaration</strong> so the tests can find
    it. Building a playable page is a bonus; the tests only check the
    functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Pebbles</h1>
`,
    js: `function legalTakes(pebbles) {
  return [1, 2, 3].filter((take) => take <= pebbles);
}

function outcome(pebbles, cpuToMove) {
  if (pebbles === 0) return cpuToMove ? -1 : 1;
  const results = legalTakes(pebbles).map((take) => {
    return outcome(pebbles - take, !cpuToMove);
  });
  return cpuToMove ? Math.max(...results) : Math.min(...results);
}

function bestTakes(pebbles) {
  const scored = legalTakes(pebbles).map((take) => {
    return { score: outcome(pebbles - take, false), take };
  });
  const best = Math.max(...scored.map((s) => s.score));
  return scored.filter((s) => s.score === best).map((s) => s.take);
}

function cpuTake(pebbles, mistakeChance, random = Math.random) {
  const best = bestTakes(pebbles);
  const worse = legalTakes(pebbles).filter((take) => !best.includes(take));
  const blunder = random() < mistakeChance && worse.length > 0;
  const options = blunder ? worse : best;
  return options[Math.floor(random() * options.length)];
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Pebbles</h1>
<p>Bonus: build a page here to play against cpuTake().</p>
`,
    js: `// Take 1, 2 or 3 pebbles each turn. Whoever takes the last pebble wins.

function legalTakes(pebbles) {
}

function outcome(pebbles, cpuToMove) {
}

function bestTakes(pebbles) {
}

function cpuTake(pebbles, mistakeChance, random = Math.random) {
}
`,
  },
  stories: [
    "<code>legalTakes(pebbles)</code> returns the takes allowed from a pile: <code>[1, 2, 3]</code>, without any that are bigger than the pile.",
    "<code>outcome(pebbles, cpuToMove)</code> returns <code>1</code> if the CPU wins with perfect play from here, and <code>-1</code> if it loses. <code>cpuToMove</code> says whose turn it is. A pile of 0 means the game is over and whoever moved <em>last</em> won it. Use recursion: the CPU picks the best result for itself, and the other player picks the worst one for the CPU.",
    "<code>bestTakes(pebbles)</code> returns every take for the CPU (to move now) that has the best outcome, smallest first.",
    "<code>cpuTake(pebbles, mistakeChance, random)</code> picks the CPU's move like <code>chooseCpuMove</code>: call <code>random()</code> once; if it's below <code>mistakeChance</code> and there are legal takes that aren't best, the options are those worse takes, otherwise the best ones. Then call <code>random()</code> once more to pick from the options with <code>Math.floor(random() * options.length)</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const legalTakes = fn(t, "legalTakes");
        [[10, [1, 2, 3]], [3, [1, 2, 3]], [2, [1, 2]], [1, [1]]].forEach(
          ([pile, want]) => {
            const got = legalTakes(pile);
            expect(
              sameList(got, want),
              `legalTakes(${pile}) should be [${want}], not ` +
                `${JSON.stringify(got)}.`,
            );
          },
        );
      },
      text: "<code>legalTakes</code> gives <code>[1, 2, 3]</code> for big piles, <code>[1, 2]</code> for 2 and <code>[1]</code> for 1.",
    },
    {
      run: (t) => {
        const outcome = fn(t, "outcome");
        expect(
          outcome(0, true) === -1,
          "outcome(0, true) should be -1: the other player took the last " +
            "pebble.",
        );
        expect(
          outcome(0, false) === 1,
          "outcome(0, false) should be 1: the CPU took the last pebble.",
        );
      },
      text: "An empty pile is a finished game: <code>outcome(0, true)</code> is <code>-1</code> (the other player took the last pebble) and <code>outcome(0, false)</code> is <code>1</code>.",
    },
    {
      run: (t) => {
        const outcome = fn(t, "outcome");
        [[1, true, 1], [3, true, 1], [4, true, -1], [4, false, 1], [5, false, -1]]
          .forEach(([pile, cpu, want]) => {
            const got = outcome(pile, cpu);
            expect(
              got === want,
              `outcome(${pile}, ${cpu}) should be ${want}, not ${got}.`,
            );
          });
      },
      text: "<code>outcome</code> scores small piles correctly for both players.",
    },
    {
      run: (t) => {
        const outcome = fn(t, "outcome");
        Array.from({ length: 16 }, (_, i) => i + 1).forEach((n) => {
          const want = n % 4 === 0 ? -1 : 1;
          const got = outcome(n, true);
          expect(
            got === want,
            `outcome(${n}, true) should be ${want}, not ${got}.`,
          );
        });
      },
      text: "From 1 to 16 pebbles, the CPU to move loses exactly when the pile is a multiple of 4.",
    },
    {
      run: (t) => {
        const bestTakes = fn(t, "bestTakes");
        [[5, [1]], [6, [2]], [7, [3]], [13, [1]]].forEach(([pile, want]) => {
          const got = bestTakes(pile);
          expect(
            sameList(got, want),
            `bestTakes(${pile}) should be [${want}], not ` +
              `${JSON.stringify(got)}.`,
          );
        });
      },
      text: "<code>bestTakes</code> finds the one winning take: 5 → <code>[1]</code>, 6 → <code>[2]</code>, 7 → <code>[3]</code>, 13 → <code>[1]</code>.",
    },
    {
      run: (t) => {
        const got = fn(t, "bestTakes")(8);
        expect(
          sameList(got, [1, 2, 3]),
          `bestTakes(8) should be [1, 2, 3], not ${JSON.stringify(got)}. ` +
            "Keep every take that ties for the best outcome.",
        );
      },
      text: "When every take loses, they're all equally best: <code>bestTakes(8)</code> is <code>[1, 2, 3]</code>.",
    },
    {
      run: (t) => {
        const cpuTake = fn(t, "cpuTake");
        expect(
          cpuTake(5, 0.2, sequence(0.5, 0.9)) === 1,
          "With a first roll of 0.5 (no blunder), cpuTake(5, 0.2) should " +
            "play the best take, 1.",
        );
        expect(
          cpuTake(6, 0, sequence(0, 0.99)) === 2,
          "With a mistakeChance of 0, cpuTake(6, 0) should never blunder: " +
            "expected 2.",
        );
      },
      text: "Without a blunder, <code>cpuTake</code> plays a best take.",
    },
    {
      run: (t) => {
        const cpuTake = fn(t, "cpuTake");
        expect(
          cpuTake(5, 0.2, sequence(0.1, 0.99)) === 3 &&
            cpuTake(5, 0.2, sequence(0.1, 0)) === 2,
          "On a blunder from 5 pebbles, the options are the worse takes " +
            "[2, 3], and the second roll picks one: 0.99 gives 3, 0 gives 2.",
        );
      },
      text: "On a blunder (first <code>random()</code> below <code>mistakeChance</code>), it picks from the worse takes using the second <code>random()</code>.",
    },
    {
      run: (t) => {
        const got = fn(t, "cpuTake")(8, 1, sequence(0, 0.5));
        expect(
          got === 2,
          `cpuTake(8, 1, ...) should fall back to the best takes and pick 2, ` +
            `not ${got}.`,
        );
      },
      text: "If there are no worse takes, a blunder falls back to the best ones: <code>cpuTake(8, 1, ...)</code> with a second roll of 0.5 is 2.",
    },
    {
      run: (t) => {
        const startedAt = performance.now();
        const best = fn(t, "bestTakes")(21);
        expect(
          sameList(best, [1]),
          `bestTakes(21) should be [1], not ${JSON.stringify(best)}.`,
        );
        expect(
          performance.now() - startedAt < 2000,
          "bestTakes(21) took over two seconds.",
        );
      },
      text: "<code>bestTakes(21)</code> is <code>[1]</code> and takes under two seconds.",
    },
  ],
};
