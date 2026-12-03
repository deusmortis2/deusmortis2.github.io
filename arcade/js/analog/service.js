// A day of service at the player's café. Customers walk in and queue at the
// counter. The player (or a hired cashier) takes their order there, and they
// go and sit down. The player (or a hired chef) then walks the kitchen
// stations to make each drink (pantry, grinding table, stove), and the
// player (or a hired waitress) carries the cup to the table and the
// customer pays. The order tickets in the corner show every step, and the
// next station glows. AA.rules decides everything (see the kitchen section
// of rules.js); this file is the show, and crew.js walks the staff about.
// Every district's shop runs through here, with its own kitchen (the rules'
// kitchen plug-ins) and AA.data.words. What only some kitchens have comes
// from the shop's layout (`hooks`, see AA.shop.hooks in cafe.js):
// - `prepLine(prep)`: [icon, words] for what the player is making, on the
//   ticket rail; `prepIcon(prep)`: what follows the player about for it
//   (the first ingredient's icon when there is no hook);
// - `loadIcon(load)`, `loadName(load)`: an armful being carried (`k.load`);
// - `stoveSign(st, left)`, `stoveToast(st)`: the sign over a running stove
//   or fryer, and the toast when it needs the player;
// - `acts`: station acts the shop's own scene handles (`acts[act](station,
//   a)`: the tea shop's grinding, the sandwich shop's fridge, the pizza
//   shop's pickers);
// - `bubble(station, text)`: a short word over a station that refused (a
//   kitchen only sets `bubble` on an action when its shop has this hook);
// - `putBack(prep)`: what putting the ingredients down is called, where
//   they can be put down with a cup in hand;
// - `unfinished(recipeId, name)`: why something can't be served yet;
// - `openingJob`: a job the player always has, said at opening.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const R = () => {
    return AA.rules;
  };
  let open = false;
  let day = null;

  function shuffle(list) {
    const out = list.slice();
    out.forEach((_, i) => {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    });
    return out;
  }

  function now() {
    return performance.now();
  }

  function kit() {
    return R().kitchen(AA.state);
  }

  function drink(recipeId) {
    return AA.data.recipes[recipeId].name;
  }

  function line(person, text) {
    return { face: `people/${person.id}.png`, text, who: person.name };
  }

  // The district's own words (AA.data.words): "drink" or "donut" and so on.
  function W() {
    return AA.data.words;
  }

  // The shop's own parts of the service (see the top of this file).
  function H() {
    return AA.shop.hooks();
  }

  // Ready to serve: not something its kitchen still has to finish.
  function finished(item) {
    return !R().unfinished(AA.state, item);
  }

  function tell(text) {
    return ui().say([{ face: null, text, who: "" }]);
  }

  // Satisfied customers sometimes share an idea (a research note).
  async function share(dayState, person) {
    const id = R().maybeShare(AA.state, dayState);
    if (!id) {
      return;
    }
    const note = AA.data.notes[id];
    const extra = R().shelfNames(id);
    const shelf = extra.length ? ` The Supply Store will now stock: ${extra.join(", ")}.` : "";
    await ui().say([
      line(person, note.text.replace(/^[^:]+: /, "").replace(/^"|"$/g, "")),
      { face: null, text: `New idea in your notebook: ${AA.data.recipes[id].name}.${shelf} Get it approved by Victoria.`, who: "Research" }
    ]);
  }

  function bubble(el, mark) {
    const p = AA.world.spot(el);
    return ui().prop(mark, "bubble", { left: p.x + "%", top: p.top - 1 + "%" });
  }

  // Customers leave from the counter or from their seat.
  async function leave(el, from) {
    const { counter, door } = AA.cafeSpots;
    const start = from ? [from.aisle] : [[counter.x + 6, counter.y + 3]];
    await AA.people.walkPath(el, start.concat([[door.x, 78], [door.x, door.y]]));
    el.remove();
  }

  // Taking an order --------------------------------------------------------

  // The customer picks from the menu. A drink the shop cannot make now
  // (out of stock, counting orders already taken) sends them away.
  function choice() {
    const s = AA.state;
    const id = AA.people.pick(s.menu);
    return R().orderable(s).includes(id) ? id : { out: id };
  }

  function record(person, recipeId) {
    const order = R().takeOrder(AA.state, recipeId, person.id, person.name, now());
    ui().toast(`New order: ${person.name}, ${drink(recipeId)}.`);
    return order;
  }

  // The player takes the order at the counter.
  async function takeByHand(person) {
    const id = choice();
    if (id.out) {
      await ui().say([line(person, `Hello! One ${drink(id.out)}, please.`)]);
      await tell(`You're out of ingredients for ${drink(id.out)}.`);
      await ui().say([line(person, "Oh. Never mind, then.")]);
      R().walkOut(AA.state);
      return "out";
    }
    await ui().say([line(person, `Hello! One ${drink(id)}, please.`)]);
    return record(person, id);
  }

  // A hired cashier takes it with no dialogue (crew.js walks her to the
  // till first).
  function takeByCashier(person) {
    const id = choice();
    const who = AA.people.find(AA.state.staff.cashier).name;
    if (id.out) {
      ui().toast(`${person.name} wanted ${drink(id.out)}, but you're out of ingredients. They left.`);
      R().walkOut(AA.state);
      return "out";
    }
    ui().toast(`${who} took ${person.name}'s order: ${drink(id)}.`);
    return R().takeOrder(AA.state, id, person.id, person.name, now());
  }

  // Waits at the counter. Resolves the order, or "gone" (out of patience),
  // "out" (nothing they wanted in stock) or "closed". Waiting only counts
  // while the game is not paused on a dialogue or panel. The player and a
  // hired cashier both may take the order; whoever claims it first does.
  function atCounter(d, el, person, here) {
    const limit = R().patience(AA.state);
    R().queue(AA.state, person.id);
    return ui().scoped((resolve) => {
      const mark = bubble(el, "!");
      let waited = 0;
      let thing = null;
      let timer = 0;
      function clear() {
        clearInterval(timer);
        AA.world.remove(thing);
        mark.remove();
        here.take = null;
        if (R().kitchen(AA.state).counter && R().kitchen(AA.state).counter.who === person.id) {
          R().leaveCounter(AA.state);
        }
      }
      function finish(how) {
        clear();
        resolve(how);
      }
      // The cashier calls this once she has claimed the order.
      here.take = () => {
        finish(takeByCashier(person));
      };
      timer = setInterval(() => {
        if (R().counterBy(AA.state)) {
          return;
        }
        if (d.closing) {
          finish("closed");
          return;
        }
        if (!AA.world.paused()) {
          waited += 250;
        }
        mark.classList.toggle("cross", waited > limit * 0.6);
        if (waited >= limit) {
          R().walkOut(AA.state);
          ui().toast(`${person.name} gave up waiting at the counter.`);
          finish("gone");
        }
      }, 250);
      thing = AA.world.add({
        el,
        label: `Take ${person.name}'s order`,
        r: 12,
        urgent: true,
        // Orders are taken across the counter, from the kitchen side, so a
        // waiting customer never steals Q from a table in the dining room.
        when: () => {
          const me = AA.world.player();
          return Boolean(me) && me.y < AA.cafeSpots.counter.y - 15;
        },
        use: () => {
          if (!R().claimCounter(AA.state, "player")) {
            if (R().counterBy(AA.state) === "cashier") {
              ui().toast(`${AA.people.find(AA.state.staff.cashier).name} is already taking ${person.name}'s order.`);
            }
            return null;
          }
          return takeByHand(person).then(finish);
        }
      });
      return clear;
    });
  }

  // Seated customers --------------------------------------------------------

  function cupFor(entry) {
    const cup = kit().cup;
    return Boolean(cup) && cup.recipe === entry.order.recipe && finished(cup);
  }

  // A ready cup on the pass for this customer: Q serves it from the seat.
  function passFor(entry) {
    return !cupFor(entry) && Boolean(R().passCupFor(AA.state, entry.order.id, now()));
  }

  function seatLabel(entry) {
    const { name } = entry.person;
    if (cupFor(entry) || passFor(entry)) {
      return `Serve ${name}`;
    }
    const tray = kit().tray;
    if (tray && tray.order === entry.order.id) {
      return `${AA.people.find(AA.state.staff.waitress).name} is bringing ${name}'s ${drink(entry.order.recipe)}`;
    }
    if (R().canChat(AA.state, entry.order.id)) {
      return `Chat with ${name}`;
    }
    return `${name} is waiting for ${drink(entry.order.recipe)}`;
  }

  const moods = {
    best: "😊 They loved that!",
    fine: "🙂 They appreciated it.",
    miss: "😐 It didn't really land."
  };

  // Once per visit, a chat while they wait. The right topic for this
  // customer makes them happier with their cup (AA.rules.chatWith).
  async function chat(entry) {
    const { person } = entry;
    const c = AA.data.chat;
    const opts = Object.keys(c.topics).map((id) => {
      return { label: c.topics[id].label, value: id };
    });
    opts.push({ label: "Leave them be", value: "" });
    const topic = await ui().choose(`${person.name} is waiting for ${drink(entry.order.recipe)}. Say something?`,
      opts, person.name, `people/${person.id}.png`);
    if (!topic) {
      return;
    }
    const out = R().chatWith(AA.state, entry.order.id, topic);
    if (!out.ok) {
      return;
    }
    const said = c.topics[topic];
    await ui().say([
      { face: null, text: `"${said.say}"`, who: "" },
      line(person, out.grade === "best" ? said.hit : said.miss)
    ]);
    ui().toast(`${moods[out.grade]} ${person.name}'s satisfaction +${Math.round(out.bonus * 100)}%.`);
  }

  function praiseFor(out) {
    if (out.delighted) {
      return "What a lovely visit!";
    }
    return out.auto ? "Nice and steady." : "Mmm, made by hand.";
  }

  // The waitress serves a cup from her tray. No dialogue: the café keeps
  // running, so the customer's thanks (and any idea they share) are toasts.
  function serveBy(d, entry, hand) {
    const s = AA.state;
    const { person } = entry;
    const out = R().serveOrder(s, entry.order.id, null, hand);
    if (!out.ok) {
      return;
    }
    const who = AA.people.find(s.staff.waitress).name;
    d.stats.earned += out.paid;
    ui().hud();
    const id = entry.order.recipe;
    if (out.justAutomatable) {
      ui().toast(`You've made ${drink(id)} ${s.made[id]} times. You can switch it to automatic at the menu stand!`);
    }
    if (!out.happy) {
      d.stats.unhappy += 1;
      ui().toast(`${who} served ${person.name}, who grumbled about the wait and paid $${out.paid}.`);
      entry.resolve("unhappy");
      return;
    }
    d.stats.happy += 1;
    d.stats.slips += out.slip;
    const note = R().maybeShare(s, d.stats);
    const idea = note ? ` ${person.name} shared an idea: ${AA.data.recipes[note].name}. It's in your notebook.` : "";
    ui().toast(`${who} served ${person.name}: $${out.price}, plus $${out.tip} tip.${idea}`);
    entry.resolve("served");
  }

  // Q on a seated customer: serve the cup in hand, a chat (once per
  // visit), or a gentle word.
  async function serveSeat(d, entry) {
    const s = AA.state;
    const { person } = entry;
    const fromPass = passFor(entry);
    if (!cupFor(entry) && !fromPass && R().canChat(s, entry.order.id)) {
      await chat(entry);
      return;
    }
    const out = R().serveOrder(s, entry.order.id, null, fromPass ? "pass" : "cup", now());
    if (!out.ok && out.reason === "unfinished") {
      await tell(H().unfinished(entry.order.recipe, person.name));
      return;
    }
    if (!out.ok && out.reason === "wrong") {
      await tell(`That's ${drink(out.has)}, but ${person.name} ordered ${drink(entry.order.recipe)}. ` +
        `Serve it to whoever ordered ${drink(out.has)}, or bin it at the ${W().pantry}.`);
      return;
    }
    if (!out.ok) {
      ui().toast(`${person.name} is waiting for ${drink(entry.order.recipe)}. Check the ticket for the next step.`);
      return;
    }
    d.stats.earned += out.paid;
    ui().hud();
    const id = entry.order.recipe;
    if (out.justAutomatable) {
      ui().toast(`You've made ${drink(id)} ${s.made[id]} times. You can switch it to automatic at the menu stand!`);
    }
    if (!out.happy) {
      d.stats.unhappy += 1;
      await ui().say([line(person, "That took a while... Here's the money.")]);
      entry.resolve("unhappy");
      return;
    }
    d.stats.happy += 1;
    d.stats.slips += out.slip;
    await ui().say([line(person, `${praiseFor(out)} Here's $${out.price}, plus $${out.tip} tip!`)]);
    entry.resolve("served");
    await share(d.stats, person);
  }

  // Registers the order's customer straight away, so leaving (patience,
  // closing) works even before they reach the seat. Resolves "served",
  // "unhappy", "gone" or "closed".
  function seatWait(d, entry) {
    return ui().scoped((resolve) => {
      entry.resolve = (how) => {
        if (entry.thing) {
          AA.world.remove(entry.thing);
        }
        if (entry.mark) {
          entry.mark.remove();
        }
        d.seated.delete(entry.order.id);
        resolve(how);
      };
      d.seated.set(entry.order.id, entry);
      return () => {
        d.seated.delete(entry.order.id);
      };
    });
  }

  function seatUp(d, entry) {
    const { el, person, seat } = entry;
    AA.people.sit(el, person, seat);
    const p = AA.world.spot(el);
    entry.mark = ui().prop(W().cup, "bubble seat", { left: p.x + "%", top: p.top - 1 + "%" });
    entry.thing = AA.world.add({
      el,
      label: () => {
        return seatLabel(entry);
      },
      // Wide enough to reach the far chair at the corner table from the
      // aisle. Only urgent (winning over chatty neighbours) with their cup.
      r: 12,
      urgent: () => {
        return cupFor(entry);
      },
      use: () => {
        return serveSeat(d, entry);
      }
    });
  }

  // One customer, from the door to the counter, the seat and the door again.
  async function visit(d, seat) {
    const { counter, door } = AA.cafeSpots;
    const person = AA.people.stranger(d.guests);
    d.guests.push(person.id);
    const el = AA.people.spawn(person, door.x, door.y);
    const here = { el, person };
    d.counter = here;
    let how = null;
    try {
      await AA.people.walkPath(el, [[door.x, 76], [counter.x + 6, counter.y + 3], [counter.x, counter.y]]);
      how = d.closing ? "closed" : await atCounter(d, el, person, here);
    } finally {
      d.counter = null;
    }
    if (typeof how === "string") {
      d.seats.push(seat);
      d.stats.unhappy += how === "closed" ? 0 : 1;
      await leave(el);
      return;
    }
    const entry = { el, order: how, person, seat };
    const waiting = seatWait(d, entry);
    await AA.people.walkPath(el, [[counter.x + 4, 60], seat.aisle, [seat.x, seat.y]]);
    if (d.seated.has(entry.order.id)) {
      seatUp(d, entry);
    }
    const end = await waiting;
    if (end === "served") {
      AA.people.chatty(el, person, W().place);
      return;
    }
    if (end === "gone") {
      d.stats.unhappy += 1;
      ui().toast(`${person.name} got tired of waiting for ${drink(entry.order.recipe)} and left.`);
    }
    AA.people.stand(el, person);
    d.seats.push(seat);
    await leave(el, seat);
  }

  // The ticket rail, the glowing next station and what the player holds ---

  function stepsHtml(orderId, t) {
    const steps = R().ticket(AA.state, orderId, t);
    const first = steps.findIndex((st) => {
      return !st.done;
    });
    return steps.map((st, i) => {
      const cls = st.done ? "done" : (i === first ? "now" : "");
      const mark = st.done ? "✓ " : (i === first ? "▸ " : "");
      const label = st.id === "gather" ? "Ingredients" : st.label;
      const warn = st.warn ? ` <em class="warn">${ui().esc(st.warn)}</em>` : "";
      return `<span class="st ${cls}">${mark}${ui().esc(label)}${warn}</span>`;
    }).join("");
  }

  function forWhom(item) {
    const o = item.order === null ? null : R().orderById(AA.state, item.order);
    return o ? ` for ${o.name}` : " (nobody's waiting for it)";
  }

  // What the waitress and the chef are holding, for the rail.
  function staffHands(k) {
    const out = [];
    const s = AA.state;
    if (k.tray) {
      out.push(`<p class="carry">${W().cup} ${ui().esc(AA.people.find(s.staff.waitress).name)} is carrying: ` +
        `${ui().esc(drink(k.tray.recipe) + forWhom(k.tray))}</p>`);
    }
    const making = k.chef || k.chefCup;
    if (making) {
      out.push(`<p class="carry">🫙 ${ui().esc(AA.people.find(s.staff.chef).name)} is making: ` +
        `${ui().esc(drink(making.recipe) + forWhom(making))}</p>`);
    }
    return out;
  }

  function ticketsHtml(d, next, t) {
    const k = kit();
    const rows = k.orders.map((o) => {
      const left = Math.max(0, 100 - (o.waited / o.limit) * 100);
      const late = left < 40 ? " late" : "";
      const mine = next.order === o.id ? " next" : "";
      return `<li class="${late}${mine}"><div class="who"><b>${ui().esc(o.name)}</b> ${ui().esc(drink(o.recipe))}` +
        `<i class="pat"><i style="width:${left.toFixed(0)}%"></i></i></div>` +
        `<div class="steps">${stepsHtml(o.id, t)}</div></li>`;
    }).join("");
    const hands = staffHands(k);
    if (k.cup) {
      const raw = finished(k.cup) ? "" : " (to finish)";
      hands.push(`<p class="carry">${W().cup} Carrying: ${ui().esc(drink(k.cup.recipe) + raw + forWhom(k.cup))}</p>`);
    }
    if (k.load) {
      hands.push(`<p class="carry">${H().loadIcon(k.load)} Carrying: ${H().loadName(k.load)}</p>`);
    }
    if (k.prep) {
      const [icon, words] = H().prepLine(k.prep);
      hands.push(`<p class="carry">${icon} ${words} ${ui().esc(drink(k.prep.recipe) + forWhom(k.prep))}</p>`);
    }
    const tip = next.text ? `<p class="hint">Next: ${ui().esc(next.text)}</p>` : "";
    const more = d.closing ? "closing" : `${d.count - d.spawned} more to come`;
    const head = `<h4>Orders <small>${more}</small></h4>`;
    return head + (rows ? `<ol>${rows}</ol>` : "<p class=\"none\">No open orders.</p>") + hands.join("") + tip;
  }

  // Little signs over the stove and the pass, so their state reads at a
  // glance without walking over.
  function stationSigns(t) {
    const k = kit();
    const st = R().stoveNow(AA.state, t);
    let stove = "";
    if (st) {
      stove = H().stoveSign(st, Math.max(1, Math.ceil((st.until - t) / 1000)));
    }
    const pass = k.pass.map((p) => {
      return t >= p.readyAt ? W().cup : "⚙";
    }).join(" ");
    return { pass, stove };
  }

  function glow(d, next) {
    document.querySelectorAll("#stage .station").forEach((el) => {
      el.classList.toggle("next", el.dataset.station === next.station);
    });
    d.seated.forEach((entry, id) => {
      if (entry.mark) {
        entry.mark.classList.toggle("next", next.station === "seat" && next.order === id);
        entry.mark.classList.toggle("cross", entry.order.waited > entry.order.limit * 0.6);
      }
    });
  }

  function heldIcon() {
    const k = kit();
    if (k.load) {
      return H().loadIcon(k.load);
    }
    if (k.cup) {
      return W().cup;
    }
    if (k.prep && H().prepIcon) {
      return H().prepIcon(k.prep);
    }
    if (k.prep) {
      const first = AA.data.recipes[k.prep.recipe].ings[0];
      return AA.data.ingredients[first].icon;
    }
    return "";
  }

  // Tells the player once when a pot or an automatic cup is ready, unless
  // the chef (the stove) or the waitress (the pass) will see to it.
  function announce(d, t) {
    const st = R().stoveNow(AA.state, t);
    const say = st && !R().hired(AA.state, "chef") ? H().stoveToast(st) : null;
    if (say && !d.told.has(st.phase + st.until)) {
      d.told.add(st.phase + st.until);
      ui().toast(say);
    }
    kit().pass.forEach((p) => {
      if (t >= p.readyAt && !R().hired(AA.state, "waitress") && !d.told.has(p)) {
        d.told.add(p);
        ui().toast(`${drink(p.recipe)} is ready. Tap the customer to serve it.`);
      }
    });
  }

  // Runs while the café is open: patience ticks, tickets redraw, the next
  // station glows and the held item follows the player.
  function startRail(d) {
    const alive = ui().here();
    const rail = ui().prop("", "tickets", {});
    const held = ui().prop("", "held", {});
    const signs = {
      // A shop may hang the pass's sign elsewhere (`passSign`, top percent).
      pass: ui().prop("", "kitsign", { left: AA.cafeSpots.pass.x + "%", top: (AA.cafeSpots.passSign || 37) + "%" }),
      stove: ui().prop("", "kitsign", { left: AA.cafeSpots.stove.x + "%", top: "14%" })
    };
    let last = "";
    function draw() {
      const t = now();
      announce(d, t);
      const next = R().nextStep(AA.state, t);
      if (!next.station && d.counter && !R().hired(AA.state, "cashier")) {
        next.text = next.text || "Take the order at the counter";
      }
      const html = ticketsHtml(d, next, t);
      if (html !== last) {
        rail.innerHTML = html;
        last = html;
      }
      const sign = stationSigns(t);
      signs.pass.textContent = sign.pass;
      signs.pass.hidden = !sign.pass;
      signs.stove.textContent = sign.stove;
      signs.stove.hidden = !sign.stove;
      glow(d, next);
    }
    const timer = setInterval(() => {
      if (!AA.world.paused()) {
        R().tickOrders(AA.state, 250).forEach((o) => {
          const entry = d.seated.get(o.id);
          if (entry) {
            entry.resolve("gone");
          }
        });
      }
      draw();
    }, 250);
    function follow() {
      if (!alive() || d.over) {
        return;
      }
      const me = AA.world.player();
      const icon = heldIcon();
      held.hidden = !icon || !me;
      if (icon && me) {
        const p = AA.world.spot(me.el);
        held.textContent = icon;
        held.style.left = p.x + "%";
        held.style.top = p.top + "%";
      }
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
    draw();
    const stop = () => {
      clearInterval(timer);
    };
    ui().onSceneEnd(stop);
    return () => {
      stop();
      d.over = true;
      [rail, held, signs.pass, signs.stove].forEach((el) => {
        el.remove();
      });
      glow(d, { station: null });
    };
  }

  // The kitchen stations ---------------------------------------------------

  function chips(s) {
    return Object.keys(AA.data.ingredients).filter((id) => {
      return s.inventory[id] > 0;
    }).map((id) => {
      const it = AA.data.ingredients[id];
      return `<button type="button" class="chip" data-ing="${id}">${it.icon} ${ui().esc(it.name)} (${s.inventory[id]})</button>`;
    }).join("");
  }

  function wanted(s) {
    return R().unstarted(s).map((o) => {
      const ings = AA.data.recipes[o.recipe].ings.map((i) => {
        return AA.data.ingredients[i].name;
      }).join(" + ");
      return `<li><b>${ui().esc(o.name)}</b>: ${ui().esc(drink(o.recipe))} <small>(${ui().esc(ings)})</small></li>`;
    }).join("");
  }

  function gatherMessage(res) {
    if (res.reason === "match") {
      return res.recipe ?
        `That makes ${drink(res.recipe)}, but nobody has ordered it. Check the tickets.` :
        `Those don't make any ${W().item} on the tickets. Check what each order needs.`;
    }
    if (res.reason === "busy") {
      return `Every ${drink(res.recipe)} order is already being made.`;
    }
    if (res.reason === "stock") {
      return `You're out of something for ${drink(res.recipe)}.`;
    }
    return "Your hands are full.";
  }

  // The pantry panel: pick the ingredients for an order. A cup in hand
  // can be binned from here too.
  function pantryPanel() {
    const s = AA.state;
    return ui().scoped((resolve) => {
      const cup = kit().cup;
      const bin = cup ?
        `<button type="button" class="btn ghost small" data-bin>Bin the ${ui().esc(drink(cup.recipe))} in your hand</button>` : "";
      const title = W().pantry.charAt(0).toUpperCase() + W().pantry.slice(1);
      const body = ui().modal(title, `<p>Pick the ingredients for an order:</p><ul class="ideas">${wanted(s)}</ul>` +
        `<div class="chips">${chips(s)}</div><p class="aa-note msg"></p>` +
        `<button type="button" class="btn" data-take>Take these</button> ${bin}`, { onClose: () => {
        resolve(null);
      }, wide: true });
      const picked = new Set();
      body.addEventListener("click", (ev) => {
        const chip = ev.target.closest("[data-ing]");
        if (chip) {
          const id = chip.dataset.ing;
          if (picked.has(id)) {
            picked.delete(id);
          } else {
            picked.add(id);
          }
          chip.classList.toggle("on", picked.has(id));
          return;
        }
        if (ev.target.closest("[data-bin]")) {
          R().discard(s, "cup");
          ui().closeModal();
          ui().toast(`Binned. Start that ${W().item} again whenever you're ready.`);
          return;
        }
        if (!ev.target.closest("[data-take]")) {
          return;
        }
        const res = R().gather(s, Array.from(picked));
        if (!res.ok) {
          body.querySelector(".msg").textContent = gatherMessage(res);
          return;
        }
        ui().closeModal();
        const chef = res.chef ? ` ${AA.people.find(s.staff.chef).name} grinds them for you.` : "";
        ui().toast(`Ingredients for ${res.order.name}'s ${drink(res.recipe)}.${chef}`);
      });
      return () => {
        ui().closeModal(true);
      };
    });
  }

  async function discardAt() {
    const k = kit();
    if (k.prep && k.cup && H().putBack) {
      const pick = await ui().choose("Put something down?", [
        { label: H().putBack(k.prep), value: "prep" },
        { label: `Bin the ${drink(k.cup.recipe)}`, value: "cup" },
        { label: "Never mind", value: "" }
      ]);
      if (pick) {
        R().discard(AA.state, pick);
      }
      return;
    }
    if (k.cup) {
      const o = k.cup.order === null ? null : R().orderById(AA.state, k.cup.order);
      if (o) {
        const pick = await ui().choose(`Bin the ${drink(k.cup.recipe)}? ${o.name} is waiting for it.`, [
          { label: "Bin it", value: "bin" }, { label: "Keep it", value: "" }
        ]);
        if (!pick) {
          return;
        }
      }
      R().discard(AA.state, "cup");
      ui().toast("Binned.");
      return;
    }
    const out = R().discard(AA.state, "prep");
    ui().toast(out.returned ? "Back on the shelf." : "Binned. Gather fresh ingredients to start again.");
  }

  // A timed step at a station (mixing, finishing, a counter step): the
  // player waits there for `a.hold` ms, then the step is done.
  async function hold(station, a) {
    const spot = AA.cafeSpots[station];
    const busy = ui().prop(a.busy, "kitsign working-sign", { left: spot.x + "%", top: "16%" });
    try {
      await ui().wait(a.hold);
    } finally {
      busy.remove();
    }
    R().useStation(AA.state, station, now());
  }

  // Q at a station during service.
  function useStation(station) {
    const a = R().stationAction(AA.state, station, now());
    if (a.act === "gather") {
      return pantryPanel();
    }
    if (a.act === "discard") {
      return discardAt();
    }
    // Acts the shop's own scene handles (grinding, the fridge, a picker).
    const own = (H().acts || {})[a.act];
    if (own) {
      return own(station, a);
    }
    if (a.hold !== undefined) {
      return hold(station, a);
    }
    if (a.act === "none" || a.act === "wait" || a.act === "empty") {
      // A short word over the station too ("Vegetables first!"): only set
      // by kitchens whose shop has a `bubble` hook.
      if (a.bubble) {
        H().bubble(station, a.bubble);
      }
      ui().toast(a.msg);
      return null;
    }
    R().useStation(AA.state, station, now());
    return null;
  }

  function stationLabel(station) {
    return R().stationAction(AA.state, station, now()).label;
  }

  // Running the day -------------------------------------------------------

  function freeToCome(d) {
    return !d.counter && d.seats.length > 0 && kit().orders.length < AA.data.kitchen.maxOpen;
  }

  async function serveAll(d) {
    const visits = [];
    while (d.spawned < d.count && !d.closing) {
      if (!freeToCome(d)) {
        // eslint-disable-next-line no-await-in-loop
        await ui().wait(400);
        continue;
      }
      d.spawned += 1;
      d.stats.left = d.count - d.spawned;
      visits.push(visit(d, d.seats.shift()));
      // Customers come in a few seconds apart.
      // eslint-disable-next-line no-await-in-loop
      await ui().wait(2500 + Math.random() * 2500);
    }
    await Promise.all(visits);
  }

  // Closing early from the front door: whoever is waiting leaves.
  function closeUp() {
    if (!day || day.closing) {
      return;
    }
    day.closing = true;
    day.stats.unhappy += R().closeKitchen(AA.state);
    Array.from(day.seated.values()).forEach((entry) => {
      entry.resolve("closed");
    });
  }

  async function askClose() {
    // Only customers who have ordered mind; anyone still queueing is
    // simply turned away.
    const waiting = kit().orders.length;
    const note = waiting ?
      `Close up now? ${waiting} customer${waiting === 1 ? "" : "s"} still waiting for a drink will leave unhappy.` :
      "Close up now? Nobody else will come in today.";
    const pick = await ui().choose(note, [
      { label: "Keep serving", value: "stay" },
      { label: "Close up", value: "close" }
    ]);
    if (pick === "close") {
      closeUp();
      ui().toast("Closing up. The sign says CLOSED.");
    }
  }

  // What the player has to do today, with whoever is in (someone on their
  // day off leaves their job to the player).
  function openingLine() {
    const s = AA.state;
    const on = (r) => {
      return R().hired(s, r);
    };
    const jobs = [];
    if (!on("cashier")) {
      jobs.push("take orders at the counter");
    }
    if (!on("chef")) {
      jobs.push(`make each ${W().item} at the stations`);
    }
    if (!on("waitress")) {
      jobs.push(W().item === "drink" ? "serve the cups" : `serve the ${W().items}`);
    }
    const off = s.dayOff && s.staff[s.dayOff] ?
      ` ${AA.people.find(s.staff[s.dayOff]).name} has the day off.` : "";
    if (H().openingJob) {
      jobs.unshift(H().openingJob);
    }
    if (!jobs.length) {
      return `Open for business! Your team runs the ${W().shop}. Lend a hand whenever you like.`;
    }
    const list = jobs.length > 1 ? `${jobs.slice(0, -1).join(", ")} and ${jobs[jobs.length - 1]}` : jobs[0];
    return `Open for business!${off} ${list.charAt(0).toUpperCase() + list.slice(1)}.`;
  }

  async function runDay() {
    const s = AA.state;
    const count = R().customersToday(s);
    // Notes what the rival's overnight gain is measured against.
    R().openDay(s);
    const stats = { earned: 0, happy: 0, left: count, shared: false, slips: 0, unhappy: 0 };
    s.kitchen = R().newKitchen();
    const d = {
      closing: false, count, counter: null, guests: [], over: false, seated: new Map(),
      seats: shuffle(AA.cafeSpots.seats), spawned: 0, stats, told: new Set()
    };
    day = d;
    open = true;
    AA.leaveBlock = () => {
      if (open) {
        return "You're open! Serve everyone, or close up at the front door, before you leave.";
      }
      return R().kitchenBusy(AA.state) ? "Finish your open orders first." : null;
    };
    document.body.classList.add("busy");
    ui().toast(openingLine());
    const stopRail = startRail(d);
    AA.crew.start(d);
    // Whatever happens during the day, the shop must not stay stuck open
    // with the top bar switched off.
    try {
      await serveAll(d);
    } finally {
      open = false;
      day = null;
      stopRail();
      s.kitchen = R().newKitchen();
      document.body.classList.remove("busy");
    }
    await endDay(stats);
  }

  function endDay(dayState) {
    const s = AA.state;
    const name = AA.data.rival.name;
    const { loyalty, matched, owed, paid, rivalGain } = R().closeDay(s);
    const hiring = AA.staff.nudge();
    AA.game.save(true);
    ui().hud();
    const ahead = s.rep > s.rivalRep ?
      "You're ahead of the robots! Tell Victoria." :
      `${name} is still ${s.rivalRep - s.rep} ahead.`;
    return new Promise((resolve) => {
      ui().modal("Closing time", "<ul class=\"summary\">" +
        `<li>Happy customers: <b>${dayState.happy}</b></li>` +
        `<li>Unhappy customers: <b>${dayState.unhappy}</b></li>` +
        `<li>Money earned: <b>$${dayState.earned}</b></li>` +
        (owed ? `<li>Staff wages: <b>$${paid}</b>${paid < owed ? " (you couldn't cover it all)" : ""}</li>` : "") +
        (dayState.slips ? `<li>Short at the till: <b>$${dayState.slips}</b></li>` : "") +
        `<li>Your reputation: <b>${s.rep}</b></li>` +
        `<li>${name} gained ${rivalGain} reputation: <b>${s.rivalRep}</b>` +
        `${matched ? " (they matched your gain today)" : ""}</li></ul>` +
        `<p>${ahead}</p>` + AA.loyalty.summary(loyalty) + (hiring ? `<p><b>${hiring}</b></p>` : "") +
        `<p class="aa-note">Game saved. Day ${s.day} begins.</p>`,
      { onClose: resolve });
    });
  }

  function active() {
    return open;
  }

  AA.service = { active, askClose, runDay, serveBy, stationLabel, useStation };
})();
