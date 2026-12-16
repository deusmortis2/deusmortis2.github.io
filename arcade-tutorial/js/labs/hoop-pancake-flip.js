// Lab: a pancake-flipping timing game, practising Homegrown Basketball's
// shot meter: a fill that grows with time, a target window whose size
// comes from skill, a graded release, and a flight that blends a straight
// line with a parabola for the arc.
import { expect, fn, near } from "./checks.js";

const close = (a, b) => near(a, b, 1e-9);

export default {
  firstTab: "js",
  intro: `
    <p>Pancake Day at the café! A meter fills while the cook holds the
    button, and the pancake flips when they let go. Let go inside the
    <strong>window</strong> and it's a perfect flip; a little outside is
    "slightly early" or "slightly late"; further out is "very early" or
    "very late". Better cooks get a bigger window, and bigger pans are
    more forgiving.</p>
    <p>Then the pancake flies up and lands back in the pan along an arc.
    This is the same maths as Homegrown Basketball's shot meter and the
    ball's flight to the rim. Write each function as a top-level
    <strong>function declaration</strong>; the tests check the
    functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Pancake Flip</h1>
`,
    js: `const fillTime = 0.8;
const panScale = { large: 1.4, medium: 1, small: 0.7 };

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function meterAt(seconds) {
  return seconds / fillTime;
}

function flipWindow(skill, pan) {
  const width = (0.05 + (skill / 100) * 0.1) * panScale[pan];
  return { centre: 0.8, width: clamp(width, 0.02, 0.3) };
}

function gradeFlip(release, window) {
  const half = window.width / 2;
  const off = release - window.centre;
  if (Math.abs(off) <= half) return "perfect";
  const side = off < 0 ? "early" : "late";
  const miss = Math.abs(off) - half;
  return miss <= 0.08 ? \`slightly \${side}\` : \`very \${side}\`;
}

function arcHeight(from, to, peak, p) {
  return from + (to - from) * p + 4 * peak * p * (1 - p);
}

function progress(t, duration) {
  return clamp(t / duration, 0, 1);
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Pancake Flip</h1>
<p>Bonus: hold a button to fill a meter bar and grade the release.</p>
`,
    js: `// Seconds the meter takes to fill from 0 to 1.
const fillTime = 0.8;
const panScale = { large: 1.4, medium: 1, small: 0.7 };

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function meterAt(seconds) {
}

function flipWindow(skill, pan) {
}

function gradeFlip(release, window) {
}

function arcHeight(from, to, peak, p) {
}

function progress(t, duration) {
}
`,
  },
  stories: [
    "<code>meterAt(seconds)</code> is how full the meter is after holding for <code>seconds</code>: <code>seconds / fillTime</code>. It can go past 1 if the cook holds on too long.",
    "<code>flipWindow(skill, pan)</code> returns <code>{ centre, width }</code>. The centre is always <code>0.8</code>. The width is <code>(0.05 + (skill / 100) * 0.1)</code> times <code>panScale[pan]</code>, then kept between 0.02 and 0.3 with <code>clamp</code>.",
    "<code>gradeFlip(release, window)</code> grades where the meter was let go. Inside the window (no further than half the width from the centre, either way) is <code>\"perfect\"</code>. Otherwise work out how far past the window's edge it was: up to 0.08 past is <code>\"slightly early\"</code> or <code>\"slightly late\"</code>, further is <code>\"very early\"</code> or <code>\"very late\"</code>. Early means below the centre.",
    "<code>arcHeight(from, to, peak, p)</code> is the pancake's height part of the way (<code>p</code>, from 0 to 1) through its flight: a straight line from <code>from</code> to <code>to</code>, plus a hump <code>4 * peak * p * (1 - p)</code> that is 0 at both ends and exactly <code>peak</code> in the middle.",
    "<code>progress(t, duration)</code> turns time into flight progress: <code>t / duration</code>, kept between 0 and 1.",
  ],
  tests: [
    {
      run: (t) => {
        const meterAt = fn(t, "meterAt");
        expect(close(meterAt(0), 0), "meterAt(0) should be 0.");
        expect(close(meterAt(0.4), 0.5), "After 0.4 seconds of a 0.8 second fill, the meter is half full (0.5).");
        expect(close(meterAt(1.2), 1.5), "Holding on too long goes past 1: meterAt(1.2) is 1.5.");
      },
      text: "<code>meterAt</code> fills from 0 to 1 in <code>fillTime</code> seconds and keeps going if held.",
    },
    {
      run: (t) => {
        const flipWindow = fn(t, "flipWindow");
        const w = flipWindow(50, "medium");
        expect(
          w && close(w.centre, 0.8) && close(w.width, 0.1),
          "A skill of 50 with a medium pan gives { centre: 0.8, width: " +
            `0.1 }, not ${JSON.stringify(w)}.`,
        );
        const big = flipWindow(100, "large");
        expect(close(big.width, 0.21), "Skill 100 with a large pan: 0.15 * 1.4 = 0.21.");
        const small = flipWindow(0, "small");
        expect(close(small.width, 0.035), "Skill 0 with a small pan: 0.05 * 0.7 = 0.035.");
      },
      text: "<code>flipWindow</code> widens with skill and with pan size: skill 50 and a medium pan give a width of 0.1.",
    },
    {
      run: (t) => {
        const flipWindow = fn(t, "flipWindow");
        const huge = flipWindow(500, "large");
        expect(close(huge.width, 0.3), "Even an impossible skill can't make the window wider than 0.3.");
        const tiny = flipWindow(-200, "small");
        expect(close(tiny.width, 0.02), "The window is never narrower than 0.02.");
      },
      text: "The window's width is clamped between 0.02 and 0.3.",
    },
    {
      run: (t) => {
        const gradeFlip = fn(t, "gradeFlip");
        const w = { centre: 0.5, width: 0.25 };
        [0.5, 0.45, 0.375, 0.625].forEach((release) => {
          const got = gradeFlip(release, w);
          expect(got === "perfect", `With the window 0.375 to 0.625, letting go at ${release} is "perfect", not ${JSON.stringify(got)}.`);
        });
      },
      text: "Anywhere inside the window, edges included, is <code>\"perfect\"</code>: with <code>{ centre: 0.5, width: 0.25 }</code>, that's 0.375 to 0.625.",
    },
    {
      run: (t) => {
        const gradeFlip = fn(t, "gradeFlip");
        const w = { centre: 0.5, width: 0.25 };
        const cases = [
          [0.3, "slightly early"], [0.7, "slightly late"],
          [0.2, "very early"], [0.9, "very late"],
        ];
        cases.forEach(([release, want]) => {
          const got = gradeFlip(release, w);
          expect(got === want, `With the window 0.375 to 0.625, letting go at ${release} should be "${want}", not ${JSON.stringify(got)}.`);
        });
      },
      text: "Up to 0.08 outside the window is \"slightly\" early or late; further is \"very\": 0.3 is slightly early, 0.9 very late.",
    },
    {
      run: (t) => {
        const arcHeight = fn(t, "arcHeight");
        expect(close(arcHeight(1, 1, 2, 0), 1), "At p = 0 the pancake is at its start height.");
        expect(close(arcHeight(1, 1, 2, 1), 1), "At p = 1 it is back at the end height.");
        expect(close(arcHeight(1, 1, 2, 0.5), 3), "Halfway, the hump adds exactly peak: 1 + 2 = 3.");
        expect(
          close(arcHeight(1, 3, 2, 0.5), 4) && close(arcHeight(0, 4, 1, 0.25), 1.75),
          "The straight line and the hump add together: arcHeight(0, 4, 1, 0.25) is 1 + 0.75 = 1.75.",
        );
      },
      text: "<code>arcHeight</code> starts at <code>from</code>, ends at <code>to</code>, and rises <code>peak</code> above the straight line halfway.",
    },
    {
      run: (t) => {
        const progress = fn(t, "progress");
        expect(close(progress(0.3, 0.6), 0.5), "progress(0.3, 0.6) should be 0.5.");
        expect(progress(-1, 0.6) === 0, "Progress is never below 0.");
        expect(progress(2, 0.6) === 1, "Progress stops at 1 once the flight is over.");
      },
      text: "<code>progress</code> is <code>t / duration</code>, kept between 0 and 1.",
    },
  ],
};
