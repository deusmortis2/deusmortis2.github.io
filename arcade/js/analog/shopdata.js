// The game data of every district after the tea shop: each one's
// ingredients, equipment, recipes, notes, robot menu, rival, kitchen
// times, staff and wording, handed to AA.addDataset (data.js), which builds
// the district's AA.data from the tea shop's with these parts swapped in.
// Its facts (street, store, rival's name, loan, kitchen) come from
// AA.districts (`here`).
(function () {
  const AA = (window.AA = window.AA || {});

  // The same three applicants for each job as in the tea shop, with their
  // own strengths in the donut shop (see the perk notes beside `staff`).
  const donutStaff = {
    waitress: [
      { id: "c1", wage: 4, perks: { patience: 1.2, tip: 1 }, work: { delay: 600, speed: 16 },
        strength: "Knows the regulars: +$1 tip from every happy customer, and customers wait 20% longer.",
        pitch: "Half of Sugarloop Lane buys a donut on the way to work. I know every one of them by name." },
      { id: "c8", wage: 4, perks: { guests: 3 }, work: { delay: 1100, speed: 15 },
        strength: "Brings a crowd: 3 more customers every day, but stops to chat at every table.",
        pitch: "My whole study group has a sweet tooth. And their flatmates. And their flatmates' friends." },
      { id: "c15", wage: 2, perks: { rep: 1 }, work: { delay: 2000, speed: 10 },
        strength: "Cheap, and the children love her jokes: +1 reputation per happy customer, but slow.",
        pitch: "Why did the donut go to the dentist? It needed a filling! I've got hundreds of these." }
    ],
    cashier: [
      { id: "c2", wage: 4, perks: { sale: 2 }, work: { delay: 2000, speed: 14 },
        strength: "Sells by the dozen: +$2 on each sale, but slow at the till.",
        pitch: "Nobody leaves with one donut when I'm on the till. Why have one when you can have a box?" },
      { id: "c4", wage: 2, perks: { guests: 1, slip: 0.2 }, work: { delay: 3500, speed: 12 },
        strength: "Cheap, and a bit better with change here: about 1 sale in 5 comes up $1 short. " +
          "Brings a bandmate in every day.",
        pitch: "Donuts are round, coins are round. I've got a good feeling about this. My drummer will come too." },
      { id: "c10", wage: 4, perks: { rep: 2 }, work: { delay: 1800, speed: 14 },
        strength: "Chats with everyone: +2 reputation per happy customer, but no extra tips.",
        pitch: "I'll tell every customer where the flour comes from. They'll leave knowing us by name." }
    ],
    chef: [
      { id: "c14", wage: 2, perks: { stationTime: { finish: 0.5 } }, work: { delay: 2200, speed: 10 },
        strength: "Cheap, and a painter: glazing, dipping and dusting take half the time, but slow at everything else.",
        pitch: "A glaze is just paint you can eat. I could do these with my eyes shut. The frying I'll learn." },
      { id: "c5", wage: 4, perks: { stationTime: { mix: 0.5 }, time: 1.2 }, work: { delay: 500, speed: 15 },
        strength: "A fast mixer: mixing takes half the time, and customers wait 20% longer.",
        pitch: "I can mix a batch of batter before the fryer's even warm. You'll never wait on me." },
      { id: "c3", wage: 5, perks: { stationTime: { fry: 0.5 } }, work: { delay: 900, speed: 9 },
        strength: "Keeps the fryer hot: frying takes half the time, but she walks slowly.",
        pitch: "I fried donuts at the fair every summer for forty years, dear. Hot oil holds no fear for me." }
    ]
  };

  // Sugarloop Lane, the donut district (Level 2). The donut shop runs on the
  // same rules as the tea shop, with its own pantry, equipment, recipes,
  // notes, staff and loan, so this is the tea data with the shop's own
  // parts swapped in. Every donut walks the four stations along the back
  // wall: the shelf (gather), the mixing bench (mix and deposit, a timed
  // step like grinding), the fryer (runs by itself, like the stove) and the
  // finishing bench (glaze, dip, dust or fill, timed). `finish` names the
  // finishing step and `finishSteps` how many parts it has (each takes
  // `kitchen.finishMs`).
  AA.addDataset("donut", (base, here) => {
    const ingredients = {
      flour: { name: "Flour", pack: 6, price: 2, start: true, icon: "🌾" },
      eggs: { name: "Eggs", pack: 6, price: 2, start: true, icon: "🥚" },
      sugar: { name: "Sugar", pack: 10, price: 1, start: true, icon: "🧂" },
      cinnamon: { name: "Cinnamon", pack: 6, price: 2, icon: "🌰" },
      cocoa: { name: "Cocoa", pack: 6, price: 2, icon: "🍫" },
      sprinkles: { name: "Sprinkles", pack: 6, price: 2, icon: "🌈" },
      maple: { name: "Maple syrup", pack: 5, price: 2, icon: "🍁" },
      honey: { name: "Honey", pack: 6, price: 2, icon: "🍯" },
      jam: { name: "Strawberry jam", pack: 5, price: 2, icon: "🍓" },
      custard: { name: "Custard", pack: 5, price: 3, icon: "🍮" },
      matcha: { name: "Matcha powder", pack: 5, price: 4, icon: "🍵" },
      milk: { name: "Milk", pack: 6, price: 2, icon: "🥛" }
    };
    // `station` is where it stands in the shop; `obsoleteBy` lists the
    // tools that make it pointless (it leaves the store once one is owned).
    const equipment = {
      hobart: { name: "Batter Mixer", price: 0, owned: true, station: "mix",
        desc: "Mixes the batter. Comes with the shop." },
      vevor: { name: "Ring Dropper", price: 0, owned: true, station: "mix",
        desc: "Drops rings of batter by hand. Slow and steady." },
      avalon: { name: "Small Fryer", price: 0, owned: true, station: "fry",
        desc: "Fries the donuts. Slowly." },
      adcraft: { name: "Glaze Rack", price: 0, owned: true, station: "finish",
        desc: "Where every donut is glazed, dipped, rolled and dusted." },
      sephra: { name: "Fast Dropper", price: 11, served: 4, station: "mix",
        obsoleteBy: ["belshawK", "belshawF"],
        desc: "Quicker rings of batter: mixing takes less time than with the Ring Dropper." },
      empura: { name: "Double Fryer", price: 14, served: 6, station: "fry", obsoleteBy: ["comstock"],
        desc: "Two baskets: fries much faster than the Small Fryer." },
      channelRack: { name: "Display Rack", price: 15, served: 10, station: "finish", tip: 1,
        desc: "Neat racks for pretty service. +$1 tip from happy customers." },
      belshawK: { name: "Ring Machine", price: 18, served: 12, station: "mix",
        obsoleteBy: ["belshawF"], desc: "Faster still at the mixing bench." },
      linder: { name: "Piping Bag", price: 13, served: 12, station: "finish",
        desc: "Pipes jam and custard into donuts. Needed for filled donuts." },
      comstock: { name: "Turbo Fryer", price: 32, served: 18, station: "fry",
        desc: "The fastest fryer there is. Replaces the others." },
      belshawF: { name: "Donut Robot", price: 30, served: 22, station: "mix",
        desc: "Near-instant rings of batter. Replaces the mixer and the other droppers." }
    };
    const jobs = {
      finish: { name: "a glazing screen", tools: ["adcraft"] },
      fry: { name: "a fryer", tools: ["comstock", "empura", "avalon"] },
      mix: { name: "a mixer and depositor", tools: ["belshawF", "belshawK", "sephra", "vevor"] }
    };
    const plain = ["flour", "eggs", "sugar"];
    const all = ["mix", "fry", "finish"];
    const recipes = {
      cakeDonut: { name: "Sugar-Dusted Cake Donut", price: 3, ings: plain, tools: all, finish: "Dust", finishSteps: 1 },
      classicGlazed: { name: "Classic Glazed", price: 3, ings: plain, tools: all, finish: "Glaze", finishSteps: 1 },
      cinnamonSugar: { name: "Cinnamon Sugar", price: 4, ings: plain.concat(["cinnamon"]), tools: all,
        finish: "Roll", finishSteps: 1 },
      chocolateGlazed: { name: "Chocolate Glazed", price: 4, ings: plain.concat(["cocoa"]), tools: all,
        finish: "Dip", finishSteps: 1 },
      sprinkleRing: { name: "Sprinkle Ring", price: 5, ings: plain.concat(["cocoa", "sprinkles"]), tools: all,
        finish: "Dip and sprinkle", finishSteps: 2 },
      mapleBar: { name: "Maple Bar", price: 5, ings: plain.concat(["maple"]), tools: all, finish: "Glaze", finishSteps: 1 },
      honeyDip: { name: "Honey Dip", price: 6, ings: plain.concat(["honey"]), tools: all, finish: "Dip", finishSteps: 1 },
      jamFilled: { name: "Jam-Filled", price: 6, ings: plain.concat(["jam"]), tools: all.concat(["linder"]),
        finish: "Fill and dust", finishSteps: 2 },
      bostonCream: { name: "Boston Cream", price: 8, ings: plain.concat(["custard", "cocoa"]),
        tools: all.concat(["linder"]), finish: "Fill and dip", finishSteps: 2 },
      matchaGlazed: { name: "Matcha Glazed", price: 8, ings: plain.concat(["matcha", "milk"]), tools: all,
        finish: "Glaze", finishSteps: 1 }
    };
    const notes = {
      classicGlazed: { served: 0, unlocks: [],
        text: "Victoria: \"A classic glaze is what every donut shop is judged on. Bring me one and I'll approve it.\"" },
      cinnamonSugar: { served: 1, unlocks: ["cinnamon"],
        text: "A jogger: \"Roll a warm donut in cinnamon sugar. That's the smell of Saturday morning.\"" },
      chocolateGlazed: { served: 3, unlocks: ["cocoa"],
        text: "A schoolteacher: \"Dip the top in chocolate and I'd be in here every break.\"" },
      sprinkleRing: { served: 6, unlocks: ["cocoa", "sprinkles"],
        text: "A little girl: \"Chocolate on top and LOTS of sprinkles. Rainbow ones!\"" },
      mapleBar: { served: 8, unlocks: ["maple"],
        text: "A lumberjack: \"A maple glaze, thick and shiny. Reminds me of home.\"" },
      honeyDip: { served: 11, unlocks: ["honey"],
        text: "A beekeeper: \"Dip the whole donut in warm honey. Sticky fingers are worth it.\"" },
      jamFilled: { served: 14, unlocks: ["jam"],
        text: "A grandad: \"A proper jam donut: strawberry jam piped right in the middle, sugar on top.\"" },
      bostonCream: { served: 18, unlocks: ["custard", "cocoa"],
        text: "A tourist: \"Custard piped inside and chocolate on top. That's a Boston cream.\"" },
      matchaGlazed: { served: 22, unlocks: ["matcha", "milk"],
        text: "A designer: \"A matcha glaze made with milk. Green, glossy and not too sweet.\"" }
    };
    const aiMenu = [
      { id: "byteGlaze", name: "Byte Glaze", price: 5, note: "mapleBar",
        insight: "A long bar with a thick maple glaze. The robots sell a lot of these." },
      { id: "loopProtocol", name: "Loop Protocol", price: 5, note: "sprinkleRing",
        insight: "A chocolate-dipped ring covered in sprinkles. The children's favourite." },
      { id: "servoCream", name: "Servo Cream", price: 7, note: "bostonCream",
        insight: "Custard piped inside and a chocolate dip on top: a Boston cream." },
      { id: "matrixMatcha", name: "Matrix Matcha", price: 7, note: "matchaGlazed",
        insight: "A matcha glaze, smoothed with milk. Mild and very green." }
    ];
    // On about one service day in five (`matchChance`) Circuit Donuts gains
    // exactly what the player gained that day, even after a perfect day.
    const rival = { growth: 3, matchChance: 0.2, name: here.rival, startRep: 40 };
    // Mixing keeps the player at the bench for `mixMs` (by the best
    // depositor owned) and finishing for `finishMs` a part; frying runs by
    // itself for `fryMs` (by the best fryer).
    const kitchenTimes = Object.assign({}, base.kitchen, {
      finishMs: 1400,
      fryMs: { avalon: 4000, comstock: 1200, empura: 2500 },
      mixMs: { belshawF: 250, belshawK: 700, sephra: 1100, vevor: 1600 }
    });
    const topics = Object.assign({}, base.chat.topics, {
      tea: {
        hit: "Ooh, tell me more! I love hearing how they're made. I'll try that one next time.",
        label: "Talk about the donuts",
        miss: "Right. I just like something sweet, really.",
        say: "The batter's mixed fresh every morning. Next time, try one with a maple glaze."
      }
    });
    // Staff stand at their own posts in the donut shop.
    const posts = {
      cashier: { post: { x: 29.4, y: 39.3 }, till: { x: 29.4, y: 39.3 } },
      chef: { post: { x: 39, y: 34 } },
      waitress: { post: { x: 71, y: 36 } }
    };
    // Donut shop wording for the staff's grievances. Same ids, costs and
    // loyalty as the tea shop's: only the words change, answer by answer.
    // Its wording for the staff's grievances (see shopLoyalty in data.js).
    const gripes = {
      burn: "I splashed hot oil on my hand at the fryer again. It spits every time a batch goes in.",
      credit: "fried",
      dropped: "plate of donuts",
      gloves: "fryer",
      heat: "That fryer turns the kitchen into an oven by the afternoon. I'm wilting back here.",
      shoes: "My shoes have worn right through. I walk miles between the display case and the tables.",
      stale: { fresh: "batter", good: "bags", what: "flour has been lumpy" }
    };
    return {
      aiMenu, equipment, gripes, ingredients, jobs, kitchen: kitchenTimes,
      // The painted display case holds the whole menu: no menu board to buy.
      menuSlots: 5,
      notes, posts, recipes, rival, staff: donutStaff, topics,
      words: { cup: "🍩", item: "donut", items: "donuts", made: "made", pantry: "shelf", place: "donutshop", shop: "donut shop", stock: "batter" }
    };
  });

  // Rye Street's applicants: the same people again, with their own
  // strengths in the sandwich shop.
  const sandwichStaff = {
    waitress: [
      { id: "c1", wage: 4, perks: { patience: 1.4 }, work: { delay: 900, speed: 13 },
        strength: "Calm in the lunch rush: customers wait 40% longer, but she is the slowest through the door.",
        pitch: "Lunch rushes don't frighten me. I'll keep the queue smiling while the sandwiches come." },
      { id: "c8", wage: 4, perks: { guests: 2, premium: { add: 1, from: 8 } }, work: { delay: 600, speed: 16 },
        strength: "Brings the office crowd: 2 more customers a day, and +$1 on every sandwich of $8 or more.",
        pitch: "Everyone at my internship eats at their desk. I'll bring them here instead, big orders and all." },
      { id: "c15", wage: 2, perks: { drop: 0.125 }, work: { delay: 400, speed: 17 },
        strength: "Cheap and quick on the long table, but drops about 1 sandwich in 8 (made again free, which costs time).",
        pitch: "I'm SO fast. Plates, sandwiches, the lot. Well. Mostly the lot. Butter side up, usually." }
    ],
    cashier: [
      { id: "c2", wage: 4, perks: { sale: 1 }, work: { delay: 1200, speed: 14 },
        strength: "Adds a side: +$1 on each sale.",
        pitch: "Crisps? A pickle? A biscuit for later? Nobody says no when I ask nicely." },
      { id: "c4", wage: 2, perks: { slip: 0.25 }, work: { delay: 3000, speed: 12 },
        strength: "Cheap, but drums every order out on the counter: slow, and 1 sale in 4 comes up $1 short.",
        pitch: "Rye, two, three, four! Every order gets a beat. The change gets... roughly counted." },
      { id: "c10", wage: 4, perks: { patience: 1.15, rep: 1 }, work: { delay: 1500, speed: 14 },
        strength: "Remembers everyone's usual: +1 reputation per happy customer, and customers wait 15% longer.",
        pitch: "Turkey club, no onion, for the man in the green coat. I never forget an order." }
    ],
    chef: [
      { id: "c14", wage: 2, perks: { stationTime: { bread: 1.6, cheese: 1.6, meat: 1.6, veg: 0 } },
        work: { delay: 1600, speed: 11 },
        strength: "Cheap, and an artist with a knife: the vegetables are instant, but he is slow at the other stations.",
        pitch: "Slicing a tomato is just sculpture you can eat. Bread and meat? I'll get there." },
      { id: "c5", wage: 4, perks: { extraCheese: 0.25 }, work: { delay: 400, speed: 16 },
        strength: "Fast at every station, but uses an extra cheese portion about 1 time in 4.",
        pitch: "Quick hands, quick feet. And I believe in generous cheese. Very generous cheese." },
      { id: "c3", wage: 5, perks: { stationTime: { bread: 0.5, meat: 0.5 } }, work: { delay: 900, speed: 9 },
        strength: "An old-school deli hand: the bread and meat stations take half the time, but she walks slowly.",
        pitch: "I sliced pastrami behind a deli counter for thirty years, dear. Thin as paper, every time." }
    ]
  };

  // Rye Street, the sandwich district (Level 3). Same rules again, with a
  // kitchen of its own (rules "The sandwich kitchen", sandwichrules.js):
  // the player bakes the bread and fills the cheese and veg trays from the
  // fridge, then every sandwich is built along the front counter, right to
  // left: the cutting board (bread), the meat trays, the cheese tray and the
  // veg case, skipping the ones the recipe does not need (`stations`).
  // Ingredients with `fridge` live in the fridge (cheese or veg, `kind`);
  // the rest go on the shelf. Each station has one tool (`station`, `gen`):
  // buying the next generation replaces the old one.
  AA.addDataset("sandwich", (base, here) => {
    const ingredients = {
      breadFlour: { name: "Bread flour", pack: 2, price: 3, start: true, icon: "🌾" },
      cheddar: { name: "Cheddar", pack: 6, price: 3, start: true, icon: "🧀", fridge: true, kind: "cheese" },
      ham: { name: "Ham", pack: 5, price: 3, icon: "🍖" },
      lettuce: { name: "Lettuce", pack: 6, price: 2, icon: "🥬", fridge: true, kind: "veg" },
      tomato: { name: "Tomatoes", pack: 6, price: 2, icon: "🍅", fridge: true, kind: "veg" },
      bacon: { name: "Bacon", pack: 5, price: 3, icon: "🥓" },
      turkey: { name: "Turkey", pack: 5, price: 4, icon: "🦃" },
      roastBeef: { name: "Roast beef", pack: 5, price: 4, icon: "🥩" },
      onion: { name: "Onions", pack: 6, price: 2, icon: "🧅", fridge: true, kind: "veg" },
      salami: { name: "Salami", pack: 5, price: 4, icon: "🌭" },
      mozzarella: { name: "Mozzarella", pack: 5, price: 3, icon: "🧀", fridge: true, kind: "cheese" },
      peppers: { name: "Peppers", pack: 5, price: 2, icon: "🫑", fridge: true, kind: "veg" },
      chicken: { name: "Chicken", pack: 5, price: 4, icon: "🍗" },
      pesto: { name: "Pesto", pack: 6, price: 3, icon: "🌿" },
      pastrami: { name: "Pastrami", pack: 5, price: 5, icon: "🥩" },
      swiss: { name: "Swiss cheese", pack: 5, price: 4, icon: "🧀", fridge: true, kind: "cheese" },
      pickles: { name: "Pickles", pack: 6, price: 2, icon: "🥒", fridge: true, kind: "veg" }
    };
    // One tool per station, three generations each. Only the newest is kept
    // (rules buyEquipment): the older one leaves the shop and the store.
    const equipment = {
      breadKnife: { name: "Bread Knife", price: 0, owned: true, station: "bread", gen: 1,
        desc: "A serrated knife for slicing the loaves. Slow but sure." },
      carvingKnife: { name: "Carving Knife", price: 0, owned: true, station: "meat", gen: 1,
        desc: "Carves the meat by hand." },
      cheeseWire: { name: "Cheese Wire", price: 0, owned: true, station: "cheese", gen: 1,
        desc: "Cuts the cheese, one slice at a time." },
      vegKnife: { name: "Veg Knife", price: 0, owned: true, station: "veg", gen: 1,
        desc: "A chef's knife for the vegetables." },
      cheeseLever: { name: "Cheese Lever", price: 15, served: 5, station: "cheese", gen: 2,
        obsoleteBy: ["drumGrater"], desc: "A hinged cutter: the cheese station is quicker. Replaces the Cheese Wire." },
      slicingBox: { name: "Slicing Box", price: 16, served: 6, station: "bread", gen: 2,
        obsoleteBy: ["toaster"], desc: "A wooden guide for even slices: the bread station is quicker. Replaces the Bread Knife." },
      handSlicer: { name: "Hand Slicer", price: 18, served: 8, station: "meat", gen: 2,
        obsoleteBy: ["autoSlicer"], desc: "A hand-cranked deli slicer: the meat station is quicker. Replaces the Carving Knife." },
      mandoline: { name: "Mandoline", price: 17, served: 10, station: "veg", gen: 2,
        obsoleteBy: ["foodProcessor"], desc: "Thin, even slices: the veg station is quicker. Replaces the Veg Knife." },
      drumGrater: { name: "Drum Grater", price: 32, served: 16, station: "cheese", gen: 3,
        desc: "An electric drum grater: the cheese station is almost instant. Replaces the cheese tool." },
      toaster: { name: "Toaster", price: 36, served: 20, station: "bread", gen: 3, tip: 1,
        desc: "A conveyor toaster: the bread station is almost instant, and warm bread earns +$1 tip. Replaces the bread tool." },
      autoSlicer: { name: "Auto Slicer", price: 38, served: 24, station: "meat", gen: 3,
        desc: "An automatic deli slicer: the meat station is almost instant. Replaces the meat tool." },
      foodProcessor: { name: "Food Processor", price: 40, served: 26, station: "veg", gen: 3,
        desc: "Chops anything in a moment: the veg station is almost instant. Replaces the veg tool." }
    };
    const recipes = {
      cheeseSandwich: { name: "Cheese Sandwich", price: 5, ings: ["cheddar"], tools: [], stations: ["bread", "cheese"] },
      hamCheese: { name: "Ham & Cheese", price: 6, ings: ["ham", "cheddar"], tools: [],
        stations: ["bread", "meat", "cheese"] },
      veggieDelight: { name: "Veggie Delight", price: 6, ings: ["cheddar", "lettuce", "tomato"], tools: [],
        stations: ["bread", "cheese", "veg"] },
      blt: { name: "BLT", price: 7, ings: ["bacon", "lettuce", "tomato"], tools: [], stations: ["bread", "meat", "veg"] },
      turkeyClub: { name: "Turkey Club", price: 8, ings: ["turkey", "bacon", "cheddar", "lettuce"], tools: [],
        stations: ["bread", "meat", "cheese", "veg"] },
      roastBeef: { name: "Roast Beef & Onion", price: 8, ings: ["roastBeef", "onion"], tools: [],
        stations: ["bread", "meat", "veg"] },
      italianSub: { name: "Italian Sub", price: 9, ings: ["salami", "mozzarella", "peppers"], tools: [],
        stations: ["bread", "meat", "cheese", "veg"] },
      chickenPesto: { name: "Chicken Pesto", price: 10, ings: ["chicken", "mozzarella", "tomato", "pesto"], tools: [],
        stations: ["bread", "meat", "cheese", "veg"] },
      pastrami: { name: "Pastrami on Rye", price: 11, ings: ["pastrami", "swiss", "pickles"], tools: [],
        stations: ["bread", "meat", "cheese", "veg"] }
    };
    const notes = {
      hamCheese: { served: 0, unlocks: ["ham"],
        text: "Victoria: \"Ham and cheese is the sandwich every deli is judged on. Bring me one and I'll approve it.\"" },
      veggieDelight: { served: 2, unlocks: ["lettuce", "tomato"],
        text: "A gardener: \"Cheddar, crisp lettuce and a ripe tomato. Who needs meat?\"" },
      blt: { served: 4, unlocks: ["bacon", "lettuce", "tomato"],
        text: "A night-shift nurse: \"Bacon, lettuce and tomato. A BLT fixes any morning.\"" },
      turkeyClub: { served: 7, unlocks: ["turkey", "bacon", "lettuce"],
        text: "A banker: \"Turkey, bacon, cheddar and lettuce, stacked high. A proper club.\"" },
      roastBeef: { served: 10, unlocks: ["roastBeef", "onion"],
        text: "A builder: \"Thick roast beef and sliced onion. That'll get me through the afternoon.\"" },
      italianSub: { served: 13, unlocks: ["salami", "mozzarella", "peppers"],
        text: "A tourist: \"Salami, mozzarella and roasted peppers in a long roll. Like home.\"" },
      chickenPesto: { served: 17, unlocks: ["chicken", "mozzarella", "tomato", "pesto"],
        text: "A cyclist: \"Chicken, mozzarella, tomato and a swipe of pesto. Fresh and filling.\"" },
      pastrami: { served: 21, unlocks: ["pastrami", "swiss", "pickles"],
        text: "An old deli man: \"Pastrami on rye with Swiss and a pickle. Nothing else comes close.\"" }
    };
    const aiMenu = [
      { id: "byteClub", name: "Byte Club", price: 9, note: "turkeyClub",
        insight: "Turkey, bacon, cheddar and lettuce, stacked in perfect layers. A turkey club." },
      { id: "serverSub", name: "Server Sub", price: 9, note: "italianSub",
        insight: "Salami, mozzarella and peppers in a long roll. An Italian sub." },
      { id: "kernelMelt", name: "Kernel Melt", price: 6, note: "veggieDelight",
        insight: "A melted cheese toastie with lettuce and tomato on the side. Cheese and salad must sell well." },
      { id: "pastramiProtocol", name: "Pastrami Protocol", price: 11, note: "pastrami",
        insight: "Pastrami on rye with Swiss cheese and pickles. The robots' best seller." }
    ];
    // Circuit Subs starts at 50 and grows a little faster than the others
    // (`extra` on top of the usual overnight gain). On about 3 service days
    // in 10 (`matchChance`) it gains exactly what the player gained instead.
    const rival = { extra: 1, growth: 4, matchChance: 0.3, name: here.rival, startRep: 50 };
    // Each station step takes `stepMs` by its tool's generation; the bread
    // oven bakes `batch` breads in `bakeMs`; the board, cheese tray and veg
    // case hold `trayMax` portions each.
    const kitchenTimes = Object.assign({}, base.kitchen, {
      bakeMs: 10000,
      batch: 6,
      stepMs: { 1: 2000, 2: 1200, 3: 500 },
      trayMax: 6
    });
    const topics = Object.assign({}, base.chat.topics, {
      tea: {
        hit: "Ooh, tell me more! I love hearing how they're made. I'll try that one next time.",
        label: "Talk about the sandwiches",
        miss: "Right. I just want something filling, really.",
        say: "The bread's baked here every morning. Next time, try the turkey club."
      }
    });
    const posts = {
      cashier: { post: { x: 20.6, y: 38.2 }, till: { x: 20.6, y: 38.2 } },
      chef: { post: { x: 53, y: 34 } },
      // Out in the dining room, clear of the swinging door so it can shut.
      waitress: { post: { x: 71, y: 57 } }
    };
    const gripes = {
      burn: "I burnt my wrist on the bread oven door again. That thing could roast a chicken from across the room.",
      credit: "built",
      dropped: "club sandwich",
      gloves: "oven",
      heat: "That bread oven turns the kitchen into a sauna by lunchtime. I'm wilting back here.",
      shoes: "My shoes have worn right through. I walk miles through that swinging door every day.",
      stale: { fresh: "cheese", good: "stuff", what: "cheese has been sweaty" }
    };
    return {
      aiMenu, equipment, gripes, ingredients, kitchen: kitchenTimes,
      // The painted chalkboard menu has room for five sandwiches.
      menuSlots: 5,
      notes, oneToolPerStation: true, posts, recipes, rival, staff: sandwichStaff, topics,
      words: {
        cup: "🥪", item: "sandwich", items: "sandwiches", made: "made", pantry: "shelf", place: "sandwichshop",
        shop: "sandwich shop", stock: "bread"
      }
    };
  });

  // Ember Row's applicants: the same people again, with their own strengths
  // in the pizza shop.
  const pizzaStaff = {
    waitress: [
      { id: "c1", wage: 4, perks: { patience: 1.3 }, work: { delay: 900, speed: 13 },
        strength: "Calm on busy nights: customers wait 30% longer, but she is a bit slow through the doors.",
        pitch: "Friday night, every table full, everyone starving? I'll keep them smiling until the pizzas land." },
      { id: "c8", wage: 4, perks: { guests: 3 }, work: { delay: 1100, speed: 15 },
        strength: "Brings her friends for pizza night: 3 more customers a day, but she chats at the tables.",
        pitch: "Pizza night with my whole year group, every week. They'll all come here if I'm working." },
      { id: "c15", wage: 2, perks: { forget: 1 / 6, rep: 1 }, work: { delay: 400, speed: 17 },
        strength: "Cheap and quick on her feet: +1 reputation per happy customer, but forgets a drink " +
          "about 1 time in 6 (that sale comes up $1 short).",
        pitch: "I'm SO quick! Pizzas, plates, drinks. Well, pizzas and plates. I'll remember the drinks. Probably." }
    ],
    cashier: [
      { id: "c2", wage: 4, perks: { sale: 2 }, work: { delay: 2000, speed: 14 },
        strength: "Upsells garlic bread: +$2 on each sale, but slow at the till.",
        pitch: "Garlic bread with that? Dough balls? Nobody has ever said no to me and garlic bread." },
      { id: "c4", wage: 2, perks: { guests: 1, slip: 0.2 }, work: { delay: 3500, speed: 12 },
        strength: "Cheap, and his bandmates order a pizza: 1 more customer a day, but about 1 sale in 5 comes up $1 short.",
        pitch: "My band rehearses round the corner. Pizza after practice, every time. Count on it. Well, count on them." },
      { id: "c10", wage: 4, perks: { rep: 2 }, work: { delay: 1500, speed: 14 },
        strength: "Remembers everyone's favourite: +2 reputation per happy customer.",
        pitch: "Extra olives for the lady by the window, no crusts for the twins. I remember everyone's favourite." }
    ],
    chef: [
      { id: "c14", wage: 2, perks: { stationTime: { dough: 1.6, topping: 0.5 } }, work: { delay: 1600, speed: 11 },
        strength: "Cheap, and an artist: the toppings take half the time, but he is slow at the dough.",
        pitch: "Toppings are a palette you can eat. Mushrooms here, peppers there. The dough and I are still getting acquainted." },
      { id: "c5", wage: 4, perks: { wrongCheese: 1 / 6 }, work: { delay: 400, speed: 16 },
        strength: "Fast at every station, but picks the wrong cheese about 1 time in 6 (a wasted portion and 2s more).",
        pitch: "Fast hands, fast feet. Cheese is cheese, isn't it? Mostly. I'll learn the colours." },
      { id: "c3", wage: 5, perks: { stationTime: { dough: 0.5, oven: 0.5 } }, work: { delay: 900, speed: 9 },
        strength: "An old pizzaiolo: the dough and the oven take half the time, but she walks slowly.",
        pitch: "I stretched dough in Naples before your parents were born, dear. I know when an oven's ready by the smell." }
    ]
  };

  // Ember Row, the pizza district (Level 4). Same rules again, with a kitchen
  // of its own (pizzarules.js): every pizza starts at the menu card beside
  // the register, then goes along the front counter, left to right: the
  // dough case (pick the dough on the card), the sauce and cheese tubs
  // (pick the sauce, then the cheese), the topping bins (the card's
  // vegetables, then its meats) and finally the oven. Each pizza names its
  // `dough`, `sauce`, `cheese` and `toppings` (vegetables first); `ings`
  // lists them all, as every other recipe does. Every item is kept in a bin
  // on the counter (`kind`: dough, sauce, cheese, veg or meat), refilled
  // from stock. Each station has one tool (`station`, `gen`): buying the
  // next generation replaces the old one, the oven included (its `gen`
  // sets how long it bakes and how many pizzas fit, see `kitchen`).
  AA.addDataset("pizza", (base, here) => {
    const ingredients = {
      classicDough: { name: "Classic dough", pack: 6, price: 3, start: true, icon: "🫓", fridge: true, kind: "dough" },
      thinDough: { name: "Thin dough", pack: 6, price: 3, icon: "🫓", fridge: true, kind: "dough" },
      deepDough: { name: "Deep pan dough", pack: 5, price: 4, icon: "🫓", fridge: true, kind: "dough" },
      wholemealDough: { name: "Wholemeal dough", pack: 6, price: 3, icon: "🫓", fridge: true, kind: "dough" },
      tomatoSauce: { name: "Tomato sauce", pack: 8, price: 2, start: true, icon: "🍅", kind: "sauce" },
      whiteSauce: { name: "White garlic sauce", pack: 8, price: 3, icon: "🧄", fridge: true, kind: "sauce" },
      mozzarella: { name: "Mozzarella", pack: 6, price: 3, start: true, icon: "🧀", fridge: true, kind: "cheese" },
      cheddar: { name: "Cheddar", pack: 6, price: 3, icon: "🧀", fridge: true, kind: "cheese" },
      veganCheese: { name: "Vegan cheese", pack: 6, price: 4, icon: "🧀", fridge: true, kind: "cheese" },
      mushrooms: { name: "Mushrooms", pack: 6, price: 2, icon: "🍄", fridge: true, kind: "veg" },
      peppers: { name: "Green peppers", pack: 6, price: 2, icon: "🫑", fridge: true, kind: "veg" },
      olives: { name: "Olives", pack: 8, price: 2, icon: "🫒", kind: "veg" },
      pepperoni: { name: "Pepperoni", pack: 6, price: 3, icon: "🍕", fridge: true, kind: "meat" },
      sausage: { name: "Sausage", pack: 5, price: 3, icon: "🌭", fridge: true, kind: "meat" },
      bacon: { name: "Bacon", pack: 5, price: 3, icon: "🥓", fridge: true, kind: "meat" }
    };
    // One tool per station, three generations each, the oven too. Only the
    // newest is kept (rules buyEquipment).
    const equipment = {
      rollingPin: { name: "Rolling Pin", price: 0, owned: true, station: "crust", gen: 1,
        desc: "A pale wooden rolling pin for the dough. Slow but sure." },
      sauceSpoon: { name: "Sauce Spoon", price: 0, owned: true, station: "sauce", gen: 1,
        desc: "A wooden spoon for the sauce and a handful of cheese." },
      rockerKnife: { name: "Rocker Knife", price: 0, owned: true, station: "topping", gen: 1,
        desc: "A mezzaluna for chopping the toppings." },
      woodOven: { name: "Wood-Fired Oven", price: 0, owned: true, station: "oven", gen: 1, tip: 1,
        desc: "A brick dome: one pizza at a time, 8s each, and stone-baked earns +$1 tip." },
      proRollingPin: { name: "Pro Rolling Pin", price: 20, served: 6, station: "crust", gen: 2,
        obsoleteBy: ["doughSheeter"], desc: "A heavy dark-wood pin: the dough is quicker. Replaces the Rolling Pin." },
      ladle: { name: "Ladle", price: 22, served: 8, station: "sauce", gen: 2,
        obsoleteBy: ["sauceGun"], desc: "One scoop, one pizza: the sauce and cheese are quicker. Replaces the Sauce Spoon." },
      doubleRocker: { name: "Double Rocker", price: 24, served: 10, station: "topping", gen: 2,
        obsoleteBy: ["toppingSlicer"], desc: "A two-handled rocker: the toppings are quicker. Replaces the Rocker Knife." },
      deckOven: { name: "Gas Deck Oven", price: 45, served: 12, station: "oven", gen: 2,
        obsoleteBy: ["conveyorOven"], desc: "Two decks, two pizzas at a time, 5s each. Replaces the Wood-Fired Oven (and its stone-baked tip)." },
      doughSheeter: { name: "Dough Sheeter", price: 45, served: 18, station: "crust", gen: 3,
        desc: "Rollers press out a base in a moment: the dough is almost instant. Replaces the crust tool." },
      sauceGun: { name: "Sauce Gun", price: 48, served: 22, station: "sauce", gen: 3,
        desc: "One squeeze per pizza: the sauce and cheese are almost instant. Replaces the sauce tool." },
      toppingSlicer: { name: "Topping Slicer", price: 55, served: 26, station: "topping", gen: 3,
        desc: "A mandoline for even slices: each topping is almost instant. Replaces the topping tool." },
      conveyorOven: { name: "Conveyor Oven", price: 80, served: 30, station: "oven", gen: 3,
        desc: "Pizzas ride through in a row, as many as you like, 3s each. Replaces the oven." }
    };
    function pizza(name, price, dough, sauce, cheese, toppings) {
      return {
        cheese, dough, ings: [dough, sauce, cheese].concat(toppings), name, price, sauce,
        stations: ["menu", "dough", "sauce", "cheese"].concat(toppings, ["oven"]), toppings, tools: []
      };
    }
    const recipes = {
      margherita: pizza("Margherita", 7, "classicDough", "tomatoSauce", "mozzarella", []),
      pepperoni: pizza("Pepperoni", 8, "classicDough", "tomatoSauce", "mozzarella", ["pepperoni"]),
      mushroomWhite: pizza("Mushroom White", 8, "thinDough", "whiteSauce", "mozzarella", ["mushrooms"]),
      gardenVeg: pizza("Garden Veg", 9, "wholemealDough", "tomatoSauce", "cheddar", ["mushrooms", "peppers", "olives"]),
      veganOlive: pizza("Vegan Olive", 9, "wholemealDough", "tomatoSauce", "veganCheese", ["peppers", "olives"]),
      baconMushroom: pizza("Bacon & Mushroom", 10, "thinDough", "whiteSauce", "cheddar", ["mushrooms", "bacon"]),
      meatFeast: pizza("Meat Feast", 11, "deepDough", "tomatoSauce", "mozzarella", ["pepperoni", "sausage", "bacon"]),
      supreme: pizza("Supreme", 12, "classicDough", "tomatoSauce", "mozzarella", ["peppers", "olives", "pepperoni", "sausage"])
    };
    const notes = {
      pepperoni: { served: 0, unlocks: ["pepperoni"],
        text: "Victoria: \"Every pizzeria is judged on its pepperoni. Bring me one and I'll approve it.\"" },
      mushroomWhite: { served: 2, unlocks: ["thinDough", "whiteSauce", "mushrooms"],
        text: "A violinist: \"A thin base, white garlic sauce, mozzarella and mushrooms. Light enough before a concert.\"" },
      gardenVeg: { served: 5, unlocks: ["wholemealDough", "cheddar", "mushrooms", "peppers", "olives"],
        text: "An allotment keeper: \"Wholemeal crust, tomato, cheddar, then every vegetable you've got.\"" },
      veganOlive: { served: 8, unlocks: ["wholemealDough", "veganCheese", "peppers", "olives"],
        text: "A yoga teacher: \"Wholemeal, tomato and vegan cheese, with peppers and olives. No animals harmed.\"" },
      baconMushroom: { served: 11, unlocks: ["thinDough", "whiteSauce", "cheddar", "mushrooms", "bacon"],
        text: "A lorry driver: \"Thin base, white garlic sauce, cheddar, mushrooms and plenty of bacon.\"" },
      meatFeast: { served: 15, unlocks: ["deepDough", "pepperoni", "sausage", "bacon"],
        text: "A rugby prop: \"Deep pan, tomato and mozzarella, then pepperoni, sausage and bacon. All of it.\"" },
      supreme: { served: 20, unlocks: ["peppers", "olives", "pepperoni", "sausage"],
        text: "An old pizzaiolo: \"Peppers and olives first, then pepperoni and sausage. The supreme. Nothing else comes close.\"" }
    };
    const aiMenu = [
      { id: "pepperoniPixel", name: "Pepperoni Pixel", price: 9, note: "meatFeast",
        insight: "Pepperoni on a deep pan base, with sausage and bacon hiding underneath. A meat feast." },
      { id: "margheritaMainframe", name: "Margherita Mainframe", price: 7, note: "mushroomWhite",
        insight: "A paper-thin margherita, but with white garlic sauce and mushrooms instead of tomato. Odd, and lovely." },
      { id: "deepDishData", name: "Deep Dish Data", price: 9, note: "gardenVeg",
        insight: "A wholemeal crust heaped with mushrooms, peppers and olives under cheddar. A garden on a plate." },
      { id: "supremeServer", name: "Supreme Server", price: 12, note: "supreme",
        insight: "Peppers, olives, pepperoni and sausage, layered to the millimetre. The robots' supreme." }
    ];
    // Circuit Slice starts at 60 and grows a little faster than Circuit
    // Subs. On about 4 service days in 10 (`matchChance`) it gains exactly
    // what the player gained instead.
    const rival = { extra: 2, growth: 5, matchChance: 0.4, name: here.rival, startRep: 60 };
    // Each counter step takes `stepMs` by its station tool's generation (a
    // topping: per bin). The oven bakes in `ovenMs` and holds `ovenCap`
    // pizzas at once, by its generation. Every bin holds `binMax` portions
    // of its item. A wrong pick from the dough case or the tubs wastes a
    // portion and `wrongMs`. A pizza goes through more hands and an oven,
    // so seated customers expect a longer wait (`seatedMs`) than for tea.
    const kitchenTimes = Object.assign({}, base.kitchen, {
      binMax: 6,
      ovenCap: { 1: 1, 2: 2, 3: 99 },
      ovenMs: { 1: 8000, 2: 5000, 3: 3000 },
      seatedMs: 130000,
      stepMs: { 1: 2000, 2: 1200, 3: 500 },
      wrongMs: 2000
    });
    const topics = Object.assign({}, base.chat.topics, {
      tea: {
        hit: "Ooh, tell me more! I love hearing how they're made. I'll try that one next time.",
        label: "Talk about the pizza",
        miss: "Right. I just want something hot and cheesy, really.",
        say: "Every base is stretched by hand, and the oven's lit at dawn. Next time, try the supreme."
      }
    });
    const posts = {
      cashier: { post: { x: 19.4, y: 38 }, till: { x: 19.4, y: 38 } },
      chef: { post: { x: 48, y: 33.5 } },
      // Out in the dining room, clear of the swinging doors so they can shut.
      waitress: { post: { x: 71.5, y: 58 } }
    };
    const gripes = {
      burn: "I burnt my wrist on the oven mouth again. That thing could roast a chicken from across the room.",
      credit: "made",
      dropped: "pizza",
      gloves: "oven",
      heat: "That oven turns the kitchen into a sauna by teatime. I'm wilting back here.",
      shoes: "My shoes have worn right through. I walk miles through those swinging doors every day.",
      stale: { fresh: "toppings", good: "stuff", what: "toppings have been sweaty" }
    };
    return {
      aiMenu, equipment, gripes, ingredients, kitchen: kitchenTimes,
      // Five pizzas on the menu at a time, like the other shops.
      menuSlots: 5,
      notes, oneToolPerStation: true, posts, recipes, rival, staff: pizzaStaff, topics,
      words: {
        cup: "🍕", item: "pizza", items: "pizzas", made: "made", pantry: "shelf", place: "pizzashop", shop: "pizza shop",
        stock: "dough"
      }
    };
  });
})();
