// Lab: a neon sign and menu board for a bakery, practising custom
// properties, flexbox, clamp(), shadows, keyframes and button modifiers.
import { cssRules, expect, rgb } from "./checks.js";

const hardShadow = /\)\s+-?[\d.]+px\s+-?[\d.]+px\s+0px/;

export default {
  firstTab: "html",
  intro: `
    <p>The Night Owl Bakery wants a glowing sign for its website, in the
    same chunky retro style as the Math Arcade. Build it with the skills
    from the last four lessons: custom properties, a flex column, big
    clamped type, hard shadows, a blinking line and pixel buttons.</p>
    <p>The <strong>index.html</strong> tab holds only what goes inside
    <code>&lt;body&gt;</code>. Your CSS and JavaScript tabs are added to the
    page for you.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: `:root {
  --glow: #ff4fd8;
  --bg: #120018;
}

body {
  background-color: var(--bg);
  color: #fff;
}

[hidden] {
  display: none !important;
}

main.shop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.sign {
  font-size: clamp(24px, 6vw, 48px);
  color: var(--glow);
  text-shadow: 0 0 8px var(--glow);
}

.blink {
  animation: blink 1s steps(2) infinite;
}

@keyframes blink {
  to {
    visibility: hidden;
  }
}

.menu-board {
  border: 4px solid var(--glow);
  box-shadow: 6px 6px 0 #000;
}

.btn {
  background: var(--glow);
}

.btn.ghost {
  background: transparent;
}
`,
    html: `<main class="shop">
  <h1 class="sign">Night Owl Bakery</h1>
  <p class="blink">OPEN LATE</p>
  <div class="menu-board">
    <p class="menu-item">Moon buns</p>
    <p class="menu-item">Owl cookies</p>
    <p class="menu-item">Midnight tea</p>
  </div>
  <button class="btn" type="button">Order</button>
  <button class="btn ghost" type="button">Menu</button>
</main>
`,
    js: "",
  },
  starter: {
    css: `/* Start with your colours on :root */
`,
    html: `<main class="shop">

</main>
`,
    js: `// No JavaScript needed for this lab.
`,
  },
  stories: [
    "In the CSS, <code>:root</code> defines at least two custom properties: <code>--glow</code> (the sign's colour) and <code>--bg</code> (the page background).",
    "The <code>body</code>'s background colour is <code>var(--bg)</code>.",
    "<code>main.shop</code> is a flex column with its items centred and a <code>gap</code> between them.",
    "Inside it, an <code>h1</code> with the class <code>sign</code> shows the bakery's name. Its <code>font-size</code> uses <code>clamp()</code> and it has a <code>text-shadow</code>.",
    "A paragraph with the class <code>blink</code> (try \"OPEN LATE\") blinks using an <code>@keyframes</code> animation that jumps with <code>steps()</code> instead of fading.",
    "A <code>div</code> with the class <code>menu-board</code> has a border and a hard <code>box-shadow</code> with no blur. It holds at least three elements with the class <code>menu-item</code>.",
    "There are two buttons with the class <code>btn</code>. One also has the class <code>ghost</code> and a transparent background.",
    "Add a <code>[hidden]</code> rule so the <code>hidden</code> attribute always wins, even over your own <code>display</code> rules.",
  ],
  tests: [
    {
      run: (t) => {
        const root = t.style(t.doc.documentElement);
        expect(
          root.getPropertyValue("--glow").trim() !== "",
          "There's no --glow custom property on :root yet.",
        );
        expect(
          root.getPropertyValue("--bg").trim() !== "",
          "There's no --bg custom property on :root yet.",
        );
      },
      text: "<code>:root</code> defines <code>--glow</code> and <code>--bg</code>.",
    },
    {
      run: (t) => {
        const bg = t.style(t.doc.documentElement).getPropertyValue("--bg");
        expect(
          /var\(\s*--bg\s*\)/.test(t.code.css),
          "Your CSS doesn't use var(--bg) anywhere yet.",
        );
        expect(
          t.style(t.doc.body).backgroundColor === rgb(t, bg.trim()),
          "The body's background colour isn't the --bg colour.",
        );
      },
      text: "The body's background colour is <code>var(--bg)</code>.",
    },
    {
      run: (t) => {
        const main = t.$("main.shop");
        expect(main, "Couldn't find <main class=\"shop\">.");
        const s = t.style(main);
        expect(
          s.display === "flex" && s.flexDirection === "column",
          "main.shop should be a flex column (display: flex and " +
            "flex-direction: column).",
        );
        expect(
          s.alignItems === "center",
          "main.shop's items aren't centred yet: try align-items: center.",
        );
        expect(parseFloat(s.rowGap) > 0, "main.shop needs a gap.");
      },
      text: "<code>main.shop</code> is a flex column with centred items and a gap.",
    },
    {
      run: (t) => {
        const sign = t.$("main.shop h1.sign");
        expect(
          sign?.textContent.trim(),
          "Couldn't find an h1 with the class sign (and some text in it) " +
            "inside main.shop.",
        );
        expect(
          t.style(sign).textShadow !== "none",
          "The sign has no text-shadow yet.",
        );
        expect(
          /sign[^{]*\{[^}]*font-size\s*:\s*clamp\(/.test(t.code.css),
          "The .sign rule's font-size should use clamp().",
        );
      },
      text: "<code>h1.sign</code> inside <code>main.shop</code> has text, a <code>text-shadow</code> and a <code>clamp()</code> font size.",
    },
    {
      run: (t) => {
        const blink = t.$(".blink");
        expect(blink, "Couldn't find an element with the class blink.");
        const s = t.style(blink);
        const keyframes = cssRules(t).some((rule) => {
          return rule.type === CSSRule.KEYFRAMES_RULE &&
            rule.name === s.animationName;
        });
        expect(
          s.animationName !== "none" && keyframes,
          ".blink should run an animation named after one of your " +
            "@keyframes rules.",
        );
        expect(
          s.animationTimingFunction.includes("steps"),
          ".blink fades instead of jumping: give it a steps() timing " +
            "function.",
        );
      },
      text: "<code>.blink</code> runs an <code>@keyframes</code> animation with a <code>steps()</code> timing function.",
    },
    {
      run: (t) => {
        const board = t.$(".menu-board");
        expect(board, "Couldn't find an element with the class menu-board.");
        const s = t.style(board);
        expect(
          s.borderTopStyle !== "none" && parseFloat(s.borderTopWidth) > 0,
          ".menu-board has no border yet.",
        );
        expect(
          hardShadow.test(s.boxShadow),
          ".menu-board needs a box-shadow with a blur of 0, like " +
            "6px 6px 0 black.",
        );
      },
      text: "<code>.menu-board</code> has a border and a <code>box-shadow</code> with a blur of 0.",
    },
    {
      run: (t) => {
        expect(
          t.$$(".menu-board .menu-item").length >= 3,
          "Put at least three .menu-item elements inside .menu-board.",
        );
      },
      text: "<code>.menu-board</code> holds at least three <code>.menu-item</code> elements.",
    },
    {
      run: (t) => {
        const plain = t.$$(".btn").filter((b) => !b.classList.contains("ghost"));
        const ghost = t.$(".btn.ghost");
        expect(plain.length > 0, "Add a button with the class btn.");
        expect(ghost, "Add a second button with the classes btn and ghost.");
        expect(
          t.style(ghost).backgroundColor === "rgba(0, 0, 0, 0)",
          "The ghost button's background should be transparent.",
        );
      },
      text: "There's a <code>.btn</code> and a <code>.btn.ghost</code>, and the ghost one's background is transparent.",
    },
    {
      run: (t) => {
        const board = t.$(".menu-board");
        expect(board, "Couldn't find an element with the class menu-board.");
        board.style.display = "block";
        board.hidden = true;
        // The inline display: block only loses to an !important rule.
        expect(
          t.style(board).display === "none",
          "A hidden element still shows. Add [hidden] { display: none " +
            "!important; } to your CSS.",
        );
      },
      text: "A <code>[hidden]</code> rule with <code>display: none !important</code> makes <code>hidden</code> always win.",
    },
  ],
};
