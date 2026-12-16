// Draws a course's steps as a list of links with a tick for each one
// that's done. The course map and the lesson sidebars both use it.
//
// Options:
//   currentId: the step being shown, marked with aria-current.
//   kinds: true on the course map, which names labs plainly and adds a
//     "Lesson" or "Lab" badge. Sidebars put "Lab: " in front instead.
import { stepHref, stepLabel } from "./course.js";
import { isDone } from "./progress.js";

export function renderSteps(list, course, options = {}) {
  const { currentId = "", kinds = false } = options;
  list.replaceChildren(
    ...course.steps.map((step) => {
      const li = document.createElement("li");
      li.classList.toggle("done", isDone(step.id));
      const a = document.createElement("a");
      a.href = stepHref(course, step);
      if (step.id === currentId) a.setAttribute("aria-current", "page");
      const tick = document.createElement("span");
      tick.className = "tick";
      tick.textContent = isDone(step.id) ? "✓" : "";
      a.append(tick, kinds ? step.title : stepLabel(step));
      if (kinds) {
        const kind = document.createElement("span");
        kind.className = step.lab ? "kind lab" : "kind";
        kind.textContent = step.lab ? "Lab" : "Lesson";
        a.append(kind);
      }
      li.append(a);
      return li;
    }),
  );
}
