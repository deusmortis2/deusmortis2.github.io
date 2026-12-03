// Circuit Café, the robot-run rival. The player walks in as a customer: the
// host greets them and offers the menu, shows them to a seat, the waiter
// brings the drink from the chef, and the player pays at the cashier.
// Each new item teaches an idea. Other customers come and go meanwhile.
// In Sugarloop Lane the same robots run Circuit Donuts, the same room
// repainted in rose gold (aidonutshop.jpg, its front pieces cut by
// analogappétit/tools/donutfronts.py), selling donuts from AA.data.aiMenu.
// On Rye Street they run Circuit Subs (aisandwichshop.jpg, gold and
// maroon). Its art was measured against this room's floor, furniture and
// seats and matches them, so only its front pieces are its own (cut by
// analogappétit/tools/sandwichfronts.py).
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const spots = {
    cashier: { x: 44.5, y: 43.2 },
    chef: { x: 53, y: 43 },
    door: { x: 25.5, y: 47 },
    host: { x: 33, y: 54 },
    hub: { x: 50, y: 70 },
    order: { x: 50, y: 67 },
    payAt: { x: 37, y: 59 },
    waiter: { x: 66.5, y: 63 }
  };
  const floor = [
    [21, 45.5], [36.5, 43.5], [37, 57.5], [45, 63], [59, 63], [66, 59], [75, 50],
    [80, 46], [91, 54], [92.5, 64], [85, 73.5], [64, 91.5], [37, 91.5], [15, 75.5],
    [8.5, 66], [8.5, 57], [21, 51]
  ];
  // Furniture traced from the art: each table with its chairs.
  const blocks = [
    // Terminal desk and its three chairs.
    [[12, 58], [27, 49.5], [30.5, 55.5], [23.5, 65], [19, 69], [12, 64]],
    // Left table and four chairs.
    [[21.5, 70], [25, 64], [28.5, 64.5], [31, 67], [38, 71.5], [38, 78.5],
      [34, 83.5], [31, 86], [28, 86], [24, 80], [21.5, 77]],
    // Bottom table and four chairs.
    [[43.3, 74.5], [58.8, 74.5], [58.8, 90.5], [43.3, 90.5]],
    // Square table and three chairs.
    [[60.5, 68.5], [63, 64.5], [66, 66], [69.5, 64.5], [73.8, 67], [73.8, 81.5],
      [71.5, 84.5], [68, 84.5], [66, 80.8], [60.5, 75]],
    // Right table and three chairs.
    [[75.2, 52.5], [77.5, 50], [81, 51.5], [84.5, 54], [88, 56], [90, 58],
      [90, 66], [85, 69], [80.5, 69.5], [75.2, 67.5]],
    // Right planter.
    [[79.5, 45], [87.5, 45], [87.5, 55], [80, 55]]
  ];
  // Pieces of the art drawn over people, from img/analog/aicafe-front/:
  // [left, top, width, height] in stage percent, then depth. A table goes
  // just in front of the people sitting behind it; a chair back whose back
  // faces the camera goes in front of its own sitter.
  const fronts = {
    leftchair1: [31.395, 76.042, 2.471, 7.161, 83],
    leftchair2: [35.32, 71.875, 2.544, 6.641, 79],
    lefttable: [24.273, 67.057, 10.247, 14.062, 77],
    rightchair1: [75.436, 60.807, 2.471, 6.641, 67],
    rightchair2: [87.137, 58.984, 2.326, 8.073, 67],
    righttable: [78.634, 54.427, 9.448, 13.151, 62],
    squarechair: [70.93, 74.349, 2.616, 6.641, 81],
    squaretable: [63.735, 69.922, 7.195, 10.938, 76],
    term1: [19.622, 59.505, 3.052, 6.771, 66],
    term2: [23.256, 56.25, 2.907, 6.901, 63],
    term3: [27.398, 52.344, 2.616, 6.25, 59]
  };
  // Seats: where a seated sprite goes (its feet), plus an aisle spot next
  // to it. `face` is the way a seated customer looks: towards the table or
  // the terminals. `z` puts a sitter just behind their chair back, and
  // `back` marks those chairs, which Kenji's wheelchair skips.
  const seats = [
    { aisle: [22.2, 67.8], back: true, face: "nw", x: 19.1, y: 68.1, z: 65 },
    { aisle: [27, 62.8], back: true, face: "nw", x: 22.7, y: 64.9, z: 62 },
    { aisle: [29.5, 60], back: true, face: "nw", x: 26.1, y: 61.3, z: 58 },
    { aisle: [20.5, 70], face: "se", x: 25.1, y: 76 },
    { aisle: [30, 65], face: "se", x: 28, y: 73.7 },
    { aisle: [35, 86], back: true, face: "nw", x: 29.8, y: 84.5, z: 82 },
    { aisle: [39, 75], back: true, face: "nw", x: 33.9, y: 80.4, z: 78 },
    { aisle: [41.5, 79], face: "e", x: 46.2, y: 82.9 },
    { aisle: [41.5, 86], face: "e", x: 46.2, y: 89.9 },
    { aisle: [60, 80], face: "w", x: 56.2, y: 82.9 },
    { aisle: [60, 86.5], face: "w", x: 56.2, y: 89.9 },
    { aisle: [59.5, 68], face: "se", x: 63.8, y: 75.2 },
    { aisle: [73, 62.5], face: "sw", x: 70.4, y: 75.2 },
    { aisle: [75.5, 79], back: true, face: "nw", x: 69.6, y: 83.3, z: 80 },
    { aisle: [74, 53], face: "se", x: 79.4, y: 61.2 },
    { aisle: [74, 66], back: true, face: "e", x: 79.6, y: 68.6, z: 66 },
    { aisle: [86.5, 70], back: true, face: "nw", x: 85.3, y: 67.2, z: 66 }
  ];
  // Ember Row's Circuit Slice is a room of its own (aipizzashop.jpg,
  // measured from its art): the entrance on the west, a terminal desk and
  // planters on the west wall, the curved counter in the middle with the
  // pizza case and the kitchen behind it, a booth with a menu stand along
  // the front, a square table in the middle and a table by the east
  // planter. Its front pieces (the three table tops a customer sits behind)
  // are cut by analogappétit/tools/aipizzafronts.py. `entry` is the step in
  // from the door, `pass` and `via` where the waiter collects at the
  // counter, `start` where the player walks in, and a seat's `via` the
  // stops on the way to it round the furniture. `bots` is where the robots
  // roll (bots.js).
  const slice = {
    blocks: [
      // Terminal desk and its three chairs.
      [[12.4, 61.2], [27, 49.5], [30.5, 52.7], [30.5, 61.8], [22.5, 69.7], [18.5, 69], [12.4, 65.1]],
      // Glass table by the terminals and its four chairs.
      [[21.8, 72.9], [25.4, 64.1], [28.7, 64.5], [35, 69.7], [38.5, 72.9], [38.5, 82], [34.3, 86.2], [29.8, 86.2],
        [21.8, 79.2]],
      // The booth: two chairs either side of a menu stand.
      [[43.6, 73.3], [59.6, 73.3], [59.6, 91.1], [43.6, 91.1]],
      // Square table and its three chairs.
      [[61, 64.3], [74.9, 64.3], [74.9, 74.2], [74.1, 83.3], [69.6, 83.3], [64.5, 77.5], [61, 74.9]],
      // The table by the east planter and its chairs, then the planter.
      [[76.5, 50.4], [90.5, 54.7], [90.5, 69.3], [85.8, 69.3], [80.7, 71.1], [76.5, 71.1]],
      [[80.4, 43], [93.8, 43], [93.8, 61.2], [89, 61.2], [80.4, 52.1]]
    ],
    bots: {
      aisles: [],
      clearance: 0.6,
      dining: [
        [32.7, 54.7], [38.5, 58.9], [50.9, 63], [68, 60.3], [75.9, 52.3], [90.1, 40.1], [94.1, 61.2], [94.1, 72.3],
        [69.6, 92.7], [28.7, 92.7], [8, 67.1], [13.1, 63.2], [30.5, 62.5]
      ],
      kitchen: [[39.6, 37.5], [65.4, 37.1], [67.6, 39.1], [67.6, 41.4], [59.6, 42.4], [40.7, 43], [39.6, 41.7]],
      stations: [
        { face: "nw", name: "dispensers", x: 42.2, y: 39.7 },
        { face: "n", name: "oven", x: 45.9, y: 39.1 },
        { face: "n", name: "arm", x: 52.3, y: 39.1 },
        { face: "ne", name: "toppings", x: 61.8, y: 39.1 },
        { face: "s", name: "counter", x: 50.9, y: 41.9 },
        { face: "s", name: "pass", x: 58.1, y: 41.7 }
      ],
      tables: [
        { face: "s", seats: [0, 1], x: 51.6, y: 71 },
        { face: "sw", seats: [2], x: 31.3, y: 64.6 },
        { face: "s", seats: [3, 4], x: 63.2, y: 62.8 },
        { face: "e", seats: [5], x: 75.9, y: 58.6 }
      ]
    },
    entry: [34.9, 48.8],
    floor: [
      [21.8, 49.7], [29.1, 48.4], [37.9, 43], [38.4, 57.9], [43.6, 60.9], [50.9, 62], [58.1, 60.9], [68, 59.2],
      [75.7, 51.6], [76.2, 39.1], [90.1, 39.1], [94.5, 61.2], [94.5, 72.9], [69.8, 93.8], [28.3, 93.8], [7.3, 67.1],
      [7.3, 64.8], [12, 61.2]
    ],
    fronts: {
      lefttable: [24.564, 67.318, 10.61, 12.891, 80],
      midtable: [64.317, 70.182, 7.34, 8.984, 79],
      righttable: [79.578, 54.297, 9.811, 10.547, 65]
    },
    pass: [57.4, 62.4],
    seats: [
      { aisle: [45.6, 71.4], face: "e", x: 45.6, y: 80.1 },
      { aisle: [57.6, 71.4], face: "w", x: 57.6, y: 80.1 },
      { aisle: [31.3, 64.6], face: "se", x: 27, y: 71.4 },
      { aisle: [60.3, 62.8], face: "se", x: 63.4, y: 72.7 },
      { aisle: [75.7, 65.1], face: "sw", via: [[60.3, 62.8], [75.5, 62.5]], x: 72.4, y: 72.4 },
      { aisle: [75.9, 58.6], face: "se", via: [[60.3, 62.8]], x: 79.4, y: 59.2 }
    ],
    spots: {
      cashier: { x: 46.5, y: 41.9 },
      chef: { x: 52.3, y: 39.1 },
      door: { x: 25.8, y: 49.3 },
      host: { x: 32, y: 53.4 },
      hub: { x: 50.9, y: 67.7 },
      order: { x: 40.7, y: 65.8 },
      payAt: { x: 46.5, y: 64.5 },
      waiter: { x: 62.5, y: 62.8 }
    },
    start: { x: 34, y: 52 },
    via: [56.7, 65.8]
  };
  // The room on stage now: Circuit Café's (shared by Circuit Donuts and
  // Circuit Subs) or Circuit Slice's.
  const cafeRoom = {
    blocks, entry: [32, 58], floor, fronts, pass: [56, 64], seats, spots, start: null, via: [spots.hub.x + 6, 66]
  };
  let room = cafeRoom;
  // The rooms a district's robot shop can be (AA.districts
  // `rivalShop.room`).
  const rooms = { cafe: cafeRoom, slice };
  const taken = new Set();
  let cast = {};
  // The bill the player still owes, and whether an order is under way.
  let bill = null;
  let ordering = false;

  function bot(who, text) {
    const faces = {
      Cashier: "bot-cashier.png", Chef: "bot-chef.png", Host: "bot-host.png", Waiter: "bot-waiter.png"
    };
    return { face: faces[who], text, who: `${who}-bot` };
  }

  function me(text) {
    return { face: null, text, who: AA.state.name };
  }

  // A clear floor spot next to (x, y): the first offset that misses the
  // furniture, so a bot stands beside the player rather than on a chair.
  function beside(x, y, offsets) {
    const N = AA.nav;
    const at = offsets.map(([dx, dy]) => {
      return [x + dx, y + dy];
    }).find(([px, py]) => {
      return N.inside(room.floor, px, py) && !room.blocks.some((b) => {
        return N.inside(b, px, py);
      });
    });
    return at || [x, y];
  }

  // Kenji (c6) uses a wheelchair, so he never gets a chair-back seat.
  function freeSeat(person) {
    const wheels = person && person.id === "c6";
    const open = room.seats.filter((st) => {
      return !taken.has(st) && !(wheels && st.back);
    });
    return open.length ? AA.people.pick(open) : null;
  }

  // One visit by another customer: order at the counter, sit, leave.
  function plan(person) {
    const seat = freeSeat(person);
    if (!seat) {
      return null;
    }
    taken.add(seat);
    const { door, hub, order } = room.spots;
    return [
      { path: [[door.x, door.y], room.entry, [order.x, order.y]], wait: 1800 },
      { path: [[hub.x, hub.y]].concat(seat.via || [], [seat.aisle, [seat.x, seat.y]]), seat, wait: 30000 + Math.random() * 30000 },
      {
        done: () => {
          taken.delete(seat);
        },
        path: leaving(seat)
      }
    ];
  }

  // From a seat back out of the door, round the furniture.
  function leaving(seat) {
    const { door, hub } = room.spots;
    return [seat.aisle].concat((seat.via || []).slice().reverse(), [[hub.x, hub.y], room.entry, [door.x, door.y]]);
  }

  // Someone already sitting when the player walks in.
  function seated(person) {
    const seat = freeSeat(person);
    if (!seat) {
      return null;
    }
    taken.add(seat);
    return [
      { path: [[seat.x, seat.y]], seat, wait: 15000 + Math.random() * 30000 },
      {
        done: () => {
          taken.delete(seat);
        },
        path: leaving(seat)
      }
    ];
  }

  // This district's robot shop: its art, sign, front pieces, shoppers and
  // room (AA.districts `rivalShop`).
  function look() {
    return AA.districts.here().rivalShop;
  }

  // The robots' small talk in this district (AA.districts `talk.robots`).
  function lines(who) {
    return AA.districts.here().talk.robots[who];
  }

  function enter() {
    room = rooms[look().room];
    const { spots } = room;
    ui().setScene(look().art, "aicafe");
    taken.clear();
    bill = null;
    ordering = false;
    const rep = AA.state.rivalRep;
    ui().prop(`<span>${AA.data.rival.name}</span><small>★ ${rep} reputation</small>`, look().sign,
      { left: "50%", top: "1%" });
    // The robots roll about on their own between jobs (bots.js).
    cast = AA.bots.start({
      cashier: { face: "sw", h: 12.5, ...spots.cashier },
      chef: { face: "s", h: 12.5, ...spots.chef },
      host: { face: "se", h: 13, ...spots.host },
      waiter: { face: "sw", h: 13, ...spots.waiter }
    });
    const pieces = look().fronts;
    Object.entries(room.fronts).forEach(([name, [x, y, w, h, z]]) => {
      ui().front(`${pieces}/${name}.png`, [x, y, w, h], z);
    });
    const at = room.start || { x: spots.door.x + 3.5, y: spots.door.y + 4 };
    AA.world.start({ blocks: room.blocks, floor: room.floor, sprite: AA.game.sprite("casual"), x: at.x, y: at.y });
    AA.world.outline();
    staff();
    AA.leaveBlock = () => {
      if (ordering) {
        return "Your order is on its way. Wait for it first.";
      }
      return bill ? "Pay the cashier-bot before you leave." : null;
    };
    AA.people.crowd({
      every: 7000, max: 4, place: look().place, plan, seed: [seated, seated]
    });
    greet(true);
  }

  function staff() {
    const W = AA.world;
    W.add({ el: cast.host, label: "Talk to the host-bot", use: greet });
    W.add({ el: cast.cashier, label: () => {
      return bill ? `Pay $${bill.price}` : "Talk to the cashier-bot";
    }, r: 14, urgent: () => {
      return Boolean(bill);
    }, use: cashier });
    W.add({ el: cast.chef, label: "Talk to the chef-bot", r: 14, use: () => {
      return ui().say([bot("Chef", AA.people.pick(lines("chef")))]);
    } });
    W.add({ el: cast.waiter, label: "Talk to the waiter-bot", use: () => {
      return ui().say([bot("Waiter", AA.people.pick(lines("waiter")))]);
    } });
    W.add({ label: "Leave", r: 4, tagUp: 18, use: () => {
      AA.game.travel();
    }, x: room.spots.door.x, y: room.spots.door.y });
  }

  async function greet(first) {
    if (ordering) {
      await ui().say([bot("Host", "YOUR ORDER IS BEING PROCESSED. PLEASE REMAIN SEATED.")]);
      return;
    }
    if (bill) {
      await ui().say([bot("Host", "PLEASE PAY THE CASHIER-BOT BEFORE ORDERING AGAIN.")]);
      return;
    }
    const hello = first === true ?
      `GREETINGS, HUMAN. WELCOME TO ${AA.data.rival.name.toUpperCase()}.` :
      "GREETINGS AGAIN, HUMAN.";
    await ui().say([bot("Host", hello)]);
    const yes = await ui().choose("WOULD YOU LIKE TO SEE THE MENU?", [
      { label: "Yes, please", value: true },
      { label: "Not right now", value: false }
    ], "Host-bot", "bot-host.png");
    if (!yes) {
      await ui().say([bot("Host", "UNDERSTOOD. I WILL BE HERE WHEN YOU ARE READY.")]);
      return;
    }
    const item = await menu();
    if (!item) {
      await ui().say([bot("Host", "NO ORDER DETECTED. ENJOY BROWSING.")]);
      return;
    }
    await order(item);
  }

  function menu() {
    const s = AA.state;
    return new Promise((resolve) => {
      const rows = AA.data.aiMenu.map((it) => {
        const off = s.money < it.price ? " disabled" : "";
        const tried = s.aiTried.includes(it.id) ? " <small>(tried)</small>" : "";
        return `<tr><td><b>${it.name}</b>${tried}</td><td>$${it.price}</td>` +
          `<td><button type="button" class="btn small" data-o="${it.id}"${off}>Order</button></td></tr>`;
      }).join("");
      const body = ui().modal(`${AA.data.rival.name} menu`,
        `<p>Your money: <b>$${s.money}</b></p><table class="shop">${rows}</table>` +
        "<button type=\"button\" class=\"btn ghost\" data-o=\"\">Close the menu</button>",
        { locked: true, wide: true });
      body.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-o]");
        if (!btn) {
          return;
        }
        ui().closeModal();
        resolve(AA.data.aiMenu.find((it) => {
          return it.id === btn.dataset.o;
        }));
      });
    });
  }

  async function order(item) {
    const seat = freeSeat();
    ordering = true;
    AA.world.lock();
    // The host and the waiter drop what they were doing.
    await Promise.all([AA.bots.hold("host"), AA.bots.hold("waiter")]);
    await ui().say([me(`I'll have the ${item.name}, please.`), bot("Host", "PLEASE FOLLOW ME.")]);
    const { spots } = room;
    const home = { ...spots.host };
    const sx = seat ? seat.aisle[0] : spots.hub.x;
    const sy = seat ? seat.aisle[1] : spots.hub.y;
    taken.add(seat);
    await Promise.all([
      AA.people.walkPath(cast.host, [[spots.hub.x - 4, spots.hub.y - 4], beside(sx, sy, [[3, -2], [-3, -2], [3, 2], [-3, 2]])]),
      AA.world.walk(spots.hub.x, spots.hub.y).then(() => {
        return AA.world.walk(sx, sy);
      })
    ]);
    AA.people.walkPath(cast.host, [[spots.hub.x - 4, spots.hub.y - 4], [home.x, home.y]]).then(() => {
      AA.bots.release("host");
    }, (err) => {
      if (!ui().ended(err)) {
        throw err;
      }
    });
    await kitchen(item, sx, sy);
    await taste(item);
    taken.delete(seat);
    bill = item;
    ordering = false;
    AA.world.unlock();
    ui().toast(`Walk to the cashier-bot and press Q to pay $${item.price}.`);
  }

  async function kitchen(item, x, y) {
    const w = cast.waiter;
    const { spots } = room;
    const pass = room.pass;
    const by = beside(x, y, [[4, -1], [-4, -1], [4, 1.5], [-4, 1.5], [0, -3.5], [-3, 2]]);
    await AA.people.walkPath(w, [by]);
    AA.bots.look(w, x, y);
    await ui().say([bot("Waiter", `ORDER LOGGED: ONE ${item.name.toUpperCase()}. SENDING TO CHEF-BOT.`)]);
    // The chef heads for the pass while the waiter comes over.
    const chefReady = AA.bots.hold("chef").then(() => {
      return AA.bots.go("chef", "pass");
    });
    await AA.people.walkPath(w, [room.via, pass]);
    await chefReady;
    AA.bots.turn(w, "n");
    AA.bots.act(cast.chef, "s");
    const [cx, cy] = AA.bots.where("chef");
    const gear = ui().prop("⚙", "working", { left: cx + "%", top: cy - 20 + "%" });
    await ui().say([bot("Chef", `PREPARING ${item.name.toUpperCase()}. PRECISION 99.98%.`)]);
    await ui().wait(600);
    gear.remove();
    AA.bots.turn(cast.chef, "s");
    AA.bots.release("chef");
    await AA.people.walkPath(w, [room.via, by]);
    AA.bots.act(w, AA.bots.toward(w, x, y));
    await ui().say([bot("Waiter", `YOUR ${item.name.toUpperCase()}. ENJOY.`)]);
    AA.people.walkPath(w, [[spots.waiter.x, spots.waiter.y]]).then(() => {
      AA.bots.release("waiter");
    }, (err) => {
      if (!ui().ended(err)) {
        throw err;
      }
    });
  }

  async function taste(item) {
    const fresh = AA.rules.tasteRival(AA.state, item);
    if (!fresh) {
      await ui().say([me("Hmm. Perfectly measured, but nothing I haven't learned already.")]);
      return;
    }
    const extra = AA.rules.shelfNames(item.note);
    const shelf = extra.length ? ` The Supply Store will now stock: ${extra.join(", ")}.` : "";
    await ui().say([
      me(item.insight),
      { face: null, text: `New idea in your notebook: ${AA.data.recipes[item.note].name}.${shelf}`, who: "Research" }
    ]);
  }

  async function cashier() {
    if (!bill) {
      await ui().say([bot("Cashier", ordering ?
        "PAYMENT WILL BE ACCEPTED AFTER YOUR ORDER ARRIVES." :
        "NO BALANCE DUE. ORDERS ARE TAKEN BY THE HOST-BOT AT THE DOOR.")]);
      return;
    }
    const item = bill;
    AA.rules.payRival(AA.state, item);
    bill = null;
    ui().hud();
    await ui().say([
      bot("Cashier", `TOTAL: $${item.price}. PAYMENT ACCEPTED.`),
      bot("Cashier", `THANK YOU FOR CHOOSING ${AA.data.rival.name.toUpperCase()}. RESISTANCE IS UNNECESSARY.`)
    ]);
    AA.game.save(true);
  }

  // The layout is exposed for checks, like the grocery's.
  // `occupied(seat)` tells the waiter-bot which tables have people.
  // `layout` is the room on stage now; `rooms` both rooms, for the tests.
  const layout = {
    get blocks() {
      return room.blocks;
    },
    get bots() {
      return room.bots || null;
    },
    get floor() {
      return room.floor;
    },
    get fronts() {
      return room.fronts;
    },
    occupied: (seat) => {
      return taken.has(seat);
    },
    get seats() {
      return room.seats;
    },
    get spots() {
      return room.spots;
    }
  };
  AA.scenes.aicafe = { enter, layout, rooms };
})();
