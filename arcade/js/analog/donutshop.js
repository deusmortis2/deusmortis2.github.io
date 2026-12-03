// The player's donut shop in Sugarloop Lane (Level 2). Same building as the
// tea shop, fitted out for donuts, and run by the same scene (cafe.js
// enterShop) and service (service.js). Only the room is laid out here.
// Every donut walks the four stations along the back wall, strictly right
// to left: the painted shelf (gather), the bench beside it (mix and
// deposit), the steel table (fry) and the leftmost bench (finish).
(function () {
  const AA = (window.AA = window.AA || {});
  // Positions are stage percent: x across, y down (feet), measured from
  // img/analog/donutshop.jpg.
  const counter = { x: 28, y: 58 };
  const behind = { x: 27.5, y: 36 };
  const door = { x: 39.5, y: 97 };
  // The kitchen strip behind the counter (bench legs at y 31.5) opens to
  // the dining room past the back corner of the display case's angled
  // wing, between it and the shelf. The painted wing reaches the wall, so
  // its back corner is left out of the block and drawn in front of anyone
  // walking behind it (`fronts`, cut by analogappétit/tools/donutfronts.py).
  const floor = [
    [18, 31.5], [61.5, 31.5], [62.2, 28.5], [88.5, 28.5], [89.5, 59], [78, 80], [9.5, 80], [9.5, 41], [18, 41]
  ];
  const blocks = [
    // Serving counter and the glass display case at its end, with the
    // case's angled wing.
    [[6, 39.5], [49.4, 39.5], [49.4, 37.5], [59.8, 37.5], [62.6, 33.8], [67.8, 33.8], [68.2, 42], [62, 53], [6, 53]],
    // Potted plant by the back door.
    [[79, 27], [85, 27], [85, 32.5], [79, 32.5]],
    // The long table on the right, with its chairs.
    [[73.5, 39], [90, 39], [90, 62], [73.5, 62]],
    // The three small tables along the front, with their chairs.
    [[12, 64], [26.5, 64], [26.5, 73], [12, 73]],
    [[32, 64], [46.5, 64], [46.5, 74], [32, 74]],
    [[55, 64], [69.5, 64], [69.5, 74.5], [55, 74.5]]
  ];
  // Where the player stands to use each station, along the back wall
  // (right to left), and the pass on the serving counter by the register.
  const shelf = { x: 55.7, y: 34 };
  const mix = { x: 44.4, y: 33 };
  const fry = { x: 33.4, y: 33 };
  const finish = { x: 22.2, y: 33 };
  const pass = { x: 33.6, y: 38.5 };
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
  // Equipment cut by analogappétit/tools/donutcut.py, drawn on its bench:
  // [base centre x, base y, width, height] in pixels of the 1376x768 art.
  // AA.rules.donutDisplay picks what stands on each bench.
  const kit = {
    hobart: [578, 190, 34, 56],
    vevor: [636, 190, 30, 44],
    sephra: [636, 190, 39, 46],
    belshawK: [636, 190, 40, 50],
    belshawF: [611, 190, 53, 50],
    avalon: [460, 194, 40, 64],
    empura: [460, 194, 51, 64],
    comstock: [460, 194, 44, 66],
    adcraft: [272, 192, 27, 30],
    channelRack: [306, 190, 30, 44],
    linder: [342, 192, 24, 36]
  };
  // The tea shop's register and bell stand on the same counter; the menu
  // stand sits just left of the register.
  const fixtures = {
    bell: [452, 350, 22, 23],
    menuStand: [345, 345, 36, 50],
    register: [405, 347, 62, 61]
  };

  function drawn() {
    const show = AA.rules.kitchens.donut.display(AA.state);
    return show.mix.concat(show.fry, show.finish).map((id) => {
      return { box: kit[id], id, src: `donut-${id}` };
    });
  }

  // The donut shop's parts of the service (see the top of service.js): the
  // tea shop's pantry, then the fryer's sign and toast, and a donut still
  // to finish.
  const hooks = {
    stoveSign: (st, left) => {
      return { fried: "🍩 ready to lift out", frying: `♨ frying ${left}s` }[st.phase];
    },
    stoveToast: (st) => {
      return st.phase === "fried" ? `${AA.data.recipes[st.recipe].name} is golden. Lift it out at the fryer.` : null;
    },
    unfinished: (recipeId, name) => {
      return `${AA.data.recipes[recipeId].finish} it at the finishing bench first, then bring it to ${name}.`;
    }
  };

  AA.shopLayouts = Object.assign(AA.shopLayouts || {}, {
    donutshop: {
      art: "donutshop.jpg",
      backDoor: { faceAt: { x: 73, y: 24 }, x: 73, y: 32 },
      blocks,
      chalk: { height: "2.6%", left: "29.3%", top: "7.6%", width: "8.2%" },
      cls: "cafe donutshop",
      door,
      fixtures,
      floor,
      // [left, top, width, height] in stage percent, then depth: the wing's
      // base, so whoever is behind it is drawn behind it.
      fronts: { casewing: [59.375, 27.083, 9.23, 16.016, 43] },
      get hooks() {
        return Object.assign({}, AA.shop.pantryHooks, hooks);
      },
      kit: drawn,
      menuAt: { x: 25, y: 56 },
      // The menu can also be changed from the kitchen side, standing at the
      // counter just behind the stand. Reach is measured with y squashed by
      // the stage aspect (0.56), so r 2.5 covers only y 35 to the counter:
      // the back half of the kitchen strip (benches at y 33) is out of reach.
      menuBehind: { r: 2.5, x: 25.5, y: 39.5 },
      name: () => {
        return AA.save.shopName(AA.state, "donut");
      },
      start: behind,
      stations: [
        { at: shelf, look: { x: 55.7, y: 24 }, id: "shelf", name: "Shelf", r: 5.5, tagUp: 12,
          closed: "The shelf. Once you're open, gather each order's ingredients here." },
        { at: mix, look: { x: 44.4, y: 24 }, id: "mix", name: "Mixing bench", r: 4.5, tagUp: 12,
          closed: "The mixing bench. Once you're open, mix the batter and deposit the rings here." },
        { at: fry, look: { x: 33.4, y: 24 }, id: "fry", name: "Fryer", r: 5, tagUp: 14,
          closed: "The fryer. Once you're open, fry each donut here and lift it out when it's golden." },
        { at: finish, look: { x: 22.2, y: 24 }, id: "finish", name: "Finishing bench", r: 5, tagUp: 11,
          closed: "The finishing bench. Once you're open, glaze, dip, roll, dust or fill each donut here." }
      ],
      // `stove` is the fryer, for the service's sign over it.
      spots: { behind, counter, door, finish, fry, mix, pass, seats, shelf, stove: fry },
      title: "Your donut shop"
    }
  });

  AA.scenes.donutshop = {
    enter: () => {
      AA.shop.enterShop("donutshop");
    }
  };
  // The layout is exposed for checks, like the grocery's.
  AA.donutLayout = { blocks, finish, floor, fry, kit, mix, seats, shelf };
})();
