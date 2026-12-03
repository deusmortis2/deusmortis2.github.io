// The pizza kitchen on Ember Row (Level 4): the rules only, like rules.js,
// so node tests can load it (pizza.test.mjs). A kitchen plug-in (see
// servicerules.js "The kitchen seam"); the scene is in pizzashop.js.
// Every pizza is made in a strict order of stations:
// 1. the menu card beside the register: Q starts the oldest order nothing
//    is made for and shows its recipe card. The maker now holds its base
//    (`k.prep` for the player, `k.chef` for the chef) with the steps it has
//    had in `done`;
// 2. the dough case: pick the dough on the card;
// 3. the sauce and cheese tubs (one station): pick the sauce, then the
//    cheese;
// 4. the topping bins: every vegetable on the card, in any order, then
//    every meat, in any order. A meat refuses while a vegetable is still
//    to go on, and a bin the card does not use refuses too;
// 5. the oven: in it goes, and it bakes by itself (`k.bake`, each with
//    `until`). Q the oven again to take it out: to the pass, or into the
//    player's hand (`k.cup`) while there is no waitress to carry it.
// Pickers are never pre-selected: a wrong pick wastes a portion of what was
// picked and costs time, and the pizza stays where it is until the right
// one is picked, so it can never leave a station wrong.
// Every item sits in a bin on the counter (`s.bins`, portions of the shop's
// stock: they count in `s.inventory` too and stay between days). Bins fill
// from stock when the kitchen opens and top themselves up when they run
// empty. With no stock left, the maker stops at that bin ("Out of
// mushrooms") until the player buys more.
// The oven holds `kitchen.ovenCap` pizzas at a time by its generation.
// Automatic pizzas take their stock when ordered (as every automatic item
// does), wait at the pass (`pending`) for room in the oven, then bake there
// (`oven`, ready at `readyAt`) and come out by themselves.
(function () {
  const AA = (window.AA = window.AA || {});
  // Which tool (by its `station`) each step uses, and the key of the chef's
  // `stationTime` perk for it. Toppings use "topping".
  const toolOf = { cheese: "sauce", dough: "crust", oven: "oven", sauce: "sauce" };
  const paceOf = { cheese: "sauce", dough: "dough", oven: "oven", sauce: "sauce" };
  // What each kind of item is called in the pickers' prompts.
  const pickWords = { cheese: "cheese", dough: "dough", sauce: "sauce" };

  AA.rules.addKitchen("pizza", (h) => {
    const D = h.D;

    function kindOf(id) {
      const it = D().ingredients[id];
      return it ? it.kind : null;
    }

    function isTopping(step) {
      return ["veg", "meat"].includes(kindOf(step));
    }

    // The station (a spot in the room) for each step: sauce and cheese
    // share the tubs; every topping is its own bin.
    function stationOf(step) {
      return step === "cheese" ? "sauce" : step;
    }

    function itemName(id) {
      return D().ingredients[id].name;
    }

    // A list in words, the last two joined with "and": "mushrooms, green
    // peppers and olives".
    function listWords(items) {
      return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}` : items.join("");
    }

    function lower(id) {
      return itemName(id).toLowerCase();
    }

    // Bins ---------------------------------------------------------------

    function bins(s) {
      if (!s.bins || typeof s.bins !== "object") {
        s.bins = {};
      }
      return s.bins;
    }

    // Portions of `id` in its bin now. A bin's portions are part of the
    // stock, so it never holds more than there is.
    function binLevel(s, id) {
      const b = bins(s);
      const have = Math.max(0, s.inventory[id] || 0);
      if ((b[id] || 0) > have) {
        b[id] = have;
      }
      return b[id] || 0;
    }

    function fillBin(s, id) {
      bins(s)[id] = Math.min(D().kitchen.binMax, Math.max(0, s.inventory[id] || 0));
    }

    // Every bin filled from stock: done as the kitchen opens.
    function fillBins(s) {
      Object.keys(D().ingredients).forEach((id) => {
        fillBin(s, id);
      });
    }

    // Takes one portion of `id` from its bin (topping it up from stock
    // first if it is empty). False when there is no stock left at all.
    function takePortion(s, id) {
      if (binLevel(s, id) < 1) {
        fillBin(s, id);
      }
      if (binLevel(s, id) < 1) {
        return false;
      }
      s.inventory[id] -= 1;
      bins(s)[id] -= 1;
      if (bins(s)[id] < 1) {
        fillBin(s, id);
      }
      return true;
    }

    function inStock(s, id) {
      return (s.inventory[id] || 0) > 0;
    }

    function kit(s) {
      const k = h.kitchen(s);
      if (!Array.isArray(k.bake)) {
        k.bake = [];
      }
      if (!k.binsFilled) {
        k.binsFilled = true;
        fillBins(s);
      }
      return k;
    }

    // Steps ----------------------------------------------------------------

    function stepLabel(r, id) {
      if (id === "menu") {
        return "Menu card";
      }
      if (id === "oven") {
        return "Bake";
      }
      return itemName(id in r ? r[id] : id);
    }

    // The stations a pizza visits: [{ id, label, station }].
    function flow(r) {
      return r.stations.map((id) => {
        return { id, label: stepLabel(r, id), station: stationOf(id) };
      });
    }

    // The item a step uses: the recipe's dough, sauce or cheese, or the
    // topping itself.
    function itemFor(recipeId, step) {
      const r = D().recipes[recipeId];
      return ["dough", "sauce", "cheese"].includes(step) ? r[step] : step;
    }

    // The toppings still to go on `item`, vegetables and meats.
    function toppingsLeft(item) {
      const r = D().recipes[item.recipe];
      const left = r.toppings.filter((t) => {
        return !item.done.includes(t);
      });
      return {
        meat: left.filter((t) => {
          return kindOf(t) === "meat";
        }),
        veg: left.filter((t) => {
          return kindOf(t) === "veg";
        })
      };
    }

    // The step `item` is at now, and the stations allowed for it: every
    // vegetable left while any is, then every meat left.
    function nextFor(item) {
      const next = h.nextOf(item);
      if (!next || !isTopping(next.id)) {
        return { next, ok: next ? [next.station] : [] };
      }
      const left = toppingsLeft(item);
      return { next, ok: left.veg.length ? left.veg : left.meat };
    }

    // The item the step at hand needs and is out of, or null.
    function stuck(s, item) {
      const next = h.nextOf(item);
      if (!next || ["menu", "oven"].includes(next.id)) {
        return null;
      }
      const ids = isTopping(next.id) ? nextFor(item).ok : [itemFor(item.recipe, next.id)];
      return ids.every((id) => {
        return !inStock(s, id);
      }) ? ids[0] : null;
    }

    // Tools and times --------------------------------------------------

    // The tool on each station's slot, and its generation.
    const { gen, toolAt } = h;

    function toolStation(step) {
      return toolOf[step] || "topping";
    }

    // A counter step's time for whoever does it (the chef's own pace at
    // that station, the player's chef's whites).
    function stepMs(s, step, by) {
      const ms = D().kitchen.stepMs[gen(s, toolStation(step))] * h.stationTime(s, paceOf[step] || "topping", by || "player");
      return h.cookMs(s, ms, by);
    }

    // How long the oven bakes a pizza put in by `by` (the chef's own pace
    // at the oven counts; automatic pizzas bake at the oven's own speed).
    function ovenMs(s, by) {
      return D().kitchen.ovenMs[gen(s, "oven")] * h.stationTime(s, "oven", by || "player");
    }

    function ovenCap(s) {
      return D().kitchen.ovenCap[gen(s, "oven")];
    }

    // Pizzas in the oven now: hand-made ones until they are taken out,
    // automatic ones until they are done.
    function inOven(s, now) {
      const k = kit(s);
      return k.bake.length + k.pass.filter((p) => {
        return p.oven && now < p.readyAt;
      }).length;
    }

    function ovenRoom(s, now) {
      return inOven(s, now) < ovenCap(s);
    }

    function readyInOven(s, now) {
      return kit(s).bake.find((it) => {
        return now >= it.until;
      }) || null;
    }

    // Actions ----------------------------------------------------------

    function handsFull(k) {
      return Boolean(k.prep || k.cup);
    }

    function canOpen() {
      return true;
    }

    function canServe() {
      return true;
    }

    // Where a step happens, in words.
    function where(step) {
      if (step === "dough") {
        return "the dough case";
      }
      if (step === "sauce" || step === "cheese") {
        return "the sauce and cheese tubs";
      }
      if (step === "oven") {
        return "the oven";
      }
      return `the ${lower(step)} bin`;
    }

    // The next step of `item`, in words, for refusals and guidance.
    function nextWords(item) {
      const { next, ok } = nextFor(item);
      if (isTopping(next.id)) {
        const group = kindOf(ok[0]) === "veg" ? "vegetables" : "meats";
        return `the ${group}: ${listWords(ok.map(lower))}`;
      }
      return where(next.id);
    }

    function menuAction(s) {
      const k = kit(s);
      if (k.cup) {
        const o = k.cup.order === null ? null : h.orderById(s, k.cup.order);
        return o ? { act: "none", label: "Menu card", msg: `Serve the ${h.drinkName(k.cup.recipe)} to ${o.name} first.` } :
          { act: "discard", label: `Bin the ${h.drinkName(k.cup.recipe)}` };
      }
      if (k.prep) {
        if (k.prep.order === null) {
          return { act: "bin", label: `Bin the unfinished ${h.drinkName(k.prep.recipe)} (nobody is waiting for it)` };
        }
        return { act: "none", label: "Menu card", msg: `Finish the ${h.drinkName(k.prep.recipe)} first: next is ${nextWords(k.prep)}.` };
      }
      const o = h.unstarted(s)[0];
      if (!o) {
        const msg = k.orders.length ? "Every order is already being made." : "No orders yet. Take an order at the register first.";
        return { act: "none", label: "Menu card", msg };
      }
      return { act: "start", label: `Read the card: ${o.name}'s ${h.drinkName(o.recipe)}`, order: o.id };
    }

    // The next step of `item` as a short word for a bubble: "Dough first!",
    // "Sauce first!", "Cheese first!", "Vegetables first!", "Meats first!"
    // or "Oven next!".
    function nextBubble(item) {
      const { next, ok } = nextFor(item);
      if (isTopping(next.id)) {
        return kindOf(ok[0]) === "veg" ? "Vegetables first!" : "Meats first!";
      }
      return { cheese: "Cheese first!", dough: "Dough first!", oven: "Oven next!", sauce: "Sauce first!" }[next.id];
    }

    // A refusal: the toast says why, and a bubble over the station says it
    // short.
    function refuse(label, msg, bubble) {
      return { act: "none", bubble, label, msg };
    }

    function pickAction(s, station) {
      const k = kit(s);
      const name = station === "dough" ? "Dough case" : "Sauce and cheese";
      if (!k.prep) {
        return refuse(name, "Start a pizza at the menu card first.", "Menu card first!");
      }
      const { next } = nextFor(k.prep);
      const step = next.id;
      if (stationOf(step) !== station) {
        const done = station === "dough" || k.prep.done.includes("cheese");
        return refuse(name, done ? `That's done. The ${h.drinkName(k.prep.recipe)} goes to ${nextWords(k.prep)} next.` :
          `Not yet: the ${h.drinkName(k.prep.recipe)} goes to ${nextWords(k.prep)} next.`, nextBubble(k.prep));
      }
      const want = itemFor(k.prep.recipe, step);
      if (!inStock(s, want)) {
        return { act: "empty", label: `Out of ${lower(want)}`, msg: `Out of ${lower(want)}. Buy more at Nova Pantry.`, need: want };
      }
      return {
        act: "pick", busy: { cheese: "Adding cheese...", dough: "Rolling the dough...", sauce: "Spreading the sauce..." }[step],
        hold: stepMs(s, step), label: `Pick the ${pickWords[step]}: ${h.drinkName(k.prep.recipe)}`, pick: step
      };
    }

    function binAction(s, station) {
      const k = kit(s);
      const name = `${itemName(station)} bin`;
      if (!k.prep) {
        return refuse(name, "Start a pizza at the menu card first.", "Menu card first!");
      }
      const r = D().recipes[k.prep.recipe];
      if (!r.toppings.includes(station)) {
        return refuse(name, `No ${lower(station)} on the ${r.name}. Check the card.`, "Not on this pizza");
      }
      if (k.prep.done.includes(station)) {
        return refuse(name, `The ${lower(station)} are already on. Next: ${nextWords(k.prep)}.`,
          `Already on! ${nextBubble(k.prep)}`);
      }
      const { next, ok } = nextFor(k.prep);
      if (!isTopping(next.id)) {
        return refuse(name, `Not yet: the ${r.name} goes to ${nextWords(k.prep)} next.`, nextBubble(k.prep));
      }
      if (!ok.includes(station)) {
        return refuse(name, `Vegetables first! Add the ${listWords(toppingsLeft(k.prep).veg.map(lower))} before any meat.`,
          "Vegetables first!");
      }
      if (!inStock(s, station)) {
        return { act: "empty", label: `Out of ${lower(station)}`, msg: `Out of ${lower(station)}. Buy more at Nova Pantry.`, need: station };
      }
      return {
        act: "step", busy: `Adding ${lower(station)}...`, hold: stepMs(s, station), label: `${itemName(station)}: ${r.name}`,
        station
      };
    }

    function ovenAction(s, now) {
      const k = kit(s);
      const ready = readyInOven(s, now);
      const prepIn = k.prep && h.nextOf(k.prep).id === "oven";
      if (prepIn && ovenRoom(s, now)) {
        return { act: "bake", label: `Put the ${h.drinkName(k.prep.recipe)} in the oven` };
      }
      const toPass = h.hired(s, "waitress");
      if (ready && (toPass || !handsFull(k))) {
        return { act: "take", label: `Take out the ${h.drinkName(ready.recipe)}${toPass ? " (onto the pass)" : ""}` };
      }
      if (ready && prepIn && !k.cup) {
        return { act: "swap", label: `Take out the ${h.drinkName(ready.recipe)} and put the ${h.drinkName(k.prep.recipe)} in` };
      }
      if (ready) {
        return { act: "none", label: "The oven", msg: "A pizza is ready, but your hands are full. Serve what you're carrying first." };
      }
      if (prepIn) {
        return { act: "wait", label: "The oven is full", msg: "The oven is full. Wait for a pizza to come out." };
      }
      if (k.prep) {
        return refuse("The oven", `Not yet: the ${h.drinkName(k.prep.recipe)} goes to ${nextWords(k.prep)} next.`, nextBubble(k.prep));
      }
      const baking = k.bake[0];
      if (baking) {
        return { act: "wait", label: `Baking: ${h.drinkName(baking.recipe)} (${h.secs(baking.until - now)})`, msg: "It's baking. Do something else meanwhile." };
      }
      return refuse("The oven", "Start a pizza at the menu card first, then make it along the counter and bake it here.",
        "Menu card first!");
    }

    // What Q does at a station: { act, label, msg?, hold?, busy?, bubble?,
    // pick?, need? }. `act` is "start" (read the card), "pick" (choose
    // from the dough case or the tubs: see pick), "step" (a topping),
    // "bake", "take", "swap" (take one out, put this one in), "discard"
    // (the pizza in hand), "bin" (the unfinished one), "empty" (out of
    // stock: `need`), "wait" or "none" (then `msg` says why, and `bubble`
    // is a short word for over the station).
    function action(s, station, now) {
      if (station === "menu") {
        return menuAction(s);
      }
      if (station === "dough" || station === "sauce") {
        return pickAction(s, station);
      }
      if (station === "oven") {
        return ovenAction(s, now);
      }
      return binAction(s, station);
    }

    // Into the oven: the pizza leaves the maker's hands.
    function bake(s, item, now, by) {
      const k = kit(s);
      k.bake.push({ by, done: item.done.slice(), order: item.order, recipe: item.recipe, until: now + ovenMs(s, by) });
      if (by === "chef") {
        k.chef = null;
      } else {
        k.prep = null;
      }
    }

    // Out of the oven: onto the pass, or into the player's hand when
    // nobody else will carry it out (`hand`). Returns "pass" or "cup".
    function takeOut(s, now, hand) {
      const k = kit(s);
      const it = readyInOven(s, now);
      k.bake = k.bake.filter((b) => {
        return b !== it;
      });
      if (hand && !h.hired(s, "waitress")) {
        k.cup = { auto: false, order: it.order, recipe: it.recipe };
        return "cup";
      }
      k.pass.push({ auto: false, order: it.order, readyAt: now, recipe: it.recipe });
      return "pass";
    }

    // One step done on `item`: its portion taken, the step ticked off.
    function addStep(s, item, step) {
      if (!takePortion(s, itemFor(item.recipe, step))) {
        return false;
      }
      item.done.push(step);
      return true;
    }

    function use(s, a, now) {
      const k = kit(s);
      if (a.act === "start") {
        const o = h.orderById(s, a.order);
        if (o && !h.claimed(k, o.id)) {
          k.prep = { by: "player", done: ["menu"], order: o.id, recipe: o.recipe };
        }
      }
      if (a.act === "pick") {
        addStep(s, k.prep, a.pick);
      }
      if (a.act === "step") {
        addStep(s, k.prep, a.station);
      }
      if (a.act === "bin") {
        k.prep = null;
        h.reassign(k);
      }
      if (a.act === "swap") {
        takeOut(s, now, true);
        bake(s, k.prep, now, "player");
      } else if (a.act === "bake") {
        bake(s, k.prep, now, "player");
      } else if (a.act === "take") {
        takeOut(s, now, true);
      }
    }

    // The player's pick from the dough case or the tubs. The right one:
    // { ok, right: true } (then the step is done by useStation, after its
    // time). A wrong one wastes a portion of what was picked (when there is
    // any) and costs `kitchen.wrongMs`: { ok, right: false, wasted, ms }.
    // { ok: false } when there is nothing to pick now.
    function pick(s, station, choice) {
      const a = pickAction(s, station);
      if (a.act !== "pick") {
        return { ok: false };
      }
      const k = kit(s);
      if (choice === itemFor(k.prep.recipe, a.pick)) {
        return { ok: true, right: true };
      }
      const wasted = takePortion(s, choice);
      return { ms: D().kitchen.wrongMs, ok: true, right: false, wasted };
    }

    // The choices offered at a picker: every item of that kind, none
    // pre-selected. [{ id, name, icon, stock }].
    function pickOptions(s, step) {
      return Object.keys(D().ingredients).filter((id) => {
        return kindOf(id) === step;
      }).map((id) => {
        const it = D().ingredients[id];
        return { icon: it.icon, id, name: it.name, stock: Math.max(0, s.inventory[id] || 0) };
      });
    }

    // The chef ---------------------------------------------------------
    // He takes any finished pizza out of the oven first, then works on the
    // pizza he holds, station by station (always the right pick, unless
    // his `wrongCheese` perk says otherwise), and starts the oldest order
    // nothing is made for. Out of stock, he waits at the bin (act "empty",
    // with `need`); with the oven full, he waits by it.

    function chefNext(s, now) {
      const k = kit(s);
      if (readyInOven(s, now)) {
        return { act: "take", station: "oven" };
      }
      if (k.chef) {
        const { next, ok } = nextFor(k.chef);
        if (next.id === "oven") {
          return { act: ovenRoom(s, now) ? "oven" : "wait", station: "oven" };
        }
        const need = stuck(s, k.chef);
        if (need) {
          return { act: "empty", need, station: stationOf(isTopping(next.id) ? ok[0] : next.id) };
        }
        if (isTopping(next.id)) {
          const id = ok.find((t) => {
            return inStock(s, t);
          });
          return { act: id, station: id };
        }
        return { act: next.id, station: stationOf(next.id) };
      }
      const o = h.unstarted(s)[0];
      return o ? { act: "start", order: o.id, station: "menu" } : null;
    }

    function chefDo(s, want, now, rng) {
      const k = kit(s);
      if (want.act === "start") {
        const o = h.orderById(s, want.order);
        k.chef = { by: "chef", done: ["menu"], order: o.id, recipe: o.recipe };
        return { act: "start", ok: true, order: o.id, recipe: o.recipe };
      }
      if (want.act === "take") {
        const it = readyInOven(s, now);
        takeOut(s, now, false);
        return { act: "take", ok: true, order: it.order, passed: true, recipe: it.recipe };
      }
      const item = k.chef;
      if (want.act === "oven") {
        bake(s, item, now, "chef");
        return { act: "oven", ok: true, order: item.order, recipe: item.recipe };
      }
      if (want.act === "cheese" && (rng || Math.random)() < h.perk(s, "wrongCheese", 0)) {
        // The wrong cheese: a portion of another cheese wasted, if there
        // is one, and the time to pick again.
        const right = itemFor(item.recipe, "cheese");
        const other = pickOptions(s, "cheese").find((c) => {
          return c.id !== right && c.stock > 0;
        });
        if (other) {
          takePortion(s, other.id);
        }
        return { act: "cheese", ms: D().kitchen.wrongMs, ok: true, order: item.order, recipe: item.recipe, wrong: true };
      }
      addStep(s, item, want.act);
      return { act: want.act, ok: true, order: item.order, recipe: item.recipe };
    }

    // How long the worker is held at the station for `act`.
    function holdMs(s, act, by) {
      if (["start", "oven", "take"].includes(act)) {
        return 0;
      }
      return stepMs(s, act, by);
    }

    // Automatic pizzas -------------------------------------------------

    function autoItem(order, recipeId) {
      return { order: order.id, pending: true, readyAt: Infinity, recipe: recipeId };
    }

    // Waiting automatic pizzas go into the oven as soon as there is room,
    // oldest first, and come out by themselves when baked.
    function tick(s, now) {
      const k = kit(s);
      k.pass.forEach((p) => {
        if (!p.pending || !ovenRoom(s, now)) {
          return;
        }
        p.pending = false;
        p.oven = true;
        p.readyAt = now + ovenMs(s, "auto");
      });
    }

    // What holds an order up, for its ticket: "Out of mushrooms", "Waiting
    // for the oven", or null.
    function warnFor(s, orderId, now) {
      const k = kit(s);
      const item = [k.prep, k.chef].find((it) => {
        return it && it.order === orderId;
      });
      if (item) {
        const need = stuck(s, item);
        if (need) {
          return `Out of ${lower(need)}`;
        }
        return h.nextOf(item).id === "oven" && !ovenRoom(s, now) ? "Waiting for the oven" : null;
      }
      const p = k.pass.find((it) => {
        return it.order === orderId && it.pending;
      });
      if (p) {
        return "Waiting for the oven";
      }
      const o = h.orderById(s, orderId);
      if (o && !h.claimed(k, orderId)) {
        const out = D().recipes[o.recipe].ings.find((id) => {
          return !inStock(s, id);
        });
        return out ? `Out of ${lower(out)}` : null;
      }
      return null;
    }

    // Guidance ---------------------------------------------------------

    function prepText(s, item, now) {
      const need = stuck(s, item);
      if (need) {
        return { station: null, text: `Out of ${lower(need)}. Buy more at Nova Pantry.` };
      }
      const { next, ok } = nextFor(item);
      const name = h.drinkName(item.recipe);
      if (next.id === "oven") {
        return ovenRoom(s, now) ? { station: "oven", text: `Bake the ${name} in the oven` } :
          { station: "oven", text: `The oven is full. Wait for it, then bake the ${name}` };
      }
      if (isTopping(next.id)) {
        const group = kindOf(ok[0]) === "veg" ? "Vegetables" : "Meats";
        return { station: ok[0], text: `${group} for the ${name}: ${listWords(ok.map(lower))}` };
      }
      const what = { cheese: "Pick the cheese", dough: "Pick the dough", sauce: "Pick the sauce" }[next.id];
      return { station: stationOf(next.id), text: `${what} for the ${name} at ${where(next.id)}` };
    }

    // Its parts of the on-screen guidance (servicerules.js nextStep): a
    // pizza ready in the oven comes out (unless the chef will see to it),
    // then the player's own pizza goes on along the counter.
    const guide = {
      binAt: { station: "menu", words: "the menu card" },
      cooking: (s) => {
        const k = kit(s);
        return k.bake.length ? `The ${h.drinkName(k.bake[0].recipe)} is in the oven` : null;
      },
      late: (s, now, chef) => {
        const k = kit(s);
        const ready = readyInOven(s, now);
        if (ready && !chef && (!k.prep || h.nextOf(k.prep).id === "oven")) {
          return { station: "oven", text: `Take the ${h.drinkName(ready.recipe)} out of the oven` };
        }
        return null;
      },
      prep: prepText,
      start: (todo, name) => {
        return { station: "menu", text: `Start ${todo.name}'s ${name} at the menu card` };
      }
    };

    // The four tools, one per station: [{ station, id }].
    function tools(s) {
      return ["crust", "sauce", "topping", "oven"].map((st) => {
        return { id: toolAt(s, st), station: st };
      }).filter((t) => {
        return t.id;
      });
    }

    // The recipe card: what goes on `recipeId`, in order.
    function card(recipeId) {
      const r = D().recipes[recipeId];
      const of = (kind) => {
        return r.toppings.filter((t) => {
          return kindOf(t) === kind;
        }).map(itemName);
      };
      return {
        cheese: itemName(r.cheese), dough: itemName(r.dough), meat: of("meat"), name: r.name, sauce: itemName(r.sauce),
        veg: of("veg")
      };
    }

    // A dropped automatic pizza waits for the oven again.
    function remake(o) {
      return autoItem(o, o.recipe);
    }

    return {
      action, autoItem, canOpen, canServe, chefDo, chefNext, flow, guide, holdMs, remake,
      rules: { binLevel, card, inOven, listWords, ovenCap, ovenMs, pick, pickOptions, readyInOven, stepMs, tools }, tick,
      use, warnFor
    };
  }, {
    binLevel: "binLevel", inOven: "inOven", listWords: "listWords", ovenCap: "ovenCap", ovenMs: "ovenMs",
    pickOptions: "pickOptions", pizzaCard: "card", pizzaPick: "pick", pizzaStepMs: "stepMs", pizzaTools: "tools",
    readyInOven: "readyInOven"
  });
})();
