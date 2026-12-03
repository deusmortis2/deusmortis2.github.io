// Customers: who they are, what they say, and how they move about. Each has
// a standing sprite in img/analog/people/. Those marked `turns` (all of
// them now) have eight-way walk frames and a sitting pose for each heading.
// Those who can be hired also have a uniform (`uniformPx`, see dress()).
(function () {
  const AA = (window.AA = window.AA || {});
  // Sprite height in the source art (pixels), standing and sitting. All art
  // is drawn at one scale, so stage height is just pixels times `scale`.
  const scale = 0.06;
  const roster = [
    { id: "c1", name: "Imani", px: [263, 236], turns: true, uniformPx: 262, lines: [
      "I come in for the tea and stay for the quiet.",
      "My gran made tea in a pot just like yours.",
      "I tried the robot place once. It felt like ordering from a vending machine."
    ] },
    { id: "c2", name: "Marco", px: [253, 231], turns: true, uniformPx: 256, lines: [
      "Long shift today. A hot cup is exactly what I need.",
      "You can taste when someone actually cares about the brew.",
      "My kids think robots are cool. I think robots can't make a decent cuppa."
    ] },
    { id: "c3", name: "Edith", px: [246, 222], turns: true, uniformPx: 258, lines: [
      "Seventy years of tea, dear, and I still like trying new ones.",
      "Not too hot, not too strong. That's the secret.",
      "When I was young, every corner had a tea room. It's nice to see one again."
    ] },
    { id: "c4", name: "Jax", px: [261, 234], turns: true, uniformPx: 260, lines: [
      "Strong black tea. Like my playlists.",
      "I'm writing a song about this place. Working title: Steep.",
      "Robots can't headbang. Advantage: humans."
    ] },
    { id: "c5", name: "Ravi", px: [255, 232], turns: true, uniformPx: 275, lines: [
      "A little ginger in tea fixes almost anything.",
      "I like to sit and watch the street go by with a warm cup.",
      "Spices should be ground fresh. You can smell the difference."
    ] },
    { id: "c6", name: "Kenji", px: [273, 270], turns: true, lines: [
      "Thanks for keeping the aisles wide. Not every café does.",
      "I'm studying for exams. Tea keeps me going.",
      "Green tea, no sugar. Clean and simple."
    ] },
    { id: "c7", name: "Sam", px: [259, 249], turns: true, lines: [
      "This is Biscuit. She's a very good girl and she knows it.",
      "Just finished a run on my new blades. Time to refuel.",
      "Biscuit says hello. Well, she wags hello."
    ] },
    { id: "c8", name: "Amira", px: [223, 205], turns: true, uniformPx: 224, lines: [
      "I love the smell of jasmine tea in the evening.",
      "My friends and I meet here after class.",
      "Do you have anything with mint? Mint is my favourite."
    ] },
    { id: "c9", name: "Joseph", px: [248, 237], turns: true, lines: [
      "My grandfather dried his own herbs. Chamomile, mint, sage.",
      "Slow down, young one. Tea is not a race.",
      "A good cup is shared. That's the old way."
    ] },
    { id: "c10", name: "Kwame", px: [257, 235], turns: true, uniformPx: 256, lines: [
      "I could talk about tea all afternoon. Ask anyone.",
      "I run the bakery two streets down. We should team up.",
      "Every good conversation starts with a hot drink."
    ] },
    { id: "c11", name: "Daniel", px: [261, 251], turns: true, lines: [
      "Honey here is my guide dog. She found your door all by herself.",
      "I can tell good tea by the smell before it reaches the table.",
      "The robot café's touch screens are no use to me. A friendly voice is."
    ] },
    { id: "c12", name: "Nova", px: [270, 241], turns: true, lines: [
      "I design apps for a living, but I still like real things made by hand.",
      "My jacket lights up. My tea should too. Just kidding.",
      "Honestly, I came here to escape screens for an hour."
    ] },
    { id: "c13", name: "Lucía", px: [255, 231], turns: true, lines: [
      "My mother weaves cloth like this. It takes weeks.",
      "Hand-made takes longer, and it's worth it.",
      "A little honey, please. Just a little."
    ] },
    { id: "c14", name: "Theo", px: [269, 245], turns: true, uniformPx: 291, lines: [
      "Sorry about the paint. I came straight from the studio.",
      "I want to paint this café one day. The light is lovely.",
      "Art and tea: both are better when you take your time."
    ] },
    { id: "c15", name: "Pip", px: [255, 231], turns: true, uniformPx: 260, lines: [
      "Every patch on my jacket is from a place I've been. Need a tea one!",
      "Pink milk tea when? Asking for me.",
      "The robots here are polite, but they never laugh at my jokes."
    ] },
    { id: "c16", name: "Desmond", px: [256, 243], turns: true, lines: [
      "First week at the new job. I need a cup that tastes like home.",
      "My grandma swears by rooibos. I'm starting to see why.",
      "I like a place where the music is low and the tea is strong."
    ] }
  ];
  const placeLines = {
    aicafe: [
      "The drinks here are always on time. Never surprising, though.",
      "The waiter-bot says the same thing to everyone.",
      "It's tidy in here. A bit too tidy."
    ],
    cafe: [
      "It feels warm in here. Not just the tea.",
      "I'll tell my friends about this place.",
      "Do you make everything yourself? That's brilliant."
    ],
    grocery: [
      "I can never find the honey in here.",
      "The clerk-bot rings things up so fast.",
      "Fresh leaves make all the difference."
    ],
    // Sugarloop Lane.
    aidonutshop: [
      "Every donut here is exactly the same. Exactly.",
      "The fryer-arm never drips. It's a bit unsettling.",
      "Quick, I'll give them that. Not much love in it, though."
    ],
    donutgrocery: [
      "Who buys this much flour? Oh. Donut people.",
      "The clerk-bot weighed my eggs. Twice.",
      "Pink everything in here. I quite like it."
    ],
    donutshop: [
      "It smells like a fairground in here. In a good way.",
      "Still warm! You can't get that from a robot.",
      "I'll bring the whole office next time."
    ],
    // Rye Street.
    aisandwichshop: [
      "The robot arm builds the same sandwich every time. To the millimetre.",
      "The toaster beeps when it's done. Then it beeps again. Just in case.",
      "Fast, I'll give them that. Bit cold, though. The sandwich and the service."
    ],
    sandwichgrocery: [
      "Twelve kinds of cheese and not one of them is the one I came for.",
      "The clerk-bot slices the salami thinner than paper. Show-off.",
      "Gold everything in here. Very fancy for a cheese shop."
    ],
    sandwichshop: [
      "You can smell the bread from the street. That's how they got me.",
      "Proper thick slices. A robot would never.",
      "I watched you build it right in front of me. That's half the fun."
    ],
    // Ember Row.
    aipizzashop: [
      "The robot arm spreads the sauce in a perfect spiral. Every single time.",
      "They slice it into exactly eight. I asked for six. Request denied.",
      "Quick, I'll give them that. But it tastes like it was made by a printer."
    ],
    pizzagrocery: [
      "Four kinds of dough and I still can't decide.",
      "The clerk-bot weighs every olive. Every one.",
      "All this chrome and neon, just to buy some mozzarella."
    ],
    pizzashop: [
      "You can smell that oven from the end of the street.",
      "Bubbling cheese and a proper crust. A robot would never.",
      "I watched you make it right in front of me. That's half the fun."
    ]
  };

  function find(id) {
    return roster.find((p) => {
      return p.id === id;
    });
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  // Someone not already in the scene.
  // Hired staff are at work, so they never turn up as customers.
  function stranger(busy) {
    const away = busy.concat(AA.state ? Object.values(AA.state.staff) : []);
    const free = roster.filter((p) => {
      return !away.includes(p.id);
    });
    return pick(free.length ? free : roster);
  }

  function spawn(person, x, y) {
    const el = AA.ui.actor(`people/${person.id}.png`, { h: person.px[0] * scale, x, y });
    el.dataset.who = person.id;
    el.classList.add("gait");
    return el;
  }

  // Customers with eight-way art sit facing the table: each seat says
  // which way (`face`, a compass point). The rest have one front pose.
  // A seat's `z`, when given, sets the depth, so a chair back cut from the
  // scene can be drawn in front of the sitter.
  function sit(el, person, seat) {
    el.style.transition = "none";
    const pose = person.turns ? `-sit-${seat.face || "s"}` : "-sit";
    el.src = `img/analog/people/${person.id}${pose}.png`;
    el.style.height = person.px[1] * scale + "%";
    el.style.left = seat.x + "%";
    el.style.top = seat.y + "%";
    el.style.zIndex = seat.z || Math.round(seat.y);
    el.style.setProperty("--lean", "0deg");
    el.classList.remove("flip");
  }

  function stand(el, person) {
    el.src = `img/analog/people/${person.id}.png`;
    el.style.height = person.px[0] * scale + "%";
  }

  // Hired staff work in uniform: eight-way art of their own under the id
  // `<id>-staff` (tools/staffbuild.py), shown `uniformPx` tall in the same
  // source pixels as `px`. Applicants and customers keep their own clothes.
  function uniformId(person) {
    return person.uniformPx ? `${person.id}-staff` : person.id;
  }

  // The face for a line said by a hired worker.
  function staffFace(person) {
    return `people/${uniformId(person)}.png`;
  }

  // Puts a worker on stage into uniform where they stand, still facing
  // the same way.
  function dress(el, person) {
    if (!person.uniformPx) {
      return;
    }
    const id = uniformId(person);
    el.dataset.who = id;
    el.dataset.eight = "1";
    el.dataset.facing = el.dataset.facing || "s";
    el.style.height = person.uniformPx * scale + "%";
    AA.ui.stride(el, AA.ui.gait(id), false, 0);
  }

  // Customers step and turn with walk cycles built from their own sprite.
  // Robots roll on wheels, so they glide without one.
  function gaitOf(el) {
    const id = el.dataset.who;
    if (!id) {
      return null;
    }
    return AA.ui.gait(id, `img/analog/people/${id}.png`);
  }

  // Walk through a list of points at a steady pace: `speed` stage percent
  // a second (14 when not given, the customers' pace).
  async function walkPath(el, pts, speed) {
    const pace = speed || 14;
    for (const [px, py] of pts) {
      // Go around the furniture rather than straight through it.
      const fx0 = parseFloat(el.style.left);
      const fy0 = parseFloat(el.style.top);
      for (const [x, y] of AA.world.route(fx0, fy0, px, py)) {
        const fx = parseFloat(el.style.left);
        const fy = parseFloat(el.style.top);
        const ms = Math.max(250, (AA.world.dist(fx, fy, x, y) / pace) * 1000);
        // Each leg starts where the last one ended.
        // eslint-disable-next-line no-await-in-loop
        await AA.ui.move(el, x, y, ms, gaitOf(el));
      }
    }
  }

  function chatLine(person, place) {
    return pick(person.lines.concat(placeLines[place] || []));
  }

  // Lets the player press Q on someone for a chat.
  function chatty(el, person, place, label) {
    return AA.world.add({
      el,
      label: label || `Talk to ${person.name}`,
      use: () => {
        return AA.ui.say([{ face: `people/${person.id}.png`, text: chatLine(person, place), who: person.name }]);
      }
    });
  }

  // Ambient crowd. `plan(person)` returns the steps of one visit:
  // { path: [[x, y]...], wait: ms, seat?: {x, y}, done?: fn }.
  // Walks and waits stop by themselves when the scene ends.
  function crowd(opts) {
    const alive = AA.ui.here();
    const here = [];
    async function visit(person, steps) {
      here.push(person.id);
      const start = steps[0].path[0];
      const el = spawn(person, start[0], start[1]);
      const thing = chatty(el, person, opts.place);
      for (const st of steps) {
        // A visit is a sequence of walks and pauses.
        // eslint-disable-next-line no-await-in-loop
        await walkPath(el, st.path);
        if (st.seat) {
          sit(el, person, st.seat);
        }
        // eslint-disable-next-line no-await-in-loop
        await AA.ui.wait(st.wait || 0);
        if (st.seat) {
          stand(el, person);
        }
        if (st.done) {
          st.done();
        }
      }
      AA.world.remove(thing);
      el.remove();
      here.splice(here.indexOf(person.id), 1);
    }
    function launch() {
      const person = stranger(here);
      const steps = opts.plan(person);
      if (steps) {
        visit(person, steps);
      }
    }
    async function loop() {
      while (alive()) {
        if (here.length < opts.max) {
          launch();
        }
        // The crowd tops itself up every few seconds.
        // eslint-disable-next-line no-await-in-loop
        await AA.ui.wait(opts.every + Math.random() * opts.every);
      }
    }
    (opts.seed || []).forEach((steps) => {
      const person = stranger(here);
      const plan = steps(person);
      if (plan) {
        visit(person, plan);
      }
    });
    loop();
  }

  AA.people = {
    chatLine, chatty, crowd, dress, find, pick, roster, scale, sit, spawn, staffFace, stand, stranger, walkPath
  };
})();
