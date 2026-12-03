// The notebook: pantry, equipment, recipes and research notes at a glance.
(function () {
  const AA = (window.AA = window.AA || {});

  function show() {
    const s = AA.state;
    const D = AA.data;
    const esc = AA.ui.esc;
    const pantry = Object.keys(s.inventory).filter((id) => {
      return s.inventory[id] > 0;
    }).map((id) => {
      return `<li>${D.ingredients[id].icon} ${D.ingredients[id].name}: ${s.inventory[id]}</li>`;
    }).join("") || "<li>Empty. Visit the Supply Store.</li>";
    const kit = s.equipment.map((id) => {
      return `<li>${D.equipment[id].name}</li>`;
    }).join("");
    const approved = s.approved.map((id) => {
      const on = s.menu.includes(id) ? " (on menu)" : "";
      const made = AA.rules.madeCount(s, id);
      const auto = AA.rules.canAutomate(s, id) ?
        ` · ⚙ automatic ${AA.rules.autoOn(s, id) ? "on" : "off"} (menu stand)` :
        ` · made ${made}/${AA.rules.automateAfter(s)}`;
      return `<li><b>${D.recipes[id].name}</b> $${D.recipes[id].price}${on}${auto}</li>`;
    }).join("");
    const ideas = s.notes.filter((id) => {
      return !s.approved.includes(id);
    }).map((id) => {
      const r = D.recipes[id];
      const ings = r.ings.map((i) => {
        return D.ingredients[i].name;
      }).join(" + ");
      return `<li><b>${r.name}</b>: ${ings}. Take it to Victoria.</li>`;
    }).join("") || `<li>None waiting. Serve customers or visit ${esc(D.rival.name)}.</li>`;
    const roles = D.staff.roles;
    const team = D.staff.order.map((r) => {
      const who = s.staff[r] ? AA.people.find(s.staff[r]) : null;
      const job = `${roles[r].title}: ${roles[r].removes}.`;
      if (who) {
        const off = s.dayOff === r ? " Has the next shift off." : "";
        return `<li><b>${esc(who.name)}</b>, ${esc(job)} Loyalty ${AA.rules.loyaltyValue(s, r)}, ` +
          `wage $${AA.rules.wage(s, r)} a day.${off}</li>`;
      }
      let next = AA.rules.nextRole(s) === r ? " Ask Victoria when you're ready." : "";
      if (s.hiring && s.hiring.role === r) {
        next = ` Victoria has approved it: interview applicants at your ${D.words.shop}.`;
      }
      return `<li class="aa-note">Not hired yet. ${esc(job)}${next}</li>`;
    }).join("");
    const log = s.notes.map((id) => {
      return `<li>${esc(D.notes[id].text)}</li>`;
    }).join("");
    // The shops Victoria opened carry the name the player gave them.
    const d = AA.districts.here();
    const shop = d.saveKey ? `: ${esc(AA.save.shopName(s, d.id))}` : "";
    AA.ui.modal(`${s.name}'s notebook${shop}`,
      "<div class=\"book\">" +
      `<section><h3>Pantry (servings)</h3><ul>${pantry}</ul><h3>Equipment</h3><ul>${kit}</ul>` +
      `<h3>Staff</h3><ul>${team}</ul></section>` +
      `<section><h3>Approved recipes</h3><ul>${approved}</ul><h3>Ideas to try</h3><ul>${ideas}</ul></section>` +
      `<section class="full"><h3>Research notes</h3><ul class="log">${log}</ul></section>` +
      "</div>", { wide: true });
  }

  AA.notebook = { show };
})();
