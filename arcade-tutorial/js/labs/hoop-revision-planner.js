// Lab: a revision planner that shares out study hours, practising
// Homegrown Basketball's upgrade rules: a step cost that doubles above a
// threshold, a raise() that returns a new object or null, and a greedy
// autoSpend() led by a focus's weights.
import { expect, fn, sameObject } from "./checks.js";

export default {
  firstTab: "js",
  intro: `
    <p>Exams are coming, and a revision planner shares out a student's
    study hours. Each subject has a <strong>score</strong> from 0 to 100.
    One hour of revision raises a score by 1, but past 80 the going gets
    harder: each point above 80 takes <strong>two</strong> hours.</p>
    <p>The student picks a <strong>focus</strong>, an object saying how
    much each subject matters to them (<code>{ maths: 2, art: 1 }</code>,
    say), and the planner spends the hours for them, a little at a time,
    always on the subject that's best value right now. That is exactly how
    Homegrown Basketball grows a teammate along his growth focus. Write
    each function as a top-level <strong>function declaration</strong>.
    The tests check the functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Revision Planner</h1>
`,
    js: `function stepCost(value) {
  return value + 1 > 80 ? 2 : 1;
}

function raise(scores, hours, subject) {
  const value = scores[subject];
  if (value >= 100) return null;
  const cost = stepCost(value);
  if (cost > hours) return null;
  return { hours: hours - cost, scores: { ...scores, [subject]: value + 1 } };
}

function autoSpend(scores, focus, hours) {
  let current = { hours, scores: { ...scores } };
  for (;;) {
    let best = null;
    let bestScore = 0;
    for (const subject of Object.keys(focus)) {
      const weight = focus[subject];
      if (!weight) continue;
      const next = raise(current.scores, current.hours, subject);
      if (!next) continue;
      const cost = current.hours - next.hours;
      const value = (weight / cost) * (1.5 - current.scores[subject] / 100);
      if (value > bestScore) {
        bestScore = value;
        best = next;
      }
    }
    if (!best) break;
    current = best;
  }
  return current;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Revision Planner</h1>
<p>Bonus: show each subject's score as a bar here.</p>
`,
    js: `function stepCost(value) {
}

function raise(scores, hours, subject) {
}

function autoSpend(scores, focus, hours) {
}
`,
  },
  stories: [
    "<code>stepCost(value)</code> is the hours it takes to raise a score from <code>value</code> to <code>value + 1</code>: 2 if the new score would be above 80, otherwise 1.",
    "<code>raise(scores, hours, subject)</code> tries to raise one subject by 1. It returns <code>null</code> if that score is already 100 or there aren't enough hours for the step. Otherwise it returns a <strong>new</strong> object <code>{ scores, hours }</code>: a copy of <code>scores</code> with that subject 1 higher, and the hours left. It never changes the <code>scores</code> object it was given.",
    "<code>autoSpend(scores, focus, hours)</code> spends hours one step at a time. Each time round, look at every subject in <code>focus</code> (in <code>Object.keys(focus)</code> order) with a weight above 0 that <code>raise</code> can still raise, and give it a value of <code>(weight / cost) * (1.5 - score / 100)</code>. Raise the subject with the highest value (on a tie, the first one found). Stop when nothing can be raised. Return <code>{ scores, hours }</code> without changing the <code>scores</code> you were given.",
  ],
  tests: [
    {
      run: (t) => {
        const stepCost = fn(t, "stepCost");
        [[0, 1], [50, 1], [79, 1], [80, 2], [81, 2], [99, 2]].forEach(([value, want]) => {
          const got = stepCost(value);
          expect(got === want, `stepCost(${value}) should be ${want}, not ${got}.`);
        });
      },
      text: "<code>stepCost</code> is 1 up to 80 (79 to 80 still costs 1) and 2 from then on.",
    },
    {
      run: (t) => {
        const raise = fn(t, "raise");
        const scores = { art: 70, maths: 79 };
        const got = raise(scores, 5, "maths");
        expect(got && typeof got === "object", "raise should return an object when it can raise the score.");
        expect(
          sameObject(got.scores, { art: 70, maths: 80 }) && got.hours === 4,
          "Raising maths from 79 should give maths 80 with 4 hours left, " +
            `not ${JSON.stringify(got)}.`,
        );
        expect(
          scores.maths === 79 && got.scores !== scores,
          "raise changed the scores it was given. Return a copy with " +
            "{ ...scores, [subject]: value + 1 }.",
        );
        const dear = raise({ maths: 85 }, 3, "maths");
        expect(dear && dear.hours === 1 && dear.scores.maths === 86, "Raising 85 to 86 should cost 2 hours.");
      },
      text: "<code>raise</code> returns a new <code>{ scores, hours }</code> and leaves the original scores alone.",
    },
    {
      run: (t) => {
        const raise = fn(t, "raise");
        expect(raise({ maths: 100 }, 9, "maths") === null, "A score of 100 can't be raised: return null.");
        expect(raise({ maths: 90 }, 1, "maths") === null, "Raising 90 needs 2 hours, so with 1 hour return null.");
        expect(raise({ maths: 40 }, 0, "maths") === null, "With no hours left, return null.");
      },
      text: "<code>raise</code> returns <code>null</code> for a score of 100 or when the hours won't cover the step.",
    },
    {
      run: (t) => {
        const autoSpend = fn(t, "autoSpend");
        const got = autoSpend({ art: 70, maths: 50 }, { art: 1, maths: 1 }, 3);
        expect(
          got && sameObject(got.scores, { art: 70, maths: 53 }) && got.hours === 0,
          "With equal weights the lower score is better value, so 3 hours " +
            `should all go on maths (53), not ${JSON.stringify(got)}.`,
        );
      },
      text: "With equal weights, hours go to the weaker subject first: maths 50 and art 70 with 3 hours gives maths 53.",
    },
    {
      run: (t) => {
        const autoSpend = fn(t, "autoSpend");
        const scores = { art: 70, maths: 50 };
        const got = autoSpend(scores, { art: 2, maths: 1 }, 12);
        expect(
          got && sameObject(got.scores, { art: 80, maths: 52 }) && got.hours === 0,
          "A weight of 2 makes art the better buy until it reaches 80, " +
            "where steps cost double; then maths wins. Expected art 80 and " +
            `maths 52, not ${JSON.stringify(got && got.scores)}.`,
        );
        expect(
          scores.art === 70 && scores.maths === 50,
          "autoSpend changed the scores it was given. Work on a copy.",
        );
      },
      text: "Weights and the doubled cost both count: art (weight 2) climbs to 80, then the cheaper maths steps win.",
    },
    {
      run: (t) => {
        const autoSpend = fn(t, "autoSpend");
        const one = autoSpend({ maths: 90 }, { maths: 1 }, 5);
        expect(
          one && one.scores.maths === 92 && one.hours === 1,
          "5 hours at 2 a step raise 90 to 92 and leave 1 hour that can't " +
            `be spent, not ${JSON.stringify(one)}.`,
        );
        const capped = autoSpend({ maths: 99 }, { maths: 1 }, 10);
        expect(
          capped && capped.scores.maths === 100 && capped.hours === 8,
          "A score stops at 100, keeping the hours that are left.",
        );
      },
      text: "<code>autoSpend</code> stops when nothing more can be raised, and keeps the hours it couldn't spend.",
    },
    {
      run: (t) => {
        const autoSpend = fn(t, "autoSpend");
        const got = autoSpend({ art: 30, maths: 60, music: 20 }, { art: 0, maths: 1 }, 4);
        expect(
          got && sameObject(got.scores, { art: 30, maths: 64, music: 20 }),
          "Only subjects in the focus with a weight above 0 should be " +
            `raised: expected maths 64 and the rest unchanged, not ` +
            `${JSON.stringify(got && got.scores)}.`,
        );
      },
      text: "Subjects with a weight of 0, or missing from the focus, are never raised (but stay in the result).",
    },
  ],
};
