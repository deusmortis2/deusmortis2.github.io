// The shop's rules: money, stock, equipment, recipes, reputation, the loan,
// the districts and moving up a level. Staff and loyalty are in
// staffrules.js, service (orders, the pass, the waitress, guidance and the
// kitchen seam) in servicerules.js, and each district's kitchen in its own
// plug-in (tearules.js, donutrules.js, sandwichrules.js, pizzarules.js).
// Every function takes the save state `s` and reads the fixed game data in
// AA.data. Nothing here touches the page, so the whole economy can be
// tested on its own (rules.test.mjs). Commands change `s` and return what
// happened; the scenes only turn that into dialogue and sprites.
(function () {
  const AA = (window.AA = window.AA || {});
  // The game data for the shop a rule is working on: set for the length of
  // each call (see shopCall at the bottom), else the district's now.
  let cur = null;
  const D = () => {
    return cur || AA.data;
  };
  // Every rule by name, unwrapped: the rules files call each other through
  // it (`rk.perk(...)`), never through AA.rules, whose wrapped rules would
  // pick the shop again from the save and lose a shop set by onShop.
  const rk = { D };

  // Districts --------------------------------------------------------------
  // From Level 2 the save holds more than one shop: the tea shop in Steeple
  // Steep Quarter (the save's own fields, exactly as before), and each
  // district opened since under its id (AA.districts `saveKey`): the donut
  // shop in Sugarloop Lane (`s.donut`, the same fields again), from Level 3
  // the sandwich shop on Rye Street (`s.sandwich`) and from Level 4 the
  // pizza shop on Ember Row (`s.pizza`). `s.district` says which one the
  // player is in ("donut", "sandwich", "pizza", or the tea shop when unset).
  // In another district every rule and scene sees a view of the save whose
  // shop fields (pantry, kit, menu, staff, reputation, loan and so on) are
  // that shop's, while the `shared` ones (money, the day, outfits) stay the
  // save's own. Old saves have none of these fields and load unchanged.

  // Each district's shop and name keys (AA.districts) are shared too, so a
  // view never looks for them inside the shop.
  const shared = new Set([
    "cafeOutfit", "day", "district", "gender", "introDone", "level", "location", "money", "name", "savedAt", "version"
  ].concat(...AA.districts.all.map((d) => {
    return [d.saveKey, d.nameKey].filter(Boolean);
  })));
  // The open districts with a shop of their own in the save, by the save's
  // key (the district's id).
  const shops = AA.districts.inSave().map((d) => {
    return d.saveKey;
  });
  const isView = Symbol("view");
  const views = new WeakMap();

  function rootOf(s) {
    return s && s[isView] ? s[isView] : s;
  }

  // "donut", "sandwich", "pizza" or "tea": the district the save `s` is in.
  function districtOf(s) {
    const root = rootOf(s);
    return root && shops.includes(root.district) && root[root.district] ? root.district : "tea";
  }

  function handlerFor(key) {
    const shopOf = (t, k) => {
      return shared.has(k) ? t : t[key];
    };
    return {
      deleteProperty(t, k) {
        return delete shopOf(t, k)[k];
      },
      get(t, k) {
        if (k === isView) {
          return t;
        }
        return typeof k === "symbol" ? t[k] : shopOf(t, k)[k];
      },
      has(t, k) {
        return typeof k === "symbol" ? k in t : k in shopOf(t, k);
      },
      set(t, k, value) {
        shopOf(t, k)[k] = value;
        return true;
      }
    };
  }

  // The save as a district sees it (the one it is in, unless `district` is
  // given): the save itself for the tea shop, a view onto the donut or
  // sandwich shop otherwise.
  function view(s, district) {
    if (!s || typeof s !== "object") {
      return s;
    }
    const root = rootOf(s);
    const key = district || districtOf(root);
    if (!shops.includes(key) || !root[key]) {
      return district === "tea" ? root : s;
    }
    if (s[isView] && districtOf(root) === key && !district) {
      return s;
    }
    if (!views.has(root)) {
      views.set(root, {});
    }
    const mine = views.get(root);
    if (!mine[key]) {
      mine[key] = new Proxy(root, handlerFor(key));
    }
    return mine[key];
  }

  function isSave(s) {
    return Boolean(s) && typeof s === "object" && "money" in s && "day" in s;
  }

  // Stock and equipment ----------------------------------------------------

  function owns(s, tool) {
    return s.equipment.includes(tool);
  }

  // A recipe's tool is either a piece of equipment or a job (boil, grind)
  // that any of several tools can do.
  function hasTool(s, tool) {
    const job = D().jobs[tool];
    if (!job) {
      return owns(s, tool);
    }
    return job.tools.some((id) => {
      return owns(s, id);
    });
  }

  function toolName(tool) {
    const job = D().jobs[tool];
    return job ? job.name : D().equipment[tool].name;
  }

  function uses(recipeId, tool) {
    return D().recipes[recipeId].tools.includes(tool);
  }

  // Brings an older save up to date: renamed tools take their new ids,
  // retired tools and ingredients are refunded in cash, the pot and mortar
  // are always there, and recipes the shop no longer makes (the scones)
  // leave the notebook and menu. Safe to run on every load. Returns the
  // cash refunded.
  function migrate(s) {
    const D0 = D();
    let refund = 0;
    const kit = [];
    s.equipment.forEach((id) => {
      if (D0.retired.equipment[id] !== undefined) {
        refund += D0.retired.equipment[id];
        return;
      }
      const now = D0.renamed[id] || id;
      if (D0.equipment[now] && !kit.includes(now)) {
        kit.push(now);
      }
    });
    ["mortar", "pot"].forEach((id) => {
      if (!kit.includes(id)) {
        kit.unshift(id);
      }
    });
    s.equipment = kit;
    Object.keys(D0.ingredients).forEach((id) => {
      if (typeof s.inventory[id] !== "number") {
        s.inventory[id] = 0;
      }
    });
    Object.keys(s.inventory).forEach((id) => {
      if (D0.ingredients[id]) {
        return;
      }
      const old = D0.retired.ingredients[id];
      if (old) {
        refund += Math.floor((Math.max(0, s.inventory[id]) * old.price) / old.pack);
      }
      delete s.inventory[id];
    });
    const known = (id) => {
      return Boolean(D0.recipes[id]);
    };
    const hadMenu = s.menu.length;
    s.notes = s.notes.filter(known);
    s.approved = s.approved.filter(known);
    s.menu = s.menu.filter(known);
    // A board that only held a dropped item gets the first approved drink.
    if (hadMenu && !s.menu.length && s.approved.length) {
      s.menu.push(s.approved[0]);
    }
    s.aiTried = s.aiTried.filter((id) => {
      return D0.aiMenu.some((it) => {
        return it.id === id;
      });
    });
    Object.keys(s.made || {}).forEach((id) => {
      if (!known(id)) {
        delete s.made[id];
      }
    });
    s.money += refund;
    return refund;
  }

  // Ingredients the grocery sells right now.
  function stocked(s) {
    const ids = Object.keys(D().ingredients).filter((id) => {
      return D().ingredients[id].start;
    });
    s.notes.forEach((n) => {
      D().notes[n].unlocks.forEach((id) => {
        if (!ids.includes(id)) {
          ids.push(id);
        }
      });
    });
    return ids;
  }

  // Equipment on sale: not owned, and unlocked by customers or research.
  function forSale(s) {
    return Object.keys(D().equipment).filter((id) => {
      const e = D().equipment[id];
      if (e.owned || owns(s, id)) {
        return false;
      }
      // The commercial grinder makes the small one pointless, and so on.
      if (id === "smallGrinder" && owns(s, "grinder")) {
        return false;
      }
      if ((e.obsoleteBy || []).some((o) => {
        return owns(s, o);
      })) {
        return false;
      }
      if (e.note) {
        return s.notes.includes(e.note);
      }
      return s.served >= e.served;
    });
  }

  function buyIngredient(s, id) {
    const it = D().ingredients[id];
    if (!stocked(s).includes(id) || s.money < it.price) {
      return { ok: false };
    }
    s.money -= it.price;
    s.inventory[id] += it.pack;
    return { item: it, ok: true };
  }

  function buyEquipment(s, id) {
    const e = D().equipment[id];
    if (!forSale(s).includes(id) || s.money < e.price) {
      return { ok: false };
    }
    s.money -= e.price;
    // In the sandwich and pizza shops (AA.data `oneToolPerStation`) each
    // station keeps one tool: the new one replaces it, with no refund.
    const gone = D().oneToolPerStation && e.station ? s.equipment.filter((t) => {
      return D().equipment[t] && D().equipment[t].station === e.station;
    }) : [];
    s.equipment = s.equipment.filter((t) => {
      return !gone.includes(t);
    });
    s.equipment.push(id);
    return { gone, item: e, ok: true };
  }

  // Recipes and the menu ---------------------------------------------------

  function useIngredients(s, recipeId) {
    D().recipes[recipeId].ings.forEach((i) => {
      s.inventory[i] -= 1;
    });
  }

  function hasIngredients(s, recipeId) {
    return D().recipes[recipeId].ings.every((id) => {
      return s.inventory[id] > 0;
    });
  }

  function missingTools(s, recipeId) {
    return D().recipes[recipeId].tools.filter((t) => {
      return !hasTool(s, t);
    });
  }

  // The donut shop's display case is a fixed size (AA.data menuSlots).
  function menuSlots(s) {
    if (D().menuSlots) {
      return D().menuSlots;
    }
    return owns(s, "chalkboard") ? 5 : 3;
  }

  // Menu items that can be made right now: in stock, and the kitchen has
  // every tool (or a tool for every job) the recipe needs.
  function sellable(s) {
    if (!rk.kitchenOf().canOpen(s)) {
      return [];
    }
    return s.menu.filter((id) => {
      return hasIngredients(s, id) && !missingTools(s, id).length;
    });
  }

  // Can this item come off the menu? Not the last one while the café is
  // open: every customer orders from it.
  function canRemove(s, open) {
    return !open || s.menu.length > 1;
  }

  // Adds or removes an approved recipe. `open` is true during service.
  function toggleMenu(s, id, open) {
    const i = s.menu.indexOf(id);
    if (i >= 0) {
      if (!canRemove(s, open)) {
        return { ok: false, reason: "last" };
      }
      s.menu.splice(i, 1);
      return { ok: true, on: false };
    }
    if (!s.approved.includes(id) || s.menu.length >= menuSlots(s)) {
      return { ok: false, reason: "full" };
    }
    s.menu.push(id);
    return { ok: true, on: true };
  }

  // Research notes ----------------------------------------------------------

  // Reveal a research note. Returns false if it was already known.
  function learn(s, noteId) {
    if (s.notes.includes(noteId)) {
      return false;
    }
    s.notes.push(noteId);
    return true;
  }

  // Notes customers could share next, in the order they unlock.
  function nextNotes(s) {
    return Object.keys(D().notes).filter((id) => {
      return !s.notes.includes(id) && D().notes[id].served <= s.served;
    });
  }

  // Ingredient names a note puts on the grocery shelves.
  function shelfNames(noteId) {
    return D().notes[noteId].unlocks.map((i) => {
      return D().ingredients[i].name;
    });
  }

  // After a happy customer: half the time they share the next idea, and
  // the day's last customer always does if nobody has yet. Returns the
  // note id learned, or null.
  function maybeShare(s, day, rng) {
    const ideas = nextNotes(s);
    if (!ideas.length) {
      return null;
    }
    const lastChance = day.left === 0 && !day.shared;
    if ((rng || Math.random)() > 0.5 && !lastChance) {
      return null;
    }
    learn(s, ideas[0]);
    day.shared = true;
    return ideas[0];
  }

  // Every recipe made from exactly these ingredients. Teas never share a
  // set; a few donuts do (cake and glazed differ only at the finish).
  function findRecipes(picked) {
    return Object.keys(D().recipes).filter((id) => {
      const ings = D().recipes[id].ings;
      return ings.length === picked.length && ings.every((i) => {
        return picked.includes(i);
      });
    });
  }

  // The recipe made from exactly these ingredients, if any.
  function findRecipe(picked) {
    return findRecipes(picked)[0];
  }

  // Victoria tastes what the player made from `picked`. Results:
  // "unknown" (no such recipe), "known" (already approved), "tools" (with
  // the missing `tools`), or "approved" (ingredients used, on the list).
  // Where several recipes share the ingredients, she judges the first one
  // still waiting for approval, an idea in the notebook first.
  function present(s, picked) {
    const all = findRecipes(picked);
    const waiting = all.filter((r) => {
      return !s.approved.includes(r);
    });
    const id = waiting.find((r) => {
      return s.notes.includes(r);
    }) || waiting[0] || all[0];
    if (!id) {
      return { result: "unknown" };
    }
    if (s.approved.includes(id)) {
      return { id, result: "known" };
    }
    const tools = missingTools(s, id);
    if (tools.length) {
      return { id, result: "tools", tools };
    }
    D().recipes[id].ings.forEach((i) => {
      s.inventory[i] -= 1;
    });
    s.approved.push(id);
    learn(s, id);
    return { id, result: "approved" };
  }

  // Ordering at Circuit Café. Returns true when it taught a new idea.
  function tasteRival(s, item) {
    if (!s.aiTried.includes(item.id)) {
      s.aiTried.push(item.id);
    }
    return learn(s, item.note);
  }

  function payRival(s, item) {
    s.money -= item.price;
  }

  // Service ----------------------------------------------------------------

  // The day's customers before extra tables or staff perks bring more.
  function baseCustomers(s) {
    return Math.min(9, 3 + Math.floor(s.rep / 15));
  }

  function customersToday(s) {
    const extra = owns(s, "tables") ? 2 : 0;
    return Math.min(9, baseCustomers(s) + extra + rk.perk(s, "guests", 0));
  }

  // What Circuit Café gains overnight: one less than a perfect day earns
  // (every base customer delighted, 3 each, no bonuses). Only complete
  // satisfaction closes the gap; extra guests and bonuses widen the lead.
  // Uses the count taken at opening (s.openingGuests) when there is one.
  function rivalGrowth(s) {
    const guests = s.openingGuests || baseCustomers(s);
    return Math.max(D().rival.growth, guests * 3 - 1 + (D().rival.extra || 0));
  }

  // Customers wait this long (ms of unpaused time) at the counter.
  function patience(s) {
    return 40000 * rk.perk(s, "patience", 1);
  }

  function madeCount(s, recipeId) {
    return s.made[recipeId] || 0;
  }

  // Hand-made cups before a drink can be automated. The French press
  // brews a whole pot at once, so it takes two fewer.
  function automateAfter(s) {
    return D().automate.after - (owns(s, "frenchPress") ? 2 : 0);
  }

  function canAutomate(s, recipeId) {
    return madeCount(s, recipeId) >= automateAfter(s);
  }

  // A customer who leaves without a drink.
  function walkOut(s) {
    s.rep = Math.max(0, s.rep - 1);
  }

  // Settles one brewed order. `score` runs from 0 (too slow) to 1. Uses the
  // ingredients (unless `taken`: the café takes them at the pantry), pays,
  // tips and rates. Returns the outcome for the scene:
  // { delighted, happy, paid, price, tip, slip, justAutomatable }.
  function settle(s, recipeId, brew, rng) {
    const r = D().recipes[recipeId];
    const { auto, score } = brew;
    if (!brew.taken) {
      useIngredients(s, recipeId);
    }
    s.served += 1;
    let justAutomatable = false;
    // Only finished drinks count towards automating them.
    if (score > 0) {
      s.made[recipeId] = madeCount(s, recipeId) + 1;
      justAutomatable = !auto && s.made[recipeId] === automateAfter(s);
    }
    // Some equipment smooths over a slightly slow cup (the fine strainer).
    const happy = score + kitSum(s, "happy") >= 0.35;
    if (!happy) {
      const paid = score === 0 ? 0 : r.price;
      s.money += paid;
      walkOut(s);
      return { happy, justAutomatable, paid, price: paid, slip: 0, tip: 0 };
    }
    // Only a good chat lifts a customer above 1: they are delighted.
    const delight = score > 1 ? D().chat.delightTip : 0;
    const tip = (score > 0.7 ? 2 : 1) + delight + kitTip(s) + rk.perk(s, "tip", 0);
    // The cashier's knack (or lack of one) changes what reaches the till,
    // and so does a waitress who forgets the drinks (the pizza shop's).
    const forget = rk.perk(s, "forget", 0);
    const slip = ((rng || Math.random)() < rk.perk(s, "slip", 0) ? 1 : 0) + (forget > 0 && (rng || Math.random)() < forget ? 1 : 0);
    // A steam wand (the espresso machine's) makes any milky drink worth more.
    const froth = r.ings.includes("milk") ? kitSum(s, "milkBonus") : 0;
    // A waitress who brings in big spenders adds to the dearer items.
    const premium = rk.perk(s, "premium", null);
    const big = premium && r.price >= premium.from ? premium.add : 0;
    const price = r.price + rk.perk(s, "sale", 0) + froth + big - slip;
    s.money += price + tip;
    // Some equipment earns every happy customer's good word (purified water).
    s.rep += (score > 0.75 ? 3 : 2) + rk.perk(s, "rep", 0) + kitSum(s, "rep");
    s.satisfied += 1;
    return { delighted: delight > 0, happy, justAutomatable, paid: price + tip, price, slip, tip };
  }

  // Opening the doors for the day. Circuit Café's overnight gain is set by
  // the guests you open with; Circuit Donuts sometimes matches what you
  // gain from here (openingRep, see rivalGainToday).
  function openDay(s) {
    s.openingGuests = baseCustomers(s);
    if (D().rival.matchChance) {
      s.openingRep = s.rep;
    }
  }

  // An effect of the equipment owned, added up: `tip`, `rep`, `happy` or
  // `milkBonus` (see the equipment in data.js).
  function kitSum(s, effect) {
    return s.equipment.reduce((sum, id) => {
      const e = D().equipment[id];
      return sum + (e && e[effect] ? e[effect] : 0);
    }, 0);
  }

  // Tips from equipment that has a `tip` (the copper teapot, the donut
  // shop's display rack, the toaster, the wood-fired oven).
  function kitTip(s) {
    return kitSum(s, "tip");
  }

  // What the rival gains at closing. Circuit Donuts (AA.data rival
  // `matchChance`) sometimes gains exactly what the player gained since
  // opening (s.openingRep), never less than nothing; `matched` says so.
  function rivalGainToday(s, rng) {
    const chance = D().rival.matchChance || 0;
    if (chance > 0 && typeof s.openingRep === "number" && (rng || Math.random)() < chance) {
      return { gain: Math.max(0, s.rep - s.openingRep), matched: true };
    }
    return { gain: rivalGrowth(s), matched: false };
  }

  // Closing time: the rival grows, staff are paid from the till (what can't
  // be paid is simply lost), a new day starts and loyalty moves on (see
  // loyaltyDay: decay, grievances, anyone who quits).
  function closeDay(s, rng) {
    const rival = rivalGainToday(s, rng);
    const rivalGain = rival.gain;
    s.rivalRep += rivalGain;
    s.openingGuests = 0;
    if (s.openingRep !== undefined) {
      delete s.openingRep;
    }
    const owed = rk.wages(s);
    const paid = Math.min(owed, s.money);
    s.money -= paid;
    s.day += 1;
    const loyalty = rk.loyaltyDay(s, rng);
    return { loyalty, matched: rival.matched, owed, paid, rivalGain };
  }

  // Victoria's loan ---------------------------------------------------------

  function canAdvance(s) {
    return s.money < 4 && s.advanceDay !== s.day;
  }

  function advance(s) {
    const amt = D().loan.advance;
    s.money += amt;
    s.loan += amt;
    s.advanceDay = s.day;
    return amt;
  }

  // The amounts offered when paying back: a few round sums, then the most
  // the player can pay.
  function repayOptions(s) {
    const most = Math.min(s.money, s.loan);
    const some = [5, 10, 25].filter((n) => {
      return n < most;
    });
    return { most, some };
  }

  function repay(s, amt) {
    if (amt <= 0 || amt > s.money || amt > s.loan) {
      return false;
    }
    s.money -= amt;
    s.loan -= amt;
    return true;
  }

  // Runs `fn` on the save's `district` shop (its view, with its data), from
  // whichever district the player is in.
  function onShop(s, district, fn) {
    const root = rootOf(s);
    const prev = cur;
    cur = AA.datasets ? AA.datasets[district] : cur;
    try {
      return fn(view(root, district));
    } finally {
      cur = prev;
    }
  }

  // What stops the shop moving up a level. Empty when it can go. The shop
  // of the level the player is at (the district that level opened) must
  // have its loan paid and a full team, whichever district they ask from.
  function levelBlocks(s) {
    const root = rootOf(s);
    const at = AA.districts.atLevel(root.level);
    if (at && at.id !== districtOf(root) && (!at.saveKey || root[at.saveKey])) {
      return onShop(root, at.id, levelBlocksHere);
    }
    return levelBlocksHere(s);
  }

  function levelBlocksHere(s) {
    const next = s.level + 1;
    const blocks = [];
    const exists = D().levels.some((l) => {
      return l.level === next;
    });
    if (!exists) {
      blocks.push("There is no next level yet.");
    }
    const which = next > 2 ? ` on the ${D().words.shop}` : "";
    if (next >= D().loan.clearBefore && s.loan > 0) {
      blocks.push(`Pay off Victoria's loan${which} first ($${s.loan} left).`);
    }
    const unfilled = rk.openRoles(s);
    if (unfilled.length) {
      const names = unfilled.map((r) => {
        return D().staff.roles[r].title.toLowerCase();
      });
      const where = next > 2 ? ` at the ${D().words.shop}` : "";
      blocks.push(`Hire a waitress, a cashier and a chef${where} first (still needed: ${names.join(", ")}).`);
    }
    return blocks;
  }

  // Moving up a level opens the district that level opens (AA.districts),
  // its shop named `name`, with its own fresh loan from Victoria: the donut
  // shop in Sugarloop Lane at Level 2, the sandwich shop on Rye Street at
  // Level 3, the pizza shop on Ember Row at Level 4. The shops before it
  // carry on exactly as they were. Returns { ok, blocks }.
  function levelUp(s, name) {
    const blocks = levelBlocks(s);
    if (blocks.length) {
      return { blocks, ok: false };
    }
    const root = rootOf(s);
    root.level += 1;
    const d = AA.districts.atLevel(root.level);
    if (d && d.saveKey && !root[d.saveKey]) {
      root[d.saveKey] = AA.save.freshShop(d.id);
      root[d.nameKey] = (name || "").trim() || d.defaultName;
    }
    return { blocks, ok: true };
  }

  // A district's shop in an older save brought up to date, like the tea
  // shop (see upgradeSave): missing fields filled in from a fresh shop.
  // Orders on the go never survive a load.
  function migrateShop(s, key) {
    const shop = s[key];
    const d = AA.districts.get(key);
    const blank = AA.save.freshShop(key);
    Object.keys(blank).forEach((k) => {
      if (shop[k] === undefined) {
        shop[k] = blank[k];
      }
    });
    Object.keys(blank.inventory).forEach((id) => {
      if (typeof shop.inventory[id] !== "number") {
        shop.inventory[id] = 0;
      }
    });
    shop.kitchen = null;
    if (!s[d.nameKey]) {
      s[d.nameKey] = d.defaultName;
    }
    // The staff checks run on that shop's view and data.
    onShop(s, key, (v) => {
      rk.migrateStaff(v);
      rk.migrateLoyalty(v);
    });
  }

  // Brings a loaded save up to date (main.js runs it on every load). Saves
  // from before the loan existed start owing the full amount. Returns any
  // cash refunded. A save without a donut shop gains no new fields.
  function upgradeSave(state) {
    const prev = cur;
    cur = AA.datasets.tea;
    try {
      return upgradeTea(rootOf(state));
    } finally {
      cur = prev;
    }
  }

  function upgradeTea(state) {
    if (typeof state.loan !== "number") {
      state.loan = D().loan.start;
    }
    if (!state.level) {
      state.level = 1;
    }
    if (!state.staff) {
      state.staff = {};
    }
    if (state.hiring === undefined) {
      state.hiring = null;
    }
    // The hostess became the waitress. Staff hired out of today's order
    // keep their jobs.
    rk.migrateStaff(state);
    // Saves from before staff loyalty: everyone already hired starts at 50.
    rk.migrateLoyalty(state);
    // Saves from before automation start with no drinks made.
    if (!state.made) {
      state.made = {};
    }
    // Saves from before the walk-the-stations kitchen have no automatic
    // drinks. Orders on the go never survive a load: the customers have
    // gone home.
    if (!Array.isArray(state.auto)) {
      state.auto = [];
    }
    state.kitchen = null;
    shops.forEach((key) => {
      if (state[key]) {
        migrateShop(state, key);
      }
    });
    if (state.district && !(shops.includes(state.district) && state[state.district])) {
      // No such shop to be in (yet): back to the tea district.
      delete state.district;
    }
    // Saves from before the kitchen rework (and the tea and coffee only
    // menu) swap in the new equipment and are refunded for what is gone.
    return migrate(state);
  }

  // Every rule given a save works on that save's district: the donut shop's
  // view and data in Sugarloop Lane, the save itself and the tea data in
  // Steeple Steep Quarter. Rules that take no save use the district the
  // player is in now (AA.district).
  function shopCall(fn) {
    return function (s, ...rest) {
      if (!isSave(s)) {
        return fn(s, ...rest);
      }
      const prev = cur;
      cur = AA.datasets ? AA.datasets[districtOf(s)] : null;
      try {
        return fn(view(s), ...rest);
      } finally {
        cur = prev;
      }
    };
  }

  // Adds rules to AA.rules, each wrapped by shopCall, and to `rk`.
  function publish(rules) {
    Object.assign(rk, rules);
    Object.keys(rules).forEach((name) => {
      AA.rules[name] = shopCall(rules[name]);
    });
  }

  // Adds helpers the rules files share to `rk` only.
  function share(helpers) {
    Object.assign(rk, helpers);
  }

  AA.rules = AA.rules || {};
  publish({
    advance, automateAfter, baseCustomers, buyEquipment, buyIngredient, canAdvance, canAutomate, canRemove, closeDay,
    customersToday, findRecipe, findRecipes, forSale, hasIngredients, hasTool, kitTip, learn, levelBlocks, levelUp,
    madeCount, maybeShare, menuSlots, migrate, missingTools, nextNotes, openDay, owns, patience, payRival, present,
    repay, repayOptions, rivalGainToday, rivalGrowth, sellable, settle, shelfNames, stocked, tasteRival, toggleMenu,
    toolName, useIngredients, uses, walkOut
  });
  share({ onShop });
  // Districts, and loading a save: these take the whole save as it is.
  // `wrap` lets another rules file add rules that run on the save's
  // district the same way; AA.rulesKit is how the rules files share `rk`.
  Object.assign(AA.rules, { districtOf, rootOf, upgradeSave, view, wrap: shopCall });
  AA.rulesKit = { publish, rk, share };
  // The district the player is in now (the tea shop's before a game).
  AA.district = () => {
    return AA.state ? districtOf(AA.state) : "tea";
  };
})();
