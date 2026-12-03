// Victoria's office: the opening briefing, recipe approval and progress.
// It is the same office from every district, but Victoria talks about the
// shop of the district the player came from (AA.state is that shop's view):
// tea in Steeple Steep Quarter, donuts in Sugarloop Lane, sandwiches on Rye
// Street, pizza on Ember Row. Moving up a level (opening the district that
// level opens, with its briefing from AA.districts) is arranged here too.
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };
  const face = "victoria-face.png";

  function v(text) {
    return { face, text, who: "Victoria" };
  }

  function me(text) {
    return { face: null, text, who: AA.state.name };
  }

  function setup() {
    ui().setScene(`office-${AA.state.gender}.jpg`, "office pinned");
  }

  // The district the player came from (AA.districts), and what is said
  // there.
  function here() {
    return AA.districts.here();
  }

  function talk() {
    return here().talk;
  }

  // The district's own words (AA.data.words) and its rival's name.
  function W() {
    return AA.data.words;
  }

  function rival() {
    return AA.data.rival.name;
  }

  async function intro() {
    setup();
    const s = AA.state;
    await ui().say([
      v(`Welcome, ${s.name}. We have a lot to discuss regarding our new culinary venture.`),
      v("Across the street, Circuit Café is run entirely by machines. Robot hosts, robot chefs, robot cashiers. And the customers keep pouring in."),
      v("I believe people still want food and drink made by human hands. Your job is to build a shop more successful than theirs."),
      v("We start small: a tea shop. You get the old place on the corner, a stove with a cooking pot, a mortar and pestle, and twenty dollars. That's all."),
      v(`It isn't a gift, mind. The property, the equipment and that cash come to $${s.loan}, and I'm holding the loan. Pay me back here whenever you can.`),
      v("Before we grow beyond one little tea shop, that loan has to be paid off in full."),
      v("Buy leaves at the Supply Store, brew for your customers and listen to them. Happy customers will tell you what to try next."),
      v("Every new recipe comes to me first. Once I approve it, you can put it on your menu. I've already approved a simple green tea."),
      me("I won't let you down. Those robots won't know what hit them.")
    ]);
    s.introDone = true;
    AA.math.start();
    AA.game.save(true);
    ui().hud();
    const where = await ui().choose("Where would you like to go first?", [
      { label: "Go to my café", value: "cafe" },
      { label: "Visit the AI café", value: "aicafe" }
    ], "Victoria", face);
    AA.game.go(where);
  }

  async function enter() {
    setup();
    const s = AA.state;
    if (s.rep > s.rivalRep && !s.won) {
      s.won = true;
      await ui().say([
        v(`${s.name}! The numbers are in. Your ${talk().ours || W().shop} now has a better reputation than ${rival()}.`),
        v(talk().won),
        v("Keep it up. The robots will fight back, so keep growing your menu and your shop."),
        v(s.loan > 0 ?
          `One more thing: you still owe me $${s.loan}. I can't back a bigger shop until that loan is cleared.` :
          "And your loan is fully paid. When we're ready to expand, nothing is holding you back.")
      ]);
      AA.game.save(true);
    }
    officeMenu();
  }

  async function officeMenu() {
    const s = AA.state;
    const opts = [
      { label: "Present a new recipe", value: "kitchen" },
      { label: "How am I doing?", value: "progress" }
    ];
    if (s.hiring || AA.rules.openRoles(s).length) {
      const keen = AA.rules.canAskToHire(s) ? " (people want to work for you!)" : "";
      opts.push({ label: `Ask about hiring staff${keen}`, value: "hire" });
    }
    if (s.loan > 0) {
      opts.push({ label: `Pay off loan ($${s.loan} owed)`, value: "repay" });
    }
    if (AA.rules.canAdvance(s)) {
      opts.push({ label: "Ask for an advance", value: "advance" });
    }
    // Only while the next level has a district open to move up to.
    if (AA.districts.atLevel(s.level + 1)) {
      opts.push({ label: `Move up to Level ${s.level + 1}`, value: "level" });
    }
    opts.push({ label: "Travel", value: "travel" });
    const pick = await ui().choose("What can I do for you?", opts, "Victoria", face);
    if (pick === "kitchen") {
      testKitchen();
      return;
    }
    if (pick === "progress") {
      await progress();
      officeMenu();
      return;
    }
    if (pick === "hire") {
      await AA.staff.office(v);
      officeMenu();
      return;
    }
    if (pick === "repay") {
      await repay();
      officeMenu();
      return;
    }
    if (pick === "advance") {
      const amt = AA.rules.advance(s);
      AA.game.save(true);
      ui().hud();
      await ui().say([v(`$${amt}, just this once today. It goes on your loan, so you owe me $${s.loan} now. ${talk().spend}`)]);
      officeMenu();
      return;
    }
    if (pick === "level") {
      if (await moveUp()) {
        return;
      }
      officeMenu();
      return;
    }
    AA.game.travel();
    // Travel's close button brings you back to Victoria's options.
    stageReturn();
  }

  function stageReturn() {
    const m = document.querySelector("#stage .modal .x");
    if (m) {
      m.addEventListener("click", () => {
        officeMenu();
      });
    }
  }

  // Pay part or all of the loan from the money on hand.
  async function repay() {
    const s = AA.state;
    if (s.money <= 0) {
      await ui().say([v(`You owe me $${s.loan}, but your pockets are empty. Come back after a good day.`)]);
      return;
    }
    const { most, some } = AA.rules.repayOptions(s);
    const opts = some.map((n) => {
      return { label: `$${n}`, value: n };
    });
    const allLabel = most === s.loan ? `Pay it all ($${most})` : `Everything I have ($${most})`;
    opts.push({ label: allLabel, value: most });
    opts.push({ label: "Not now", value: 0 });
    const amt = await ui().choose(`You owe $${s.loan} and have $${s.money}. How much will you pay?`, opts, "Victoria", face);
    if (!amt || !AA.rules.repay(s, amt)) {
      return;
    }
    AA.game.save(true);
    ui().hud();
    if (s.loan === 0) {
      await ui().say([
        v("That's the last of it. The loan is paid in full."),
        v("The shop is yours, free and clear. When the time comes to expand, you're ready.")
      ]);
      return;
    }
    await ui().say([v(`Thank you. $${amt} received. That leaves $${s.loan} on the loan.`)]);
  }

  async function progress() {
    const s = AA.state;
    const gap = s.rivalRep - s.rep;
    const verdict = gap < 0 ?
      "You're ahead of the robots. Don't get comfortable." :
      `${rival()} is ${gap} reputation ahead of you. Keep serving, keep learning.`;
    const d = here();
    const where = d.here || `${AA.save.shopName(s, d.id)}, your ${d.shop} on ${d.street}`;
    await ui().say([
      v(`${where}. Day ${s.day}. You've served ${s.served} customers and ${s.satisfied} left happy.`),
      v(`Your reputation is ${s.rep}. ${verdict}`),
      v(s.loan > 0 ?
        `You still owe me $${s.loan} on the loan. It must be paid off before the shop can grow.` :
        "Your loan is paid off in full. Well done."),
      v(AA.staff.progressLine()),
      v(`You have ${s.approved.length} approved recipes. Check your notebook for ideas customers have shared.`)
    ]);
  }

  // Test kitchen -----------------------------------------------------------

  function ideasHtml() {
    const s = AA.state;
    const D = AA.data;
    const ideas = s.notes.filter((id) => {
      return !s.approved.includes(id);
    });
    if (!ideas.length) {
      return `<p class="aa-note">No new ideas yet. Serve customers or visit ${rival()} to learn more.</p>`;
    }
    return "<ul class=\"ideas\">" + ideas.map((id) => {
      const r = D.recipes[id];
      const need = r.ings.map((i) => {
        const have = s.inventory[i] > 0 ? "ok" : "no";
        return `<span class="${have}">${D.ingredients[i].icon} ${D.ingredients[i].name}</span>`;
      }).join(" + ");
      const tools = AA.rules.missingTools(s, id).map((t) => {
        return AA.rules.toolName(t);
      });
      const toolTxt = tools.length ? ` <em class="no">Needs: ${tools.join(", ")}</em>` : "";
      return `<li><b>${r.name}</b>: ${need}${toolTxt}</li>`;
    }).join("") + "</ul>";
  }

  function testKitchen() {
    const s = AA.state;
    const D = AA.data;
    const have = Object.keys(s.inventory).filter((id) => {
      return s.inventory[id] > 0;
    });
    const chips = have.length ? have.map((id) => {
      return `<button type="button" class="chip" data-ing="${id}">${D.ingredients[id].icon} ${D.ingredients[id].name} <small>×${s.inventory[id]}</small></button>`;
    }).join("") : "<p class=\"aa-note\">Your pantry is empty. Buy ingredients at the Supply Store.</p>";
    const verb = talk().verb;
    const body = ui().modal("Test kitchen",
      `<p>Pick the ingredients, then ${verb} it for Victoria.</p>` +
      `<div class="chips">${chips}</div>` +
      `<button type="button" class="btn" data-brew disabled>${verb.charAt(0).toUpperCase() + verb.slice(1)} it for Victoria</button>` +
      `<h3>Ideas in your notebook</h3>${ideasHtml()}`,
      { onClose: officeMenu, wide: true });
    const picked = new Set();
    body.addEventListener("click", (ev) => {
      const chip = ev.target.closest("[data-ing]");
      if (chip) {
        const id = chip.dataset.ing;
        chip.classList.toggle("on", !picked.has(id));
        picked[picked.has(id) ? "delete" : "add"](id);
        body.querySelector("[data-brew]").disabled = !picked.size;
        return;
      }
      if (ev.target.closest("[data-brew]")) {
        judge([...picked]);
      }
    });
  }

  async function judge(picked) {
    const D = AA.data;
    const out = AA.rules.present(AA.state, picked);
    // Close without re-opening the office menu; this flow decides what's next.
    ui().closeModal(true);
    if (out.result === "unknown") {
      await ui().say([v("Hmm. That combination doesn't quite work. Look at the ideas in your notebook.")]);
      testKitchen();
      return;
    }
    const r = D.recipes[out.id];
    if (out.result === "known") {
      await ui().say([v(`That's ${r.name}. I've already approved it, so it's ready for your menu.`)]);
      testKitchen();
      return;
    }
    if (out.result === "tools") {
      const names = out.tools.map((t) => {
        return AA.rules.toolName(t);
      }).join(" and ");
      await ui().say([v(`${r.name} sounds promising, but you can't make it properly without: ${names}.`)]);
      testKitchen();
      return;
    }
    AA.game.save(true);
    await ui().say([
      me(`Here you go. ${r.name}, made by hand.`),
      v(`${talk().taste} ${r.name} is approved!`),
      v(`Go to your ${W().shop} and add it to your menu at the menu stand. It sells for $${r.price}.`)
    ]);
    officeMenu();
  }

  // Moving up -------------------------------------------------------------

  // Victoria explains what still stands in the way, or opens the district
  // the next level opens (AA.districts): her briefing, a name, the new loan,
  // her welcome. Returns true when the player has gone off somewhere (no
  // office menu to come back to).
  async function moveUp() {
    const s = AA.state;
    const blocks = AA.rules.levelBlocks(s);
    if (blocks.length) {
      await ui().say([v("I'd love to grow, but not yet.")].concat(blocks.map((b) => {
        return v(b);
      })));
      return false;
    }
    const next = AA.districts.atLevel(s.level + 1);
    await ui().say(next.talk.briefing(v, s, AA.datasets[next.id].loan.start));
    const name = await nameShop(next);
    if (!AA.rules.levelUp(s, name).ok) {
      return false;
    }
    AA.game.save(true);
    ui().hud();
    await ui().say(next.talk.welcome(v, AA.save.shopName(AA.state, next.id)));
    const where = await ui().choose("Where to now?", [
      { label: `Go to my ${next.shop}`, value: next.id },
      { label: "Stay in the office", value: "" }
    ], "Victoria", face);
    if (where !== next.id) {
      return false;
    }
    AA.game.go(next.scene, next.id);
    return true;
  }

  // Names a new shop (district `d`), like the café at the start: it goes
  // on the sign and over the shop's painted chalkboard.
  function nameShop(d) {
    const def = d.defaultName;
    const what = d.shop;
    return new Promise((resolve) => {
      const body = ui().modal(`What is your ${what} called?`,
        `<form class="name-form"><img src="img/analog/${AA.state.gender}-suit.png" alt="">` +
        `<input class="wide" name="d" maxlength="12" value="${def}" autocomplete="off" aria-label="Name for the ${what}">` +
        "<button type=\"submit\" class=\"btn\">Open it</button></form>",
        { locked: true });
      const input = body.querySelector("input");
      input.focus();
      input.select();
      body.querySelector("form").addEventListener("submit", (ev) => {
        ev.preventDefault();
        ui().closeModal();
        resolve(input.value.trim().replace(/\s+/g, " ") || def);
      });
    });
  }

  AA.scenes.office = { enter, intro };
})();
