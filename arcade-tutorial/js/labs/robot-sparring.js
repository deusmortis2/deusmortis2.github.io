// Lab: a robot sparring ring, practising a damage function that answers
// "blocked", "hurt" or points, a cooldown that refills charges one at a
// time, a level-based recharge time and XP that can level up repeatedly.
import { expect, fn, near } from "./checks.js";

function robot(overrides = {}) {
  return { down: false, guarding: false, hp: 3, points: 50, ...overrides };
}

function battery(overrides = {}) {
  return { charges: 0, clock: 0, max: 3, refill: 2, ...overrides };
}

export default {
  firstTab: "js",
  intro: `
    <p>In the sparring ring, two practice robots punch it out. Each punch
    can be blocked by a guard, dent the other robot, or knock it down for
    points. Punches use up battery charges that refill over time, and
    winning bouts earns XP that makes the battery recharge faster.</p>
    <p>These are the same patterns as the dragon's fireballs and levels in
    Deus Draconis. Write each function as a top-level <strong>function
    declaration</strong>. There's no preview: the tests check the
    functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Robot Sparring</h1>
`,
    js: `function hitRobot(target, damage) {
  if (target.guarding) return "blocked";
  target.hp -= damage;
  if (target.hp > 0) return "hurt";
  target.down = true;
  return target.points;
}

function rechargeTick(battery, dt) {
  if (battery.charges < battery.max) {
    battery.clock += dt;
  } else {
    battery.clock = 0;
  }
  if (battery.clock >= battery.refill) {
    battery.charges += 1;
    battery.clock = 0;
  }
  return battery;
}

function refillTime(level) {
  return Math.max(1, 4 * 0.8 ** (level - 1));
}

function xpNeeded(level) {
  return 10 + level * 5;
}

function addXp(progress, amount) {
  progress.xp += amount;
  let gained = 0;
  while (progress.xp >= xpNeeded(progress.level)) {
    progress.xp -= xpNeeded(progress.level);
    progress.level += 1;
    gained += 1;
  }
  return gained;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Robot Sparring</h1>
<p>Bonus: build a scoreboard for a bout here.</p>
`,
    js: `function hitRobot(target, damage) {
}

function rechargeTick(battery, dt) {
}

function refillTime(level) {
}

function xpNeeded(level) {
}

function addXp(progress, amount) {
}
`,
  },
  stories: [
    "<code>hitRobot(target, damage)</code> applies one punch. If <code>target.guarding</code> is true, nothing changes and it returns <code>\"blocked\"</code>. Otherwise it takes <code>damage</code> off <code>target.hp</code>. If the robot still has more than 0 hp it returns <code>\"hurt\"</code>; if not, it sets <code>target.down</code> to <code>true</code> and returns <code>target.points</code>.",
    "<code>rechargeTick(battery, dt)</code> runs one frame of the battery's cooldown. A battery is <code>{ charges, max, clock, refill }</code>. While <code>charges</code> is below <code>max</code>, add <code>dt</code> to <code>clock</code>; when full, set <code>clock</code> to 0. Then, if <code>clock</code> has reached <code>refill</code>, add one charge and set <code>clock</code> back to 0. Change the battery object and also return it.",
    "<code>refillTime(level)</code> returns the seconds to refill one charge: 4 at level 1, 20% quicker for each level after that (<code>4 * 0.8 ** (level - 1)</code>), but never less than 1.",
    "<code>xpNeeded(level)</code> returns the XP needed to finish that level: <code>10 + level * 5</code>.",
    "<code>addXp(progress, amount)</code> adds XP to <code>progress</code> (<code>{ level, xp }</code>). While the XP is enough to finish the current level, take that much XP off and go up a level. Leftover XP carries over. Return how many levels were gained.",
  ],
  tests: [
    {
      run: (t) => {
        const hitRobot = fn(t, "hitRobot");
        const target = robot();
        const result = hitRobot(target, 1);
        expect(
          result === "hurt",
          `A punch for 1 on a 3-hp robot should return "hurt", not ` +
            `${JSON.stringify(result)}.`,
        );
        expect(
          target.hp === 2 && target.down === false,
          "The robot should be left on 2 hp and still standing.",
        );
      },
      text: "A punch for 1 on a 3-hp robot returns <code>\"hurt\"</code> and leaves it on 2 hp.",
    },
    {
      run: (t) => {
        const hitRobot = fn(t, "hitRobot");
        const a = robot({ hp: 2 });
        const b = robot({ hp: 1, points: 80 });
        expect(
          hitRobot(a, 5) === 50 && a.down === true,
          "A punch that takes the robot below 0 hp should knock it down " +
            "and return its points (50).",
        );
        expect(
          hitRobot(b, 1) === 80 && b.down === true && b.hp === 0,
          "A punch that takes the robot to exactly 0 hp should knock it " +
            "down too, and return its points (80).",
        );
      },
      text: "A punch that takes the robot to 0 hp or below knocks it down and returns its <code>points</code>.",
    },
    {
      run: (t) => {
        const hitRobot = fn(t, "hitRobot");
        const target = robot({ guarding: true, hp: 1 });
        expect(
          hitRobot(target, 9) === "blocked",
          "Punching a guarding robot should return \"blocked\".",
        );
        expect(
          target.hp === 1 && target.down === false,
          "A blocked punch shouldn't change the robot at all.",
        );
      },
      text: "A guarding robot blocks: the result is <code>\"blocked\"</code> and its hp doesn't change.",
    },
    {
      run: (t) => {
        const rechargeTick = fn(t, "rechargeTick");
        const b = battery();
        rechargeTick(b, 0.5);
        expect(
          b.clock === 0.5 && b.charges === 0,
          "After 0.5 seconds the clock should be 0.5, with no new charge.",
        );
        rechargeTick(b, 1.5);
        expect(
          b.charges === 1 && b.clock === 0,
          "Once the clock reaches refill (2), add a charge and set the " +
            "clock back to 0.",
        );
      },
      text: "<code>rechargeTick</code> counts up the clock, and adds a charge (resetting the clock) once it reaches <code>refill</code>.",
    },
    {
      run: (t) => {
        const rechargeTick = fn(t, "rechargeTick");
        const b = battery({ charges: 3, clock: 1.5 });
        const returned = rechargeTick(b, 1);
        expect(
          b.charges === 3 && b.clock === 0,
          "A full battery should keep its clock at 0 and never go over max.",
        );
        expect(returned === b, "rechargeTick should return the battery.");
      },
      text: "A full battery keeps its clock at 0 and never goes over <code>max</code>. <code>rechargeTick</code> returns the same battery object.",
    },
    {
      run: (t) => {
        const rechargeTick = fn(t, "rechargeTick");
        const b = battery({ charges: 1, refill: 1 });
        for (let i = 0; i < 40; i += 1) rechargeTick(b, 0.25);
        expect(
          b.charges === 3 && b.clock === 0,
          `After ten seconds the battery should be full (3 charges, clock ` +
            `0), not ${b.charges} charges with the clock on ${b.clock}.`,
        );
      },
      text: "Ten seconds of small ticks fills a battery to <code>max</code> and no further.",
    },
    {
      run: (t) => {
        const refillTime = fn(t, "refillTime");
        expect(refillTime(1) === 4, "refillTime(1) should be 4.");
        expect(
          near(refillTime(2), 3.2, 1e-9) && near(refillTime(4), 2.048, 1e-9),
          "Each level should be 20% quicker: 3.2 at level 2 and 2.048 at " +
            "level 4.",
        );
        expect(
          refillTime(10) === 1 && refillTime(50) === 1,
          "refillTime should never drop below 1.",
        );
      },
      text: "<code>refillTime</code> is 4 at level 1, 3.2 at level 2, and never drops below 1.",
    },
    {
      run: (t) => {
        const xpNeeded = fn(t, "xpNeeded");
        [[1, 15], [2, 20], [10, 60]].forEach(([level, want]) => {
          const got = xpNeeded(level);
          expect(
            got === want,
            `xpNeeded(${level}) should be ${want}, not ${got}.`,
          );
        });
      },
      text: "<code>xpNeeded</code> is 15 for level 1, 20 for level 2 and 60 for level 10.",
    },
    {
      run: (t) => {
        const addXp = fn(t, "addXp");
        const p = { level: 1, xp: 0 };
        const none = addXp(p, 10);
        expect(none === 0, "10 XP at level 1 isn't enough to level up.");
        const one = addXp(p, 10);
        expect(one === 1, "Another 10 XP should gain one level.");
        expect(
          p.level === 2 && p.xp === 5,
          `Expected level 2 with 5 XP left over, not level ${p.level} with ` +
            `${p.xp} XP.`,
        );
      },
      text: "<code>addXp</code> levels up once the XP is enough, and the leftover carries over: 10 + 10 XP at level 1 is level 2 with 5 XP.",
    },
    {
      run: (t) => {
        const addXp = fn(t, "addXp");
        const p = { level: 1, xp: 0 };
        const gained = addXp(p, 65);
        expect(
          gained === 3 && p.level === 4 && p.xp === 5,
          "65 XP from level 1 should gain 3 levels (15 + 20 + 25) with 5 " +
            `left over, not ${gained} levels to level ${p.level} with ` +
            `${p.xp} XP. Keep levelling up while there's enough XP.`,
        );
      },
      text: "One big reward can gain several levels: 65 XP from level 1 is three levels (15 + 20 + 25), with 5 left over.",
    },
  ],
};
