// Lab: a schools quiz league, practising Homegrown Basketball's league.js:
// a circle-method round robin, a standings table sorted with tiebreaks,
// and seeding the top teams into a knockout.
import { expect, fn, sameList } from "./checks.js";

// Every pair of 0..count-1 exactly once, as "a-b" strings with a < b.
function allPairs(count) {
  const out = [];
  for (let a = 0; a < count; a += 1) {
    for (let b = a + 1; b < count; b += 1) out.push(`${a}-${b}`);
  }
  return out;
}

function pairKey([a, b]) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

// Six quiz nights between six schools (indexes 0 to 5).
function nights() {
  return [
    { away: 5, home: 3, score: [30, 20] },
    { away: 4, home: 0, score: [25, 15] },
    { away: 2, home: 1, score: [50, 45] },
    { away: 0, home: 5, score: [40, 30] },
    { away: 1, home: 4, score: [20, 10] },
    { away: 3, home: 2, score: [30, 35] },
  ];
}

export default {
  firstTab: "js",
  intro: `
    <p>Schools in the county meet for quiz nights. Every school must face
    every other school exactly once, a few rounds at a time, then a table
    decides who's on top and the best four go into a knockout final night.
    Teams are just <strong>indexes</strong> (0, 1, 2...), like Homegrown
    Basketball's league, where team 0 is always yours.</p>
    <p>Write the league's three jobs as top-level <strong>function
    declarations</strong>. The tests check the functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>School Quiz League</h1>
`,
    js: `function roundRobin(count) {
  const ids = Array.from({ length: count }, (_, i) => i);
  const rounds = [];
  for (let r = 0; r < count - 1; r += 1) {
    const pairs = [];
    for (let i = 0; i < count / 2; i += 1) {
      pairs.push([ids[i], ids[count - 1 - i]]);
    }
    rounds.push(pairs);
    ids.splice(1, 0, ids.pop());
  }
  return rounds;
}

function standings(count, results) {
  const rows = Array.from({ length: count }, (_, index) => {
    return { diff: 0, index, l: 0, pa: 0, pf: 0, w: 0 };
  });
  for (const r of results) {
    const [hs, as] = r.score;
    const home = rows[r.home];
    const away = rows[r.away];
    home.pf += hs;
    home.pa += as;
    away.pf += as;
    away.pa += hs;
    if (hs > as) {
      home.w += 1;
      away.l += 1;
    } else {
      away.w += 1;
      home.l += 1;
    }
  }
  for (const row of rows) row.diff = row.pf - row.pa;
  return rows.sort((a, b) => b.w - a.w || b.diff - a.diff || b.pf - a.pf || a.index - b.index);
}

function semiFinals(table) {
  const seed = (n) => table[n - 1].index;
  return [[seed(1), seed(4)], [seed(2), seed(3)]];
}
`,
  },
  starter: {
    css: "",
    html: `<h1>School Quiz League</h1>
<p>Bonus: show the table as an HTML table here.</p>
`,
    js: `function roundRobin(count) {
}

function standings(count, results) {
}

function semiFinals(table) {
}
`,
  },
  stories: [
    "<code>roundRobin(count)</code> (for an even <code>count</code>) returns <code>count - 1</code> rounds. Each round is an array of <code>count / 2</code> pairs <code>[a, b]</code>. Use the <strong>circle method</strong>: start with <code>ids = [0, 1, ..., count - 1]</code>. For each round, pair <code>ids[i]</code> with <code>ids[count - 1 - i]</code> for <code>i</code> from 0 to <code>count / 2 - 1</code>; then keep <code>ids[0]</code> where it is and turn the rest one step with <code>ids.splice(1, 0, ids.pop())</code>.",
    "<code>standings(count, results)</code> builds one row per team, <code>{ index, w, l, pf, pa, diff }</code> (wins, losses, points for, points against, and <code>pf - pa</code>), from results like <code>{ home, away, score: [homePoints, awayPoints] }</code>. A higher score wins; there are no draws (if the scores are level, count it as an away win). Return the rows sorted: most wins first, then the bigger <code>diff</code>, then the bigger <code>pf</code>, then the lower <code>index</code>.",
    "<code>semiFinals(table)</code> takes a sorted table from <code>standings</code> and returns the two semi-finals as team indexes: <code>[[seed 1, seed 4], [seed 2, seed 3]]</code>, where seed 1 is the top row.",
  ],
  tests: [
    {
      run: (t) => {
        const roundRobin = fn(t, "roundRobin");
        const rounds = roundRobin(4);
        expect(Array.isArray(rounds) && rounds.length === 3, "Four schools need 3 rounds.");
        expect(
          sameList(rounds[0], [[0, 3], [1, 2]]),
          `The first round pairs ids[0] with ids[3] and ids[1] with ids[2]: [[0, 3], [1, 2]], not ${JSON.stringify(rounds[0])}.`,
        );
        expect(
          sameList(rounds[1], [[0, 2], [3, 1]]),
          "After turning [0, 1, 2, 3] one step it's [0, 3, 1, 2], so round " +
            `two is [[0, 2], [3, 1]], not ${JSON.stringify(rounds[1])}.`,
        );
      },
      text: "Four schools: three rounds, starting <code>[[0, 3], [1, 2]]</code> then <code>[[0, 2], [3, 1]]</code>.",
    },
    {
      run: (t) => {
        const roundRobin = fn(t, "roundRobin");
        const rounds = roundRobin(8);
        expect(rounds.length === 7, `Eight schools need 7 rounds, not ${rounds.length}.`);
        rounds.forEach((pairs, r) => {
          const teams = pairs.flat().sort((a, b) => a - b);
          expect(
            sameList(teams, [0, 1, 2, 3, 4, 5, 6, 7]),
            `In round ${r + 1} every school should play exactly once.`,
          );
        });
        const met = rounds.flat().map(pairKey).sort();
        expect(
          sameList(met, allPairs(8).sort()),
          "Across all the rounds, every pair of schools should meet exactly once.",
        );
      },
      text: "Eight schools: seven rounds, everyone plays once a round, and every pair meets exactly once.",
    },
    {
      run: (t) => {
        const standings = fn(t, "standings");
        const table = standings(6, nights());
        expect(Array.isArray(table) && table.length === 6, "There should be one row for each of the 6 schools.");
        const row = table.find((x) => x.index === 3);
        expect(
          row && row.w === 2 && row.l === 0 && row.pf === 65 && row.pa === 50 && row.diff === 15,
          "School 3 won 2 and lost 0, scoring 65 and conceding 50 " +
            `(diff 15). Got ${JSON.stringify(row)}.`,
        );
        const five = table.find((x) => x.index === 5);
        expect(
          five && five.w === 1 && five.l === 1 && five.pf === 60 && five.pa === 60 && five.diff === 0,
          "School 5 won at home and lost away: 1 win, 1 loss, 60 for and " +
            `60 against. Got ${JSON.stringify(five)}.`,
        );
      },
      text: "Each row counts wins, losses, points for and against, and the difference.",
    },
    {
      run: (t) => {
        const standings = fn(t, "standings");
        const order = standings(6, nights()).map((x) => x.index);
        expect(
          sameList(order, [3, 5, 0, 4, 1, 2]),
          "Sorted by wins, then diff, then points for, the order is " +
            "3, 5, 0, 4, 1, 2 (schools 5, 0 and 4 all have 1 win and a diff " +
            `of 0, so points for decides), not ${order.join(", ")}.`,
        );
      },
      text: "The table is sorted by wins, then points difference, then points for.",
    },
    {
      run: (t) => {
        const standings = fn(t, "standings");
        const level = standings(4, [{ away: 1, home: 0, score: [20, 20] }]);
        const zero = level.find((x) => x.index === 0);
        const one = level.find((x) => x.index === 1);
        expect(zero.l === 1 && one.w === 1, "Level scores count as an away win.");
        const order = level.map((x) => x.index);
        expect(
          sameList(order, [1, 0, 2, 3]),
          "Schools 2 and 3 have identical rows, so the lower index goes " +
            `first: expected 1, 0, 2, 3, not ${order.join(", ")}.`,
        );
      },
      text: "Level scores go to the away school, and teams level on everything are ordered by index.",
    },
    {
      run: (t) => {
        const standings = fn(t, "standings");
        const semiFinals = fn(t, "semiFinals");
        const got = semiFinals(standings(6, nights()));
        expect(
          sameList(got, [[3, 4], [5, 0]]),
          "Seeds 1 to 4 are schools 3, 5, 0 and 4, so the semi-finals are " +
            `[[3, 4], [5, 0]], not ${JSON.stringify(got)}.`,
        );
      },
      text: "<code>semiFinals</code> pairs seed 1 with seed 4 and seed 2 with seed 3.",
    },
  ],
};
