// Lab: a wedding seating planner with undo, practising the chess engine's
// make and unmake: record what a change overwrote on a stack, take the
// change straight back if it breaks a rule, and try every option without
// copying anything.
import { expect, fn, sameList } from "./checks.js";

const snapshot = (plan) => JSON.stringify(plan);

export default {
  firstTab: "js",
  intro: `
    <p>A wedding planner seats guests along one long table. Chairs are
    numbered from 0, and chairs next to each other (like 3 and 4) are
    neighbours. Some guests are <strong>rivals</strong> and must never sit
    side by side.</p>
    <p>A plan is one object, <code>{ seats, rivals, history }</code>:
    <code>seats</code> has a guest's name or <code>null</code> for each
    chair, <code>rivals</code> is a list of pairs like
    <code>["Ada", "Bo"]</code>, and <code>history</code> is an undo stack.
    Work the way the chess engine does: every change pushes what it
    overwrote onto the stack, so it can be undone exactly, and a change that
    breaks the rules undoes itself. Write each function as a top-level
    <strong>function declaration</strong>.</p>`,
  solution: {
    css: "",
    html: `<h1>Seating Plan</h1>
`,
    js: `function newPlan(chairs, rivals) {
  return { history: [], rivals, seats: Array(chairs).fill(null) };
}

function areRivals(plan, a, b) {
  return plan.rivals.some(([x, y]) => {
    return (x === a && y === b) || (x === b && y === a);
  });
}

function quarrel(plan, chair) {
  const guest = plan.seats[chair];
  return [chair - 1, chair + 1].some((n) => {
    const other = plan.seats[n];
    return other != null && areRivals(plan, guest, other);
  });
}

function seat(plan, guest, chair) {
  const from = plan.seats.indexOf(guest);
  plan.history.push({ chair, from, guest, was: plan.seats[chair] });
  if (from !== -1) plan.seats[from] = null;
  plan.seats[chair] = guest;
  if (quarrel(plan, chair)) {
    unseat(plan);
    return false;
  }
  return true;
}

function unseat(plan) {
  const last = plan.history.pop();
  plan.seats[last.chair] = last.was;
  if (last.from !== -1) plan.seats[last.from] = last.guest;
}

function safeChairs(plan, guest) {
  return plan.seats.map((_, chair) => chair).filter((chair) => {
    if (!seat(plan, guest, chair)) return false;
    unseat(plan);
    return true;
  });
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Seating Plan</h1>
<p>Bonus: draw the table and seat guests with buttons.</p>
`,
    js: `function newPlan(chairs, rivals) {
  return { history: [], rivals, seats: Array(chairs).fill(null) };
}

function areRivals(plan, a, b) {
}

function quarrel(plan, chair) {
}

function seat(plan, guest, chair) {
}

function unseat(plan) {
}

function safeChairs(plan, guest) {
}
`,
  },
  stories: [
    "<code>areRivals(plan, a, b)</code> returns <code>true</code> if <code>[a, b]</code> or <code>[b, a]</code> is in <code>plan.rivals</code>.",
    "<code>quarrel(plan, chair)</code> returns <code>true</code> if the guest in that chair has a rival in the chair on either side (a chair past the end of the table, or an empty one, is no problem).",
    "<code>seat(plan, guest, chair)</code> first pushes <code>{ guest, chair, from, was }</code> onto <code>plan.history</code>: <code>from</code> is the chair the guest is in now (or <code>-1</code>), <code>was</code> is whoever is in <code>chair</code> now (or <code>null</code>). Then it moves the guest (emptying their old chair) into <code>chair</code>, which takes the chair from anyone sitting there. It returns <code>true</code>.",
    "If the guest ends up next to a rival, <code>seat</code> calls <code>unseat(plan)</code> straight away and returns <code>false</code>, so the plan is exactly as it was.",
    "<code>unseat(plan)</code> pops the last change off <code>plan.history</code> and puts everything back: <code>was</code> into <code>chair</code>, and the guest back into <code>from</code> if they had a seat.",
    "<code>safeChairs(plan, guest)</code> returns every chair number (smallest first) where <code>seat</code> succeeds, by trying each one with <code>seat</code> and undoing it with <code>unseat</code>. The plan must be exactly the same afterwards.",
  ],
  tests: [
    {
      run: (t) => {
        const areRivals = fn(t, "areRivals");
        const plan = fn(t, "newPlan")(4, [["Ada", "Bo"]]);
        expect(
          areRivals(plan, "Ada", "Bo") === true && areRivals(plan, "Bo", "Ada") === true,
          "Ada and Bo are rivals whichever way round you ask.",
        );
        expect(areRivals(plan, "Ada", "Cy") === false, "Ada and Cy aren't rivals.");
      },
      text: "<code>areRivals</code> works in either order.",
    },
    {
      run: (t) => {
        const plan = fn(t, "newPlan")(5, [["Ada", "Bo"]]);
        plan.seats = ["Ada", "Bo", null, "Cy", null];
        const quarrel = fn(t, "quarrel");
        expect(quarrel(plan, 0) === true, "Ada in chair 0 sits next to Bo: quarrel(plan, 0) should be true.");
        expect(quarrel(plan, 1) === true, "Bo in chair 1 sits next to Ada: quarrel(plan, 1) should be true.");
        expect(quarrel(plan, 3) === false, "Cy has no rivals: quarrel(plan, 3) should be false.");
      },
      text: "<code>quarrel</code> spots a rival in a neighbouring chair, including at the end of the table.",
    },
    {
      run: (t) => {
        const plan = fn(t, "newPlan")(4, []);
        const seat = fn(t, "seat");
        expect(seat(plan, "Ada", 2) === true, "seat(plan, \"Ada\", 2) should return true.");
        expect(sameList(plan.seats, [null, null, "Ada", null]), `Ada should be in chair 2. Seats: ${JSON.stringify(plan.seats)}.`);
        const top = plan.history[plan.history.length - 1];
        expect(
          plan.history.length === 1 && top.guest === "Ada" && top.chair === 2 &&
            top.from === -1 && top.was === null,
          `The history should hold { guest: "Ada", chair: 2, from: -1, was: null }. Got ${JSON.stringify(plan.history)}.`,
        );
        seat(plan, "Ada", 0);
        expect(sameList(plan.seats, ["Ada", null, null, null]), `Moving Ada to chair 0 should empty chair 2. Seats: ${JSON.stringify(plan.seats)}.`);
        expect(plan.history[1]?.from === 2, "The second history entry should have from: 2.");
      },
      text: "<code>seat</code> seats and moves guests and records each change on the history.",
    },
    {
      run: (t) => {
        const plan = fn(t, "newPlan")(3, []);
        const seat = fn(t, "seat");
        const unseat = fn(t, "unseat");
        seat(plan, "Ada", 0);
        seat(plan, "Bo", 1);
        seat(plan, "Cy", 1);
        expect(sameList(plan.seats, ["Ada", "Cy", null]), `Cy should take chair 1 from Bo. Seats: ${JSON.stringify(plan.seats)}.`);
        unseat(plan);
        expect(sameList(plan.seats, ["Ada", "Bo", null]), `One unseat should put Bo back in chair 1. Seats: ${JSON.stringify(plan.seats)}.`);
        seat(plan, "Ada", 2);
        unseat(plan);
        expect(sameList(plan.seats, ["Ada", "Bo", null]), `Undoing Ada's move should put her back in chair 0. Seats: ${JSON.stringify(plan.seats)}.`);
        unseat(plan);
        unseat(plan);
        expect(
          sameList(plan.seats, [null, null, null]) && plan.history.length === 0,
          `Undoing everything should leave an empty table and an empty history. Seats: ${JSON.stringify(plan.seats)}.`,
        );
      },
      text: "<code>unseat</code> undoes changes one at a time, newest first, including a guest who was bumped.",
    },
    {
      run: (t) => {
        const plan = fn(t, "newPlan")(4, [["Ada", "Bo"]]);
        const seat = fn(t, "seat");
        seat(plan, "Ada", 1);
        const before = snapshot(plan);
        const ok = seat(plan, "Bo", 2);
        expect(ok === false, "Seating Bo next to Ada should return false.");
        expect(snapshot(plan) === before, "After a refused seat, the plan (seats and history) should be exactly as before.");
        expect(seat(plan, "Bo", 3) === true, "Chair 3 isn't next to Ada, so Bo can sit there.");
      },
      text: "A seat next to a rival is refused and leaves no trace.",
    },
    {
      run: (t) => {
        const plan = fn(t, "newPlan")(6, [["Ada", "Bo"], ["Bo", "Cy"]]);
        const seat = fn(t, "seat");
        seat(plan, "Ada", 1);
        seat(plan, "Cy", 4);
        const before = snapshot(plan);
        const got = fn(t, "safeChairs")(plan, "Bo");
        expect(sameList(got, [1, 4]), `Bo can only sit in chair 1 (taking Ada's) or chair 4 (taking Cy's): [1, 4]. Got ${JSON.stringify(got)}.`);
        expect(snapshot(plan) === before, "safeChairs must leave the plan exactly as it found it.");
      },
      text: "<code>safeChairs</code> tries every chair and leaves the plan unchanged.",
    },
  ],
  title: "Seating Plan",
};
