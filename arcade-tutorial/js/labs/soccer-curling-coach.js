// Lab: a curling coach that works out how hard to push a stone, practising
// Homegrown Soccer's rolling-ball maths: the speed to hit for a distance,
// how long the trip takes, a friction step and a prediction that runs the
// same step on a copy.
import { expect, fn, near } from "./checks.js";

export default {
  firstTab: "js",
  intro: `
    <p>A curling stone slides down the ice and slows at a steady
    <strong>2 m/s every second</strong> (<code>friction</code> in the
    starter code). A coaching app tells players how hard to push it and
    shows where it will stop.</p>
    <p>This is the maths Homegrown Soccer's <code>ball.js</code> uses for
    ground passes: <code>passSpeed</code>, <code>rollTime</code>, the
    rolling part of <code>moveBall</code> and <code>predictBall</code>.
    A stone here is <code>{ x, v }</code>: how far down the ice it is (in
    metres) and its speed (m/s). Write each function as a top-level
    <strong>function declaration</strong>. The tests only check the
    functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Curling Coach</h1>
<p>Bonus: add a slider for the distance and show the push speed.</p>
`,
    js: `const friction = 2;

function launchSpeed(d, arrive = 0) {
  return Math.sqrt(arrive * arrive + 2 * friction * d);
}

function travelTime(v, d) {
  const disc = v * v - 2 * friction * d;
  if (disc < 0) return Infinity;
  return (v - Math.sqrt(disc)) / friction;
}

function slideStep(stone, dt) {
  const slow = friction * dt;
  if (stone.v <= slow) stone.v = 0;
  else stone.v -= slow;
  stone.x += stone.v * dt;
  return stone;
}

function predictStop(stone, dt) {
  const ghost = { v: stone.v, x: stone.x };
  let guard = 0;
  while (ghost.v > 0 && guard < 100000) {
    slideStep(ghost, dt);
    guard += 1;
  }
  return ghost.x;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Curling Coach</h1>
<p>Bonus: add a slider for the distance and show the push speed.</p>
`,
    js: `const friction = 2;

function launchSpeed(d, arrive = 0) {
}

function travelTime(v, d) {
}

function slideStep(stone, dt) {
}

function predictStop(stone, dt) {
}
`,
  },
  stories: [
    "<code>launchSpeed(d, arrive)</code> returns the speed to push the stone so it is still moving at <code>arrive</code> m/s after <code>d</code> metres: <code>Math.sqrt(arrive * arrive + 2 * friction * d)</code>. <code>arrive</code> defaults to 0.",
    "<code>travelTime(v, d)</code> returns how many seconds a stone pushed at <code>v</code> takes to cover <code>d</code> metres: <code>(v - Math.sqrt(v * v - 2 * friction * d)) / friction</code>. If the part under the square root is negative the stone stops first, so return <code>Infinity</code>.",
    "<code>slideStep(stone, dt)</code> moves the stone on by one step. First take <code>friction * dt</code> off its speed, but never let the speed go below 0. Then add <code>v * dt</code> to <code>x</code> using the new speed. Change the stone and also return it.",
    "<code>predictStop(stone, dt)</code> returns the <code>x</code> where the stone will come to rest, by running <code>slideStep</code> on a <strong>copy</strong> of the stone until its speed is 0. The real stone must not move.",
  ],
  tests: [
    {
      run: (t) => {
        const launchSpeed = fn(t, "launchSpeed");
        expect(
          near(launchSpeed(25), 10, 1e-9),
          `To stop after 25 m the push should be 10 m/s, not ${launchSpeed(25)}.`,
        );
        expect(
          near(launchSpeed(0, 3), 3, 1e-9) && near(launchSpeed(4, 3), 5, 1e-9),
          "launchSpeed(0, 3) should be 3 and launchSpeed(4, 3) should be 5.",
        );
      },
      text: "<code>launchSpeed</code> finds the push for a distance and an arrival speed.",
    },
    {
      run: (t) => {
        const travelTime = fn(t, "travelTime");
        expect(
          near(travelTime(10, 25), 5, 1e-9),
          `A 10 m/s stone should take 5 s to slide 25 m, not ${travelTime(10, 25)}.`,
        );
        expect(
          near(travelTime(10, 9), 1, 1e-9),
          `A 10 m/s stone should cover 9 m in 1 s, not ${travelTime(10, 9)}.`,
        );
      },
      text: "<code>travelTime</code> gives the time to cover a distance.",
    },
    {
      run: (t) => {
        const travelTime = fn(t, "travelTime");
        const time = travelTime(4, 10);
        expect(
          time === Infinity,
          "A 4 m/s stone stops after 4 m, so travelTime(4, 10) should be " +
            `Infinity, not ${time}.`,
        );
      },
      text: "<code>travelTime</code> is <code>Infinity</code> when the stone stops short.",
    },
    {
      run: (t) => {
        const slideStep = fn(t, "slideStep");
        const stone = { v: 5, x: 0 };
        const back = slideStep(stone, 0.5);
        expect(back === stone, "slideStep should change the stone and return it.");
        expect(
          near(stone.v, 4, 1e-9) && near(stone.x, 2, 1e-9),
          "After 0.5 s a 5 m/s stone should slow to 4 m/s and move 2 m " +
            `(using the new speed), not v ${stone.v}, x ${stone.x}.`,
        );
      },
      text: "<code>slideStep</code> slows the stone, then moves it at its new speed.",
    },
    {
      run: (t) => {
        const slideStep = fn(t, "slideStep");
        const stone = { v: 0.5, x: 3 };
        slideStep(stone, 0.5);
        expect(
          stone.v === 0 && near(stone.x, 3, 1e-9),
          "Friction can stop a stone but never push it backwards: speed 0 " +
            `and x still 3, not v ${stone.v}, x ${stone.x}.`,
        );
        slideStep(stone, 0.5);
        expect(stone.v === 0 && near(stone.x, 3, 1e-9), "A stopped stone stays put.");
      },
      text: "Friction stops the stone at 0 instead of sending it backwards.",
    },
    {
      run: (t) => {
        const predictStop = fn(t, "predictStop");
        const launchSpeed = fn(t, "launchSpeed");
        const stone = { v: launchSpeed(25), x: 0 };
        const stop = predictStop(stone, 0.01);
        expect(
          near(stop, 25, 0.2),
          `A stone pushed for 25 m should be predicted to stop near 25, not ${stop}.`,
        );
        expect(
          stone.x === 0 && near(stone.v, 10, 1e-9),
          "predictStop must work on a copy: the real stone shouldn't move.",
        );
      },
      text: "<code>predictStop</code> agrees with <code>launchSpeed</code> and leaves the real stone alone.",
    },
    {
      run: (t) => {
        const predictStop = fn(t, "predictStop");
        expect(
          near(predictStop({ v: 0, x: 7 }, 0.1), 7, 1e-9),
          "A stone that isn't moving stops where it is.",
        );
        expect(
          near(predictStop({ v: 4, x: 1 }, 0.5), 4, 1e-9),
          "With dt 0.5 a 4 m/s stone from x 1 should stop at 4 (it moves 1.5, then 1, then 0.5 m).",
        );
      },
      text: "<code>predictStop</code> uses the same steps as <code>slideStep</code>.",
    },
  ],
  title: "Curling Coach",
};
