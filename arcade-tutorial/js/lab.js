// The lab page: an HTML/CSS/JS editor, a live preview, and the test
// results. The tests themselves run in runner.js.
import {
  courseTitle,
  findStep,
  nextStep,
  stepHref,
  stepLabel,
} from "./course.js";
import {
  clearCode,
  clearRunning,
  isDone,
  loadCode,
  markDone,
  markRunning,
  saveCode,
  wasRunning,
} from "./progress.js";
import { buildDoc, newStores, runLab } from "./runner.js";

const id = new URLSearchParams(location.search).get("id");
const found = findStep(id);
const brief = document.querySelector(".brief");
const editors = {
  css: document.getElementById("code-css"),
  html: document.getElementById("code-html"),
  js: document.getElementById("code-js"),
};
const tabs = [...document.querySelectorAll(".tab")];
const runButton = document.getElementById("run");
const resetButton = document.getElementById("reset");
const resultEl = document.getElementById("result");
const preview = document.getElementById("preview");
// The preview keeps its own in-memory storage while this page is open.
preview.labStores = newStores();

function currentCode() {
  return {
    css: editors.css.value,
    html: editors.html.value,
    js: editors.js.value,
  };
}

async function runTests(lab, items) {
  const code = currentCode();
  runButton.disabled = true;
  resultEl.className = "result";
  resultEl.textContent = "Running...";
  items.forEach((li) => {
    li.className = "";
    li.querySelector(".why").textContent = "";
  });
  // If a test never finishes (an endless loop), a reload won't rerun it.
  markRunning(id);
  const results = await runLab(lab, code, (result, i) => {
    items[i].className = result.passed ? "pass" : "fail";
    items[i].querySelector(".why").textContent = result.error;
  });
  clearRunning();
  runButton.disabled = false;
  const passes = results.filter((result) => result.passed).length;
  const firstError = results.find((r) => r.errors.length)?.errors[0] ?? "";
  showResult(lab, passes, firstError);
}

function showResult(lab, passes, firstError) {
  const all = passes === lab.tests.length;
  resultEl.className = all ? "result good" : "result bad";
  if (all) {
    markDone(id);
    resultEl.textContent = "All tests pass! Lab complete.";
    document.getElementById("next").hidden = false;
    return;
  }
  const errorNote = firstError ? ` Your code threw: ${firstError}` : "";
  resultEl.textContent =
    `${passes} of ${lab.tests.length} tests pass.${errorNote}`;
}

// Runs the code in the preview. The running mark is cleared once the
// preview has loaded, so a reload after an endless loop doesn't run the
// same code straight away and freeze the page again.
function showPreview() {
  markRunning(id);
  preview.srcdoc = buildDoc(currentCode());
}

let previewTimer = 0;
function refreshPreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    saveCode(id, currentCode());
    showPreview();
  }, 500);
}

function selectTab(name) {
  tabs.forEach((tab) => {
    const on = tab.dataset.tab === name;
    tab.setAttribute("aria-selected", String(on));
    editors[tab.dataset.tab].hidden = !on;
  });
  editors[name].focus();
}

// Tab indents instead of leaving the editor. Escape then Tab still moves
// on, so keyboard users are never trapped.
let escaped = false;
function onEditorKey(event) {
  if (event.key === "Escape") {
    escaped = true;
    return;
  }
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    runButton.click();
    return;
  }
  if (event.key !== "Tab" || escaped) {
    escaped = false;
    return;
  }
  event.preventDefault();
  const box = event.target;
  const { selectionEnd, selectionStart } = box;
  box.setRangeText("  ", selectionStart, selectionEnd, "end");
  refreshPreview();
}

function fillBrief(lab) {
  const { course, step } = found;
  brief.querySelector("[data-course]").textContent = courseTitle(course);
  brief.querySelector("h1").textContent = step.title;
  brief.querySelector("[data-intro]").innerHTML = lab.intro;
  brief.querySelector("[data-stories]").innerHTML = lab.stories
    .map((story) => `<li>${story}</li>`)
    .join("");
  const list = brief.querySelector(".tests");
  const items = lab.tests.map((test) => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.innerHTML = test.text;
    const why = document.createElement("span");
    why.className = "why";
    text.append(why);
    li.append(text);
    return li;
  });
  list.replaceChildren(...items);
  const next = nextStep(id);
  const nextLink = document.getElementById("next");
  nextLink.href = next ? stepHref(next.course, next.step) : "index.html";
  nextLink.textContent = next
    ? `Next: ${stepLabel(next.step)} →`
    : "Course map →";
  nextLink.hidden = !isDone(id);
  document.getElementById("back").href = course.page;
  document.title = `${step.title} | Arcade Tutorial`;
  return items;
}

function loadEditors(lab) {
  const saved = loadCode(id);
  const code = saved ?? lab.starter;
  Object.entries(editors).forEach(([name, box]) => {
    box.value = code[name] ?? "";
    box.addEventListener("input", refreshPreview);
    box.addEventListener("keydown", onEditorKey);
  });
  if (wasRunning(id)) {
    resultEl.className = "result bad";
    resultEl.textContent =
      "Your last code may loop forever, so it wasn't run. Fix it and " +
      "press Run.";
    return;
  }
  showPreview();
}

preview.addEventListener("load", () => {
  // The blank page an iframe starts with doesn't count: only a preview of
  // the lab's code (which sets __labErrors) clears the mark.
  if (preview.contentWindow?.__labErrors) clearRunning();
});

async function start() {
  if (!found?.step.lab) {
    brief.querySelector("h1").textContent = "Lab not found";
    return;
  }
  const lab = (await import(`./labs/${id}.js`)).default;
  const items = fillBrief(lab);
  loadEditors(lab);
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => selectTab(tab.dataset.tab));
  });
  selectTab(lab.firstTab ?? "html");
  runButton.addEventListener("click", () => runTests(lab, items));
  resetButton.addEventListener("click", () => {
    if (!confirm("Throw away your code and go back to the starter code?")) {
      return;
    }
    clearCode(id);
    Object.entries(editors).forEach(([name, box]) => {
      box.value = lab.starter[name] ?? "";
    });
    refreshPreview();
  });
}

start();
