// Lab: a bottling line that fills one bottle every fixed tick, practising
// Homegrown Soccer's fixed-step loop: an accumulator that turns uneven
// frame times into even steps, a cap on a long frame, and a one-off
// button press that only counts on the first step of a frame.
import { expect, fn } from "./checks.js";

// Feeds the line a list of frame times and returns the line.
function run(t, frames) {
  const createLine = fn(t, "createLine");
  const update = fn(t, "update");
  const line = createLine();
  for (const dt of frames) update(line, dt, false);
  return line;
}

export default {
  firstTab: "js",
  intro: `
    <p>A bottling line fills exactly one bottle every <strong>eighth of a
    second</strong>, however fast or slow the computer watching it runs.
    The screen redraws at whatever rate it can manage, and each redraw
    reports how much time has passed (<code>dt</code>, in seconds).</p>
    <p>Build the same <strong>fixed-step accumulator</strong> Homegrown
    Soccer's match loop uses: save up the time, spend it in equal steps,
    keep the leftover for next time, and never try to catch up on more
    than half a second at once. Write each function as a top-level
    <strong>function declaration</strong>. The tests only check the
    functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Bottling Line</h1>
<p>Bonus: show the bottle count here and update it every frame.</p>
`,
    js: `const stepTime = 0.125;
const maxFrame = 0.5;

function createLine() {
  return { acc: 0, bottles: 0, rejected: 0 };
}

function fillStep(line, reject) {
  if (reject) line.rejected += 1;
  else line.bottles += 1;
}

function update(line, dt, reject = false) {
  line.acc += Math.min(dt, maxFrame);
  let steps = 0;
  while (line.acc >= stepTime) {
    line.acc -= stepTime;
    fillStep(line, reject && steps === 0);
    steps += 1;
  }
  return steps;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Bottling Line</h1>
<p>Bonus: show the bottle count here and update it every frame.</p>
`,
    js: `const stepTime = 0.125;
const maxFrame = 0.5;

function createLine() {
}

function fillStep(line, reject) {
}

function update(line, dt, reject = false) {
}
`,
  },
  stories: [
    "<code>createLine()</code> returns a new line: <code>{ acc: 0, bottles: 0, rejected: 0 }</code>. <code>acc</code> is the time saved up but not yet spent.",
    "<code>fillStep(line, reject)</code> runs one tick of the line. If <code>reject</code> is true the bottle is thrown out, so <code>rejected</code> goes up by 1; otherwise <code>bottles</code> goes up by 1.",
    "<code>update(line, dt, reject)</code> adds <code>dt</code> to <code>line.acc</code>, but never more than <code>maxFrame</code> (0.5) in one call. Then, while <code>acc</code> holds at least <code>stepTime</code>, it takes <code>stepTime</code> off and runs <code>fillStep</code>. Whatever is left stays in <code>acc</code> for the next call. It returns how many steps it ran.",
    "The reject button is a <strong>press</strong>, not a hold: when <code>reject</code> is true, only the <strong>first</strong> step of that <code>update</code> call rejects its bottle. The other steps fill bottles as normal.",
  ],
  tests: [
    {
      run: (t) => {
        const line = fn(t, "createLine")();
        expect(
          line && line.acc === 0 && line.bottles === 0 && line.rejected === 0,
          "createLine() should return { acc: 0, bottles: 0, rejected: 0 }.",
        );
      },
      text: "<code>createLine()</code> starts with nothing saved up and nothing filled.",
    },
    {
      run: (t) => {
        const fillStep = fn(t, "fillStep");
        const line = { acc: 0, bottles: 0, rejected: 0 };
        fillStep(line, false);
        fillStep(line, false);
        fillStep(line, true);
        expect(
          line.bottles === 2 && line.rejected === 1,
          "Two normal steps and one rejecting step should leave 2 bottles " +
            `and 1 rejected, not ${line.bottles} and ${line.rejected}.`,
        );
      },
      text: "<code>fillStep</code> fills a bottle, or rejects one when asked.",
    },
    {
      run: (t) => {
        const update = fn(t, "update");
        const line = fn(t, "createLine")();
        const a = update(line, 0.0625);
        expect(
          a === 0 && line.bottles === 0,
          "Half a step's worth of time (0.0625 s) shouldn't fill a bottle " +
            "yet, and update should return 0.",
        );
        const b = update(line, 0.0625);
        expect(
          b === 1 && line.bottles === 1 && line.acc === 0,
          "A second 0.0625 s makes a whole step: one bottle, return 1, and " +
            "acc back to 0.",
        );
      },
      text: "Short frames save up: two frames of 0.0625 s make one step.",
    },
    {
      run: (t) => {
        const update = fn(t, "update");
        const line = fn(t, "createLine")();
        const steps = update(line, 0.1875);
        expect(
          steps === 1 && line.bottles === 1 && line.acc === 0.0625,
          "A frame of 0.1875 s should run one step and keep 0.0625 s in " +
            `acc (it kept ${line.acc}).`,
        );
      },
      text: "The leftover time stays in <code>acc</code>.",
    },
    {
      run: (t) => {
        const fast = run(t, Array(16).fill(0.0625));
        const even = run(t, Array(8).fill(0.125));
        const slow = run(t, [0.5, 0.5]);
        const lumpy = run(t, [0.25, 0.0625, 0.4375, 0.25]);
        const counts = [fast, even, slow, lumpy].map((l) => l.bottles);
        expect(
          counts.every((n) => n === 8),
          "One second of time should always fill 8 bottles however it's " +
            `split into frames. Got ${counts.join(", ")}.`,
        );
      },
      text: "One second fills 8 bottles whether it arrives in 16 frames, 8, 2 or uneven ones.",
    },
    {
      run: (t) => {
        const update = fn(t, "update");
        const line = fn(t, "createLine")();
        const steps = update(line, 3);
        expect(
          steps === 4 && line.bottles === 4 && line.acc === 0,
          "A 3-second frame (the tab was hidden, say) should count as only " +
            `0.5 s: 4 steps. It ran ${steps}.`,
        );
      },
      text: "A huge frame is capped at half a second, so the line doesn't race to catch up.",
    },
    {
      run: (t) => {
        const update = fn(t, "update");
        const line = fn(t, "createLine")();
        const steps = update(line, 0.375, true);
        expect(
          steps === 3,
          `A 0.375 s frame should run 3 steps; it ran ${steps}.`,
        );
        expect(
          line.rejected === 1 && line.bottles === 2,
          "A press of the reject button should only reject the first " +
            `step's bottle: 1 rejected and 2 filled, not ${line.rejected} ` +
            `and ${line.bottles}.`,
        );
        update(line, 0.125, true);
        expect(
          line.rejected === 2,
          "A press in a later frame should reject that frame's first bottle.",
        );
      },
      text: "A reject press only applies to the first step of its frame.",
    },
  ],
  title: "Bottling Line",
};
