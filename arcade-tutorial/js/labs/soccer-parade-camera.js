// Lab: a camera that follows the lead float of a parade across a town
// map, practising Homegrown Soccer's world-to-screen maths: metres turned
// into pixels with a tilt and a height lift, a smoothed camera with a
// look-ahead that stays inside the map, and drawing in depth order.
import { expect, fn, near } from "./checks.js";

export default {
  firstTab: "js",
  intro: `
    <p>A town's parade route is mapped in <strong>metres</strong>: the map
    is 200 m across and 120 m down. A screen 320 by 180 pixels shows part
    of it, with 4 pixels for every metre across and 3 for every metre down
    (the slight tilt Homegrown Soccer uses for its pitch). Balloons float
    at a height <code>z</code>, which lifts them up the screen by 4 pixels
    a metre.</p>
    <p>The camera is a point in map <strong>pixels</strong>,
    <code>{ x, y }</code>, and it sits in the middle of the screen. Write
    the helpers the game's <code>render.js</code> uses, each as a
    top-level <strong>function declaration</strong>. The tests only check
    the functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: `canvas {
  background: #2f7a2c;
}
`,
    html: `<h1>Parade Camera</h1>
<canvas id="map" width="320" height="180"></canvas>
`,
    js: `const viewW = 320;
const viewH = 180;
const sx = 4;
const sy = 3;
const mapW = 200;
const mapH = 120;
const lead = 0.5;

function toScreen(point, cam) {
  return {
    x: point.x * sx - cam.x + viewW / 2,
    y: point.y * sy - (point.z ?? 0) * sx - cam.y + viewH / 2,
  };
}

function follow(cam, target, dt) {
  const tx = (target.x + target.vx * lead) * sx;
  const ty = (target.y + target.vy * lead) * sy;
  const k = Math.min(1, dt * 4);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = Math.max(viewW / 2, Math.min(mapW * sx - viewW / 2, cam.x));
  cam.y = Math.max(viewH / 2, Math.min(mapH * sy - viewH / 2, cam.y));
  return cam;
}

function drawOrder(items) {
  return [...items].sort((a, b) => a.y - b.y);
}
`,
  },
  starter: {
    css: `canvas {
  background: #2f7a2c;
}
`,
    html: `<h1>Parade Camera</h1>
<canvas id="map" width="320" height="180"></canvas>
`,
    js: `const viewW = 320;
const viewH = 180;
const sx = 4;
const sy = 3;
const mapW = 200;
const mapH = 120;
const lead = 0.5;

function toScreen(point, cam) {
}

function follow(cam, target, dt) {
}

function drawOrder(items) {
}
`,
  },
  stories: [
    "<code>toScreen(point, cam)</code> turns a map point <code>{ x, y, z }</code> (metres; <code>z</code> may be missing, which means 0) into screen pixels <code>{ x, y }</code>. Across: <code>point.x * sx - cam.x + viewW / 2</code>. Down: <code>point.y * sy - z * sx - cam.y + viewH / 2</code>, so height lifts it up the screen.",
    "<code>follow(cam, target, dt)</code> moves the camera towards the lead float. The float is <code>{ x, y, vx, vy }</code> in metres and metres a second. The camera aims a little ahead of it, at <code>((x + vx * lead) * sx, (y + vy * lead) * sy)</code>, and closes the fraction <code>k = Math.min(1, dt * 4)</code> of the gap each call.",
    "After moving, <code>follow</code> keeps the camera inside the map: <code>cam.x</code> between <code>viewW / 2</code> and <code>mapW * sx - viewW / 2</code>, and <code>cam.y</code> between <code>viewH / 2</code> and <code>mapH * sy - viewH / 2</code>. It changes <code>cam</code> and also returns it.",
    "<code>drawOrder(items)</code> returns a <strong>new</strong> array of the items sorted by <code>y</code>, smallest first, so things further up the map are drawn first and nearer ones on top. The original array is left as it was.",
  ],
  tests: [
    {
      run: (t) => {
        const toScreen = fn(t, "toScreen");
        const p = toScreen({ x: 100, y: 60, z: 0 }, { x: 400, y: 180 });
        expect(
          p && near(p.x, 160, 1e-9) && near(p.y, 90, 1e-9),
          "The point the camera looks at should land in the middle of the " +
            `screen, (160, 90). Got (${p?.x}, ${p?.y}).`,
        );
      },
      text: "The point under the camera lands in the middle of the screen.",
    },
    {
      run: (t) => {
        const toScreen = fn(t, "toScreen");
        const cam = { x: 400, y: 180 };
        const right = toScreen({ x: 101, y: 60, z: 0 }, cam);
        const down = toScreen({ x: 100, y: 61, z: 0 }, cam);
        const flat = toScreen({ x: 90, y: 50 }, cam);
        expect(
          near(right.x, 164, 1e-9) && near(down.y, 93, 1e-9),
          "One metre across should be 4 pixels and one metre down 3.",
        );
        expect(
          near(flat.x, 120, 1e-9) && near(flat.y, 60, 1e-9),
          "A point with no z should be treated as on the ground: " +
            "(90, 50) should land at (120, 60).",
        );
      },
      text: "A metre is 4 pixels across and 3 down, and a missing <code>z</code> counts as 0.",
    },
    {
      run: (t) => {
        const toScreen = fn(t, "toScreen");
        const p = toScreen({ x: 100, y: 60, z: 2 }, { x: 400, y: 180 });
        expect(
          near(p.x, 160, 1e-9) && near(p.y, 82, 1e-9),
          `A balloon 2 m up should be 8 pixels higher: (160, 82), not (${p.x}, ${p.y}).`,
        );
      },
      text: "Height lifts a point up the screen by 4 pixels a metre.",
    },
    {
      run: (t) => {
        const follow = fn(t, "follow");
        const cam = { x: 300, y: 150 };
        const back = follow(cam, { vx: 0, vy: 0, x: 100, y: 60 }, 0.25);
        expect(
          back === cam,
          "follow should change the camera object and return it.",
        );
        expect(
          near(cam.x, 400, 1e-9) && near(cam.y, 180, 1e-9),
          "With dt 0.25, k is 1, so the camera should arrive at (400, 180).",
        );
        follow(cam, { vx: 2, vy: -2, x: 100, y: 60 }, 0.25);
        expect(
          near(cam.x, 404, 1e-9) && near(cam.y, 177, 1e-9),
          "A float moving at (2, -2) should pull the camera 1 m ahead: " +
            `(404, 177), not (${cam.x}, ${cam.y}).`,
        );
      },
      text: "<code>follow</code> aims a little ahead of a moving float.",
    },
    {
      run: (t) => {
        const follow = fn(t, "follow");
        const cam = { x: 400, y: 180 };
        follow(cam, { vx: 0, vy: 0, x: 110, y: 70 }, 0.05);
        expect(
          near(cam.x, 408, 1e-9) && near(cam.y, 186, 1e-9),
          "With dt 0.05 the camera should close a fifth of the gap: " +
            `(408, 186), not (${cam.x}, ${cam.y}).`,
        );
      },
      text: "<code>follow</code> eases towards the float instead of jumping.",
    },
    {
      run: (t) => {
        const follow = fn(t, "follow");
        const a = follow({ x: 400, y: 180 }, { vx: 0, vy: 0, x: 0, y: 0 }, 1);
        const b = follow({ x: 400, y: 180 }, { vx: 9, vy: 9, x: 200, y: 120 }, 1);
        expect(
          near(a.x, 160, 1e-9) && near(a.y, 90, 1e-9),
          `At the top-left corner the camera should stop at (160, 90), not (${a.x}, ${a.y}).`,
        );
        expect(
          near(b.x, 640, 1e-9) && near(b.y, 270, 1e-9),
          `At the bottom-right corner it should stop at (640, 270), not (${b.x}, ${b.y}).`,
        );
      },
      text: "The camera never shows anything past the edge of the map.",
    },
    {
      run: (t) => {
        const drawOrder = fn(t, "drawOrder");
        const items = [
          { name: "band", y: 40 },
          { name: "balloon", y: 12 },
          { name: "float", y: 30 },
        ];
        const sorted = drawOrder(items);
        expect(
          Array.isArray(sorted) &&
            sorted.map((i) => i.name).join() === "balloon,float,band",
          "drawOrder should sort by y, smallest first: balloon, float, band.",
        );
        expect(
          sorted !== items && items[0].name === "band",
          "drawOrder should return a new array and leave the original alone.",
        );
      },
      text: "<code>drawOrder</code> returns a new list sorted from the top of the map down.",
    },
  ],
  title: "Parade Camera",
};
