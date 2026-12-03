// Stage helpers: scene backgrounds, sprites that walk about, the dialogue
// box, choice buttons, modal panels, toasts and the top bar.
(function () {
  const AA = (window.AA = window.AA || {});
  const $ = (sel) => {
    return document.querySelector(sel);
  };
  const stage = () => {
    return $("#stage");
  };
  function esc(text) {
    return String(text).replace(/[&<>"]/g, (c) => {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c];
    });
  }

  // Scene lifetime ---------------------------------------------------------
  // Every wait, walk, line of dialogue and choice belongs to the scene it
  // started in. When the scene ends, whatever is still pending rejects with
  // a SceneEnded error, so a scene's script stops where it stood instead of
  // carrying on into the next scene (and its listeners are removed).

  class SceneEnded extends Error {
    constructor() {
      super("The scene ended.");
      this.sceneEnded = true;
    }
  }

  function ended(err) {
    return Boolean(err && err.sceneEnded);
  }

  function newScene() {
    return { alive: true, ends: new Set() };
  }

  let current = newScene();

  // A function that stays true while the scene it was taken in is on stage.
  function here() {
    const sc = current;
    return () => {
      return sc.alive;
    };
  }

  // Runs `fn` when the current scene ends (timers, intervals).
  function onSceneEnd(fn) {
    current.ends.add(fn);
  }

  // A promise tied to the current scene. `setup(resolve, reject)` starts the
  // work and returns an undo function; if the scene ends first, undo runs
  // and the promise rejects with SceneEnded.
  function scoped(setup, sc) {
    const scene = sc || current;
    return new Promise((resolve, reject) => {
      if (!scene.alive) {
        reject(new SceneEnded());
        return;
      }
      let undo = null;
      const end = () => {
        if (undo) {
          undo();
        }
        reject(new SceneEnded());
      };
      scene.ends.add(end);
      const settle = (fn) => {
        return (value) => {
          scene.ends.delete(end);
          fn(value);
        };
      };
      undo = setup(settle(resolve), settle(reject));
    });
  }

  function wait(ms, sc) {
    return scoped((resolve) => {
      const t = setTimeout(resolve, ms);
      return () => {
        clearTimeout(t);
      };
    }, sc);
  }

  // Scripts that were cut off by a scene change are not errors.
  window.addEventListener("unhandledrejection", (ev) => {
    if (ended(ev.reason)) {
      ev.preventDefault();
    }
  });

  function setScene(bg, cls) {
    const old = current;
    current = newScene();
    old.alive = false;
    old.ends.forEach((fn) => {
      fn();
    });
    if (AA.world) {
      AA.world.stop();
    }
    AA.leaveBlock = null;
    // The old scene's panel goes without running its close handler, which
    // would act on the old scene (redraw its buttons, reopen a menu).
    onModalClose = null;
    stage().querySelector(".bg").style.backgroundImage = bg ? `url(img/analog/${bg})` : "none";
    stage().className = cls || "";
    stage().querySelector(".actors").innerHTML = "";
    stage().querySelector(".layer").innerHTML = "";
    closeModal();
    hideDialogue();
    meter(null);
  }

  // Sprites are anchored at their feet: (x, y) is in percent of the stage.
  function actor(src, opts) {
    const el = document.createElement("img");
    el.className = "actor " + (opts.cls || "");
    el.src = "img/analog/" + src;
    el.alt = opts.alt || "";
    if (eightWay.includes(src.replace(/^people\//, "").replace(/\.png$/, ""))) {
      el.dataset.eight = "1";
    }
    el.style.left = opts.x + "%";
    el.style.top = opts.y + "%";
    el.style.height = (opts.h || 17) + "%";
    el.style.zIndex = Math.round(opts.y);
    if (opts.flip) {
      el.classList.add("flip");
    }
    stage().querySelector(".actors").appendChild(el);
    return el;
  }

  // A piece of the background cut out to sit in front of people: a chair
  // back or a table top. `box` is [left, top, width, height] in stage
  // percent and `z` the depth it is drawn at, like an actor's feet.
  function front(src, box, z) {
    const el = document.createElement("img");
    el.className = "front";
    el.src = "img/analog/" + src;
    el.alt = "";
    el.style.left = box[0] + "%";
    el.style.top = box[1] + "%";
    el.style.width = box[2] + "%";
    el.style.height = box[3] + "%";
    el.style.zIndex = z;
    stage().querySelector(".actors").appendChild(el);
    return el;
  }

  // Walk cycles live in img/analog/walk/ and are built from each still
  // sprite, so clothes and hats never change mid-stride. Each cycle is two
  // steps: `-h1`/`-f1` lift the left foot, `-h3`/`-f3` the right, passing
  // through the still in between. `-b` faces away and `-bh1`/`-b1`/`-bh3`/
  // `-b3` are the same steps seen from behind.
  const loaded = new Set();

  // The player outfits with eight-direction walk art (from the
  // walkingmodels sheets). Frames are `<id>-<dir>-1` stride, `-2` passing
  // (also the standing pose for that heading), `-3` the other stride, and
  // `<id>-s-0` standing facing the viewer. Everyone else uses the older
  // front/back cycles above. Every customer (c1-c16) comes from a
  // walking/sitting sheet (tools/customercut.py, customerbuild.py).
  const eightWay = [
    "f-casual", "f-chef", "f-suit", "m-casual", "m-chef", "m-suit",
    "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8",
    "c9", "c10", "c11", "c12", "c13", "c14", "c15", "c16",
    // Hired staff in uniform (tools/staffcut.py, staffbuild.py). They also
    // have `-act-<dir>` frames for working, and `-act-i` facing the viewer.
    "c1-staff", "c2-staff", "c3-staff", "c4-staff", "c5-staff", "c8-staff",
    "c10-staff", "c14-staff", "c15-staff",
    // The AI café robots roll on wheels: one pose per heading, with frames
    // 1 and 3 riding a little higher (tools/botcut.py, botbuild.py).
    "bot-cashier", "bot-chef", "bot-host", "bot-waiter"
  ];
  const compass = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];

  function preload(list) {
    list.forEach((src) => {
      if (!loaded.has(src)) {
        loaded.add(src);
        new Image().src = src;
      }
    });
  }

  function directional(id) {
    const w = `img/analog/walk/${id}`;
    const g = { dirs: {}, still: `${w}-s-0.png` };
    compass.forEach((d) => {
      const f = (n) => {
        return `${w}-${d}-${n}.png`;
      };
      g.dirs[d] = { cycle: [f(1), f(2), f(3), f(2)], stand: d === "s" ? g.still : f(2) };
      preload(g.dirs[d].cycle);
    });
    preload([g.still]);
    return g;
  }

  function gait(id, still) {
    if (eightWay.includes(id)) {
      return directional(id);
    }
    const w = `img/analog/walk/${id}`;
    const b = `${w}-b.png`;
    const g = {
      back: [
        `${w}-bh1.png`, `${w}-b1.png`, `${w}-bh1.png`, b,
        `${w}-bh3.png`, `${w}-b3.png`, `${w}-bh3.png`, b
      ],
      backStill: b,
      front: [
        `${w}-h1.png`, `${w}-f1.png`, `${w}-h1.png`, still,
        `${w}-h3.png`, `${w}-f3.png`, `${w}-h3.png`, still
      ],
      still
    };
    // Fetch every frame up front so the first steps do not flicker.
    g.front.concat(g.back).forEach((src) => {
      if (!loaded.has(src)) {
        loaded.add(src);
        new Image().src = src;
      }
    });
    return g;
  }

  // Aspect of the stage (height over width), for screen-space directions.
  const stageAspect = 768 / 1376;
  // Turning away needs a clear upward heading and turning back needs a
  // clear sideways or downward one, so near-diagonal moves and wall slides
  // do not flick between front and back.
  const awayFrom = 0.45;
  const backFrom = 0.2;
  // Eight frames per two-step cycle: about three steps a second.
  const stepMs = 85;

  // A turn must hold this long before the sprite follows it, so a slide
  // along a wall that alternates with the blocked diagonal does not flicker.
  const turnMs = 120;

  // The compass heading for a screen-space vector, eight sectors wide.
  function headingFor(dx, dy) {
    const turn = Math.atan2(dy, dx) / (Math.PI / 4);
    return compass[(Math.round(turn) + 8) % 8];
  }

  function facingFor(el, dx, dy) {
    const up = -dy / Math.hypot(dx, dy);
    const back = el.dataset.facing === "back";
    if (!back && up > awayFrom) {
      return "back";
    }
    if (back && up < backFrom) {
      return "front";
    }
    return el.dataset.facing || "front";
  }

  // Turns a walker towards (dx, dy), measured in screen space. With `now`
  // (the free-walking player) the turn waits out `turnMs`; without it
  // (scripted walks) it is immediate.
  function face(el, dx, dy, now) {
    const len = Math.hypot(dx, dy);
    if (!len) {
      return;
    }
    const eight = el.dataset.eight === "1";
    const want = eight ? headingFor(dx, dy) : facingFor(el, dx, dy);
    if (eight) {
      el.dataset.facing = el.dataset.facing || "s";
    }
    if (now === undefined || want === el.dataset.facing) {
      el.dataset.facing = want;
      delete el.dataset.turnAt;
    } else if (el.dataset.turnTo !== want || !el.dataset.turnAt) {
      el.dataset.turnTo = want;
      el.dataset.turnAt = String(now);
    } else if (now - Number(el.dataset.turnAt) >= turnMs) {
      el.dataset.facing = want;
      delete el.dataset.turnAt;
    }
    // A slight lean into sideways travel (the eight-way art turns instead).
    el.style.setProperty("--lean", eight ? "0deg" : ((dx / len) * 6).toFixed(1) + "deg");
    el.classList.remove("flip");
  }

  // The way to look along (dx, dy), in screen space, decided at once with
  // no hysteresis: a compass point for eight-way art, otherwise "front" or
  // "back". Null when there is no direction to look in.
  function facingToward(dx, dy, eight) {
    const len = Math.hypot(dx, dy);
    if (!len) {
      return null;
    }
    if (eight) {
      return headingFor(dx, dy);
    }
    return -dy / len > awayFrom ? "back" : "front";
  }

  // Turns a walker to look along (dx, dy) straight away and shows its
  // standing frame that way. Any turn the walking hold was waiting out is
  // dropped, so it cannot swing them back afterwards.
  function faceNow(el, g, dx, dy) {
    const want = facingToward(dx, dy, el.dataset.eight === "1");
    if (!want) {
      return;
    }
    el.dataset.facing = want;
    delete el.dataset.turnAt;
    delete el.dataset.turnTo;
    el.classList.remove("flip");
    el.style.setProperty("--lean", "0deg");
    if (g) {
      stride(el, g, false, 0);
    }
  }

  // Shows the frame for time `now` while moving, or the still when not.
  function stride(el, g, moving, now) {
    if (g.dirs) {
      const d = g.dirs[el.dataset.facing] || g.dirs.s;
      const step = Math.floor(now / (stepMs * 1.5)) % d.cycle.length;
      const pick = moving ? d.cycle[step] : d.stand;
      if (el.getAttribute("src") !== pick) {
        el.setAttribute("src", pick);
      }
      el.style.setProperty("--lean", "0deg");
      return;
    }
    const back = el.dataset.facing === "back";
    let src = back ? g.backStill : g.still;
    if (moving) {
      const list = back ? g.back : g.front;
      src = list[Math.floor(now / stepMs) % list.length];
    } else {
      el.style.setProperty("--lean", "0deg");
    }
    if (el.getAttribute("src") !== src) {
      el.setAttribute("src", src);
    }
  }

  // Walk a sprite to (x, y). With a gait it faces the way it goes and
  // steps; without one it just glides. Rejects with SceneEnded if the
  // scene ends on the way.
  async function move(el, x, y, ms, g) {
    const sc = current;
    const dur = ms || 900;
    const fx = parseFloat(el.style.left);
    const fy = parseFloat(el.style.top);
    el.style.transition = `left ${dur}ms linear, top ${dur}ms linear`;
    el.classList.add("walking");
    let tick = null;
    if (g) {
      el.classList.add("gait");
      face(el, x - fx, (y - fy) * stageAspect);
      const t0 = performance.now();
      stride(el, g, true, 0);
      tick = setInterval(() => {
        stride(el, g, true, performance.now() - t0);
      }, stepMs / 2);
    } else {
      el.classList.toggle("flip", x < fx - 0.5);
    }
    el.style.left = x + "%";
    el.style.top = y + "%";
    el.style.zIndex = Math.round(y);
    try {
      await wait(dur, sc);
    } finally {
      clearInterval(tick);
    }
    if (g) {
      stride(el, g, false, 0);
    }
    el.classList.remove("walking");
  }

  function prop(html, cls, pos) {
    const el = document.createElement("div");
    el.className = "prop " + (cls || "");
    el.innerHTML = html;
    Object.assign(el.style, pos || {});
    stage().querySelector(".layer").appendChild(el);
    return el;
  }

  // Dialogue box --------------------------------------------------------

  const box = () => {
    return stage().querySelector(".dialogue");
  };

  function showBox(who, face) {
    const b = box();
    b.hidden = false;
    b.querySelector(".who").textContent = who || "";
    b.querySelector(".who").hidden = !who;
    const img = b.querySelector(".face");
    img.hidden = !face;
    if (face) {
      img.src = "img/analog/" + face;
    }
    b.querySelector(".choices").innerHTML = "";
    return b;
  }

  function hideDialogue() {
    box().hidden = true;
  }

  // A panel pinned to the top right of the dialogue box (a worker's
  // loyalty meter), kept through every line and choice until cleared with
  // null.
  function meter(html) {
    let el = box().querySelector(".meter");
    if (html === null || html === undefined) {
      if (el) {
        el.remove();
      }
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.className = "meter";
      box().appendChild(el);
    }
    el.innerHTML = html;
  }

  // Types one line out. A click finishes the line, the next click moves on.
  function typeLine(line) {
    return scoped((resolve) => {
      const b = showBox(line.who, line.face);
      const text = b.querySelector(".text");
      const more = b.querySelector(".more");
      more.hidden = true;
      let n = 0;
      let done = false;
      const timer = setInterval(() => {
        n += 2;
        text.textContent = line.text.slice(0, n);
        if (n >= line.text.length) {
          finish();
        }
      }, 22);
      function finish() {
        clearInterval(timer);
        text.textContent = line.text;
        done = true;
        more.hidden = false;
      }
      function advance(ev) {
        if (ev.type === "keydown" && ![" ", "Enter"].includes(ev.key)) {
          return;
        }
        // Enter on a maths answer mustn't also move the talk along.
        if (AA.math && AA.math.asking()) {
          return;
        }
        ev.preventDefault();
        if (!done) {
          finish();
          return;
        }
        detach();
        resolve();
      }
      function detach() {
        clearInterval(timer);
        b.removeEventListener("click", advance);
        document.removeEventListener("keydown", advance);
      }
      b.addEventListener("click", advance);
      document.addEventListener("keydown", advance);
      return detach;
    });
  }

  async function say(lines) {
    for (const line of lines) {
      // Lines must play one after another.
      // eslint-disable-next-line no-await-in-loop
      await typeLine(line);
    }
    if (!stage().classList.contains("pinned")) {
      hideDialogue();
    }
  }

  // Shows a prompt in the dialogue box with buttons; resolves the value.
  function choose(prompt, options, who, face) {
    return scoped((resolve) => {
      const b = showBox(who, face);
      b.querySelector(".text").textContent = prompt;
      b.querySelector(".more").hidden = true;
      const wrap = b.querySelector(".choices");
      options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.textContent = opt.label;
        btn.disabled = Boolean(opt.disabled);
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          wrap.innerHTML = "";
          if (!stage().classList.contains("pinned")) {
            hideDialogue();
          }
          resolve(opt.value);
        });
        wrap.appendChild(btn);
      });
      return () => {
        wrap.innerHTML = "";
      };
    });
  }

  // Modal panel ----------------------------------------------------------

  let onModalClose = null;

  function modal(title, html, opts) {
    const o = opts || {};
    const m = stage().querySelector(".modal");
    m.hidden = false;
    m.className = "modal" + (o.wide ? " wide" : "");
    const x = o.locked ? "" : "<button type=\"button\" class=\"x\" aria-label=\"Close\">✕</button>";
    m.innerHTML = `<div class="aa-panel"><h2>${esc(title)}</h2>${x}<div class="body">${html}</div></div>`;
    onModalClose = o.onClose || null;
    const close = m.querySelector(".x");
    if (close) {
      close.addEventListener("click", () => {
        closeModal();
      });
    }
    return m.querySelector(".body");
  }

  // Closes the panel and runs its close handler, unless `quiet`.
  function closeModal(quiet) {
    const m = stage().querySelector(".modal");
    if (m.hidden) {
      return;
    }
    m.hidden = true;
    m.innerHTML = "";
    const cb = onModalClose;
    onModalClose = null;
    if (cb && !quiet) {
      cb();
    }
  }

  let toastTimer = null;

  function toast(msg) {
    const t = stage().querySelector(".toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.hidden = true;
    }, 2600);
  }

  // Top bar --------------------------------------------------------------

  function hud() {
    const s = AA.state;
    const bar = $("#hud");
    bar.hidden = !s || !s.introDone;
    if (!s) {
      return;
    }
    const ahead = s.rep > s.rivalRep;
    bar.querySelector(".stats").innerHTML =
      `<span>Day ${s.day}</span><span>$${s.money}</span>` +
      (s.loan > 0 ? `<span class="owed">Loan $${s.loan}</span>` : "<span class=\"good\">Loan paid</span>") +
      `<span class="${ahead ? "good" : ""}">★ ${s.rep} you · ${s.rivalRep} ${esc(AA.data.rival.name)}</span>`;
  }

  AA.ui = {
    actor, choose, closeModal, ended, esc, face, faceNow, facingToward, front, gait, here, hideDialogue,
    hud, meter, modal, move, onSceneEnd, prop, say, scoped, setScene, stride, toast, wait
  };
})();
