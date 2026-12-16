// Lab: a members-only clubhouse door, practising forms, submit handling,
// sessionStorage and JSON, the same way the arcade's sign-in works.
import { expect, shown, text } from "./checks.js";

const key = "clubhouseSession";

// What the code saved in its (in-memory) sessionStorage.
function stored(t) {
  try {
    return JSON.parse(t.storage.session.getItem(key));
  } catch {
    return "not JSON";
  }
}

function fill(t, member, code) {
  t.$("#member").value = member;
  t.$("#code").value = code;
  t.$("#door").requestSubmit();
  return t.wait(150);
}

export default {
  firstTab: "html",
  intro: `
    <p>The Secret Clubhouse wants a door on its website. Members type their
    name and a 4-digit code; everyone else is turned away. Like the Math
    Arcade, the clubhouse should remember a member until they close the tab,
    and let them leave whenever they like.</p>
    <p>The only members are in the <code>members</code> object at the top of
    script.js: <code>ada</code> (code <code>1234</code>) and
    <code>grace</code> (code <code>9999</code>).</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: `[hidden] {
  display: none !important;
}
`,
    html: `<main>
  <h1>The Clubhouse</h1>
  <form id="door">
    <label>Name <input id="member" required></label>
    <label>Code <input id="code" type="password" inputmode="numeric" required></label>
    <button type="submit">Come in</button>
    <p id="door-note" role="status"></p>
  </form>
  <section id="lounge" hidden>
    <p id="welcome"></p>
    <button id="leave" type="button">Leave</button>
  </section>
</main>
`,
    js: `const members = {
  ada: "1234",
  grace: "9999",
};

const door = document.getElementById("door");
const lounge = document.getElementById("lounge");
const key = "clubhouseSession";

function enter(member) {
  door.hidden = true;
  lounge.hidden = false;
  document.getElementById("welcome").textContent = "Welcome, " + member + "!";
}

door.addEventListener("submit", (event) => {
  event.preventDefault();
  const member = document.getElementById("member").value.trim().toLowerCase();
  const code = document.getElementById("code");
  if (members[member] === undefined || members[member] !== code.value) {
    document.getElementById("door-note").textContent = "Wrong name or code.";
    code.value = "";
    return;
  }
  sessionStorage.setItem(key, JSON.stringify({ member }));
  enter(member);
});

document.getElementById("leave").addEventListener("click", () => {
  sessionStorage.removeItem(key);
  lounge.hidden = true;
  door.hidden = false;
});

const saved = JSON.parse(sessionStorage.getItem(key));
if (saved) enter(saved.member);
`,
  },
  starter: {
    css: `[hidden] {
  display: none !important;
}
`,
    html: `<main>
  <h1>The Clubhouse</h1>

</main>
`,
    js: `// Only these members may come in.
const members = {
  ada: "1234",
  grace: "9999",
};
`,
  },
  stories: [
    "There's a <code>form</code> with the id <code>door</code>. Inside it, an <code>input#member</code> and an <code>input#code</code>, each wrapped in its own <code>&lt;label&gt;</code>.",
    "<code>#code</code> hides what's typed (<code>type=\"password\"</code>) and shows a number pad on phones. Both inputs are <code>required</code>.",
    "The form has a submit button and an empty <code>p#door-note</code> with <code>role=\"status\"</code>.",
    "There's a <code>section#lounge</code>, hidden at the start, holding a <code>p#welcome</code> and a <code>button#leave</code> (with <code>type=\"button\"</code>).",
    "Submitting the form never reloads the page.",
    "The name is matched ignoring capitals and spaces around it, so <code>\"  ADA \"</code> is <code>ada</code>. With the right code: save <code>{ member: \"ada\" }</code> as JSON in <code>sessionStorage</code> under the key <code>\"clubhouseSession\"</code>, hide the form, show the lounge, and put the member's name in <code>#welcome</code>.",
    "With a wrong name or code: <code>#door-note</code> says exactly <code>Wrong name or code.</code>, the code box is emptied, and nothing is saved.",
    "When the page loads and a session is already saved, go straight to the lounge.",
    "<code>#leave</code> removes the saved session, hides the lounge and shows the form again.",
  ],
  tests: [
    {
      run: (t) => {
        expect(
          t.$("form#door #member")?.closest("label") &&
            t.$("form#door #code")?.closest("label"),
          "Inside form#door, put input#member and input#code, each in a " +
            "<label>.",
        );
        expect(
          t.$("#member").closest("label") !== t.$("#code").closest("label"),
          "#member and #code should each have their own label.",
        );
      },
      text: "<code>form#door</code> has <code>#member</code> and <code>#code</code>, each in its own label.",
    },
    {
      run: (t) => {
        const code = t.$("#code");
        expect(
          code?.type === "password",
          "#code should hide what's typed: give it type=\"password\".",
        );
        expect(
          code.inputMode === "numeric",
          "#code should show a number pad on phones: add " +
            "inputmode=\"numeric\".",
        );
        expect(
          code.required && t.$("#member")?.required,
          "Both inputs need the required attribute.",
        );
      },
      text: "<code>#code</code> is a numeric password box and both inputs are required.",
    },
    {
      run: (t) => {
        expect(
          t.$("#door button[type=submit], #door button:not([type])"),
          "The form needs a submit button.",
        );
        expect(
          t.$("#door-note")?.getAttribute("role") === "status",
          "Add an empty p#door-note with role=\"status\" to the form.",
        );
      },
      text: "The form has a submit button and a <code>#door-note</code> with <code>role=\"status\"</code>.",
    },
    {
      run: (t) => {
        expect(
          t.$("section#lounge #welcome"),
          "Add a section#lounge with a p#welcome inside it.",
        );
        expect(
          t.$("#lounge #leave")?.type === "button",
          "The lounge needs a button#leave with type=\"button\".",
        );
        expect(
          !shown(t, t.$("#lounge")),
          "#lounge should be hidden on a fresh visit.",
        );
        expect(shown(t, t.$("#door")), "The form should show on a fresh visit.");
      },
      text: "On a fresh visit the form shows and <code>#lounge</code> (with <code>#welcome</code> and a <code>type=\"button\"</code> <code>#leave</code>) is hidden.",
    },
    {
      run: async (t) => {
        await fill(t, "ada", "0000");
        expect(
          t.win.document === t.doc,
          "Submitting reloaded the page. Call event.preventDefault() in " +
            "your submit handler.",
        );
        expect(
          text(t.$("#door-note")) === "Wrong name or code.",
          "A wrong code should put \"Wrong name or code.\" in #door-note.",
        );
        expect(t.$("#code").value === "", "A wrong code should empty #code.");
        expect(shown(t, t.$("#door")), "The form should stay on show.");
        expect(stored(t) === null, "A wrong code shouldn't save anything.");
      },
      text: "A wrong code shows <code>Wrong name or code.</code>, empties <code>#code</code>, saves nothing and doesn't reload the page.",
    },
    {
      run: async (t) => {
        await fill(t, "bob", "1234");
        expect(
          text(t.$("#door-note")) === "Wrong name or code.",
          "bob isn't a member, so #door-note should say \"Wrong name or " +
            "code.\"",
        );
        expect(stored(t) === null, "Nothing should be saved for bob.");
      },
      text: "Someone who isn't a member is turned away too.",
    },
    {
      run: async (t) => {
        await fill(t, "  ADA ", "1234");
        expect(
          t.win.document === t.doc,
          "Submitting reloaded the page. Call event.preventDefault() in " +
            "your submit handler.",
        );
        expect(
          stored(t)?.member === "ada",
          "Expected { member: \"ada\" } saved as JSON in sessionStorage " +
            "under \"clubhouseSession\". Trim the name and make it " +
            "lowercase first.",
        );
        expect(
          !shown(t, t.$("#door")) && shown(t, t.$("#lounge")),
          "After coming in, the form should hide and the lounge show.",
        );
        expect(
          text(t.$("#welcome")).includes("ada"),
          "#welcome should mention ada.",
        );
      },
      text: "<code>\"  ADA \"</code> with <code>1234</code> saves <code>{ member: \"ada\" }</code>, hides the form and welcomes ada in the lounge.",
    },
    {
      run: async (t) => {
        t.storage.session.setItem(key, JSON.stringify({ member: "grace" }));
        const again = await t.reload();
        expect(
          shown(again, again.$("#lounge")) && !shown(again, again.$("#door")),
          "With a session saved, the page should open in the lounge " +
            "with the form hidden.",
        );
        expect(
          text(again.$("#welcome")).includes("grace"),
          "#welcome should mention the saved member, grace.",
        );
      },
      text: "Loading the page with a saved session goes straight to the lounge.",
    },
    {
      run: async (t) => {
        t.storage.session.setItem(key, JSON.stringify({ member: "grace" }));
        const again = await t.reload();
        again.$("#leave").click();
        await again.wait(50);
        expect(
          t.storage.session.getItem(key) === null,
          "#leave should remove \"clubhouseSession\" from sessionStorage.",
        );
        expect(
          !shown(again, again.$("#lounge")) && shown(again, again.$("#door")),
          "#leave should hide the lounge and show the form again.",
        );
      },
      text: "<code>#leave</code> removes the session, hides the lounge and shows the form.",
    },
  ],
};
