// Runs a lab's tests against some code, away from any page wiring, so the
// lab page and the check page share it. Each test loads the code into a
// fresh hidden iframe, so one test's clicks never leak into the next.
//
// The code never touches this site's real storage. Every frame gets
// in-memory stand-ins for localStorage and sessionStorage, so a student's
// localStorage.clear() can't wipe their tutorial progress or saved labs.

const testTimeout = 4000;

// A Storage look-alike over a plain object. It's also turned into source
// text and run inside each frame, so it must not use anything from this
// module's scope.
function makeStorage(data) {
  const has = (key) => Object.prototype.hasOwnProperty.call(data, key);
  const methods = {
    clear() {
      Object.keys(data).forEach((key) => {
        delete data[key];
      });
    },
    getItem(key) {
      return has(String(key)) ? data[String(key)] : null;
    },
    key(index) {
      return Object.keys(data)[index] ?? null;
    },
    get length() {
      return Object.keys(data).length;
    },
    removeItem(key) {
      delete data[String(key)];
    },
    setItem(key, value) {
      data[String(key)] = String(value);
    },
  };
  // The proxy lets saved keys show up as properties too, so code like
  // Object.keys(localStorage) works as it would with the real thing.
  return new Proxy(methods, {
    deleteProperty(target, key) {
      delete data[key];
      return true;
    },
    get(target, key) {
      if (key in target) return Reflect.get(target, key);
      return typeof key === "string" && has(key) ? data[key] : undefined;
    },
    getOwnPropertyDescriptor(target, key) {
      if (!has(key)) return undefined;
      return {
        configurable: true,
        enumerable: true,
        value: data[key],
        writable: true,
      };
    },
    has(target, key) {
      return key in target || has(key);
    },
    ownKeys() {
      return Object.keys(data);
    },
    set(target, key, value) {
      data[String(key)] = String(value);
      return true;
    },
  });
}

// Empty storage for one run. Reloads in the same test share it, so tests
// can check what a page remembers.
export function newStores() {
  return { local: {}, session: {} };
}

// Runs first in every frame: it swaps in the frame's in-memory storage
// (handed over as frameElement.labStores) before the lab's code can run.
const storageSetup = `(() => {
  const makeStorage = ${makeStorage};
  const stores = window.frameElement?.labStores ??
    { local: {}, session: {} };
  [["localStorage", stores.local], ["sessionStorage", stores.session]]
    .forEach(([name, data]) => {
      const storage = makeStorage(data);
      Object.defineProperty(window, name, {
        configurable: true,
        get: () => storage,
      });
    });
})();`;

// The page the code runs in. The error catcher goes first so it sees
// errors from the lab's own script, syntax errors included.
export function buildDoc({ css, html, js }) {
  const script = js.replace(/<\/script/gi, "<\\/script");
  return [
    "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">",
    "<script>window.__labErrors = [];",
    "addEventListener(\"error\", (e) => { __labErrors.push(e.message); });",
    storageSetup,
    "</script>",
    `<style>${css}</style></head><body>${html}`,
    `<script>${script}\n</script></body></html>`,
  ].join("");
}

// Loads the code into a brand-new hidden iframe and resolves its window.
function loadFrame(code, stores) {
  return new Promise((resolve) => {
    document.querySelector(".test-frame")?.remove();
    const frame = document.createElement("iframe");
    frame.className = "test-frame";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.labStores = stores;
    frame.addEventListener("load", () => resolve(frame.contentWindow), {
      once: true,
    });
    frame.srcdoc = buildDoc(code);
    document.body.append(frame);
  });
}

// What every test receives. reload() starts the page over (for tests of
// what happens on load) and returns a new helper with the same storage.
// storage.local and storage.session are the frame's storage, for tests
// that save something before a reload or check what was saved.
function helper(win, code, stores) {
  const doc = win.document;
  return {
    $: (selector) => doc.querySelector(selector),
    $$: (selector) => [...doc.querySelectorAll(selector)],
    code,
    doc,
    reload: async () => helper(await loadFrame(code, stores), code, stores),
    storage: {
      local: makeStorage(stores.local),
      session: makeStorage(stores.session),
    },
    style: (el) => win.getComputedStyle(el),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    win,
  };
}

function withTimeout(promise) {
  return Promise.race([
    promise,
    new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error("The test timed out.")), testTimeout);
    }),
  ]);
}

// Shown when a test simply returns false instead of explaining itself.
const plainFailure = "Not yet. Have another look at the matching user story.";

async function runOne(test, code) {
  const stores = newStores();
  const win = await loadFrame(code, stores);
  // A reload removes this frame, so keep what it had thrown on load too.
  const onLoad = [...(win.__labErrors ?? [])];
  const errors = () => {
    try {
      return [...(win.__labErrors ?? onLoad)];
    } catch {
      return onLoad;
    }
  };
  try {
    // A test passes unless it throws (expect() does, with a message) or
    // returns false.
    const t = helper(win, code, stores);
    const passed = (await withTimeout(Promise.resolve(test.run(t)))) !== false;
    return { error: passed ? "" : plainFailure, errors: errors(), passed };
  } catch (error) {
    return { error: error.message, errors: errors(), passed: false };
  }
}

// Runs every test in order and returns one result per test:
// { passed, error, errors }, where error is the message for the student
// and errors lists anything the code itself threw.
export async function runLab(lab, code, onResult) {
  const results = [];
  for (const [i, test] of lab.tests.entries()) {
    // Tests run one at a time on purpose: each gets its own fresh page.
    const result = await runOne(test, code);
    results.push(result);
    onResult?.(result, i);
  }
  document.querySelector(".test-frame")?.remove();
  return results;
}
