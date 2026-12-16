// Lab: a racing team's pit crew, practising Analog Appétit's staff rules:
// perks from whoever is at work, combined by a mode per perk (add,
// multiply or one), wages, and a closing step where morale wears down.
import { expect, fn, near, sameList } from "./checks.js";

// A fresh team for each test. Ben has the next race off.
function newTeam() {
  return {
    dayOff: "tyres",
    money: 500,
    morale: {
      fuel: { v: 2, worked: 0 },
      jack: { v: 50, worked: 4 },
      tyres: { v: 30, worked: 6 },
    },
    raises: { jack: 2 },
    staff: { fuel: "cy", jack: "ana", tyres: "ben" },
  };
}

export default {
  firstTab: "js",
  intro: `
    <p>A racing team hires a pit crew: a jack operator, a tyre changer and
    a refueller. Each person brings <strong>perks</strong>, like a faster
    stop or extra grip. When two people bring the same perk, how should
    they combine? Analog Appétit answers with a table of
    <strong>modes</strong>: some perks add up, multipliers multiply, and
    the rest come from one person.</p>
    <p>The data is in the starter code. Write the rules as top-level
    <strong>function declarations</strong>. They take the team object and
    never touch the page, so the tests can call them directly.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Pit Crew</h1>
`,
    js: `const people = {
  ana: { name: "Ana", perks: { grip: 1, stopTime: 0.9 }, wage: 40 },
  ben: { name: "Ben", perks: { grip: 2, stopTime: 0.8 }, wage: 50 },
  cy: { name: "Cy", perks: { radio: "calm", stopTime: 0.95 }, wage: 30 },
};

const perkModes = { grip: "add", stopTime: "multiply" };
const raisePay = 5;
const decay = 3;
const tiredAfter = 4;
const tiredDecay = 2;

const combine = {
  add: (a, b) => a + b,
  multiply: (a, b) => a * b,
  one: (a, b) => b,
};

function employed(team, role) {
  return Boolean(team.staff[role]);
}

function working(team, role) {
  return employed(team, role) && team.dayOff !== role;
}

function perk(team, name, fallback) {
  const join = combine[perkModes[name]] || combine.one;
  let out = fallback;
  Object.keys(team.staff).forEach((role) => {
    if (!working(team, role)) return;
    const value = people[team.staff[role]].perks[name];
    if (value === undefined) return;
    out = join(out, value);
  });
  return out;
}

function wage(team, role) {
  return people[team.staff[role]].wage + (team.raises[role] || 0) * raisePay;
}

function wages(team) {
  return Object.keys(team.staff).reduce((sum, role) => sum + wage(team, role), 0);
}

function closeRace(team) {
  const owed = wages(team);
  const paid = Math.min(owed, team.money);
  team.money -= paid;
  const quit = [];
  Object.keys(team.staff).forEach((role) => {
    const m = team.morale[role];
    if (team.dayOff === role) {
      m.worked = 0;
    } else {
      m.worked += 1;
      const loss = decay + (m.worked > tiredAfter ? tiredDecay : 0);
      m.v = Math.max(0, m.v - loss);
    }
    if (m.v <= 0) {
      quit.push(role);
      delete team.staff[role];
    }
  });
  team.dayOff = null;
  return { owed, paid, quit };
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Pit Crew</h1>
<p>Bonus: list the crew and show the stop time with everyone at work.</p>
`,
    js: `// Who could be hired, and what they bring.
const people = {
  ana: { name: "Ana", perks: { grip: 1, stopTime: 0.9 }, wage: 40 },
  ben: { name: "Ben", perks: { grip: 2, stopTime: 0.8 }, wage: 50 },
  cy: { name: "Cy", perks: { radio: "calm", stopTime: 0.95 }, wage: 30 },
};

// How two people's values for the same perk combine. Perks not listed
// here (like radio) come from one person.
const perkModes = { grip: "add", stopTime: "multiply" };

const raisePay = 5;   // Extra wage per raise.
const decay = 3;      // Morale lost by everyone who works a race.
const tiredAfter = 4; // More races in a row than this...
const tiredDecay = 2; // ...costs this much more morale.

// A team looks like:
// { staff: { role: personId }, dayOff: role or null, money,
//   raises: { role: count }, morale: { role: { v, worked } } }

function working(team, role) {
}

function perk(team, name, fallback) {
}

function wages(team) {
}

function closeRace(team) {
}
`,
  },
  stories: [
    "<code>working(team, role)</code> is <code>true</code> when someone holds that role in <code>team.staff</code> and it isn't their <code>team.dayOff</code>.",
    "<code>perk(team, name, fallback)</code> starts from <code>fallback</code> and goes through the roles in <code>team.staff</code> (in its key order). For each <strong>working</strong> person who has that perk, it combines their value in: <code>\"add\"</code> perks add, <code>\"multiply\"</code> perks multiply, and any other perk is simply replaced by the person's value. Nobody with the perk means the fallback comes back unchanged.",
    "<code>wages(team)</code> is the total the crew is owed for a race: each hired person's <code>wage</code> plus <code>raisePay</code> for every raise in <code>team.raises</code>. Someone on their day off is still paid.",
    "<code>closeRace(team)</code> pays what it can: the money drops by the wages, but never below 0. Then, for every hired role, morale moves on: a person on their day off has <code>worked</code> reset to 0 and loses nothing; everyone else adds 1 to <code>worked</code> and loses <code>decay</code> morale, plus <code>tiredDecay</code> if <code>worked</code> is now above <code>tiredAfter</code> (never below 0).",
    "Anyone whose morale is then 0 quits: they're removed from <code>team.staff</code>. <code>closeRace</code> clears <code>team.dayOff</code> and returns <code>{ owed, paid, quit }</code>, where <code>quit</code> lists the roles that quit.",
  ],
  tests: [
    {
      run: (t) => {
        const working = fn(t, "working");
        const team = newTeam();
        expect(working(team, "jack") === true, "Ana (jack) is at work.");
        expect(working(team, "tyres") === false, "Ben (tyres) has the day off.");
        expect(working(team, "lollipop") === false, "Nobody holds the lollipop role.");
      },
      text: "<code>working</code> means hired and not on their day off.",
    },
    {
      run: (t) => {
        const perk = fn(t, "perk");
        const team = newTeam();
        team.dayOff = null;
        expect(perk(team, "grip", 0) === 3, "Grip adds up: 1 (Ana) + 2 (Ben) = 3.");
        expect(near(perk(team, "stopTime", 1), 0.9 * 0.8 * 0.95, 1e-9), "Stop time multiplies: 1 x 0.9 x 0.8 x 0.95.");
      },
      text: "<code>perk</code> adds the add perks and multiplies the multiply perks.",
    },
    {
      run: (t) => {
        const perk = fn(t, "perk");
        const team = newTeam();
        expect(perk(team, "grip", 0) === 1, "Ben is off today, so only Ana's grip of 1 counts.");
        expect(near(perk(team, "stopTime", 1), 0.9 * 0.95, 1e-9), "With Ben off, stop time is 0.9 x 0.95.");
      },
      text: "Someone on their day off brings no perks.",
    },
    {
      run: (t) => {
        const perk = fn(t, "perk");
        const team = newTeam();
        expect(perk(team, "radio", "quiet") === "calm", "Cy's radio perk replaces the fallback: \"calm\".");
        expect(perk(team, "sponsor", "none") === "none", "Nobody brings a sponsor: the fallback comes back.");
      },
      text: "Perks with no mode come from one person, and missing perks give the fallback.",
    },
    {
      run: (t) => {
        const wages = fn(t, "wages");
        const team = newTeam();
        expect(wages(team) === 40 + 2 * 5 + 50 + 30, "Ana 40 + 2 raises of 5, Ben 50 (paid on his day off), Cy 30: 130.");
      },
      text: "<code>wages</code> adds every hired person's wage and raises, day off or not.",
    },
    {
      run: (t) => {
        const closeRace = fn(t, "closeRace");
        const team = newTeam();
        team.morale.fuel.v = 20;
        const out = closeRace(team);
        expect(out && out.owed === 130 && out.paid === 130, "The crew is owed 130 and the team can pay it all.");
        expect(team.money === 370, "Paying 130 out of 500 leaves 370.");
        expect(team.morale.fuel.v === 17 && team.morale.fuel.worked === 1, "Cy works the race: morale 20 - 3 = 17, worked 1.");
        expect(team.morale.tyres.v === 30 && team.morale.tyres.worked === 0, "Ben had the day off: morale stays 30 and worked goes back to 0.");
        expect(team.dayOff === null, "The day off is used up: team.dayOff becomes null.");
        expect(Array.isArray(out.quit) && out.quit.length === 0, "Nobody quits this time: quit is [].");
      },
      text: "<code>closeRace</code> pays the crew, wears down the workers' morale and rests whoever was off.",
    },
    {
      run: (t) => {
        const closeRace = fn(t, "closeRace");
        const team = newTeam();
        team.morale.fuel.v = 20;
        closeRace(team);
        expect(team.morale.jack.worked === 5, "Ana has now worked 5 races in a row.");
        expect(team.morale.jack.v === 45, "5 races is more than tiredAfter (4), so Ana loses 3 + 2 = 5 morale: 45.");
        const fresh = newTeam();
        fresh.morale.fuel.v = 20;
        fresh.morale.jack.worked = 3;
        closeRace(fresh);
        expect(fresh.morale.jack.v === 47, "At exactly 4 races in a row Ana isn't tired yet: she loses only 3.");
      },
      text: "Working more than <code>tiredAfter</code> races in a row costs extra morale.",
    },
    {
      run: (t) => {
        const closeRace = fn(t, "closeRace");
        const team = newTeam();
        team.money = 100;
        team.morale.fuel.v = 20;
        const out = closeRace(team);
        return out.owed === 130 && out.paid === 100 && team.money === 0;
      },
      text: "Short of money, the team pays what it has and the money stops at 0.",
    },
    {
      run: (t) => {
        const closeRace = fn(t, "closeRace");
        const team = newTeam();
        const out = closeRace(team);
        expect(out && sameList(out.quit, ["fuel"]), "Cy's morale falls from 2 to 0, so quit should be [\"fuel\"].");
        expect(team.staff.fuel === undefined, "Cy should be gone from team.staff.");
        expect(team.staff.jack === "ana" && team.staff.tyres === "ben", "Everyone else stays.");
        expect(team.morale.fuel.v === 0, "Morale never goes below 0.");
      },
      text: "Anyone whose morale reaches 0 quits and leaves the staff.",
    },
  ],
  title: "Pit Crew",
};
