// Lab: a coach for a two-player card game, practising the chess search:
// negamax (one function for both players, flipping the sign each turn)
// and alpha-beta pruning, which skips moves that can't change the answer.
import { expect, fn } from "./checks.js";

// Small game trees. A number is a finished game, scored for the player
// who moved first (the one the coach is helping).
const small = [[3, 12, 8], [2, 4, 6], [14, 5, 2]];
const deep = [
  [[5, 6], [7, 4, 5]],
  [[8, 6], [7, 9]],
  [[1, 5], [9, 8], [6, 1]],
];
const lopsided = [[-2, 10], [5, [1, 9]], [[-4, 3], 0]];

export default {
  firstTab: "js",
  intro: `
    <p>In <em>Card Duel</em> two players take turns to lay a card, and every
    card changes what the other player can lay next. The coach app has
    worked out every way a short duel can go, as a <strong>game
    tree</strong> made of nested arrays:</p>
    <ul>
      <li>An <strong>array</strong> is a turn: each item is what happens
      after one of the cards the player could lay.</li>
      <li>A <strong>number</strong> is a finished duel: how many points the
      player who went first ends up ahead (negative if behind).</li>
    </ul>
    <p>So <code>[[3, 12], [2, 4]]</code> means: you choose the first or the
    second card, then your opponent chooses between two replies. Write the
    coach the way the arcade's chess engine searches: with
    <strong>negamax</strong>, and then with <strong>alpha-beta</strong> to
    skip work. Write each function as a top-level <strong>function
    declaration</strong>.</p>`,
  solution: {
    css: "",
    html: `<h1>Card Duel Coach</h1>
`,
    js: `function negamax(node, colour) {
  if (typeof node === "number") return colour * node;
  let best = -Infinity;
  for (const child of node) {
    const score = -negamax(child, -colour);
    if (score > best) best = score;
  }
  return best;
}

function alphaBeta(node, colour, alpha, beta, counter) {
  if (typeof node === "number") {
    counter.leaves += 1;
    return colour * node;
  }
  let best = -Infinity;
  for (const child of node) {
    const score = -alphaBeta(child, -colour, -beta, -alpha, counter);
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

function bestCard(tree) {
  let best = 0;
  let bestScore = -Infinity;
  tree.forEach((child, i) => {
    const score = -negamax(child, -1);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Card Duel Coach</h1>
<p>Bonus: show a tree and highlight the card the coach recommends.</p>
`,
    js: `// colour is 1 when it's the first player's turn and -1 when it's
// the other player's. Scores in the tree are for the first player.

function negamax(node, colour) {
}

function alphaBeta(node, colour, alpha, beta, counter) {
}

function bestCard(tree) {
}
`,
  },
  stories: [
    "<code>negamax(node, colour)</code> returns how good <code>node</code> is <em>for the player whose turn it is</em>. If <code>node</code> is a number, that's <code>colour * node</code>. Otherwise it's the biggest of <code>-negamax(child, -colour)</code> over the children: what's good for your opponent is bad for you.",
    "<code>alphaBeta(node, colour, alpha, beta, counter)</code> returns the same answer as <code>negamax</code> when called with <code>alpha</code> = <code>-Infinity</code> and <code>beta</code> = <code>Infinity</code>. It adds 1 to <code>counter.leaves</code> each time it reaches a number.",
    "For each child it scores <code>-alphaBeta(child, -colour, -beta, -alpha, counter)</code>, keeps the best score, raises <code>alpha</code> when a score beats it, and stops looking at the rest of the children as soon as <code>alpha &gt;= beta</code>. Children are tried in order, first to last.",
    "<code>bestCard(tree)</code> returns the index of the child that's best for the first player (the one with the highest <code>-negamax(child, -1)</code>), choosing the earliest on a tie.",
  ],
  tests: [
    {
      run: (t) => {
        const negamax = fn(t, "negamax");
        expect(negamax(7, 1) === 7, "A finished duel worth 7 is worth 7 to the first player.");
        expect(negamax(7, -1) === -7, "...and -7 to the other player: negamax(7, -1) should be -7.");
      },
      text: "A number is scored for whoever's turn it is.",
    },
    {
      run: (t) => {
        const negamax = fn(t, "negamax");
        expect(negamax([4, 9, 2], 1) === 9, "With one turn left, the first player takes the best: 9.");
        expect(negamax([4, 9, 2], -1) === -2, "If it's the other player's turn, they pick the 2 (the worst for the first player), which is worth -2 to them: negamax([4, 9, 2], -1) should be -2.");
        const got = negamax(small, 1);
        expect(got === 3, `negamax of the classic tree [[3, 12, 8], [2, 4, 6], [14, 5, 2]] should be 3, not ${got}.`);
      },
      text: "<code>negamax</code> picks the best for whoever is to move, and gets 3 on a two-turn tree.",
    },
    {
      run: (t) => {
        const negamax = fn(t, "negamax");
        const a = negamax(deep, 1);
        const b = negamax(lopsided, 1);
        expect(a === 8, `negamax on the three-turn tree should be 8, not ${a}.`);
        expect(b === 5, `negamax on the uneven tree (with turns of different lengths) should be 5, not ${b}.`);
      },
      text: "<code>negamax</code> works on deeper and uneven trees.",
    },
    {
      run: (t) => {
        const alphaBeta = fn(t, "alphaBeta");
        [[small, 3], [deep, 8], [lopsided, 5]].forEach(([tree, want]) => {
          const got = alphaBeta(tree, 1, -Infinity, Infinity, { leaves: 0 });
          expect(got === want, `alphaBeta(${JSON.stringify(tree)}) should be ${want}, the same as negamax, not ${got}.`);
        });
      },
      text: "<code>alphaBeta</code> gives the same answers as <code>negamax</code>.",
    },
    {
      run: (t) => {
        const alphaBeta = fn(t, "alphaBeta");
        const counter = { leaves: 0 };
        alphaBeta(small, 1, -Infinity, Infinity, counter);
        expect(
          counter.leaves === 7,
          `On [[3, 12, 8], [2, 4, 6], [14, 5, 2]], alpha-beta should look at 7 of the 9 finished duels, not ${counter.leaves}. ` +
            "After the 2 in the second group, that card can't beat 3, so 4 and 6 are skipped.",
        );
      },
      text: "Alpha-beta skips 2 of the 9 numbers on the classic tree.",
    },
    {
      run: (t) => {
        const alphaBeta = fn(t, "alphaBeta");
        const counter = { leaves: 0 };
        alphaBeta(deep, 1, -Infinity, Infinity, counter);
        expect(
          counter.leaves === 9,
          `On the three-turn tree alpha-beta should visit 9 of its 15 numbers, not ${counter.leaves}.`,
        );
      },
      text: "Alpha-beta visits 9 of 15 numbers on the three-turn tree.",
    },
    {
      run: (t) => {
        const bestCard = fn(t, "bestCard");
        expect(bestCard(small) === 0, `bestCard of the classic tree should be 0, not ${bestCard(small)}.`);
        expect(bestCard(deep) === 1, `bestCard of the three-turn tree should be 1, not ${bestCard(deep)}.`);
        expect(bestCard(lopsided) === 1, `bestCard of the uneven tree should be 1, not ${bestCard(lopsided)}.`);
        expect(bestCard([[1, 5], [1, 9]]) === 0, "On a tie, bestCard should choose the earliest card.");
      },
      text: "<code>bestCard</code> recommends the right card, and the earliest on a tie.",
    },
  ],
  title: "Card Duel Coach",
};
