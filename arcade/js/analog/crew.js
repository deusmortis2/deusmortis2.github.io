// Hired staff at work during service. Each one runs a little loop while the
// café is open, walking the room with their own pace (AA.data.staff, each
// candidate's `work`):
// - the waitress takes ready cups from the pass to the seated customers,
// - the cashier steps up to the till and takes the waiting customer's order,
// - the chef walks the pantry, the grinding table and the stove (in the
//   donut shop: the shelf, mixing bench, fryer and finishing bench; in the
//   sandwich shop: the cutting board, meat trays, cheese tray and veg case,
//   waiting at any that has run out until the player restocks it; in the
//   pizza shop: the menu card, dough case, tubs, topping bins and oven,
//   waiting at a bin that is out of stock). The shop's layout may name his
//   steps and what he carries (AA.shop.hooks: `doing`, `chefHolds`).
// AA.rules decides every job and its claims (claimCup, claimCounter,
// chefNext/chefDo), so a cup or an order is never handled twice; this file
// only walks people about and waits.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const R = () => {
    return AA.rules;
  };

  function now() {
    return performance.now();
  }

  function kit() {
    return R().kitchen(AA.state);
  }

  function drink(recipeId) {
    return AA.data.recipes[recipeId].name;
  }

  function idle() {
    return ui().wait(AA.data.staff.idleMs);
  }

  // Waits `ms` of unpaused time: staff stop work while a dialogue or panel
  // is open, just as the customers' patience does.
  function work(ms) {
    return ui().scoped((resolve) => {
      let left = ms;
      const t = setInterval(() => {
        if (!AA.world.paused()) {
          left -= 100;
        }
        if (left <= 0) {
          clearInterval(t);
          resolve();
        }
      }, 100);
      return () => {
        clearInterval(t);
      };
    });
  }

  function at(el, x, y) {
    return AA.world.dist(parseFloat(el.style.left), parseFloat(el.style.top), x, y) < 1;
  }

  function walk(el, x, y, w) {
    if (at(el, x, y)) {
      return Promise.resolve();
    }
    return AA.people.walkPath(el, [[x, y]], w.speed);
  }

  function home(el, roleId, w) {
    const post = AA.data.staff.roles[roleId].post;
    return walk(el, post.x, post.y, w);
  }

  // A small sign over a worker's head while they work ("Grinding...").
  function busy(el, text) {
    const p = AA.world.spot(el);
    return ui().prop(text, "kitsign working-sign", { left: p.x + "%", top: p.top - 3 + "%" });
  }

  function stand() {
    return null;
  }

  // A worker in uniform takes a working pose while busy (people.dress):
  // facing `dir`, or the way they already face. Returns a function that
  // stands them back up.
  function pose(el, dir) {
    const id = el.dataset.who;
    if (!/-staff$/.test(id || "")) {
      return stand;
    }
    el.setAttribute("src", `img/analog/walk/${id}-act-${dir || el.dataset.facing || "s"}.png`);
    return () => {
      ui().stride(el, ui().gait(id), false, 0);
    };
  }

  // Something carried (a cup, ingredients) that follows the worker about.
  function carry(el, icon, d) {
    const held = ui().prop(icon, "held", {});
    function follow() {
      if (!held.isConnected || d.over) {
        held.remove();
        return;
      }
      const p = AA.world.spot(el);
      held.style.left = p.x + "%";
      held.style.top = p.top + "%";
      requestAnimationFrame(follow);
    }
    follow();
    return () => {
      held.remove();
    };
  }

  function name(roleId) {
    return AA.people.find(AA.state.staff[roleId]).name;
  }

  // The waitress -----------------------------------------------------------

  // Order ids of customers already sitting down, so she never brings a cup
  // to an empty chair.
  function seatedIds(d) {
    return Array.from(d.seated.values()).filter((e) => {
      return Boolean(e.thing);
    }).map((e) => {
      return e.order.id;
    });
  }

  // Carries the cup on her tray to whoever it is for now (the player may
  // have served that customer meanwhile, so it can change on the way).
  async function deliver(d, el, w) {
    for (let tries = 0; tries < 4; tries += 1) {
      const tray = kit().tray;
      const entry = tray && tray.order !== null ? d.seated.get(tray.order) : null;
      if (!entry) {
        return;
      }
      // One leg at a time: the target may change while she walks.
      // eslint-disable-next-line no-await-in-loop
      await walk(el, entry.seat.aisle[0], entry.seat.aisle[1], w);
      const still = kit().tray;
      if (still && still.order === entry.order.id && d.seated.has(entry.order.id)) {
        const up = pose(el);
        try {
          // eslint-disable-next-line no-await-in-loop
          await work(w.delay);
        } finally {
          up();
        }
        if (kit().tray && kit().tray.order === entry.order.id) {
          AA.service.serveBy(d, entry, "tray");
          return;
        }
      }
    }
  }

  async function waitress(d, el, w) {
    const pass = AA.cafeSpots.pass;
    while (!d.over) {
      const cup = R().claimCup(AA.state, now(), seatedIds(d));
      if (!cup) {
        // eslint-disable-next-line no-await-in-loop
        await home(el, "waitress", w);
        // eslint-disable-next-line no-await-in-loop
        await idle();
        continue;
      }
      // eslint-disable-next-line no-await-in-loop
      await walk(el, pass.x, pass.y - 1, w);
      const up = pose(el);
      try {
        // eslint-disable-next-line no-await-in-loop
        await work(w.delay);
      } finally {
        up();
      }
      const dropped = R().fumble(AA.state);
      if (dropped) {
        ui().toast(`${name("waitress")} dropped the ${drink(dropped.recipe)}! It'll be made again, free of charge.`);
        continue;
      }
      const tray = R().collect(AA.state);
      if (!tray) {
        continue;
      }
      const drop = carry(el, AA.data.words.cup, d);
      try {
        // eslint-disable-next-line no-await-in-loop
        await deliver(d, el, w);
      } finally {
        drop();
      }
      // Nobody left to take it: back on the pass for the next order.
      if (kit().tray) {
        // eslint-disable-next-line no-await-in-loop
        await walk(el, pass.x, pass.y - 1, w);
        R().trayBack(AA.state);
      }
    }
  }

  // The cashier ------------------------------------------------------------

  async function cashier(d, el, w) {
    const till = AA.data.staff.roles.cashier.till;
    while (!d.over) {
      const c = d.counter;
      if (!c || !c.take || R().counterBy(AA.state)) {
        if (!c) {
          // eslint-disable-next-line no-await-in-loop
          await home(el, "cashier", w);
        }
        // eslint-disable-next-line no-await-in-loop
        await idle();
        continue;
      }
      // eslint-disable-next-line no-await-in-loop
      await walk(el, till.x, till.y, w);
      const sign = busy(el, "Taking the order...");
      // Facing the customer across the counter, mid-chat.
      const up = pose(el, "i");
      try {
        // eslint-disable-next-line no-await-in-loop
        await work(w.delay);
      } finally {
        sign.remove();
        up();
      }
      if (d.counter === c && c.take && R().claimCounter(AA.state, "cashier")) {
        c.take();
      }
    }
  }

  // The chef ---------------------------------------------------------------

  const doing = {
    brew: "Steeping...", cheese: "Adding cheese...", finish: "Finishing...", fry: "Into the fryer...",
    gather: "Gathering...", grind: "Grinding...", lift: "Lifting out...", meat: "Adding meat...", mix: "Mixing...",
    pour: "Pouring...", start: "Slicing bread...", stove: "On the stove...", veg: "Adding veg..."
  };
  const needWords = { board: "Needs bread", cheese: "Needs cheese", veg: "Needs veg" };
  // What the chef's sign says: the shop's own words (its layout's `doing`
  // hook: the pizza shop's), else the ones above.
  function doingWord(act) {
    const own = AA.shop.hooks().doing;
    return own ? own(act) : doing[act];
  }

  function needWord(need) {
    const it = AA.data.ingredients[need];
    return needWords[need] || (it ? `Out of ${it.name.toLowerCase()}` : "Waiting...");
  }

  function chefSpot(station) {
    const sp = AA.cafeSpots[station];
    // A step to the side of the player's spot, so both can stand there.
    return { x: sp.x + 2, y: sp.y + 0.5 };
  }

  async function chefJob(d, el, w, job) {
    const sp = chefSpot(job.station);
    await walk(el, sp.x, sp.y, w);
    if (job.act === "wait") {
      await idle();
      return;
    }
    // A sandwich station that has run out: he waits there until the
    // player restocks it.
    if (job.act === "empty") {
      const sign = busy(el, needWord(job.need));
      try {
        await idle();
      } finally {
        sign.remove();
      }
      return;
    }
    const sign = busy(el, doingWord(job.act));
    const up = pose(el);
    // An instant step (Theo's vegetables) skips his usual pause too.
    const pause = R().instant(AA.state, job.act) ? 150 : w.delay;
    try {
      // Grinding, mixing, finishing and the sandwich stations take the
      // tool's time as well.
      await work(pause + R().holdMs(AA.state, job.act, "chef"));
    } finally {
      sign.remove();
      up();
    }
    const out = R().chefDo(AA.state, job.act, now());
    // The pizza shop's c5 now and then picks the wrong cheese: a wasted
    // portion, and he picks again.
    if (out.ok && out.wrong) {
      ui().toast(`${name("chef")} grabbed the wrong cheese for the ${drink(out.recipe)}! Picking again.`);
      const oops = busy(el, "Wrong cheese!");
      try {
        await work(out.ms);
      } finally {
        oops.remove();
      }
      return;
    }
    if (out.ok && out.passed) {
      const o = out.order === null ? null : R().orderById(AA.state, out.order);
      ui().toast(`${name("chef")} made the ${drink(out.recipe)}${o ? ` for ${o.name}` : ""}. It's on the pass.`);
    }
    if (out.ok && (out.act === "pour" || out.act === "finish")) {
      const o = out.order === null ? null : R().orderById(AA.state, out.order);
      const who = o ? ` for ${o.name}` : "";
      const did = out.act === "pour" ? "poured" : "finished";
      ui().toast(`${name("chef")} ${did} the ${drink(out.recipe)}${who}. It's on the pass.`);
    }
  }

  async function chef(d, el, w) {
    let drop = null;
    let held = null;
    try {
      while (!d.over) {
        const job = R().chefNext(AA.state, now());
        // Ingredients, or (in the donut shop) a fried donut to finish: what
        // the chef carries, unless the shop says otherwise (its layout's
        // `chefHolds` hook: a sandwich is built on the counter, so he
        // carries nothing; a pizza base goes from station to station in
        // his hands).
        const own = AA.shop.hooks().chefHolds;
        const hands = own ? own(kit()) : kit().chefCup || kit().chef;
        if (drop && hands !== held) {
          drop();
          drop = null;
        }
        if (hands && !drop) {
          const icon = hands === kit().chefCup ? AA.data.words.cup :
            AA.data.ingredients[AA.data.recipes[hands.recipe].ings[0]].icon;
          drop = carry(el, icon, d);
        }
        held = hands;
        if (!job) {
          // eslint-disable-next-line no-await-in-loop
          await home(el, "chef", w);
          // eslint-disable-next-line no-await-in-loop
          await idle();
          continue;
        }
        // eslint-disable-next-line no-await-in-loop
        await chefJob(d, el, w, job);
      }
    } finally {
      if (drop) {
        drop();
      }
    }
  }

  // Starting the day -------------------------------------------------------

  const loops = { cashier, chef, waitress };

  // Sets every hired worker on stage to work for the day `d`. They stop by
  // themselves when the day is over (`d.over`) or the scene ends.
  function start(d) {
    Object.keys(loops).forEach((roleId) => {
      const el = AA.staff.on(roleId);
      if (!el || !R().staffWork(AA.state, roleId)) {
        return;
      }
      // Read afresh at each task, so a pep talk (business suit) speeds
      // them up mid-day.
      const w = {
        get delay() {
          return R().staffPace(AA.state, roleId, now()).delay;
        },
        get speed() {
          return R().staffPace(AA.state, roleId, now()).speed;
        }
      };
      loops[roleId](d, el, w).catch((err) => {
        if (!ui().ended(err)) {
          throw err;
        }
      });
    });
  }

  AA.crew = { start };
})();
