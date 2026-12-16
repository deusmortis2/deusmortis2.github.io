// Lab: a robot lawnmower on a polygon lawn, practising Analog Appétit's
// free walking: point in polygon, a floor minus furniture, sliding along
// walls, and picking the nearest (or most urgent) thing in reach.
import { expect, fn, near } from "./checks.js";

// An L-shaped lawn with one flowerbed in it.
function newGarden() {
  return {
    beds: [[[40, 40], [60, 40], [60, 60], [40, 60]]],
    lawn: [[0, 0], [100, 0], [100, 50], [50, 50], [50, 100], [0, 100]],
  };
}

export default {
  firstTab: "js",
  intro: `
    <p>A robot lawnmower drives round a garden. The lawn is a
    <strong>polygon</strong>: a list of <code>[x, y]</code> corners, here
    an L shape. Flowerbeds are polygons too, and the mower must keep off
    them, just as Analog Appétit's player walks on a floor polygon and
    bumps into furniture polygons.</p>
    <p>When the mower is driven diagonally into an edge, it shouldn't just
    stop: like the player in the game, it slides along the edge if it
    can. And when its owner presses the Go button, it heads for the
    nearest job in reach, unless a job is urgent. Write each function as
    a top-level <strong>function declaration</strong>.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Robot Lawnmower</h1>
`,
    js: `function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      hit = !hit;
    }
  }
  return hit;
}

function mowable(garden, x, y) {
  if (!inside(garden.lawn, x, y)) return false;
  return !garden.beds.some((bed) => inside(bed, x, y));
}

function step(garden, mower, dx, dy, speed, dt) {
  const len = Math.hypot(dx, dy);
  if (!len) return false;
  const mx = (dx / len) * speed * dt;
  const my = (dy / len) * speed * dt;
  const tries = [[mx, my], [mx, 0], [0, my]];
  const ok = tries.find(([ax, ay]) => (ax || ay) && mowable(garden, mower.x + ax, mower.y + ay));
  if (!ok) return false;
  mower.x += ok[0];
  mower.y += ok[1];
  return true;
}

function nearestJob(jobs, x, y) {
  let best = null;
  let bestD = Infinity;
  jobs.forEach((job) => {
    const boost = job.urgent === true ? 100 : Number(job.urgent) || 0;
    const d = Math.hypot(job.x - x, job.y - y) - boost;
    if (d <= (job.r || 10) - boost && d < bestD) {
      best = job;
      bestD = d;
    }
  });
  return best;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Robot Lawnmower</h1>
<p>Bonus: draw the garden with an SVG and drive the mower with the arrow keys.</p>
`,
    js: `// A garden: { lawn: polygon, beds: [polygon, ...] }.
// A polygon is a list of [x, y] corners. A mower is { x, y }.

function inside(poly, x, y) {
}

function mowable(garden, x, y) {
}

function step(garden, mower, dx, dy, speed, dt) {
}

function nearestJob(jobs, x, y) {
}
`,
  },
  stories: [
    "<code>inside(poly, x, y)</code> is true when the point is inside the polygon, for any shape, including ones with an inward corner like an L. (Cast a ray to the right and count how many edges it crosses: an odd number means inside.)",
    "<code>mowable(garden, x, y)</code> is true when the point is inside <code>garden.lawn</code> and not inside any of <code>garden.beds</code>.",
    "<code>step(garden, mower, dx, dy, speed, dt)</code> moves the mower <code>speed * dt</code> in the direction <code>(dx, dy)</code>, whatever the length of that direction. It tries the whole move first, then only the x part, then only the y part, and takes the first that lands somewhere mowable. It changes <code>mower.x</code> and <code>mower.y</code> and returns <code>true</code>, or returns <code>false</code> (and leaves the mower alone) when no try works or the direction is <code>(0, 0)</code>.",
    "<code>nearestJob(jobs, x, y)</code>: each job is <code>{ x, y, r?, urgent? }</code>. Its distance is the straight-line distance minus a boost (100 when <code>urgent</code> is <code>true</code>, the number when it's a number, else 0). A job counts only if that distance is at most <code>(r || 10)</code> minus the boost. Return the counting job with the smallest distance, or <code>null</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const inside = fn(t, "inside");
        const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
        expect(inside(square, 5, 5) === true, "(5, 5) is inside a 10 by 10 square.");
        expect(inside(square, 15, 5) === false && inside(square, 5, -1) === false, "Points outside the square aren't inside.");
      },
      text: "<code>inside</code> works for a square.",
    },
    {
      run: (t) => {
        const inside = fn(t, "inside");
        const lawn = newGarden().lawn;
        expect(inside(lawn, 25, 75) === true, "(25, 75) is on the L's upright.");
        expect(inside(lawn, 75, 25) === true, "(75, 25) is on the L's arm.");
        expect(inside(lawn, 75, 75) === false, "(75, 75) is in the L's missing corner: not inside.");
      },
      text: "<code>inside</code> handles an L-shaped lawn with an inward corner.",
    },
    {
      run: (t) => {
        const mowable = fn(t, "mowable");
        const garden = newGarden();
        expect(mowable(garden, 10, 10) === true, "Open lawn at (10, 10) is mowable.");
        expect(mowable(garden, 45, 45) === false, "(45, 45) is in the flowerbed.");
        expect(mowable(garden, 75, 75) === false, "(75, 75) is off the lawn.");
      },
      text: "<code>mowable</code> means on the lawn and off every flowerbed.",
    },
    {
      run: (t) => {
        const step = fn(t, "step");
        const mower = { x: 10, y: 10 };
        const moved = step(newGarden(), mower, 3, 4, 10, 0.5);
        expect(moved === true, "A clear move should return true.");
        expect(near(mower.x, 13, 1e-9) && near(mower.y, 14, 1e-9), "Direction (3, 4) at 10 per second for 0.5 s moves to (13, 14).");
        const again = { x: 10, y: 10 };
        step(newGarden(), again, 30, 40, 10, 0.5);
        expect(near(again.x, 13, 1e-9) && near(again.y, 14, 1e-9), "A longer direction arrow mustn't make the mower faster.");
      },
      text: "<code>step</code> moves <code>speed * dt</code> along the direction, whatever its length.",
    },
    {
      run: (t) => {
        const step = fn(t, "step");
        // Just left of the flowerbed, driving right and down: x is blocked.
        const mower = { x: 39, y: 45 };
        const moved = step(newGarden(), mower, 1, 1, Math.SQRT2 * 2, 1);
        expect(moved === true, "Sliding along the bed should still count as moving.");
        expect(near(mower.x, 39, 1e-9) && near(mower.y, 47, 1e-9), "Blocked sideways, the mower should slide down to (39, 47).");
      },
      text: "Driven diagonally into a flowerbed, the mower slides along its edge.",
    },
    {
      run: (t) => {
        const step = fn(t, "step");
        const mower = { x: 39, y: 45 };
        expect(step(newGarden(), mower, 1, 0, 5, 1) === false, "Driving straight into the bed should return false.");
        expect(mower.x === 39 && mower.y === 45, "A blocked mower mustn't move.");
        expect(step(newGarden(), mower, 0, 0, 5, 1) === false, "A direction of (0, 0) goes nowhere and returns false.");
      },
      text: "Blocked, or with no direction, the mower stays put and <code>step</code> returns false.",
    },
    {
      run: (t) => {
        const nearestJob = fn(t, "nearestJob");
        const hedge = { x: 4, y: 0 };
        const gate = { r: 20, x: 15, y: 0 };
        const shed = { x: 30, y: 0 };
        expect(nearestJob([gate, hedge, shed], 0, 0) === hedge, "The hedge, 4 away, is the nearest job in reach.");
        expect(nearestJob([gate, shed], 0, 0) === gate, "The gate is 15 away but has a reach of 20, so it counts.");
        expect(nearestJob([shed], 0, 0) === null, "The shed is out of reach: expected null.");
      },
      text: "<code>nearestJob</code> picks the closest job within its reach, or <code>null</code>.",
    },
    {
      run: (t) => {
        const nearestJob = fn(t, "nearestJob");
        const hedge = { x: 4, y: 0 };
        const leak = { urgent: true, x: 9, y: 0 };
        const pond = { urgent: 2, x: 5, y: 0 };
        expect(nearestJob([hedge, leak], 0, 0) === leak, "An urgent job in reach beats a nearer everyday one.");
        expect(nearestJob([hedge, pond], 0, 0) === pond, "A boost of 2 makes the pond (5 - 2 = 3) beat the hedge (4).");
        expect(nearestJob([{ urgent: true, x: 50, y: 0 }], 0, 0) === null, "Urgent doesn't stretch the reach: 50 away is still too far.");
      },
      text: "Urgent jobs win, but only within reach.",
    },
  ],
  title: "Robot Lawnmower",
};
