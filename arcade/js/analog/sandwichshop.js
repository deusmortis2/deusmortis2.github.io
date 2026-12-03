// The player's sandwich shop on Rye Street (Level 3). The same building as
// the tea and donut shops, fitted out as a deli, and run by the same scene
// (cafe.js enterShop) and service (service.js); the rules of its kitchen
// are in sandwichrules.js. Laid out here: the kitchen behind the front
// counter, closed off by the counter and a swinging door (the only way
// between the kitchen and the dining room), the prep stations on the back
// wall (the fridge and the bread oven), the four counter stations right to
// left (cutting board, meat trays, cheese tray, veg case) and the four
// tools on display. While the shop is drawn, the swinging door opens for
// anyone walking through and the counter shows what is left on each tray.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const R = () => {
    return AA.rules;
  };
  // Positions are stage percent: x across, y down (feet), measured from
  // img/analog/sandwichshop.jpg (1376x768).
  // Customers order at the register on the front of the L-shaped side
  // counter, at the far west; the cashier stands behind it in the kitchen.
  const counter = { x: 17.5, y: 56 };
  const behind = { x: 26, y: 35 };
  const door = { x: 39.5, y: 97 };
  // The kitchen strip runs along the back wall (y 31.5) down to the front
  // counter (y 39.2), from the L-shaped counter's arm (x 19) to the wall
  // post at x 68.5. The swinging door spans the gap from the counter's end
  // (64.8, 46) to the foot of the post (68.6, 40); the post and the floor's
  // notch round it close everything else, so nobody gets in or out of the
  // kitchen any other way. East of the post the back door's corner belongs
  // to the dining room.
  const floor = [
    [19, 31.5], [68.4, 31.5], [68.6, 40], [69.2, 40], [69.2, 28.5], [88.5, 28.5], [89.5, 59], [78, 80],
    [9.5, 80], [9.5, 41], [19, 41]
  ];
  const blocks = [
    // The front counter: the L-shaped side counter's front, the glass veg
    // case standing proud of it, the counter top and its rounded end.
    [[6, 39.3], [23.2, 39.3], [23.2, 37.6], [35.6, 37.6], [35.6, 39.2], [64, 39.2], [64.6, 40.5], [64.8, 46],
      [64.4, 52], [35.6, 53], [35.6, 57.2], [23.2, 57.2], [23.2, 53], [6, 53]],
    // Potted plant by the back door.
    [[79, 27], [85, 27], [85, 32.5], [79, 32.5]],
    // The long table on the right, with its chairs.
    [[73.5, 39], [90, 39], [90, 62], [73.5, 62]],
    // The three small tables along the front, with their chairs.
    [[12, 64], [26.5, 64], [26.5, 73], [12, 73]],
    [[32, 64], [46.5, 64], [46.5, 74], [32, 74]],
    [[55, 64], [69.5, 64], [69.5, 74.5], [55, 74.5]]
  ];
  // Prep stations on the back wall, and the four counter stations along
  // the kitchen side of the front counter, strictly right to left: the
  // cutting board, the meat trays, the cheese tray and the veg case (the
  // case stands taller, so its spot is a step back). The pass is at the
  // counter's left end, beside the veg case, so the waitress comes in
  // through the door and goes back out with every sandwich.
  const oven = { x: 47.6, y: 33 };
  const fridge = { x: 35.2, y: 33 };
  const board = { x: 57.4, y: 38.3 };
  const meat = { x: 48.5, y: 38.3 };
  const cheese = { x: 39.8, y: 38.3 };
  const veg = { x: 29.4, y: 36.8 };
  const pass = { x: 22.2, y: 38.3 };
  // The middle of the swinging door's gap, and how near (screen percent)
  // someone walking must come for it to open.
  const gap = { x: 66.7, y: 43 };
  const reach = 6.5;
  const seats = [
    { aisle: [14, 61], face: "e", x: 14, y: 72.5 },
    { aisle: [24.5, 61], face: "w", x: 24.5, y: 72.5 },
    { aisle: [34.3, 61], face: "e", x: 34.3, y: 73.5 },
    { aisle: [44.7, 61], face: "w", x: 44.7, y: 73.5 },
    { aisle: [57.2, 61], face: "e", x: 57.2, y: 73.5 },
    { aisle: [67.3, 61], face: "w", x: 67.3, y: 73.5 },
    { aisle: [76.8, 64.5], face: "n", x: 76.8, y: 61.5 },
    { aisle: [83.5, 64], face: "n", x: 86.6, y: 61 }
  ];
  // The four tools, cut by analogappétit/tools/sandwichcut.py: one slot per
  // station, [base centre x, base y, width, height] in pixels of the art,
  // each generation drawn in its station's slot. The user's rule: tools sit
  // only on the far-west arm of the L-shaped counter or on top of an
  // appliance. The bread tool stands on top of the bread oven, the cheese
  // tool on top of the fridge (at its right-hand end, clear of the
  // chalkboard), and the meat and veg tools on the arm by the west wall.
  // The shop's name sign hangs right of centre (`sign`) so the oven's top
  // stays in view.
  const slots = { bread: [690, 94], cheese: [546, 126], meat: [226, 250], veg: [200, 288] };
  const sizes = {
    breadKnife: [35, 34], slicingBox: [34, 28], toaster: [36, 30],
    carvingKnife: [37, 34], handSlicer: [44, 34], autoSlicer: [40, 36],
    cheeseWire: [30, 30], cheeseLever: [32, 26], drumGrater: [23, 34],
    vegKnife: [36, 34], mandoline: [35, 32], foodProcessor: [29, 40]
  };
  // The register and its bell on the side counter, the menu stand on the
  // counter's rounded end (cut by fixturecut.py for the tea shop).
  const fixtures = {
    bell: [292, 352, 22, 23],
    menuStand: [852, 352, 36, 50],
    register: [244, 352, 62, 61]
  };
  // The swinging door, cut by analogappétit/tools/sandwichdoor.py from the
  // open-door art registered onto this one: `back` paints the closed panels
  // out (drawn behind everyone), then each frame's two panels, each at its
  // own depth. [left, top, width, height] in stage percent, then depth.
  const doorBack = [64.172, 28.646, 4.942, 18.359, 1];
  const doorFrames = {
    half: { a: [68.459, 29.297, 0.872, 16.927, 46], b: [64.753, 35.547, 3.416, 11.328, 47] },
    open: { a: [68.605, 29.167, 4.07, 13.932, 43], b: [64.753, 36.458, 3.561, 15.755, 52] }
  };
  // One frame every `frameMs`; it closes `closeMs` after the last walker.
  const frameMs = 80;
  const closeMs = 500;

  function kit() {
    return R().kitchens.sandwich.tools(AA.state).map((t) => {
      const [x, y] = slots[t.station];
      const [w, h] = sizes[t.id];
      return { box: [x, y, w, h], id: t.id, src: `sandwich-${t.id}` };
    });
  }

  const say = {
    board: "The cutting board. Once you're open, stock it with bread from the oven and start every sandwich here.",
    cheese: "The cheese tray. Fill it from the fridge once you're open; any sandwich with cheese takes a portion.",
    fridge: "The fridge: cheese and vegetables from Crust & Cut Supply. Carry them to the trays once you're open.",
    meat: "The meat trays, stocked from the shelf. Sandwiches with meat stop here.",
    oven: "The bread oven. Once you're open, bake the day's bread here: one batch of 6 at a time.",
    veg: "The veg case. Fill it from the fridge once you're open; any sandwich with salad takes a portion."
  };

  AA.shopLayouts = Object.assign(AA.shopLayouts || {}, {
    sandwichshop: {
      art: "sandwichshop.jpg",
      backDoor: { faceAt: { x: 75.4, y: 22 }, x: 75.4, y: 30.5 },
      blocks,
      chalk: { height: "2.7%", left: "29.6%", top: "7%", width: "8.4%" },
      cls: "cafe sandwichshop",
      door,
      fixtures,
      floor,
      // Its parts of the service (see the top of service.js).
      hooks: {
        acts: { fridge: () => {
          return fridgePanel();
        } },
        // He builds each sandwich on the counter, so he carries nothing.
        chefHolds: () => {
          return null;
        },
        loadIcon: (load) => {
          return { bread: "🍞", cheese: "🧀", veg: "🥬" }[load.kind];
        },
        loadName: (load) => {
          return {
            bread: "loaves for the cutting board", cheese: "cheese for the cheese tray", veg: "vegetables for the veg case"
          }[load.kind];
        },
        openingJob: "bake the bread and fill the cheese and veg trays from the fridge",
        // A sandwich being built waits on the counter, not in hand.
        prepIcon: () => {
          return "";
        },
        prepLine: () => {
          return [AA.data.words.cup, "On the counter:"];
        }
      },
      kit,
      menuAt: { x: 61.8, y: 56 },
      name: () => {
        return AA.save.shopName(AA.state, "sandwich");
      },
      sign: { left: "67%", top: "1%" },
      onEnter: () => {
        start();
      },
      start: behind,
      stations: [
        { at: oven, closed: say.oven, id: "oven", look: { x: 47.6, y: 24 }, name: "Bread oven", r: 3.2, tagUp: 14 },
        { at: fridge, closed: say.fridge, id: "fridge", look: { x: 35.2, y: 24 }, name: "Fridge", r: 3.6, tagUp: 14 },
        { at: board, closed: say.board, id: "board", look: { x: 57.4, y: 42 }, name: "Cutting board", r: 3.2, tagUp: 12 },
        { at: meat, closed: say.meat, id: "meat", look: { x: 48.5, y: 42 }, name: "Meat trays", r: 3.2, tagUp: 12 },
        { at: cheese, closed: say.cheese, id: "cheese", look: { x: 39.8, y: 42 }, name: "Cheese tray", r: 3.2, tagUp: 12 },
        { at: veg, closed: say.veg, id: "veg", look: { x: 29.4, y: 42 }, name: "Veg case", r: 3.2, tagUp: 12 }
      ],
      // `stove` is the bread oven, for the service's sign over it.
      spots: { behind, board, cheese, counter, door, fridge, meat, oven, pass, seats, stove: oven, veg },
      title: "Your sandwich shop"
    }
  });

  // Prep at a glance ----------------------------------------------------------
  // During service: what is left on the board and in each tray, the oven's
  // timer, and a "Needs ..." bubble over any station holding a sandwich up.

  const trays = { board: "🍞", cheese: "🧀", veg: "🥬" };

  function stuckAt(k) {
    const out = {};
    const t = performance.now();
    [k.prep, k.chef].forEach((item) => {
      if (!item) {
        return;
      }
      const left = R().flow(item.recipe).find((st) => {
        return !item.done.includes(st.id);
      });
      const tray = left && { bread: "board", cheese: "cheese", veg: "veg" }[left.id];
      if (tray && k[tray] < 1) {
        out[left.station] = tray;
      }
    });
    const job = R().hired(AA.state, "chef") ? R().chefNext(AA.state, t) : null;
    if (job && job.act === "empty") {
      out[job.station] = job.need;
    }
    return out;
  }

  function prepSigns(alive) {
    const tags = {};
    Object.keys(trays).forEach((id) => {
      const sp = AA.cafeSpots[id];
      tags[id] = ui().prop("", "kitsign tray-sign", { left: sp.x + "%", top: "43.5%" });
    });
    // On the oven's front, below the shop's name sign.
    const ovenSign = ui().prop("", "kitsign", { left: oven.x + "%", top: "21%" });
    const needs = {};
    const told = new Set();
    function draw() {
      const open = AA.service && AA.service.active();
      const k = open ? R().kitchen(AA.state) : null;
      Object.keys(tags).forEach((id) => {
        tags[id].hidden = !k;
        if (k) {
          tags[id].textContent = `${trays[id]} ${k[id] || 0}/${AA.data.kitchen.trayMax}`;
          tags[id].classList.toggle("empty", !(k[id] > 0));
        }
      });
      const t = performance.now();
      let text = "";
      if (k && k.oven) {
        const left = Math.ceil((k.oven.until - t) / 1000);
        text = left > 0 ? `🍞 baking ${left}s` : "🍞 bread ready";
        if (left <= 0 && !told.has(k.oven.until)) {
          told.add(k.oven.until);
          ui().toast("The bread is baked. Take the loaves out of the oven.");
        }
      }
      ovenSign.textContent = text;
      ovenSign.hidden = !text;
      const stuck = k ? stuckAt(k) : {};
      ["board", "meat", "cheese", "veg"].forEach((st) => {
        const tray = stuck[st];
        if (tray && !needs[st]) {
          const sp = AA.cafeSpots[st];
          needs[st] = ui().prop("", "bubble need", { left: sp.x + "%", top: "24%" });
        }
        if (needs[st]) {
          needs[st].hidden = !tray;
          needs[st].textContent = tray ? `Needs ${{ board: "bread", cheese: "cheese", veg: "veg" }[tray]}` : "";
        }
      });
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
    AA.swingDoor(alive, { art: "sandwichshop-door", back: doorBack, closeMs, frameMs, frames: doorFrames, gap, reach });
    prepSigns(alive);
  }

  // The fridge: an armful of cheese or vegetables to carry to the counter.
  async function fridgePanel() {
    const s = AA.state;
    const has = (kind) => {
      return R().kitchens.sandwich.fridgeStock(s, kind);
    };
    const k = R().kitchen(s);
    const tray = (id) => {
      return `${k[id] || 0}/${AA.data.kitchen.trayMax}`;
    };
    const pick = await ui().choose("Take an armful from the fridge:", [
      { disabled: !has("cheese"), label: `Cheese (fridge ${has("cheese")}, cheese tray ${tray("cheese")})`, value: "cheese" },
      { disabled: !has("veg"), label: `Vegetables (fridge ${has("veg")}, veg case ${tray("veg")})`, value: "veg" },
      { label: "Close the fridge", value: "" }
    ]);
    if (!pick) {
      return;
    }
    const out = R().kitchens.sandwich.fromFridge(s, pick);
    if (!out.ok) {
      ui().toast(out.reason === "stock" ? "None left in the fridge. Buy more at Crust & Cut Supply." :
        "Your hands are full.");
      return;
    }
    ui().toast(pick === "cheese" ? "An armful of cheese. Fill the cheese tray." : "An armful of vegetables. Fill the veg case.");
  }

  AA.scenes.sandwichshop = {
    enter: () => {
      AA.shop.enterShop("sandwichshop");
    }
  };
  // The layout is exposed for checks, like the donut shop's.
  AA.sandwichLayout = {
    blocks, board, cheese, counter, door, doorBack, doorFrames, fixtures, floor, fridge, gap, meat, oven, pass, reach,
    seats, slots, veg
  };
})();
