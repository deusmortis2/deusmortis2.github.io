// Service rules: the orders, the counter, the pass, the waitress, serving,
// the tickets and the on-screen guidance, all shared by every district,
// and the seam each district's kitchen plugs into (addKitchen). Part of the
// rules (see rules.js, which shares `rk`): no page, so it is tested under
// node.
(function () {
  const AA = (window.AA = window.AA || {});
  const { publish, rk, share } = AA.rulesKit;
  const D = rk.D;

  // The kitchen: orders and drink making -----------------------------------
  // During service the player takes orders at the counter, then walks the
  // stations in the order the recipe needs (each district's kitchen plug-in
  // says which: in the tea shop the pantry, the grinding spot and the
  // stove), then carries the cup to the customer's seat. Hired staff take
  // those jobs over: the cashier takes orders, the chef makes drinks and
  // the waitress carries cups out. The player can still do any of it.
  // `s.kitchen` holds the open orders and every drink on its way: `prep`
  // (ingredients in the player's hand), `chef` (ingredients in the chef's
  // hands), `stove` (the pot on the stove, with `by: "chef"` when the chef
  // put it on), `cup` (a poured drink in the player's hand), `tray` (a cup
  // the waitress is carrying) and `pass` (cups on the serving counter:
  // automatic ones, and poured ones once there is a waitress to take them).
  // Each carries its recipe and the id of the order it is meant for, or
  // null once that customer has gone. A pass cup the waitress is walking
  // over for has `claim: "waitress"`, so nobody else takes it. `counter` is
  // the customer waiting to order, and who (`by`) is taking it, if anyone.
  // Times (`now`) are ms from the scene's clock; waiting customers count
  // unpaused ms.

  function newKitchen() {
    return {
      chef: null, chefCup: null, counter: null, cup: null, next: 1, orders: [], pass: [], prep: null, stove: null,
      tray: null
    };
  }

  function kitchen(s) {
    if (!s.kitchen) {
      s.kitchen = newKitchen();
    }
    return s.kitchen;
  }

  function nextOf(item) {
    return flow(item.recipe).find((st) => {
      return !item.done.includes(st.id);
    }) || null;
  }

  // The stations a recipe visits, in order: [{ id, label, station }], as
  // the district's kitchen lays them out.
  function flow(recipeId) {
    return kitchenOf().flow(D().recipes[recipeId], recipeId);
  }

  // A cooking step's time for whoever does it (`by`, the player unless
  // said otherwise). Chef's whites take a second off the player's own.
  function cookMs(s, ms, by) {
    if ((by || "player") !== "player" || rk.outfit(s) !== "chef") {
      return ms;
    }
    return Math.max(0, ms - D().outfits.chefCutMs);
  }

  // How much faster (or slower) the chef is at a station: his own
  // `stationTime` perk, 1 for the player and anyone without one.
  function stationTime(s, station, by) {
    if (by !== "chef") {
      return 1;
    }
    const t = rk.perk(s, "stationTime", null);
    return t && t[station] !== undefined ? t[station] : 1;
  }

  // The best tool owned from `ids` (best first), or the last as a fallback.
  function best(s, ids) {
    return ids.find((id) => {
      return rk.owns(s, id);
    }) || ids[ids.length - 1];
  }

  // The tool on a station's slot, in shops with one tool per station: the
  // one owned with that `station`.
  function toolAt(s, station) {
    return s.equipment.find((id) => {
      const e = D().equipment[id];
      return e && e.station === station;
    }) || null;
  }

  // The generation of the tool at `station` (1 when there is none).
  function gen(s, station) {
    const id = toolAt(s, station);
    return id ? D().equipment[id].gen : 1;
  }

  // Chatting with seated customers -----------------------------------------
  // Once per visit, the player can chat with a customer waiting for their
  // drink. The topic they pick sets a satisfaction bonus on the order,
  // added to the cup's score when it is served (see AA.data.chat).

  // The bonus `topic` would give the customer `who`, and how it landed:
  // { bonus, grade }, grade being "best", "fine" or "miss".
  function chatBonus(who, topic) {
    const c = D().chat;
    if (c.likes[who] === topic) {
      return { bonus: c.best, grade: "best" };
    }
    if (topic === c.safe) {
      return { bonus: c.fine, grade: "fine" };
    }
    return { bonus: c.miss, grade: "miss" };
  }

  // True while the order is open and nobody has chatted with its customer.
  function canChat(s, orderId) {
    const o = orderById(s, orderId);
    return Boolean(o) && !o.chat;
  }

  // Chats with the order's customer about `topic`. Results: reason "gone"
  // (no such order), "done" (already chatted this visit) or "topic"
  // (unknown topic); or ok with { bonus, grade }.
  function chatWith(s, orderId, topic) {
    const o = orderById(s, orderId);
    if (!o) {
      return { ok: false, reason: "gone" };
    }
    if (o.chat) {
      return { ok: false, reason: "done" };
    }
    if (!D().chat.topics[topic]) {
      return { ok: false, reason: "topic" };
    }
    const out = chatBonus(o.who, topic);
    o.chat = { bonus: out.bonus, topic };
    return Object.assign({ ok: true }, out);
  }

  // How satisfied the customer is with the cup they get: its score plus any
  // chat bonus, up to the cap.
  function satisfaction(order, score) {
    const bonus = order.chat ? order.chat.bonus : 0;
    return Math.min(D().chat.cap, score + bonus);
  }

  // How long (unpaused ms) a seated customer waits for their drink. The
  // waitress calms them and a good chef buys more time.
  function seatedPatience(s) {
    return Math.round(D().kitchen.seatedMs * rk.perk(s, "patience", 1) * rk.perk(s, "time", 1));
  }

  // A hand-made cup's score: 1 if served at once, falling as the customer
  // waits, and never quite 0 for a drink that arrives.
  function cupScore(order) {
    return Math.max(0.05, 1 - order.waited / order.limit);
  }

  // Everything on its way to a customer. In the pizza shop that includes
  // the pizzas in the oven (`k.bake`).
  function holders(k) {
    return [k.prep, k.chef, k.chefCup, k.stove, k.cup, k.tray].concat(k.pass, k.bake || []).filter(Boolean);
  }

  function claimed(k, orderId) {
    return holders(k).some((it) => {
      return it.order === orderId;
    });
  }

  function orderById(s, id) {
    return kitchen(s).orders.find((o) => {
      return o.id === id;
    }) || null;
  }

  // The oldest open order for this recipe that nothing is being made for.
  function unclaimed(k, recipeId) {
    return k.orders.find((o) => {
      return o.recipe === recipeId && !claimed(k, o.id);
    }) || null;
  }

  // Open orders nothing is being made for yet, oldest first.
  function unstarted(s) {
    const k = kitchen(s);
    return k.orders.filter((o) => {
      return !claimed(k, o.id);
    });
  }

  // Drinks whose customer has gone go to the next order for the same drink.
  function reassign(k) {
    holders(k).forEach((it) => {
      if (it.order !== null) {
        return;
      }
      const o = unclaimed(k, it.recipe);
      it.order = o ? o.id : null;
    });
  }

  // Servings promised to open orders whose ingredients are still in the
  // pantry, by ingredient.
  function reserved(s) {
    const k = kitchen(s);
    const out = {};
    k.orders.forEach((o) => {
      if (claimed(k, o.id)) {
        return;
      }
      D().recipes[o.recipe].ings.forEach((i) => {
        out[i] = (out[i] || 0) + 1;
      });
    });
    return out;
  }

  // What a customer can order now: on the menu, all the tools, and stock
  // left over after the orders already taken.
  function orderable(s) {
    if (!kitchenOf().canServe(s)) {
      return [];
    }
    const held = reserved(s);
    return s.menu.filter((id) => {
      if (rk.missingTools(s, id).length) {
        return false;
      }
      return D().recipes[id].ings.every((i) => {
        return s.inventory[i] - (held[i] || 0) > 0;
      });
    });
  }

  // Drinks switched to automatic at the menu stand (once unlocked).
  function autoOn(s, recipeId) {
    return (s.auto || []).includes(recipeId) && rk.canAutomate(s, recipeId);
  }

  function setAuto(s, recipeId, on) {
    s.auto = (s.auto || []).filter((id) => {
      return id !== recipeId;
    });
    if (on && rk.canAutomate(s, recipeId)) {
      s.auto.push(recipeId);
    }
    return autoOn(s, recipeId);
  }

  // The counter. One customer at a time waits there to order; the player
  // or the cashier claims them before taking the order, so it is never
  // taken twice.
  function queue(s, who) {
    kitchen(s).counter = { by: null, who };
  }

  // Claims the waiting customer for `by` ("player" or "cashier"). False
  // if nobody is waiting or someone is already taking the order.
  function claimCounter(s, by) {
    const c = kitchen(s).counter;
    if (!c || c.by) {
      return false;
    }
    c.by = by;
    return true;
  }

  function counterBy(s) {
    const c = kitchen(s).counter;
    return c ? c.by : null;
  }

  // The customer leaves the counter without ordering.
  function leaveCounter(s) {
    kitchen(s).counter = null;
  }

  // Takes an order. A drink already on its way with no customer (they left)
  // goes to this order; otherwise an automatic drink starts at the pass,
  // its ingredients used at once. Returns the order:
  // { id, recipe, who, name, waited, limit }.
  function takeOrder(s, recipeId, who, name, now) {
    const k = kitchen(s);
    const order = { id: k.next, limit: seatedPatience(s), name, recipe: recipeId, waited: 0, who };
    k.next += 1;
    if (k.counter && k.counter.who === who) {
      k.counter = null;
    }
    k.orders.push(order);
    reassign(k);
    if (claimed(k, order.id) || !autoOn(s, recipeId)) {
      return order;
    }
    rk.useIngredients(s, recipeId);
    const K = kitchenOf();
    k.pass.push(K.autoItem(order, recipeId, now));
    K.tick(s, now);
    return order;
  }

  // Customers who leave (out of patience, or the café closed). Their
  // drinks stay where they are, for whoever orders the same next.
  function dropOrder(s, orderId) {
    const k = kitchen(s);
    k.orders = k.orders.filter((o) => {
      return o.id !== orderId;
    });
    holders(k).forEach((it) => {
      if (it.order === orderId) {
        it.order = null;
      }
    });
    reassign(k);
    rk.walkOut(s);
  }

  // Waiting time passes for every open order. Customers out of patience
  // leave; returns their orders.
  function tickOrders(s, ms) {
    const k = kitchen(s);
    const gone = k.orders.filter((o) => {
      o.waited += ms;
      return o.waited >= o.limit;
    });
    gone.forEach((o) => {
      dropOrder(s, o.id);
    });
    return gone;
  }

  // Whatever runs by itself in the kitchen (the stove's timers, automatic
  // items waiting for their turn) moves on to `now`; returns what is on the
  // stove or fryer, if anything. Every read of the kitchen's timers runs
  // this first (see the kitchens' `tick`).
  function stoveNow(s, now) {
    kitchenOf().tick(s, now);
    return kitchen(s).stove || null;
  }

  // A ready, unclaimed cup at the pass that suits this order: its own cup
  // first, else any cup of the same drink. The player serves these
  // straight from the seat, so nobody has to walk to the pass.
  function passCupFor(s, orderId, now) {
    const order = orderById(s, orderId);
    if (!order) {
      return null;
    }
    const ready = kitchen(s).pass.filter((p) => {
      return now >= p.readyAt && !p.claim && p.recipe === order.recipe;
    });
    return ready.find((p) => {
      return p.order === orderId;
    }) || ready[0] || null;
  }

  // The pantry: pick ingredients for an order. `picked` are ingredient ids;
  // they must make a recipe someone is waiting for. Results: ok, or
  // reason "hands" (already holding ingredients), "match" (no open order
  // for that), "busy" (every such order is already being made) or "stock".
  function gather(s, picked) {
    const k = kitchen(s);
    if (k.prep) {
      return { ok: false, reason: "hands" };
    }
    // Ingredients several recipes share go to the first of them with an
    // order nothing is being made for yet.
    const all = rk.findRecipes(picked);
    const asked = all.filter((r) => {
      return k.orders.some((o) => {
        return o.recipe === r;
      });
    });
    if (!asked.length) {
      return { ok: false, reason: "match", recipe: all[0] || null };
    }
    const id = asked.find((r) => {
      return unclaimed(k, r);
    }) || asked[0];
    const order = unclaimed(k, id);
    if (!order) {
      return { ok: false, reason: "busy", recipe: id };
    }
    if (!rk.hasIngredients(s, id)) {
      return { ok: false, reason: "stock", recipe: id };
    }
    rk.useIngredients(s, id);
    const done = ["gather"];
    // A chef grinds whatever is gathered (tea only: donuts are mixed).
    const chef = rk.uses(id, "grind") && rk.perk(s, "grinds", false);
    if (chef) {
      done.push("grind");
    }
    k.prep = { done, order: order.id, recipe: id };
    return { chef, ok: true, order, recipe: id };
  }

  // Puts the ingredients back (only while untouched) or bins them, and/or
  // bins the cup. `what` is "prep" or "cup". Returns { returned }.
  function discard(s, what) {
    const k = kitchen(s);
    if (what === "cup") {
      k.cup = null;
      reassign(k);
      return { returned: false };
    }
    const prep = k.prep;
    k.prep = null;
    const returned = Boolean(prep) && prep.done.length === 1;
    if (returned) {
      D().recipes[prep.recipe].ings.forEach((i) => {
        s.inventory[i] += 1;
      });
    }
    reassign(k);
    return { returned };
  }

  function drinkName(recipeId) {
    return D().recipes[recipeId].name;
  }

  function secs(ms) {
    return Math.max(1, Math.ceil(ms / 1000)) + "s";
  }

  // With ingredients in hand the pantry takes them back (or bins them).
  // Otherwise it gathers for the next order; a cup in hand can be binned
  // from the same panel, or here when there is nothing to gather.
  function pantryAction(s) {
    const k = kitchen(s);
    if (k.prep) {
      const back = k.prep.done.length === 1 ? "Put the ingredients back" : "Bin the ground ingredients";
      return { act: "discard", label: k.cup ? "Put back or bin" : back };
    }
    if (unstarted(s).length) {
      return { act: "gather", label: "Gather ingredients" };
    }
    if (k.cup) {
      return { act: "discard", label: `Bin the ${drinkName(k.cup.recipe)}` };
    }
    const msg = k.orders.length ? "Every order is already being made." :
      "No orders yet. Take an order at the counter first.";
    return { act: "none", label: "Pantry", msg };
  }

  // What Q does at a station right now, as the district's kitchen sees it:
  // { act, label, msg?, hold?, busy? }. `act` "none" comes with `msg`
  // saying why.
  function stationAction(s, station, now) {
    return kitchenOf().action(s, station, now);
  }

  // Does the station's job. Gathering and discarding need the player's
  // choice: see gather() and discard(). Returns the action done.
  function useStation(s, station, now, rng) {
    kitchen(s);
    const a = stationAction(s, station, now);
    kitchenOf().use(s, a, now, rng);
    return a;
  }

  // The chef ------------------------------------------------------------
  // The chef walks the stations by himself. chefNext() says what he should
  // do next ({ act, station }, or null with nothing to do); the scene walks
  // him there, takes his time, then calls chefDo(), which checks the job is
  // still there (the player may have done it meanwhile) before doing it.
  // He starts the oldest order nothing is being made for, and he finishes
  // any pot on the stove that is ready, whoever put it on.

  function cookable(s) {
    return unstarted(s).filter((o) => {
      return rk.hasIngredients(s, o.recipe);
    });
  }

  function chefNext(s, now) {
    if (!rk.hired(s, "chef")) {
      return null;
    }
    return kitchenOf().chefNext(s, now);
  }

  // Does the chef's job `act` if it is still the one to do. Returns
  // { ok, act, recipe, order } (order id) or { ok: false }.
  function chefDo(s, act, now, rng) {
    kitchen(s);
    const want = chefNext(s, now);
    if (!want || want.act !== act || act === "wait" || act === "empty") {
      return { ok: false };
    }
    return kitchenOf().chefDo(s, want, now, rng);
  }

  // How long a worker is held at a station for `act` beyond their own
  // delay (grinding, mixing, finishing, a counter step).
  function holdMs(s, act, by) {
    kitchen(s);
    return kitchenOf().holdMs(s, act, by);
  }

  // True when the chef's step for `act` is instant (his station time is
  // 0): he skips his usual pause there too.
  function instant(s, act) {
    return kitchenOf().instant(s, act);
  }

  // True for something the kitchen still has to finish before it can be
  // served (a donut not yet glazed, dipped or filled).
  function unfinished(s, item) {
    return kitchenOf().unfinished(item);
  }

  // The waitress ---------------------------------------------------------
  // She claims a ready cup at the pass (claimCup), walks over and picks it
  // up (collect), carries it to the table and serves it (serveOrder with
  // hand "tray"). A cup whose customer has gone goes back on the pass
  // (trayBack), for the next customer who orders the same.

  // The oldest ready, unclaimed cup at the pass for a customer whose order
  // id is in `ids` (all customers when omitted). Marks it hers; null when
  // there is none or she is already carrying one.
  function claimCup(s, now, ids) {
    const k = kitchen(s);
    if (!rk.hired(s, "waitress") || k.tray || k.pass.some((p) => {
      return p.claim;
    })) {
      return null;
    }
    const p = k.pass.find((it) => {
      return now >= it.readyAt && !it.claim && it.order !== null && (!ids || ids.includes(it.order));
    });
    if (p) {
      p.claim = "waitress";
    }
    return p || null;
  }

  // At the pass: her claimed cup goes on her tray. Returns the tray.
  function collect(s) {
    const k = kitchen(s);
    const p = k.pass.find((it) => {
      return it.claim;
    });
    if (!p) {
      return null;
    }
    k.pass = k.pass.filter((it) => {
      return it !== p;
    });
    k.tray = { auto: p.auto !== false, order: p.order, recipe: p.recipe };
    reassign(k);
    return k.tray;
  }

  // The waitress may drop what she picks up at the pass (her `drop` perk):
  // it is gone, and the order is made again for free (only the counter
  // portions are used again). Returns { order, recipe } of what she
  // dropped, or null when she holds on to it.
  function fumble(s, rng) {
    const k = kitchen(s);
    const chance = rk.perk(s, "drop", 0);
    const p = k.pass.find((it) => {
      return it.claim;
    });
    if (!p || !chance || (rng || Math.random)() >= chance) {
      return null;
    }
    k.pass = k.pass.filter((it) => {
      return it !== p;
    });
    const o = p.order === null ? null : orderById(s, p.order);
    if (o) {
      o.remake = true;
      // An automatic item is made again at once where the kitchen
      // queues them (`remake`).
      const again = autoOn(s, o.recipe) ? kitchenOf().remake(o) : null;
      if (again) {
        k.pass.push(again);
      }
    }
    reassign(k);
    return { order: p.order, recipe: p.recipe };
  }

  // Lets go of her claim (or puts the tray back on the pass).
  function trayBack(s) {
    const k = kitchen(s);
    k.pass.forEach((p) => {
      delete p.claim;
    });
    if (k.tray) {
      k.pass.push({ auto: k.tray.auto, order: k.tray.order, readyAt: 0, recipe: k.tray.recipe });
      k.tray = null;
    }
    reassign(k);
  }

  // Serves the cup in hand to a seated customer. Any customer who ordered
  // the same drink takes it. Results: reason "gone", "empty" (no cup) or
  // "wrong" (with `has`, the cup's recipe); or ok with the rk.settle()
  // outcome, the `order` and the cup's `score` and `auto`.
  // `hand` is whose cup: "cup" (the player's, the default), "tray" (the
  // waitress's) or "pass" (a ready cup on the pass, see passCupFor; needs
  // `now`).
  function serveOrder(s, orderId, rng, hand, now) {
    const k = kitchen(s);
    const from = hand || "cup";
    const order = orderById(s, orderId);
    if (!order) {
      return { ok: false, reason: "gone" };
    }
    const held = from === "pass" ? passCupFor(s, orderId, now) : k[from];
    if (!held) {
      return { ok: false, order, reason: "empty" };
    }
    if (held.recipe !== order.recipe) {
      return { has: held.recipe, ok: false, order, reason: "wrong" };
    }
    // Something the kitchen hasn't finished (a donut still to be glazed,
    // dipped or filled) can't go out yet.
    if (kitchenOf().unfinished(held)) {
      return { ok: false, order, reason: "unfinished" };
    }
    const cup = from === "pass" ? { auto: held.auto !== false, order: held.order, recipe: held.recipe } : held;
    if (from === "pass") {
      k.pass = k.pass.filter((it) => {
        return it !== held;
      });
    } else {
      k[from] = null;
    }
    // Whatever was being made for this customer now goes to the one the
    // cup was meant for.
    holders(k).forEach((it) => {
      if (it.order === order.id) {
        it.order = cup.order === order.id ? null : cup.order;
      }
    });
    k.orders = k.orders.filter((o) => {
      return o !== order;
    });
    reassign(k);
    const score = satisfaction(order, cup.auto ? D().automate.score : cupScore(order));
    const out = rk.settle(s, order.recipe, { auto: cup.auto, score, taken: true }, rng);
    return Object.assign({ auto: cup.auto, ok: true, order, score }, out);
  }

  // Closing up with orders still open: everyone waiting leaves unhappy and
  // the kitchen is cleared. Returns how many left.
  function closeKitchen(s) {
    const k = kitchen(s);
    const left = k.orders.length;
    k.orders.slice().forEach((o) => {
      dropOrder(s, o.id);
    });
    s.kitchen = newKitchen();
    return left;
  }

  // True while orders are open or a drink is on its way.
  function kitchenBusy(s) {
    const k = kitchen(s);
    return k.orders.length > 0 || holders(k).length > 0;
  }

  function where(k, orderId) {
    const place = ["cup", "tray", "stove", "prep", "chef", "chefCup"].find((p) => {
      return k[p] && k[p].order === orderId;
    });
    if (place) {
      return { item: k[place], place };
    }
    const p = k.pass.find((it) => {
      return it.order === orderId;
    });
    if (p) {
      return { item: p, place: "pass" };
    }
    const b = (k.bake || []).find((it) => {
      return it.order === orderId;
    });
    return b ? { item: b, place: "bake" } : null;
  }

  // An order's ticket: its steps, each { id, label, done }, ending with
  // serving it. An automatic drink has one step: the shop makes it.
  function ticket(s, orderId, now) {
    const k = kitchen(s);
    stoveNow(s, now);
    const order = orderById(s, orderId);
    const at = where(k, orderId);
    const carried = at && at.place === "tray";
    const serve = { done: false, id: "serve", label: carried ? "Serve (on its way)" : "Serve" };
    // A donut in hand may still need its finish: it carries its own steps.
    const out = at && ["pass", "cup", "tray"].includes(at.place) && !(at.place === "cup" && at.item.done);
    if (out && at.item.auto !== false) {
      const ready = at.place !== "pass" || now >= at.item.readyAt;
      const auto = { done: ready, id: "auto", label: "Made by the shop" };
      if (!ready && at.item.pending) {
        auto.warn = kitchenOf().warnFor(s, orderId, now);
      }
      return [auto, serve];
    }
    const all = flow(order.recipe);
    let done = [];
    if (at) {
      done = out ? all.map((st) => {
        return st.id;
      }) : at.item.done;
    }
    const steps = all.map((st) => {
      return { done: done.includes(st.id), id: st.id, label: st.label };
    }).concat([serve]);
    // A step held up by an empty station says what it needs.
    const warn = kitchenOf().warnFor(s, orderId, now);
    const first = steps.find((st) => {
      return !st.done;
    });
    if (warn && first) {
      first.warn = warn;
    }
    return steps;
  }

  // What the player should do next, for the on-screen guidance:
  // { station, text, order? }. `station` is "seat" (serve `order`), one of
  // the kitchen's stations, or null (nothing to do but wait). The same
  // order of business in every district; the kitchen's `guide` fills in
  // its own steps and station names:
  // - `before`: anything before the cup in hand (an armful to put down,
  //   a donut still to finish),
  // - `binAt`: where an unwanted cup goes ({ station, words }),
  // - `early` and `late`: its own urgent jobs, before and after serving
  //   from the pass (a pot to pour, an oven to empty),
  // - `prep`: the next step for what the player is making,
  // - `nextOrder`: the order to start next, and `start`: where and how,
  // - `cooking`: what is cooking by itself, while nothing else is to do.
  function nextStep(s, now) {
    const K = kitchenOf();
    const g = K.guide;
    const k = kitchen(s);
    K.tick(s, now);
    const first = g.before(s, now);
    if (first) {
      return first;
    }
    if (k.cup) {
      const o = k.cup.order === null ? null : orderById(s, k.cup.order);
      const name = drinkName(k.cup.recipe);
      return o ? { order: o.id, station: "seat", text: `Serve the ${name} to ${o.name}` } :
        { station: g.binAt.station, text: `Nobody is waiting for this ${name}. Bin it at ${g.binAt.words}, or keep it for the next order.` };
    }
    const chef = rk.hired(s, "chef");
    const early = g.early(s, now, chef);
    if (early) {
      return early;
    }
    const waiting = rk.hired(s, "waitress") ? null : k.orders.find((o) => {
      return passCupFor(s, o.id, now);
    });
    if (waiting) {
      return { order: waiting.id, station: "seat", text: `Serve the ${drinkName(waiting.recipe)} from the pass to ${waiting.name}` };
    }
    const late = g.late(s, now, chef);
    if (late) {
      return late;
    }
    if (k.prep) {
      return g.prep(s, k.prep, now);
    }
    const making = k.chef || k.chefCup;
    if (making) {
      return { station: null, text: `Your chef is making ${making.order === null ? "a" : "the"} ${drinkName(making.recipe)}` };
    }
    const todo = g.nextOrder(s);
    if (todo && chef) {
      return { station: null, text: `Your chef will make ${todo.name}'s ${drinkName(todo.recipe)} next` };
    }
    if (todo) {
      const start = g.start(todo, drinkName(todo.recipe));
      return { order: todo.id, station: start.station, text: start.text };
    }
    const cooking = g.cooking(s, now);
    if (cooking) {
      return { station: null, text: cooking };
    }
    if (k.pass.length) {
      return { station: null, text: `The ${drinkName(k.pass[0].recipe)} is on its way to the pass` };
    }
    return { station: null, text: "" };
  }

  // The kitchen seam -----------------------------------------------------
  // Each district's kitchen (tearules.js, donutrules.js, sandwichrules.js,
  // pizzarules.js, finerules.js) registers itself with addKitchen under its
  // AA.data `kitchenKind`, and every kitchen rule above hands its station
  // work to the kitchen of the shop's data. `make(rk)` is given every rule
  // and shared helper (see rules.js) and returns the kitchen:
  // - `flow(r, recipeId)`, `action(s, station, now)`, `use(s, a, now, rng)`,
  //   `chefNext(s, now)`, `chefDo(s, want, now, rng)` and
  //   `holdMs(s, act, by)`: the stations, as above;
  // - `guide`: its parts of the guidance (nextStep);
  // - and, where it differs from `base` below: `autoItem`, `remake`,
  //   `tick`, `warnFor`, `canOpen`, `canServe`, `instant`, `unfinished`;
  // - `rules`: its own rules, published (wrapped like every rule) as
  //   AA.rules.kitchens[kind]. `aliases` names any of them that also keep
  //   an older name on AA.rules ({ oldName: ruleName }).

  const kitchens = {};

  const base = {
    // An automatic item, ready at the pass `automate.readyMs` after the
    // order.
    autoItem: (order, recipeId, now) => {
      return { order: order.id, readyAt: now + D().automate.readyMs, recipe: recipeId };
    },
    canOpen: () => {
      return true;
    },
    canServe: () => {
      return true;
    },
    instant: () => {
      return false;
    },
    // What goes back on the pass when an automatic item is dropped: nothing
    // unless the kitchen queues its automatic items.
    remake: () => {
      return null;
    },
    rules: {},
    tick: () => {
      return null;
    },
    unfinished: () => {
      return false;
    },
    warnFor: () => {
      return null;
    }
  };

  const baseGuide = {
    before: () => {
      return null;
    },
    cooking: () => {
      return null;
    },
    early: () => {
      return null;
    },
    late: () => {
      return null;
    },
    nextOrder: (s) => {
      return unstarted(s)[0];
    }
  };

  // The kitchen of the shop a rule is working on.
  function kitchenOf() {
    return kitchens[D().kitchenKind];
  }

  function addKitchen(kind, make, aliases) {
    const k = Object.assign({}, base, make(rk));
    k.guide = Object.assign({}, baseGuide, k.guide);
    kitchens[kind] = k;
    const own = {};
    Object.keys(k.rules).forEach((name) => {
      own[name] = AA.rules.wrap(k.rules[name]);
    });
    AA.rules.kitchens[kind] = own;
    Object.keys(aliases || {}).forEach((old) => {
      AA.rules[old] = own[aliases[old]];
    });
    return own;
  }

  AA.rules.kitchens = {};
  publish({
    autoOn, canChat, chatBonus, chatWith, chefDo, chefNext, claimCounter, claimCup, closeKitchen, collect, counterBy,
    cupScore, discard, flow, fumble, gather, holdMs, instant, kitchen, kitchenBusy, leaveCounter, newKitchen, nextStep,
    orderById, orderable, passCupFor, queue, reserved, satisfaction, seatedPatience, serveOrder, setAuto, stationAction,
    stoveNow, takeOrder, ticket, tickOrders, trayBack, unfinished, unstarted, useStation
  });
  share({
    best, claimed, cookMs, cookable, drinkName, gen, holders, kitchenOf, nextOf, pantryAction, reassign, secs,
    stationTime, toolAt
  });
  AA.rules.addKitchen = addKitchen;
})();
