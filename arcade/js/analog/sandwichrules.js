// The sandwich kitchen on Rye Street (Level 3): the rules only, like
// rules.js, so node tests can load it (sandwich.test.mjs). A kitchen plug-in
// (see servicerules.js "The kitchen seam"); the scene is in sandwichshop.js.
// Prep is always the player's job: bake bread at the bread oven (it runs by
// itself, `k.oven`), carry the loaves to the cutting board (`k.board`
// breads), and carry cheese and vegetables from the fridge to the cheese
// tray and the veg case (`k.cheese`, `k.veg` portions). Whatever the player
// carries is `k.load` ({ kind: "bread", "cheese" or "veg" }), one armful at
// a time. Meat needs no prep: its trays are stocked from the shelf.
// Each sandwich is then built along the front counter, strictly right to
// left: the cutting board (bread, always), the meat trays, the cheese tray
// and the veg case, skipping what the recipe does not need. A sandwich in
// progress waits on the counter (`k.prep` for the player's, `k.chef` for
// the chef's) with the steps it has had in `done`. A station whose
// portions have run out holds it up until the player restocks. A finished
// sandwich goes to the pass, or into the player's hand when there is no
// waitress to carry it (`k.cup`). Automatic sandwiches wait at the pass
// (`pending`) until bread, cheese and veg portions are free for them.
(function () {
  const AA = (window.AA = window.AA || {});
  // The steps, right to left along the counter, and the station each is
  // done at.
  const steps = ["bread", "meat", "cheese", "veg"];
  const stationOf = { bread: "board", cheese: "cheese", meat: "meat", veg: "veg" };
  const labels = { bread: "Bread", cheese: "Cheese", meat: "Meat", veg: "Veg" };
  // Which counter portions a step uses up, and their names.
  const trayOf = { bread: "board", cheese: "cheese", veg: "veg" };
  const portionName = { board: "bread", cheese: "cheese", veg: "veg" };
  const busyWords = { bread: "Slicing...", cheese: "Adding cheese...", meat: "Adding meat...", veg: "Adding veg..." };

  AA.rules.addKitchen("sandwich", (h) => {
    const D = h.D;

    function kit(s) {
      const k = h.kitchen(s);
      ["board", "cheese", "veg"].forEach((t) => {
        if (typeof k[t] !== "number") {
          k[t] = 0;
        }
      });
      return k;
    }

    function flow(r) {
      return steps.filter((id) => {
        return r.stations.includes(id);
      }).map((id) => {
        return { id, label: labels[id], station: stationOf[id] };
      });
    }

    // The tool on each station's slot, and its generation.
    const { gen, toolAt } = h;

    // A station step's time for whoever does it (the chef's own pace at
    // that station, the player's chef's whites).
    function stepMs(s, step, by) {
      const ms = D().kitchen.stepMs[gen(s, step)] * h.stationTime(s, step, by || "player");
      return h.cookMs(s, ms, by);
    }

    function bakeMs(s) {
      return h.cookMs(s, D().kitchen.bakeMs, "player");
    }

    // Servings of cheese or veg in the fridge, all kinds together.
    function fridgeStock(s, kind) {
      return Object.keys(D().ingredients).filter((id) => {
        return D().ingredients[id].kind === kind;
      }).reduce((n, id) => {
        return n + Math.max(0, s.inventory[id] || 0);
      }, 0);
    }

    // The counter portions a recipe takes: bread always, then cheese and
    // veg when its stations include them.
    function needs(recipeId) {
      return flow(D().recipes[recipeId]).map((st) => {
        return trayOf[st.id];
      }).filter(Boolean);
    }

    function handsFull(k) {
      return Boolean(k.load || k.cup);
    }

    function canOpen(s) {
      return (s.inventory.breadFlour || 0) > 0;
    }

    // True while bread can still be had today: flour, loaves or breads.
    function canServe(s) {
      const k = kit(s);
      return canOpen(s) || k.board > 0 || Boolean(k.oven) || Boolean(k.load && k.load.kind === "bread");
    }

    // The next step of a sandwich on the counter, and the tray it is
    // waiting on when that tray is empty.
    function stuck(s, item) {
      const k = kit(s);
      const next = h.nextOf(item);
      const tray = next ? trayOf[next.id] : null;
      return tray && k[tray] < 1 ? tray : null;
    }

    function stockLabel(kind) {
      return {
        bread: "Stock the board with the loaves",
        cheese: "Fill the cheese tray",
        veg: "Fill the veg case"
      }[kind];
    }

    const homeOf = { bread: "board", cheese: "cheese", veg: "veg" };
    const where = {
      board: "the cutting board", cheese: "the cheese tray", fridge: "the fridge", meat: "the meat trays",
      oven: "the bread oven", veg: "the veg case"
    };

    function needMsg(tray) {
      return tray === "board" ? "Needs bread. Bake a batch at the bread oven, then stock the board." :
        `Needs ${portionName[tray]}. Fetch ${tray === "veg" ? "vegetables" : "cheese"} from the fridge.`;
    }

    // The player's oldest order that can be started now.
    function firstCookable(s) {
      return h.cookable(s).find((o) => {
        return o.remake || h.hasIngredients(s, o.recipe);
      }) || h.unstarted(s).find((o) => {
        return o.remake;
      }) || null;
    }

    function ovenAction(s, now) {
      const k = kit(s);
      if (k.oven && now >= k.oven.until) {
        return handsFull(k) ?
          { act: "none", label: "The loaves are ready", msg: "Your hands are full. Put down what you're carrying first." } :
          { act: "take", label: "Take out the loaves" };
      }
      if (k.oven) {
        return { act: "wait", label: `Bread: baking (${h.secs(k.oven.until - now)})`, msg: "It's baking. Do something else meanwhile." };
      }
      if (!canOpen(s)) {
        return { act: "none", label: "Bread oven", msg: "No bread flour left. Buy some at Crust & Cut Supply." };
      }
      return { act: "bake", label: `Bake bread (${D().kitchen.batch} breads)` };
    }

    function fridgeAction(s) {
      const k = kit(s);
      if (handsFull(k)) {
        return { act: "none", label: "Fridge", msg: "Your hands are full. Put down what you're carrying first." };
      }
      return { act: "fridge", label: "Fridge: cheese or vegetables" };
    }

    function boardAction(s) {
      const k = kit(s);
      if (k.load) {
        return k.load.kind === "bread" ? { act: "stock", label: stockLabel("bread") } :
          { act: "none", label: "Cutting board", msg: `That goes in ${where[homeOf[k.load.kind]]}.` };
      }
      if (k.cup && k.cup.order === null) {
        return { act: "discard", label: `Bin the ${h.drinkName(k.cup.recipe)}` };
      }
      if (k.prep) {
        const next = h.nextOf(k.prep);
        return { act: "none", label: "Cutting board", msg: `Finish the ${h.drinkName(k.prep.recipe)} first: next is ${where[next.station]}.` };
      }
      const o = firstCookable(s);
      if (!o) {
        const msg = k.orders.length ? "Every order is already being made." : "No orders yet. Take an order at the register first.";
        return { act: "none", label: "Cutting board", msg };
      }
      if (k.board < 1) {
        return { act: "empty", label: "Needs bread", msg: needMsg("board"), need: "board" };
      }
      return { act: "start", busy: busyWords.bread, hold: stepMs(s, "bread"), label: `Slice bread for ${o.name}'s ${h.drinkName(o.recipe)}`, order: o.id };
    }

    function counterAction(s, station) {
      const k = kit(s);
      const name = { cheese: "Cheese tray", meat: "Meat trays", veg: "Veg case" }[station];
      if (k.load) {
        return homeOf[k.load.kind] === station ? { act: "stock", label: stockLabel(k.load.kind) } :
          { act: "none", label: name, msg: `That goes in ${where[homeOf[k.load.kind]]}.` };
      }
      if (!k.prep) {
        return { act: "none", label: name, msg: "Start a sandwich at the cutting board first." };
      }
      const next = h.nextOf(k.prep);
      if (next.station !== station) {
        return { act: "none", label: name, msg: `The ${h.drinkName(k.prep.recipe)} goes to ${where[next.station]} next.` };
      }
      const tray = trayOf[next.id];
      if (tray && k[tray] < 1) {
        return { act: "empty", label: `Needs ${portionName[tray]}`, msg: needMsg(tray), need: tray };
      }
      return { act: "step", busy: busyWords[next.id], hold: stepMs(s, next.id), label: `${labels[next.id]}: ${h.drinkName(k.prep.recipe)}` };
    }

    // What Q does at a station: { act, label, msg?, hold?, busy? }. `act`
    // is "bake", "take", "fridge" (pick cheese or veg: fromFridge), "stock",
    // "start" (slice the bread for a new sandwich), "step" (the next
    // station's step), "discard", "empty" (a tray has run out: `need`),
    // "wait" or "none" (then `msg` says why).
    function action(s, station, now) {
      if (station === "oven") {
        return ovenAction(s, now);
      }
      if (station === "fridge") {
        return fridgeAction(s);
      }
      if (station === "board") {
        return boardAction(s);
      }
      return counterAction(s, station);
    }

    // Uses the counter portions for `step`. A chef with `extraCheese` now
    // and then takes a second cheese portion.
    function usePortion(s, step, by, rng) {
      const k = kit(s);
      const tray = trayOf[step];
      if (!tray) {
        return;
      }
      k[tray] -= 1;
      const extra = by === "chef" && tray === "cheese" ? h.perk(s, "extraCheese", 0) : 0;
      if (extra && k.cheese > 0 && (rng || Math.random)() < extra) {
        k.cheese -= 1;
      }
    }

    // A finished sandwich: to the pass, or into the player's hand when
    // nobody else will carry it out.
    function passOn(s, item, now, by) {
      const k = kit(s);
      if (by === "player") {
        k.prep = null;
      } else {
        k.chef = null;
      }
      if (by === "player" && !h.hired(s, "waitress")) {
        k.cup = { auto: false, order: item.order, recipe: item.recipe };
        return "cup";
      }
      k.pass.push({ auto: false, order: item.order, readyAt: now, recipe: item.recipe });
      return "pass";
    }

    // Starts a sandwich for order `o`: its ingredients (unless it is being
    // made again after a drop) and one bread from the board.
    function begin(s, o, by) {
      if (!o.remake) {
        h.useIngredients(s, o.recipe);
      }
      usePortion(s, "bread", by);
      return { by, done: ["bread"], order: o.id, recipe: o.recipe };
    }

    // One more station's step on `item`. Returns "pass", "cup" or "".
    function addStep(s, item, now, by, rng) {
      const next = h.nextOf(item);
      usePortion(s, next.id, by, rng);
      item.done.push(next.id);
      return h.nextOf(item) ? "" : passOn(s, item, now, by);
    }

    function use(s, a, now, rng) {
      const k = kit(s);
      if (a.act === "bake") {
        s.inventory.breadFlour -= 1;
        k.oven = { until: now + bakeMs(s) };
      }
      if (a.act === "take") {
        k.oven = null;
        k.load = { kind: "bread" };
      }
      if (a.act === "stock") {
        k[homeOf[k.load.kind]] = D().kitchen.trayMax;
        k.load = null;
      }
      if (a.act === "start") {
        const o = h.orderById(s, a.order);
        if (o && !h.claimed(k, o.id)) {
          k.prep = begin(s, o, "player");
        }
      }
      if (a.act === "step") {
        addStep(s, k.prep, now, "player", rng);
      }
    }

    // Takes an armful of cheese or vegetables out of the fridge. Results:
    // ok, or reason "hands" or "stock" (none in the fridge).
    function fromFridge(s, kind) {
      const k = kit(s);
      if (handsFull(k)) {
        return { ok: false, reason: "hands" };
      }
      if (fridgeStock(s, kind) < 1) {
        return { ok: false, reason: "stock" };
      }
      k.load = { kind };
      return { ok: true };
    }

    // The chef builds the sandwich he started, station by station, and
    // starts the oldest order nothing is made for. He never preps: at an
    // empty station he waits there (act "empty", with `need`).
    function chefNext(s) {
      const k = kit(s);
      if (k.chef) {
        const next = h.nextOf(k.chef);
        const tray = stuck(s, k.chef);
        return tray ? { act: "empty", need: tray, station: next.station } : { act: next.id, station: next.station };
      }
      const o = firstCookable(s);
      if (!o) {
        return null;
      }
      return k.board < 1 ? { act: "empty", need: "board", order: o.id, station: "board" } :
        { act: "start", order: o.id, station: "board" };
    }

    function chefDo(s, want, now, rng) {
      const k = kit(s);
      if (want.act === "start") {
        const o = h.orderById(s, want.order);
        k.chef = begin(s, o, "chef");
        return { act: "start", ok: true, order: o.id, recipe: o.recipe };
      }
      const item = k.chef;
      const out = addStep(s, item, now, "chef", rng);
      return { act: want.act, ok: true, order: item.order, passed: out === "pass", recipe: item.recipe };
    }

    // How long the worker is held at the station for `act`.
    function holdMs(s, act, by) {
      if (act === "start") {
        return stepMs(s, "bread", by);
      }
      return steps.includes(act) ? stepMs(s, act, by) : 0;
    }

    // An automatic sandwich: it waits at the pass for its portions.
    function autoItem(order, recipeId) {
      return { order: order.id, pending: true, readyAt: Infinity, recipe: recipeId };
    }

    // Automatic sandwiches take their portions as soon as there are some,
    // oldest first, and are ready `automate.readyMs` later.
    function tick(s, now) {
      const k = kit(s);
      k.pass.forEach((p) => {
        if (!p.pending) {
          return;
        }
        const want = needs(p.recipe);
        if (want.some((t) => {
          return k[t] < 1;
        })) {
          return;
        }
        want.forEach((t) => {
          k[t] -= 1;
        });
        p.pending = false;
        p.readyAt = now + D().automate.readyMs;
      });
    }

    // What holds an order up, for its ticket: "Needs cheese" and so on, or
    // null.
    function warnFor(s, orderId) {
      const k = kit(s);
      const item = [k.prep, k.chef].find((it) => {
        return it && it.order === orderId;
      });
      if (item) {
        const tray = stuck(s, item);
        return tray ? `Needs ${portionName[tray]}` : null;
      }
      const p = k.pass.find((it) => {
        return it.order === orderId && it.pending;
      });
      if (p) {
        const tray = needs(p.recipe).find((t) => {
          return k[t] < 1;
        });
        return tray ? `Waiting for ${portionName[tray]}` : null;
      }
      const o = h.orderById(s, orderId);
      if (o && !h.claimed(k, orderId) && k.board < 1) {
        return "Needs bread";
      }
      return null;
    }

    function menuNeeds(s, tray) {
      return s.menu.some((id) => {
        return needs(id).includes(tray);
      });
    }

    // The prep the player should see to next, if any.
    function prepStep(s, now) {
      const k = kit(s);
      if (k.oven && now >= k.oven.until && !handsFull(k)) {
        return { station: "oven", text: "Take the loaves out of the bread oven" };
      }
      if (k.board < 1 && !k.oven && canOpen(s)) {
        return { station: "oven", text: "Bake bread at the bread oven" };
      }
      const open = k.orders.length > 0;
      const fetch = ["cheese", "veg"].find((t) => {
        const wanted = open ? k.orders.some((o) => {
          return needs(o.recipe).includes(t);
        }) : menuNeeds(s, t);
        return k[t] < 1 && wanted && fridgeStock(s, t) > 0;
      });
      if (fetch && !handsFull(k)) {
        return { station: "fridge", text: `Fetch ${fetch === "veg" ? "vegetables" : "cheese"} from the fridge for ${where[fetch]}` };
      }
      return null;
    }

    // Its parts of the on-screen guidance (servicerules.js nextStep): an
    // armful to put down first, then the sandwich in hand, the prep (bread,
    // cheese, veg), then making and serving.
    const guide = {
      before: (s) => {
        const k = kit(s);
        if (!k.load) {
          return null;
        }
        return { station: homeOf[k.load.kind], text: `${stockLabel(k.load.kind)} (${where[homeOf[k.load.kind]]})` };
      },
      binAt: { station: "board", words: "the cutting board" },
      early: prepStep,
      nextOrder: firstCookable,
      prep: (s, item) => {
        const next = h.nextOf(item);
        const tray = stuck(s, item);
        const text = tray ? `${needMsg(tray)}` : `${labels[next.id]} for the ${h.drinkName(item.recipe)} at ${where[next.station]}`;
        return { station: tray ? null : next.station, text };
      },
      start: (todo, name) => {
        return { station: "board", text: `Start ${todo.name}'s ${name} at the cutting board` };
      }
    };

    // The four tools on display, one per station: [{ station, id }].
    function tools(s) {
      return steps.map((st) => {
        return { id: toolAt(s, st), station: st };
      }).filter((t) => {
        return t.id;
      });
    }

    // True when the chef's step for `act` is instant (his station time is
    // 0): he skips his usual pause there too.
    function instant(s, act) {
      const step = act === "start" ? "bread" : act;
      return steps.includes(step) && h.stationTime(s, step, "chef") === 0;
    }

    // A dropped automatic sandwich is queued again at once.
    function remake(o) {
      return autoItem(o, o.recipe);
    }

    return {
      action, autoItem, canOpen, canServe, chefDo, chefNext, flow, guide, holdMs, instant, remake,
      rules: { bakeMs, fridgeStock, fromFridge, needs, stepMs, tools }, tick, use, warnFor
    };
  }, { bakeMs: "bakeMs", fridgeStock: "fridgeStock", fromFridge: "fromFridge", needs: "needs", stepMs: "stepMs", tools: "tools" });
})();
