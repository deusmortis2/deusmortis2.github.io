// Save slots and the shape of a new game. Three slots live in this
// browser's localStorage, one key each. For a signed-in player,
// js/analog/cloud.js (AA.cloud) also keeps a copy in Firestore.
(function () {
  const AA = (window.AA = window.AA || {});
  const slots = 3;
  // Each arcade login gets its own three slots.
  function key(slot) {
    const who = AA.saveScope ? AA.saveScope + ":" : "";
    return `analogAppetit:${who}slot:${slot + 1}`;
  }

  const defaultCafe = AA.districts.get("tea").defaultName;
  // Saves from before the café could be named keep the old name.
  function cafeName(state) {
    return (state && state.cafeName) || defaultCafe;
  }

  function fresh(gender, name, cafe) {
    // Always the tea shop's data: a new game starts in the tea district.
    const tea = AA.datasets.tea;
    const inventory = {};
    Object.keys(tea.ingredients).forEach((id) => {
      inventory[id] = 0;
    });
    return {
      version: 1,
      name,
      cafeName: cafe || defaultCafe,
      gender,
      day: 1,
      money: 20,
      loan: tea.loan.start,
      level: 1,
      rep: 0,
      rivalRep: tea.rival.startRep,
      location: "office",
      introDone: false,
      inventory,
      equipment: ["pot", "mortar"],
      notes: AA.districts.get("tea").start.notes.slice(),
      approved: AA.districts.get("tea").start.approved.slice(),
      menu: AA.districts.get("tea").start.menu.slice(),
      aiTried: [],
      served: 0,
      satisfied: 0,
      made: {},
      // Drinks switched to automatic, and the orders on the go during
      // service (cleared on every load).
      auto: [],
      kitchen: null,
      advanceDay: 0,
      won: false,
      staff: {},
      hiring: null,
      // Staff loyalty by role, who has the next shift off, and the posts
      // and people left by anyone who quit (AA.rules "Loyalty").
      loyalty: {},
      dayOff: null,
      vacant: [],
      quitters: [],
      savedAt: 0
    };
  }

  // A district's shop's name: the one the player gave it, or the district's
  // default (AA.districts `nameKey`, `defaultName`).
  function shopName(state, id) {
    const d = AA.districts.get(id);
    return (state && state[d.nameKey]) || d.defaultName;
  }

  // A fresh shop for district `id` (opened by AA.rules.levelUp at its
  // level): the same shop fields as the tea shop, fresh, with the
  // district's starting recipes, menu and notes and any `extra` fields
  // (AA.districts `start`). Money, the day and outfits stay shared with the
  // tea shop.
  function freshShop(id) {
    const D = AA.datasets[id];
    const start = AA.districts.get(id).start;
    const inventory = {};
    Object.keys(D.ingredients).forEach((i) => {
      inventory[i] = 0;
    });
    const equipment = Object.keys(D.equipment).filter((i) => {
      return D.equipment[i].owned;
    });
    const shop = {
      advanceDay: 0,
      aiTried: [],
      approved: start.approved.slice(),
      auto: [],
      dayOff: null,
      equipment,
      hiring: null,
      inventory,
      kitchen: null,
      loan: D.loan.start,
      loyalty: {},
      made: {},
      menu: start.menu.slice(),
      notes: start.notes.slice(),
      quitters: [],
      rep: 0,
      rivalRep: D.rival.startRep,
      satisfied: 0,
      served: 0,
      staff: {},
      vacant: [],
      won: false
    };
    return Object.assign(shop, JSON.parse(JSON.stringify(start.extra || {})));
  }

  // The names each district's shop had before the registry, kept for
  // anything still using them.
  const named = {};
  AA.districts.inSave().forEach((d) => {
    const cap = d.id.charAt(0).toUpperCase() + d.id.slice(1);
    named[`default${cap}`] = d.defaultName;
    named[`fresh${cap}`] = () => {
      return freshShop(d.id);
    };
    named[`${d.id}Name`] = (state) => {
      return shopName(state, d.id);
    };
  });

  function read(slot) {
    try {
      const raw = JSON.parse(localStorage.getItem(key(slot)));
      return raw && raw.version ? raw : null;
    } catch (err) {
      return null;
    }
  }

  // Always the whole save, even when handed the donut district's view.
  function write(slot, view) {
    const state = AA.rules && AA.rules.rootOf ? AA.rules.rootOf(view) : view;
    state.savedAt = Date.now();
    try {
      localStorage.setItem(key(slot), JSON.stringify(state));
    } catch (err) {
      return false;
    }
    if (AA.cloud) {
      AA.cloud.push(slot);
    }
    return true;
  }

  // The slot keeps when it was deleted, so a synced copy from another
  // computer can't bring the game back. read() treats it as empty.
  function remove(slot) {
    try {
      localStorage.setItem(key(slot), JSON.stringify({ deletedAt: Date.now() }));
    } catch (err) {
      // Nothing to do: storage is unavailable.
    }
    if (AA.cloud) {
      AA.cloud.push(slot);
    }
  }

  function all() {
    return Array.from({ length: slots }, (_, i) => {
      return read(i);
    });
  }

  function describe(save) {
    if (!save) {
      return "Empty slot";
    }
    const when = new Date(save.savedAt).toLocaleString("en-GB", {
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
    });
    const sym = save.gender === "f" ? "♀" : "♂";
    return `${sym} ${save.name} · Day ${save.day} · $${save.money} · ${when}`;
  }

  AA.save = Object.assign({
    all, cafeName, defaultCafe, describe, fresh, freshShop, key, read, remove, shopName, slots, write
  }, named);
})();
