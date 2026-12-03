// Every game in the arcade, in one place. Pages, the teacher dashboard,
// feedback, leaderboards and question assignments all read this list, so
// adding a game starts here. firestore.rules can't import it: run
// `node tools/check-games.mjs` after a change and it names any rule list
// that is out of step.
//
//   id          what is saved in Firestore (never rename one)
//   label       the name players see
//   page        the game's page, from the arcade folder
//   defaultSet  the question bank it asks until the teacher assigns
//               another (leave it out for a game with no questions)
//   board       true when it has a leaderboard
//   released    false keeps it off the public sites: its picker card is
//               hidden, and the deploy and free-arcade builds leave it out
export const games = [
  {
    board: true,
    defaultSet: "congruent-triangles-parts",
    id: "tictactoe",
    label: "Tic-Tac-Toe",
    page: "tictactoe.html",
    released: true,
  },
  {
    board: true,
    defaultSet: "congruent-triangles-parts",
    id: "astro",
    label: "Astro Stomp",
    page: "astro.html",
    released: true,
  },
  {
    board: true,
    defaultSet: "congruent-triangles-triangles",
    id: "draconis",
    label: "Deus Draconis",
    page: "draconis.html",
    released: true,
  },
  {
    board: true,
    defaultSet: "congruent-triangles-theorems",
    id: "spireclash",
    label: "Spireclash",
    page: "spireclash/index.html",
    released: true,
  },
  {
    board: true,
    defaultSet: "congruent-triangles-parts",
    id: "tidesong",
    label: "Tidesong",
    page: "tidesong.html",
    released: true,
  },
  {
    board: true,
    defaultSet: "congruent-triangles-theorems",
    id: "jormungandr",
    label: "Jörmungandr",
    page: "jormungandr.html",
    released: true,
  },
  {
    board: false,
    defaultSet: "congruent-triangles-parts",
    id: "analog",
    label: "Analog Appétit",
    page: "analog.html",
    released: true,
  },
];

// True on a local test server. Node (tools/check-games.mjs) has no page.
const local = typeof location !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(location.hostname);

// Games that ask maths questions, in dashboard column order. An unreleased
// game only counts on a local server, so it stays off the live Teacher page
// and dashboard, and the live firestore.rules don't need it yet.
export const questionGames = games.filter((game) => {
  return game.defaultSet && (game.released || local);
});

export function findGame(id) {
  return games.find((game) => game.id === id);
}
