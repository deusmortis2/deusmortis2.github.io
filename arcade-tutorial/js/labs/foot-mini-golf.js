// Lab: a mini golf putting meter, practising Homegrown Football's kick
// meter: stages in a state machine, a power bar that sweeps up and back
// down with %, and a result worked out from the numbers it set.
import { expect, fn, near } from "./checks.js";

function steps(puttStep, putt, seconds, input = {}, dt = 0.05) {
  const frames = Math.round(seconds / dt);
  for (let i = 0; i < frames; i += 1) puttStep(putt, dt, input);
}

const sharedJs = `// Seconds the power bar takes to go up and back down again.
const powerPeriod = 2;
// Metres the ball rolls at full power.
const maxRoll = 12;
`;

const html = `<h1>Mini Golf</h1>
<p>Stage: <strong id="stage">aim</strong></p>
<div id="meter"><div id="bar"></div></div>
<p>Left and right arrows aim. Space starts the power bar, then sets it.</p>
`;

const css = `#meter {
  width: 300px;
  height: 20px;
  border: 2px solid #333;
}

#bar {
  height: 100%;
  width: 0;
  background: #2a8f3a;
}
`;

export default {
  firstTab: "js",
  intro: `
    <p>A mini golf game putts with a meter, just like Homegrown Football's
    kick meter. The putt starts in the <code>"aim"</code> stage, where the
    arrow keys turn it left and right. A press of Space moves it to
    <code>"power"</code>, where a bar sweeps from empty to full and back
    again, over and over. A second press sets the power and the putt is
    <code>"done"</code>.</p>
    <p>The bar's position comes from the time alone, using
    <code>%</code> to wrap it round, so it never drifts. Each frame of the
    game calls <code>puttStep(putt, dt, input)</code>, where
    <code>input</code> is <code>{ left, right, hit }</code> and
    <code>hit</code> means Space was pressed this frame. Write each
    function as a top-level function declaration.</p>`,
  solution: {
    css,
    html,
    js: `${sharedJs}
function powerAt(t) {
  const phase = (t % powerPeriod) / powerPeriod;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
}

function newPutt() {
  return { aim: 0, power: 0, stage: "aim", t: 0 };
}

function puttStep(putt, dt, input) {
  if (putt.stage === "aim") {
    if (input.left) putt.aim = Math.max(-1, putt.aim - dt * 0.8);
    if (input.right) putt.aim = Math.min(1, putt.aim + dt * 0.8);
    if (input.hit) {
      putt.stage = "power";
      putt.t = 0;
    }
    return putt;
  }
  if (putt.stage === "power") {
    putt.t += dt;
    putt.power = powerAt(putt.t);
    if (input.hit) putt.stage = "done";
  }
  return putt;
}

function result(putt, holeDistance) {
  if (Math.abs(putt.aim) > 0.1) return "Wide";
  const roll = putt.power * maxRoll;
  if (roll < holeDistance - 0.5) return "Short";
  if (roll > holeDistance + 0.5) return "Long";
  return "In the hole!";
}

function render(putt) {
  document.getElementById("stage").textContent = putt.stage;
  document.getElementById("bar").style.width = \`\${Math.round(putt.power * 100)}%\`;
}

render(newPutt());
`,
  },
  starter: {
    css,
    html,
    js: `${sharedJs}
function powerAt(t) {
}

function newPutt() {
}

function puttStep(putt, dt, input) {
}

function result(putt, holeDistance) {
}

function render(putt) {
}
`,
  },
  stories: [
    "<code>powerAt(t)</code> is the bar's power (0 to 1) <code>t</code> seconds after it started. Over the first half of <code>powerPeriod</code> it rises steadily from 0 to 1; over the second half it falls back to 0; then it repeats.",
    "<code>newPutt()</code> returns a brand-new <code>{ aim: 0, power: 0, stage: \"aim\", t: 0 }</code>.",
    "In the <code>\"aim\"</code> stage, <code>puttStep</code> moves <code>aim</code> down by <code>dt * 0.8</code> while <code>left</code> is held and up by the same while <code>right</code> is, never past -1 or 1. A <code>hit</code> moves on to <code>\"power\"</code> with <code>t</code> set to 0.",
    "In the <code>\"power\"</code> stage it adds <code>dt</code> to <code>t</code> and sets <code>power</code> to <code>powerAt(t)</code>. A <code>hit</code> then moves on to <code>\"done\"</code>, keeping that power. In <code>\"done\"</code> nothing changes. <code>puttStep</code> returns the putt.",
    "<code>result(putt, holeDistance)</code> returns <code>Wide</code> if the aim is more than 0.1 either way. Otherwise the ball rolls <code>power * maxRoll</code> metres: more than half a metre short of the hole is <code>Short</code>, more than half a metre past is <code>Long</code>, and anything else is <code>In the hole!</code>.",
    "<code>render(putt)</code> shows the stage in <code>#stage</code> and sets <code>#bar</code>'s width to the power as a whole percentage, such as <code>\"40%\"</code>. The page renders a new putt when it loads.",
    "Bonus (not tested): listen for the arrow keys and Space, and run a <code>requestAnimationFrame</code> loop that calls <code>puttStep</code> and <code>render</code>, then shows the result once the putt is done.",
  ],
  tests: [
    {
      run: (t) => {
        const powerAt = fn(t, "powerAt");
        const cases = [[0, 0], [0.5, 0.5], [1, 1], [1.5, 0.5], [2, 0], [2.5, 0.5], [7, 1]];
        cases.forEach(([at, want]) => {
          expect(
            near(powerAt(at), want, 1e-9),
            `powerAt(${at}) should be ${want}, not ${powerAt(at)}.`,
          );
        });
      },
      text: "<code>powerAt</code> rises to 1 at half the period, falls back to 0, and repeats.",
    },
    {
      run: (t) => {
        const newPutt = fn(t, "newPutt");
        const a = newPutt();
        return a !== newPutt() && a.aim === 0 && a.power === 0 &&
          a.stage === "aim" && a.t === 0;
      },
      text: "<code>newPutt()</code> returns a fresh putt in the <code>\"aim\"</code> stage.",
    },
    {
      run: (t) => {
        const puttStep = fn(t, "puttStep");
        const putt = { aim: 0, power: 0, stage: "aim", t: 0 };
        steps(puttStep, putt, 0.5, { right: true });
        expect(near(putt.aim, 0.4, 1e-6), "Holding right for 0.5 seconds should aim at 0.4.");
        steps(puttStep, putt, 5, { left: true });
        expect(putt.aim === -1, "Aim should stop at -1.");
        return putt.stage === "aim";
      },
      text: "Holding left or right turns the aim at 0.8 a second, between -1 and 1.",
    },
    {
      run: (t) => {
        const puttStep = fn(t, "puttStep");
        const putt = { aim: 0.2, power: 0, stage: "aim", t: 3 };
        const back = puttStep(putt, 0.05, { hit: true });
        expect(back === putt, "puttStep should return the putt.");
        expect(putt.stage === "power" && putt.t === 0, "A hit while aiming should start the power stage with t at 0.");
        steps(puttStep, putt, 0.8);
        expect(near(putt.power, 0.8, 1e-6), "0.8 seconds into the power stage, power should be 0.8.");
        steps(puttStep, putt, 0.4);
        expect(near(putt.power, 0.8, 1e-6), "At 1.2 seconds the bar is on its way down, at 0.8 again.");
        puttStep(putt, 0.05, { hit: true });
        const power = putt.power;
        steps(puttStep, putt, 1, { hit: true, right: true });
        return putt.stage === "done" && putt.power === power && putt.aim === 0.2;
      },
      text: "A hit starts the power bar, a second hit sets it, and after that nothing changes.",
    },
    {
      run: (t) => {
        const result = fn(t, "result");
        return result({ aim: 0.3, power: 0.5 }, 6) === "Wide" &&
          result({ aim: 0, power: 0.25 }, 6) === "Short" &&
          result({ aim: 0, power: 0.75 }, 6) === "Long" &&
          result({ aim: 0.05, power: 0.5 }, 6) === "In the hole!" &&
          result({ aim: -0.1, power: 0.54 }, 6) === "In the hole!";
      },
      text: "<code>result</code> says <code>Wide</code>, <code>Short</code>, <code>Long</code> or <code>In the hole!</code>.",
    },
    {
      run: (t) => {
        expect(t.$("#stage").textContent.trim() === "aim", "When the page loads, #stage should say aim.");
        fn(t, "render")({ aim: 0, power: 0.4, stage: "power", t: 0.4 });
        return t.$("#stage").textContent.trim() === "power" &&
          t.$("#bar").style.width === "40%";
      },
      text: "<code>render</code> shows the stage and sizes <code>#bar</code> to the power.",
    },
  ],
  title: "Mini Golf Putt",
};
