// Free walking. The player moves with WASD or the arrow keys (or by
// clicking the floor), bumps into furniture, and presses Q to use whatever
// is nearest: a person, a robot, a door or the menu stand.
(function () {
  const AA = (window.AA = window.AA || {});
  // Stage height over width, so distances are measured in screen space.
  const aspect = 768 / 1376;
  const speed = 24;
  const dirs = {
    a: [-1, 0], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0],
    arrowup: [0, -1], d: [1, 0], s: [0, 1], w: [0, -1]
  };
  const keys = new Set();
  let w = null;

  function inside(poly, x, y) {
    return AA.nav.inside(poly, x, y);
  }

  function walkable(x, y) {
    if (!inside(w.floor, x, y)) {
      return false;
    }
    return !w.blocks.some((b) => {
      return inside(b, x, y);
    });
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, (ay - by) * aspect);
  }

  // Where an element is drawn, in stage percent: feet, top and centre.
  function spot(el) {
    const st = document.querySelector("#stage").getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return {
      top: ((r.top - st.top) / st.height) * 100,
      x: ((r.left + r.width / 2 - st.left) / st.width) * 100,
      y: ((r.bottom - st.top) / st.height) * 100
    };
  }

  function paused() {
    if (!w || w.locks > 0 || AA.math.asking()) {
      return true;
    }
    const box = document.querySelector("#stage .dialogue");
    const modal = document.querySelector("#stage .modal");
    return !box.hidden || !modal.hidden;
  }

  function place(x, y) {
    w.x = x;
    w.y = y;
    w.el.style.transition = "none";
    w.el.style.left = x + "%";
    w.el.style.top = y + "%";
    w.el.style.zIndex = Math.round(y);
  }

  function setWalking(on, now) {
    // Each time the player sets off, the cycle starts on a step.
    if (on && !w.moving) {
      w.walkFrom = now;
    }
    w.moving = on;
    w.el.classList.toggle("walking", on);
    AA.ui.stride(w.el, w.gait, on, now - (w.walkFrom || 0));
  }

  function heading() {
    let dx = 0;
    let dy = 0;
    keys.forEach((k) => {
      dx += dirs[k][0];
      dy += dirs[k][1];
    });
    if (dx || dy) {
      w.target = null;
      return [dx, dy];
    }
    if (!w.target) {
      return [0, 0];
    }
    const tx = w.target[0] - w.x;
    const ty = (w.target[1] - w.y) * aspect;
    if (Math.hypot(tx, ty) < 0.6) {
      w.target = null;
      return [0, 0];
    }
    return [tx, ty];
  }

  function step(dt, now) {
    const [dx, dy] = heading();
    const len = Math.hypot(dx, dy);
    if (!len) {
      setWalking(false, now);
      return;
    }
    const mx = (dx / len) * speed * dt;
    const my = ((dy / len) * speed * dt) / aspect;
    const tries = [[mx, my], [mx, 0], [0, my]];
    const ok = tries.find(([ax, ay]) => {
      return (ax || ay) && walkable(w.x + ax, w.y + ay);
    });
    if (!ok) {
      w.target = null;
      setWalking(false, now);
      return;
    }
    // Face the way the player actually moves, even when sliding along a wall.
    // Setting off from a standstill turns at once; mid-walk turns wait.
    AA.ui.face(w.el, ok[0], ok[1] * aspect, w.moving ? now : undefined);
    place(w.x + ok[0], w.y + ok[1]);
    setWalking(true, now);
  }

  // The nearest usable thing within reach, if any. Urgent things (a
  // customer waiting to order) win over closer everyday ones. `urgent` may
  // be true (100) or a number: a higher number wins over lower ones.
  function nearest() {
    let best = null;
    let bestD = Infinity;
    w.things.forEach((t) => {
      if (t.when && !t.when()) {
        return;
      }
      const p = t.el ? spot(t.el) : t;
      const urgent = typeof t.urgent === "function" ? t.urgent() : t.urgent;
      const boost = urgent === true ? 100 : Number(urgent) || 0;
      const d = dist(w.x, w.y, p.x, p.y) - boost;
      if (d <= (t.r || 11) - boost && d < bestD) {
        best = t;
        bestD = d;
      }
    });
    return best;
  }

  function showTag(t) {
    if (!t) {
      w.tag.hidden = true;
      return;
    }
    const p = t.el ? spot(t.el) : { top: t.y - (t.tagUp || 8), x: t.x };
    const label = typeof t.label === "function" ? t.label() : t.label;
    w.tag.hidden = false;
    // `dim` greys the prompt out while the thing can't be used yet.
    w.tag.classList.toggle("off", Boolean(typeof t.dim === "function" ? t.dim() : t.dim));
    w.tag.style.left = p.x + "%";
    w.tag.style.top = Math.max(1, p.top - 1) + "%";
    w.tag.innerHTML = `<b>Q</b> ${AA.ui.esc(label)}`;
    w.near = t;
  }

  function tick(now) {
    if (!w) {
      return;
    }
    const dt = Math.min(0.05, (now - w.last) / 1000);
    w.last = now;
    if (paused()) {
      setWalking(false, now);
      w.tag.hidden = true;
      w.near = null;
    } else {
      step(dt, now);
      showTag(nearest());
    }
    w.raf = requestAnimationFrame(tick);
  }

  // Where the player should look when using a thing: its `faceAt` (an
  // element, a stage-percent point {x, y}, or a function giving either),
  // else its own body (a person or a robot). Stations, doors and the menu
  // name the equipment or doorway they stand at, so cooking faces the
  // stove and grinding faces the grinder. Null when there is nothing.
  function lookAt(t) {
    const at = typeof t.faceAt === "function" ? t.faceAt() : t.faceAt;
    const body = at || t.el;
    if (!body) {
      return null;
    }
    if (body.nodeType) {
      return body.isConnected ? spot(body) : null;
    }
    return body;
  }

  // Turns the player to look at what they use as using it begins. Walking
  // is paused while the talk or action that follows is open, so nothing
  // turns them back until they walk off.
  function faceToward(t) {
    const p = w && t ? lookAt(t) : null;
    if (!p) {
      return;
    }
    const me = spot(w.el);
    setWalking(false, performance.now());
    AA.ui.faceNow(w.el, w.gait, p.x - me.x, (p.y - me.y) * aspect);
  }

  function use(t) {
    if (!t || paused()) {
      return;
    }
    const mine = w;
    mine.locks += 1;
    mine.tag.hidden = true;
    keys.clear();
    mine.target = null;
    faceToward(t);
    Promise.resolve(t.use()).catch((err) => {
      // A scene change cutting the action short is expected.
      if (AA.ui.ended(err)) {
        return;
      }
      setTimeout(() => {
        throw err;
      });
    }).then(() => {
      mine.locks -= 1;
    });
  }

  function typing(ev) {
    return ev.target.closest && ev.target.closest("input, textarea, select");
  }

  function onKey(ev) {
    // Keys pressed while a maths question is up are for the question.
    // Held keys are dropped too, so the player doesn't walk on afterwards.
    if (AA.math.asking()) {
      keys.clear();
      return;
    }
    if (!w || typing(ev)) {
      return;
    }
    const k = ev.key.toLowerCase();
    if (ev.type === "keyup") {
      keys.delete(k);
      return;
    }
    if (k === "q" && !ev.repeat) {
      use(w.near);
      return;
    }
    if (dirs[k] && !paused()) {
      ev.preventDefault();
      keys.add(k);
    }
  }

  function onClick(ev) {
    if (!w || paused()) {
      return;
    }
    const tag = ev.target.closest(".qtag");
    if (tag) {
      use(w.near);
      return;
    }
    // A click that closes a dialogue or modal is not a walk order.
    if (ev.target.closest("button, .prop, .dialogue, .modal")) {
      return;
    }
    const st = document.querySelector("#stage").getBoundingClientRect();
    w.target = [
      ((ev.clientX - st.left) / st.width) * 100,
      ((ev.clientY - st.top) / st.height) * 100
    ];
  }

  // cfg: { floor, blocks, sprite, x, y, h, clearance?, nav? }. Polygons are
  // [x, y] percent. `clearance` and `nav` steer scripted walkers (nav.js).
  // `h` defaults to 14 (was 12.7, raised 10% to sit better beside the
  // customers). The player art is drawn broader than the people
  // (about 1.37 times as wide for the same height), so at the people's
  // height the player looked like a giant beside them.
  function start(cfg) {
    stop();
    const el = AA.ui.actor(cfg.sprite, { cls: "me gait", h: cfg.h || 14, x: cfg.x, y: cfg.y });
    const id = cfg.sprite.replace(/\.png$/, "");
    const tag = AA.ui.prop("", "qtag", {});
    tag.hidden = true;
    w = {
      blocks: cfg.blocks || [], clearance: cfg.clearance || 0, el, floor: cfg.floor,
      gait: AA.ui.gait(id, el.getAttribute("src")), last: performance.now(), locks: 0,
      moving: false, nav: cfg.nav || [], near: null, raf: 0, tag, target: null,
      things: [], x: cfg.x, y: cfg.y
    };
    AA.ui.prop("WASD / arrows to walk · <b>Q</b> to talk or use", "walkhelp", {});
    place(cfg.x, cfg.y);
    w.raf = requestAnimationFrame(tick);
    return el;
  }

  function stop() {
    if (!w) {
      return;
    }
    cancelAnimationFrame(w.raf);
    keys.clear();
    w = null;
  }

  function add(thing) {
    if (w) {
      w.things.push(thing);
    }
    return thing;
  }

  function remove(thing) {
    if (w) {
      w.things = w.things.filter((t) => {
        return t !== thing;
      });
    }
  }

  // Waypoints from one spot to another that go around furniture, for
  // scripted walkers (shoppers, customers). See nav.js: a shortest path
  // over the outer corners of every block, keeping the scene's clearance.
  function route(ax, ay, bx, by) {
    if (!w) {
      return [[bx, by]];
    }
    return AA.nav.route(w, ax, ay, bx, by);
  }

  // Cutscene walk for the player; control is locked until it ends.
  async function walk(x, y, ms) {
    if (!w) {
      return;
    }
    const mine = w;
    mine.locks += 1;
    mine.target = null;
    setWalking(false, 0);
    const d = dist(mine.x, mine.y, x, y);
    try {
      await AA.ui.move(mine.el, x, y, ms || Math.max(300, (d / speed) * 1000), mine.gait);
    } finally {
      mine.locks -= 1;
    }
    if (w === mine) {
      place(x, y);
    }
  }

  function lock() {
    if (w) {
      w.locks += 1;
    }
  }

  function unlock() {
    if (w) {
      w.locks = Math.max(0, w.locks - 1);
    }
  }

  function player() {
    return w ? { el: w.el, x: w.x, y: w.y } : null;
  }

  // Swaps the walking player's outfit in place: same spot, same heading.
  function reskin(sprite) {
    if (!w) {
      return;
    }
    const id = sprite.replace(/\.png$/, "");
    const still = "img/analog/" + sprite;
    w.gait = AA.ui.gait(id, still);
    w.el.dataset.eight = w.gait.dirs ? "1" : "";
    w.el.setAttribute("src", w.gait.dirs ? w.gait.dirs.s.stand : still);
    w.el.dataset.facing = w.gait.dirs ? "s" : "front";
  }

  // Debug: ?walls in the URL outlines the floor and furniture.
  function outline() {
    if (!w || !/[?&]walls/.test(location.search)) {
      return;
    }
    const poly = (p, c) => {
      return `<polygon points="${p.map((q) => {
        return q.join(",");
      }).join(" ")}" fill="${c}" stroke="#fff" stroke-width="0.15"/>`;
    };
    const svg = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${poly(w.floor, "rgba(0,255,0,0.18)")}` +
      w.blocks.map((b) => {
        return poly(b, "rgba(255,0,0,0.3)");
      }).join("") + "</svg>";
    AA.ui.prop(svg, "walls", {});
  }

  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", onKey);
  window.addEventListener("blur", () => {
    keys.clear();
  });
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelector("#stage").addEventListener("click", onClick);
  });

  AA.world = {
    add, dist, faceToward, lock, outline, paused, player, remove, reskin, route, spot, start, stop, unlock, walk
  };
})();
