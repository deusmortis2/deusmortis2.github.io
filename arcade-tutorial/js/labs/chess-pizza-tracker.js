// Lab: a pizza order tracker that talks to a kitchen by messages,
// practising the chess page's homeBrain: number each request, wrap the
// reply in a promise, match replies by id, and fall back after a timeout.
import { expect, fn } from "./checks.js";

// A pretend kitchen with the same shape as a Web Worker: the page posts
// messages to it, and listens for "message" events that carry { data }.
function fakeKitchen() {
  const listeners = new Set();
  return {
    addEventListener(type, listener) {
      if (type === "message") listeners.add(listener);
    },
    listeners,
    postMessage(data) {
      this.posted.push(data);
    },
    posted: [],
    removeEventListener(type, listener) {
      if (type === "message") listeners.delete(listener);
    },
    reply(data) {
      [...listeners].forEach((listener) => listener({ data }));
    },
  };
}

// Resolves with the promise's value, or "still waiting" if it hasn't
// settled after ms.
function settled(t, promise, ms) {
  return Promise.race([promise, t.wait(ms).then(() => "still waiting")]);
}

export default {
  firstTab: "js",
  intro: `
    <p>A pizza shop's tablet sends each order to the kitchen screen and
    shows when it'll be ready. The kitchen screen is a separate program, so
    the tablet can't just call a function on it. It works like a
    <strong>Web Worker</strong>: you send it a message with
    <code>kitchen.postMessage(data)</code>, and later it answers with a
    <code>"message"</code> event whose <code>data</code> is the reply.</p>
    <p>The kitchen answers <code>{ id, eta }</code> (minutes until ready).
    Answers can arrive in any order, and on a busy night not at all. Build
    the tracker the way the chess page asks its engine for a move: number
    every request, wait for the reply with the right number, and give up
    with a fallback if it takes too long. The tests hand you a pretend
    kitchen. Write <code>makeTracker</code> as a top-level
    <strong>function declaration</strong>.</p>`,
  solution: {
    css: "",
    html: `<h1>Pizza Order Tracker</h1>
`,
    js: `function makeTracker(kitchen, waitMs) {
  let nextId = 1;
  return {
    ask(order) {
      const id = nextId;
      nextId += 1;
      return new Promise((resolve) => {
        const finish = (answer) => {
          clearTimeout(timer);
          kitchen.removeEventListener("message", onMessage);
          resolve(answer);
        };
        const onMessage = ({ data }) => {
          if (data.id !== id) return;
          finish({ eta: data.eta, id, late: false });
        };
        const timer = setTimeout(() => {
          finish({ eta: 30, id, late: true });
        }, waitMs);
        kitchen.addEventListener("message", onMessage);
        kitchen.postMessage({ id, order });
      });
    },
  };
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Pizza Order Tracker</h1>
<p>Bonus: a button per pizza that shows "Ready in ... minutes".</p>
`,
    js: `// kitchen has postMessage(data), addEventListener("message", fn)
// and removeEventListener("message", fn), like a Web Worker.
function makeTracker(kitchen, waitMs) {
  return {
    ask(order) {
    },
  };
}
`,
  },
  stories: [
    "<code>makeTracker(kitchen, waitMs)</code> returns an object with an <code>ask(order)</code> method. Each tracker numbers its requests 1, 2, 3 and so on.",
    "<code>ask(order)</code> posts <code>{ id, order }</code> to the kitchen and returns a promise.",
    "When a message arrives whose <code>data.id</code> is this request's id, the promise resolves with <code>{ id, eta: data.eta, late: false }</code>. Messages for other ids are ignored.",
    "If no answer has come after <code>waitMs</code> milliseconds, the promise resolves with the shop's usual guess instead: <code>{ id, eta: 30, late: true }</code>.",
    "Either way, once a request is settled it removes its message listener and cancels its timer, so a reply that turns up too late changes nothing.",
  ],
  tests: [
    {
      run: (t) => {
        const kitchen = fakeKitchen();
        const tracker = fn(t, "makeTracker")(kitchen, 200);
        expect(typeof tracker?.ask === "function", "makeTracker should return an object with an ask() method.");
        const first = tracker.ask("margherita");
        tracker.ask("four cheese");
        expect(first instanceof t.win.Promise || typeof first?.then === "function", "ask() should return a promise.");
        const [a, b] = kitchen.posted;
        expect(
          a?.id === 1 && a?.order === "margherita" && b?.id === 2 && b?.order === "four cheese",
          `The kitchen should receive { id: 1, order: "margherita" } then { id: 2, order: "four cheese" }. Got ${JSON.stringify(kitchen.posted)}.`,
        );
      },
      text: "<code>ask</code> posts <code>{ id, order }</code> with ids 1, 2, ... and returns a promise.",
    },
    {
      run: async (t) => {
        const kitchen = fakeKitchen();
        const tracker = fn(t, "makeTracker")(kitchen, 500);
        const promise = tracker.ask("pepperoni");
        kitchen.reply({ eta: 12, id: 1 });
        const answer = await settled(t, promise, 200);
        expect(answer !== "still waiting", "The promise should resolve as soon as the kitchen answers.");
        expect(
          answer.id === 1 && answer.eta === 12 && answer.late === false,
          `Expected { id: 1, eta: 12, late: false }, got ${JSON.stringify(answer)}.`,
        );
      },
      text: "A reply with the right id resolves the promise straight away.",
    },
    {
      run: async (t) => {
        const kitchen = fakeKitchen();
        const tracker = fn(t, "makeTracker")(kitchen, 500);
        const one = tracker.ask("hawaiian");
        const two = tracker.ask("veggie");
        kitchen.reply({ eta: 9, id: 2 });
        const early = await settled(t, one, 50);
        expect(early === "still waiting", "Order 1 shouldn't resolve from order 2's reply.");
        kitchen.reply({ eta: 15, id: 1 });
        const [a, b] = await Promise.all([one, two]);
        expect(
          a.eta === 15 && b.eta === 9,
          `Order 1 should be 15 minutes and order 2 should be 9. Got ${a.eta} and ${b.eta}.`,
        );
      },
      text: "Replies are matched by id, even when they come back in a different order.",
    },
    {
      run: async (t) => {
        const kitchen = fakeKitchen();
        const tracker = fn(t, "makeTracker")(kitchen, 60);
        const promise = tracker.ask("calzone");
        const early = await settled(t, promise, 20);
        expect(early === "still waiting", "The tracker shouldn't give up before waitMs.");
        const answer = await settled(t, promise, 300);
        expect(
          answer?.id === 1 && answer.eta === 30 && answer.late === true,
          `After waitMs with no reply, expected { id: 1, eta: 30, late: true }, got ${JSON.stringify(answer)}.`,
        );
      },
      text: "With no reply, it falls back to 30 minutes after <code>waitMs</code>.",
    },
    {
      run: async (t) => {
        const kitchen = fakeKitchen();
        const tracker = fn(t, "makeTracker")(kitchen, 40);
        const quick = tracker.ask("marinara");
        kitchen.reply({ eta: 7, id: 1 });
        await quick;
        const slow = tracker.ask("diavola");
        await settled(t, slow, 300);
        expect(
          kitchen.listeners.size === 0,
          `Once both orders were settled, no message listeners should be left on the kitchen, but ${kitchen.listeners.size} were.`,
        );
        kitchen.reply({ eta: 99, id: 2 });
        const answer = await slow;
        expect(answer.late === true && answer.eta === 30, "A reply after the timeout shouldn't change the answer.");
      },
      text: "Settled requests remove their listener, and late replies change nothing.",
    },
    {
      run: async (t) => {
        const kitchen = fakeKitchen();
        const tracker = fn(t, "makeTracker")(kitchen, 60);
        const promise = tracker.ask("funghi");
        kitchen.reply({ eta: 5, id: 1 });
        const first = await promise;
        await t.wait(150);
        expect(
          first.eta === 5 && first.late === false && kitchen.listeners.size === 0,
          "The answered order should stay answered and leave no listener behind.",
        );
        const second = tracker.ask("quattro stagioni");
        expect(kitchen.posted[1]?.id === 2, "The next order from the same tracker should have id 2.");
        kitchen.reply({ eta: 11, id: 2 });
        const answer = await settled(t, second, 200);
        expect(answer?.eta === 11 && answer.late === false, `Expected the second order to be ready in 11 minutes, got ${JSON.stringify(answer)}.`);
      },
      text: "A tracker keeps counting ids across orders.",
    },
  ],
  title: "Pizza Order Tracker",
};
