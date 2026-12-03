// Game state, saving, travel between locations and the quick menu. The
// shop's rules (what the grocery stocks, which recipes can be made, the
// money) live in rules.js.
(function () {
  const AA = (window.AA = window.AA || {});

  // The save being played. Reading AA.state gives the district's view of
  // it (AA.rules.view): in Sugarloop Lane the donut shop's fields, and the
  // save itself everywhere else. Saving always writes the whole save.
  let root = null;
  Object.defineProperty(AA, "state", {
    configurable: true,
    enumerable: true,
    get() {
      return root && AA.rules ? AA.rules.view(root) : root;
    },
    set(value) {
      root = AA.rules && AA.rules.rootOf ? AA.rules.rootOf(value) : value;
    }
  });
  AA.slot = 0;
  AA.scenes = {};

  // The travel menu: each open district's places (AA.districts), in the
  // same order. Victoria's office is the same office in all of them.
  // `shop` is the player's own shop.
  function placesOf(d) {
    return [
      { id: "office", label: "Victoria's office" },
      { id: "grocery", label: "Supply Store" },
      { id: "aicafe", label: `${d.rival} (AI)` },
      { id: d.scene, label: `My ${AA.datasets[d.id].words.shop}`, shop: true }
    ];
  }

  function sprite(kind) {
    return `${AA.state.gender}-${kind}.png`;
  }

  // Saving, loading and travel --------------------------------------------

  function save(quiet) {
    const ok = AA.save.write(AA.slot, AA.state);
    if (!quiet) {
      AA.ui.toast(ok ? `Saved to slot ${AA.slot + 1}.` : "Could not save in this browser.");
    }
  }

  // Goes to `place`, in `district` (an AA.districts id) when given. The
  // tea district is the save's own: being there sets no district.
  function go(place, district) {
    const d = AA.districts.get(district);
    if (d && d.saveKey && root[d.saveKey]) {
      root.district = district;
    } else if (d && !d.saveKey) {
      delete root.district;
    }
    AA.state.location = place;
    save(true);
    AA.ui.hud();
    AA.scenes[place].enter();
  }

  // A scene can hold you back (an unpaid bill, the café open for service).
  // Shows why and returns true when it does.
  function heldBack() {
    const block = AA.leaveBlock ? AA.leaveBlock() : null;
    if (block) {
      AA.ui.toast(block);
    }
    return Boolean(block);
  }

  // Why a district can't be visited yet, or "" when it can: its shop isn't
  // in the save until Victoria opens it.
  function lockedWhy(d) {
    return d.saveKey && !(root && root[d.saveKey]) ? AA.districts.lockedWhy(d) : "";
  }

  function travelHtml(pick) {
    const here = AA.rules.districtOf(root);
    const districts = AA.districts.enabled();
    const tabs = districts.map((d) => {
      const why = lockedWhy(d);
      const on = d.id === pick ? " on" : "";
      const lock = why ? " 🔒" : "";
      return `<button type="button" class="btn small district${on}" data-district="${d.id}"` +
        `${why ? " disabled" : ""} aria-pressed="${d.id === pick}">${d.street}${lock}</button>`;
    }).join("");
    const locked = districts.filter((d) => {
      return lockedWhy(d);
    }).map((d) => {
      return `<p class="aa-note locked">${d.street} is locked. ${lockedWhy(d)}</p>`;
    }).join("");
    const shown = AA.districts.get(pick);
    const list = placesOf(shown).map((p) => {
      const at = pick === here && p.id === root.location;
      // The shops Victoria opened carry the name the player gave them.
      const name = p.shop && shown.saveKey ? ` (${AA.ui.esc(AA.save.shopName(root, pick))})` : "";
      return `<button type="button" class="btn block" data-go="${p.id}"${at ? " disabled" : ""}>` +
        `${p.label}${name}${at ? " (you are here)" : ""}</button>`;
    }).join("");
    return `<div class="districts" role="group" aria-label="District">${tabs}</div>${locked}` +
      `<div class="places">${list}</div>`;
  }

  // The travel menu: pick a district at the top, then a place in it.
  function travel() {
    if (heldBack()) {
      return;
    }
    let pick = AA.rules.districtOf(root);
    const body = AA.ui.modal("Travel", travelHtml(pick));
    body.addEventListener("click", (ev) => {
      const tab = ev.target.closest("[data-district]");
      if (tab && !tab.disabled) {
        pick = tab.dataset.district;
        body.innerHTML = travelHtml(pick);
        return;
      }
      const btn = ev.target.closest("[data-go]");
      if (!btn) {
        return;
      }
      AA.ui.closeModal();
      go(btn.dataset.go, pick);
    });
  }

  function quickMenu() {
    const html =
      "<button type=\"button\" class=\"btn block\" data-q=\"save\">Save game</button>" +
      "<button type=\"button\" class=\"btn block\" data-q=\"load\">Load game</button>" +
      "<button type=\"button\" class=\"btn block\" data-q=\"quit\">Save and quit to title</button>" +
      "<p class=\"aa-note\">The game also saves itself whenever you travel or finish a day.</p>";
    const body = AA.ui.modal("Menu", html);
    body.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-q]");
      if (!btn) {
        return;
      }
      const q = btn.dataset.q;
      if (q === "save") {
        save();
        AA.ui.closeModal();
        return;
      }
      // Loading another game or quitting leaves this scene too.
      if (heldBack()) {
        AA.ui.closeModal();
        return;
      }
      if (q === "load") {
        AA.title.slotPicker("load");
        return;
      }
      save(true);
      AA.title.show();
    });
  }

  function start(slot, state) {
    document.body.classList.remove("busy");
    // Brings an older save up to date (AA.rules.upgradeSave). Returns any
    // cash refunded.
    const refund = AA.rules.upgradeSave(state);
    // A district's shop is only ever entered from that district.
    const scene = AA.districts.get(AA.rules.districtOf(state)).scene;
    const shops = AA.districts.enabled().map((d) => {
      return d.scene;
    });
    if (shops.includes(state.location) && state.location !== scene) {
      state.location = scene;
    }
    AA.slot = slot;
    AA.state = state;
    AA.ui.hud();
    if (refund > 0) {
      AA.ui.toast(`The kitchen has been refitted for tea and coffee. Old gear and baking stock refunded: +$${refund}.`);
    }
    // A new game's question clock starts when Victoria's intro ends.
    if (!state.introDone) {
      AA.scenes.office.intro();
      return;
    }
    AA.math.start();
    AA.scenes[state.location || "cafe"].enter();
  }

  function boot() {
    document.querySelector("[data-hud=travel]").addEventListener("click", travel);
    document.querySelector("[data-hud=menu]").addEventListener("click", quickMenu);
    document.querySelector("[data-hud=book]").addEventListener("click", () => {
      AA.notebook.show();
    });
    document.querySelector("[data-hud=full]").addEventListener("click", () => {
      const el = document.querySelector("#aa");
      if (document.fullscreenElement) {
        document.exitFullscreen();
        return;
      }
      if (el.requestFullscreen) {
        el.requestFullscreen();
      }
    });
    AA.title.show();
  }

  AA.game = { go, save, sprite, start, travel };

  document.addEventListener("DOMContentLoaded", boot);
})();
