// Runs a course page: one <section class="lesson-body"> per lesson, shown
// one at a time by the URL hash, plus the sidebar, code blocks, quizzes
// and the previous/next buttons. Headings and numbers come from course.js,
// so a page only holds each lesson's content.
import {
  courses,
  courseTitle,
  lessonNumber,
  nextStep,
  previousStep,
  stepHref,
  stepLabel,
} from "./course.js";
import { isDone, markDone } from "./progress.js";
import { highlight } from "./highlight.js";
import { renderSteps } from "./steps.js";

const course = courses.find((c) => c.id === document.body.dataset.course);
const sections = [...document.querySelectorAll(".lesson-body")];
const main = document.querySelector(".lesson");
const sidebarList = document.querySelector(".sidebar .steps");

function stepFor(section) {
  return course?.steps.find((s) => s.id === section.id && !s.lab);
}

// Puts the "Course N · Lesson M" line and the title at the top of a
// lesson. A section that course.js doesn't list gets a clear note instead,
// so a typo in an id is easy to spot rather than breaking the page.
function addHeading(section) {
  const step = stepFor(section);
  if (!step) {
    const note = document.createElement("p");
    note.className = "lesson-error";
    note.setAttribute("role", "alert");
    note.textContent =
      `This lesson ("${section.id}") isn't listed in js/course.js, so it ` +
      "has no title or number. Add it to the course's steps.";
    section.prepend(note);
    return;
  }
  const header = document.createElement("header");
  const line = document.createElement("p");
  line.textContent = lessonNumber(course, step);
  header.append(line);
  const h1 = document.createElement("h1");
  h1.textContent = step.title;
  section.prepend(header, h1);
}

// Code samples are written as <script type="text/plain"> so they need no
// HTML escaping. They become highlighted <pre> blocks here.
function buildCodeBlocks() {
  document.querySelectorAll("script[type='text/plain']").forEach((source) => {
    const pre = document.createElement("pre");
    const code = document.createElement("code");
    const text = dedent(source.textContent.replace(/<\\\/script/g, "</script"));
    code.innerHTML = highlight(text, source.dataset.lang ?? "js");
    if (source.dataset.file) pre.dataset.file = source.dataset.file;
    pre.append(code);
    source.replaceWith(pre);
  });
}

function dedent(text) {
  const lines = text.replace(/^\n+|\s+$/g, "").split("\n");
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.match(/^ */)[0].length);
  const cut = Math.min(...indents);
  return lines.map((line) => line.slice(cut)).join("\n");
}

function renderSidebar(currentId) {
  if (!course) return;
  renderSteps(sidebarList, course, { currentId });
}

// Turns each quiz question's <ul> into answer buttons. A lesson is done
// once every question in it has been answered right.
function buildQuiz(section) {
  const questions = [...section.querySelectorAll(".q")];
  let remaining = questions.length;
  questions.forEach((q) => {
    const list = q.querySelector("ul");
    const why = q.querySelector(".why");
    const feedback = document.createElement("p");
    feedback.className = "feedback";
    feedback.setAttribute("role", "status");
    why.hidden = true;
    const choices = document.createElement("div");
    choices.className = "choices";
    let solved = false;
    [...list.children].forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      button.innerHTML = item.innerHTML;
      button.addEventListener("click", () => {
        if (solved) return;
        if (!item.hasAttribute("data-right")) {
          button.classList.add("wrong");
          button.disabled = true;
          feedback.textContent = "Not quite. Have another look and try again.";
          feedback.className = "feedback bad";
          return;
        }
        solved = true;
        button.classList.add("right");
        choices.querySelectorAll(".choice").forEach((b) => {
          b.disabled = true;
        });
        feedback.textContent = "Correct!";
        feedback.className = "feedback good";
        why.hidden = false;
        remaining -= 1;
        if (remaining === 0) finishLesson(section);
      });
      choices.append(button);
    });
    list.replaceWith(choices);
    why.before(feedback);
  });
}

function finishLesson(section) {
  markDone(section.id);
  section.querySelector(".complete").hidden = false;
  renderSidebar(section.id);
}

function addPager(section) {
  const pager = document.createElement("nav");
  pager.className = "pager";
  const back = previousStep(section.id);
  const next = nextStep(section.id);
  const link = (href, text, ghost) => {
    const a = document.createElement("a");
    a.className = ghost ? "btn ghost" : "btn";
    a.href = href;
    a.textContent = text;
    return a;
  };
  pager.append(
    back
      ? link(
        stepHref(back.course, back.step),
        `← ${stepLabel(back.step)}`,
        true,
      )
      : link("index.html", "← Course map", true),
    next
      ? link(
        stepHref(next.course, next.step),
        `${stepLabel(next.step)} →`,
        false,
      )
      : link("index.html", "Back to the course map", false),
  );
  const done = document.createElement("p");
  done.className = "complete";
  done.textContent = "Lesson complete! Your progress is saved in this browser.";
  done.hidden = !isDone(section.id);
  section.append(done, pager);
}

function show() {
  const id = location.hash.slice(1);
  const current = sections.find((s) => s.id === id) ?? sections[0];
  sections.forEach((s) => {
    s.hidden = s !== current;
  });
  const step = stepFor(current);
  document.title = `${step?.title ?? "Lesson not listed"} | Arcade Tutorial`;
  renderSidebar(current.id);
  main.scrollTo?.(0, 0);
  window.scrollTo(0, 0);
}

if (course) {
  document.querySelector(".sidebar h2").textContent =
    courseTitle(course).toUpperCase();
}
buildCodeBlocks();
sections.forEach((section) => {
  addHeading(section);
  buildQuiz(section);
  addPager(section);
});
window.addEventListener("hashchange", show);
show();
