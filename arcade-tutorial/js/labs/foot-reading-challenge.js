// Lab: a library's summer reading challenge, practising Homegrown
// Football's XP code: a level curve, a while loop that can level up more
// than once, and records that are copied rather than changed.
import { expect, fn, text } from "./checks.js";

async function log(t, pages) {
  t.$("#pages").value = String(pages);
  t.$("#add").click();
  await t.wait(20);
}

const html = `<h1>Summer Reading Challenge</h1>
<p>Level <strong id="level">1</strong></p>
<p id="progress">0 / 100 pages</p>
<p>Prize tokens: <strong id="tokens">0</strong></p>
<label>Pages read today <input id="pages" type="number" min="0"></label>
<button id="add" type="button">Log pages</button>
`;

export default {
  firstTab: "js",
  intro: `
    <p>The library runs a summer reading challenge. Every page a child
    reads counts towards their next <strong>level</strong>, and each level
    needs a few more pages than the last. Each new level earns 2 prize
    tokens to spend at the library desk.</p>
    <p>That's exactly how Homegrown Football's quarterback earns XP: one
    big day of reading can be worth more than one level, so
    <code>addPages</code> needs a <code>while</code> loop, and any pages
    left over carry into the next level. Like <code>addXp</code>, it
    returns a new record and never changes the one it was given. Write
    each function as a top-level function declaration.</p>`,
  solution: {
    css: "",
    html,
    js: `const tokensPerLevel = 2;

function pagesToNext(level) {
  return 100 + 20 * (level - 1);
}

function addPages(before, amount) {
  let { level, pages, tokens } = before;
  pages += amount;
  let gained = 0;
  while (pages >= pagesToNext(level)) {
    pages -= pagesToNext(level);
    level += 1;
    tokens += tokensPerLevel;
    gained += 1;
  }
  return { gained, record: { ...before, level, pages, tokens } };
}

function redeem(before, cost) {
  if (before.tokens < cost) return null;
  return { ...before, tokens: before.tokens - cost };
}

let reader = { level: 1, pages: 0, tokens: 0 };

function render(record) {
  document.getElementById("level").textContent = record.level;
  document.getElementById("progress").textContent =
    \`\${record.pages} / \${pagesToNext(record.level)} pages\`;
  document.getElementById("tokens").textContent = record.tokens;
}

document.getElementById("add").addEventListener("click", () => {
  const amount = Number(document.getElementById("pages").value);
  reader = addPages(reader, amount).record;
  render(reader);
});

render(reader);
`,
  },
  starter: {
    css: "",
    html,
    js: `const tokensPerLevel = 2;

// A record: { level, pages (towards the next level), tokens }

function pagesToNext(level) {
}

function addPages(before, amount) {
}

function redeem(before, cost) {
}

function render(record) {
}
`,
  },
  stories: [
    "<code>pagesToNext(level)</code> is how many pages it takes to go from <code>level</code> to the next: 100 at level 1, then 20 more for each level after that (120 at level 2, 140 at level 3).",
    "<code>addPages(before, amount)</code> adds <code>amount</code> to the record's pages. While the pages reach <code>pagesToNext(level)</code>, it takes that many off, goes up a level and adds <code>tokensPerLevel</code> tokens.",
    "It returns <code>{ gained, record }</code>: how many levels were gained and a <strong>new</strong> record. The record passed in never changes, and any other fields on it (such as a name) are kept.",
    "<code>redeem(before, cost)</code> returns <code>null</code> if there aren't enough tokens, otherwise a new record with <code>cost</code> tokens fewer.",
    "The page keeps one reader, starting at <code>{ level: 1, pages: 0, tokens: 0 }</code>. <code>render(record)</code> shows the level in <code>#level</code>, <code>40 / 120 pages</code> (pages so far / pages needed) in <code>#progress</code>, and the tokens in <code>#tokens</code>. Clicking <code>#add</code> adds the pages typed in <code>#pages</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const pagesToNext = fn(t, "pagesToNext");
        return pagesToNext(1) === 100 && pagesToNext(2) === 120 && pagesToNext(10) === 280;
      },
      text: "<code>pagesToNext</code> is 100, 120, 140... going up by 20 a level.",
    },
    {
      run: (t) => {
        const before = { level: 1, pages: 30, tokens: 0 };
        const out = fn(t, "addPages")(before, 50);
        expect(out && out.record, "addPages should return { gained, record }.");
        expect(out.gained === 0 && out.record.pages === 80 && out.record.level === 1, "30 pages plus 50 is 80: still level 1.");
        return before.pages === 30 && out.record !== before;
      },
      text: "Pages short of the next level just add up, in a new record.",
    },
    {
      run: (t) => {
        const out = fn(t, "addPages")({ level: 1, pages: 90, tokens: 0 }, 30);
        expect(out.gained === 1 && out.record.level === 2, "90 plus 30 pages passes 100: level 2.");
        expect(out.record.pages === 20, "The 20 pages over 100 should carry into level 2.");
        return out.record.tokens === 2;
      },
      text: "Reaching the next level carries the spare pages over and earns 2 tokens.",
    },
    {
      run: (t) => {
        const before = { level: 1, name: "Ada", pages: 0, tokens: 1 };
        const out = fn(t, "addPages")(before, 400);
        // 100 + 120 + 140 = 360 for three levels, 40 left towards 160.
        expect(out.gained === 3 && out.record.level === 4, "400 pages from level 1 should reach level 4 (100 + 120 + 140 = 360).");
        expect(out.record.pages === 40 && out.record.tokens === 7, "That leaves 40 pages and 1 + 3 * 2 = 7 tokens.");
        expect(out.record.name === "Ada", "Keep the record's other fields, like name.");
        return before.level === 1 && before.tokens === 1;
      },
      text: "One huge day can gain several levels (a <code>while</code> loop, not an <code>if</code>).",
    },
    {
      run: (t) => {
        const redeem = fn(t, "redeem");
        const before = { level: 3, pages: 5, tokens: 4 };
        const after = redeem(before, 3);
        expect(after && after.tokens === 1 && after.level === 3, "Spending 3 of 4 tokens should leave 1.");
        expect(before.tokens === 4, "redeem changed the record it was given.");
        return redeem(before, 5) === null;
      },
      text: "<code>redeem</code> spends tokens in a new record, or returns <code>null</code> when there aren't enough.",
    },
    {
      run: async (t) => {
        expect(
          text(t.$("#progress")) === "0 / 100 pages" && text(t.$("#level")) === "1",
          "When the page loads, it should show level 1 and 0 / 100 pages.",
        );
        await log(t, 60);
        await log(t, 80);
        return text(t.$("#level")) === "2" && text(t.$("#progress")) === "40 / 120 pages" &&
          text(t.$("#tokens")) === "2";
      },
      text: "Logging 60 then 80 pages on the page shows level 2, <code>40 / 120 pages</code> and 2 tokens.",
    },
  ],
  title: "Reading Challenge",
};
