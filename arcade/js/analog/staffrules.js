// Staff rules: hiring, the perks workers bring, wages, the outfits, pep
// talks and loyalty. Part of the rules (see rules.js, which shares `rk`):
// no page, so rules.test.mjs tests it under node.
(function () {
  const AA = (window.AA = window.AA || {});
  const { publish, rk } = AA.rulesKit;
  const D = rk.D;

  // Staff ----------------------------------------------------------------

  function candidate(roleId, personId) {
    return D().staff.roles[roleId].candidates.find((c) => {
      return c.id === personId;
    });
  }

  // Positions still to fill, in the order they must be filled.
  function openRoles(s) {
    return D().staff.order.filter((r) => {
      return !s.staff[r];
    });
  }

  // The only position Victoria will approve next: the first one in the
  // order (waitress, cashier, chef) still unfilled, or null.
  function nextRole(s) {
    return openRoles(s)[0] || null;
  }

  // On the payroll, whether or not they are in today.
  function employed(s, roleId) {
    return Boolean(s.staff && s.staff[roleId]);
  }

  // On the payroll and at work today (not on their day off).
  function hired(s, roleId) {
    return employed(s, roleId) && s.dayOff !== roleId;
  }

  // How a hired worker does the job: { delay, speed }, or null.
  function staffWork(s, roleId) {
    if (!hired(s, roleId)) {
      return null;
    }
    const c = candidate(roleId, s.staff[roleId]);
    return c ? c.work : null;
  }

  // Brings older saves' staff up to date: roles that were renamed (the
  // hostess is now the waitress) take their new name, hired or still
  // being hired. Nobody is fired, even if they were hired out of today's
  // order; that only changes which position is offered next. Safe to run
  // on every load. Returns true if anything changed.
  function migrateStaff(s) {
    const names = D().staff.renamed;
    let changed = false;
    if (!s.staff) {
      s.staff = {};
    }
    Object.keys(names).forEach((old) => {
      const now = names[old];
      if (s.staff[old] !== undefined) {
        if (!s.staff[now]) {
          s.staff[now] = s.staff[old];
        }
        delete s.staff[old];
        changed = true;
      }
      if (s.hiring && s.hiring.role === old) {
        s.hiring.role = now;
        changed = true;
      }
    });
    // A pending hire for a position already filled (or not a role at all)
    // is dropped, so Victoria offers the right one.
    if (s.hiring && (!D().staff.roles[s.hiring.role] || employed(s, s.hiring.role))) {
      s.hiring = null;
      changed = true;
    }
    return changed;
  }

  // How a perk's values combine, by its mode (AA.data perkModes).
  const combine = {
    add: (a, b) => {
      return a + b;
    },
    multiply: (a, b) => {
      return a * b;
    },
    one: (a, b) => {
      return b;
    }
  };

  // A perk from whoever is at work today, or `fallback` if nobody brings
  // it (a worker on their day off brings nothing). Two workers with the
  // same perk combine as AA.data perkModes says: multipliers (patience)
  // multiply, the rest of the numbers (customers, reputation, dollars,
  // chances) add up, and the others (`stationTime`, `premium`, true/false
  // ones) come from the one worker who has them. A perk with no mode is
  // taken from the one worker too.
  function perk(s, name, fallback) {
    const join = combine[D().perkModes[name]] || combine.one;
    let out = fallback;
    Object.keys(s.staff).forEach((r) => {
      if (!hired(s, r)) {
        return;
      }
      const c = candidate(r, s.staff[r]);
      const v = c ? c.perks[name] : undefined;
      if (v === undefined) {
        return;
      }
      out = join(out, v);
    });
    return out;
  }

  // What a worker is paid a day: their asking wage plus any raises. Paid
  // on their day off too.
  function wage(s, roleId) {
    const c = candidate(roleId, s.staff[roleId]);
    const l = (s.loyalty || {})[roleId];
    return c.wage + (l ? l.raises * D().loyalty.raise.wage : 0);
  }

  function wages(s) {
    return Object.keys(s.staff).reduce((sum, r) => {
      return sum + wage(s, r);
    }, 0);
  }

  // Your reputation as a share of Circuit Café's.
  function closeness(s) {
    return s.rivalRep > 0 ? s.rep / s.rivalRep : 1;
  }

  // The share needed before the next hire. Replacing someone who quit
  // needs nothing: the café already earned that post.
  function hireNeeds(s) {
    if ((s.vacant || []).includes(nextRole(s))) {
      return 0;
    }
    const steps = D().staff.closeness;
    return steps[Math.min(Object.keys(s.staff).length, steps.length - 1)];
  }

  function canAskToHire(s) {
    return openRoles(s).length > 0 && !s.hiring && closeness(s) >= hireNeeds(s);
  }

  // True the first closing time a new hire becomes possible.
  function hireNews(s) {
    const n = Object.keys(s.staff).length;
    if (!canAskToHire(s) || s.hireNudge === n) {
      return false;
    }
    s.hireNudge = n;
    return true;
  }

  // Victoria approves one position, and only the next in order. Returns
  // true when the hire is under way.
  function startHiring(s, roleId) {
    if (roleId !== nextRole(s) || s.hiring) {
      return false;
    }
    s.hiring = { met: [], role: roleId, sign: false };
    return true;
  }

  function meet(s, personId) {
    if (!s.hiring.met.includes(personId)) {
      s.hiring.met.push(personId);
    }
  }

  function hire(s, roleId, personId, rng) {
    s.staff[roleId] = personId;
    s.hiring = null;
    s.vacant = (s.vacant || []).filter((r) => {
      return r !== roleId;
    });
    if (!s.loyalty) {
      s.loyalty = {};
    }
    s.loyalty[roleId] = newLoyalty(s, rng);
    return candidate(roleId, personId);
  }

  // Who may apply for `roleId`: anyone who has not quit on you, unless
  // every candidate has, in which case they are all willing to try again.
  function applicants(s, roleId) {
    const all = D().staff.roles[roleId].candidates;
    const left = all.filter((c) => {
      return !(s.quitters || []).includes(c.id);
    });
    return left.length ? left : all;
  }

  // What the player wears in the café: chef's whites unless they changed
  // into the business suit. Older saves have no choice yet.
  function outfit(s) {
    return s.cafeOutfit === "suit" ? "suit" : "chef";
  }

  // Motivating the staff (business suit only) ----------------------------
  // A pep talk speeds up the one worker it is given to, for a few seconds.
  // `k.pep` is { role, until, ready } on the scene's clock: who is fired
  // up, until when, and when the next pep talk (to anyone) can be given.

  function pep(s) {
    return rk.kitchen(s).pep || null;
  }

  // Ms left on `roleId`'s boost (0 when they are not fired up).
  function motivatedFor(s, roleId, now) {
    const p = pep(s);
    if (!p || p.role !== roleId) {
      return 0;
    }
    return Math.max(0, p.until - now);
  }

  // Ms until the next pep talk can be given (0 when it can).
  function pepReadyIn(s, now) {
    const p = pep(s);
    return p ? Math.max(0, p.ready - now) : 0;
  }

  // Gives `roleId` a pep talk. Returns { ok, msg }; ok when it worked.
  function motivate(s, roleId, now) {
    if (outfit(s) !== "suit") {
      return { msg: "Change into your business suit at the back door to motivate the staff.", ok: false };
    }
    if (!hired(s, roleId)) {
      return { msg: "You have nobody to motivate yet.", ok: false };
    }
    const wait = pepReadyIn(s, now);
    if (wait > 0) {
      return { msg: `Catch your breath first (ready in ${Math.ceil(wait / 1000)}s).`, ok: false };
    }
    const m = D().outfits.motivate;
    rk.kitchen(s).pep = { ready: now + m.cooldownMs, role: roleId, until: now + m.ms };
    return { msg: `Faster for ${Math.round(m.ms / 1000)}s.`, ok: true };
  }

  // A worker's pace right now ({ delay, speed }): their own, sped up while
  // they are motivated and while they are loyal (90+). The two multiply,
  // but never past AA.data.loyalty.paceCap.
  function staffPace(s, roleId, now) {
    const w = staffWork(s, roleId);
    const pepped = motivatedFor(s, roleId, now) > 0;
    const loyal = isLoyal(s, roleId);
    if (!w || (!pepped && !loyal)) {
      return w;
    }
    const m = D().outfits.motivate;
    const L = D().loyalty;
    let delay = 1;
    let speed = 1;
    if (pepped) {
      delay *= m.delay;
      speed *= m.speed;
    }
    if (loyal) {
      delay *= L.pace.delay;
      speed *= L.pace.speed;
    }
    delay = Math.max(delay, L.paceCap.delay);
    speed = Math.min(speed, L.paceCap.speed);
    return { delay: Math.round(w.delay * delay), speed: w.speed * speed };
  }

  // Loyalty ----------------------------------------------------------------
  // Every hired worker has `s.loyalty[role]`: { v, raises, bonusDay,
  // lastOff, worked, grievance, last, next }. `v` is 0 to 100; `raises` how
  // many raises they have had; `bonusDay` the day of their last bonus;
  // `lastOff` the day their last day off was given; `worked` shifts in a
  // row since then; `grievance` the id of the complaint they want to talk
  // about (or null), `last` the one before, and `next` the day the next one
  // is due. `s.dayOff` is the role taking the next service off, cleared at
  // closing. When someone quits, their role goes on `s.vacant` (it can be
  // filled again without the reputation wait) and their id on
  // `s.quitters` (they don't apply again). All numbers: AA.data.loyalty.

  function LY() {
    return D().loyalty;
  }

  // A whole number from range[0] to range[1].
  function between(range, rng) {
    const [lo, hi] = range;
    return lo + Math.min(hi - lo, Math.floor((rng || Math.random)() * (hi - lo + 1)));
  }

  function newLoyalty(s, rng) {
    return {
      bonusDay: 0, grievance: null, last: null, lastOff: null, next: s.day + between(LY().every, rng), raises: 0,
      v: LY().start, worked: 0
    };
  }

  // A hired worker's loyalty record, made if they have none yet.
  function loyaltyOf(s, roleId) {
    if (!employed(s, roleId)) {
      return null;
    }
    if (!s.loyalty) {
      s.loyalty = {};
    }
    if (!s.loyalty[roleId]) {
      s.loyalty[roleId] = newLoyalty(s);
    }
    return s.loyalty[roleId];
  }

  function loyaltyValue(s, roleId) {
    const l = (s.loyalty || {})[roleId];
    return l ? l.v : LY().start;
  }

  function isLoyal(s, roleId) {
    return employed(s, roleId) && loyaltyValue(s, roleId) >= LY().loyal;
  }

  // The meter's colour band: "low" (red), "mid" (amber), "good" (green) or
  // "loyal" (gold).
  function loyaltyBand(v) {
    if (v >= LY().loyal) {
      return "loyal";
    }
    if (v < LY().low) {
      return "low";
    }
    return v < 60 ? "mid" : "good";
  }

  function addLoyalty(l, n) {
    l.v = Math.max(0, Math.min(LY().max, l.v + n));
  }

  // Older saves: every hired worker starts at 50, records for anyone no
  // longer hired go, and the day off and quitters lists are made. Safe to
  // run on every load. Run after migrateStaff (renamed roles).
  function migrateLoyalty(s, rng) {
    if (!s.loyalty || typeof s.loyalty !== "object") {
      s.loyalty = {};
    }
    Object.keys(s.staff || {}).forEach((r) => {
      if (!s.loyalty[r]) {
        s.loyalty[r] = newLoyalty(s, rng);
      }
    });
    Object.keys(s.loyalty).forEach((r) => {
      if (!employed(s, r)) {
        delete s.loyalty[r];
      }
    });
    if (s.dayOff === undefined || (s.dayOff && !employed(s, s.dayOff))) {
      s.dayOff = null;
    }
    if (!Array.isArray(s.vacant)) {
      s.vacant = [];
    }
    if (!Array.isArray(s.quitters)) {
      s.quitters = [];
    }
  }

  // Bonuses: the cash tiers, each with whether it can be given now.
  function bonusOptions(s, roleId) {
    const l = loyaltyOf(s, roleId);
    return LY().bonuses.map((b, i) => {
      return { cash: b.cash, gain: b.gain, i, ok: Boolean(l) && l.bonusDay !== s.day && s.money >= b.cash };
    });
  }

  function giveBonus(s, roleId, tier) {
    const l = loyaltyOf(s, roleId);
    const b = LY().bonuses[tier];
    if (!l || !b) {
      return { msg: "There's nobody to give a bonus to.", ok: false };
    }
    if (l.bonusDay === s.day) {
      return { msg: "You've already given them a bonus today.", ok: false };
    }
    if (s.money < b.cash) {
      return { msg: `You need $${b.cash} for that bonus.`, ok: false };
    }
    s.money -= b.cash;
    l.bonusDay = s.day;
    addLoyalty(l, b.gain);
    return { gain: b.gain, msg: `Bonus of $${b.cash} given. Loyalty +${b.gain}.`, ok: true };
  }

  function canRaise(s, roleId) {
    const l = loyaltyOf(s, roleId);
    if (!l) {
      return { msg: "There's nobody to give a raise to.", ok: false };
    }
    if (l.raises >= LY().raise.most) {
      return { msg: "They're already on the best wage you can offer.", ok: false };
    }
    return { msg: "", ok: true };
  }

  // A raise: more wage at every closing from now on, a boost and slower
  // decay. `extra` is added to the boost (answering a grievance).
  function giveRaise(s, roleId, extra) {
    const can = canRaise(s, roleId);
    if (!can.ok) {
      return can;
    }
    const l = loyaltyOf(s, roleId);
    l.raises += 1;
    const gain = LY().raise.gain + (extra || 0);
    addLoyalty(l, gain);
    return { gain, msg: `Wage now $${wage(s, roleId)} a day. Loyalty +${gain}.`, ok: true };
  }

  function canDayOff(s, roleId) {
    if (!loyaltyOf(s, roleId)) {
      return { msg: "There's nobody to give a day off to.", ok: false };
    }
    if (s.dayOff === roleId) {
      return { msg: "They already have the next shift off.", ok: false };
    }
    if (s.dayOff) {
      return { msg: "Someone else already has the next shift off. One at a time.", ok: false };
    }
    return { msg: "", ok: true };
  }

  // A day off: they miss the next service (you do their job), then come
  // back after closing. Less welcome if their last one was recent.
  function giveDayOff(s, roleId, extra) {
    const can = canDayOff(s, roleId);
    if (!can.ok) {
      return can;
    }
    const l = loyaltyOf(s, roleId);
    const d = LY().dayOff;
    const soon = l.lastOff !== null && s.day - l.lastOff < d.soon;
    const gain = (soon ? d.soonGain : d.gain) + (extra || 0);
    s.dayOff = roleId;
    l.lastOff = s.day;
    l.worked = 0;
    addLoyalty(l, gain);
    return { gain, msg: `They'll miss the next service. Loyalty +${gain}.`, ok: true, soon };
  }

  // Loyalty lost at a closing they worked.
  function decayFor(s, roleId) {
    const l = loyaltyOf(s, roleId);
    const base = Math.max(LY().minDecay, LY().decay - l.raises * LY().raiseCut);
    return base + (l.worked > LY().tiredAfter ? LY().tiredDecay : 0);
  }

  function grievanceDef(id) {
    return LY().grievances.find((g) => {
      return g.id === id;
    }) || null;
  }

  function grievanceFits(l, roleId, g) {
    if (g.role !== "any" && g.role !== roleId) {
      return false;
    }
    if (g.when === "noRaise" && l.raises > 0) {
      return false;
    }
    return g.when !== "tired" || l.worked >= LY().tiredAfter - 1;
  }

  // The id of a complaint `roleId` might raise now (never the same one twice
  // running), or null.
  function pickGrievance(s, roleId, rng) {
    const l = loyaltyOf(s, roleId);
    if (!l) {
      return null;
    }
    const fits = LY().grievances.filter((g) => {
      return grievanceFits(l, roleId, g);
    });
    const fresh = fits.filter((g) => {
      return g.id !== l.last;
    });
    const list = fresh.length ? fresh : fits;
    if (!list.length) {
      return null;
    }
    return list[Math.min(list.length - 1, Math.floor((rng || Math.random)() * list.length))].id;
  }

  // The complaint `roleId` is waiting to talk about, or null.
  function grievance(s, roleId) {
    const l = (s.loyalty || {})[roleId];
    return l && l.grievance ? grievanceDef(l.grievance) : null;
  }

  // The answers to the pending grievance, each with whether it can be
  // given now (`ok`) and why not (`why`).
  function grievanceOptions(s, roleId) {
    const g = grievance(s, roleId);
    if (!g) {
      return [];
    }
    return g.answers.map((a, i) => {
      let why = "";
      if (a.fix === "cash" && s.money < a.cost) {
        why = `You need $${a.cost}.`;
      }
      if (a.fix === "raise") {
        why = canRaise(s, roleId).msg;
      }
      if (a.fix === "dayOff") {
        why = canDayOff(s, roleId).msg;
      }
      return Object.assign({}, a, { i, ok: !why, why });
    });
  }

  // Answers the pending grievance with answer `i`. Returns { ok, msg, gain,
  // reply }; the grievance is settled when ok.
  function answerGrievance(s, roleId, i) {
    const l = loyaltyOf(s, roleId);
    const g = grievance(s, roleId);
    const a = g ? g.answers[i] : null;
    if (!a) {
      return { msg: "There's nothing to answer.", ok: false };
    }
    let out = { gain: a.gain, ok: true };
    if (a.fix === "cash") {
      if (s.money < a.cost) {
        return { msg: `You need $${a.cost}.`, ok: false };
      }
      s.money -= a.cost;
      addLoyalty(l, a.gain);
    } else if (a.fix === "raise") {
      out = giveRaise(s, roleId, a.gain);
    } else if (a.fix === "dayOff") {
      out = giveDayOff(s, roleId, a.gain);
    } else {
      addLoyalty(l, a.gain);
    }
    if (!out.ok) {
      return out;
    }
    l.last = g.id;
    l.grievance = null;
    const sign = out.gain >= 0 ? "+" : "";
    return { gain: out.gain, msg: `Loyalty ${sign}${out.gain}.`, ok: true, reply: a.reply };
  }

  // `roleId` walks out: off the payroll, their post open to fill again.
  function quit(s, roleId) {
    migrateLoyalty(s);
    const id = s.staff[roleId];
    delete s.staff[roleId];
    delete s.loyalty[roleId];
    if (!s.vacant.includes(roleId)) {
      s.vacant.push(roleId);
    }
    if (!s.quitters.includes(id)) {
      s.quitters.push(id);
    }
    if (s.dayOff === roleId) {
      s.dayOff = null;
    }
    return id;
  }

  // Loyalty at closing (closeDay, after the day has moved on). Everyone who
  // worked loses their decay; whoever had the day off rests. A grievance
  // left unanswered costs `ignored` and is dropped. Anyone at 0 quits.
  // Grievances fall due. The day off ends. Returns the roles that were
  // `ignored`, are `low`, `raised` a new grievance, and who `quit`
  // ({ role, id }), for the closing summary.
  function loyaltyDay(s, rng) {
    migrateLoyalty(s, rng);
    const out = { ignored: [], low: [], quit: [], raised: [] };
    D().staff.order.filter((r) => {
      return employed(s, r);
    }).forEach((r) => {
      const l = loyaltyOf(s, r);
      if (s.dayOff === r) {
        l.worked = 0;
      } else {
        l.worked += 1;
        addLoyalty(l, -decayFor(s, r));
      }
      if (l.grievance) {
        addLoyalty(l, -LY().ignored);
        l.last = l.grievance;
        l.grievance = null;
        out.ignored.push(r);
      }
      if (l.v <= 0) {
        out.quit.push({ id: quit(s, r), role: r });
        return;
      }
      if (s.day >= l.next) {
        l.grievance = pickGrievance(s, r, rng);
        if (l.grievance) {
          out.raised.push(r);
        }
        l.next = s.day + between(l.v < LY().lowBelow ? LY().lowEvery : LY().every, rng);
      }
      if (l.v < LY().low) {
        out.low.push(r);
      }
    });
    s.dayOff = null;
    return out;
  }

  publish({
    answerGrievance, applicants, bonusOptions, canAskToHire, canDayOff, canRaise, candidate, closeness, decayFor, employed,
    giveBonus, giveDayOff, giveRaise, grievance, grievanceOptions, hire, hireNeeds, hireNews, hired, isLoyal, loyaltyBand,
    loyaltyDay, loyaltyOf, loyaltyValue, meet, migrateLoyalty, migrateStaff, motivate, motivatedFor, newLoyalty, nextRole,
    openRoles, outfit, pepReadyIn, perk, pickGrievance, quit, staffPace, staffWork, startHiring, wage, wages
  });
})();
