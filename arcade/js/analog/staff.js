// Hiring staff. As the café's reputation closes in on Circuit Café's, people
// want to work there, but Victoria must approve each position first. Then
// the player puts up a Help Wanted sign in the café window, applicants walk
// in one at a time while the café is closed, and whoever is hired works the
// café from then on. Positions open in a fixed order: a waitress (who
// carries cups out to the tables), then a cashier (who takes the orders),
// then a chef (who makes the drinks). All three are needed before the shop
// can move up a level. What they do during service is in crew.js.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const S = () => {
    return AA.data.staff;
  };
  // Floor in front of the left front window, where the sign hangs.
  const signSpot = { x: 22, y: 79 };
  // Where applicants wait to be interviewed.
  const waitSpot = { x: 48, y: 60 };
  let sign = null;
  // Hired staff on stage in the café, by role, and their Q targets.
  let workers = {};
  let things = {};

  function role(id) {
    return S().roles[id];
  }

  const R = () => {
    return AA.rules;
  };

  function candidate(roleId, personId) {
    return R().candidate(roleId, personId);
  }

  // Positions still to fill, in the order they must be filled.
  function open() {
    return R().openRoles(AA.state);
  }

  function lower(roleId) {
    return role(roleId).title.toLowerCase();
  }

  // Said at closing time the first day a new hire becomes possible.
  function nudge() {
    if (!R().hireNews(AA.state)) {
      return null;
    }
    return `You're catching up with ${AA.data.rival.name}, and people around town are ` +
      "talking about working for you. Ask Victoria about hiring staff.";
  }

  function progressLine() {
    const s = AA.state;
    const have = Object.keys(s.staff).map((r) => {
      return `${AA.people.find(s.staff[r]).name} (${lower(r)})`;
    });
    const team = have.length ? `Your team: ${have.join(", ")}.` : "You have no staff yet.";
    const worry = AA.loyalty.worries();
    if (!open().length) {
      return `${team} That's a full team, and the ${AA.data.words.shop} can run itself. Well done.${worry}`;
    }
    const next = R().nextRole(s);
    const need = open().map(lower).join(", ");
    return `${team} Before the shop can grow you'll need: ${need}. ` +
      `Next up is a ${lower(next)}, who ${role(next).removes}.${worry}`;
  }

  // Victoria's office ----------------------------------------------------

  async function office(v) {
    const s = AA.state;
    if (s.hiring) {
      const t = role(s.hiring.role).title.toLowerCase();
      await ui().say([v(s.hiring.sign ?
        `I've already approved a ${t}. Interview the applicants at your ${AA.data.words.shop} while it's closed.` :
        `I've already approved a ${t}. Put that Help Wanted sign up in your ${AA.data.words.shop}'s front window.`)]);
      return;
    }
    if (!open().length) {
      await ui().say([v("Your team is complete. Look after them and they'll look after you.")]);
      return;
    }
    if (R().closeness(s) < R().hireNeeds(s)) {
      const target = Math.ceil(s.rivalRep * R().hireNeeds(s));
      await ui().say([
        v("Not yet. Staff cost wages every day, and you can't afford them until more people know your name."),
        v(`You're at ${s.rep} reputation and ${AA.data.rival.name} is at ${s.rivalRep}. Reach about ${target} at today's numbers and ask me again.`),
        v(`When you do, your next hire will be a ${lower(R().nextRole(s))}, who ${role(R().nextRole(s)).removes}.`)
      ]);
      return;
    }
    // Only the next position in order is offered.
    const next = R().nextRole(s);
    const t = lower(next);
    const first = Object.keys(s.staff).length ? "" :
      " Staff come in order: a waitress first, then a cashier, then a chef.";
    // Someone quit: the post is theirs to fill again straight away.
    const opener = (s.vacant || []).includes(next) ?
      `So your ${t} walked out on you. These things happen. Look after the next one.` :
      `You're catching up with the robots.${first}`;
    const pick = await ui().choose(
      `${opener} You can take on a ${t} now: one who ${role(next).removes}.`,
      [{ label: `Hire a ${t}`, value: next }, { label: "Not yet", value: "" }],
      "Victoria", "victoria-face.png");
    if (!pick || !R().startHiring(s, pick)) {
      return;
    }
    AA.game.save(true);
    await ui().say([
      v(`Approved. You may hire one ${t}.`),
      v(`Here's a Help Wanted sign. Put it up in your ${AA.data.words.shop}'s front window and people will come asking.`),
      v("Interview them properly. Each one has different strengths, and not every applicant is a good choice. Wages come out of the till at closing.")
    ]);
  }

  // The café -------------------------------------------------------------

  function line(person, text) {
    return { face: `people/${person.id}.png`, text, who: person.name };
  }

  // A line from someone already on the team, in their uniform.
  function staffLine(person, text) {
    return { face: AA.people.staffFace(person), text, who: person.name };
  }

  // Sets a hired worker to work: in uniform from now on (also for staff
  // hired in an older save, as this runs each time the café is drawn).
  function worker(roleId, el) {
    const person = AA.people.find(AA.state.staff[roleId]);
    workers[roleId] = el;
    AA.people.dress(el, person);
    things[roleId] = AA.world.add({
      el,
      // Greyed out while a pep talk is cooling down.
      dim: () => {
        return canPepTalk() && AA.rules.pepReadyIn(AA.state, performance.now()) > 0;
      },
      label: () => {
        if (canPepTalk()) {
          return pepLabel(roleId, person);
        }
        return serving() ? `Talk to ${person.name} (${lower(roleId)})` : AA.loyalty.label(roleId, person);
      },
      // Close by only, so staff never steal Q from the kitchen stations.
      r: 5,
      // In the suit, a pep talk that can be given now wins Q over anything
      // else in reach, even urgent customers (they count 100). Not while
      // cooling down or already fired up, so a greyed-out prompt never
      // blocks the kitchen.
      urgent: () => {
        return pepReady(roleId) ? 200 : 0;
      },
      use: () => {
        if (canPepTalk()) {
          return pepTalk(roleId, person);
        }
        // While the café is closed: the loyalty talk (loyalty.js).
        if (!serving()) {
          return AA.loyalty.talk(roleId);
        }
        // Their small talk in this district (AA.districts `talk.staff`).
        const lines = AA.districts.here().talk.staff;
        return ui().say([staffLine(person, AA.people.pick(lines[roleId]))]);
      }
    });
  }

  function serving() {
    return Boolean(AA.service && AA.service.active());
  }

  // In the business suit during service, talking to a worker is a pep talk
  // that speeds that one worker up for a few seconds (AA.rules.motivate).
  function canPepTalk() {
    return AA.rules.outfit(AA.state) === "suit" && Boolean(AA.service && AA.service.active());
  }

  // True when a pep talk to `roleId` would work right now.
  function pepReady(roleId) {
    const t = performance.now();
    return canPepTalk() && AA.rules.pepReadyIn(AA.state, t) <= 0 &&
      AA.rules.motivatedFor(AA.state, roleId, t) <= 0;
  }

  // The Q prompt on a worker in the suit: who is fired up, the cooldown,
  // or the offer.
  function pepLabel(roleId, person) {
    const t = performance.now();
    const boost = AA.rules.motivatedFor(AA.state, roleId, t);
    const wait = AA.rules.pepReadyIn(AA.state, t);
    if (boost > 0) {
      return `${person.name} is fired up (${Math.ceil(boost / 1000)}s)`;
    }
    if (wait > 0) {
      return `Motivate ${person.name} (ready in ${Math.ceil(wait / 1000)}s)`;
    }
    return `Motivate ${person.name}`;
  }

  const cheers = [
    "You've got it, boss!",
    "Right away! Watch me go.",
    "On it. Let's show those robots how it's done!"
  ];

  // No dialogue box: the café keeps running, so the few seconds of the
  // boost are spent working, not reading. The worker glows while it lasts.
  function pepTalk(roleId, person) {
    const out = AA.rules.motivate(AA.state, roleId, performance.now());
    if (!out.ok) {
      ui().toast(out.msg);
      return;
    }
    ui().toast(`📣 ${person.name}: "${AA.people.pick(cheers)}" ${out.msg}`);
    const el = workers[roleId];
    if (!el) {
      return;
    }
    // Harmless if the scene has gone: the element is simply detached.
    el.classList.add("pepped");
    setTimeout(() => {
      el.classList.remove("pepped");
    }, AA.data.outfits.motivate.ms);
  }

  function showSign() {
    const h = AA.state.hiring;
    const el = ui().prop(`<span>HELP WANTED</span><small>${role(h.role).title}</small>`, "sign wanted",
      { left: signSpot.x + "%", top: "85%" });
    const thing = AA.world.add({
      label: "Help Wanted sign: applicants", r: 9, tagUp: 6, use: applicants, x: signSpot.x, y: signSpot.y
    });
    sign = { el, thing };
  }

  function takeDown() {
    if (sign) {
      sign.el.remove();
      AA.world.remove(sign.thing);
      sign = null;
    }
  }

  async function postSign(thing) {
    AA.world.remove(thing);
    AA.state.hiring.sign = true;
    AA.game.save(true);
    showSign();
    await ui().say([{
      face: null,
      text: `You hang the Help Wanted sign in the front window. Wait here while the ${AA.data.words.shop} is closed and applicants will drop by.`,
      who: ""
    }]);
    arrivals();
  }

  async function hire(roleId, personId, el) {
    const s = AA.state;
    const person = AA.people.find(personId);
    const c = R().hire(s, roleId, personId);
    AA.game.save(true);
    takeDown();
    await ui().say([
      line(person, "Really? Thank you! I'll start right away."),
      { face: null, text: `${person.name} is your new ${lower(roleId)}. Wage: $${c.wage} a day, paid at closing.`, who: "" },
      { face: null, text: `From now on ${person.name} ${role(roleId).removes}. You can still lend a hand whenever you like.`, who: "" }
    ]);
    const post = role(roleId).post;
    const who = el || AA.people.spawn(person, AA.cafeSpots.door.x, AA.cafeSpots.door.y);
    await AA.people.walkPath(who, [[post.x, post.y]]);
    worker(roleId, who);
    if (!open().length) {
      ui().toast(`Waitress, cashier and chef hired. Your ${AA.data.words.shop} can run itself now!`);
    }
  }

  // The sign lists everyone interviewed so far, ready to hire.
  function applicants() {
    const h = AA.state.hiring;
    if (!h.met.length) {
      return ui().say([{ face: null, text: `No one has applied yet. Wait in the ${AA.data.words.shop} while it's closed.`, who: "" }]);
    }
    const rows = h.met.map((id) => {
      const c = candidate(h.role, id);
      const p = AA.people.find(id);
      return `<tr><td><b>${p.name}</b><br><small>${ui().esc(c.strength)}</small></td><td>$${c.wage}/day</td>` +
        `<td><button type="button" class="btn small" data-hire="${id}">Hire</button></td></tr>`;
    }).join("");
    const left = R().applicants(AA.state, h.role).filter((c) => {
      return !h.met.includes(c.id);
    }).length;
    const more = left ? `<p class="aa-note">${left} more may still apply.</p>` : "";
    const body = ui().modal(`Applicants: ${role(h.role).title}`, `<table class="shop">${rows}</table>${more}`, { wide: true });
    body.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-hire]");
      if (btn) {
        ui().closeModal();
        hire(h.role, btn.dataset.hire);
      }
    });
    return null;
  }

  async function interview(c, person) {
    const h = AA.state.hiring;
    R().meet(AA.state, c.id);
    AA.game.save(true);
    const t = lower(h.role);
    await ui().say([
      line(person, `Hello! I saw your sign. I'd love to be your ${t}.`),
      line(person, c.pitch),
      { face: null, text: `${c.strength} Wage: $${c.wage} a day.`, who: `Interview: ${person.name}` }
    ]);
    const pick = await ui().choose(`Hire ${person.name} as your ${t}?`, [
      { label: `Hire ${person.name} ($${c.wage} a day)`, value: "hire" },
      { label: "I'll think about it", value: "later" }
    ]);
    if (pick === "hire") {
      return "hire";
    }
    await ui().say([line(person, "No problem. I've left my details on your sign. Have a think.")]);
    return "later";
  }

  // One applicant walks in, waits to be interviewed, then leaves or starts.
  async function visit(c, alive) {
    const person = AA.people.find(c.id);
    const { door } = AA.cafeSpots;
    const el = AA.people.spawn(person, door.x, door.y);
    await AA.people.walkPath(el, [[door.x, 76], [waitSpot.x, waitSpot.y]]);
    if (!alive()) {
      el.remove();
      return;
    }
    ui().toast(`${person.name} saw your Help Wanted sign. Press Q to interview.`);
    const p = AA.world.spot(el);
    const mark = ui().prop("✎", "bubble", { left: p.x + "%", top: p.top - 1 + "%" });
    const how = await new Promise((resolve) => {
      let thing = null;
      const timer = setInterval(() => {
        if (!alive()) {
          finish("gone");
        }
      }, 250);
      function finish(out) {
        clearInterval(timer);
        AA.world.remove(thing);
        mark.remove();
        resolve(out);
      }
      thing = AA.world.add({
        el, label: `Interview ${person.name}`, r: 15, urgent: true,
        use: () => {
          clearInterval(timer);
          return interview(c, person).then(finish);
        }
      });
    });
    if (how === "hire") {
      await hire(AA.state.hiring.role, c.id, el);
      return;
    }
    await AA.people.walkPath(el, [[door.x, 76], [door.x, door.y]]);
    el.remove();
  }

  // Applicants for the open position come by one at a time.
  async function arrivals() {
    const onStage = ui().here();
    const alive = () => {
      return onStage() && !AA.service.active() && Boolean(AA.state.hiring);
    };
    await ui().wait(2500);
    while (alive()) {
      const h = AA.state.hiring;
      const next = R().applicants(AA.state, h.role).find((c) => {
        return !h.met.includes(c.id);
      });
      if (!next) {
        return;
      }
      // One applicant at a time.
      // eslint-disable-next-line no-await-in-loop
      await visit(next, alive);
      // eslint-disable-next-line no-await-in-loop
      await ui().wait(3500);
    }
  }

  // Called each time the café scene is drawn. Whoever has the next shift
  // off stays at home until closing.
  function cafe() {
    const s = AA.state;
    sign = null;
    workers = {};
    things = {};
    Object.keys(s.staff).forEach((r) => {
      if (s.dayOff === r) {
        return;
      }
      const post = role(r).post;
      worker(r, AA.people.spawn(AA.people.find(s.staff[r]), post.x, post.y));
    });
    AA.loyalty.watch();
    if (!s.hiring) {
      return;
    }
    if (!s.hiring.sign) {
      const thing = AA.world.add({
        label: "Put up the Help Wanted sign", r: 9, tagUp: 6,
        use: () => {
          return postSign(thing);
        },
        x: signSpot.x, y: signSpot.y
      });
      return;
    }
    showSign();
    arrivals();
  }

  // The hired worker's sprite in the café, if they are on stage.
  function on(roleId) {
    const el = workers[roleId];
    return el && el.isConnected ? el : null;
  }

  // A worker going home for their day off walks out of the front door.
  async function leave(roleId) {
    const el = workers[roleId];
    AA.world.remove(things[roleId]);
    delete workers[roleId];
    delete things[roleId];
    if (!el || !el.isConnected) {
      return;
    }
    const { door } = AA.cafeSpots;
    await AA.people.walkPath(el, [[door.x, 76], [door.x, door.y]]);
    el.remove();
  }

  AA.staff = { cafe, leave, nudge, office, on, progressLine };
})();
