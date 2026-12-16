// Lab: a car park seen by a security camera, practising Homegrown
// Basketball's court maths: world positions in real units, a perspective
// projection that shrinks far things, a depth-sorted draw order and the
// nearest of a list of things.
import { expect, fn, near } from "./checks.js";

const close = (a, b) => near(a, b, 1e-6);

function cars() {
  return [
    { id: "van", x: 30, y: 15 },
    { id: "mini", x: 5, y: 2 },
    { id: "taxi", x: 18, y: 9 },
    { id: "bus", x: 22, y: 19 },
  ];
}

export default {
  firstTab: "js",
  intro: `
    <p>A security camera looks down on a car park from one end. The car
    park is <strong>40 metres long</strong> (<code>x</code> from 0 to 40,
    left to right) and <strong>20 metres deep</strong> (<code>y</code>
    from 0 at the far edge to 20 at the near edge). Cars are stored in
    metres, the way Homegrown Basketball stores players in feet.</p>
    <p>The camera's picture is 400 by 300 pixels. The far edge looks
    smaller than the near one, so a car's size on screen depends on how
    far away it is. Write the camera's maths as top-level
    <strong>function declarations</strong>. Drawing the cars on the canvas
    is a bonus; the tests check the functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: `canvas {
  background: #2b2f3a;
}
`,
    html: `<h1>Car Park Camera</h1>
<canvas id="camera" width="400" height="300"></canvas>
`,
    js: `const view = { centreX: 200, far: 60, near: 260, pxPerM: 10 };
const lotLength = 40;
const lotDepth = 20;

function inLot(x, y) {
  return x >= 0 && x <= lotLength && y >= 0 && y <= lotDepth;
}

function depthScale(y) {
  return 0.7 + 0.3 * (y / lotDepth);
}

function project(x, y) {
  const k = view.pxPerM * depthScale(y);
  return {
    k,
    x: view.centreX + (x - lotLength / 2) * k,
    y: view.far + (y / lotDepth) * (view.near - view.far),
  };
}

function drawOrder(list) {
  return [...list].sort((a, b) => a.y - b.y);
}

function nearestCar(list, point) {
  let car = null;
  let d = Infinity;
  for (const c of list) {
    const gap = Math.hypot(c.x - point.x, c.y - point.y);
    if (gap < d) {
      d = gap;
      car = c;
    }
  }
  return { car, d };
}
`,
  },
  starter: {
    css: `canvas {
  background: #2b2f3a;
}
`,
    html: `<h1>Car Park Camera</h1>
<canvas id="camera" width="400" height="300"></canvas>
<p>Bonus: draw each car as a box of size 4 * k by 2 * k at project(x, y),
far cars first.</p>
`,
    js: `// The camera: the middle of the picture, the screen y of the far and
// near edges, and pixels per metre at the near edge.
const view = { centreX: 200, far: 60, near: 260, pxPerM: 10 };
const lotLength = 40;
const lotDepth = 20;

function inLot(x, y) {
}

function depthScale(y) {
}

function project(x, y) {
}

function drawOrder(list) {
}

function nearestCar(list, point) {
}
`,
  },
  stories: [
    "<code>inLot(x, y)</code> is <code>true</code> when the point is inside the car park, edges included (<code>x</code> from 0 to 40, <code>y</code> from 0 to 20), and <code>false</code> otherwise.",
    "<code>depthScale(y)</code> says how big things look at depth <code>y</code>: <code>0.7</code> at the far edge, <code>1</code> at the near edge, in a straight line between: <code>0.7 + 0.3 * (y / lotDepth)</code>.",
    "<code>project(x, y)</code> turns a spot in metres into the camera picture. It returns <code>{ x, y, k }</code>: <code>k</code> is the pixels per metre there (<code>view.pxPerM * depthScale(y)</code>); screen <code>x</code> is <code>view.centreX + (x - lotLength / 2) * k</code>, so the middle of the car park is the middle of the picture; screen <code>y</code> goes from <code>view.far</code> at depth 0 to <code>view.near</code> at depth 20, in a straight line.",
    "<code>drawOrder(list)</code> returns a <strong>new</strong> array of the cars sorted far to near (smallest <code>y</code> first), so nearer cars are drawn over farther ones. The list it was given keeps its order.",
    "<code>nearestCar(list, point)</code> returns <code>{ car, d }</code>: the car closest to <code>point</code> (<code>{ x, y }</code>, in metres) and its distance, using <code>Math.hypot</code>. With an empty list it returns <code>{ car: null, d: Infinity }</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const inLot = fn(t, "inLot");
        expect(inLot(0, 0) === true && inLot(40, 20) === true, "The corners count as inside the car park.");
        expect(inLot(20, 10) === true, "The middle of the car park is inside.");
        expect(
          inLot(-0.5, 5) === false && inLot(41, 5) === false &&
            inLot(10, -1) === false && inLot(10, 20.5) === false,
          "Points past any edge should be outside (false).",
        );
      },
      text: "<code>inLot</code> is true inside the car park and on its edges, false beyond them.",
    },
    {
      run: (t) => {
        const depthScale = fn(t, "depthScale");
        expect(close(depthScale(0), 0.7), "depthScale(0), the far edge, should be 0.7.");
        expect(close(depthScale(20), 1), "depthScale(20), the near edge, should be 1.");
        expect(close(depthScale(10), 0.85), "depthScale(10), halfway, should be 0.85.");
      },
      text: "<code>depthScale</code> runs from 0.7 at the far edge to 1 at the near edge.",
    },
    {
      run: (t) => {
        const project = fn(t, "project");
        const mid = project(20, 20);
        expect(
          mid && close(mid.x, 200) && close(mid.y, 260) && close(mid.k, 10),
          "The middle of the near edge (20, 20) should be at (200, 260) " +
            `with k 10, not ${JSON.stringify(mid)}.`,
        );
        const farLeft = project(0, 0);
        expect(
          close(farLeft.x, 60) && close(farLeft.y, 60) && close(farLeft.k, 7),
          "The far left corner (0, 0) should be at (60, 60) with k 7: " +
            `200 + (0 - 20) * 7 is 60. Got ${JSON.stringify(farLeft)}.`,
        );
      },
      text: "<code>project</code> puts the middle of the near edge at (200, 260) and the far left corner at (60, 60).",
    },
    {
      run: (t) => {
        const project = fn(t, "project");
        const p = project(30, 10);
        expect(
          close(p.k, 8.5) && close(p.x, 285) && close(p.y, 160),
          "(30, 10) is halfway back, so k is 8.5, screen x is " +
            "200 + 10 * 8.5 = 285 and screen y is 160. Got " +
            `${JSON.stringify(p)}.`,
        );
        const nearRight = project(40, 20);
        const farRight = project(40, 0);
        expect(
          nearRight.x > farRight.x,
          "The near edge should look wider than the far one: (40, 20) " +
            "should be further right on screen than (40, 0).",
        );
      },
      text: "Further away looks smaller: halfway back, a metre is 8.5 pixels, and the near edge is wider on screen than the far edge.",
    },
    {
      run: (t) => {
        const drawOrder = fn(t, "drawOrder");
        const list = cars();
        const got = drawOrder(list);
        expect(Array.isArray(got), "drawOrder should return an array.");
        const ids = got.map((c) => c.id).join(",");
        expect(
          ids === "mini,taxi,van,bus",
          `Far to near (smallest y first) is mini, taxi, van, bus, not ${ids}.`,
        );
        expect(
          got !== list && list.map((c) => c.id).join(",") === "van,mini,taxi,bus",
          "drawOrder changed the list it was given. Sort a copy: [...list].",
        );
      },
      text: "<code>drawOrder</code> returns the cars far to near in a new array.",
    },
    {
      run: (t) => {
        const nearestCar = fn(t, "nearestCar");
        const got = nearestCar(cars(), { x: 20, y: 10 });
        expect(
          got && got.car && got.car.id === "taxi" && close(got.d, Math.hypot(2, 1)),
          "From (20, 10) the taxi at (18, 9) is nearest, about 2.236 " +
            `metres away. Got ${JSON.stringify(got)}.`,
        );
        const at = nearestCar(cars(), { x: 22, y: 19 });
        expect(at.car.id === "bus" && at.d === 0, "Standing on the bus, it's 0 metres away.");
        const none = nearestCar([], { x: 1, y: 1 });
        expect(
          none && none.car === null && none.d === Infinity,
          "With no cars, return { car: null, d: Infinity }.",
        );
      },
      text: "<code>nearestCar</code> finds the closest car and its distance, and copes with an empty car park.",
    },
  ],
};
