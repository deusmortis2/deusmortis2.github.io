// The tea kitchen in Steeple Steep Quarter (Level 1): the rules only, so
// node tests can load it (rules.test.mjs). A kitchen plug-in like the
// others (see servicerules.js "The kitchen seam"); the scene is cafe.js.
// Every drink walks three stations: the pantry (gather the ingredients:
// the shared pantry, servicerules.js), the grinding table (grind, bruise or
// crush: the player waits there) and the stove (boil the water, then steep
// or simmer: it runs by itself, `k.stove`, then pour). A poured cup goes to
// the player's hand (`k.cup`), or to the pass when a waitress will carry
// it.
(function () {
  const AA = (window.AA = window.AA || {});
  const grindWords = /^(Grind|Bruise|Crush)/;

  AA.rules.addKitchen("tea", (h) => {
    const {
      D, cookMs, cookable, drinkName, hired, kitchen, nextOf, orderById, owns, pantryAction, perk, secs, stoveNow,
      useIngredients, uses
    } = h;

    function brewWord(recipeId) {
      const r = D().recipes[recipeId];
      return r.brew || (r.tools.includes("stockpot") ? "Simmer" : "Steep");
    }

    // The stations a drink visits: the pantry, the grinding table for a
    // "grind" job (named after the recipe's grinding step), then the stove
    // to boil the water (a "boil" job), steep and pour.
    function flow(r, recipeId) {
      const out = [{ id: "gather", label: "Gather ingredients", station: "pantry" }];
      if (r.tools.includes("grind")) {
        const word = r.steps.find((st) => {
          return grindWords.test(st);
        });
        out.push({ id: "grind", label: word || "Grind", station: "grind" });
      }
      if (r.tools.includes("boil")) {
        out.push({ id: "boil", label: "Boil water", station: "stove" });
      }
      out.push({ id: "brew", label: brewWord(recipeId), station: "stove" });
      out.push({ id: "pour", label: "Pour", station: "stove" });
      return out;
    }

    function boilMs(s, by) {
      return cookMs(s, D().kitchen.boilMs[owns(s, "kettle") ? "kettle" : "pot"], by);
    }

    function grindMs(s, by) {
      const best = ["grinder", "smallGrinder", "mortar"].find((id) => {
        return owns(s, id);
      });
      return cookMs(s, D().kitchen.grindMs[best || "mortar"], by);
    }

    function brewMs(s, recipeId, by) {
      return cookMs(s, uses(recipeId, "stockpot") ? D().kitchen.simmerMs : D().kitchen.brewMs, by);
    }

    // What stands in the café, one id per spot. The kettle takes the pot's
    // burner, and the best grinder owned takes the mortar's place.
    function onDisplay(s) {
      const stove = owns(s, "kettle") ? "kettle" : "pot";
      const grind = ["grinder", "smallGrinder", "mortar"].find((id) => {
        return owns(s, id);
      });
      const rest = ["stockpot", "purifier", "espresso", "frenchPress", "teapot", "strainer"].filter((id) => {
        return owns(s, id);
      });
      return [stove].concat(grind ? [grind] : [], rest);
    }

    // The stove's timers run out by themselves.
    function tick(s, now) {
      const st = kitchen(s).stove;
      if (!st) {
        return;
      }
      if (st.phase === "boiling" && now >= st.until) {
        st.phase = "boiled";
        st.done.push("boil");
      }
      if (st.phase === "brewing" && now >= st.until) {
        st.phase = "ready";
        st.done.push("brew");
      }
    }

    function grindAction(s) {
      const prep = kitchen(s).prep;
      if (!prep) {
        return { act: "none", label: "Grinding table", msg: "Gather ingredients at the pantry first." };
      }
      const next = nextOf(prep);
      if (next.id === "grind") {
        return { act: "grind", label: next.label };
      }
      const msg = uses(prep.recipe, "grind") ?
        "Already ground. Take it to the stove." :
        `${drinkName(prep.recipe)} needs no grinding. Take it to the stove.`;
      return { act: "none", label: "Grinding table", msg };
    }

    function stoveAction(s, now) {
      const k = kitchen(s);
      const st = stoveNow(s, now);
      if (st) {
        const name = drinkName(st.recipe);
        if (st.phase === "ready" && hired(s, "waitress")) {
          return { act: "pour", label: `Pour the ${name} for the waitress` };
        }
        if (st.phase === "ready") {
          return k.cup ?
            { act: "none", label: `${name} is ready`, msg: "Your hands are full. Serve your cup first, or bin it at the pantry." } :
            { act: "pour", label: `Pour the ${name}` };
        }
        if (st.phase === "boiled") {
          return { act: "brew", label: `${brewWord(st.recipe)} the ${name}` };
        }
        const doing = st.phase === "boiling" ? "water boiling" : brewWord(st.recipe).toLowerCase();
        return { act: "wait", label: `${name}: ${doing} (${secs(st.until - now)})`, msg: "Nearly there. Do something else meanwhile." };
      }
      if (!k.prep) {
        return { act: "none", label: "Stove", msg: "Gather ingredients at the pantry first." };
      }
      const next = nextOf(k.prep);
      if (next.station === "grind") {
        return { act: "none", label: "Stove", msg: `${next.label} at the grinding table first.` };
      }
      if (next.id === "boil" && perk(s, "hotWater", false)) {
        return { act: "boil", label: `${brewWord(k.prep.recipe)} the ${drinkName(k.prep.recipe)}` };
      }
      return { act: next.id, label: next.id === "boil" ? "Boil water" : `${next.label} the ${drinkName(k.prep.recipe)}` };
    }

    // What Q does at a station: { act, label, msg? }. `act` is "gather",
    // "discard", "grind", "boil", "brew", "pour", "wait" or "none" (then
    // `msg` says why).
    function action(s, station, now) {
      if (station === "pantry") {
        return pantryAction(s);
      }
      if (station === "grind") {
        return grindAction(s);
      }
      return stoveAction(s, now);
    }

    // Puts ingredients on the stove: boiling the water first, unless the
    // recipe needs no boil or the chef keeps the water hot.
    function toStove(s, item, now, by) {
      const next = nextOf(item);
      const boil = next.id === "boil";
      const hot = boil && perk(s, "hotWater", false);
      const start = boil && !hot ?
        { phase: "boiling", until: now + boilMs(s, by) } :
        { phase: "brewing", until: now + brewMs(s, item.recipe, by) };
      kitchen(s).stove = Object.assign({}, item, start, { by, done: item.done.concat(hot ? ["boil"] : []) });
    }

    function brewPot(s, now, by) {
      const st = kitchen(s).stove;
      st.phase = "brewing";
      st.until = now + brewMs(s, st.recipe, by);
    }

    // Pours the finished pot. The player keeps the cup, unless a waitress
    // will take it out; the chef always leaves his on the pass.
    function pourOut(s, now, by) {
      const k = kitchen(s);
      const st = k.stove;
      k.stove = null;
      if (by === "player" && !hired(s, "waitress")) {
        k.cup = { auto: false, order: st.order, recipe: st.recipe };
        return "cup";
      }
      k.pass.push({ auto: false, order: st.order, readyAt: now, recipe: st.recipe });
      return "pass";
    }

    // Does the station's job (grind, boil, brew, pour).
    function use(s, a, now) {
      const k = kitchen(s);
      if (a.act === "grind") {
        k.prep.done.push("grind");
      }
      if (a.act === "boil" || (a.act === "brew" && !k.stove)) {
        toStove(s, k.prep, now, "player");
        k.prep = null;
      }
      if (a.act === "brew" && k.stove && k.stove.phase === "boiled") {
        brewPot(s, now, "player");
      }
      if (a.act === "pour") {
        pourOut(s, now, "player");
      }
    }

    // The chef finishes any pot on the stove that is ready, whoever put it
    // on, grinds and stoves what he gathered, else gathers the oldest order
    // nothing is being made for.
    function chefNext(s, now) {
      const k = kitchen(s);
      const st = stoveNow(s, now);
      if (st && st.phase === "ready") {
        return { act: "pour", station: "stove" };
      }
      if (st && st.phase === "boiled") {
        return { act: "brew", station: "stove" };
      }
      if (k.chef) {
        const next = nextOf(k.chef);
        if (next.station === "grind") {
          return { act: "grind", station: "grind" };
        }
        return { act: st ? "wait" : "stove", station: "stove" };
      }
      const todo = cookable(s)[0];
      if (todo) {
        return { act: "gather", order: todo.id, station: "pantry" };
      }
      return st && st.by === "chef" ? { act: "wait", station: "stove" } : null;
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
      if (act === "grind") {
        k.chef.done.push("grind");
        return { act, ok: true, order: k.chef.order, recipe: k.chef.recipe };
      }
      if (act === "stove") {
        const item = k.chef;
        toStove(s, item, now, "chef");
        k.chef = null;
        return { act, ok: true, order: item.order, recipe: item.recipe };
      }
      const st = k.stove;
      if (act === "brew") {
        brewPot(s, now, "chef");
      } else {
        pourOut(s, now, "chef");
      }
      return { act, ok: true, order: st.order, recipe: st.recipe };
    }

    // Grinding holds a worker at the table for the grinder's time.
    function holdMs(s, act, by) {
      return act === "grind" ? grindMs(s, by) : 0;
    }

    const guide = {
      binAt: { station: "pantry", words: "the pantry" },
      cooking: (s) => {
        const st = kitchen(s).stove;
        return st ? `The ${drinkName(st.recipe)} is on the stove` : null;
      },
      // The chef sees to the stove.
      early: (s, now, chef) => {
        const st = kitchen(s).stove;
        if (st && st.phase === "ready" && !chef) {
          return { station: "stove", text: `Pour the ${drinkName(st.recipe)} at the stove` };
        }
        if (st && st.phase === "boiled" && !chef) {
          return { station: "stove", text: `${brewWord(st.recipe)} the ${drinkName(st.recipe)} at the stove` };
        }
        return null;
      },
      prep: (s, item, now) => {
        const next = nextOf(item);
        if (next.station === "grind") {
          return { station: "grind", text: `${next.label} at the grinding table` };
        }
        if (kitchen(s).stove) {
          return { station: null, text: "Wait for the stove to free up" };
        }
        return { station: "stove", text: `${stoveAction(s, now).label} at the stove` };
      },
      start: (todo, name) => {
        return { station: "pantry", text: `Gather ingredients for ${todo.name}'s ${name}` };
      }
    };

    return {
      action, chefDo, chefNext, flow, guide, holdMs, rules: { boilMs, brewMs, grindMs, onDisplay }, tick, use
    };
  }, { boilMs: "boilMs", brewMs: "brewMs", grindMs: "grindMs", onDisplay: "onDisplay" });
})();
