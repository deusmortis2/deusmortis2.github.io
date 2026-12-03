// The Circuit Café robots between jobs. The chef rolls round the kitchen
// and works at the stations painted there; the waiter visits the tables,
// people's first; the host and the cashier stay at their posts, turn to
// face whoever comes near and shuffle on their wheels. aicafe.js calls
// `start()` on entering and borrows a bot with `hold()` / `release()` for
// the player's order, which always wins over idling.
(function () {
  const AA = (window.AA = window.AA || {});

  // Where each bot may roll, in stage percent (its wheels). The kitchen is
  // the floor behind the front counter, kept clear of the cashier's till.
  const kitchen = [
    [46.5, 39.3], [56, 39.3], [57, 40.5], [56.5, 43.5], [55, 45.6],
    [52, 47.2], [48.5, 47.2], [46.5, 46.3]
  ];
  // The dining floor, held back from the front counter and the entrance.
  const dining = [
    [24, 57.5], [29, 56.5], [37.5, 59.5], [45, 63.8], [59, 63.8], [66, 59.8],
    [73, 54], [78, 50], [90, 56], [91, 64], [84, 72.5], [64, 89.5],
    [37.5, 89.5], [16.5, 74.5], [10, 66], [10, 62]
  ];
  // Chef stations: where to stand and which way to face the thing used.
  const stations = [
    { face: "nw", name: "dispensers", x: 47.5, y: 40.3 },
    { face: "n", name: "arm", x: 52.5, y: 40.2 },
    { face: "ne", name: "jars", x: 55.6, y: 40.5 },
    { face: "e", name: "display", x: 55, y: 43.8 },
    { face: "s", name: "counter", x: 49.5, y: 46.5 },
    { face: "s", name: "pass", x: 53, y: 46 }
  ];
  // Waiter stops beside each table, facing it, with the seats (indices
  // into the café's seats) a visit there looks after.
  const tables = [
    { face: "w", seats: [0, 1, 2], x: 30.5, y: 62.5 },
    { face: "w", seats: [3, 4, 5, 6], x: 40.5, y: 74 },
    { face: "s", seats: [7, 8, 9, 10], x: 51, y: 72 },
    { face: "e", seats: [7, 8], x: 40.5, y: 84 },
    { face: "w", seats: [9, 10], x: 61, y: 84.5 },
    { face: "s", seats: [11, 12, 13], x: 66.5, y: 62.3 },
    { face: "w", seats: [12, 13], x: 76, y: 77 },
    { face: "e", seats: [14, 15], x: 73, y: 60 },
    { face: "n", seats: [15, 16], x: 82, y: 72 }
  ];
  // Kept between a wandering bot and the furniture (screen percent). The
  // gaps either side of the square table are narrow, so `aisles` marks
  // their middles for the path finder.
  const clearance = 0.6;
  const aisles = [[59.65, 72], [59.65, 76.5], [74.5, 65.5], [74.5, 69.3], [75.5, 72]];
  // Speeds in stage percent a second.
  const speed = { chef: 8, waiter: 12 };
  // Closer than this to the player or another bot's goal, a stop is taken.
  const elbow = 4.5;
  const ids = { cashier: "bot-cashier", chef: "bot-chef", host: "bot-host", waiter: "bot-waiter" };
  const own = { aisles, clearance, dining, kitchen, stations, tables };

  // Where the robots work in the room on stage: Circuit Slice brings its
  // own (aicafe.js `slice.bots`); the other rooms use the ones above.
  function cfg() {
    const lay = AA.scenes.aicafe && AA.scenes.aicafe.layout;
    return (lay && lay.bots) || own;
  }

  let crew = {};

  const ui = () => {
    return AA.ui;
  };

  function scene(name) {
    const lay = AA.scenes.aicafe.layout;
    const c = cfg();
    if (name === "chef") {
      return { blocks: [], clearance: 0, floor: c.kitchen };
    }
    return { blocks: lay.blocks, clearance: c.clearance, floor: c.dining, nav: c.aisles };
  }

  function gaitOf(name) {
    return ui().gait(ids[name]);
  }

  // A bot standing at (x, y), facing `dir`, with the eight-way frames.
  function spawn(name, x, y, h, dir) {
    const el = ui().actor(`walk/${ids[name]}-s-0.png`, { h, x, y });
    el.dataset.who = ids[name];
    el.dataset.eight = "1";
    el.dataset.facing = dir;
    ui().stride(el, gaitOf(name), false, 0);
    return el;
  }

  function at(el) {
    return [parseFloat(el.style.left), parseFloat(el.style.top)];
  }

  // Turns a standing bot to a compass direction, or towards (x, y).
  function turn(el, dir) {
    const name = Object.keys(ids).find((k) => {
      return ids[k] === el.dataset.who;
    });
    el.dataset.facing = dir;
    ui().stride(el, gaitOf(name), false, 0);
  }

  function look(el, x, y) {
    const [fx, fy] = at(el);
    if (AA.world.dist(fx, fy, x, y) < 0.5) {
      return;
    }
    turn(el, toward(el, x, y));
  }

  // The compass direction from a bot to (x, y).
  function toward(el, x, y) {
    const [fx, fy] = at(el);
    const turn8 = Math.atan2((y - fy) * AA.nav.aspect, x - fx) / (Math.PI / 4);
    return ["e", "se", "s", "sw", "w", "nw", "n", "ne"][(Math.round(turn8) + 8) % 8];
  }

  function act(el, dir) {
    el.dataset.facing = dir;
    el.setAttribute("src", `img/analog/walk/${el.dataset.who}-act-${dir}.png`);
  }

  // Rolls a bot to (x, y) inside its own area, round the furniture.
  async function roll(name, x, y) {
    const el = crew[name].el;
    const [ax, ay] = at(el);
    for (const [px, py] of AA.nav.route(scene(name), ax, ay, x, y)) {
      // Wanted for an order: stop at the end of this leg.
      if (crew[name].busy) {
        return;
      }
      const [fx, fy] = at(el);
      const ms = Math.max(250, (AA.world.dist(fx, fy, px, py) / speed[name]) * 1000);
      // Each leg starts where the last one ended.
      // eslint-disable-next-line no-await-in-loop
      await ui().move(el, px, py, ms, gaitOf(name));
    }
  }

  // Waits `ms`, cut short when the bot is wanted.
  async function nap(name, ms) {
    const end = performance.now() + ms;
    while (!crew[name].busy && performance.now() < end) {
      // eslint-disable-next-line no-await-in-loop
      await ui().wait(Math.min(200, end - performance.now()));
    }
  }

  // True when somebody (the player, another bot or its goal) is already
  // at or heading for (x, y).
  function crowded(name, x, y) {
    const me = AA.world.player();
    if (me && AA.world.dist(me.x, me.y, x, y) < elbow) {
      return true;
    }
    return Object.keys(crew).some((k) => {
      if (k === name) {
        return false;
      }
      const goal = crew[k].goal || at(crew[k].el);
      return AA.world.dist(goal[0], goal[1], x, y) < elbow;
    });
  }

  // Picks a stop: not the last one, nobody in the way, `prefer` first.
  function choose(name, list, prefer) {
    const last = crew[name].last;
    const open = list.filter((s) => {
      return s !== last && !crowded(name, s.x, s.y);
    });
    const best = open.filter(prefer || (() => {
      return false;
    }));
    const pool = best.length && Math.random() < 0.75 ? best : open;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  // One errand: roll to a stop, then work there in its interaction pose.
  async function errand(name, stop, work) {
    const bot = crew[name];
    bot.goal = [stop.x, stop.y];
    bot.last = stop;
    await roll(name, stop.x, stop.y);
    // Someone stepped onto the stop meanwhile: try another next time.
    if (bot.busy || crowded(name, stop.x, stop.y)) {
      bot.goal = null;
      return;
    }
    act(bot.el, stop.face);
    await nap(name, work);
    // A little fuss at the station: turn the other pose on and off.
    if (!bot.busy && Math.random() < 0.6) {
      turn(bot.el, stop.face);
      await nap(name, 500);
      if (!bot.busy) {
        act(bot.el, stop.face);
        await nap(name, 1200 + Math.random() * 1500);
      }
    }
    if (!bot.busy) {
      turn(bot.el, stop.face);
    }
    bot.goal = null;
  }

  // Seats people sit in right now, as indices into the café's seats.
  function busySeats() {
    const lay = AA.scenes.aicafe.layout;
    return lay.seats.map((s, i) => {
      return lay.occupied(s) ? i : -1;
    }).filter((i) => {
      return i >= 0;
    });
  }

  async function wander(name) {
    const bot = crew[name];
    if (name === "chef") {
      const stop = choose(name, cfg().stations);
      if (stop) {
        await errand(name, stop, 2200 + Math.random() * 2500);
      }
      await nap(name, 600 + Math.random() * 1600);
      return;
    }
    const taken = busySeats();
    const stop = choose(name, cfg().tables, (t) => {
      return t.seats.some((i) => {
        return taken.includes(i);
      });
    });
    if (stop) {
      await errand(name, stop, 2500 + Math.random() * 2000);
    }
    // Back by the counter now and then, as a waiter would.
    if (!bot.busy && Math.random() < 0.3 && !crowded(name, bot.home[0], bot.home[1])) {
      bot.goal = bot.home;
      await roll(name, bot.home[0], bot.home[1]);
      bot.goal = null;
      turn(bot.el, "sw");
    }
    await nap(name, 1500 + Math.random() * 2500);
  }

  // The host and the cashier: face the player when they are close, look
  // about otherwise, and now and then rock a little on their wheels.
  async function post(name, near, idle) {
    const bot = crew[name];
    const me = AA.world.player();
    const [x, y] = at(bot.el);
    if (me && AA.world.dist(me.x, me.y, x, y) < near) {
      look(bot.el, me.x, me.y);
      await nap(name, 400);
      return;
    }
    if (Math.random() < 0.25) {
      const [hx, hy] = bot.home;
      const dx = (Math.random() < 0.5 ? -1 : 1) * 0.5;
      await ui().move(bot.el, hx + dx, hy, 450, gaitOf(name));
      await ui().move(bot.el, hx, hy, 450, gaitOf(name));
    }
    turn(bot.el, idle[Math.floor(Math.random() * idle.length)]);
    await nap(name, 1500 + Math.random() * 2000);
  }

  const routines = {
    cashier: () => {
      return post("cashier", 22, ["s", "sw", "se"]);
    },
    chef: () => {
      return wander("chef");
    },
    host: () => {
      return post("host", 26, ["s", "se", "sw", "e"]);
    },
    waiter: () => {
      return wander("waiter");
    }
  };

  async function life(name) {
    const alive = ui().here();
    const bot = crew[name];
    try {
      while (alive()) {
        if (bot.busy) {
          bot.parked();
          // eslint-disable-next-line no-await-in-loop
          await bot.free;
        } else {
          // eslint-disable-next-line no-await-in-loop
          await routines[name]();
        }
      }
    } catch (err) {
      if (!ui().ended(err)) {
        throw err;
      }
    }
  }

  // Debug: with ?walls, the chef's kitchen and the waiter's dining floor
  // are outlined in blue over the scene's own floor and furniture.
  function outline() {
    if (!/[?&]walls/.test(location.search)) {
      return;
    }
    const poly = (p) => {
      return `<polygon points="${p.map((q) => {
        return q.join(",");
      }).join(" ")}" fill="rgba(0,140,255,0.18)" stroke="#4cf" stroke-width="0.25"/>`;
    };
    ui().prop(`<svg viewBox="0 0 100 100" preserveAspectRatio="none">${poly(cfg().kitchen)}${poly(cfg().dining)}</svg>`, "walls", {});
  }

  // Puts the four bots on stage and sets them going. `homes` gives each
  // bot's spot and height: { name: { x, y, h, face } }.
  function start(homes) {
    crew = {};
    Object.entries(homes).forEach(([name, h]) => {
      crew[name] = {
        busy: false, el: spawn(name, h.x, h.y, h.h, h.face), free: null, goal: null,
        home: [h.x, h.y], last: null, parked: () => {}
      };
    });
    Object.keys(crew).forEach((name) => {
      life(name);
    });
    outline();
    return Object.fromEntries(Object.entries(crew).map(([k, b]) => {
      return [k, b.el];
    }));
  }

  // Takes a bot off idling: resolves once it has stopped where it was.
  function hold(name) {
    const bot = crew[name];
    if (!bot || bot.busy) {
      return Promise.resolve();
    }
    bot.busy = true;
    bot.goal = null;
    bot.free = new Promise((resolve) => {
      bot.unpark = resolve;
    });
    return new Promise((resolve) => {
      bot.parked = resolve;
    });
  }

  function release(name) {
    const bot = crew[name];
    if (!bot || !bot.busy) {
      return;
    }
    bot.busy = false;
    bot.parked = () => {};
    bot.unpark();
  }

  // Sends a held chef to one of its stations, by name, and faces it there.
  async function go(name, where) {
    const stop = cfg().stations.find((s) => {
      return s.name === where;
    });
    await roll(name, stop.x, stop.y);
    turn(crew[name].el, stop.face);
  }

  // Where a bot is (for props drawn over it).
  function where(name) {
    return at(crew[name].el);
  }

  const layout = { aisles, clearance, dining, kitchen, stations, tables };
  AA.bots = { act, go, hold, layout, look, release, start, toward, turn, where };
})();
