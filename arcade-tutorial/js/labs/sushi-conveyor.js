// Lab: a sushi bar's conveyor belt, practising a timetable built from data
// with a shrinking gap (lerp), releasing what's due with a while loop, and
// a break clock that keeps running across rounds.
import { expect, fn, near } from "./checks.js";

function sameBelt(belt, expected) {
  return (
    Array.isArray(belt) &&
    belt.length === expected.length &&
    belt.every((plate, i) => {
      return plate.dish === expected[i][1] && near(plate.at, expected[i][0], 1e-6);
    })
  );
}

// The belt from the story example: menu of three, gaps 10 to 5, 40 seconds.
const example = [
  [1, "salmon"],
  [10.875, "tuna"],
  [19.515625, "egg"],
  [27.076171875, "salmon"],
  [33.691650390625, "tuna"],
];

function plates(...ats) {
  return ats.map((at, i) => ({ at, dish: `dish${i}` }));
}

export default {
  firstTab: "js",
  intro: `
    <p>A sushi bar sends plates round on a conveyor belt. During each
    rush, plates come out further apart at first and closer together as it
    gets busier. Before the rush starts, the kitchen writes out the whole
    timetable, just like Deus Draconis plans its monster spawns.</p>
    <p>The chef also gets a tea break after every 30 seconds of
    <em>actual work</em>. That clock works like the Draconis maths clock:
    it isn't reset when a new rush starts, and it only runs while the
    chef is working. Write each function as a top-level <strong>function
    declaration</strong>. There's no preview this time: the tests check the
    functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Sushi Conveyor</h1>
`,
    js: `function buildBelt(menu, startGap, endGap, rushSeconds) {
  const belt = [];
  let at = 1;
  while (at < rushSeconds - 5) {
    belt.push({ at, dish: menu[belt.length % menu.length] });
    at += startGap + (endGap - startGap) * (at / rushSeconds);
  }
  return belt;
}

function releasePlates(belt, nextIndex, time) {
  const released = [];
  while (nextIndex < belt.length && belt[nextIndex].at <= time) {
    released.push(belt[nextIndex]);
    nextIndex += 1;
  }
  return { nextIndex, released };
}

function createBreakClock(every) {
  return { every, nextBreak: every, worked: 0 };
}

function tickBreakClock(clock, dt) {
  clock.worked += dt;
  return clock.worked >= clock.nextBreak;
}

function takeBreak(clock) {
  clock.nextBreak += clock.every;
}

function secondsUntilBreak(clock) {
  return Math.max(0, Math.ceil(clock.nextBreak - clock.worked));
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Sushi Conveyor</h1>
<p>Bonus: show the belt's timetable here.</p>
`,
    js: `function buildBelt(menu, startGap, endGap, rushSeconds) {
}

function releasePlates(belt, nextIndex, time) {
}

function createBreakClock(every) {
}

function tickBreakClock(clock, dt) {
}

function takeBreak(clock) {
}

function secondsUntilBreak(clock) {
}
`,
  },
  stories: [
    "<code>buildBelt(menu, startGap, endGap, rushSeconds)</code> returns the timetable: an array of <code>{ at, dish }</code>. The first plate is at <code>at = 1</code>. Dishes take turns through <code>menu</code> in order, going back to the start when they run out. After each plate, the next one is <code>startGap + (endGap - startGap) * (at / rushSeconds)</code> seconds later. Keep adding plates while <code>at</code> is less than <code>rushSeconds - 5</code>.",
    "For example, <code>buildBelt([\"salmon\", \"tuna\", \"egg\"], 10, 5, 40)</code> gives five plates: salmon at 1, tuna at 10.875, egg at 19.515625, salmon at 27.076171875 and tuna at 33.691650390625.",
    "<code>releasePlates(belt, nextIndex, time)</code> starts at <code>belt[nextIndex]</code> and releases every plate whose <code>at</code> is less than or equal to <code>time</code>, stopping at the first that isn't due yet or at the end of the belt. It returns <code>{ released, nextIndex }</code>: the released plates in order, and the index of the next plate still waiting.",
    "<code>createBreakClock(every)</code> returns <code>{ every, nextBreak, worked }</code> with <code>worked</code> at 0 and the first break due at <code>every</code> seconds.",
    "<code>tickBreakClock(clock, dt)</code> adds <code>dt</code> to <code>clock.worked</code> (changing the clock object) and returns <code>true</code> if a break is now due (<code>worked</code> has reached <code>nextBreak</code>), otherwise <code>false</code>.",
    "<code>takeBreak(clock)</code> moves <code>nextBreak</code> on by <code>every</code>. It doesn't touch <code>worked</code>.",
    "<code>secondsUntilBreak(clock)</code> returns the whole number of seconds to show on the counter: the time left rounded <strong>up</strong>, and never below 0.",
  ],
  tests: [
    {
      run: (t) => {
        const buildBelt = fn(t, "buildBelt");
        const belt = buildBelt(["salmon", "tuna", "egg"], 10, 5, 40);
        expect(
          Array.isArray(belt) && belt.length === example.length,
          `Expected ${example.length} plates, got ` +
            `${Array.isArray(belt) ? belt.length : JSON.stringify(belt)}.`,
        );
        expect(
          sameBelt(belt, example),
          "The plates' times or dishes don't match the example. Work out " +
            "each gap from the plate you've just added.",
        );
      },
      text: "<code>buildBelt([\"salmon\", \"tuna\", \"egg\"], 10, 5, 40)</code> gives the five plates from the example.",
    },
    {
      run: (t) => {
        const buildBelt = fn(t, "buildBelt");
        const belt = buildBelt(["maki"], 4, 4, 20);
        expect(
          sameBelt(belt, [
            [1, "maki"],
            [5, "maki"],
            [9, "maki"],
            [13, "maki"],
          ]),
          "With a gap of 4 over 20 seconds, plates should come at 1, 5, 9 " +
            `and 13, but they came at ${belt?.map?.((p) => p.at).join(", ")}.`,
        );
      },
      text: "With equal gaps of 4 over a 20-second rush, plates come at 1, 5, 9 and 13, and stop before 15.",
    },
    {
      run: (t) => {
        const buildBelt = fn(t, "buildBelt");
        const dishes = buildBelt(["a", "b"], 2, 2, 18).map((p) => p.dish);
        expect(
          dishes.join("") === "ababab",
          `Expected the dishes a, b, a, b, a, b, got ${dishes.join(", ")}.`,
        );
      },
      text: "Dishes take turns and go back to the start of the menu: <code>a, b, a, b, a, b</code>.",
    },
    {
      run: (t) => {
        const buildBelt = fn(t, "buildBelt");
        expect(
          buildBelt(["a"], 3, 3, 6).length === 0,
          "A 6-second rush stops before 1, so the belt should be empty.",
        );
      },
      text: "A rush too short for any plates (6 seconds, so nothing from 1 onwards) gives an empty belt.",
    },
    {
      run: (t) => {
        const releasePlates = fn(t, "releasePlates");
        const belt = plates(1, 3, 3, 8);
        const a = releasePlates(belt, 0, 3);
        const b = releasePlates(belt, 0, 0.5);
        expect(
          a?.released?.length === 3 &&
            a.released[0] === belt[0] &&
            a.released[2] === belt[2],
          "At time 3, the first three plates (two are due at 3) should be " +
            "released, in order.",
        );
        expect(a.nextIndex === 3, "After that, nextIndex should be 3.");
        expect(
          b.nextIndex === 0 && b.released.length === 0,
          "At time 0.5 nothing is due, so release nothing and keep " +
            "nextIndex at 0.",
        );
      },
      text: "<code>releasePlates</code> releases every plate due by <code>time</code> (including two due at once) and returns the next index.",
    },
    {
      run: (t) => {
        const releasePlates = fn(t, "releasePlates");
        const belt = plates(1, 3, 3, 8);
        const a = releasePlates(belt, 3, 7.9);
        const b = releasePlates(belt, 3, 8);
        const c = releasePlates(belt, 4, 100);
        expect(
          a.released.length === 0 && a.nextIndex === 3,
          "The plate at 8 isn't due at 7.9 yet.",
        );
        expect(
          b.released.length === 1 && b.released[0] === belt[3] &&
            b.nextIndex === 4,
          "A plate due at exactly 8 should be released at time 8.",
        );
        expect(
          c.released.length === 0 && c.nextIndex === 4,
          "At the end of the belt, release nothing and leave nextIndex " +
            "where it is.",
        );
      },
      text: "It starts from <code>nextIndex</code>, releases a plate exactly on time, and stops cleanly at the end of the belt.",
    },
    {
      run: (t) => {
        const clock = fn(t, "createBreakClock")(30);
        expect(
          clock?.every === 30 && clock.nextBreak === 30 && clock.worked === 0,
          "createBreakClock(30) should return { every: 30, nextBreak: 30, " +
            `worked: 0 }, not ${JSON.stringify(clock)}.`,
        );
      },
      text: "<code>createBreakClock(30)</code> returns <code>{ every: 30, nextBreak: 30, worked: 0 }</code>.",
    },
    {
      run: (t) => {
        const createBreakClock = fn(t, "createBreakClock");
        const tickBreakClock = fn(t, "tickBreakClock");
        const clock = createBreakClock(30);
        const early = tickBreakClock(clock, 20);
        const almost = tickBreakClock(clock, 9.5);
        const due = tickBreakClock(clock, 0.5);
        expect(
          early === false && almost === false,
          "tickBreakClock should return false before the break is due.",
        );
        expect(
          due === true,
          "After 30 seconds of work, tickBreakClock should return true.",
        );
        expect(clock.worked === 30, "clock.worked should add up to 30.");
      },
      text: "<code>tickBreakClock</code> adds up worked time and returns <code>true</code> once it reaches the next break.",
    },
    {
      run: (t) => {
        const createBreakClock = fn(t, "createBreakClock");
        const tickBreakClock = fn(t, "tickBreakClock");
        const takeBreak = fn(t, "takeBreak");
        const clock = createBreakClock(30);
        tickBreakClock(clock, 31);
        takeBreak(clock);
        const after = tickBreakClock(clock, 1);
        expect(
          clock.nextBreak === 60,
          "takeBreak should move nextBreak on by every (to 60).",
        );
        expect(
          clock.worked === 32 && after === false,
          "takeBreak shouldn't reset worked: after 31 + 1 seconds it " +
            "should be 32, with no break due.",
        );
      },
      text: "<code>takeBreak</code> moves the next break on by <code>every</code> without resetting <code>worked</code>, so overtime still counts.",
    },
    {
      run: (t) => {
        const secondsUntilBreak = fn(t, "secondsUntilBreak");
        const cases = [
          [30, 0, 30],
          [30, 20.2, 10],
          [60, 59.99, 1],
          [30, 31, 0],
        ];
        cases.forEach(([nextBreak, worked, want]) => {
          const got = secondsUntilBreak({ every: 30, nextBreak, worked });
          expect(
            got === want,
            `With nextBreak ${nextBreak} and worked ${worked}, expected ` +
              `${want}, not ${got}. Round up, and never go below 0.`,
          );
        });
      },
      text: "<code>secondsUntilBreak</code> rounds up (9.8 seconds left shows 10) and never shows less than 0.",
    },
  ],
};
