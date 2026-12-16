// Progress and saved lab code, kept in this browser's localStorage. Nothing
// is sent anywhere, so progress is per browser.
const progressKey = "arcadeTutorial.progress";
const codePrefix = "arcadeTutorial.code.";

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked (private mode, say): progress just isn't kept.
  }
}

export function isDone(id) {
  return Boolean(readJson(progressKey, {})[id]);
}

export function markDone(id) {
  const done = readJson(progressKey, {});
  done[id] = true;
  writeJson(progressKey, done);
}

export function loadCode(labId) {
  return readJson(codePrefix + labId, null);
}

export function saveCode(labId, code) {
  writeJson(codePrefix + labId, code);
}

// Set while a lab's code is running in the preview or the tests. If the
// page is reloaded with it still set, that code never finished loading
// (an endless loop, most likely), so it shouldn't be run again by itself.
const runningKey = "arcadeTutorial.running";

export function markRunning(labId) {
  writeJson(runningKey, labId);
}

export function clearRunning() {
  try {
    localStorage.removeItem(runningKey);
  } catch {
    // Storage blocked: the mark was never saved either.
  }
}

export function wasRunning(labId) {
  return readJson(runningKey, null) === labId;
}

export function clearCode(labId) {
  try {
    localStorage.removeItem(codePrefix + labId);
  } catch {
    // Nothing was saved, so there's nothing to clear.
  }
}
