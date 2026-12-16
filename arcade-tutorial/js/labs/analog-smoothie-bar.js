// Lab: a smoothie bar's taste test, practising Analog Appétit's recipe
// rules: jobs any of several tools can do, matching a set of ingredients
// to a recipe, and a rule that returns what happened instead of showing it.
import { expect, fn, sameList } from "./checks.js";

// A fresh bar for each test: what the kitchen owns, what's approved and the
// fruit in the fridge.
function newBar(kit) {
  return {
    approved: ["berryBlast"],
    kit,
    stock: {
      apple: 3, banana: 3, carrot: 3, ginger: 3, mango: 3, orange: 3,
      pineapple: 3, spinach: 3, strawberry: 3, yoghurt: 3,
    },
  };
}

const berries = ["yoghurt", "strawberry", "banana"];

export default {
  firstTab: "js",
  intro: `
    <p>A smoothie bar invents new drinks the way Victoria approves new teas.
    The owner puts some ingredients in front of the taster, and the code
    works out which recipe they make, whether the kitchen has the tools
    for it, and whether it's new.</p>
    <p>As in the game, a recipe's <code>tools</code> can name a piece of
    kit (<code>"zester"</code>) or a <strong>job</strong>
    (<code>"blend"</code>) that any of several tools can do. And as in the
    game, <code>tasteTest</code> doesn't show anything: it changes the
    bar's state and <strong>returns what happened</strong>, so a page (or a
    test) can decide what to say. Write each function as a top-level
    <strong>function declaration</strong>.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Smoothie Bar</h1>
`,
    js: `const recipes = {
  berryBlast: { ings: ["strawberry", "banana", "yoghurt"], name: "Berry Blast", tools: ["blend"] },
  berryBowl: { ings: ["strawberry", "banana", "yoghurt"], name: "Berry Bowl", tools: ["blend", "freezer"] },
  greenGlow: { ings: ["spinach", "apple", "ginger"], name: "Green Glow", tools: ["juice"] },
  sunshine: { ings: ["orange", "carrot"], name: "Sunshine Juice", tools: ["juice", "zester"] },
  tropical: { ings: ["mango", "pineapple", "banana"], name: "Tropical Sunrise", tools: ["blend"] },
};

const jobs = {
  blend: { name: "a blender or a stick blender", tools: ["blender", "stickBlender"] },
  juice: { name: "a juicer or a citrus press", tools: ["juicer", "press"] },
};

function hasTool(kit, tool) {
  const job = jobs[tool];
  if (!job) return kit.includes(tool);
  return job.tools.some((id) => kit.includes(id));
}

function missingTools(kit, recipeId) {
  return recipes[recipeId].tools.filter((tool) => !hasTool(kit, tool));
}

function findRecipes(picked) {
  return Object.keys(recipes).filter((id) => {
    const ings = recipes[id].ings;
    return ings.length === picked.length && ings.every((i) => picked.includes(i));
  });
}

function tasteTest(bar, picked) {
  const all = findRecipes(picked);
  const waiting = all.filter((id) => !bar.approved.includes(id));
  const id = waiting[0] || all[0];
  if (!id) return { result: "unknown" };
  if (bar.approved.includes(id)) return { id, result: "known" };
  const tools = missingTools(bar.kit, id);
  if (tools.length) return { id, result: "tools", tools };
  recipes[id].ings.forEach((i) => {
    bar.stock[i] -= 1;
  });
  bar.approved.push(id);
  return { id, result: "approved" };
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Smoothie Bar</h1>
<p>Bonus: add tick boxes for the ingredients and a Taste button that says what happened.</p>
`,
    js: `// Every recipe, in this order. Two share the same ingredients.
const recipes = {
  berryBlast: { ings: ["strawberry", "banana", "yoghurt"], name: "Berry Blast", tools: ["blend"] },
  berryBowl: { ings: ["strawberry", "banana", "yoghurt"], name: "Berry Bowl", tools: ["blend", "freezer"] },
  greenGlow: { ings: ["spinach", "apple", "ginger"], name: "Green Glow", tools: ["juice"] },
  sunshine: { ings: ["orange", "carrot"], name: "Sunshine Juice", tools: ["juice", "zester"] },
  tropical: { ings: ["mango", "pineapple", "banana"], name: "Tropical Sunrise", tools: ["blend"] },
};

// Jobs: any one of the listed tools can do them.
const jobs = {
  blend: { name: "a blender or a stick blender", tools: ["blender", "stickBlender"] },
  juice: { name: "a juicer or a citrus press", tools: ["juicer", "press"] },
};

function hasTool(kit, tool) {
}

function missingTools(kit, recipeId) {
}

function findRecipes(picked) {
}

function tasteTest(bar, picked) {
}
`,
  },
  stories: [
    "<code>hasTool(kit, tool)</code>: if <code>tool</code> is a job in <code>jobs</code>, it's true when <code>kit</code> (an array of tool ids) includes <strong>any</strong> of that job's tools. Otherwise it's true when <code>kit</code> includes <code>tool</code> itself.",
    "<code>missingTools(kit, recipeId)</code> returns the recipe's <code>tools</code> that the kit can't cover, in the recipe's order (<code>[]</code> when nothing is missing).",
    "<code>findRecipes(picked)</code> returns the ids of every recipe made from <strong>exactly</strong> those ingredients, in any order: the same number of them, and every one of the recipe's ingredients picked. Ids come in the order of <code>recipes</code>.",
    "<code>tasteTest(bar, picked)</code>, where <code>bar</code> is <code>{ kit, approved, stock }</code>, judges the first matching recipe <strong>not yet approved</strong> (or, if all are approved, the first match). It returns <code>{ result: \"unknown\" }</code> when nothing matches, <code>{ id, result: \"known\" }</code> when it's already approved, <code>{ id, result: \"tools\", tools }</code> when tools are missing, and otherwise <code>{ id, result: \"approved\" }</code>.",
    "Only an approval changes <code>bar</code>: it takes one of each of the recipe's ingredients from <code>bar.stock</code> and pushes the id onto <code>bar.approved</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const hasTool = fn(t, "hasTool");
        expect(hasTool(["stickBlender"], "blend"), "A stick blender can do the \"blend\" job.");
        expect(!hasTool(["juicer"], "blend"), "A juicer can't do the \"blend\" job.");
        expect(hasTool(["press", "zester"], "zester"), "\"zester\" isn't a job, so the kit must hold a zester.");
        expect(!hasTool(["press"], "zester"), "Without a zester, hasTool(kit, \"zester\") is false.");
      },
      text: "<code>hasTool</code> lets any tool do a job, and needs the exact tool otherwise.",
    },
    {
      run: (t) => {
        const missingTools = fn(t, "missingTools");
        return sameList(missingTools(["press"], "sunshine"), ["zester"]) &&
          sameList(missingTools(["press", "zester"], "sunshine"), []) &&
          sameList(missingTools([], "berryBowl"), ["blend", "freezer"]);
      },
      text: "<code>missingTools</code> lists what the kit can't cover, in the recipe's order.",
    },
    {
      run: (t) => {
        const findRecipes = fn(t, "findRecipes");
        return sameList(findRecipes(berries), ["berryBlast", "berryBowl"]) &&
          sameList(findRecipes(["carrot", "orange"]), ["sunshine"]);
      },
      text: "<code>findRecipes</code> matches whatever order the ingredients are picked in.",
    },
    {
      run: (t) => {
        const findRecipes = fn(t, "findRecipes");
        expect(sameList(findRecipes(["strawberry", "banana"]), []), "Too few ingredients is no recipe.");
        expect(
          sameList(findRecipes(["strawberry", "banana", "yoghurt", "mango"]), []),
          "An extra ingredient means it's not that recipe any more.",
        );
        expect(
          sameList(findRecipes(["banana", "banana", "yoghurt"]), []),
          "Two bananas and yoghurt aren't Berry Blast: strawberry is missing.",
        );
      },
      text: "<code>findRecipes</code> wants exactly the recipe's ingredients: none missing, none extra.",
    },
    {
      run: (t) => {
        const tasteTest = fn(t, "tasteTest");
        const bar = newBar(["blender", "freezer"]);
        const out = tasteTest(bar, ["apple", "mango"]);
        expect(out && out.result === "unknown", "Apple and mango make nothing: expected { result: \"unknown\" }.");
        expect(bar.stock.apple === 3 && bar.approved.length === 1, "An unknown mix mustn't change the bar.");
      },
      text: "A mix that makes nothing is <code>\"unknown\"</code>, and changes nothing.",
    },
    {
      run: (t) => {
        const tasteTest = fn(t, "tasteTest");
        const bar = newBar(["juicer"]);
        const out = tasteTest(bar, ["carrot", "orange"]);
        expect(
          out && out.result === "tools" && out.id === "sunshine" && sameList(out.tools, ["zester"]),
          "Sunshine Juice without a zester should give { id: \"sunshine\", result: \"tools\", tools: [\"zester\"] }.",
        );
        expect(
          bar.stock.orange === 3 && !bar.approved.includes("sunshine"),
          "Missing tools mustn't use the fruit or approve the recipe.",
        );
      },
      text: "Missing tools give <code>\"tools\"</code> with the list, and use nothing up.",
    },
    {
      run: (t) => {
        const tasteTest = fn(t, "tasteTest");
        const bar = newBar(["stickBlender"]);
        const out = tasteTest(bar, ["banana", "pineapple", "mango"]);
        expect(
          out && out.result === "approved" && out.id === "tropical",
          "Tropical Sunrise with a stick blender should be approved.",
        );
        expect(bar.approved.includes("tropical"), "An approved recipe joins bar.approved.");
        expect(
          bar.stock.mango === 2 && bar.stock.pineapple === 2 && bar.stock.banana === 2 && bar.stock.apple === 3,
          "Approving takes one of each of its ingredients from bar.stock, and nothing else.",
        );
      },
      text: "An approval uses one of each ingredient and adds the recipe to <code>approved</code>.",
    },
    {
      run: (t) => {
        const tasteTest = fn(t, "tasteTest");
        const bar = newBar(["blender"]);
        const first = tasteTest(bar, berries);
        expect(
          first && first.result === "tools" && first.id === "berryBowl" && sameList(first.tools, ["freezer"]),
          "Berry Blast is already approved, so the taster should judge Berry Bowl (and find no freezer).",
        );
        bar.kit.push("freezer");
        const second = tasteTest(bar, berries);
        expect(second && second.result === "approved" && second.id === "berryBowl", "With a freezer, Berry Bowl is approved.");
        const third = tasteTest(bar, berries);
        expect(
          third && third.result === "known" && third.id === "berryBlast",
          "With both approved, the berries are \"known\" (as the first match, Berry Blast).",
        );
      },
      text: "When two recipes share ingredients, the one still waiting for approval is judged first.",
    },
  ],
  title: "Smoothie Bar",
};
