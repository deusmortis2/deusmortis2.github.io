// Lab: a car park barrier, practising Hollowcrown's monster state
// machines: a state name and a frame timer set together by setState, a
// timer that ticks down at the top of every step, and one branch per state.
import { expect, fn } from "./checks.js";

const nobody = { car: false, paid: false };
const paidCar = { car: true, paid: true };
const unpaidCar = { car: true, paid: false };

// Runs a barrier for a number of frames with the same sensor reading.
function run(step, barrier, frames, sensor) {
  for (let i = 0; i < frames; i += 1) step(barrier, sensor);
}

export default {
  firstTab: "js",
  intro: `
    <p>The barrier at a car park exit lifts when a car that has paid drives
    up, stays up while the car is underneath, and comes back down a moment
    after it has gone. If another car rolls in while it's coming down, it
    must go back up, or it would land on the car's roof.</p>
    <p>Build its brain the way Hollowcrown builds a monster's: a state name
    <code>st</code>, a timer <code>t</code> counted in <strong>frames</strong>
    (the game runs 60 a second), a <code>setState</code> helper that sets
    both at once, and a <code>step</code> that runs once a frame. Write each
    function as a top-level <strong>function declaration</strong>.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Car Park Barrier</h1>
`,
    js: `const MOVE = 30;
const LINGER = 60;

function newBarrier() {
  return { st: "down", t: 0 };
}

function setState(b, st, t) {
  b.st = st;
  b.t = t || 0;
}

function step(b, sensor) {
  if (b.t > 0) b.t -= 1;
  if (b.st === "down") {
    if (sensor.car && sensor.paid) setState(b, "rising", MOVE);
  } else if (b.st === "rising") {
    if (b.t <= 0) setState(b, "up", LINGER);
  } else if (b.st === "up") {
    if (sensor.car) b.t = LINGER;
    if (b.t <= 0) setState(b, "lowering", MOVE);
  } else if (b.st === "lowering") {
    if (sensor.car) setState(b, "rising", MOVE - b.t);
    else if (b.t <= 0) setState(b, "down");
  }
}

function height(b) {
  if (b.st === "up") return 1;
  if (b.st === "rising") return 1 - b.t / MOVE;
  if (b.st === "lowering") return b.t / MOVE;
  return 0;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Car Park Barrier</h1>
<p>Bonus: draw the barrier arm and tilt it by height().</p>
`,
    js: `// States: "down", "rising", "up", "lowering". Times are in frames.
const MOVE = 30;   // frames to rise or lower all the way
const LINGER = 60; // frames to stay up once the car has gone

function newBarrier() {
}

function setState(b, st, t) {
}

function step(b, sensor) {
}

function height(b) {
}
`,
  },
  stories: [
    "<code>newBarrier()</code> returns a brand-new <code>{ st: \"down\", t: 0 }</code> each time.",
    "<code>setState(b, st, t)</code> sets <code>b.st</code> to <code>st</code> and <code>b.t</code> to <code>t</code>, or to 0 when no <code>t</code> is given.",
    "<code>step(b, sensor)</code> runs once a frame. <code>sensor</code> is <code>{ car, paid }</code>: whether a car is at the barrier and whether it has paid. First, if <code>b.t</code> is above 0, take 1 off it. Then, by state: in <code>\"down\"</code>, a car that has paid starts <code>\"rising\"</code> for <code>MOVE</code> frames (a car that hasn't paid changes nothing). In <code>\"rising\"</code>, once the timer reaches 0 it becomes <code>\"up\"</code> for <code>LINGER</code> frames.",
    "In <code>\"up\"</code>, while a car is there the timer is reset to <code>LINGER</code>; once it reaches 0 the barrier starts <code>\"lowering\"</code> for <code>MOVE</code> frames. In <code>\"lowering\"</code>, if a car arrives (paid or not, for safety) it switches back to <code>\"rising\"</code> with a timer of <code>MOVE - b.t</code>, so it only has to climb back as far as it fell; otherwise, once the timer reaches 0, it's <code>\"down\"</code> with a timer of 0.",
    "<code>height(b)</code> says how far up the arm is, from 0 (down) to 1 (up): <code>1 - t / MOVE</code> while rising, <code>t / MOVE</code> while lowering.",
  ],
  tests: [
    {
      run: (t) => {
        const newBarrier = fn(t, "newBarrier");
        const a = newBarrier();
        expect(a && a.st === "down" && a.t === 0, "newBarrier() should return { st: \"down\", t: 0 }.");
        expect(newBarrier() !== a, "Each call should make a new object.");
      },
      text: "<code>newBarrier</code> starts down with no timer.",
    },
    {
      run: (t) => {
        const setState = fn(t, "setState");
        const b = { st: "down", t: 0 };
        setState(b, "rising", 30);
        expect(b.st === "rising" && b.t === 30, "setState(b, \"rising\", 30) should set both.");
        setState(b, "down");
        expect(b.st === "down" && b.t === 0, "With no timer given, t should be 0.");
      },
      text: "<code>setState</code> sets the state and its timer together.",
    },
    {
      run: (t) => {
        const newBarrier = fn(t, "newBarrier");
        const step = fn(t, "step");
        const b = newBarrier();
        run(step, b, 10, nobody);
        expect(b.st === "down", "With no car, the barrier stays down.");
        run(step, b, 10, unpaidCar);
        expect(b.st === "down", "A car that hasn't paid doesn't lift it.");
        step(b, paidCar);
        expect(b.st === "rising" && b.t === 30, "A paid car should start it rising for 30 frames.");
      },
      text: "Only a car that has paid starts the barrier rising.",
    },
    {
      run: (t) => {
        const newBarrier = fn(t, "newBarrier");
        const step = fn(t, "step");
        const b = newBarrier();
        step(b, paidCar);
        run(step, b, 29, paidCar);
        expect(b.st === "rising" && b.t === 1, "After 29 more frames it should still be rising, with 1 frame left.");
        step(b, paidCar);
        expect(b.st === "up" && b.t === 60, "On the 30th frame it should be up, with a 60-frame timer.");
      },
      text: "Rising takes 30 frames, then the barrier is up.",
    },
    {
      run: (t) => {
        const newBarrier = fn(t, "newBarrier");
        const step = fn(t, "step");
        const b = newBarrier();
        run(step, b, 31, paidCar);
        run(step, b, 200, paidCar);
        expect(b.st === "up" && b.t === 60, "While the car is underneath, it stays up and the timer stays at 60.");
        run(step, b, 59, nobody);
        expect(b.st === "up" && b.t === 1, "59 frames after the car leaves it should still be up.");
        step(b, nobody);
        expect(b.st === "lowering" && b.t === 30, "On the 60th frame it should start lowering for 30 frames.");
        run(step, b, 30, nobody);
        expect(b.st === "down" && b.t === 0, "30 frames later it should be down again.");
      },
      text: "It stays up while a car is there, lingers 60 frames, then lowers over 30.",
    },
    {
      run: (t) => {
        const newBarrier = fn(t, "newBarrier");
        const step = fn(t, "step");
        const b = newBarrier();
        run(step, b, 31, paidCar);
        run(step, b, 60, nobody);
        run(step, b, 10, nobody);
        expect(b.st === "lowering" && b.t === 20, "10 frames into lowering, 20 frames should be left.");
        step(b, unpaidCar);
        expect(b.st === "rising", "Any car arriving while it lowers should send it back up.");
        expect(b.t === 11, "It should only climb back as far as it fell: MOVE - t after this frame's tick (30 - 19 = 11).");
      },
      text: "A car arriving while it lowers sends it back up, from where it was.",
    },
    {
      run: (t) => {
        const height = fn(t, "height");
        return height({ st: "down", t: 0 }) === 0 &&
          height({ st: "up", t: 40 }) === 1 &&
          height({ st: "rising", t: 30 }) === 0 &&
          height({ st: "rising", t: 15 }) === 0.5 &&
          height({ st: "lowering", t: 30 }) === 1 &&
          height({ st: "lowering", t: 6 }) === 0.2;
      },
      text: "<code>height</code> goes from 0 to 1 as the arm rises, and back as it lowers.",
    },
  ],
  title: "Car Park Barrier",
};
