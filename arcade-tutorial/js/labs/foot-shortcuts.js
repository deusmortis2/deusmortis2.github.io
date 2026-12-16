// Lab: keyboard shortcuts for a drawing app, practising Homegrown
// Football's remappable controls: actions in groups, bindings as plain
// data, and a remap that swaps keys instead of leaving two actions on one.
import { expect, fn, sameList, text } from "./checks.js";

const defaults = () => ({
  bold: "KeyB",
  brush: "KeyB",
  eraser: "KeyE",
  italic: "KeyI",
  save: "KeyS",
  undo: "KeyZ",
});

const sharedJs = `// Each action belongs to a group: the part of the app it's used in.
const actions = [
  { group: "all", id: "undo", label: "Undo" },
  { group: "all", id: "save", label: "Save" },
  { group: "canvas", id: "brush", label: "Brush" },
  { group: "canvas", id: "eraser", label: "Eraser" },
  { group: "text", id: "bold", label: "Bold" },
  { group: "text", id: "italic", label: "Italic" },
];

// Brush and Bold share B: they're never used in the same place.
const defaultKeys = {
  bold: "KeyB",
  brush: "KeyB",
  eraser: "KeyE",
  italic: "KeyI",
  save: "KeyS",
  undo: "KeyZ",
};
`;

const html = `<h1>Shortcut Settings</h1>
<ul id="list">
  <li data-action="undo">Undo: <kbd class="key"></kbd></li>
  <li data-action="save">Save: <kbd class="key"></kbd></li>
  <li data-action="brush">Brush: <kbd class="key"></kbd></li>
  <li data-action="eraser">Eraser: <kbd class="key"></kbd></li>
  <li data-action="bold">Bold: <kbd class="key"></kbd></li>
  <li data-action="italic">Italic: <kbd class="key"></kbd></li>
</ul>
`;

const css = `kbd {
  display: inline-block;
  min-width: 2em;
  padding: 2px 6px;
  border: 2px solid #333;
  border-radius: 4px;
  text-align: center;
}
`;

export default {
  firstTab: "js",
  intro: `
    <p>A drawing app lets people choose their own keyboard shortcuts. Like
    Homegrown Football's controls, every action belongs to a
    <strong>group</strong>, the part of the app where it's used. Two
    actions in different groups may share a key (Brush and Bold are both
    <kbd>B</kbd>, because you never paint and type at the same moment). But
    two actions in the same group can't, and an <code>"all"</code> action,
    used everywhere, clashes with everything.</p>
    <p>When someone gives an action a key that a clashing action already
    has, the two <strong>swap</strong>, so nothing is left doubled up and
    nothing is left without a key. The bindings object maps action ids to
    <code>KeyboardEvent.code</code> values such as <code>"KeyB"</code>.
    Write each function as a top-level function declaration.</p>`,
  solution: {
    css,
    html,
    js: `${sharedJs}
function groupOf(id) {
  return actions.find((a) => a.id === id).group;
}

function clashes(a, b) {
  const ga = groupOf(a);
  const gb = groupOf(b);
  return ga === "all" || gb === "all" || ga === gb;
}

function remap(bindings, action, code) {
  const set = { ...bindings };
  const old = set[action];
  for (const id of Object.keys(set)) {
    if (id !== action && set[id] === code && clashes(id, action)) set[id] = old;
  }
  set[action] = code;
  return set;
}

function actionsForKey(bindings, code) {
  return Object.keys(bindings).filter((id) => bindings[id] === code);
}

function keyLabel(code) {
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Arrow")) return \`\${code.slice(5)} arrow\`;
  return code;
}

function render(bindings) {
  document.querySelectorAll("[data-action]").forEach((li) => {
    li.querySelector(".key").textContent = keyLabel(bindings[li.dataset.action]);
  });
}

render(defaultKeys);
`,
  },
  starter: {
    css,
    html,
    js: `${sharedJs}
function clashes(a, b) {
}

function remap(bindings, action, code) {
}

function actionsForKey(bindings, code) {
}

function keyLabel(code) {
}

function render(bindings) {
}
`,
  },
  stories: [
    "<code>clashes(a, b)</code> takes two action ids and returns <code>true</code> when either is in the <code>\"all\"</code> group or both are in the same group, and <code>false</code> otherwise.",
    "<code>remap(bindings, action, code)</code> returns a <strong>new</strong> bindings object (the one passed in never changes) where <code>action</code> has <code>code</code>.",
    "If another action that clashes with <code>action</code> already had <code>code</code>, it gets <code>action</code>'s old key: the two swap. An action that doesn't clash keeps its key, even if it's the same one.",
    "<code>actionsForKey(bindings, code)</code> returns an array of every action id bound to <code>code</code>, in the order they appear in the bindings object.",
    "<code>keyLabel(code)</code> turns codes into names people know: <code>\"KeyB\"</code> becomes <code>B</code>, <code>\"Digit5\"</code> becomes <code>5</code>, <code>\"ArrowUp\"</code> becomes <code>Up arrow</code>, and anything else (like <code>\"Space\"</code>) stays as it is.",
    "<code>render(bindings)</code> writes <code>keyLabel</code> of each action's key into the <code>.key</code> inside its <code>[data-action]</code> item. When the page loads, it renders <code>defaultKeys</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const clashes = fn(t, "clashes");
        return clashes("brush", "eraser") === true &&
          clashes("undo", "bold") === true &&
          clashes("italic", "save") === true &&
          clashes("brush", "bold") === false &&
          clashes("eraser", "italic") === false;
      },
      text: "<code>clashes</code>: same group or an <code>\"all\"</code> action clash; different groups don't.",
    },
    {
      run: (t) => {
        const before = defaults();
        const after = fn(t, "remap")(before, "eraser", "KeyX");
        expect(after && after !== before, "remap should return a new object.");
        expect(before.eraser === "KeyE", "remap changed the bindings it was given. Copy them first.");
        return after.eraser === "KeyX" && after.brush === "KeyB" && after.undo === "KeyZ";
      },
      text: "<code>remap</code> to a free key changes just that action, in a new object.",
    },
    {
      run: (t) => {
        const after = fn(t, "remap")(defaults(), "eraser", "KeyB");
        expect(after.eraser === "KeyB", "Eraser should now be on B.");
        expect(after.brush === "KeyE", "Brush clashes with Eraser, so it should swap onto E.");
        expect(after.bold === "KeyB", "Bold doesn't clash with Eraser, so it should keep B.");
      },
      text: "Taking a clashing action's key swaps the two; an action in another group keeps its key.",
    },
    {
      run: (t) => {
        const after = fn(t, "remap")(defaults(), "save", "KeyB");
        return after.save === "KeyB" && after.brush === "KeyS" && after.bold === "KeyS";
      },
      text: "An <code>\"all\"</code> action clashes with everything: giving Save the B key moves both Brush and Bold to S.",
    },
    {
      run: (t) => {
        const actionsForKey = fn(t, "actionsForKey");
        return sameList(actionsForKey(defaults(), "KeyB"), ["bold", "brush"]) &&
          sameList(actionsForKey(defaults(), "KeyQ"), []);
      },
      text: "<code>actionsForKey</code> lists every action on a key, or an empty array.",
    },
    {
      run: (t) => {
        const keyLabel = fn(t, "keyLabel");
        return keyLabel("KeyB") === "B" && keyLabel("Digit5") === "5" &&
          keyLabel("ArrowUp") === "Up arrow" && keyLabel("Space") === "Space";
      },
      text: "<code>keyLabel</code> gives friendly names for letters, digits and arrows.",
    },
    {
      run: (t) => {
        const keyOf = (id) => text(t.$(`[data-action="${id}"] .key`));
        expect(keyOf("undo") === "Z" && keyOf("bold") === "B", "When the page loads, the list should show the default keys (Undo: Z, Bold: B).");
        fn(t, "render")({ ...defaults(), italic: "Digit7" });
        return keyOf("italic") === "7";
      },
      text: "The list shows each action's key, and <code>render</code> redraws it.",
    },
  ],
  title: "Shortcut Settings",
};
