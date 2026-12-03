// Maths questions, one every 30 seconds of play, from the bank the teacher
// assigns Analog Appétit on the Teacher page. The clock starts once
// Victoria's first talk is over, or when a saved game is loaded, and stops
// on the title screen. While a question is up the whole shop waits:
// AA.world.paused() is true, so customers' patience and staff work stand
// still, and the game's keys are ignored.
//
// AA.ask comes from the module script in analog.html, which reaches the
// arcade's shared question code (js/game-shell.js).
(function () {
  const AA = (window.AA = window.AA || {});
  const everyMs = 30000;
  // A throttled or sleeping tab can leave a long gap between ticks; that
  // time wasn't play, so one tick never counts more than this.
  const maxStepMs = 1000;
  let left = everyMs;
  let running = false;
  let asking = false;
  let last = 0;
  let timer = null;

  async function ask() {
    asking = true;
    try {
      await AA.ask({ inputDelay: 300, label: "Answer to keep your shop running!" });
    } catch {
      // The bank couldn't load (offline, say). Play on without questions
      // until the next one is due.
    }
    asking = false;
    left = everyMs;
    last = performance.now();
  }

  function tick() {
    const t = performance.now();
    const step = Math.min(t - last, maxStepMs);
    last = t;
    if (!running || asking || document.hidden || !AA.ask) {
      return;
    }
    left -= step;
    if (left <= 0) {
      ask();
    }
  }

  // Starts the clock at a full 30 seconds. Loading another save from the
  // in-game menu keeps the time already counted, so it can't skip a
  // question.
  function start() {
    if (running) {
      return;
    }
    running = true;
    left = everyMs;
    last = performance.now();
    if (!timer) {
      timer = setInterval(tick, 250);
    }
  }

  function stop() {
    running = false;
  }

  AA.math = {
    asking() {
      return asking;
    },
    start,
    stop
  };
})();
