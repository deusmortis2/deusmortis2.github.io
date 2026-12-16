// Lab: a museum audio guide, practising Analog Appétit's scene lifetime:
// promises tied to the room they started in, which reject (and undo their
// timers) when the visitor walks into another room.
import { expect, fn } from "./checks.js";

// Settles a promise into { ok, value } or { ok: false, error }, so a test
// can look at a rejection without an unhandled error.
function outcome(promise) {
  return Promise.resolve(promise).then(
    (value) => ({ ok: true, value }),
    (error) => ({ error, ok: false }),
  );
}

function caption(t) {
  return t.$("#caption")?.textContent.trim() ?? "";
}

export default {
  firstTab: "js",
  intro: `
    <p>A museum's audio guide reads out a caption for each exhibit, waits
    a while, then moves on. If the visitor walks into another room halfway
    through, the old room's tour must <strong>stop dead</strong>: no more
    captions from the Egypt room while you're standing among the
    dinosaurs.</p>
    <p>Analog Appétit solves exactly this for its scenes. Every wait
    belongs to the scene it started in, and when the scene ends, whatever
    is still waiting <strong>rejects</strong> with a special error and
    cleans up its timer. Build the same thing for rooms. Write each
    function as a top-level <strong>function declaration</strong>, and use
    the <code>#caption</code> paragraph that's already in the HTML.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Audio Guide</h1>
<p id="caption"></p>
`,
    js: `class RoomLeft extends Error {
  constructor() {
    super("You left the room.");
    this.roomLeft = true;
  }
}

function newRoom() {
  return { alive: true, ends: new Set() };
}

let current = newRoom();

function left(err) {
  return Boolean(err && err.roomLeft);
}

function enterRoom() {
  const old = current;
  current = newRoom();
  old.alive = false;
  old.ends.forEach((fn) => {
    fn();
  });
}

function scoped(setup) {
  const room = current;
  return new Promise((resolve, reject) => {
    if (!room.alive) {
      reject(new RoomLeft());
      return;
    }
    let undo = null;
    const end = () => {
      if (undo) undo();
      reject(new RoomLeft());
    };
    room.ends.add(end);
    const settle = (fn) => (value) => {
      room.ends.delete(end);
      fn(value);
    };
    undo = setup(settle(resolve), settle(reject));
  });
}

function wait(ms) {
  return scoped((resolve) => {
    const timer = setTimeout(resolve, ms);
    return () => {
      clearTimeout(timer);
    };
  });
}

async function playTour(stops) {
  const box = document.getElementById("caption");
  for (const stop of stops) {
    box.textContent = stop.text;
    await wait(stop.ms);
  }
  box.textContent = "Tour finished.";
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Audio Guide</h1>
<p id="caption"></p>
`,
    js: `// The error a room's promises reject with once the visitor leaves.
class RoomLeft extends Error {
  constructor() {
    super("You left the room.");
    this.roomLeft = true;
  }
}

function newRoom() {
  return { alive: true, ends: new Set() };
}

let current = newRoom();

function left(err) {
}

function enterRoom() {
}

function scoped(setup) {
}

function wait(ms) {
}

async function playTour(stops) {
}
`,
  },
  stories: [
    "<code>left(err)</code> is <code>true</code> for an error with <code>roomLeft</code> set (a <code>RoomLeft</code>), and <code>false</code> for anything else, <code>undefined</code> included.",
    "<code>enterRoom()</code> makes a fresh room the <code>current</code> one, marks the old room as no longer <code>alive</code>, and runs every function in the old room's <code>ends</code> set.",
    "<code>scoped(setup)</code> returns a promise tied to the current room. It calls <code>setup(resolve, reject)</code>, which starts some work and returns an <strong>undo</strong> function. If the room ends first, undo runs and the promise rejects with a <code>RoomLeft</code>. Once the promise has resolved or rejected by itself, a later <code>enterRoom()</code> must not run its undo.",
    "<code>wait(ms)</code> uses <code>scoped</code> to resolve after <code>ms</code> milliseconds; its undo clears the timeout.",
    "<code>playTour(stops)</code> shows each stop's <code>text</code> in <code>#caption</code>, waits that stop's <code>ms</code>, and after the last one shows <code>Tour finished.</code>. If the visitor changes room, the returned promise rejects with a <code>RoomLeft</code> and the caption stops changing.",
  ],
  tests: [
    {
      run: (t) => {
        const left = fn(t, "left");
        // A top-level class isn't a property of window, so make one there.
        let roomLeft = null;
        try {
          roomLeft = t.win.eval("new RoomLeft()");
        } catch {
          expect(false, "Keep the RoomLeft class from the starter code.");
        }
        expect(left(roomLeft) === true, "left(new RoomLeft()) should be true.");
        expect(left(new Error("oops")) === false, "An ordinary error isn't a RoomLeft: false.");
        expect(left(undefined) === false, "left(undefined) should be false, not throw.");
      },
      text: "<code>left</code> spots a <code>RoomLeft</code> error.",
    },
    {
      run: async (t) => {
        const wait = fn(t, "wait");
        const started = performance.now();
        const result = await outcome(wait(60));
        expect(result.ok, "wait(60) should resolve in a room nobody leaves.");
        expect(performance.now() - started >= 50, "wait(60) resolved too early.");
      },
      text: "<code>wait(ms)</code> resolves after <code>ms</code>.",
    },
    {
      run: async (t) => {
        const wait = fn(t, "wait");
        const enterRoom = fn(t, "enterRoom");
        const left = fn(t, "left");
        const pending = outcome(wait(5000));
        enterRoom();
        const result = await pending;
        expect(!result.ok, "Leaving the room should reject the wait.");
        expect(left(result.error), "The wait should reject with a RoomLeft error.");
      },
      text: "Changing room rejects a pending <code>wait</code> with a <code>RoomLeft</code>.",
    },
    {
      run: async (t) => {
        const scoped = fn(t, "scoped");
        const enterRoom = fn(t, "enterRoom");
        let undone = 0;
        const pending = outcome(scoped(() => () => {
          undone += 1;
        }));
        enterRoom();
        await pending;
        expect(undone === 1, "Leaving the room should call the undo function setup returned, once.");
      },
      text: "Leaving the room runs the pending promise's undo.",
    },
    {
      run: async (t) => {
        const scoped = fn(t, "scoped");
        const enterRoom = fn(t, "enterRoom");
        let undone = 0;
        const result = await outcome(scoped((resolve) => {
          setTimeout(() => resolve("done"), 10);
          return () => {
            undone += 1;
          };
        }));
        enterRoom();
        expect(result.ok && result.value === "done", "The promise should resolve with what was passed to resolve.");
        expect(undone === 0, "A promise that already finished mustn't be undone when the room changes later.");
      },
      text: "A promise that already settled is forgotten by its room.",
    },
    {
      run: async (t) => {
        const playTour = fn(t, "playTour");
        expect(t.$("#caption"), "Keep the <p id=\"caption\"> in the HTML.");
        const result = outcome(playTour([
          { ms: 40, text: "The Rosetta Stone" },
          { ms: 40, text: "A sleeping cat, 3,000 years old" },
        ]));
        expect(caption(t) === "The Rosetta Stone", "The first stop's text should show straight away.");
        await t.wait(60);
        expect(caption(t) === "A sleeping cat, 3,000 years old", "After the first wait, the second stop shows.");
        const done = await result;
        expect(done.ok && caption(t) === "Tour finished.", "After the last stop, the caption says \"Tour finished.\"");
      },
      text: "<code>playTour</code> shows every stop in turn, then <code>Tour finished.</code>",
    },
    {
      run: async (t) => {
        const playTour = fn(t, "playTour");
        const enterRoom = fn(t, "enterRoom");
        const left = fn(t, "left");
        const result = outcome(playTour([
          { ms: 40, text: "The Rosetta Stone" },
          { ms: 40, text: "A sleeping cat, 3,000 years old" },
        ]));
        await t.wait(10);
        enterRoom();
        const done = await result;
        await t.wait(80);
        expect(!done.ok && left(done.error), "Leaving mid-tour should reject playTour's promise with a RoomLeft.");
        expect(caption(t) === "The Rosetta Stone", "After leaving, the old room's tour mustn't change the caption again.");
      },
      text: "Walking out mid-tour stops it where it stood.",
    },
  ],
  title: "Audio Guide",
};
