// The districts: one entry per shop the player can run, with everything
// that differs between them outside the kitchen and the game data. Rules,
// saving, travel, Victoria's office, the stores, the robots' shops and the
// staff's small talk all read their facts from here, so a new district is a
// new entry (plus its data in shopdata.js and its kitchen plug-in), not an
// edit in every file. Loaded first: nothing here needs the other modules.
// Each entry:
// - `id` (the district's key everywhere) and `level` (the level that opens
//   it); `planned` districts are not open yet: they are left out of every
//   list the game uses (travel, levels, moving up, saves), see enabled();
// - `saveKey`: where its shop lives in the save (null for the tea shop,
//   whose fields are the save's own) and `nameKey`/`defaultName` for its
//   name;
// - `street`, `shop` (what the shop is called in sentences), `scene` (its
//   shop scene in AA.scenes), `kitchenKind` (its AA.rules kitchen plug-in),
//   `rival` (the robots' shop), `loan` (Victoria's loan for it);
// - `grocery` and `rivalShop`: the store's and the robots' shop's name, art,
//   sign and room (grocery.js and aicafe.js keep the rooms' geometry);
// - `start`: a fresh shop's approved recipes, menu, notes and any `extra`
//   fields (save.js freshShop);
// - `locked`: why it can't be visited yet, when that is not the usual
//   "pay off the last shop's loan" (see lockedWhy);
// - `talk`: what people say there (Victoria's briefing and welcome when it
//   opens, her line when it overtakes the robots and how she tastes a new
//   recipe, the advance and outfit lines, the staff's and the robots' small
//   talk).
(function () {
  const AA = (window.AA = window.AA || {});

  const all = [
    {
      defaultName: "Pour Choice",
      grocery: { art: "grocery.jpg", name: "Leaf & Bean Provisions", place: "grocery", room: "shared", sign: "sign neon" },
      here: "Your tea shop",
      id: "tea",
      kitchenKind: "tea",
      level: 1,
      loan: 300,
      nameKey: "cafeName",
      rival: "Circuit Café",
      rivalShop: { art: "aicafe.jpg", fronts: "aicafe-front", place: "aicafe", room: "cafe", sign: "sign neon" },
      saveKey: null,
      scene: "cafe",
      shop: "tea shop",
      start: { approved: ["greenTea"], menu: ["greenTea"], notes: ["blackTea"] },
      street: "Steeple Steep Quarter",
      talk: {
        faster: "Grinding, boiling and steeping are",
        ours: "little tea shop",
        robots: {
          chef: [
            "ALL RECIPES ARE STORED IN MY MEMORY BANKS. NONE ARE SHARED.",
            "STEEP TIME: 180.00 SECONDS. DEVIATION: ZERO.",
            "I DO NOT TASTE. I MEASURE."
          ],
          waiter: [
            "PLEASE ORDER FROM THE HOST-BOT. I WILL BRING YOUR DRINK.",
            "TABLES ARE WIPED EVERY 4.5 MINUTES.",
            "TIPPING IS NOT REQUIRED. I HAVE NO POCKETS."
          ]
        },
        spend: "Spend it on good leaves.",
        staff: {
          cashier: [
            "The till's counted and ready. Open up whenever you like.",
            "I keep the coins sorted by size. It's very satisfying.",
            "Busy day yesterday! I could get used to this."
          ],
          chef: [
            "Water's on. Leaves are ground. Just say the word.",
            "Mind the stove, the left burner runs hot.",
            "Hand-made, every cup. That's the rule in my kitchen."
          ],
          waitress: [
            "Leave the cups on the pass and I'll have them on the tables before they cool.",
            "A warm smile with every cup. That's half the tea, I always say.",
            "Someone asked if we were a robot café. I laughed for a minute."
          ]
        },
        taste: "*sip* ... Oh, that's lovely.",
        verb: "brew",
        won: "Real hands, real leaves, real conversations. People noticed. I'm proud of you."
      }
    },
    {
      defaultName: "Round Here",
      grocery: {
        art: "donutgrocery.jpg", name: "Glaze & Grain Supply", place: "donutgrocery", room: "shared", sign: "sign neon rose"
      },
      id: "donut",
      kitchenKind: "donut",
      level: 2,
      loan: 500,
      locked: "It opens at Level 2: pay off Victoria's loan, hire a waitress, a cashier " +
        "and a chef, then ask Victoria to move up a level.",
      nameKey: "donutName",
      rival: "Circuit Donuts",
      rivalShop: { art: "aidonutshop.jpg", fronts: "aidonut-front", place: "aidonutshop", room: "cafe", sign: "sign neon rose" },
      saveKey: "donut",
      scene: "donutshop",
      shop: "donut shop",
      start: { approved: ["cakeDonut"], menu: ["cakeDonut"], notes: ["classicGlazed"] },
      street: "Sugarloop Lane",
      talk: {
        briefing: (v, s, loan) => {
          return [
            v(`You did it, ${s.name}. The loan is paid, your team runs the tea shop, and the robots are worried.`),
            v("So worried, they've opened a second shop: Circuit Donuts, on Sugarloop Lane. Same robots, new trick."),
            v("Which is why we're opening a donut shop of our own, right across the lane. Hand-mixed, hand-fried, hand-glazed."),
            v("It comes with a batter mixer, a ring dropper, a small fryer and a glaze rack. " +
              "Every donut goes from the shelf to the mixer, the fryer, then the finishing bench."),
            v(`All that costs money, so it's a fresh loan: $${loan}. ` +
              "It has to be paid off before we talk about growing again."),
            v("Your tea shop carries on just as it is. The money is shared, but each shop has its own pantry, menu, staff and reputation."),
            v("Plain sugar-dusted cake donuts are approved already. Bring me a classic glazed donut and I'll approve that too."),
            v("First things first. What will you call it?")
          ];
        },
        welcome: (v, name) => {
          return [
            v(`${name}. I like it. Welcome to Level 2.`),
            v("Use Travel to pick a district at the top: Steeple Steep Quarter for tea, Sugarloop Lane for donuts. " +
              "Buy your flour, eggs and sugar at the Supply Store there.")
          ];
        },
        faster: "Mixing, frying and finishing are",
        robots: {
          chef: [
            "ALL RECIPES ARE STORED IN MY MEMORY BANKS. NONE ARE SHARED.",
            "FRY TIME: 90.00 SECONDS PER SIDE. DEVIATION: ZERO.",
            "I DO NOT TASTE. I MEASURE THE GLAZE."
          ],
          waiter: [
            "PLEASE ORDER FROM THE HOST-BOT. I WILL BRING YOUR DONUT.",
            "NAPKINS ARE ISSUED AT A RATE OF ONE PER DONUT.",
            "TIPPING IS NOT REQUIRED. I HAVE NO POCKETS."
          ]
        },
        spend: "Spend it on good flour.",
        staff: {
          cashier: [
            "The till's counted and the napkins are stacked. Open up whenever you like.",
            "Someone tried to pay in sprinkles yesterday. I said no. Mostly.",
            "Busy day yesterday! I could get used to this."
          ],
          chef: [
            "Fryer's hot. Batter's resting. Just say the word.",
            "Never crowd the fryer. Three at a time, no more.",
            "Hand-made, every donut. That's the rule in my kitchen."
          ],
          waitress: [
            "Leave the donuts on the pass and I'll have them out while they're warm.",
            "A smile with every donut. That's half the sugar, I always say.",
            "Someone asked if we were a robot shop. I laughed for a minute."
          ]
        },
        taste: "*bite* ... Mmm, still warm.",
        verb: "make",
        won: "Real hands, real batter, real conversations. Sugarloop Lane noticed. I'm proud of you."
      }
    },
    {
      defaultName: "Crumbs Up",
      grocery: {
        art: "sandwichgrocery.jpg", name: "Crust & Cut Supply", place: "sandwichgrocery", room: "shared", sign: "sign neon gold"
      },
      id: "sandwich",
      kitchenKind: "sandwich",
      level: 3,
      loan: 750,
      nameKey: "sandwichName",
      rival: "Circuit Subs",
      rivalShop: {
        art: "aisandwichshop.jpg", fronts: "aisandwich-front", place: "aisandwichshop", room: "cafe", sign: "sign neon gold"
      },
      saveKey: "sandwich",
      scene: "sandwichshop",
      shop: "sandwich shop",
      start: { approved: ["cheeseSandwich"], menu: ["cheeseSandwich"], notes: ["hamCheese"] },
      street: "Rye Street",
      talk: {
        briefing: (v, s, loan) => {
          return [
            v(`Look at you, ${s.name}. Two shops, two full teams, and not a penny owed. The robots have noticed.`),
            v("They've opened a third: Circuit Subs, on Rye Street. Robot arms, conveyor toasters, the lot."),
            v("So we're opening a sandwich shop across the street. Bread baked on the spot, everything sliced by hand."),
            v("It's a different kitchen. As soon as you open, bake the bread in the bread oven and fill the cheese tray " +
              "and the veg case from the fridge. Keep them topped up all day: that's your job, even once you have staff."),
            v("Every sandwich is built along the front counter, right to left: the cutting board, the meat, the cheese, " +
              "then the veg. A swinging door is the only way in and out of the kitchen."),
            v("You get one tool for each station to start: a bread knife, a carving knife, a cheese wire and a veg knife. " +
              "Better ones replace them as the shop grows."),
            v(`All that costs money, so it's another fresh loan: $${loan}. The other shops carry on as they are, ` +
              "with their own pantries, menus, staff and reputations."),
            v("Cheese sandwiches are approved already. Bring me a ham and cheese and I'll approve that too."),
            v("Now. What will you call it?")
          ];
        },
        welcome: (v, name) => {
          return [
            v(`${name}. I like it. Welcome to Level 3.`),
            v("Rye Street is at the top of the Travel menu now. Buy bread flour and cheddar at Crust & Cut Supply there.")
          ];
        },
        faster: "Baking and every counter step are",
        robots: {
          chef: [
            "ALL RECIPES ARE STORED IN MY MEMORY BANKS. NONE ARE SHARED.",
            "SLICE THICKNESS: 2.00 MILLIMETRES. DEVIATION: ZERO.",
            "I DO NOT TASTE. I MEASURE THE MUSTARD."
          ],
          waiter: [
            "PLEASE ORDER FROM THE HOST-BOT. I WILL BRING YOUR SANDWICH.",
            "CRUSTS ARE REMOVED ON REQUEST. REQUESTS ARE LOGGED.",
            "TIPPING IS NOT REQUIRED. I HAVE NO POCKETS."
          ]
        },
        spend: "Spend it on good bread flour.",
        staff: {
          cashier: [
            "The till's counted and the paper bags are folded. Open up whenever you like.",
            "Someone asked for a sandwich with no bread. I said that's a salad, love.",
            "Busy day yesterday! I could get used to this."
          ],
          chef: [
            "Knives are sharp. Trays are clean. Just keep that bread coming.",
            "Right to left, every time: bread, meat, cheese, veg. Never the other way.",
            "Hand-made, every sandwich. That's the rule in my kitchen."
          ],
          waitress: [
            "Leave the sandwiches on the pass and I'll have them through that door in a flash.",
            "That swinging door and I have an understanding. Mostly.",
            "Someone asked if we were a robot shop. I laughed for a minute."
          ]
        },
        taste: "*bite* ... Mmm, lovely and fresh.",
        verb: "make",
        won: "Real hands, real bread, real conversations. Rye Street noticed. I'm proud of you."
      }
    },
    {
      defaultName: "Fired Up",
      grocery: { art: "pizzagrocery.jpg", name: "Nova Pantry", place: "pizzagrocery", room: "nova", sign: "sign neon cyan" },
      id: "pizza",
      kitchenKind: "pizza",
      level: 4,
      loan: 1000,
      nameKey: "pizzaName",
      rival: "Circuit Slice",
      rivalShop: { art: "aipizzashop.jpg", fronts: "aipizza-front", place: "aipizzashop", room: "slice", sign: "sign neon cyan" },
      saveKey: "pizza",
      scene: "pizzashop",
      shop: "pizza shop",
      // Its counter bins (portions of each item, taken from stock) stay
      // filled between days.
      start: { approved: ["margherita"], extra: { bins: {} }, menu: ["margherita"], notes: ["pepperoni"] },
      street: "Ember Row",
      talk: {
        briefing: (v, s, loan) => {
          return [
            v(`Three shops, ${s.name}, three full teams, and every penny paid back. The robots have had a meeting about you.`),
            v("Their answer is Circuit Slice, on Ember Row. Robot arms, conveyor ovens, sauce sprayed in perfect spirals."),
            v("So we're opening a pizzeria across the road. Every base stretched by hand, baked in a real fire."),
            v("Talk to each customer at the register, then go to the menu card beside it. It starts the oldest order and " +
              "shows you its recipe card."),
            v("Then along the counter: pick the right dough from the dough case, then the sauce and the cheese at the tubs. " +
              "Grab the wrong one and it's wasted, so read the card."),
            v("Toppings next: every vegetable on the card first, then the meats. Then carry it to the oven, and serve it " +
              "through the swinging doors once it's baked."),
            v("You get a rolling pin, a wooden sauce spoon, a rocker knife and a wood-fired oven to start. Better ones " +
              "replace them as the shop grows. Each bin on the counter fills itself from the stock you buy."),
            v(`A bigger shop, a bigger loan: $${loan}. The other shops carry on as they are, with their own stock, menus, ` +
              "staff and reputations."),
            v("Margheritas are approved already. Bring me a pepperoni and I'll approve that too."),
            v("Now. What will you call it?")
          ];
        },
        welcome: (v, name) => {
          return [
            v(`${name}. I like it. Welcome to Level 4.`),
            v("Ember Row is in the Travel menu now. Buy classic dough, tomato sauce and mozzarella at Nova Pantry there.")
          ];
        },
        faster: "The dough, the sauce, the cheese and the toppings are",
        robots: {
          chef: [
            "ALL RECIPES ARE STORED IN MY MEMORY BANKS. NONE ARE SHARED.",
            "SAUCE SPIRAL: 7.00 TURNS. DEVIATION: ZERO.",
            "I DO NOT TASTE. I COUNT THE PEPPERONI."
          ],
          waiter: [
            "PLEASE ORDER FROM THE HOST-BOT. I WILL BRING YOUR PIZZA.",
            "EACH PIZZA IS CUT INTO 8.00 SLICES. OTHER NUMBERS ARE NOT SUPPORTED.",
            "TIPPING IS NOT REQUIRED. I HAVE NO POCKETS."
          ]
        },
        spend: "Spend it on good dough.",
        staff: {
          cashier: [
            "The till's counted and the pizza boxes are folded. Open up whenever you like.",
            "Someone asked for pineapple. I said we'd think about it. We won't.",
            "Busy night yesterday! I could get used to this."
          ],
          chef: [
            "The oven's hot and the bins are full. Bring on the orders.",
            "Dough, sauce, cheese, vegetables, then the meat. Never the other way round.",
            "Hand-stretched, every base. That's the rule in my kitchen."
          ],
          waitress: [
            "Leave the pizzas on the pass and I'll have them through those doors while they're bubbling.",
            "Those swinging doors and I have an understanding. Mostly.",
            "Someone asked if we were a robot shop. I laughed for a minute."
          ]
        },
        taste: "*bite* ... Mmm, lovely and fresh.",
        verb: "make",
        won: "Real hands, real dough, real conversations. Ember Row noticed. I'm proud of you."
      }
    },
    {
      // Level 5, the fine-dining restaurant: planned, not open. Only what
      // the seams need to know is filled in; everything players would see
      // (names, street, rival, store, menu, loan, talk) is still to be
      // decided (see FINE_DINING_FOUNDATION.md). Being `planned`, it is in
      // no travel menu, level list, move-up or save.
      id: "fine",
      kitchenKind: "fine",
      level: 5,
      nameKey: "fineName",
      planned: true,
      saveKey: "fine"
    }
  ];

  // The districts players can reach, in level order.
  function enabled() {
    return all.filter((d) => {
      return !d.planned;
    });
  }

  function get(id) {
    return all.find((d) => {
      return d.id === id;
    }) || null;
  }

  // The open district that a level opens, or null (Level 5 while the fine
  // dining restaurant is only planned).
  function atLevel(level) {
    return enabled().find((d) => {
      return d.level === level;
    }) || null;
  }

  // Open districts whose shop is kept in its own part of the save (every
  // one after the tea shop).
  function inSave() {
    return enabled().filter((d) => {
      return Boolean(d.saveKey);
    });
  }

  // The district the player is in now (the tea district before a game).
  function here() {
    return get(AA.district ? AA.district() : "tea") || get("tea");
  }

  // Why `d` can't be visited until its level: its own words, else the shop
  // before it must pay its loan and fill its team.
  function lockedWhy(d) {
    if (d.locked) {
      return d.locked;
    }
    const prev = atLevel(d.level - 1);
    return `It opens at Level ${d.level}: pay off the ${prev.shop}'s loan, hire its waitress, cashier ` +
      "and chef, then ask Victoria to move up a level.";
  }

  AA.districts = { all, atLevel, enabled, get, here, inSave, lockedWhy };
})();
