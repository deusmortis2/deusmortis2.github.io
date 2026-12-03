// What every arcade game shares around its own play: its question bank,
// starting up, the frame loop, and counting the run when the tab is left.
// A game supplies its update, draw and assets; the rest lives here.
import { bindFullscreen } from "./fullscreen.js";
import { recordRun } from "./leaderboard.js";
import { askQuestion, loadQuestions } from "./questions.js";
import { assignedSource } from "./question-sets.js";
import { initPage } from "./ui.js";

// A game's questions. The teacher's assigned bank is looked up in the
// background, so the page doesn't wait on Firestore before it starts.
//   loaded  resolves once the bank has loaded (rejects if it can't)
//   ask     asks until one is right; answers are saved under this game
//   askEach asks `count` rounds one after another, labelled by label(i)
export function gameQuestions(id) {
  const source = assignedSource(id);
  const loaded = source.then(loadQuestions);
  // Games that wait on loaded handle a failure. This only stops an early
  // unhandled rejection.
  loaded.catch(() => {});
  async function ask(options) {
    await askQuestion({ ...options, game: id, source: await source });
  }
  async function askEach(count, label, options = {}) {
    for (let i = 1; i <= count; i += 1) {
      // One at a time: each must be right before the next appears.
      await ask({ ...options, label: label(i) });
    }
  }
  return { ask, askEach, loaded };
}

// Starts a canvas game and runs it.
//   canvas, width, height  the game's canvas and its drawing size
//   pixelated              turn off smoothing for pixel art
//   fonts                  CSS font strings to load before the first frame
//   load()                 the promises to wait for (art, questions.loaded),
//                          started only once the page has a session
//   setup()                runs before loading, so the first frame has a scene
//   ready(loaded)          runs once loaded, with load's results in order
//   run                    { id, score() }: the leaderboard run, saved if
//                          the player leaves the tab mid-game
//   update(dt), draw()     one frame. dt is capped so a background tab
//                          doesn't teleport everything
//   endFrame()             after each update, before drawing
export async function runGame({
  canvas,
  draw,
  endFrame,
  fonts = [],
  height,
  load = () => [],
  pixelated = false,
  ready,
  run,
  setup,
  update,
  width,
}) {
  if (!initPage()) return;
  canvas.width = width;
  canvas.height = height;
  if (pixelated) canvas.getContext("2d").imageSmoothingEnabled = false;
  bindFullscreen(
    document.getElementById("fullscreen"),
    document.getElementById("game-frame"),
  );
  setup?.();
  try {
    const loaded = await Promise.all([
      ...load(),
      ...fonts.map((font) => document.fonts.load(font)),
    ]);
    await ready?.(loaded);
  } catch (error) {
    document.getElementById("load-error").textContent =
      `Error: ${error.message}`;
    return;
  }
  // Leaving mid-run still counts the run so far.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) recordRun(run.id, run.score());
  });
  let last = performance.now();
  const frame = (now) => {
    // A frame's timestamp can be a touch earlier than the moment the loop
    // was set up, so the first step is clamped at 0 rather than going back.
    update(Math.min(Math.max((now - last) / 1000, 0), 0.05));
    endFrame?.();
    last = now;
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
