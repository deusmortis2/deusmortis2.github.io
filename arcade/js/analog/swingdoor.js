// A swinging door between a shop's kitchen and its dining room (the
// sandwich shop's, the pizza shop's), shared by their scenes. It opens for
// anyone walking through and swings shut behind them.
// `cfg`: `art` (the folder of its cut-out pieces under img/analog), `back`
// ([left, top, width, height, depth] of the piece that paints the closed
// panels out), `frames` (for "half" and "open", each panel's [left, top,
// width, height, depth]), `gap` (the doorway's middle) and `reach` (how
// near a walker opens it), `frameMs` (one frame each) and `closeMs` (how
// long after the last walker it starts to close).
(function () {
  const AA = (window.AA = window.AA || {});
  const ui = () => {
    return AA.ui;
  };

  // Everyone who walks through it: the player and the hired staff.
  function walkers() {
    const out = [];
    const me = AA.world.player();
    if (me) {
      out.push([me.x, me.y]);
    }
    document.querySelectorAll("#stage .actor").forEach((el) => {
      if (/-staff$/.test(el.dataset.who || "") || el.dataset.walker) {
        const p = AA.world.spot(el);
        out.push([p.x, p.y]);
      }
    });
    return out;
  }

  function near(cfg) {
    return walkers().some(([x, y]) => {
      return AA.world.dist(x, y, cfg.gap.x, cfg.gap.y) < cfg.reach;
    });
  }

  // Draws the door's pieces and swings it: closed (the background), half,
  // open, and back the same way once everyone is through.
  function swingDoor(alive, cfg) {
    const back = ui().front(`${cfg.art}/back.png`, cfg.back.slice(0, 4), cfg.back[4]);
    const panels = {};
    Object.entries(cfg.frames).forEach(([frame, parts]) => {
      panels[frame] = Object.entries(parts).map(([p, [x, y, w, h, z]]) => {
        const el = ui().front(`${cfg.art}/${frame}-${p}.png`, [x, y, w, h], z);
        el.classList.add("door-panel");
        return el;
      });
    });
    const order = ["closed", "half", "open"];
    let at = 0;
    let lastNear = -Infinity;
    function show() {
      const frame = order[at];
      back.hidden = frame === "closed";
      Object.entries(panels).forEach(([f, els]) => {
        els.forEach((el) => {
          el.hidden = f !== frame;
        });
      });
      document.querySelector("#stage").dataset.door = frame;
    }
    show();
    const timer = setInterval(() => {
      if (!alive()) {
        clearInterval(timer);
        return;
      }
      const t = performance.now();
      if (near(cfg)) {
        lastNear = t;
      }
      const want = t - lastNear < cfg.closeMs ? 2 : 0;
      if (want !== at) {
        at += want > at ? 1 : -1;
        show();
      }
    }, cfg.frameMs);
    ui().onSceneEnd(() => {
      clearInterval(timer);
    });
  }

  AA.swingDoor = swingDoor;
})();
