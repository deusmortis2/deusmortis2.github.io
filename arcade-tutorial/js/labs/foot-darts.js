// Lab: a darts scorer, practising Homegrown Football's rules style: the
// situation is plain data, and a rule copies it, changes the copy and
// returns it with an outcome, never touching the original.
import { expect, fn, text } from "./checks.js";

const leg = (a, b, thrower = 0) => ({
  over: false,
  remaining: [a, b],
  thrower,
  winner: null,
});

async function visit(t, score, double) {
  t.$("#score").value = String(score);
  t.$("#double").checked = double;
  t.$("#enter").click();
  await t.wait(20);
}

export default {
  firstTab: "js",
  intro: `
    <p>In darts, each player starts a <em>leg</em> on 501 and takes it in
    turns to throw three darts (a <em>visit</em>). The visit's total comes
    off their score, and the first to reach exactly 0 wins. There's a
    catch: the last dart must land in a <strong>double</strong>, and a
    visit that would leave them below 0, on exactly 1, or on 0 without a
    double is a <strong>bust</strong>. Their score stays as it was.</p>
    <p>Write the scorer the way Homegrown Football writes
    <code>applyScrimmage</code>: the leg is a plain object, and
    <code>applyVisit(before, scored, double)</code> makes a
    <strong>copy</strong>, changes the copy and returns
    <code>{ leg, outcome }</code>. The leg you pass in must never change.
    As usual, write each function as a top-level function
    declaration.</p>`,
  solution: {
    css: `.scores {
  display: flex;
  gap: 24px;
  font: bold 32px sans-serif;
}
`,
    html: `<h1>Darts Scorer</h1>
<div class="scores">
  <p>Player 1: <span id="p0">501</span></p>
  <p>Player 2: <span id="p1">501</span></p>
</div>
<p id="status">Player 1 to throw</p>
<label>Visit total <input id="score" type="number" min="0" max="180"></label>
<label><input id="double" type="checkbox"> Finished on a double</label>
<button id="enter" type="button">Enter</button>
`,
    js: `function newLeg() {
  return { over: false, remaining: [501, 501], thrower: 0, winner: null };
}

function copyLeg(leg) {
  return { ...leg, remaining: [...leg.remaining] };
}

function applyVisit(before, scored, double) {
  const leg = copyLeg(before);
  if (leg.over) return { leg, outcome: "over" };
  const left = leg.remaining[leg.thrower] - scored;
  if (left < 0 || left === 1 || (left === 0 && !double)) {
    leg.thrower = 1 - leg.thrower;
    return { leg, outcome: "bust" };
  }
  leg.remaining[leg.thrower] = left;
  if (left === 0) {
    leg.over = true;
    leg.winner = leg.thrower;
    return { leg, outcome: "checkout" };
  }
  leg.thrower = 1 - leg.thrower;
  return { leg, outcome: "scored" };
}

function statusLabel(leg) {
  if (leg.over) return \`Player \${leg.winner + 1} wins!\`;
  return \`Player \${leg.thrower + 1} to throw\`;
}

let current = newLeg();

function render(leg) {
  document.getElementById("p0").textContent = leg.remaining[0];
  document.getElementById("p1").textContent = leg.remaining[1];
  document.getElementById("status").textContent = statusLabel(leg);
}

document.getElementById("enter").addEventListener("click", () => {
  const scored = Number(document.getElementById("score").value);
  const double = document.getElementById("double").checked;
  current = applyVisit(current, scored, double).leg;
  render(current);
});

render(current);
`,
  },
  starter: {
    css: `.scores {
  display: flex;
  gap: 24px;
  font: bold 32px sans-serif;
}
`,
    html: `<h1>Darts Scorer</h1>
<div class="scores">
  <p>Player 1: <span id="p0">501</span></p>
  <p>Player 2: <span id="p1">501</span></p>
</div>
<p id="status">Player 1 to throw</p>
<label>Visit total <input id="score" type="number" min="0" max="180"></label>
<label><input id="double" type="checkbox"> Finished on a double</label>
<button id="enter" type="button">Enter</button>
`,
    js: `// A leg: { over, remaining: [player 1, player 2], thrower (0 or 1), winner }

function newLeg() {
}

function copyLeg(leg) {
}

function applyVisit(before, scored, double) {
}

function statusLabel(leg) {
}

function render(leg) {
}
`,
  },
  stories: [
    "<code>newLeg()</code> returns a brand-new <code>{ over: false, remaining: [501, 501], thrower: 0, winner: null }</code> each time.",
    "<code>copyLeg(leg)</code> returns a copy whose <code>remaining</code> array is a new array too, so changing the copy never changes the original.",
    "<code>applyVisit(before, scored, double)</code> never changes <code>before</code>. It returns <code>{ leg, outcome }</code>, where <code>leg</code> is a changed copy.",
    "A normal visit takes <code>scored</code> off the thrower's remaining score and passes the darts to the other player: outcome <code>\"scored\"</code>.",
    "A bust (below 0, exactly 1, or 0 without a double) leaves both scores alone and passes the darts on: outcome <code>\"bust\"</code>.",
    "Reaching exactly 0 on a double sets the score to 0, <code>over</code> to <code>true</code> and <code>winner</code> to the thrower: outcome <code>\"checkout\"</code>. Once a leg is over, any visit returns an unchanged copy with outcome <code>\"over\"</code>.",
    "<code>statusLabel(leg)</code> says <code>Player 1 to throw</code> (or 2), or <code>Player 2 wins!</code> (or 1) when the leg is over.",
    "The page keeps one leg. <code>render(leg)</code> shows the scores in <code>#p0</code> and <code>#p1</code> and the status in <code>#status</code>. Clicking <code>#enter</code> applies a visit from <code>#score</code> and <code>#double</code>, then renders.",
  ],
  tests: [
    {
      run: (t) => {
        const newLeg = fn(t, "newLeg");
        const a = newLeg();
        const b = newLeg();
        expect(a && a !== b, "newLeg() should return a new object each call.");
        expect(
          a.remaining?.[0] === 501 && a.remaining[1] === 501 &&
            a.thrower === 0 && a.over === false && a.winner === null,
          "A new leg should be { over: false, remaining: [501, 501], thrower: 0, winner: null }.",
        );
        expect(a.remaining !== b.remaining, "Each new leg needs its own remaining array.");
      },
      text: "<code>newLeg()</code> returns a fresh leg on 501 each.",
    },
    {
      run: (t) => {
        const original = leg(301, 200, 1);
        const copy = fn(t, "copyLeg")(original);
        expect(copy && copy !== original, "copyLeg should return a new object.");
        copy.remaining[0] = 5;
        expect(
          original.remaining[0] === 301,
          "Changing the copy's remaining array changed the original. Copy the array too: [...leg.remaining].",
        );
        return copy.thrower === 1 && copy.remaining[1] === 200;
      },
      text: "<code>copyLeg</code> copies the leg and its <code>remaining</code> array.",
    },
    {
      run: (t) => {
        const before = leg(501, 501);
        const out = fn(t, "applyVisit")(before, 60, false);
        expect(out?.outcome === "scored", "A visit of 60 from 501 should be \"scored\".");
        expect(out.leg.remaining[0] === 441, "Player 1 should be on 441 after scoring 60.");
        expect(out.leg.thrower === 1, "The darts should pass to player 2 (thrower 1).");
        expect(
          before.remaining[0] === 501 && before.thrower === 0,
          "applyVisit changed the leg it was given. Work on a copy.",
        );
      },
      text: "A normal visit scores for the thrower, passes the darts on and leaves the original leg alone.",
    },
    {
      run: (t) => {
        const applyVisit = fn(t, "applyVisit");
        const cases = [
          [40, 41, true],
          [40, 39, true],
          [40, 40, false],
        ];
        return cases.every(([left, scored, double]) => {
          const out = applyVisit(leg(left, 300), scored, double);
          return out.outcome === "bust" && out.leg.remaining[0] === left &&
            out.leg.thrower === 1;
        });
      },
      text: "Going below 0, leaving 1, or reaching 0 without a double is a <code>\"bust\"</code>: the score stays and the darts pass on.",
    },
    {
      run: (t) => {
        const applyVisit = fn(t, "applyVisit");
        const out = applyVisit(leg(300, 32, 1), 32, true);
        expect(out?.outcome === "checkout", "32 off 32 on a double should be a \"checkout\".");
        expect(
          out.leg.remaining[1] === 0 && out.leg.over === true && out.leg.winner === 1,
          "A checkout sets the score to 0, over to true and winner to the thrower.",
        );
        const after = applyVisit(out.leg, 20, false);
        return after.outcome === "over" && after.leg.remaining[0] === 300 &&
          after.leg !== out.leg;
      },
      text: "Finishing on a double wins the leg, and a finished leg ignores any more visits.",
    },
    {
      run: (t) => {
        const statusLabel = fn(t, "statusLabel");
        return statusLabel(leg(501, 501, 0)) === "Player 1 to throw" &&
          statusLabel(leg(9, 4, 1)) === "Player 2 to throw" &&
          statusLabel({ ...leg(0, 4, 0), over: true, winner: 0 }) === "Player 1 wins!";
      },
      text: "<code>statusLabel</code> names who throws next, or who won.",
    },
    {
      run: async (t) => {
        expect(
          text(t.$("#p0")) === "501" && text(t.$("#status")) === "Player 1 to throw",
          "When the page loads it should render a new leg.",
        );
        await visit(t, 100, false);
        await visit(t, 45, false);
        expect(
          text(t.$("#p0")) === "401" && text(t.$("#p1")) === "456",
          "After visits of 100 and 45, the scores should read 401 and 456.",
        );
        return text(t.$("#status")) === "Player 1 to throw";
      },
      text: "Entering visits on the page updates both scores and the status.",
    },
  ],
  title: "Darts Scorer",
};
