// The player's pizza shop on Ember Row (Level 4). The same building as the
// other shops, fitted out as a pizzeria, and run by the same scene
// (cafe.js enterShop) and service (service.js); the rules of its kitchen
// are in pizzarules.js. Laid out here: the kitchen behind the front
// counter, closed off by the counter and a pair of swinging half-doors (the
// only way between the kitchen and the dining room), the register and the
// menu card on the L-shaped counter at the far west, then along the counter
// left to right the dough case, the sauce and cheese tubs and the six
// topping bins (three vegetables, three meats), the oven on the east side
// of the back wall in place of the right-hand bench, and the three smaller
// tools on the left-hand bench and the counter's diagonal arm. While the
// shop is drawn, the doors swing for anyone walking through, the bins show
// what is left in them, the oven shows its timer, and the recipe card of
// the pizza in hand stays on screen.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const R = () => {
    return AA.rules;
  };
  // Positions are stage percent: x across, y down (feet), measured from
  // img/analog/pizzashop.jpg (1376x768).
  // Customers order at the register on the front of the L-shaped counter
  // at the far west; the cashier stands behind it in the kitchen.
  const counter = { x: 17.5, y: 56 };
  const behind = { x: 24, y: 35 };
  const door = { x: 39.9, y: 97 };
  // The kitchen runs from the counter's diagonal arm (x 18.5) to the wall
  // post at x 71.5 (px 984, its foot at y 38.8), down to the front counter
  // (y 39). The swinging doors span the gap from the counter's rounded end
  // (65.3, 46.2) to the foot of the post (71.6, 38.8); the post and the
  // floor's notch round it close everything else, so nobody gets in or out
  // of the kitchen any other way. East of the post the back door's corner
  // belongs to the dining room.
  const floor = [
    [18.5, 28], [71.3, 28], [71.5, 38.8], [72.2, 38.8], [72.2, 28.5], [89.4, 28.5], [90.4, 59], [78.8, 80.2],
    [9.6, 80.2], [9.6, 41], [18.5, 41]
  ];
  const blocks = [
    // The front counter: the L-shaped counter's front, the dough case (its
    // glass top a step further back), the long counter with the tubs and
    // bins, and its rounded end by the doors.
    [[6, 39.6], [23.4, 39.6], [23.4, 37.6], [35.6, 37.6], [35.6, 39], [64.8, 39], [65.2, 40.5], [65.3, 46],
      [65, 52.8], [6, 52.8]],
    // The left-hand bench (its front legs reach y 34.6), the fridge, and
    // the oven standing where the right-hand bench was.
    [[29.1, 20], [41.6, 20], [41.6, 34.7], [29.1, 34.7]],
    [[41.6, 20], [54.4, 20], [54.4, 31], [41.6, 31]],
    [[54.4, 20], [66.9, 20], [66.9, 35.2], [54.4, 35.2]],
    // Potted plant by the back door.
    [[79.8, 27], [85.9, 27], [85.9, 32.7], [79.8, 32.7]],
    // The long table on the right, with its chairs.
    [[74.2, 39.2], [90.9, 39.2], [90.9, 62.2], [74.2, 62.2]],
    // The three small tables along the front, with their chairs.
    [[12.1, 64.2], [26.8, 64.2], [26.8, 73.2], [12.1, 73.2]],
    [[32.3, 64.2], [47, 64.2], [47, 74.2], [32.3, 74.2]],
    [[55.6, 64.2], [70.2, 64.2], [70.2, 74.7], [55.6, 74.7]]
  ];
  // The stations, on the kitchen side of the counter. The menu card is
  // beside the register, left of the dough case: every pizza starts there.
  // The dough case stands taller, so its spot is a step back. The tubs
  // (red tomato, white garlic) share one station; each topping bin is its
  // own, vegetables then meats, left to right (px centres 625 to 865).
  const menu = { x: 22, y: 38.3 };
  const dough = { x: 29.5, y: 36.8 };
  const sauce = { x: 40, y: 38.3 };
  const bins = {
    bacon: { x: 62.9, y: 38.3 },
    mushrooms: { x: 45.4, y: 38.3 },
    olives: { x: 52.4, y: 38.3 },
    pepperoni: { x: 55.9, y: 38.3 },
    peppers: { x: 48.9, y: 38.3 },
    sausage: { x: 59.4, y: 38.3 }
  };
  const binOrder = ["mushrooms", "peppers", "olives", "pepperoni", "sausage", "bacon"];
  // The oven's mouth faces front and left: the maker walks back west from
  // the bacon end of the line to it. The pass is on the kitchen side by the
  // swinging doors, between the oven and the wall post, so the waitress
  // comes in through the doors for every pizza.
  const oven = { x: 57.5, y: 36.2 };
  const pass = { x: 68.5, y: 33.5 };
  // The middle of the swinging doors' gap, and how near (screen percent)
  // someone walking must come for them to open.
  const gap = { x: 68.5, y: 42.5 };
  const reach = 4.5;
  const seats = [
    { aisle: [14.1, 61.2], face: "e", x: 14.1, y: 72.7 },
    { aisle: [24.7, 61.2], face: "w", x: 24.7, y: 72.7 },
    { aisle: [34.6, 61.2], face: "e", x: 34.6, y: 73.7 },
    { aisle: [45.1, 61.2], face: "w", x: 45.1, y: 73.7 },
    { aisle: [57.8, 61.2], face: "e", x: 57.8, y: 73.7 },
    { aisle: [68, 61.2], face: "w", x: 68, y: 73.7 },
    { aisle: [77.6, 64.7], face: "n", x: 77.6, y: 61.7 },
    { aisle: [84.3, 64.2], face: "n", x: 87.5, y: 61.2 }
  ];
  // The four tools, cut by analogappétit/tools/pizzacut.py: one slot per
  // station, [base centre x, base y] in pixels of the art, each generation
  // drawn in its station's slot at its own size [width, height]. The crust
  // and sauce tools lie on the left-hand bench, under the chalkboard; the
  // topping tool on the diagonal arm of the L-shaped counter. The oven is
  // its own sprite, standing in front of the right-hand bench (and drawn
  // at the depth of its base, so anyone in the kitchen strip passes in
  // front of it and nobody can walk behind it).
  const slots = { crust: [452, 192], oven: [835, 272], sauce: [528, 193], topping: [181, 268] };
  const sizes = {
    rollingPin: [58, 10], proRollingPin: [60, 11], doughSheeter: [53, 40],
    sauceSpoon: [50, 29], ladle: [48, 34], sauceGun: [52, 34],
    rockerKnife: [45, 30], doubleRocker: [45, 32], toppingSlicer: [48, 34],
    woodOven: [150, 165], deckOven: [140, 162], conveyorOven: [160, 145]
  };
  // The register and its bell on the L-shaped counter, and the menu card's
  // stand right beside them, left of the dough case (cut by fixturecut.py
  // for the tea shop).
  const fixtures = {
    bell: [192, 352, 22, 23],
    menuStand: [297, 350, 28, 40],
    register: [242, 352, 62, 61]
  };
  // The swinging doors, cut by analogappétit/tools/pizzadoor.py from the
  // open-door art (it lines up with this one pixel for pixel): `back`
  // paints the closed panels out (drawn behind everyone), then each
  // frame's two panels, each at its own depth. [left, top, width, height]
  // in stage percent, then depth.
  const doorBack = [64.826, 28.385, 7.413, 18.88, 1];
  const doorFrames = {
    half: { a: [69.767, 28.906, 2.035, 17.578, 47], b: [65.334, 35.417, 4.36, 11.458, 47] },
    open: { a: [69.113, 28.776, 4.07, 14.974, 44], b: [65.334, 36.589, 3.561, 16.016, 53] }
  };
  // One frame every `frameMs`; they close `closeMs` after the last walker.
  const frameMs = 80;
  const closeMs = 500;

  function kit() {
    return R().pizzaTools(AA.state).map((t) => {
      const [x, y] = slots[t.station];
      const [w, h] = sizes[t.id];
      return { box: [x, y, w, h], id: t.id, src: `pizza-${t.id}` };
    });
  }

  const say = {
    dough: "The dough case: classic, thin, deep pan and wholemeal. Once you're open, pick the dough on the card here.",
    menu: "The menu card. Once you're open, every pizza starts here: read the card for the oldest order.",
    oven: "The oven. Once you're open, bake each pizza here, then take it out.",
    sauce: "The sauce and cheese tubs. Pick the sauce on the card, then the cheese."
  };

  function binSay(id) {
    const kind = AA.data.ingredients[id].kind === "veg" ? "A vegetable" : "A meat";
    return `The ${AA.data.ingredients[id].name.toLowerCase()} bin. ${kind}: vegetables go on before meats.`;
  }

  function stations() {
    const out = [
      { at: menu, closed: say.menu, id: "menu", look: { x: 21.5, y: 45 }, name: "Menu card", r: 2.2, tagUp: 12 },
      { at: dough, closed: say.dough, id: "dough", look: { x: 29.5, y: 45 }, name: "Dough case", r: 3, tagUp: 12 },
      { at: sauce, closed: say.sauce, id: "sauce", look: { x: 40, y: 42 }, name: "Sauce and cheese", r: 2.3, tagUp: 12 },
      { at: oven, closed: say.oven, id: "oven", look: { x: 58, y: 28 }, name: () => {
        return AA.data.equipment[slotTool("oven")].name;
      }, r: 1.6, tagUp: 15 }
    ];
    binOrder.forEach((id) => {
      out.push({
        at: bins[id], closed: binSay(id), id, look: { x: bins[id].x, y: 42 }, name: () => {
          return `${AA.data.ingredients[id].name} bin`;
        }, r: 1.5, tagUp: 12
      });
    });
    return out;
  }

  function slotTool(station) {
    const t = R().kitchens.pizza.tools(AA.state).find((it) => {
      return it.station === station;
    });
    return t ? t.id : "woodOven";
  }

  AA.shopLayouts = Object.assign(AA.shopLayouts || {}, {
    pizzashop: {
      art: "pizzashop.jpg",
      backDoor: { faceAt: { x: 76.3, y: 22 }, x: 76.3, y: 30.5 },
      blocks,
      chalk: { height: "2.7%", left: "30.2%", top: "6.9%", width: "8%" },
      cls: "cafe pizzashop",
      door,
      fixtures,
      floor,
      // Its parts of the service (see the top of service.js).
      hooks: {
        acts: { pick: picker },
        bubble,
        // A pizza base goes from station to station in his hands.
        chefHolds: (k) => {
          return k.chef;
        },
        // His steps; a topping step is named after its bin.
        doing: (act) => {
          const it = AA.data.ingredients[act];
          return doing[act] || (it ? `Adding ${it.name.toLowerCase()}...` : "Working...");
        },
        prepLine: () => {
          return ["🫓", "In hand: the base for"];
        }
      },
      kit,
      menuAt: { x: 22.5, y: 56 },
      name: () => {
        return AA.save.shopName(AA.state, "pizza");
      },
      onEnter: () => {
        start();
      },
      start: behind,
      get stations() {
        return stations();
      },
      // `stove` is the oven, for the service's sign over it.
      // The pass's sign hangs above it, clear of the doors (`passSign`).
      spots: Object.assign({ behind, counter, door, dough, menu, oven, pass, passSign: 22, sauce, seats, stove: oven }, bins),
      title: "Your pizza shop"
    }
  });

  // What the chef's sign says at each step.
  const doing = {
    cheese: "Adding cheese...", dough: "Rolling the dough...", oven: "Into the oven...", sauce: "Spreading the sauce...",
    start: "Reading the card...", take: "Out of the oven..."
  };

  // The counter at a glance --------------------------------------------------
  // During service: what is left in each topping bin, the oven's timer, an
  // "Out of ..." bubble over any station holding a pizza up, and the recipe
  // card of the pizza in the player's hands.

  function stuckAt(k) {
    const out = {};
    const t = performance.now();
    const job = R().hired(AA.state, "chef") ? R().chefNext(AA.state, t) : null;
    if (job && job.act === "empty") {
      out[job.station] = job.need;
    }
    if (k.prep) {
      const a = R().stationAction(AA.state, nextStation(k.prep), t);
      if (a.act === "empty") {
        out[nextStation(k.prep)] = a.need;
      }
    }
    return out;
  }

  // The station the player's pizza goes to next (the first allowed bin for
  // toppings).
  function nextStation(item) {
    const next = R().flow(item.recipe).find((st) => {
      return !item.done.includes(st.id);
    });
    return next ? next.station : "oven";
  }

  function cardHtml(item) {
    const c = R().kitchens.pizza.card(item.recipe);
    const r = AA.data.recipes[item.recipe];
    const tick = (step) => {
      return item.done.includes(step) ? " class=\"done\"" : "";
    };
    const tops = (kind) => {
      const ids = r.toppings.filter((id) => {
        return AA.data.ingredients[id].kind === kind;
      });
      if (!ids.length) {
        return "<span class=\"none\">none</span>";
      }
      return R().kitchens.pizza.listWords(ids.map((id) => {
        return `<span${tick(id)}>${ui().esc(AA.data.ingredients[id].name)}</span>`;
      }));
    };
    const o = item.order === null ? null : R().orderById(AA.state, item.order);
    return `<h5>${ui().esc(c.name)}${o ? ` <small>for ${ui().esc(o.name)}</small>` : ""}</h5><ol>` +
      `<li${tick("dough")}><b>Dough</b> ${ui().esc(c.dough)}</li>` +
      `<li${tick("sauce")}><b>Sauce</b> ${ui().esc(c.sauce)}</li>` +
      `<li${tick("cheese")}><b>Cheese</b> ${ui().esc(c.cheese)}</li>` +
      `<li><b>Veg</b> ${tops("veg")}</li><li><b>Meat</b> ${tops("meat")}</li>` +
      "<li><b>Oven</b> then serve</li></ol>";
  }

  function counterSigns(alive) {
    const tags = {};
    binOrder.forEach((id) => {
      tags[id] = ui().prop("", "kitsign tray-sign", { left: bins[id].x + "%", top: "44.5%" });
    });
    const ovenSign = ui().prop("", "kitsign", { left: "60.5%", top: "13%" });
    const card = ui().prop("", "recipecard", {});
    const needs = {};
    const told = new Set();
    let lastCard = "";
    function draw() {
      const open = AA.service && AA.service.active();
      const k = open ? R().kitchen(AA.state) : null;
      binOrder.forEach((id) => {
        tags[id].hidden = !k;
        if (k) {
          const n = R().kitchens.pizza.binLevel(AA.state, id);
          tags[id].textContent = `${AA.data.ingredients[id].icon} ${n}`;
          tags[id].classList.toggle("empty", n < 1);
        }
      });
      const t = performance.now();
      let text = "";
      if (k) {
        const P = R().kitchens.pizza;
        const cap = P.ovenCap(AA.state);
        const inside = P.inOven(AA.state, t);
        const ready = P.readyInOven(AA.state, t);
        const first = (k.bake || []).concat(k.pass.filter((p) => {
          return p.oven && t < p.readyAt;
        }).map((p) => {
          return { until: p.readyAt };
        })).sort((a, b) => {
          return a.until - b.until;
        })[0];
        if (ready) {
          text = `🍕 ${AA.data.recipes[ready.recipe].name} ready`;
          if (!told.has(ready) && !R().hired(AA.state, "chef")) {
            told.add(ready);
            ui().toast(`The ${AA.data.recipes[ready.recipe].name} is baked. Take it out of the oven.`);
          }
        } else if (first) {
          text = `🔥 ${Math.max(1, Math.ceil((first.until - t) / 1000))}s`;
        }
        if (text && cap > 1 && cap < 99) {
          text += ` (${inside}/${cap})`;
        }
      }
      ovenSign.textContent = text;
      ovenSign.hidden = !text;
      const stuck = k ? stuckAt(k) : {};
      ["dough", "sauce"].concat(binOrder).forEach((st) => {
        const need = stuck[st];
        if (need && !needs[st]) {
          const sp = AA.cafeSpots[st];
          needs[st] = ui().prop("", "bubble need", { left: sp.x + "%", top: "24%" });
        }
        if (needs[st]) {
          needs[st].hidden = !need;
          needs[st].textContent = need ? `Out of ${AA.data.ingredients[need].name.toLowerCase()}` : "";
        }
      });
      const html = k && k.prep ? cardHtml(k.prep) : "";
      if (html !== lastCard) {
        card.innerHTML = html;
        lastCard = html;
      }
      card.hidden = !html;
    }
    const timer = setInterval(() => {
      if (!alive()) {
        clearInterval(timer);
        return;
      }
      draw();
    }, 250);
    ui().onSceneEnd(() => {
      clearInterval(timer);
    });
    draw();
  }

  function start() {
    const alive = ui().here();
    AA.swingDoor(alive, { art: "pizzashop-door", back: doorBack, closeMs, frameMs, frames: doorFrames, gap, reach });
    counterSigns(alive);
  }

  // A short word over a station that refused ("Vegetables first!").
  function bubble(station, text) {
    const sp = AA.cafeSpots[station];
    if (!sp) {
      return;
    }
    // Just below the counter, clear of the player's head and the Q tag.
    const el = ui().prop(ui().esc(text), "bubble need say", { left: sp.x + "%", top: "53%" });
    setTimeout(() => {
      el.remove();
    }, 1600);
  }

  // A timed wait at a station, with a sign over it.
  async function hold(station, ms, words) {
    const spot = AA.cafeSpots[station];
    const busy = ui().prop(words, "kitsign working-sign", { left: spot.x + "%", top: "20%" });
    try {
      await ui().wait(ms);
    } finally {
      busy.remove();
    }
  }

  // The dough case and the tubs: pick from every dough (or sauce, or
  // cheese), none pre-selected. A wrong pick wastes a portion and costs
  // time, and the picker comes back; the right one is done after its
  // tool's time. At the tubs the cheese follows straight on from the
  // sauce.
  async function picker(station, first) {
    const s = AA.state;
    let a = first;
    const words = { cheese: "Which cheese?", dough: "Which dough?", sauce: "Which sauce?" };
    while (a && a.act === "pick") {
      const opts = R().kitchens.pizza.pickOptions(s, a.pick).map((o) => {
        return { disabled: o.stock < 1, label: `${o.icon} ${o.name}${o.stock < 1 ? " (none left)" : ""}`, value: o.id };
      });
      opts.push({ label: "Not now", value: "" });
      // eslint-disable-next-line no-await-in-loop
      const pick = await ui().choose(`${words[a.pick]} Check the recipe card.`, opts);
      if (!pick) {
        return;
      }
      const out = R().kitchens.pizza.pick(s, station, pick);
      if (!out.ok) {
        return;
      }
      if (!out.right) {
        ui().toast("That's not on the card! Try again.");
        bubble(station, "Not on the card!");
        // eslint-disable-next-line no-await-in-loop
        await hold(station, out.ms, "Oops...");
        a = R().stationAction(s, station, performance.now());
        continue;
      }
      // eslint-disable-next-line no-await-in-loop
      await hold(station, a.hold, a.busy);
      R().useStation(s, station, performance.now());
      a = R().stationAction(s, station, performance.now());
    }
  }

  AA.scenes.pizzashop = {
    enter: () => {
      AA.shop.enterShop("pizzashop");
    }
  };
  // The layout is exposed for checks, like the sandwich shop's.
  AA.pizzaLayout = {
    bins, blocks, counter, door, doorBack, doorFrames, dough, fixtures, floor, gap, menu, oven, pass, reach, sauce, seats,
    sizes, slots
  };
})();
