// The district's Supply Store: ingredients and kitchen equipment, sold by a
// robot clerk at the checkout. The shelves start bare and fill up as
// customers share ideas and the shop grows. Steeple Steep Quarter's is Leaf &
// Bean Provisions (tea stock); Sugarloop Lane's is Glaze & Grain Supply, the
// same store in rose gold, selling donut ingredients and equipment, and Rye
// Street's is Crust & Cut Supply, the same store in gold, selling sandwich
// ingredients and tools. All three share this layout; Ember Row's Nova
// Pantry (cyan neon, pizza stock and tools) is a room of its own (`nova`).
// All share the clerk, crowd and menus; AA.data says what each one sells.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const arch = { x: 24, y: 79 };
  // Inside the counter ring, just down and right of the register painted on
  // the back counter, so the bot faces it (north-west) and its working arm
  // reaches the keys.
  const clerkAt = { x: 50.3, y: 60.2 };
  const floor = [
    [9, 64], [31, 45.5], [42, 36.5], [59, 36], [66, 41], [90, 61.5], [92.5, 66],
    [82, 82], [64, 92], [36, 92], [18, 81], [9, 69]
  ];
  // Outlines trace the painted art: feet never land on the counter's top
  // or rim, rounded ends included.
  const blocks = [
    // Checkout ring.
    [[37, 77.5], [37, 58], [37.6, 55.2], [38.7, 53.1], [41.6, 49.2], [45.1, 45.8],
      [48.3, 44.4], [50.3, 43.2], [55, 42.9], [57, 45], [61, 46.5], [66, 50.5],
      [76, 55.6], [78.5, 56.8], [79.4, 59.5], [79.4, 73], [76, 79.8], [69.5, 85.7],
      [64.6, 88.5], [58.5, 90.2], [53.4, 90], [47.5, 88.6], [39, 81]],
    // Legs of the entrance arch.
    [[18, 72], [21.5, 72], [21.5, 77], [18, 77]],
    [[26.5, 78], [30, 78], [30, 83], [26.5, 83]]
  ];
  // Shoppers keep this far from the counter (screen-space percent), so a
  // whole foot stays on the floor. The strip in front of the counter is
  // too narrow for that, so they go round the back aisle instead.
  const clearance = 1.5;
  const checkout = [33, 66];
  const shelves = [[16, 65], [25, 57.5], [34, 50], [46, 40], [54, 40], [66, 46], [75, 52], [84, 60.5]];
  // The store the other districts share, with the clerk's Q spot for the
  // shop menu.
  const base = { arch, blocks, checkout, clearance, clerkAt, floor, menuAt: { x: 38, y: 63 }, shelves };
  // Ember Row's Nova Pantry is a different room (pizzagrocery.jpg,
  // measured from its own art): fridges along three walls of an octagonal
  // floor, an oval checkout counter in the middle with the till on its
  // back-left corner and the clerk inside the oval behind it, the glowing
  // SHOP MENU stand on the oval's west end, and the entrance arch on the
  // west.
  const nova = {
    // Between the arch's two legs.
    arch: { x: 24.3, y: 77.5 },
    blocks: [
      // The oval counter, with the hole in its middle (the clerk's).
      [[37.1, 55.3], [42.2, 50.1], [55.2, 43.6], [64.7, 46.9], [74.1, 55.3], [79.2, 63.2], [79.2, 74.2], [74.1, 79.4],
        [65.4, 89.8], [50.9, 89.8], [45.1, 83.3], [37.1, 71.6]],
      // The arch's legs.
      [[19.3, 71.6], [21.9, 71.6], [21.9, 77], [19.3, 77]],
      [[26.9, 77.5], [29.5, 77.5], [29.5, 84], [26.9, 84]]
    ],
    // Facing the till across the oval's back-left corner.
    checkout: [39.2, 48.5],
    clearance: 1.5,
    // Inside the oval, just down and right of the till, so the bot faces
    // it (north-west).
    clerkAt: { x: 48, y: 62.5 },
    floor: [
      [8.6, 60.4], [42.6, 35.8], [59.5, 35.8], [91.3, 62], [93.6, 65.5], [93.6, 71.8], [64.3, 92.8],
      [34.5, 92.8], [6.3, 71.2], [6.3, 63]
    ],
    // Beside the SHOP MENU stand on the oval's west end.
    menuAt: { x: 34.9, y: 67.7 },
    // In front of the fridges: the left wall, the back wall, the right wall.
    shelves: [[14.5, 57.3], [24, 50.1], [33.4, 43], [46.5, 39], [55.2, 39], [65.4, 41.7], [74.9, 49.5], [84.3, 57.3]]
  };
  let L = base;
  let clerk = null;

  // The rooms a district's store can be (AA.districts `grocery.room`):
  // the one the first three districts share, and Nova Pantry.
  const rooms = { nova, shared: base };

  // This district's store: its art, its neon sign, its shoppers' lines and
  // its room.
  function look() {
    return AA.districts.here().grocery;
  }

  function storeName() {
    return AA.data.words.grocery;
  }

  function enter() {
    L = rooms[look().room];
    const { arch: gate, clerkAt: till } = L;
    ui().setScene(look().art, "grocery");
    ui().prop(`<span>${ui().esc(storeName())}</span>`, look().sign, { left: "50%", top: "1%" });
    // The register is painted on the counter. Both poses share one canvas,
    // so swapping them keeps the bot's feet and head in place.
    clerk = ui().actor("people/clerk-idle.png", { h: 17.6, ...till });
    AA.world.start({
      blocks: L.blocks, clearance: L.clearance, floor: L.floor, sprite: AA.game.sprite("casual"), x: gate.x + 5, y: gate.y - 9
    });
    AA.world.outline();
    AA.world.add({ el: clerk, label: "Talk to the clerk-bot", r: 16, use: talk });
    AA.world.add({ faceAt: clerk, label: "Shop menu", r: 7, tagUp: 10, use: shopMenu, x: L.menuAt.x, y: L.menuAt.y });
    AA.world.add({ label: "Leave", r: 5, tagUp: 18, use: () => {
      AA.game.travel();
    }, x: gate.x, y: gate.y });
    AA.people.crowd({ every: 6000, max: 3, place: look().place, plan, seed: [plan] });
  }

  // A shopper: browse two or three shelves, check out, leave.
  function plan() {
    const { arch, checkout, shelves } = L;
    const stops = shelves.slice().sort(() => {
      return Math.random() - 0.5;
    }).slice(0, 2 + Math.floor(Math.random() * 2));
    const steps = [{ path: [[arch.x, arch.y], [arch.x + 5, 70]], wait: 0 }];
    stops.forEach((p) => {
      steps.push({ path: [p], wait: 2500 + Math.random() * 4000 });
    });
    steps.push({
      done: () => {
        work(900);
      },
      path: [checkout], wait: 1800
    });
    steps.push({ path: [[arch.x + 5, 70], [arch.x, arch.y], [arch.x - 2, 96]] });
    return steps;
  }

  // The clerk switches to its working pose for a moment.
  function work(ms) {
    if (!clerk) {
      return;
    }
    clerk.src = "img/analog/people/clerk-work.png";
    if (ms) {
      setTimeout(rest, ms);
    }
  }

  function rest() {
    if (!clerk || !document.querySelector("#stage .modal").hidden) {
      return;
    }
    clerk.src = "img/analog/people/clerk-idle.png";
  }

  async function talk() {
    const pick = await ui().choose(`BEEP. WELCOME TO ${storeName().toUpperCase()}. HOW MAY I ASSIST?`, [
      { label: "Ingredients", value: "food" },
      { label: "Kitchen equipment", value: "kit" },
      { label: "Just looking", value: "" }
    ], "Clerk-bot", "people/clerk.png");
    if (pick === "food") {
      food();
      return;
    }
    if (pick === "kit") {
      kit();
      return;
    }
    const grows = `TAKE YOUR TIME. FRESH STOCK ARRIVES AS YOUR ${AA.data.words.shop.toUpperCase()} GROWS.`;
    await ui().say([{ face: "people/clerk.png", text: grows, who: "Clerk-bot" }]);
  }

  async function shopMenu() {
    const pick = await ui().choose("The glowing sign lists the shop's stock.", [
      { label: "Ingredients", value: "food" },
      { label: "Kitchen equipment", value: "kit" },
      { label: "Close", value: "" }
    ]);
    if (pick === "food") {
      food();
    }
    if (pick === "kit") {
      kit();
    }
  }

  function food() {
    const s = AA.state;
    const D = AA.data;
    const ids = AA.rules.stocked(s);
    const hidden = Object.keys(D.ingredients).length - ids.length;
    const rows = ids.map((id) => {
      const it = D.ingredients[id];
      const off = s.money < it.price ? " disabled" : "";
      // Bread flour bakes a batch of breads; cheese and veg go in the fridge.
      const unit = id === "breadFlour" ? `${it.pack} batches of ${D.kitchen.batch} breads` : `${it.pack} servings`;
      const where = it.fridge ? ", for the fridge" : "";
      return `<tr><td>${it.icon}</td><td><b>${it.name}</b><br><small>${unit}${where}</small></td>` +
        `<td>You have ${s.inventory[id]}</td>` +
        `<td><button type="button" class="btn small" data-buy="${id}"${off}>Buy $${it.price}</button></td></tr>`;
    }).join("");
    const more = hidden ?
      `<p class="aa-note">${hidden} more ingredients will reach the shelves as customers share ideas.</p>` : "";
    work();
    const body = ui().modal("Ingredients", `<p>Money: <b>$${s.money}</b></p><table class="shop">${rows}</table>${more}`,
      { onClose: rest, wide: true });
    body.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-buy]");
      if (!btn) {
        return;
      }
      const { item, ok } = AA.rules.buyIngredient(s, btn.dataset.buy);
      if (!ok) {
        return;
      }
      ui().hud();
      ui().toast(`Bought ${item.name} (+${item.pack}).`);
      AA.game.save(true);
      food();
    });
  }

  function kit() {
    const s = AA.state;
    const D = AA.data;
    const ids = AA.rules.forSale(s);
    const rows = ids.map((id) => {
      const e = D.equipment[id];
      const off = s.money < e.price ? " disabled" : "";
      return `<tr><td><b>${e.name}</b><br><small>${e.desc}</small></td>` +
        `<td><button type="button" class="btn small" data-buy="${id}"${off}>Buy $${e.price}</button></td></tr>`;
    }).join("");
    const owned = s.equipment.map((id) => {
      return D.equipment[id].name;
    }).join(", ");
    const none = ids.length ? "" :
      `<p class="aa-note">Nothing new in stock. More arrives as your ${AA.data.words.shop} serves more customers.</p>`;
    work();
    const body = ui().modal("Kitchen equipment",
      `<p>Money: <b>$${s.money}</b></p><table class="shop">${rows}</table>${none}` +
      `<p class="aa-note">You own: ${owned}.</p>`, { onClose: rest, wide: true });
    body.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-buy]");
      if (!btn) {
        return;
      }
      const { gone, item, ok } = AA.rules.buyEquipment(s, btn.dataset.buy);
      if (!ok) {
        return;
      }
      ui().hud();
      // In the sandwich shop the new tool takes the old one's place.
      const old = (gone || []).map((id) => {
        return D.equipment[id].name;
      });
      ui().toast(`Bought ${item.name}!${old.length ? ` It replaces the ${old.join(" and ")}.` : ""}`);
      AA.game.save(true);
      kit();
    });
  }

  // The layouts are shared with nav.test.mjs and pizza.test.mjs, which walk
  // every shopper leg.
  const layout = { arch, blocks, checkout, clearance, floor, shelves };
  AA.scenes.grocery = { enter, layout, nova };
})();
