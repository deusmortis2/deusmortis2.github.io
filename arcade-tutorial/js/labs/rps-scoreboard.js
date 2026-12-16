// Lab: rock, paper, scissors against a CPU that "thinks", practising a
// score object, a status line, a busy lock, wait() and a play-again flow.
import { expect, fn, shown, text } from "./checks.js";

const picks = ["rock", "paper", "scissors"];
const pickStatus = "Pick rock, paper or scissors";

function choiceButtons(t) {
  return picks.map((id) => t.$(`#${id}`));
}

function scores(t) {
  return ["you", "draw", "cpu"].map((k) => text(t.$(`#score-${k}`))).join(",");
}

async function playRound(t, mine, theirs) {
  t.win.cpuPick = () => theirs;
  t.$(`#${mine}`).click();
  await t.wait(500);
}

export default {
  firstTab: "js",
  intro: `
    <p>Rock beats scissors, scissors beats paper, paper beats rock. Build a
    rock, paper, scissors game against the CPU that plays out like the
    arcade's tic-tac-toe: the CPU "thinks" for a moment, the result shows,
    the score goes up, and a Play again button starts the next round.</p>
    <p>The HTML is done for you. Write <code>wait</code>,
    <code>cpuPick</code> and <code>winnerOf</code> as top-level
    <strong>function declarations</strong>. When the CPU decides, call
    <code>cpuPick()</code> by name: the tests swap it for their own version
    to control what the CPU plays.</p>`,
  // A model answer, for check.html. Students never see it.
  solution: {
    css: `[hidden] {
  display: none !important;
}
`,
    html: `<h1>Rock, Paper, Scissors</h1>
<div class="scores">
  <div>YOU <strong id="score-you">0</strong></div>
  <div>DRAW <strong id="score-draw">0</strong></div>
  <div>CPU <strong id="score-cpu">0</strong></div>
</div>
<p id="status" role="status" aria-live="polite"></p>
<div class="choices">
  <button id="rock" type="button">Rock</button>
  <button id="paper" type="button">Paper</button>
  <button id="scissors" type="button">Scissors</button>
</div>
<button id="again" type="button" hidden>Play again</button>
`,
    js: `const picks = ["rock", "paper", "scissors"];
const beats = { paper: "rock", rock: "scissors", scissors: "paper" };
const score = { cpu: 0, draw: 0, you: 0 };
const messages = { cpu: "CPU wins!", draw: "It's a draw!", you: "You win!" };
const status = document.getElementById("status");
const again = document.getElementById("again");
const buttons = picks.map((id) => document.getElementById(id));
let busy = false;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cpuPick() {
  return picks[Math.floor(Math.random() * picks.length)];
}

function winnerOf(you, cpu) {
  if (you === cpu) return "draw";
  return beats[you] === cpu ? "you" : "cpu";
}

function setChoices(on) {
  buttons.forEach((button) => {
    button.disabled = !on;
  });
}

async function play(mine) {
  if (busy) return;
  busy = true;
  setChoices(false);
  status.textContent = "CPU is thinking...";
  await wait(300);
  const result = winnerOf(mine, cpuPick());
  score[result] += 1;
  document.getElementById("score-" + result).textContent = score[result];
  status.textContent = messages[result];
  again.hidden = false;
}

buttons.forEach((button) => {
  button.addEventListener("click", () => play(button.id));
});

again.addEventListener("click", () => {
  busy = false;
  again.hidden = true;
  setChoices(true);
  status.textContent = "Pick rock, paper or scissors";
});

status.textContent = "Pick rock, paper or scissors";
`,
  },
  starter: {
    css: `[hidden] {
  display: none !important;
}

.scores {
  display: flex;
  gap: 12px;
}

.scores div {
  padding: 6px 12px;
  border: 2px solid currentColor;
}

.scores strong {
  display: block;
}
`,
    html: `<h1>Rock, Paper, Scissors</h1>
<div class="scores">
  <div>YOU <strong id="score-you">0</strong></div>
  <div>DRAW <strong id="score-draw">0</strong></div>
  <div>CPU <strong id="score-cpu">0</strong></div>
</div>
<p id="status" role="status" aria-live="polite"></p>
<div class="choices">
  <button id="rock" type="button">Rock</button>
  <button id="paper" type="button">Paper</button>
  <button id="scissors" type="button">Scissors</button>
</div>
<button id="again" type="button" hidden>Play again</button>
`,
    js: `// Start with wait(ms), cpuPick() and winnerOf(you, cpu).
`,
  },
  stories: [
    "<code>wait(ms)</code> returns a Promise that resolves after <code>ms</code> milliseconds.",
    "<code>cpuPick()</code> returns <code>\"rock\"</code>, <code>\"paper\"</code> or <code>\"scissors\"</code> at random.",
    "<code>winnerOf(you, cpu)</code> returns <code>\"you\"</code>, <code>\"cpu\"</code> or <code>\"draw\"</code>.",
    "When the page loads, <code>#status</code> says <code>Pick rock, paper or scissors</code>.",
    "Clicking a choice straight away sets <code>#status</code> to <code>CPU is thinking...</code> and disables all three choice buttons. Clicks while the CPU is thinking are ignored.",
    "After waiting 300 milliseconds, call <code>cpuPick()</code>. <code>#status</code> shows <code>You win!</code>, <code>CPU wins!</code> or <code>It's a draw!</code>, the matching score goes up by one, and <code>#again</code> appears. The choices stay disabled.",
    "Clicking <code>#again</code> hides it, enables the choices and puts the status back to <code>Pick rock, paper or scissors</code>. The scores are kept.",
  ],
  tests: [
    {
      run: async (t) => {
        const wait = fn(t, "wait");
        const startedAt = performance.now();
        const promise = wait(80);
        expect(
          typeof promise?.then === "function",
          "wait(80) should return a Promise.",
        );
        await promise;
        expect(
          performance.now() - startedAt >= 75,
          "wait(80) resolved too soon. Resolve it from a setTimeout.",
        );
      },
      text: "<code>wait(80)</code> returns a Promise that resolves after about 80 milliseconds.",
    },
    {
      run: (t) => {
        const cpuPick = fn(t, "cpuPick");
        const seen = new Set(Array.from({ length: 90 }, () => cpuPick()));
        expect(
          [...seen].every((p) => picks.includes(p)),
          `cpuPick() returned something other than "rock", "paper" or ` +
            `"scissors": ${[...seen].join(", ")}.`,
        );
        expect(
          seen.size === 3,
          "Over 90 calls, cpuPick() should return all three picks.",
        );
      },
      text: "<code>cpuPick()</code> only returns <code>\"rock\"</code>, <code>\"paper\"</code> or <code>\"scissors\"</code>, and returns all three over many calls.",
    },
    {
      run: (t) => {
        const winnerOf = fn(t, "winnerOf");
        const expected = {
          "paper,paper": "draw",
          "paper,rock": "you",
          "paper,scissors": "cpu",
          "rock,paper": "cpu",
          "rock,rock": "draw",
          "rock,scissors": "you",
          "scissors,paper": "you",
          "scissors,rock": "cpu",
          "scissors,scissors": "draw",
        };
        Object.entries(expected).forEach(([pair, result]) => {
          const [you, cpu] = pair.split(",");
          const got = winnerOf(you, cpu);
          expect(
            got === result,
            `winnerOf("${you}", "${cpu}") should be "${result}", not ` +
              `${JSON.stringify(got)}.`,
          );
        });
      },
      text: "<code>winnerOf</code> is right for all nine pairs.",
    },
    {
      run: (t) => {
        expect(
          text(t.$("#status")) === pickStatus,
          `When the page loads, #status should say "${pickStatus}".`,
        );
        expect(scores(t) === "0,0,0", "The scores should all start at 0.");
        expect(!shown(t, t.$("#again")), "#again should start hidden.");
        expect(
          choiceButtons(t).every((b) => !b.disabled),
          "The choice buttons should all be enabled at the start.",
        );
      },
      text: "On load: the status asks you to pick, the scores are 0, <code>#again</code> is hidden and the choices work.",
    },
    {
      run: async (t) => {
        t.$("#rock").click();
        const thinking = text(t.$("#status")) === "CPU is thinking...";
        const locked = choiceButtons(t).every((b) => b.disabled);
        await t.wait(150);
        expect(
          thinking,
          "Straight after a click, #status should say \"CPU is " +
            "thinking...\".",
        );
        expect(locked, "A click should disable all three choices at once.");
        expect(
          text(t.$("#status")) === "CPU is thinking..." &&
            scores(t) === "0,0,0",
          "The round was decided too early: wait 300 milliseconds first.",
        );
      },
      text: "Clicking a choice shows <code>CPU is thinking...</code> at once, disables the choices, and nothing is decided before 300 milliseconds.",
    },
    {
      run: async (t) => {
        await playRound(t, "rock", "scissors");
        expect(
          text(t.$("#status")) === "You win!",
          "Rock beats scissors, so #status should say \"You win!\".",
        );
        expect(scores(t) === "1,0,0", "Your score should go up to 1.");
        expect(shown(t, t.$("#again")), "#again should appear.");
        expect(
          choiceButtons(t).every((b) => b.disabled),
          "The choices should stay disabled until Play again.",
        );
      },
      text: "Rock against the CPU's scissors: <code>You win!</code>, your score is 1, <code>#again</code> shows and the choices stay disabled.",
    },
    {
      run: async (t) => {
        await playRound(t, "rock", "paper");
        expect(
          text(t.$("#status")) === "CPU wins!",
          "Paper beats rock, so #status should say \"CPU wins!\".",
        );
        expect(scores(t) === "0,0,1", "The CPU's score should go up to 1.");
      },
      text: "Rock against paper: <code>CPU wins!</code> and the CPU's score is 1.",
    },
    {
      run: async (t) => {
        t.win.cpuPick = () => "paper";
        t.$("#paper").click();
        t.$("#paper").click();
        await t.wait(500);
        expect(
          text(t.$("#status")) === "It's a draw!",
          "Paper against paper should say \"It's a draw!\".",
        );
        expect(
          scores(t) === "0,1,0",
          "A quick double click should only play one round, so the draws " +
            "should be 1.",
        );
      },
      text: "Paper against paper is <code>It's a draw!</code>, and a quick double click only plays one round.",
    },
    {
      run: async (t) => {
        await playRound(t, "rock", "scissors");
        t.$("#again").click();
        await t.wait(30);
        expect(!shown(t, t.$("#again")), "#again should hide itself.");
        expect(
          choiceButtons(t).every((b) => !b.disabled),
          "Play again should enable the choices.",
        );
        expect(
          text(t.$("#status")) === pickStatus,
          `Play again should set #status back to "${pickStatus}".`,
        );
        expect(scores(t) === "1,0,0", "Play again should keep the scores.");
      },
      text: "<code>#again</code> hides itself, enables the choices and resets the status, keeping the score.",
    },
  ],
};
