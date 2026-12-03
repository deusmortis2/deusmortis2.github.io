// Title screen, save-slot picker and new-character setup (gender, name).
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };

  function show() {
    AA.math.stop();
    AA.state = null;
    ui().hud();
    ui().setScene("cafe.jpg", "aa-title");
    ui().prop(
      "<h1>Analog <span>Appétit</span></h1>" +
      "<p>Hand-made tea against the machines</p>" +
      "<div class=\"title-btns\">" +
      "<button type=\"button\" class=\"btn big\" data-t=\"new\">New game</button>" +
      "<button type=\"button\" class=\"btn big\" data-t=\"load\">Load game</button>" +
      "</div>",
      "title-card"
    ).addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-t]");
      if (btn) {
        slotPicker(btn.dataset.t);
      }
    });
  }

  function pickerTitle(mode) {
    return mode === "new" ? "Choose a slot for your new game" : "Load a game";
  }

  // Fetches saves made on other computers (js/analog/cloud.js, a few
  // seconds at most) every time before listing the slots. A slow check
  // says so, and closing that panel calls the list off.
  function slotPicker(mode) {
    const sync = AA.cloud && AA.cloud.sync ? AA.cloud.sync() : Promise.resolve();
    let waiting = null;
    const slow = setTimeout(() => {
      waiting = ui().modal(pickerTitle(mode),
        "<p class=\"aa-note\">Checking for saves from other computers…</p>");
    }, 300);
    sync.then(() => {
      clearTimeout(slow);
      if (waiting && !waiting.isConnected) {
        return;
      }
      listSlots(mode);
    });
  }

  function listSlots(mode) {
    const saves = AA.save.all();
    const rows = saves.map((sv, i) => {
      const off = mode === "load" && !sv ? " disabled" : "";
      const del = sv ? `<button type="button" class="btn small ghost" data-del="${i}">Delete</button>` : "";
      return `<div class="slot"><button type="button" class="btn block" data-slot="${i}"${off}>` +
        `<b>Slot ${i + 1}</b> ${ui().esc(AA.save.describe(sv))}</button>${del}</div>`;
    }).join("");
    const body = ui().modal(pickerTitle(mode), rows);
    body.addEventListener("click", (ev) => {
      const del = ev.target.closest("[data-del]");
      if (del) {
        confirmDelete(Number(del.dataset.del), mode);
        return;
      }
      const btn = ev.target.closest("[data-slot]");
      if (!btn) {
        return;
      }
      const slot = Number(btn.dataset.slot);
      if (mode === "load") {
        ui().closeModal();
        AA.game.start(slot, AA.save.read(slot));
        return;
      }
      if (saves[slot]) {
        confirmOverwrite(slot);
        return;
      }
      pickGender(slot);
    });
  }

  function confirmBox(text, yes, no) {
    const body = ui().modal("Are you sure?", `<p>${ui().esc(text)}</p>` +
      "<button type=\"button\" class=\"btn\" data-a=\"yes\">Yes</button> " +
      "<button type=\"button\" class=\"btn ghost\" data-a=\"no\">No</button>");
    body.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-a]");
      if (!btn) {
        return;
      }
      if (btn.dataset.a === "yes") {
        yes();
        return;
      }
      no();
    });
  }

  function confirmOverwrite(slot) {
    confirmBox(`Slot ${slot + 1} already has a game. Start over in it?`, () => {
      pickGender(slot);
    }, () => {
      slotPicker("new");
    });
  }

  function confirmDelete(slot, mode) {
    confirmBox(`Delete the game in slot ${slot + 1}? This cannot be undone.`, () => {
      AA.save.remove(slot);
      slotPicker(mode);
    }, () => {
      slotPicker(mode);
    });
  }

  function pickGender(slot) {
    const body = ui().modal("Who are you?",
      "<div class=\"gender\">" +
      "<button type=\"button\" class=\"btn sym\" data-g=\"m\"><b>♂</b><span>Male</span></button>" +
      "<button type=\"button\" class=\"btn sym\" data-g=\"f\"><b>♀</b><span>Female</span></button>" +
      "</div>", { locked: true });
    body.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-g]");
      if (btn) {
        pickName(slot, btn.dataset.g);
      }
    });
  }

  function pickName(slot, gender) {
    const def = gender === "f" ? "Ana" : "Tom";
    const body = ui().modal("What is your name?",
      `<form class="name-form"><img src="img/analog/${gender}-suit.png" alt="">` +
      `<input name="n" maxlength="12" value="${def}" autocomplete="off" aria-label="Name">` +
      "<button type=\"submit\" class=\"btn\">Next</button>" +
      "<button type=\"button\" class=\"btn ghost\" data-back>Back</button></form>",
      { locked: true });
    const input = body.querySelector("input");
    input.focus();
    input.select();
    body.querySelector("[data-back]").addEventListener("click", () => {
      pickGender(slot);
    });
    body.querySelector("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const name = input.value.trim().replace(/\s+/g, " ") || def;
      pickCafe(slot, gender, name);
    });
  }

  // Last step: what the café is called. It goes on the sign over the door
  // and the chalkboard behind the counter.
  function pickCafe(slot, gender, name) {
    const def = AA.save.defaultCafe;
    const body = ui().modal("What is your café called?",
      `<form class="name-form"><img src="img/analog/${gender}-suit.png" alt="">` +
      `<input class="wide" name="c" maxlength="12" value="${def}" autocomplete="off" aria-label="Café name">` +
      "<button type=\"submit\" class=\"btn\">Start</button>" +
      "<button type=\"button\" class=\"btn ghost\" data-back>Back</button></form>",
      { locked: true });
    const input = body.querySelector("input");
    input.focus();
    input.select();
    body.querySelector("[data-back]").addEventListener("click", () => {
      pickName(slot, gender);
    });
    body.querySelector("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const cafe = input.value.trim().replace(/\s+/g, " ") || def;
      const state = AA.save.fresh(gender, name, cafe);
      ui().closeModal();
      AA.save.write(slot, state);
      AA.game.start(slot, state);
    });
  }

  AA.title = { show, slotPicker };
})();
