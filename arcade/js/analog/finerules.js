// The fine-dining kitchen (Level 5): a skeleton only. The district is
// planned, not open (AA.districts `planned`): no dataset names this
// kitchen yet, so nothing ever runs it, and players can't reach it. It is
// registered so the seam is proven to take a fifth kitchen with no new
// branches anywhere else; see FINE_DINING_FOUNDATION.md for what is still
// to decide and build.
// When it is built, its recipes would name their `stations` in order
// (like the sandwich shop's), each one a plated step done by hand at that
// station; the stubs below say where each part of the kitchen goes.
(function () {
  const AA = (window.AA = window.AA || {});

  AA.rules.addKitchen("fine", (h) => {
    const { kitchen, nextOf } = h;

    // The stations a dish visits, in order: [{ id, label, station }].
    function flow(r) {
      return (r.stations || []).map((id) => {
        return { id, label: id, station: id };
      });
    }

    // What Q does at a station. Nothing yet: the kitchen isn't open.
    function action(s, station) {
      kitchen(s);
      return { act: "none", label: station, msg: "This kitchen isn't open yet." };
    }

    // Does the station's job: nothing to do until the kitchen is built.
    function use() {
      return null;
    }

    // The chef has nothing to do here yet.
    function chefNext() {
      return null;
    }

    function chefDo() {
      return { ok: false };
    }

    function holdMs() {
      return 0;
    }

    // Its parts of the on-screen guidance (servicerules.js nextStep).
    const guide = {
      binAt: { station: "pass", words: "the pass" },
      prep: (s, item) => {
        const next = nextOf(item);
        return { station: next ? next.station : null, text: "" };
      },
      start: () => {
        return { station: null, text: "" };
      }
    };

    return { action, chefDo, chefNext, flow, guide, holdMs, use };
  });
})();
