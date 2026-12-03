// The player's own shop: walk around behind the counter, check the standing
// menu, and open the front door for a day of service. The tea shop's room
// is laid out here; every other shop has its own layout (donutshop.js,
// sandwichshop.js, pizzashop.js) and runs through the same scene code
// (enterShop). A layout's `hooks` are its parts of the service (see the
// top of service.js).
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  // Positions are stage percent: x across, y down (feet).
  const counter = { x: 28, y: 58 };
  const behind = { x: 23.5, y: 36.5 };
  const door = { x: 39.5, y: 97 };
  const floor = [
    [18, 31], [55, 31], [56, 28], [88, 28], [89.5, 57], [77, 79.5], [8, 79.5], [8, 41], [18, 41]
  ];
  const blocks = [
    // Serving counter, with its angled end.
    [[6, 39.5], [41, 39.5], [46.5, 33.5], [52.5, 35], [52.5, 42], [45, 54], [6, 54]],
    // Side table and plants along the back wall.
    [[69, 24], [78.5, 24], [78.5, 32], [69, 32]],
    [[56.5, 24], [60, 24], [60, 30], [56.5, 30]],
    [[79, 22], [83, 22], [83, 32], [79, 32]],
    // Tables and their chairs.
    [[12, 64], [26.5, 64], [26.5, 73], [12, 73]],
    [[32, 64], [46.5, 64], [46.5, 74], [32, 74]],
    [[49.5, 64], [59, 64], [59, 74.5], [49.5, 74.5]],
    [[58.5, 44], [72.5, 44], [72.5, 55], [58.5, 55]],
    [[78, 39], [90, 39], [90, 62], [78, 62]]
  ];
  // Kitchen equipment drawn into the room, from img/analog/tools/ (cut by
  // analogappétit/tools/toolcut.py). Each is [base centre x, base y, width,
  // height] in pixels of the 1376x768 art, with an optional lean in degrees
  // (turned about the base); a few are drawn a little smaller than cut so
  // they all fit. Everything lives at the back: pots on the stove, the rest
  // in a row along the long back counter (px 374-541), with the teapot in
  // the fine strainer's old place there. The side-facing espresso machine
  // and the strainer share the slanted counter against the far-west wall,
  // just south of the stove: the machine at the back, upright and facing
  // east, its back against that wall; the strainer at the front. Several
  // share a spot: the kettle takes the pot's burner, a grinder the mortar's
  // place (AA.rules.onDisplay picks).
  const kit = {
    pot: [293, 195, 50, 24],
    kettle: [291, 196, 46, 51],
    stockpot: [338, 181, 48, 38],
    purifier: [397, 195, 43, 65],
    frenchPress: [438, 197, 33, 46],
    teapot: [480, 196, 44, 30],
    mortar: [522, 194, 36, 38],
    smallGrinder: [522, 194, 24, 42],
    grinder: [522, 194, 22, 59],
    espresso: [189, 268, 54, 68],
    strainer: [175, 298, 44, 25]
  };
  // Fixtures every café has, whatever the player owns, in the same
  // [base centre x, base y, width, height] form (cut by
  // analogappétit/tools/fixturecut.py). The menu stands on the slanted end
  // of the serving counter, south of the swinging door; the register and
  // its bell sit on the serving counter between the two left-hand tables.
  const fixtures = {
    bell: [452, 350, 22, 23],
    menuStand: [697, 302, 36, 50],
    register: [405, 347, 62, 61]
  };
  // Where the player stands to use the stove, the grinding spot and the
  // pantry shelf, on the floor behind the counter, and the pass: the spot
  // on the serving counter, right beside the register and its bell, where
  // finished and automatic drinks are left to carry out.
  const stove = { x: 22.6, y: 32 };
  const grind = { x: 37.9, y: 32 };
  const pantry = { x: 45, y: 32 };
  const pass = { x: 33.6, y: 38.5 };
  // Chairs customers sit on, with a spot in the aisle to walk to first.
  // `face` is the way a seated customer looks: always towards the table.
  const seats = [
    { aisle: [14, 61], face: "e", x: 14, y: 72.5 },
    { aisle: [24.5, 61], face: "w", x: 24.5, y: 72.5 },
    { aisle: [34.3, 61], face: "e", x: 34.3, y: 73.5 },
    { aisle: [44.7, 61], face: "w", x: 44.7, y: 73.5 },
    { aisle: [57, 61], face: "w", x: 57, y: 74 },
    { aisle: [60.5, 58], face: "e", x: 60.5, y: 54 },
    { aisle: [70.5, 58], face: "w", x: 70.5, y: 54 },
    { aisle: [76, 64], face: "n", x: 82.5, y: 62 },
    { aisle: [76, 66], face: "n", x: 87.5, y: 61.5 }
  ];

  // Shops whose ingredients are gathered at a pantry and carried about
  // (the tea and donut shops): what is in hand, and putting it down.
  const pantryHooks = {
    prepLine: (prep) => {
      let what = prep.done.includes("grind") ? "Ground" : "Ingredients";
      if (prep.done.includes("mix")) {
        what = "Batter";
      }
      return ["🫙", `In hand: ${what} for`];
    },
    putBack: (prep) => {
      return prep.done.length === 1 ? "Put the ingredients back" : `Bin the ${prep.done.includes("mix") ? "batter" : "ground ingredients"}`;
    }
  };

  // Grinding at the grinding table: the player waits there for the
  // grinder's time, then it is done.
  async function grindHere() {
    const spot = AA.cafeSpots.grind;
    const busy = ui().prop("Grinding...", "kitsign working-sign", { left: spot.x + "%", top: "16%" });
    try {
      await ui().wait(AA.rules.kitchens.tea.grindMs(AA.state));
    } finally {
      busy.remove();
    }
    AA.rules.useStation(AA.state, "grind", performance.now());
  }

  // The tea shop's parts of the service: grinding, and the stove's sign
  // and toasts.
  const teaHooks = Object.assign({}, pantryHooks, {
    acts: { grind: grindHere },
    stoveSign: (st, left) => {
      return { boiled: "♨ ready to steep", boiling: `♨ boiling ${left}s`, brewing: `♨ ${left}s`, ready: "☕ ready to pour" }[st.phase];
    },
    stoveToast: (st) => {
      const drink = AA.data.recipes[st.recipe].name;
      if (st.phase === "ready") {
        return `${drink} is ready. Pour it at the stove.`;
      }
      if (st.phase !== "boiled") {
        return null;
      }
      return `The water has boiled. ${AA.rules.flow(st.recipe).find((x) => {
        return x.id === "brew";
      }).label} the ${drink} at the stove.`;
    }
  });

  // The tea shop's room. `kit` says what to draw where (AA.rules.onDisplay
  // picks the tools), `stations` are the drink-making spots (see
  // kitchenSpots) and `spots` are what the service and staff walk to.
  const tea = {
    art: "cafe.jpg",
    blocks,
    chalk: { height: "2.9%", left: "29.4%", top: "7.3%", width: "8.6%" },
    cls: "cafe",
    door,
    fixtures,
    floor,
    hooks: teaHooks,
    kit: () => {
      return AA.rules.kitchens.tea.onDisplay(AA.state).map((id) => {
        return { box: kit[id], id, src: id };
      });
    },
    menuAt: { x: 53.5, y: 44.5 },
    name: () => {
      return AA.save.cafeName(AA.state);
    },
    backDoor: { faceAt: { x: 63, y: 22 }, x: 63, y: 29.5 },
    start: behind,
    stations: [
      { at: pantry, look: { x: 45, y: 24 }, closed: "The pantry. Once you're open, gather each order's ingredients here.", id: "pantry", name: "Pantry", r: 6, tagUp: 12 },
      { at: stove, look: { x: 22, y: 24 }, closed: "The stove. Once you're open, boil the water, steep and pour here.", id: "stove", name: "Stove", r: 6, tagUp: 13 },
      { at: grind, look: { x: 37.9, y: 24 }, closed: "Grind leaves, spices and roots here once you're open.", id: "grind", name: () => {
        return grinderName();
      }, r: 4.5, tagUp: 11 }
    ],
    spots: { behind, counter, door, grind, pantry, pass, seats, stove },
    title: "Your café"
  };
  AA.shopLayouts = Object.assign(AA.shopLayouts || {}, { cafe: tea });
  // The layout of the shop on stage now, and its id in AA.shopLayouts.
  let L = tea;
  let shown = "cafe";

  // Chalks the shop's name over the one painted on the back blackboard,
  // shrinking the letters until a long name fits on the board.
  function chalkName(title) {
    const el = ui().prop(`<span>${title}</span>`, "chalkname", L.chalk);
    const span = el.firstChild;
    let size = 1.15;
    requestAnimationFrame(() => {
      while (size > 0.5 && span.offsetWidth > el.clientWidth) {
        size -= 0.05;
        span.style.fontSize = `${size}cqw`;
      }
    });
  }

  function enter() {
    enterShop("cafe");
  }

  // Draws the shop laid out as AA.shopLayouts[id] ("cafe" or "donutshop").
  function enterShop(id) {
    L = AA.shopLayouts[id];
    shown = id;
    AA.cafeSpots = L.spots;
    ui().setScene(L.art, L.cls);
    const title = ui().esc(L.name());
    // A layout may hang the name sign elsewhere (`sign`), off its art.
    ui().prop(`<span>${title}</span><small>${L.title}</small>`, "sign", L.sign || { left: "50%", top: "1%" });
    chalkName(title);
    // A little taller than elsewhere (14), as before the resize. 13.5 plus 10%.
    AA.world.start({ blocks: L.blocks, floor: L.floor, h: 14.85, sprite: AA.game.sprite(outfit()), x: L.start.x, y: L.start.y });
    AA.world.outline();
    drawKit();
    drawFixtures();
    Object.entries(L.fronts || {}).forEach(([name, [x, y, w, h, z]]) => {
      ui().front(`${id}-front/${name}.png`, [x, y, w, h], z);
    });
    kitchenSpots();
    AA.world.add({
      faceAt: () => {
        return document.querySelector('#stage [data-fixture="menuStand"]');
      },
      label: `Menu: add or remove ${AA.data.words.items}`, r: 6, tagUp: 11, use: menuBoard, x: L.menuAt.x, y: L.menuAt.y
    });
    if (L.menuBehind) {
      AA.world.add({
        faceAt: () => {
          return document.querySelector('#stage [data-fixture="menuStand"]');
        },
        label: `Menu: add or remove ${AA.data.words.items}`, r: L.menuBehind.r, tagUp: 11, use: menuBoard,
        x: L.menuBehind.x, y: L.menuBehind.y
      });
    }
    AA.world.add({
      faceAt: L.backDoor.faceAt, label: "Back door: change clothes", r: 8, tagUp: 15, use: backDoor,
      x: L.backDoor.x, y: L.backDoor.y
    });
    AA.world.add({
      label: () => {
        return AA.service.active() ? "Front door: close up early?" : "Front door: open up?";
      },
      faceAt: L.door, r: 9, tagUp: 6, use: frontDoor, x: L.door.x, y: 79
    });
    AA.staff.cafe();
    actions();
    // A shop with moving parts of its own (the sandwich shop's swinging
    // door, its prep signs) sets them going.
    if (L.onEnter) {
      L.onEnter();
    }
  }

  // Draws the equipment the player owns. Depth follows the base, like the
  // people: things on the back counter and stove sit behind anyone on the
  // floor, things on the serving counter in front of whoever is behind it.
  function drawKit() {
    L.kit().forEach((it) => {
      place(it.src, it.box).dataset.kit = it.id;
    });
  }

  function drawFixtures() {
    Object.keys(L.fixtures).forEach((id) => {
      place(id, L.fixtures[id]).dataset.fixture = id;
    });
  }

  // Draws one cut-out from img/analog/tools/ at its spot in the art.
  function place(id, [x, y, w, h, lean]) {
    const box = [((x - w / 2) / 1376) * 100, ((y - h) / 768) * 100, (w / 1376) * 100, (h / 768) * 100];
    const el = ui().front(`tools/${id}.png`, box, Math.round((y / 768) * 100));
    el.classList.add("kit");
    if (lean) {
      el.style.transformOrigin = "50% 100%";
      el.style.transform = `rotate(${lean}deg)`;
    }
    return el;
  }

  // The grinding spot is named after whatever is there now.
  function grinderName() {
    const id = AA.rules.onDisplay(AA.state).find((t) => {
      return ["grinder", "smallGrinder", "mortar"].includes(t);
    });
    return AA.data.equipment[id || "mortar"].name;
  }

  function tell(text) {
    return ui().say([{ face: null, text, who: "" }]);
  }

  // The drink-making stations. While the café is open, Q does whatever the
  // order on the go needs next (AA.service); while closed they only explain.
  // Each has a ring on the floor that glows when it is the next step, and
  // a `look` point on the equipment behind it: the player turns to face the
  // stove, grinder or pantry shelf while using it.
  function kitchenSpots() {
    L.stations.forEach((sp) => {
      const ring = ui().prop("", "station", { left: sp.at.x + "%", top: sp.at.y + "%" });
      ring.dataset.station = sp.id;
      AA.world.add({
        faceAt: sp.look,
        label: () => {
          if (AA.service.active()) {
            return AA.service.stationLabel(sp.id);
          }
          return typeof sp.name === "function" ? sp.name() : sp.name;
        },
        r: sp.r,
        tagUp: sp.tagUp,
        use: () => {
          return AA.service.active() ? AA.service.useStation(sp.id) : tell(sp.closed);
        },
        x: sp.at.x,
        y: sp.at.y
      });
    });
  }

  // What the player wears in the café: chef's whites unless they changed
  // into the business suit at the back door. Older saves have no choice yet.
  function outfit() {
    return AA.state.cafeOutfit === "suit" ? "suit" : "chef";
  }

  async function backDoor() {
    const now = outfit();
    const pick = await ui().choose("The staff room is through here. Change clothes?", [
      { disabled: now === "chef", label: "Chef's whites (cooking steps 1s faster)", value: "chef" },
      { disabled: now === "suit", label: "Business suit (pep talks speed up a worker)", value: "suit" },
      { label: "Never mind", value: "stay" }
    ]);
    if (pick !== "chef" && pick !== "suit") {
      return;
    }
    AA.state.cafeOutfit = pick;
    AA.world.reskin(AA.game.sprite(pick));
    AA.game.save(true);
    const faster = AA.districts.here().talk.faster;
    ui().toast(pick === "suit" ?
      "Suited up for business. During service, talk to a worker to speed them up for a few seconds." :
      `Back in your chef's whites. ${faster} 1s faster.`);
  }

  function sellable() {
    return AA.rules.sellable(AA.state);
  }

  // The day ends back in a freshly drawn copy of the shop it was run in
  // (the café, donut shop or sandwich shop), even after an error during
  // service (which is still reported). If the scene itself has gone,
  // there is nothing to redraw.
  function openDay() {
    document.querySelectorAll("#stage .actions").forEach((el) => {
      el.remove();
    });
    const here = shown;
    const back = () => {
      enterShop(here);
    };
    return AA.service.runDay().then(back, (err) => {
      if (ui().ended(err)) {
        return;
      }
      back();
      setTimeout(() => {
        throw err;
      });
    });
  }

  async function frontDoor() {
    if (AA.service.active()) {
      await AA.service.askClose();
      return;
    }
    const ready = sellable().length > 0;
    const opts = [
      { disabled: !ready, label: "Open for the day", value: "open" },
      { label: "Go somewhere else", value: "travel" },
      { label: "Stay inside", value: "stay" }
    ];
    const note = ready ? "Flip the sign to OPEN?" :
      "Nothing on your menu can be made yet. Buy ingredients at the Supply Store first.";
    const pick = await ui().choose(note, opts);
    if (pick === "open") {
      openDay();
      return;
    }
    if (pick === "travel") {
      AA.game.travel();
    }
  }

  function actions() {
    const ready = sellable().length;
    const hint = ready ? "" :
      "<p class=\"hint\">Nothing on your menu can be made. Buy ingredients at the Supply Store.</p>";
    const bar = ui().prop(
      hint +
      `<button type="button" class="btn" data-c="open"${ready ? "" : " disabled"}>Open for the day</button>`,
      "actions"
    );
    bar.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-c=\"open\"]")) {
        openDay();
      }
    });
  }

  function refreshBar() {
    document.querySelectorAll("#stage .actions").forEach((el) => {
      el.remove();
    });
    if (!AA.service.active()) {
      actions();
    }
  }

  function menuBoard() {
    const s = AA.state;
    const D = AA.data;
    const R = AA.rules;
    const open = AA.service.active();
    const slots = R.menuSlots(s);
    const rows = s.approved.map((id) => {
      const r = D.recipes[id];
      const on = s.menu.includes(id);
      // Full board, or the last drink while customers are ordering.
      const full = on ? !R.canRemove(s, open) : s.menu.length >= slots;
      const stock = R.hasIngredients(s, id) ? "" : " <em class=\"no\">out of stock</em>";
      const label = on ? "Remove" : "Add";
      // Drinks made enough times by hand can be left to the shop.
      const auto = R.canAutomate(s, id) ?
        `<button type="button" class="btn small ghost" data-auto="${id}">⚙ Automatic: ${R.autoOn(s, id) ? "on" : "off"}</button> ` :
        `<small class="aa-note">made ${R.madeCount(s, id)}/${R.automateAfter(s)}</small> `;
      return `<tr><td><b>${r.name}</b>${stock}<br><small>${r.ings.map((i) => {
        return D.ingredients[i].name;
      }).join(", ")}</small></td><td>$${r.price}</td>` +
        `<td>${auto}<button type="button" class="btn small${on ? " ghost" : ""}" data-t="${id}"${full ? " disabled" : ""}>${label}</button></td></tr>`;
    }).join("");
    const last = open && s.menu.length === 1 ?
      `<p class="aa-note">You're open, so one ${AA.data.words.item} has to stay on the menu.</p>` : "";
    const body = ui().modal(`Menu (${s.menu.length}/${slots})`,
      `<table class="shop">${rows}</table>${last}` +
      "<p class=\"aa-note\">New recipes appear here once Victoria approves them. " +
      `Make a ${AA.data.words.item} ${R.automateAfter(s)} times by hand and you can switch it to automatic: ` +
      "its orders are made for you, and you serve them by tapping the customer.</p>",
      { onClose: refreshBar, wide: true });
    body.addEventListener("click", (ev) => {
      const auto = ev.target.closest("[data-auto]");
      if (auto) {
        R.setAuto(s, auto.dataset.auto, !R.autoOn(s, auto.dataset.auto));
        menuBoard();
        return;
      }
      const btn = ev.target.closest("[data-t]");
      if (!btn) {
        return;
      }
      R.toggleMenu(s, btn.dataset.t, AA.service.active());
      menuBoard();
    });
  }

  AA.scenes.cafe = { enter };
  // The parts of the service the shop on stage handles itself (its
  // layout's `hooks`).
  function hooks() {
    return L.hooks || {};
  }

  AA.shop = { enterShop, hooks, pantryHooks };
  AA.cafeSpots = tea.spots;
})();
