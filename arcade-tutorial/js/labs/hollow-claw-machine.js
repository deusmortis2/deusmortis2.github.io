// Lab: a claw machine's controls, practising Hollowcrown's input layer:
// keys and gamepad buttons turned into named actions, merged once a frame,
// and "pressed" worked out by comparing this frame with the last.
import { expect, fn, sameObject } from "./checks.js";

const actions = ["up", "down", "left", "right", "drop", "coin"];

// A gamepad snapshot shaped like the browser's: axes and pressed buttons.
function makePad(axes, pressedButtons = []) {
  const buttons = [];
  for (let i = 0; i < 17; i += 1) {
    buttons.push({ pressed: pressedButtons.includes(i) });
  }
  return { axes, buttons };
}

function allFalse() {
  return Object.fromEntries(actions.map((a) => [a, false]));
}

export default {
  firstTab: "js",
  intro: `
    <p>An amusement arcade is fitting a new claw machine. The cabinet has a
    joystick and two buttons (DROP and COIN), but the engineers want to test
    it with a keyboard and a USB gamepad too. Whatever is plugged in, the
    claw should only ever see six <em>actions</em>: <code>up</code>,
    <code>down</code>, <code>left</code>, <code>right</code>,
    <code>drop</code> and <code>coin</code>.</p>
    <p>That's exactly how Hollowcrown's input works: keys and pad buttons
    are turned into the same action names, merged once a frame, and a
    "press" is an action that is down this frame but wasn't last frame.
    Write each function as a top-level <strong>function
    declaration</strong>. There's no preview: the tests check the
    functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Claw Machine</h1>
`,
    js: `const actions = ["up", "down", "left", "right", "drop", "coin"];

const keymap = {
  ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  Space: "drop", KeyZ: "drop",
  KeyC: "coin",
};

function actionFor(code) {
  return keymap[code] ?? null;
}

function padActions(pad) {
  const out = {};
  actions.forEach((a) => { out[a] = false; });
  if (!pad) return out;
  const b = (i) => Boolean(pad.buttons[i] && pad.buttons[i].pressed);
  const x = pad.axes[0] || 0;
  const y = pad.axes[1] || 0;
  out.up = b(12) || y < -0.5;
  out.down = b(13) || y > 0.5;
  out.left = b(14) || x < -0.5;
  out.right = b(15) || x > 0.5;
  out.drop = b(0);
  out.coin = b(9);
  return out;
}

function newControls() {
  return { down: {}, kb: {}, prev: {} };
}

function keyEvent(controls, code, isDown) {
  const action = actionFor(code);
  if (!action) return false;
  controls.kb[action] = isDown;
  return true;
}

function releaseAll(controls) {
  actions.forEach((a) => { controls.kb[a] = false; });
}

function update(controls, pad) {
  const fromPad = padActions(pad);
  actions.forEach((a) => {
    controls.prev[a] = Boolean(controls.down[a]);
    controls.down[a] = Boolean(controls.kb[a] || fromPad[a]);
  });
}

function held(controls, action) {
  return Boolean(controls.down[action]);
}

function pressed(controls, action) {
  return Boolean(controls.down[action]) && !controls.prev[action];
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Claw Machine</h1>
<p>Bonus: draw the claw on a canvas and move it with your keyboard.</p>
`,
    js: `// Every input ends up as one of these six actions.
const actions = ["up", "down", "left", "right", "drop", "coin"];

function actionFor(code) {
}

function padActions(pad) {
}

function newControls() {
}

function keyEvent(controls, code, isDown) {
}

function releaseAll(controls) {
}

function update(controls, pad) {
}

function held(controls, action) {
}

function pressed(controls, action) {
}
`,
  },
  stories: [
    "<code>actionFor(code)</code> turns a <code>KeyboardEvent.code</code> into an action: <code>ArrowUp</code>/<code>KeyW</code> is <code>\"up\"</code>, <code>ArrowDown</code>/<code>KeyS</code> is <code>\"down\"</code>, <code>ArrowLeft</code>/<code>KeyA</code> is <code>\"left\"</code>, <code>ArrowRight</code>/<code>KeyD</code> is <code>\"right\"</code>, <code>Space</code>/<code>KeyZ</code> is <code>\"drop\"</code> and <code>KeyC</code> is <code>\"coin\"</code>. Any other key gives <code>null</code>.",
    "<code>padActions(pad)</code> reads a gamepad snapshot (<code>{ axes, buttons }</code>, like the browser's) and returns an object with all six actions as <code>true</code> or <code>false</code>. The stick counts once it's pushed <em>past</em> 0.5 (<code>axes[0]</code> is left/right, <code>axes[1]</code> up/down, with negative meaning left or up). D-pad buttons 12, 13, 14 and 15 are up, down, left and right; button 0 is drop and button 9 is coin. A missing pad (<code>null</code>) gives all six as <code>false</code>.",
    "<code>newControls()</code> returns a fresh <code>{ kb: {}, down: {}, prev: {} }</code>. <code>keyEvent(controls, code, isDown)</code> records the key's action in <code>controls.kb</code> and returns <code>true</code>, or returns <code>false</code> (changing nothing) for a key that isn't one of ours, so the page knows whether to call <code>preventDefault()</code>.",
    "<code>releaseAll(controls)</code> sets every action in <code>controls.kb</code> to <code>false</code>, for when the window loses focus and the key-up events will never arrive.",
    "<code>update(controls, pad)</code> runs once a frame. For each action it copies <code>down</code> into <code>prev</code>, then sets <code>down</code> to <code>true</code> if the keyboard <em>or</em> the pad has it.",
    "<code>held(controls, action)</code> is <code>true</code> while the action is down. <code>pressed(controls, action)</code> is <code>true</code> only on the first frame it's down. Both always return a real <code>true</code> or <code>false</code>.",
  ],
  tests: [
    {
      run: (t) => {
        const actionFor = fn(t, "actionFor");
        const pairs = [
          ["ArrowUp", "up"], ["KeyW", "up"], ["ArrowDown", "down"],
          ["KeyS", "down"], ["ArrowLeft", "left"], ["KeyA", "left"],
          ["ArrowRight", "right"], ["KeyD", "right"],
        ];
        const wrong = pairs.find(([code, want]) => actionFor(code) !== want);
        expect(!wrong, wrong ? `actionFor("${wrong[0]}") should be "${wrong[1]}".` : "");
      },
      text: "Arrow keys and WASD map to the four directions.",
    },
    {
      run: (t) => {
        const actionFor = fn(t, "actionFor");
        return actionFor("Space") === "drop" && actionFor("KeyZ") === "drop" &&
          actionFor("KeyC") === "coin" && actionFor("KeyQ") === null &&
          actionFor("Enter") === null;
      },
      text: "Space and Z drop the claw, C adds a coin, and other keys give <code>null</code>.",
    },
    {
      run: (t) => {
        const padActions = fn(t, "padActions");
        const none = padActions(null);
        expect(sameObject(none, allFalse()), "padActions(null) should give all six actions as false.");
        const idle = padActions(makePad([0, 0]));
        expect(sameObject(idle, allFalse()), "A pad at rest should give all six actions as false.");
      },
      text: "No pad, or a pad at rest, gives all six actions as <code>false</code>.",
    },
    {
      run: (t) => {
        const padActions = fn(t, "padActions");
        const leftish = padActions(makePad([-0.8, 0.2]));
        expect(sameObject(leftish, { ...allFalse(), left: true }), "A stick at (-0.8, 0.2) should only be left.");
        const upRight = padActions(makePad([0.9, -0.7]));
        expect(sameObject(upRight, { ...allFalse(), right: true, up: true }), "A stick at (0.9, -0.7) should be up and right.");
        const edge = padActions(makePad([0.5, -0.5]));
        expect(sameObject(edge, allFalse()), "Exactly 0.5 isn't past the dead zone, so it shouldn't count.");
      },
      text: "The stick counts only once it's pushed past 0.5.",
    },
    {
      run: (t) => {
        const padActions = fn(t, "padActions");
        const dpad = padActions(makePad([0, 0], [12, 14]));
        expect(sameObject(dpad, { ...allFalse(), left: true, up: true }), "D-pad buttons 12 and 14 should be up and left.");
        const dpad2 = padActions(makePad([0, 0], [13, 15]));
        expect(sameObject(dpad2, { ...allFalse(), down: true, right: true }), "D-pad buttons 13 and 15 should be down and right.");
        const face = padActions(makePad([0, 0], [0, 9]));
        expect(sameObject(face, { ...allFalse(), coin: true, drop: true }), "Button 0 should be drop and button 9 coin.");
      },
      text: "D-pad buttons 12 to 15 are the directions; button 0 drops and button 9 adds a coin.",
    },
    {
      run: (t) => {
        const newControls = fn(t, "newControls");
        const keyEvent = fn(t, "keyEvent");
        const c = newControls();
        expect(c && c.kb && c.down && c.prev, "newControls() should return { kb: {}, down: {}, prev: {} }.");
        expect(newControls() !== c, "newControls() should make a new object every time.");
        expect(keyEvent(c, "KeyA", true) === true && c.kb.left === true, "keyEvent(c, \"KeyA\", true) should set c.kb.left and return true.");
        expect(keyEvent(c, "KeyA", false) === true && c.kb.left === false, "A key-up should set the action back to false.");
        expect(keyEvent(c, "KeyQ", true) === false && Object.keys(c.kb).length === 1, "An unknown key should return false and change nothing.");
      },
      text: "<code>keyEvent</code> records known keys in <code>kb</code> and reports whether the key was one of ours.",
    },
    {
      run: (t) => {
        const newControls = fn(t, "newControls");
        const keyEvent = fn(t, "keyEvent");
        const releaseAll = fn(t, "releaseAll");
        const c = newControls();
        keyEvent(c, "Space", true);
        keyEvent(c, "ArrowUp", true);
        releaseAll(c);
        return c.kb.drop === false && c.kb.up === false;
      },
      text: "<code>releaseAll</code> lets go of every keyboard action.",
    },
    {
      run: (t) => {
        const newControls = fn(t, "newControls");
        const keyEvent = fn(t, "keyEvent");
        const update = fn(t, "update");
        const held = fn(t, "held");
        const c = newControls();
        keyEvent(c, "ArrowLeft", true);
        update(c, makePad([0, 0.9], [0]));
        expect(held(c, "left") === true, "The keyboard's left should be held after update.");
        expect(held(c, "down") === true && held(c, "drop") === true, "The pad's down and drop should be held too.");
        expect(held(c, "coin") === false, "held() should return false (not undefined) for an action that's up.");
        keyEvent(c, "ArrowLeft", false);
        update(c, null);
        expect(held(c, "left") === false && held(c, "down") === false, "Once both let go, nothing should be held.");
      },
      text: "<code>update</code> merges the keyboard and the pad, and <code>held</code> reports the result.",
    },
    {
      run: (t) => {
        const newControls = fn(t, "newControls");
        const keyEvent = fn(t, "keyEvent");
        const update = fn(t, "update");
        const pressed = fn(t, "pressed");
        const c = newControls();
        update(c, null);
        keyEvent(c, "KeyZ", true);
        update(c, null);
        expect(pressed(c, "drop") === true, "drop should be pressed on the first frame Z is down.");
        update(c, null);
        expect(pressed(c, "drop") === false, "Holding Z should not count as a press on the next frame.");
        keyEvent(c, "KeyZ", false);
        update(c, null);
        update(c, makePad([0, 0], [0]));
        expect(pressed(c, "drop") === true, "Pressing button 0 after letting go should be a new press.");
      },
      text: "<code>pressed</code> is true only on the first frame an action is down.",
    },
  ],
  title: "Claw Machine",
};
