// Lab: a car dashcam that keeps only the last few seconds, practising
// Homegrown Soccer's instant replay: a ring buffer of fixed size that
// overwrites its oldest frame, reading it back oldest first, and small
// rounded snapshots.
import { expect, fn, sameList } from "./checks.js";

// Pushes the numbers into a fresh buffer and returns it.
function filled(t, capacity, count) {
  const buffer = fn(t, "createBuffer")(capacity);
  const pushFrame = fn(t, "pushFrame");
  for (let i = 1; i <= count; i += 1) pushFrame(buffer, i);
  return buffer;
}

export default {
  firstTab: "js",
  intro: `
    <p>A car's dashcam records all the time, but it only ever keeps the
    <strong>last few seconds</strong>: when something happens, that's the
    clip it saves. It can't keep growing a list forever, so it uses a
    <strong>ring buffer</strong>: a fixed number of slots, a pointer to
    the next slot to write, and a count of how many slots hold a frame.
    When the buffer is full, the newest frame overwrites the oldest.</p>
    <p>Homegrown Soccer's instant replay works exactly like this. Write
    each function as a top-level <strong>function declaration</strong>.
    The tests only check the functions.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: "",
    html: `<h1>Dashcam</h1>
<p>Bonus: record the mouse position every frame and play it back.</p>
`,
    js: `function createBuffer(capacity) {
  return { capacity, frames: new Array(capacity), next: 0, size: 0 };
}

function pushFrame(buffer, frame) {
  buffer.frames[buffer.next] = frame;
  buffer.next = (buffer.next + 1) % buffer.capacity;
  buffer.size = Math.min(buffer.capacity, buffer.size + 1);
}

function framesOf(buffer) {
  const out = [];
  const start = (buffer.next - buffer.size + buffer.capacity) % buffer.capacity;
  for (let i = 0; i < buffer.size; i += 1) {
    out.push(buffer.frames[(start + i) % buffer.capacity]);
  }
  return out;
}

function clearBuffer(buffer) {
  buffer.next = 0;
  buffer.size = 0;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function snapshot(car) {
  return [round1(car.x), round1(car.y), round1(car.speed)];
}
`,
  },
  starter: {
    css: "",
    html: `<h1>Dashcam</h1>
<p>Bonus: record the mouse position every frame and play it back.</p>
`,
    js: `function createBuffer(capacity) {
}

function pushFrame(buffer, frame) {
}

function framesOf(buffer) {
}

function clearBuffer(buffer) {
}

function snapshot(car) {
}
`,
  },
  stories: [
    "<code>createBuffer(capacity)</code> returns <code>{ capacity, frames, next: 0, size: 0 }</code>, where <code>frames</code> is <code>new Array(capacity)</code>: all the slots the buffer will ever have.",
    "<code>pushFrame(buffer, frame)</code> writes the frame into <code>frames[next]</code>, moves <code>next</code> on by one (wrapping back to 0 after the last slot, with <code>%</code>) and adds one to <code>size</code>, but never past <code>capacity</code>. The <code>frames</code> array never grows.",
    "<code>framesOf(buffer)</code> returns a new array of the stored frames, <strong>oldest first</strong>. The oldest frame sits <code>size</code> slots behind <code>next</code>, wrapping round.",
    "<code>clearBuffer(buffer)</code> empties the buffer by setting <code>next</code> and <code>size</code> back to 0.",
    "<code>snapshot(car)</code> turns a car <code>{ x, y, speed, ... }</code> into a small array <code>[x, y, speed]</code>, each rounded to one decimal place (<code>Math.round(value * 10) / 10</code>). Anything else on the car is left out.",
  ],
  tests: [
    {
      run: (t) => {
        const buffer = fn(t, "createBuffer")(5);
        expect(
          buffer && buffer.capacity === 5 && buffer.next === 0 &&
            buffer.size === 0 && Array.isArray(buffer.frames) &&
            buffer.frames.length === 5,
          "createBuffer(5) should return { capacity: 5, frames: an array " +
            "of 5 slots, next: 0, size: 0 }.",
        );
      },
      text: "<code>createBuffer</code> makes an empty buffer with all its slots.",
    },
    {
      run: (t) => {
        const buffer = filled(t, 5, 3);
        const frames = fn(t, "framesOf")(buffer);
        expect(
          sameList(frames, [1, 2, 3]) && buffer.size === 3 && buffer.next === 3,
          "After pushing 1, 2, 3 into a 5-slot buffer, framesOf should give " +
            `[1, 2, 3]; it gave ${JSON.stringify(frames)}.`,
        );
      },
      text: "A buffer that isn't full gives back everything, oldest first.",
    },
    {
      run: (t) => {
        const buffer = filled(t, 5, 7);
        const frames = fn(t, "framesOf")(buffer);
        expect(
          sameList(frames, [3, 4, 5, 6, 7]),
          "After pushing 1 to 7 into 5 slots, only the last five are kept, " +
            `oldest first: [3, 4, 5, 6, 7], not ${JSON.stringify(frames)}.`,
        );
        expect(
          buffer.size === 5 && buffer.next === 2,
          "size should stop at 5, and next should have wrapped round to 2.",
        );
      },
      text: "A full buffer overwrites its oldest frames.",
    },
    {
      run: (t) => {
        const buffer = filled(t, 4, 100);
        const frames = fn(t, "framesOf")(buffer);
        expect(
          buffer.frames.length === 4,
          "The frames array should stay 4 slots long, however many frames " +
            `are pushed. It is ${buffer.frames.length} long.`,
        );
        expect(
          sameList(frames, [97, 98, 99, 100]),
          `After 100 pushes the last four should be kept, not ${JSON.stringify(frames)}.`,
        );
        const again = fn(t, "framesOf")(buffer);
        expect(
          sameList(again, frames) && again !== frames,
          "framesOf should return a new array each time and not change the buffer.",
        );
      },
      text: "The buffer never grows, and reading it doesn't change it.",
    },
    {
      run: (t) => {
        const buffer = filled(t, 5, 8);
        fn(t, "clearBuffer")(buffer);
        const framesOf = fn(t, "framesOf");
        expect(
          sameList(framesOf(buffer), []),
          "After clearBuffer, framesOf should give [].",
        );
        fn(t, "pushFrame")(buffer, "new");
        expect(
          sameList(framesOf(buffer), ["new"]),
          "A cleared buffer should fill up again from scratch.",
        );
      },
      text: "<code>clearBuffer</code> empties the buffer, ready to record again.",
    },
    {
      run: (t) => {
        const snapshot = fn(t, "snapshot");
        const snap = snapshot({ colour: "red", speed: 13.06, x: 12.345, y: -0.06 });
        expect(
          sameList(snap, [12.3, -0.1, 13.1]),
          "snapshot should give [x, y, speed] rounded to one decimal place: " +
            `[12.3, -0.1, 13.1], not ${JSON.stringify(snap)}.`,
        );
      },
      text: "<code>snapshot</code> keeps just the position and speed, rounded.",
    },
  ],
  title: "Dashcam",
};
