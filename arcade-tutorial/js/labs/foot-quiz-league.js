// Lab: a pub quiz league, practising Homegrown Football's season code:
// fixtures from the circle method, and a league table built from results
// and sorted on several tie-breakers at once.
import { expect, fn, text } from "./checks.js";

const teams = ["Owls", "Foxes", "Badgers", "Otters"];

const results = [
  { away: 1, home: 0, score: [42, 38] },
  { away: 3, home: 2, score: [30, 35] },
  { away: 2, home: 0, score: [40, 28] },
  { away: 3, home: 1, score: [31, 45] },
  { away: 0, home: 3, score: [33, 36] },
  { away: 2, home: 1, score: [39, 37] },
];

// Every pair across all rounds, written "a-b" with the smaller index first.
function pairsOf(rounds) {
  return rounds.flat().map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`);
}

function checkSchedule(rounds, count) {
  expect(Array.isArray(rounds), `roundRobin(${count}) should return an array of rounds.`);
  expect(rounds.length === count - 1, `roundRobin(${count}) should have ${count - 1} rounds, not ${rounds.length}.`);
  rounds.forEach((round, r) => {
    expect(round.length === count / 2, `Round ${r + 1} should have ${count / 2} matches.`);
    const seen = round.flat();
    expect(new Set(seen).size === count, `In round ${r + 1}, every team should play exactly once.`);
  });
  const pairs = pairsOf(rounds);
  expect(new Set(pairs).size === pairs.length, `In roundRobin(${count}), a pair of teams meets twice.`);
}

const sharedJs = `const teams = ["Owls", "Foxes", "Badgers", "Otters"];

// home and away are indexes into teams; score is [home, away].
const results = [
  { away: 1, home: 0, score: [42, 38] },
  { away: 3, home: 2, score: [30, 35] },
  { away: 2, home: 0, score: [40, 28] },
  { away: 3, home: 1, score: [31, 45] },
  { away: 0, home: 3, score: [33, 36] },
  { away: 2, home: 1, score: [39, 37] },
];
`;

const html = `<h1>Quiz League</h1>
<table>
  <thead>
    <tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>Diff</th></tr>
  </thead>
  <tbody id="table"></tbody>
</table>
`;

const css = `td,
th {
  padding: 4px 10px;
  text-align: right;
}

td:first-child,
th:first-child {
  text-align: left;
}
`;

export default {
  firstTab: "js",
  intro: `
    <p>Four pub quiz teams play each other once a week. Like Homegrown
    Football's season, the fixtures come from the <strong>circle
    method</strong>: put the teams in a ring, keep the first one still,
    pair them off across the ring, then turn everyone else one place and
    pair them off again. After <code>count - 1</code> turns, every team
    has met every other team exactly once.</p>
    <p>Then build the league table from the results. Each match has a
    winner (whoever scored more points; a quiz always has a tie-break
    question). Teams are ranked by wins, then by points difference, then
    by points scored, then alphabetically, all in one
    <code>sort</code> using <code>||</code>. Write each function as a
    top-level function declaration.</p>`,
  solution: {
    css,
    html,
    js: `${sharedJs}
function roundRobin(count) {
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

function table(names, games) {
  const rows = names.map((team) => {
    return { against: 0, diff: 0, for: 0, lost: 0, played: 0, team, won: 0 };
  });
  for (const game of games) {
    const home = rows[game.home];
    const away = rows[game.away];
    const [hs, as] = game.score;
    home.for += hs;
    home.against += as;
    away.for += as;
    away.against += hs;
    home.played += 1;
    away.played += 1;
    if (hs > as) {
      home.won += 1;
      away.lost += 1;
    } else {
      away.won += 1;
      home.lost += 1;
    }
  }
  for (const row of rows) row.diff = row.for - row.against;
  return rows.sort((a, b) => {
    return b.won - a.won || b.diff - a.diff || b.for - a.for ||
      a.team.localeCompare(b.team);
  });
}

function renderTable(rows) {
  document.getElementById("table").innerHTML = rows.map((row) => {
    return \`<tr><td>\${row.team}</td><td>\${row.played}</td><td>\${row.won}</td>\` +
      \`<td>\${row.lost}</td><td>\${row.diff}</td></tr>\`;
  }).join("");
}

renderTable(table(teams, results));
`,
  },
  starter: {
    css,
    html,
    js: `${sharedJs}
function roundRobin(count) {
}

function table(names, games) {
}

function renderTable(rows) {
}
`,
  },
  stories: [
    "<code>roundRobin(count)</code> takes an even number of teams and returns <code>count - 1</code> rounds. Each round is an array of <code>[a, b]</code> pairs of team indexes in which every team appears exactly once, and across all the rounds every pair of teams meets exactly once.",
    "<code>table(names, games)</code> returns one row per team: <code>{ team, played, won, lost, for, against, diff }</code>, where <code>for</code> and <code>against</code> are the points scored and conceded, and <code>diff</code> is <code>for - against</code>.",
    "The rows are sorted: most wins first; on equal wins, the bigger <code>diff</code>; then the bigger <code>for</code>; then by team name, A to Z.",
    "<code>renderTable(rows)</code> fills <code>#table</code> with one <code>&lt;tr&gt;</code> per row, in order, with five cells: team, played, won, lost and diff. When the page loads it shows the table for <code>teams</code> and <code>results</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const roundRobin = fn(t, "roundRobin");
        checkSchedule(roundRobin(4), 4);
      },
      text: "<code>roundRobin(4)</code> makes 3 rounds of 2 matches, and every pair meets once.",
    },
    {
      run: (t) => {
        const roundRobin = fn(t, "roundRobin");
        checkSchedule(roundRobin(16), 16);
        return pairsOf(roundRobin(16)).length === 120;
      },
      text: "It works for 16 teams too: 15 rounds and all 120 pairs.",
    },
    {
      run: (t) => {
        const rows = fn(t, "table")(teams, results);
        expect(Array.isArray(rows) && rows.length === 4, "table should return one row per team.");
        const owls = rows.find((r) => r.team === "Owls");
        expect(owls, "Each row needs a team name.");
        expect(owls.played === 3 && owls.won === 3 && owls.lost === 0, "The Owls played 3 and won all 3.");
        expect(owls.for === 118 && owls.against === 99 && owls.diff === 19, "The Owls scored 118 and conceded 99, a diff of 19.");
        const foxes = rows.find((r) => r.team === "Foxes");
        return foxes.won === 1 && foxes.lost === 2 && foxes.diff === -16;
      },
      text: "<code>table</code> counts played, won, lost, for, against and diff for each team.",
    },
    {
      run: (t) => {
        const order = fn(t, "table")(teams, results).map((r) => r.team).join(",");
        expect(order === "Owls,Otters,Foxes,Badgers", `Most wins should come first: Owls, Otters, Foxes, Badgers, not ${order}.`);
      },
      text: "The team with the most wins is top.",
    },
    {
      run: (t) => {
        const games = [
          { away: 1, home: 0, score: [30, 20] },
          { away: 3, home: 2, score: [50, 20] },
          { away: 2, home: 1, score: [25, 20] },
          { away: 0, home: 3, score: [21, 20] },
        ];
        // One win each. Diffs: Badgers +25, Owls +9, Foxes -5, Otters -29.
        const order = fn(t, "table")(teams, games).map((r) => r.team).join(",");
        expect(order === "Badgers,Owls,Foxes,Otters", `With wins level, the bigger points difference should be higher: expected Badgers, Owls, Foxes, Otters, not ${order}.`);
      },
      text: "On equal wins, the bigger points difference is higher.",
    },
    {
      run: (t) => {
        const games = [
          { away: 1, home: 0, score: [30, 20] },
          { away: 3, home: 2, score: [20, 30] },
          { away: 2, home: 0, score: [40, 20] },
          { away: 1, home: 3, score: [50, 30] },
        ];
        // Owls and Otters: 2 wins, diff +30 each; Owls 70 for, Otters 80.
        // Foxes and Badgers: 0 wins, diff -30 each; Foxes 50, Badgers 40.
        const order = fn(t, "table")(teams, games).map((r) => r.team).join(",");
        expect(order === "Otters,Owls,Foxes,Badgers", `With wins and diff level, more points scored should win: expected Otters, Owls, Foxes, Badgers, not ${order}.`);
        const level = fn(t, "table")(["Yaks", "Ants"], []);
        return level.map((r) => r.team).join(",") === "Ants,Yaks";
      },
      text: "Ties on wins and diff go to points scored, and then to the team name.",
    },
    {
      run: (t) => {
        const rows = t.$$("#table tr");
        expect(rows.length === 4, "When the page loads, #table should have 4 rows.");
        const cells = [...rows[0].querySelectorAll("td")].map(text);
        return cells.join("|") === "Owls|3|3|0|19" &&
          text(rows[3].querySelector("td")) === "Badgers";
      },
      text: "The page shows the table in order: <code>Owls | 3 | 3 | 0 | 19</code> at the top.",
    },
  ],
  title: "Quiz League",
};
