// Staff loyalty in the café. While the café is closed, Q on a hired worker
// opens a talk with their loyalty meter: give a bonus, a raise or a day
// off, or answer the grievance they have raised. A "!" hangs over anyone
// with something on their mind. The closing summary reports grievances,
// low loyalty and anyone who quit. Every rule (and number) is in AA.rules
// "Loyalty" and AA.data.loyalty; this file only talks and draws.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const R = () => {
    return AA.rules;
  };
  const LY = () => {
    return AA.data.loyalty;
  };

  // The job the player covers while that worker has the day off.
  const cover = {
    cashier: "take the orders at the counter",
    chef: "make every drink yourself",
    waitress: "carry the cups out to the tables"
  };

  // The same, in the donut shop's words.
  function coverFor(roleId) {
    const w = AA.data.words;
    return cover[roleId].replace("drink", w.item).replace("the cups", `the ${w.item === "drink" ? "cups" : w.items}`);
  }

  const thanks = {
    bonus: [
      "Oh! Thank you, that's really kind.",
      "A bonus? You're the best boss in town.",
      "That's going straight in the biscuit tin. Thank you!"
    ],
    dayOff: [
      "A day off? Brilliant! See you after the next service.",
      "Oh, I could cry. Thank you. I'll be back, fresh as a daisy.",
      "Really? I'm going to sleep until noon. Thank you!"
    ],
    raise: [
      "A raise? You won't regret it, I promise.",
      "Wow. Thank you. I'll work twice as hard.",
      "That makes all the difference. Thank you, honestly."
    ]
  };

  function title(roleId) {
    return AA.data.staff.roles[roleId].title;
  }

  function personFor(roleId) {
    return AA.people.find(AA.state.staff[roleId]);
  }

  // The meter shown in the dialogue box.
  function meterHtml(roleId) {
    const v = R().loyaltyValue(AA.state, roleId);
    const band = R().loyaltyBand(v);
    const tag = band === "loyal" ? "<em>Loyal</em>" : "";
    return `<div class="meter ${band}"><span>Loyalty</span><span class="bar"><i style="width:${v}%"></i></span>` +
      `<b>${v}</b>${tag}</div>`;
  }

  function refresh(roleId) {
    ui().meter(meterHtml(roleId));
  }

  function line(person, text) {
    return { face: AA.people.staffFace(person), text, who: person.name };
  }

  function note(text) {
    return { face: null, text, who: "" };
  }

  // The Q prompt on a worker while the café is closed.
  function label(roleId, person) {
    if (R().grievance(AA.state, roleId)) {
      return `Talk to ${person.name}: something's on their mind`;
    }
    return `Talk to ${person.name} (${title(roleId).toLowerCase()})`;
  }

  async function bonus(roleId, person) {
    const opts = R().bonusOptions(AA.state, roleId);
    const given = AA.state.loyalty[roleId].bonusDay === AA.state.day;
    if (given) {
      await ui().say([note(`You've already given ${person.name} a bonus today.`)]);
      return false;
    }
    const pick = await ui().choose(`How big a bonus for ${person.name}? You have $${AA.state.money}.`,
      opts.map((b) => {
        return { disabled: !b.ok, label: `$${b.cash}`, value: String(b.i) };
      }).concat([{ label: "Not now", value: "" }]), person.name, AA.people.staffFace(person));
    if (pick === "") {
      return false;
    }
    const out = R().giveBonus(AA.state, roleId, Number(pick));
    return done(roleId, person, out, AA.people.pick(thanks.bonus));
  }

  async function raise(roleId, person) {
    const can = R().canRaise(AA.state, roleId);
    if (!can.ok) {
      await ui().say([note(can.msg)]);
      return false;
    }
    const now = R().wage(AA.state, roleId);
    const pick = await ui().choose(
      `Raise ${person.name}'s wage from $${now} to $${now + LY().raise.wage} a day, paid at every closing from now on?`,
      [{ label: "Give the raise", value: "yes" }, { label: "Not now", value: "" }],
      person.name, AA.people.staffFace(person));
    if (!pick) {
      return false;
    }
    return done(roleId, person, R().giveRaise(AA.state, roleId), AA.people.pick(thanks.raise));
  }

  // Returns "left" when they have gone home for their day off.
  async function dayOff(roleId, person) {
    const can = R().canDayOff(AA.state, roleId);
    if (!can.ok) {
      await ui().say([note(can.msg)]);
      return false;
    }
    const pick = await ui().choose(
      `Give ${person.name} the next shift off? During the next service you'll have to ${coverFor(roleId)}.`,
      [{ label: "Give the day off", value: "yes" }, { label: "Not now", value: "" }],
      person.name, AA.people.staffFace(person));
    if (!pick) {
      return false;
    }
    await done(roleId, person, R().giveDayOff(AA.state, roleId), AA.people.pick(thanks.dayOff));
    return "left";
  }

  // Shows what an action did: their reply, the meter and a toast.
  async function done(roleId, person, out, reply) {
    if (!out.ok) {
      await ui().say([note(out.msg)]);
      return false;
    }
    AA.game.save(true);
    ui().hud();
    refresh(roleId);
    ui().toast(`${person.name}: ${out.msg}`);
    await ui().say([line(person, reply)]);
    return true;
  }

  // Hears the pending grievance out. Returns "left" if the answer sent
  // them home for a day off.
  async function grievance(roleId, person) {
    const g = R().grievance(AA.state, roleId);
    const opts = R().grievanceOptions(AA.state, roleId).map((a) => {
      // A cash answer already shows its price; others say why they can't.
      const cost = a.why && a.fix !== "cash" ? ` (${a.why.replace(/\.$/, "")})` : "";
      return { disabled: !a.ok, label: a.ok ? a.label : a.label + cost, value: String(a.i) };
    }).concat([{ label: "Let me think about it", value: "" }]);
    // The complaint stays on screen while you pick an answer.
    const pick = await ui().choose(g.text, opts, person.name, AA.people.staffFace(person));
    if (pick === "") {
      await ui().say([line(person, "Don't take too long.")]);
      return false;
    }
    const answer = g.answers[Number(pick)];
    const out = R().answerGrievance(AA.state, roleId, Number(pick));
    await done(roleId, person, out, out.reply || "");
    return out.ok && answer.fix === "dayOff" ? "left" : true;
  }

  // Talking to a hired worker while the café is closed.
  async function talk(roleId) {
    const s = AA.state;
    const person = personFor(roleId);
    R().loyaltyOf(s, roleId);
    try {
      refresh(roleId);
      const band = R().loyaltyBand(R().loyaltyValue(s, roleId));
      await ui().say([line(person, AA.people.pick(LY().moods[band]))]);
      let gone = false;
      if (R().grievance(s, roleId)) {
        gone = (await grievance(roleId, person)) === "left";
      }
      while (!gone) {
        const g = R().grievance(s, roleId);
        const opts = [
          { label: "Give a bonus", value: "bonus" },
          { label: "Give a raise", value: "raise" },
          { label: "Give a day off", value: "dayOff" }
        ];
        if (g) {
          opts.push({ label: "About what's bothering you...", value: "grievance" });
        }
        opts.push({ label: "Never mind", value: "" });
        // One choice at a time.
        // eslint-disable-next-line no-await-in-loop
        const pick = await ui().choose(`${person.name}, your ${title(roleId).toLowerCase()}. ` +
          `Wage $${R().wage(s, roleId)} a day.`, opts, person.name, AA.people.staffFace(person));
        if (!pick) {
          break;
        }
        const act = { bonus, dayOff, grievance, raise }[pick];
        // eslint-disable-next-line no-await-in-loop
        gone = (await act(roleId, person)) === "left";
      }
      ui().meter(null);
      if (gone) {
        await AA.staff.leave(roleId);
      }
    } finally {
      ui().meter(null);
    }
  }

  // Keeps a "!" over every worker on stage with a grievance, while closed.
  function watch() {
    const marks = {};
    const t = setInterval(() => {
      const open = Boolean(AA.service && AA.service.active());
      AA.data.staff.order.forEach((r) => {
        const el = AA.staff.on(r);
        const want = el && !open && R().grievance(AA.state, r);
        if (!want) {
          if (marks[r]) {
            marks[r].remove();
            delete marks[r];
          }
          return;
        }
        if (!marks[r] || !marks[r].isConnected) {
          marks[r] = ui().prop("!", "bubble grumble", {});
        }
        const p = AA.world.spot(el);
        marks[r].style.left = p.x + "%";
        marks[r].style.top = p.top - 1 + "%";
      });
    }, 300);
    ui().onSceneEnd(() => {
      clearInterval(t);
    });
  }

  // Lines for the closing summary from AA.rules.loyaltyDay's report.
  function summary(out) {
    if (!out) {
      return "";
    }
    const name = (r) => {
      return ui().esc(personFor(r).name);
    };
    const items = [];
    out.quit.forEach((q) => {
      const p = AA.people.find(q.id);
      items.push(`<li class="staffnote">${ui().esc(p.name)} has quit as your ${title(q.role).toLowerCase()}: ` +
        `"${ui().esc(AA.people.pick(LY().farewells))}" Ask Victoria to approve a new ` +
        `${title(q.role).toLowerCase()}.</li>`);
    });
    out.ignored.filter((r) => {
      return AA.state.staff[r];
    }).forEach((r) => {
      items.push(`<li>${name(r)} feels ignored: nobody answered their concern.</li>`);
    });
    out.raised.forEach((r) => {
      items.push(`<li>${name(r)} has something on their mind. Talk to them while the ${AA.data.words.shop} is closed.</li>`);
    });
    out.low.forEach((r) => {
      items.push(`<li class="staffnote">${name(r)}'s loyalty is low (${R().loyaltyValue(AA.state, r)}). ` +
        "Have a word before they walk out.</li>");
    });
    return items.length ? `<ul class="summary">${items.join("")}</ul>` : "";
  }

  // For Victoria's progress talk: anyone whose loyalty is low.
  function worries() {
    const s = AA.state;
    const low = Object.keys(s.staff).filter((r) => {
      return R().loyaltyValue(s, r) < LY().lowBelow;
    }).map((r) => {
      return personFor(r).name;
    });
    if (!low.length) {
      return "";
    }
    return ` Mind you, ${low.join(" and ")} ${low.length > 1 ? "seem" : "seems"} unhappy. ` +
      `Talk to them while the ${AA.data.words.shop} is closed, before they walk out.`;
  }

  AA.loyalty = { label, summary, talk, watch, worries };
})();
