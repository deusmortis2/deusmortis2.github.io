// The donut kitchen in Sugarloop Lane (Level 2): the rules only, so node
// tests can load it (donut.test.mjs). A kitchen plug-in like the others
// (see servicerules.js "The kitchen seam"); the room is in donutshop.js.
// The donut shop runs the same orders, counter, pass, staff and serving as
// the tea shop, through four stations along the back wall, right to left:
// the shelf (gather: the shared pantry), the mixing bench (mix and deposit:
// the player waits there, like grinding), the fryer (runs by itself, like
// the stove; the fried donut is lifted out by hand) and the finishing bench
// (glaze, dip, dust or fill: timed again). The fryer uses `k.stove` (phase
// "frying", then "fried"). A lifted donut is `k.cup` for the player, or
// `k.chefCup` for the chef, until it is finished: its `done` list says how
// far it has come, and it can only be served once "finish" is on it. With
// a waitress hired, the player's finished donut goes straight to the pass.
(function () {
  const AA = (window.AA = window.AA || {});

  AA.rules.addKitchen("donut", (h) => {
    const {
      D, best, cookMs, cookable, drinkName, hired, kitchen, nextOf, orderById, owns, pantryAction, secs, stationTime,
      stoveNow, useIngredients
    } = h;

    function flow(r) {
      return [
        { id: "gather", label: "Gather ingredients", station: "shelf" },
        { id: "mix", label: "Mix and deposit", station: "mix" },
        { id: "fry", label: "Fry", station: "fry" },
        { id: "finish", label: r.finish, station: "finish" }
      ];
    }

    function mixMs(s, by) {
      return cookMs(s, D().kitchen.mixMs[best(s, D().jobs.mix.tools)] * stationTime(s, "mix", by), by);
    }

    function fryMs(s, by) {
      return cookMs(s, D().kitchen.fryMs[best(s, D().jobs.fry.tools)] * stationTime(s, "fry", by), by);
    }

    function finishMs(s, recipeId, by) {
      const ms = D().kitchen.finishMs * (D().recipes[recipeId].finishSteps || 1);
      return cookMs(s, ms * stationTime(s, "finish", by), by);
    }

    // How long a worker is held at a station for `act` beyond their own
    // delay: mixing by the tool, finishing by the recipe.
    function holdMs(s, act, by) {
      const k = kitchen(s);
      if (act === "mix") {
        return mixMs(s, by);
      }
      const item = by === "chef" ? k.chefCup : k.cup;
      return act === "finish" && item ? finishMs(s, item.recipe, by) : 0;
    }

    // What stands on each bench: the best depositor beside the mixer (the
    // Type F replaces both), the best fryer, and the glazing screen with
    // whatever else has been bought for finishing.
    function display(s) {
      const mix = owns(s, "belshawF") ? ["belshawF"] :
        ["hobart", best(s, ["belshawK", "sephra", "vevor"])];
      const finish = ["adcraft", "channelRack", "linder"].filter((id) => {
        return owns(s, id);
      });
      return { finish, fry: [best(s, D().jobs.fry.tools)], mix };
    }

    function unfinished(item) {
      return Boolean(item) && Array.isArray(item.done) && !item.done.includes("finish");
    }

    // The fryer runs out by itself.
    function tick(s, now) {
      const st = kitchen(s).stove;
      if (st && st.phase === "frying" && now >= st.until) {
        st.phase = "fried";
        st.done.push("fry");
      }
    }

    function shelfAction(s) {
      const a = pantryAction(s);
      const k = kitchen(s);
      if (a.act === "discard" && k.prep && !k.cup) {
        a.label = k.prep.done.length === 1 ? "Put the ingredients back" : "Bin the batter";
      }
      if (a.act === "none") {
        a.label = "Shelf";
      }
      return a;
    }

    function mixAction(s) {
      const prep = kitchen(s).prep;
      if (!prep) {
        return { act: "none", label: "Mixing bench", msg: "Gather ingredients at the shelf first." };
      }
      if (nextOf(prep).id === "mix") {
        return { act: "mix", busy: "Mixing...", hold: mixMs(s), label: `Mix and deposit the ${drinkName(prep.recipe)}` };
      }
      return { act: "none", label: "Mixing bench", msg: "Already mixed. Take it to the fryer." };
    }

    function fryAction(s, now) {
      const k = kitchen(s);
      const st = stoveNow(s, now);
      if (st && st.phase === "fried") {
        const name = drinkName(st.recipe);
        return k.cup ?
          { act: "none", label: `${name} is fried`, msg: "Your hands are full. Finish and serve your donut first, or bin it at the shelf." } :
          { act: "lift", label: `Lift out the ${name}` };
      }
      if (st) {
        return { act: "wait", label: `${drinkName(st.recipe)}: frying (${secs(st.until - now)})`, msg: "Nearly there. Do something else meanwhile." };
      }
      if (!k.prep) {
        return { act: "none", label: "Fryer", msg: "Gather ingredients at the shelf first." };
      }
      if (nextOf(k.prep).id === "mix") {
        return { act: "none", label: "Fryer", msg: "Mix and deposit the batter at the mixing bench first." };
      }
      return { act: "fry", label: `Fry the ${drinkName(k.prep.recipe)}` };
    }

    function finishAction(s) {
      const cup = kitchen(s).cup;
      if (unfinished(cup)) {
        const r = D().recipes[cup.recipe];
        const label = hired(s, "waitress") ? `${r.finish}: ${r.name} for the waitress` : `${r.finish}: ${r.name}`;
        return { act: "finish", busy: "Finishing...", hold: finishMs(s, cup.recipe), label };
      }
      if (cup) {
        return { act: "none", label: "Finishing bench", msg: "That one's finished. Serve it to the customer." };
      }
      return { act: "none", label: "Finishing bench", msg: "Fry a donut first, then lift it out and finish it here." };
    }

    function action(s, station, now) {
      if (station === "shelf") {
        return shelfAction(s);
      }
      if (station === "mix") {
        return mixAction(s);
      }
      if (station === "fry") {
        return fryAction(s, now);
      }
      return finishAction(s);
    }

    function toFryer(s, item, now, by) {
      kitchen(s).stove = Object.assign({}, item, { by, done: item.done.slice(), phase: "frying", until: now + fryMs(s, by) });
    }

    // Ends a donut's finish: it goes to the pass when `by` is the chef, or
    // the player has a waitress to carry it; else it stays in hand.
    function finishOff(s, item, now, by) {
      const k = kitchen(s);
      item.done.push("finish");
      if (by === "player" && !hired(s, "waitress")) {
        k.cup = { auto: false, done: item.done, order: item.order, recipe: item.recipe };
        return "cup";
      }
      k.pass.push({ auto: false, order: item.order, readyAt: now, recipe: item.recipe });
      if (by === "player") {
        k.cup = null;
      }
      return "pass";
    }

    function use(s, a, now) {
      const k = kitchen(s);
      if (a.act === "mix") {
        k.prep.done.push("mix");
      }
      if (a.act === "fry") {
        toFryer(s, k.prep, now, "player");
        k.prep = null;
      }
      if (a.act === "lift") {
        const st = k.stove;
        k.stove = null;
        k.cup = { auto: false, done: st.done, order: st.order, recipe: st.recipe };
      }
      if (a.act === "finish") {
        finishOff(s, k.cup, now, "player");
      }
    }

    // The chef: finish what he holds, lift out anything fried, mix and fry
    // what he gathered, else gather the oldest order nothing is made for.
    function chefNext(s, now) {
      const k = kitchen(s);
      const st = stoveNow(s, now);
      if (k.chefCup) {
        return { act: "finish", station: "finish" };
      }
      if (st && st.phase === "fried") {
        return { act: "lift", station: "fry" };
      }
      if (k.chef) {
        if (nextOf(k.chef).id === "mix") {
          return { act: "mix", station: "mix" };
        }
        return { act: st ? "wait" : "fry", station: "fry" };
      }
      const todo = cookable(s)[0];
      if (todo) {
        return { act: "gather", order: todo.id, station: "shelf" };
      }
      return st && st.by === "chef" ? { act: "wait", station: "fry" } : null;
    }

    function chefDo(s, want, now) {
      const k = kitchen(s);
      const act = want.act;
      if (act === "gather") {
        const o = orderById(s, want.order);
        useIngredients(s, o.recipe);
        k.chef = { by: "chef", done: ["gather"], order: o.id, recipe: o.recipe };
        return { act, ok: true, order: o.id, recipe: o.recipe };
      }
      if (act === "mix") {
        k.chef.done.push("mix");
        return { act, ok: true, order: k.chef.order, recipe: k.chef.recipe };
      }
      if (act === "fry") {
        const item = k.chef;
        toFryer(s, item, now, "chef");
        k.chef = null;
        return { act, ok: true, order: item.order, recipe: item.recipe };
      }
      if (act === "lift") {
        const st = k.stove;
        k.stove = null;
        k.chefCup = { by: "chef", done: st.done, order: st.order, recipe: st.recipe };
        return { act, ok: true, order: st.order, recipe: st.recipe };
      }
      const item = k.chefCup;
      k.chefCup = null;
      finishOff(s, item, now, "chef");
      return { act, ok: true, order: item.order, recipe: item.recipe };
    }

    const guide = {
      // A donut in hand is finished before it is served.
      before: (s) => {
        const cup = kitchen(s).cup;
        if (!unfinished(cup)) {
          return null;
        }
        return { station: "finish", text: `${D().recipes[cup.recipe].finish} the ${drinkName(cup.recipe)} at the finishing bench` };
      },
      binAt: { station: "shelf", words: "the shelf" },
      cooking: (s) => {
        const st = kitchen(s).stove;
        return st ? `The ${drinkName(st.recipe)} is in the fryer` : null;
      },
      early: (s, now, chef) => {
        const st = kitchen(s).stove;
        if (st && st.phase === "fried" && !chef) {
          return { station: "fry", text: `Lift the ${drinkName(st.recipe)} out of the fryer` };
        }
        return null;
      },
      prep: (s, item) => {
        if (nextOf(item).id === "mix") {
          return { station: "mix", text: `Mix and deposit the ${drinkName(item.recipe)} at the mixing bench` };
        }
        if (kitchen(s).stove) {
          return { station: null, text: "Wait for the fryer to free up" };
        }
        return { station: "fry", text: `Fry the ${drinkName(item.recipe)} at the fryer` };
      },
      start: (todo, name) => {
        return { station: "shelf", text: `Gather ingredients for ${todo.name}'s ${name}` };
      }
    };

    return {
      action, chefDo, chefNext, flow, guide, holdMs, rules: { display, finishMs, fryMs, mixMs }, tick, unfinished, use
    };
  }, { donutDisplay: "display", finishMs: "finishMs", fryMs: "fryMs", mixMs: "mixMs" });
})();
