// Analog Appétit game data: ingredients, equipment, recipes, research notes
// and the rival café's menu. Everything the other modules look up lives here:
// the tea shop's data, and the builder the other districts' data (in
// shopdata.js) is made with.
(function () {
  const AA = (window.AA = window.AA || {});
  // The tea district's facts (AA.districts): its rival, loan and kitchen.
  const teaShop = AA.districts.get("tea");

  // Each pack buys this many servings. `start` items are on the shelf from
  // day one; the rest appear once a research note mentions them.
  const ingredients = {
    greenLeaf: { name: "Green tea leaves", pack: 6, price: 2, start: true, icon: "🍃" },
    blackLeaf: { name: "Black tea leaves", pack: 6, price: 2, start: true, icon: "🫖" },
    sugar: { name: "Sugar", pack: 10, price: 1, start: true, icon: "🧂" },
    honey: { name: "Honey", pack: 6, price: 2, icon: "🍯" },
    mint: { name: "Fresh mint", pack: 5, price: 1, icon: "🌿" },
    lemon: { name: "Lemons", pack: 5, price: 1, icon: "🍋" },
    milk: { name: "Milk", pack: 6, price: 2, icon: "🥛" },
    ginger: { name: "Ginger root", pack: 5, price: 2, icon: "🫚" },
    chamomile: { name: "Chamomile flowers", pack: 6, price: 2, icon: "🌼" },
    jasmine: { name: "Jasmine blossoms", pack: 6, price: 3, icon: "🌸" },
    spices: { name: "Cinnamon and cardamom", pack: 6, price: 3, icon: "🌰" },
    matcha: { name: "Matcha powder", pack: 5, price: 4, icon: "🍵" }
  };

  // `served` is how many customers you must have served before the item
  // turns up at the grocery; `note` means a research note must be known.
  // `owned` items come with the shop. `desc` is what the grocery says about
  // them. Most effects live in the kitchen's rules; the ones every shop's
  // sale (AA.rules settle) reads are here: `tip` dollars and `rep`
  // reputation from each happy customer, `happy` added to a cup's score
  // before it counts as slow, and `milkBonus` dollars on any drink made
  // with milk.
  const equipment = {
    pot: { name: "Cooking pot", price: 0, owned: true, desc: "Sits on the stove and boils water. Slowly." },
    mortar: { name: "Mortar and pestle", price: 0, owned: true, desc: "Grinds leaves, spices and roots by hand." },
    chalkboard: { name: "Bigger menu board", price: 10, served: 2, desc: "Room for 2 more drinks on your menu." },
    kettle: { name: "Copper kettle", price: 9, served: 3,
      desc: "Boils far faster than the old pot: water is ready in a moment instead of a few seconds." },
    strainer: { name: "Fine strainer", price: 7, served: 5, happy: 0.1,
      desc: "Smoother tea, so a slightly slow cup still pleases. Needed to strain chai." },
    tables: { name: "Two extra tables", price: 17, served: 8, desc: "Two more customers each day." },
    stockpot: { name: "Stock pot", price: 12, served: 9,
      desc: "A big pot for long simmering. Needed for ginger tea and chai." },
    smallGrinder: { name: "Small grinder", price: 11, served: 11,
      desc: "A hand-cranked burr grinder: grinds in half the time of the mortar and pestle." },
    teapot: { name: "Copper teapot", price: 15, served: 12, tip: 1, desc: "Pretty service. +$1 tip from happy customers." },
    frenchPress: { name: "Copper French press", price: 14, served: 15,
      desc: "Brews a whole pot at once: drinks can be automated after 5 hand-made cups instead of 7." },
    purifier: { name: "Water purifier", price: 20, served: 18, rep: 1,
      desc: "Clean, soft water in every cup: +1 reputation from each happy customer." },
    grinder: { name: "Commercial grinder", price: 30, served: 22,
      desc: "Grinds in a flash, almost no waiting at the grinding table. Replaces the small grinder." },
    espresso: { name: "Espresso machine", price: 37, note: "matchaLatte", milkBonus: 1,
      desc: "Its steam wand froths milk: needed for matcha lattes, and +$1 on every drink made with milk." }
  };

  // Recipes name either a piece of equipment or one of these jobs, which
  // any tool in the list can do. `name` is how a missing job is described.
  const jobs = {
    boil: { name: "a pot or kettle", tools: ["kettle", "pot"] },
    grind: { name: "a mortar and pestle or a grinder", tools: ["grinder", "smallGrinder", "mortar"] }
  };

  // Things older saves can hold that the shop no longer has. Equipment is
  // refunded at its price, unused ingredients at the pack price.
  const retired = {
    equipment: { oven: 55, whisk: 16 },
    ingredients: { sconeMix: { pack: 6, price: 7 } }
  };
  // Old ids that are now a new piece of equipment.
  const renamed = { infuser: "strainer", stove: "pot" };

  // Steps describe how the drink is made. In the café the player walks the
  // stations instead: the pantry, the grinding spot (for a "grind" job, named
  // after the grinding step here), the stove to boil water (a "boil" job),
  // then to steep and pour. `brew` names the steeping step when it is not
  // plain "Steep" (or "Simmer" in the stock pot).
  const recipes = {
    greenTea: {
      name: "Green Tea", price: 3, ings: ["greenLeaf"], tools: ["grind", "boil"],
      steps: ["Grind leaves", "Boil water", "Steep", "Pour"]
    },
    blackTea: {
      name: "Black Tea", price: 3, ings: ["blackLeaf"], tools: ["grind", "boil"],
      steps: ["Grind leaves", "Boil water", "Steep", "Pour"]
    },
    sweetBlack: {
      name: "Sweet Black Tea", price: 4, ings: ["blackLeaf", "sugar"], tools: ["grind", "boil"],
      steps: ["Grind leaves", "Boil water", "Steep", "Stir in sugar", "Pour"]
    },
    honeyGreen: {
      name: "Honey Green Tea", price: 4, ings: ["greenLeaf", "honey"], tools: ["grind", "boil"],
      steps: ["Grind leaves", "Boil water", "Steep", "Drizzle honey", "Pour"]
    },
    mintTea: {
      name: "Fresh Mint Tea", price: 4, ings: ["greenLeaf", "mint"], tools: ["grind", "boil"],
      steps: ["Bruise mint", "Boil water", "Steep", "Pour"]
    },
    lemonBlack: {
      name: "Lemon Black Tea", price: 5, ings: ["blackLeaf", "lemon"], tools: ["grind", "boil"],
      steps: ["Grind leaves", "Boil water", "Steep", "Squeeze lemon", "Pour"]
    },
    milkTea: {
      name: "Milk Tea", price: 6, ings: ["blackLeaf", "milk", "sugar"], tools: ["grind", "boil"],
      steps: ["Grind leaves", "Boil water", "Steep", "Warm milk", "Stir in sugar", "Pour"]
    },
    gingerTea: {
      name: "Ginger Honey Tea", price: 5, ings: ["ginger", "honey"], tools: ["grind", "boil", "stockpot"],
      steps: ["Crush ginger", "Boil water", "Simmer", "Drizzle honey", "Pour"]
    },
    chamomile: {
      name: "Chamomile Calm", price: 6, ings: ["chamomile", "honey"], tools: ["boil"],
      steps: ["Boil water", "Steep flowers", "Drizzle honey", "Pour"]
    },
    jasmine: {
      name: "Jasmine Green", price: 7, ings: ["jasmine", "greenLeaf"], tools: ["grind", "boil"],
      steps: ["Grind leaves", "Boil water", "Add jasmine", "Steep", "Pour"]
    },
    chai: {
      name: "Masala Chai", price: 8, ings: ["blackLeaf", "milk", "spices"],
      tools: ["grind", "boil", "stockpot", "strainer"],
      steps: ["Grind spices", "Boil water", "Simmer", "Warm milk", "Strain", "Pour"]
    },
    matchaLatte: {
      name: "Matcha Latte", price: 8, ings: ["matcha", "milk"], tools: ["espresso"], brew: "Steam and whisk",
      steps: ["Sift matcha", "Warm milk", "Whisk", "Pour"]
    }
  };

  // Research notes. Customers share one once you have served `served`
  // customers; ordering the matching item at the rival café reveals it early.
  const notes = {
    blackTea: { served: 0, unlocks: [], text: "Victoria: \"Plain black tea is a classic. Bring me a cup and I'll approve it.\"" },
    sweetBlack: { served: 1, unlocks: [], text: "A regular: \"Black tea with a spoon of sugar would really hit the spot.\"" },
    honeyGreen: { served: 2, unlocks: ["honey"], text: "A student: \"Green tea is lovely, but a little honey would make it perfect.\"" },
    mintTea: { served: 4, unlocks: ["mint"], text: "A gardener: \"Fresh mint leaves in green tea. Bruise them first!\"" },
    lemonBlack: { served: 6, unlocks: ["lemon"], text: "A nurse: \"A squeeze of lemon in black tea wakes me right up.\"" },
    milkTea: { served: 8, unlocks: ["milk"], text: "A builder: \"Black tea, warm milk and sugar. Proper milk tea.\"" },
    gingerTea: { served: 10, unlocks: ["ginger"], text: "A singer: \"Crushed ginger and honey, simmered in a big pot. Best thing for the throat.\"" },
    chamomile: { served: 14, unlocks: ["chamomile"], text: "A night-shift worker: \"Chamomile with honey helps me sleep after work.\"" },
    jasmine: { served: 16, unlocks: ["jasmine"], text: "A florist: \"Jasmine blossoms steeped with green tea smell like spring.\"" },
    chai: { served: 20, unlocks: ["milk", "spices"], text: "A traveller: \"Real chai needs black tea, milk and ground spices, simmered long and strained fine.\"" },
    matchaLatte: { served: 24, unlocks: ["matcha", "milk"], text: "An artist: \"Matcha with milk frothed on an espresso machine's steam wand. Silky!\"" }
  };

  // What the robots at Circuit Café sell. Ordering one reveals its note.
  const aiMenu = [
    { id: "synthSencha", name: "Synth Sencha", price: 4, note: "honeyGreen",
      insight: "There is a faint honey syrup in it. Green tea and honey must be popular." },
    { id: "autoEarl", name: "Auto Earl Lemon", price: 5, note: "lemonBlack",
      insight: "Black tea with lemon. Simple, and their customers love it." },
    { id: "spiceProtocol", name: "Spice Protocol Chai", price: 6, note: "chai",
      insight: "Black tea, milk and ground spices, strained very smooth." },
    { id: "matchaMatrix", name: "Matcha Matrix", price: 7, note: "matchaLatte",
      insight: "Matcha and milk, frothed by an espresso machine's steam wand." }
  ];

  const rival = { name: teaShop.rival, startRep: 25, growth: 3 };

  // Automating a drink. Once you have made a drink `after` times by hand,
  // it can be switched to automatic at the menu stand. Its orders then skip
  // the stations: the cup waits at the pass `readyMs` after the order is
  // taken, and always scores `score`: the customer is happy, but never as
  // delighted as with a quick hand-made cup.
  const automate = { after: 7, readyMs: 4000, score: 0.6 };

  // Drink making during service. Times are ms. Grinding keeps the player at
  // the grinding spot for `grindMs` (by the best grinder owned); boiling and
  // steeping run on the stove while the player does something else.
  // Seated customers wait `seatedMs` of unpaused time for their drink, and
  // at most `maxOpen` orders are open at once (more customers queue outside).
  const kitchen = {
    boilMs: { kettle: 1500, pot: 3500 },
    brewMs: 3000,
    grindMs: { grinder: 300, mortar: 1400, smallGrinder: 700 },
    maxOpen: 3,
    seatedMs: 90000,
    simmerMs: 5000
  };

  // What the player wears in the café (changed at the back door).
  // Chef's whites take `chefCutMs` off every cooking step the player does
  // (grinding, boiling, steeping, simmering), never below nothing. The
  // business suit lets the player motivate one hired worker at a time (the
  // one they talk to): for `ms` that worker takes `delay` times as long over
  // each task and walks `speed` times as fast. The next pep talk, to anyone,
  // can start `cooldownMs` after the last one began.
  const outfits = {
    chefCutMs: 1000,
    motivate: { cooldownMs: 5000, delay: 0.6, ms: 4000, speed: 1.3 }
  };

  // Chatting with a seated customer while they wait, once per visit. Each
  // `topic` is an option in the chat. Talking about what a customer `likes`
  // adds `best` to their satisfaction (the cup's score); a warm welcome
  // (`safe`) always adds at least `fine`; any other topic adds `miss`.
  // Satisfaction can rise to `cap`, and a customer served above 1 (only
  // possible after a good chat) is delighted and tips `delightTip` more.
  const chat = {
    best: 0.25,
    cap: 1.25,
    delightTip: 1,
    fine: 0.1,
    likes: {
      c1: "greet", c2: "greet", c3: "tea", c4: "smalltalk", c5: "tea", c6: "greet", c7: "smalltalk",
      c8: "tea", c9: "tea", c10: "smalltalk", c11: "greet", c12: "smalltalk", c13: "tea",
      c14: "smalltalk", c15: "smalltalk", c16: "greet"
    },
    miss: 0,
    safe: "greet",
    topics: {
      greet: {
        hit: "That's kind of you. It's lovely to be welcomed like that.",
        label: "Give them a warm welcome",
        miss: "Thank you, that's nice.",
        say: "Welcome in! Make yourself at home. Your drink won't be long."
      },
      smalltalk: {
        hit: "Ha! Don't get me started. Honestly, this is the best chat I've had all week.",
        label: "Make some small talk",
        miss: "Mm. Yes. I suppose so.",
        say: "So, what brings you in today? Anything fun going on?"
      },
      tea: {
        hit: "Ooh, tell me more! I love hearing how it's made. I'll try that one next time.",
        label: "Talk about the tea",
        miss: "Right. I just like a hot drink, really.",
        say: "The leaves came in fresh this week. Next time, try it with a little honey."
      }
    }
  };

  // Victoria's loan for the shop on the corner, its stove and pot, the
  // mortar and pestle and the starting cash. Each advance she gives is
  // added to it. From level `clearBefore` onwards, moving up a level needs
  // the loan paid off.
  const loan = { advance: 10, clearBefore: 2, start: teaShop.loan };

  // Each new shop from Level 2 on comes with a bigger loan from Victoria:
  // $250 more for every level (donuts $500, sandwiches $750, pizza $1,000).
  // The tea shop's loan is `loan.start` above. Each district's own is its
  // `loan` in AA.districts; the tests check they follow this rule.
  function loanForLevel(level) {
    return 250 * level;
  }

  // Shop levels, one for each open district (AA.districts): Level 2 opens
  // the donut shop in Sugarloop Lane, Level 3 the sandwich shop on Rye
  // Street and Level 4 the pizza shop on Ember Row, each run alongside the
  // shops before it (their AA.data is in shopdata.js).
  const levels = AA.districts.enabled().map((d) => {
    return { level: d.level, name: d.shop.charAt(0).toUpperCase() + d.shop.slice(1) };
  });

  // Staff. They are hired in a fixed order (`order`): the waitress, then
  // the cashier, then the chef. The nth hire opens up once your reputation
  // reaches `closeness[n]` of Circuit Café's, and Victoria must approve each
  // position before anyone applies. All three are needed before the shop
  // can move up a level. Each one takes a job off the player:
  // - the waitress carries finished cups from the pass to the tables,
  // - the cashier takes orders at the counter,
  // - the chef makes the drinks (pantry, grinding table, stove).
  // `work` is how each candidate does the job during service: `delay` is
  // the unpaused ms they take over each task (taking an order, picking up
  // or setting down a cup, a station's step) and `speed` their walking
  // pace in stage percent a second (customers walk at 14).
  // `perks` are read by the service: `sale`/`tip` add dollars, `slip` is the
  // chance a sale loses $1, `rep` adds reputation per happy customer,
  // `patience` stretches how long customers wait, `guests` adds customers,
  // `time` stretches how long seated customers wait for their drink,
  // `grinds` means the chef grinds whatever you gather yourself and
  // `hotWater` means the water is always hot (no boiling wait at the stove).
  // The donut and sandwich shops give the same people their own perks
  // (donutStaff and sandwichStaff below), with a few more keys:
  // `stationTime` multiplies the time the chef's own steps take at the
  // named stations (0.5 is twice as fast; 0 is instant, with no delay
  // either), `premium` ({ add, from }) adds `add` dollars to every sale of
  // an item priced `from` or more, `drop` is the chance the waitress drops
  // what she picks up at the pass (it is made again for free, costing only
  // time) and `extraCheese` the chance the chef uses a second cheese
  // portion on a sandwich. The pizza shop (pizzaStaff) adds `wrongCheese`,
  // the chance the chef picks the wrong cheese (a wasted portion and
  // kitchen.wrongMs more), and `forget`, the chance the waitress forgets a
  // customer's drink (that sale comes up $1 short, like `slip`). Its
  // `stationTime` keys are dough, sauce (sauce and cheese), topping and oven.
  const staff = {
    closeness: [0.5, 0.65, 0.8],
    order: ["waitress", "cashier", "chef"],
    // Roles from older saves, and what they are called now.
    renamed: { hostess: "waitress" },
    // How often (ms) idle staff look for something to do.
    idleMs: 400,
    roles: {
      waitress: {
        post: { x: 56, y: 40 },
        title: "Waitress",
        removes: "carries every finished cup from the pass to the table, so you no longer need to serve",
        candidates: [
          { id: "c1", wage: 4, perks: { patience: 1.5 }, work: { delay: 600, speed: 16 },
            strength: "Quick on her feet and calming: customers wait 50% longer.",
            pitch: "I'm good at making people feel at home. Nobody gets cross waiting for tea when I'm about." },
          { id: "c8", wage: 4, perks: { guests: 2 }, work: { delay: 600, speed: 16 },
            strength: "Quick on her feet and brings a crowd: 2 more customers every day.",
            pitch: "All my friends would come by if I worked here. And their friends. You'll be busier than ever." },
          { id: "c15", wage: 2, perks: { patience: 1.1 }, work: { delay: 2000, speed: 10 },
            strength: "Cheap and funny, but dawdles with every cup: customers wait only 10% longer.",
            pitch: "I'd tell every table a joke with their tea! I've got loads. Wait, which table was this for?" }
        ]
      },
      cashier: {
        // Waits at the till, just behind the register on the serving
        // counter, so the register stands between them and the customers.
        post: { x: 29.4, y: 39.3 },
        till: { x: 29.4, y: 39.3 },
        title: "Cashier",
        removes: "takes every order at the counter, so you no longer need to",
        candidates: [
          { id: "c2", wage: 4, perks: { sale: 1 }, work: { delay: 1200, speed: 14 },
            strength: "Quick at the till and upsells every order: +$1 on each sale.",
            pitch: "I ran the till at my brother's diner for ten years. I always talk folk into a little extra." },
          { id: "c4", wage: 2, perks: { slip: 0.35 }, work: { delay: 3500, speed: 12 },
            strength: "Cheap, but slow to take orders and loses count: about 1 sale in 3 comes up $1 short.",
            pitch: "Counting money? Easy. It's basically drum beats. One, two, three, uh... what came after three?" },
          { id: "c10", wage: 4, perks: { rep: 1, tip: 1 }, work: { delay: 1800, speed: 14 },
            strength: "Chats with everyone: +$1 tip and +1 reputation per happy customer.",
            pitch: "I could talk to customers all afternoon. They'll leave happier, and they'll tip better too." }
        ]
      },
      chef: {
        post: { x: 41, y: 33 },
        title: "Chef",
        removes: "makes every drink from the pantry to the pot, so you no longer need to cook",
        candidates: [
          { id: "c14", wage: 2, perks: { grinds: true, time: 1.02 }, work: { delay: 2200, speed: 10 },
            strength: "Cheap, but slow at every station, and customers wait only 2% longer for drinks.",
            pitch: "I've never cooked in a real kitchen, but I mix paints all day. How different can tea be?" },
          { id: "c5", wage: 4, perks: { grinds: true, time: 1.4 }, work: { delay: 500, speed: 15 },
            strength: "Fast and preps ahead: customers wait 40% longer for drinks.",
            pitch: "I grind the spices and warm the pots before the orders come in. You'll never feel rushed." },
          { id: "c3", wage: 5, perks: { grinds: true, hotWater: true, time: 1.1 }, work: { delay: 900, speed: 11 },
            strength: "Seventy years of tea: keeps the water hot (no boiling at all), and customers wait 10% longer.",
            pitch: "I've made more pots of tea than you've had hot dinners, dear. I'll keep you right." }
        ]
      }
    }
  };

  // How two workers' perks of the same name combine (AA.rules perk):
  // "multiply" (the patience and waiting-time multipliers), "add"
  // (customers, reputation, dollars, chances) or "one" (the last worker
  // with it decides: station times, premiums, true/false perks).
  const perkModes = {
    drop: "add", extraCheese: "add", forget: "add", grinds: "one", guests: "add", hotWater: "one", patience: "multiply",
    premium: "one", rep: "add", sale: "add", slip: "add", stationTime: "one", time: "multiply", tip: "add", wrongCheese: "add"
  };

  // Staff loyalty (AA.rules "Loyalty" section, talked about in loyalty.js).
  // Every hired worker has a loyalty from 0 to `max`, starting at `start`.
  // At each closing it falls by `decay`, less `raiseCut` for every raise
  // they have had (never below `minDecay`), plus `tiredDecay` once they have
  // worked more than `tiredAfter` shifts in a row without a day off. A
  // worker on their day off loses nothing that day. At 0 they quit at
  // closing time. At `loyal` or more they work faster (`pace`, multiplied
  // into their own pace and with a pep talk, but never beyond `paceCap`).
  // Under `low` the meter turns red and the closing summary warns you.
  // While the café is closed you can talk to them and:
  // - give a bonus (one per worker a day): `bonuses` are the cash tiers and
  //   the loyalty each one buys,
  // - give a raise: `raise.wage` more a day for good, `raise.gain` loyalty,
  //   up to `raise.most` raises each,
  // - give a day off: they miss the next service (you do their job) and
  //   gain `dayOff.gain`, or only `dayOff.soonGain` if their last day off
  //   was fewer than `dayOff.soon` days ago. One person off at a time.
  // Grievances: each worker raises one every `every` days (a random number
  // in that range), or every `lowEvery` days once under `lowBelow`. One
  // left unanswered through closing costs `ignored` loyalty. Answers:
  // `fix` is "cash" (pay `cost`), "raise" or "dayOff" (as above, plus
  // `gain`), "kind" (just words) or "dismiss" (a negative `gain`).
  // `when` limits a grievance to a worker with no raise yet ("noRaise") or
  // one who has worked `tiredAfter` - 1 or more shifts in a row ("tired").
  const loyalty = {
    bonuses: [
      { cash: 5, gain: 6 },
      { cash: 10, gain: 11 },
      { cash: 20, gain: 18 }
    ],
    dayOff: { gain: 12, soon: 4, soonGain: 5 },
    decay: 3,
    every: [3, 5],
    ignored: 4,
    loyal: 90,
    low: 25,
    lowBelow: 40,
    lowEvery: [2, 3],
    max: 100,
    minDecay: 1,
    pace: { delay: 0.8, speed: 1.15 },
    paceCap: { delay: 0.5, speed: 1.4 },
    raise: { gain: 15, most: 3, wage: 1 },
    raiseCut: 1,
    start: 50,
    tiredAfter: 6,
    tiredDecay: 1,
    // Said when you talk to them, by how loyal they feel.
    moods: {
      low: ["What is it now?", "Make it quick. I've had a long day.", "Oh. It's you."],
      mid: ["Hi, boss. Need something?", "All quiet for now. What's up?", "Yes? I'm listening."],
      good: ["Hello! Good to see you.", "Everything's ticking along nicely. What can I do for you?",
        "I like it here, you know. What's on your mind?"],
      loyal: ["For you? Anything. What do you need?", "Best job I've ever had. Honestly.",
        "This café is home now. What can I do?"]
    },
    farewells: [
      "I'm sorry, but I've had enough. I've found work somewhere that values me. Good luck.",
      "I can't keep doing this. I'm handing in my apron. Take care of the place.",
      "Circuit Café offered me a job, and I've said yes. Goodbye."
    ],
    grievances: [
      { id: "rent", role: "any", when: "noRaise",
        text: "I hate to bring it up, but my rent's gone up again. My wage barely covers it now.",
        answers: [
          { fix: "raise", gain: 5, label: "Give a raise", reply: "Thank you. Honestly, that takes a weight off." },
          { fix: "kind", gain: 3, label: "I'll see what I can do", reply: "All right. I'll hold you to that." },
          { fix: "dismiss", gain: -8, label: "Everyone's skint. Get on with it.", reply: "...Right. Noted." }
        ] },
      { id: "tired", role: "any", when: "tired",
        text: "I've worked every shift for as long as I can remember. I'm running on fumes.",
        answers: [
          { fix: "dayOff", gain: 4, label: "Take your next shift off", reply: "Really? Oh, thank you. I'll come back fresh." },
          { fix: "kind", gain: 3, label: "Thank you for sticking with it", reply: "It helps to hear that. I'll keep going." },
          { fix: "dismiss", gain: -8, label: "That's the job.", reply: "Is it. Fine." }
        ] },
      { id: "thanks", role: "any",
        text: "Do you ever notice the little things I do round here? Nobody's said thank you in a while.",
        answers: [
          { cost: 5, fix: "cash", gain: 10, label: "Here's $5 for all the extra effort", reply: "Oh! I wasn't fishing, but thank you." },
          { fix: "kind", gain: 6, label: "I notice. Thank you, truly.", reply: "That means more than you'd think." },
          { fix: "dismiss", gain: -8, label: "I pay you, don't I?", reply: "Yes. You do. That's all, is it?" }
        ] },
      { id: "poached", role: "any",
        text: "Someone from Circuit Café offered me a job. Better pay, they said. I said no, but it made me think.",
        answers: [
          { cost: 10, fix: "cash", gain: 14, label: "Here's $10. You're worth more here.", reply: "Ha! Robots can't match that. I'm staying." },
          { fix: "kind", gain: 4, label: "I'm so glad you stayed", reply: "Me too. Mostly." },
          { fix: "dismiss", gain: -10, label: "Go on then, work for the robots.", reply: "Maybe I will." }
        ] },
      { id: "rude", role: "waitress",
        text: "A customer snapped his fingers at me today, like I was a dog. I smiled, but it stung.",
        answers: [
          { cost: 5, fix: "cash", gain: 10, label: "Take $5, and the next rude one is mine", reply: "Thank you. I'd pay to see that." },
          { fix: "kind", gain: 5, label: "You handled it brilliantly. I'm sorry.", reply: "Thanks. It's good to know you've got my back." },
          { fix: "dismiss", gain: -8, label: "The customer's always right.", reply: "Even when he's horrid? Lovely." }
        ] },
      { id: "shoes", role: "waitress",
        text: "My shoes have worn right through. I walk miles between the pass and the tables.",
        answers: [
          { cost: 8, fix: "cash", gain: 12, label: "Here's $8 for a decent pair", reply: "Proper shoes! My feet thank you." },
          { fix: "kind", gain: 3, label: "Put your feet up while we're closed", reply: "I might just do that." },
          { fix: "dismiss", gain: -8, label: "Walk softer.", reply: "...I'll try to float, then." }
        ] },
      { id: "tray", role: "waitress",
        text: "The tray wobbles every time I pick it up. One of these days I'll drop a whole pot.",
        answers: [
          { cost: 6, fix: "cash", gain: 11, label: "I'll buy a new tray ($6)", reply: "Brilliant. No more juggling!" },
          { fix: "kind", gain: 4, label: "Go slowly. A slow cup beats a burn.", reply: "Fair enough. Safety first." },
          { fix: "dismiss", gain: -7, label: "Just don't drop it.", reply: "Thanks. Very helpful." }
        ] },
      { id: "drawer", role: "cashier",
        text: "The till drawer keeps sticking. It nearly took my fingers off this morning.",
        answers: [
          { cost: 6, fix: "cash", gain: 11, label: "Get it seen to ($6)", reply: "Smooth as butter now. Thank you." },
          { fix: "kind", gain: 3, label: "Sorry, I'll have a look at it", reply: "Please do. I'm fond of my fingers." },
          { fix: "dismiss", gain: -7, label: "Push harder.", reply: "Right. Push harder. Noted." }
        ] },
      { id: "blame", role: "cashier",
        text: "The takings came up short last week and I think you thought it was me. It wasn't.",
        answers: [
          { cost: 5, fix: "cash", gain: 8, label: "Here's $5 for the worry", reply: "You didn't have to. Thank you." },
          { fix: "kind", gain: 6, label: "I trust you. I never thought otherwise.", reply: "Oh, good. That's been eating at me." },
          { fix: "dismiss", gain: -9, label: "Then count more carefully.", reply: "I see. So you did think it." }
        ] },
      { id: "queue", role: "cashier",
        text: "The queue gets so long and everyone glares at me. I can only take one order at a time!",
        answers: [
          { fix: "dayOff", gain: 4, label: "Take your next shift off and rest", reply: "A day without glares. Thank you." },
          { fix: "kind", gain: 4, label: "They're glaring at the queue, not you", reply: "I suppose so. That does help." },
          { fix: "dismiss", gain: -8, label: "Then go faster.", reply: "Faster. Of course." }
        ] },
      { id: "burn", role: "chef",
        text: "I burnt my hand on the stove again. That left burner runs far too hot.",
        answers: [
          { cost: 8, fix: "cash", gain: 12, label: "Buy proper oven gloves ($8)", reply: "Thick ones! Thank you, really." },
          { fix: "kind", gain: 4, label: "Let me see. Sit down a minute.", reply: "It's not too bad. Thanks for asking." },
          { fix: "dismiss", gain: -8, label: "Be more careful.", reply: "I'll be careful, all right." }
        ] },
      { id: "credit", role: "chef",
        text: "Customers keep thanking you for the drinks I make. Just once, I'd like them to know who brewed it.",
        answers: [
          { cost: 10, fix: "cash", gain: 12, label: "Here's $10. A chef's bonus.", reply: "Well! That's one way to say it." },
          { fix: "kind", gain: 6, label: "I'll tell them it's your recipe from now on", reply: "You will? That would make my week." },
          { fix: "dismiss", gain: -9, label: "It's my café.", reply: "Yes. Your café. My drinks." }
        ] },
      { id: "stale", role: "chef",
        text: "Some of the leaves have been dusty and stale lately. I can't make a good cup out of rubbish.",
        answers: [
          { cost: 6, fix: "cash", gain: 10, label: "Here's $6. Pick out the good ones yourself.", reply: "Now we're talking. Fresh leaves tomorrow." },
          { fix: "kind", gain: 4, label: "Good catch. I'll be choosier at the grocery.", reply: "Thank you. It matters." },
          { fix: "dismiss", gain: -8, label: "Nobody can tell the difference.", reply: "I can." }
        ] },
      { id: "heat", role: "chef",
        text: "The kitchen's like an oven by the afternoon. I'm wilting back here.",
        answers: [
          { fix: "dayOff", gain: 4, label: "Take your next shift off", reply: "A whole day out of the heat? Yes, please." },
          { cost: 5, fix: "cash", gain: 9, label: "Here's $5 for a fan", reply: "Oh, a breeze! You're a lifesaver." },
          { fix: "dismiss", gain: -8, label: "It's a kitchen.", reply: "Thanks for the news." }
        ] }
    ]
  };

  // A shop's grievance wording: the tea shop's words for the ones that
  // change, from the shop's own nouns (its `words`, its rival) and the few
  // lines that are its own (`gripes`). Same ids, costs and loyalty: only the
  // words change, answer by answer.
  function gripeWords(spec, rivalName, poached) {
    const g = spec.gripes;
    const w = spec.words;
    return {
      burn: { answers: [{ label: `Buy proper ${g.gloves} gloves ($8)`, reply: "Long ones, right up to the elbow! Thank you, really." }], text: g.burn },
      credit: {
        answers: [{}, {}, { label: `It's my ${w.shop}.`, reply: `Yes. Your shop. My ${w.items}.` }],
        text: `Customers keep thanking you for the ${w.items} I make. Just once, I'd like them to know who ${g.credit} them.`
      },
      heat: { text: g.heat },
      poached: { text: poached.replace("Circuit Café", rivalName) },
      shoes: { text: g.shoes },
      stale: {
        answers: [
          { label: `Here's $6. Pick out the good ${g.stale.good} yourself.`, reply: `Now we're talking. Fresh ${g.stale.fresh} tomorrow.` },
          { label: "Good catch. I'll be choosier at the supply shop." }
        ],
        text: `Some of the ${g.stale.what} and stale lately. I can't make a good ${w.item} out of rubbish.`
      },
      tray: {
        answers: [{}, { label: `Go slowly. A slow ${w.item} beats a dropped one.` }],
        text: `The tray wobbles every time I pick it up. One of these days I'll send a whole ${g.dropped} flying.`
      }
    };
  }

  // A shop's loyalty data: the tea shop's, with its own rival named in the
  // farewells and its own wording for the grievances (gripeWords).
  function shopLoyalty(base, spec, rivalName) {
    const poached = base.loyalty.grievances.find((g) => {
      return g.id === "poached";
    }).text;
    const gripes = gripeWords(spec, rivalName, poached);
    const grievances = base.loyalty.grievances.map((g) => {
      const over = gripes[g.id];
      if (!over) {
        return g;
      }
      const answers = g.answers.map((a, i) => {
        return Object.assign({}, a, (over.answers || [])[i]);
      });
      return Object.assign({}, g, { answers, text: over.text });
    });
    return Object.assign({}, base.loyalty, {
      farewells: base.loyalty.farewells.map((f) => {
        return f.replace("Circuit Café", rivalName);
      }),
      grievances,
      moods: Object.assign({}, base.loyalty.moods, {
        loyal: base.loyalty.moods.loyal.map((m) => {
          return m.replace("This café", "This shop");
        })
      })
    });
  }

  // A shop's staff roles: the tea shop's, standing at their own `posts`,
  // with the shop's own `candidates`.
  function shopRoles(base, posts, candidates) {
    const roles = {};
    Object.keys(base.staff.roles).forEach((r) => {
      roles[r] = Object.assign({}, base.staff.roles[r], posts[r], { candidates: candidates[r] });
    });
    return roles;
  }

  // The words and names that differ between the districts' shops, in
  // order; the street and the store come from the district (AA.districts).
  function wordsFor(d, w) {
    return {
      cup: w.cup, district: d.street, grocery: d.grocery.name, item: w.item, items: w.items, made: w.made, pantry: w.pantry,
      place: w.place, shop: w.shop, stock: w.stock
    };
  }

  const words = wordsFor(teaShop, {
    cup: "☕", item: "drink", items: "drinks", made: "brewed", pantry: "pantry", place: "cafe", shop: "café", stock: "leaves"
  });

  const tea = {
    aiMenu, automate, chat, equipment, ingredients, jobs, kitchen, kitchenKind: teaShop.kitchenKind, levels, loan,
    loanForLevel, loyalty, notes, outfits, perkModes, recipes, renamed, retired, rival, staff, words
  };

  // A district's game data (shopdata.js): the tea shop's, with the shop's
  // own parts swapped in. `spec(base, here)` returns them: its
  // ingredients, equipment, `jobs` (if any), recipes, notes, robot menu
  // (`aiMenu`), `rival`, `kitchen` times, chat `topics`, staff `posts` and
  // applicants (`staff`), grievance wording (`gripes`, see gripeWords),
  // `menuSlots`, `words` (as the tea shop's, less the street and store) and
  // `oneToolPerStation` where each station keeps one tool. `here` is its
  // entry in AA.districts: the loan, kitchen, street, store and rival's
  // name come from there.
  function shopData(base, here, spec) {
    return Object.assign({}, base, {
      aiMenu: spec.aiMenu,
      chat: Object.assign({}, base.chat, { topics: spec.topics }),
      equipment: spec.equipment,
      ingredients: spec.ingredients,
      jobs: spec.jobs || {},
      kitchen: spec.kitchen,
      kitchenKind: here.kitchenKind,
      // A fresh loan from Victoria for the shop and its kit.
      loan: Object.assign({}, base.loan, { start: here.loan }),
      loyalty: shopLoyalty(base, spec, here.rival),
      menuSlots: spec.menuSlots,
      notes: spec.notes,
      recipes: spec.recipes,
      renamed: {},
      retired: { equipment: {}, ingredients: {} },
      rival: spec.rival,
      staff: Object.assign({}, base.staff, { roles: shopRoles(base, spec.posts, spec.staff) }),
      words: wordsFor(here, spec.words)
    }, spec.oneToolPerStation ? { oneToolPerStation: true } : {});
  }

  // Each district's game data, by its id. AA.data is the one for the
  // district the player is in now (AA.district(), from rules.js); the tea
  // shop's when nothing says otherwise.
  AA.datasets = { tea };
  AA.addDataset = (id, spec) => {
    const here = AA.districts.get(id);
    AA.datasets[id] = shopData(tea, here, spec(tea, here));
  };
  Object.defineProperty(AA, "data", {
    configurable: true,
    enumerable: true,
    get() {
      return AA.datasets[AA.district ? AA.district() : "tea"] || tea;
    }
  });
})();
