// Lab: one owner's account with two holiday lets, practising Analog
// Appétit's save views: a Proxy that sends shared keys to the account and
// everything else to one let, cached per account in a WeakMap.
import { expect, fn } from "./checks.js";

// A fresh account for each test.
function newAccount() {
  return {
    barn: { bookings: 2, rating: 4, sheets: "linen" },
    cottage: { bookings: 5, rating: 5, sheets: "cotton" },
    day: 12,
    money: 300,
    owner: "Priya",
  };
}

export default {
  firstTab: "js",
  intro: `
    <p>Priya rents out a cottage and a barn. Her account is one object:
    the money, the day and her name are <strong>shared</strong>, and each
    let keeps its own bookings, rating and so on in its own part.</p>
    <p>The code that takes a booking was written for one let and knows
    nothing about the others. Rather than rewrite it, give it a
    <strong>view</strong>, as Analog Appétit does for its shops: a
    <code>Proxy</code> that looks like a single let, but sends the shared
    keys to the account and everything else to that let. Write each
    function as a top-level <strong>function declaration</strong>.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Holiday Lets</h1>
`,
    js: `const shared = new Set(["barn", "cottage", "day", "money", "owner"]);
const isView = Symbol("view");
const views = new WeakMap();

function takeBooking(v, nights, rate) {
  v.bookings += 1;
  v.money += nights * rate;
  return v.money;
}

function handlerFor(letKey) {
  const partOf = (account, key) => (shared.has(key) ? account : account[letKey]);
  return {
    get(account, key) {
      if (key === isView) return account;
      if (typeof key === "symbol") return account[key];
      return partOf(account, key)[key];
    },
    has(account, key) {
      if (typeof key === "symbol") return key in account;
      return key in partOf(account, key);
    },
    set(account, key, value) {
      partOf(account, key)[key] = value;
      return true;
    },
  };
}

function viewOf(account, letKey) {
  if (!views.has(account)) views.set(account, {});
  const mine = views.get(account);
  if (!mine[letKey]) mine[letKey] = new Proxy(account, handlerFor(letKey));
  return mine[letKey];
}

function rootOf(thing) {
  return thing && thing[isView] ? thing[isView] : thing;
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Holiday Lets</h1>
<p>Bonus: show each let's bookings and the shared money on the page.</p>
`,
    js: `// Keys that belong to the whole account, not to one let.
const shared = new Set(["barn", "cottage", "day", "money", "owner"]);

// Written for a single let. Don't change it: give it a view instead.
function takeBooking(v, nights, rate) {
  v.bookings += 1;
  v.money += nights * rate;
  return v.money;
}

function viewOf(account, letKey) {
}

function rootOf(thing) {
}
`,
  },
  stories: [
    "<code>viewOf(account, letKey)</code> returns a <code>Proxy</code> over <code>account</code>. Reading a key in <code>shared</code> reads <code>account[key]</code>; reading any other key reads <code>account[letKey][key]</code>.",
    "Writing through the view works the same way: shared keys are written on the account, every other key (even a brand-new one) on the let.",
    "<code>key in view</code> answers for the same place: <code>\"money\" in view</code> looks in the account, <code>\"rating\" in view</code> in the let.",
    "Asking twice for the same let of the same account gives back the <strong>same</strong> view (<code>===</code>). Keep the views in a <code>WeakMap</code> keyed by the account.",
    "<code>rootOf(thing)</code> returns the account behind a view, or <code>thing</code> itself when it isn't a view. (A private <code>Symbol</code> key that only your proxy answers is one way.)",
  ],
  tests: [
    {
      run: (t) => {
        const viewOf = fn(t, "viewOf");
        const account = newAccount();
        const barn = viewOf(account, "barn");
        expect(barn && typeof barn === "object", "viewOf should return an object (a Proxy).");
        expect(barn.bookings === 2 && barn.sheets === "linen", "barn.bookings should read account.barn.bookings.");
        expect(barn.money === 300 && barn.owner === "Priya", "barn.money should read the shared account.money.");
      },
      text: "Reading through a view: shared keys from the account, the rest from the let.",
    },
    {
      run: (t) => {
        const viewOf = fn(t, "viewOf");
        const account = newAccount();
        const cottage = viewOf(account, "cottage");
        cottage.money = 250;
        cottage.rating = 3;
        expect(account.money === 250, "Writing view.money should change account.money.");
        expect(account.cottage.rating === 3, "Writing view.rating should change account.cottage.rating.");
        expect(!("rating" in account) || account.rating === undefined, "rating mustn't be written on the account.");
        cottage.wifi = "fast";
        expect(account.cottage.wifi === "fast" && account.wifi === undefined, "A new key goes on the let, not the account.");
      },
      text: "Writing through a view sends each key to the right place, new keys included.",
    },
    {
      run: (t) => {
        const viewOf = fn(t, "viewOf");
        const barn = viewOf(newAccount(), "barn");
        expect("money" in barn && "owner" in barn, "\"money\" in view should be true.");
        expect("sheets" in barn, "\"sheets\" in view should be true: the barn has sheets.");
        expect(!("pool" in barn), "\"pool\" in view should be false: nobody has one.");
      },
      text: "<code>in</code> looks in the account for shared keys and in the let for the rest.",
    },
    {
      run: (t) => {
        const viewOf = fn(t, "viewOf");
        const account = newAccount();
        const other = newAccount();
        expect(viewOf(account, "barn") === viewOf(account, "barn"), "The same account and let should give the same view.");
        expect(viewOf(account, "barn") !== viewOf(account, "cottage"), "Each let has its own view.");
        expect(viewOf(account, "barn") !== viewOf(other, "barn"), "Each account has its own views.");
      },
      text: "Views are made once and reused, per account and let.",
    },
    {
      run: (t) => {
        const viewOf = fn(t, "viewOf");
        const takeBooking = fn(t, "takeBooking");
        const account = newAccount();
        takeBooking(viewOf(account, "barn"), 3, 40);
        takeBooking(viewOf(account, "cottage"), 2, 60);
        expect(account.barn.bookings === 3, "The barn booking should count on the barn.");
        expect(account.cottage.bookings === 6, "The cottage booking should count on the cottage.");
        expect(account.money === 540, "Both lets earn into the one shared purse: 300 + 120 + 120 = 540.");
      },
      text: "The unchanged <code>takeBooking</code> works for both lets, sharing one purse.",
    },
    {
      run: (t) => {
        const viewOf = fn(t, "viewOf");
        const rootOf = fn(t, "rootOf");
        const account = newAccount();
        expect(rootOf(viewOf(account, "barn")) === account, "rootOf(view) should be the account itself.");
        expect(rootOf(account) === account, "rootOf(account) should give the account back.");
        expect(rootOf(null) === null, "rootOf(null) should give null back.");
      },
      text: "<code>rootOf</code> finds the account behind a view.",
    },
  ],
  title: "Holiday Lets",
};
