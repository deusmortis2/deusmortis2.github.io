// Lab: a pizza shop's dispatcher that picks a rider for each order,
// practising Homegrown Soccer's decision making: the distance from a point
// to a line segment, how clear a route is, scoring every option with one
// formula and adding a little noise before taking the best.
import { expect, fn, near, sequence } from "./checks.js";

const order = { x: 10, y: 0 };

function riders() {
  return [
    { bags: 0, name: "Asha", x: 0, y: 0 },
    { bags: 1, name: "Ben", x: 10, y: 20 },
  ];
}

export default {
  firstTab: "js",
  intro: `
    <p>A pizza shop has several riders out on the streets. When an order
    comes in, the dispatcher scores every rider and sends the best one.
    Distance matters, so does how many bags a rider is already carrying,
    and so do <strong>hazards</strong> (roadworks, a closed bridge) near
    the straight line from the rider to the customer.</p>
    <p>That's how a Homegrown Soccer player on the ball chooses: score
    every pass, shot and dribble, add a little noise, and take the best.
    Everything is in a flat map in metres, as <code>{ x, y }</code>
    points. Write each function as a top-level <strong>function
    declaration</strong>. The tests only check the functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Pizza Dispatch</h1>
<p>Bonus: list the riders here with their scores.</p>
`,
    js: `function segmentDistance(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1e-6;
  const raw = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  const t = Math.max(0, Math.min(1, raw));
  const d = Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
  return { d, t };
}

function laneClear(from, to, hazards) {
  let closest = Infinity;
  for (const h of hazards) {
    closest = Math.min(closest, segmentDistance(h, from, to).d);
  }
  return closest;
}

function riderScore(rider, order, hazards) {
  const distance = Math.hypot(order.x - rider.x, order.y - rider.y);
  const clear = laneClear(rider, order, hazards);
  let score = 3 - distance / 10 - rider.bags * 0.5 + Math.min(clear, 5) / 5;
  if (clear < 1) score -= 2;
  return score;
}

function pickRider(riders, order, hazards, noise, random = Math.random) {
  let best = null;
  let bestScore = -Infinity;
  for (const rider of riders) {
    const score = riderScore(rider, order, hazards) + (random() * 2 - 1) * noise;
    if (score > bestScore) {
      best = rider;
      bestScore = score;
    }
  }
  return best;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Pizza Dispatch</h1>
<p>Bonus: list the riders here with their scores.</p>
`,
    js: `function segmentDistance(p, a, b) {
}

function laneClear(from, to, hazards) {
}

function riderScore(rider, order, hazards) {
}

function pickRider(riders, order, hazards, noise, random = Math.random) {
}
`,
  },
  stories: [
    "<code>segmentDistance(p, a, b)</code> returns <code>{ d, t }</code>: <code>d</code> is the shortest distance from point <code>p</code> to the line segment from <code>a</code> to <code>b</code>, and <code>t</code> is how far along the segment the closest point sits (0 at <code>a</code>, 1 at <code>b</code>). Work out <code>t</code> with the dot product, clamp it between 0 and 1, then measure to that point. If <code>a</code> and <code>b</code> are the same point, <code>t</code> is 0.",
    "<code>laneClear(from, to, hazards)</code> returns how close the nearest hazard comes to the route from <code>from</code> to <code>to</code>: the smallest <code>d</code> over all the hazards, or <code>Infinity</code> if there are none.",
    "<code>riderScore(rider, order, hazards)</code> returns <code>3 - distance / 10 - rider.bags * 0.5 + Math.min(clear, 5) / 5</code>, where <code>distance</code> is the straight-line distance from the rider to the order and <code>clear</code> is <code>laneClear</code> for that route. If <code>clear</code> is under 1, take off another 2.",
    "<code>pickRider(riders, order, hazards, noise, random)</code> calls <code>random()</code> exactly once per rider, in order, and adds <code>(random() * 2 - 1) * noise</code> to that rider's score. It returns the rider with the highest total; on a tie the earlier rider wins. With no riders it returns <code>null</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const segmentDistance = fn(t, "segmentDistance");
        const a = { x: 0, y: 0 };
        const b = { x: 10, y: 0 };
        const mid = segmentDistance({ x: 5, y: 3 }, a, b);
        expect(
          mid && near(mid.d, 3, 1e-9) && near(mid.t, 0.5, 1e-9),
          "A point 3 m from the middle of the segment should give " +
            `{ d: 3, t: 0.5 }, not ${JSON.stringify(mid)}.`,
        );
      },
      text: "<code>segmentDistance</code> measures straight across to the segment.",
    },
    {
      run: (t) => {
        const segmentDistance = fn(t, "segmentDistance");
        const a = { x: 0, y: 0 };
        const b = { x: 10, y: 0 };
        const before = segmentDistance({ x: -4, y: 3 }, a, b);
        const after = segmentDistance({ x: 13, y: 4 }, a, b);
        expect(
          near(before.d, 5, 1e-9) && before.t === 0,
          "A point beyond the start should measure to the start: { d: 5, t: 0 }.",
        );
        expect(
          near(after.d, 5, 1e-9) && after.t === 1,
          "A point beyond the end should measure to the end: { d: 5, t: 1 }.",
        );
        const dot = segmentDistance({ x: 3, y: 4 }, a, a);
        expect(
          near(dot.d, 5, 1e-9) && dot.t === 0,
          "A segment with no length is just a point: { d: 5, t: 0 }.",
        );
      },
      text: "<code>segmentDistance</code> clamps to the ends, and copes with a segment of no length.",
    },
    {
      run: (t) => {
        const laneClear = fn(t, "laneClear");
        const from = { x: 0, y: 0 };
        expect(
          laneClear(from, order, []) === Infinity,
          "With no hazards the route is completely clear: Infinity.",
        );
        const clear = laneClear(from, order, [{ x: 5, y: 6 }, { x: 8, y: -2 }]);
        expect(
          near(clear, 2, 1e-9),
          `The nearest hazard is 2 m from the route, not ${clear}.`,
        );
      },
      text: "<code>laneClear</code> finds the nearest hazard to the route.",
    },
    {
      run: (t) => {
        const riderScore = fn(t, "riderScore");
        const [asha, ben] = riders();
        const a = riderScore(asha, order, []);
        const b = riderScore(ben, order, []);
        expect(
          near(a, 3, 1e-9) && near(b, 1.5, 1e-9),
          "With no hazards Asha (10 m, no bags) should score 3 and Ben " +
            `(20 m, one bag) 1.5. Got ${a} and ${b}.`,
        );
      },
      text: "<code>riderScore</code> weighs distance and bags.",
    },
    {
      run: (t) => {
        const riderScore = fn(t, "riderScore");
        const [asha, ben] = riders();
        const hazards = [{ x: 5, y: 0.5 }];
        const a = riderScore(asha, order, hazards);
        const b = riderScore(ben, order, hazards);
        expect(
          near(a, 0.1, 1e-9),
          "Roadworks 0.5 m from Asha's route should cost her the extra 2: " +
            `3 - 1 + 0.1 - 2 = 0.1, not ${a}.`,
        );
        expect(
          near(b, 1.5, 1e-9),
          `The roadworks are 5 m from Ben's route, so he keeps 1.5, not ${b}.`,
        );
      },
      text: "A hazard right on the route costs a rider dearly.",
    },
    {
      run: (t) => {
        const pickRider = fn(t, "pickRider");
        const list = riders();
        const noNoise = pickRider(list, order, [], 0, sequence(0.5, 0.5));
        expect(noNoise?.name === "Asha", "With no noise Asha should be picked.");
        const hazard = pickRider(list, order, [{ x: 5, y: 0.5 }], 0, sequence(0.5, 0.5));
        expect(hazard?.name === "Ben", "With roadworks on Asha's route, Ben should be picked.");
        expect(
          pickRider([], order, [], 1, sequence()) === null,
          "With no riders pickRider should return null.",
        );
      },
      text: "<code>pickRider</code> sends the best-scoring rider, or <code>null</code> when nobody's free.",
    },
    {
      run: (t) => {
        const pickRider = fn(t, "pickRider");
        const list = riders();
        // Asha 3 - 1 = 2, Ben 1.5 + 1 = 2.5.
        const swung = pickRider(list, order, [], 1, sequence(0, 1));
        expect(
          swung?.name === "Ben",
          "With noise 1 and random() giving 0 then 1, Asha scores 2 and " +
            "Ben 2.5, so Ben should be picked.",
        );
        const twins = [
          { bags: 0, name: "First", x: 0, y: 0 },
          { bags: 0, name: "Second", x: 0, y: 0 },
        ];
        const tie = pickRider(twins, order, [], 0.5, sequence(0.5, 0.5));
        expect(tie?.name === "First", "On a tie the earlier rider should win.");
      },
      text: "Noise can change the pick, one <code>random()</code> per rider, and ties go to the first rider.",
    },
  ],
  title: "Pizza Dispatch",
};
