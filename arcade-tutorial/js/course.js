// The course outline. Every page reads this list: the course map, the
// lesson sidebars, the lesson and lab headings and the "next step" links.
// A lesson's id matches a <section id> in its course page; a lab's id
// matches a file in js/labs/. Course and lesson numbers come from the
// order here, so they are never typed by hand.
export const courses = [
  {
    id: "main-page",
    page: "main-page.html",
    summary:
      "The sign-in screen and the game picker: the retro theme, forms, " +
      "JavaScript modules, sessions and a data-driven grid of game cards.",
    title: "The Main Page",
    steps: [
      { id: "tour", title: "A Tour of the Arcade" },
      { id: "skeleton", title: "The Page Skeleton" },
      { id: "theme", title: "A Retro Theme with CSS Variables" },
      { id: "layout", title: "Screens, Panels and Big Type" },
      { id: "buttons", title: "Pixel Buttons" },
      { id: "neon-sign", lab: true, title: "Neon Bakery Sign" },
      { id: "form", title: "The Sign-in Form" },
      { id: "modules", title: "JavaScript Modules" },
      { id: "signin", title: "Handling the Sign-in" },
      { id: "sessions", title: "Remembering Who's Playing" },
      { id: "clubhouse-door", lab: true, title: "Clubhouse Door" },
      { id: "picker", title: "The Game Picker Grid" },
      { id: "shared", title: "Shared Setup and the Game List" },
      { id: "movie-night", lab: true, title: "Movie Night Picker" },
    ],
  },
  {
    id: "tictactoe",
    page: "tictactoe.html",
    summary:
      "From an empty page to a CPU that looks ahead: building a board with " +
      "JavaScript, rendering from state, async turns and minimax.",
    title: "Tic-Tac-Toe",
    steps: [
      { id: "ttt-page", title: "The Game Page" },
      { id: "ttt-css", title: "Styling the Board" },
      { id: "ttt-state", title: "The Game's State" },
      { id: "ttt-build", title: "Building the Board with JavaScript" },
      { id: "ttt-render", title: "Drawing State to the Screen" },
      { id: "lights-out", lab: true, title: "Lights Out" },
      { id: "ttt-win", title: "Finding a Winner" },
      { id: "bingo-checker", lab: true, title: "Bingo Checker" },
      { id: "ttt-turns", title: "Taking Turns with async/await" },
      { id: "ttt-minimax", title: "Minimax: a CPU That Looks Ahead" },
      { id: "ttt-mistakes", title: "Making the CPU Beatable" },
      { id: "pebble-nim", lab: true, title: "Pebble Nim" },
      { id: "ttt-rounds", title: "Ending a Round and the Question Gate" },
      { id: "rps-scoreboard", lab: true, title: "Rock, Paper, Scissors" },
    ],
  },
  {
    id: "draconis",
    page: "draconis.html",
    summary:
      "A canvas action game from the ground up: the game loop, delta time, " +
      "held keys, sprites, collisions, stage data, monster state machines " +
      "and a maths clock that never resets.",
    title: "Deus Draconis",
    steps: [
      { id: "dd-canvas", title: "The Canvas and Its Coordinates" },
      { id: "dd-loop", title: "The Game Loop" },
      { id: "dd-input", title: "Keyboard and Pointer Input" },
      { id: "window-washer", lab: true, title: "Window Washer" },
      { id: "dd-entities", title: "Game Objects as Plain Objects" },
      { id: "dd-sprites", title: "Drawing Sprites" },
      { id: "dd-collide", title: "Collisions: Circles and Boxes" },
      { id: "firefly-jar", lab: true, title: "Firefly Jar" },
      { id: "dd-stages", title: "Stages and Spawn Schedules" },
      { id: "dd-gate", title: "Phases and the Question Gate" },
      { id: "sushi-conveyor", lab: true, title: "Sushi Conveyor" },
      { id: "dd-monsters", title: "Monsters as State Machines" },
      { id: "dd-shots", title: "Monster Shots" },
      { id: "dd-powers", title: "Fireballs, Levels and Power-ups" },
      { id: "robot-sparring", lab: true, title: "Robot Sparring" },
      { id: "dd-boss", title: "The Wyrm Boss" },
      { id: "dd-scenery", title: "Scenery, the HUD and the Draw Order" },
    ],
  },
  {
    id: "astro",
    page: "astro.html",
    summary:
      "A tour of a big canvas platformer: tile physics, forgiving jumps, " +
      "aliens and bosses as data plus state machines, drop tables and an " +
      "oxygen meter.",
    title: "Astro Stomp",
    steps: [
      { id: "astro-tour", title: "A Tour of Astro Stomp" },
      { id: "astro-levels", title: "Planets Made of Data" },
      { id: "astro-physics", title: "Tile Collision Without Tunnelling" },
      { id: "lunar-leap", lab: true, title: "Moon Rover Hop" },
      { id: "astro-player", title: "The Astronaut: Run, Jump, Smash" },
      { id: "astro-contacts", title: "Stomp or Ouch?" },
      { id: "drone-stomper", lab: true, title: "Drone Stomper" },
      { id: "astro-minions", title: "Aliens as Data" },
      { id: "astro-moves", title: "Move Sets: Little State Machines" },
      { id: "astro-bosses", title: "Bosses and the Open Moment" },
      { id: "astro-shots", title: "Shots, Lobs and Warning Strikes" },
      { id: "astro-powerups", title: "Power-ups and the Drop Table" },
      { id: "supply-pod", lab: true, title: "Supply Pod" },
      { id: "astro-frame", title: "One Frame, Start to Finish" },
      { id: "astro-oxygen", title: "Oxygen, Score and Game Over" },
      { id: "spacewalk-air", lab: true, title: "Spacewalk Air Supply" },
    ],
  },
  {
    id: "jormungandr",
    page: "jormungandr.html",
    summary:
      "A snake game on a canvas: the game loop, a grid of cells, a body " +
      "that's just a list, a step clock, a runaway Thor, procedural " +
      "drawing, phases and the leaderboard.",
    title: "Jörmungandr",
    steps: [
      { id: "jor-page", title: "The Game Page" },
      { id: "jor-loop", title: "The Game Loop" },
      { id: "jor-grid", title: "A Board Made of Cells" },
      { id: "jor-treasure-map", lab: true, title: "Treasure Map" },
      { id: "jor-snake", title: "The Serpent Is a List" },
      { id: "jor-input", title: "Steering the Serpent" },
      { id: "jor-robot-remote", lab: true, title: "Robot Vacuum Remote" },
      { id: "jor-step", title: "Moving to a Beat" },
      { id: "jor-eat", title: "Eating, Growing and Crashing" },
      { id: "jor-mole-patrol", lab: true, title: "Mole Patrol" },
      { id: "jor-thor", title: "Thor Runs Away" },
      { id: "jor-draw", title: "Drawing a Frame" },
      { id: "jor-body", title: "The Serpent's Body" },
      { id: "jor-phases", title: "Phases and the Question Gate" },
      { id: "jor-scores", title: "Scores and the Leaderboard" },
      { id: "jor-high-scores", lab: true, title: "Pinball Hall of Fame" },
    ],
  },
  {
    id: "tidesong",
    page: "tidesong.html",
    summary:
      "A big game split into modules: the game loop, a world of joined " +
      "regions, data-built creatures, promise-driven battles, a rhythm " +
      "game, and saves synced between computers.",
    title: "Tidesong",
    steps: [
      { id: "tide-page", title: "A Canvas with Buttons on Top" },
      { id: "tide-modules", title: "One Game, Many Modules" },
      { id: "tide-loop", title: "The Game Loop and Input" },
      { id: "tide-world", title: "Regions, Edges and the Camera" },
      { id: "tide-trail-map", lab: true, title: "Trail Map" },
      { id: "tide-creatures", title: "150 Creatures from One String" },
      { id: "tide-encounters", title: "Weighted Random Encounters" },
      { id: "tide-fishing-pond", lab: true, title: "Fishing Pond" },
      { id: "tide-panels", title: "Waiting for the Player with Promises" },
      { id: "tide-battle", title: "The Battle Loop" },
      { id: "tide-cave-quest", lab: true, title: "Cave Quest" },
      { id: "tide-rhythm", title: "The Song and Dance Game" },
      { id: "tide-drum-tutor", lab: true, title: "Drum Tutor" },
      { id: "tide-catch", title: "Befriending, Keys and the Question Gate" },
      { id: "tide-save", title: "Saving and Loading" },
      { id: "tide-cloud", title: "Cloud Sync: the Newest Save Wins" },
      { id: "tide-sticky-notes", lab: true, title: "Sticky Notes Sync" },
      { id: "tide-art", title: "Atlases, Caches and Poses" },
      { id: "tide-unlocks", title: "Unlocking New Merfolk" },
    ],
  },
  {
    id: "spireclash",
    page: "spireclash.html",
    summary:
      "A 3D duel with three.js: a game loop driven by dt, yaw and pitch, " +
      "box collisions, a building grid held up by a flood fill, hitscan " +
      "shots, aim assist maths and a rival with a reaction time.",
    title: "Spireclash",
    steps: [
      { id: "spire-page", title: "The Game Page" },
      { id: "spire-scene", title: "A 3D Scene with three.js" },
      { id: "spire-loop", title: "The Game Loop" },
      { id: "spire-crossing", lab: true, title: "Pelican Crossing" },
      { id: "spire-angles", title: "Angles: Yaw and Pitch" },
      { id: "spire-lighthouse", lab: true, title: "Lighthouse Keeper" },
      { id: "spire-input", title: "Mouse Look and the Keyboard" },
      { id: "spire-physics", title: "Moving a Knight" },
      { id: "spire-grid", title: "The Building Grid" },
      { id: "spire-collapse", title: "When Supports Break" },
      { id: "spire-ice-floes", lab: true, title: "Ice Floes" },
      { id: "spire-shots", title: "Hitscan Shots and Damage" },
      { id: "spire-aim-assist", title: "Aim Assist" },
      { id: "spire-rival", title: "A Rival That Thinks" },
      { id: "spire-star-tracker", lab: true, title: "Star Tracker" },
      { id: "spire-rounds", title: "Rounds, Questions and the Leaderboard" },
    ],
  },
  {
    id: "analog",
    page: "analog.html",
    summary:
      "A shop-running game built from HTML, not a canvas: rules kept apart " +
      "from the page, a menu made of data, one save viewed through " +
      "proxies, walking on polygons, scenes that cancel their own " +
      "promises, kitchen plug-ins and staff perks.",
    title: "Analog Appétit",
    steps: [
      { id: "analog-page", title: "A Stage Made of HTML" },
      { id: "analog-scripts", title: "Classic Scripts and One Namespace" },
      { id: "analog-rules", title: "Rules That Never Touch the Page" },
      { id: "analog-data", title: "A Menu Made of Data" },
      { id: "analog-recipes", title: "Tasting a New Recipe" },
      { id: "analog-smoothie-bar", lab: true, title: "Smoothie Bar" },
      { id: "analog-districts", title: "Districts: One Entry per Shop" },
      { id: "analog-views", title: "One Save, Many Shops" },
      { id: "analog-holiday-lets", lab: true, title: "Holiday Lets" },
      { id: "analog-world", title: "Walking on a Polygon Floor" },
      { id: "analog-robot-mower", lab: true, title: "Robot Lawnmower" },
      { id: "analog-paths", title: "Routes Round the Furniture" },
      { id: "analog-scenes", title: "Scenes That Clean Up After Themselves" },
      { id: "analog-audio-guide", lab: true, title: "Audio Guide" },
      { id: "analog-service", title: "Orders, Patience and the Pass" },
      { id: "analog-kitchens", title: "Kitchen Plug-ins" },
      { id: "analog-staff", title: "Staff, Perks and Closing Time" },
      { id: "analog-pit-crew", lab: true, title: "Pit Crew" },
      { id: "analog-saves", title: "Save Slots and Old Saves" },
      { id: "analog-clock", title: "The Question Clock" },
    ],
  },
  {
    id: "homegrown",
    page: "homegrown.html",
    summary:
      "A basketball career game: rules kept apart from the page, seeded " +
      "random numbers, attributes and growth, a court in feet drawn in " +
      "perspective, a shot meter, computer players, a simulated league " +
      "and save slots.",
    title: "Homegrown Basketball",
    steps: [
      { id: "hoop-page", title: "The Game Page" },
      { id: "hoop-modules", title: "Rules, Engine and Page" },
      { id: "hoop-rng", title: "Seeded Random Numbers" },
      { id: "hoop-school-raffle", lab: true, title: "School Fair Raffle" },
      { id: "hoop-attributes", title: "Ten Ratings and a Budget" },
      { id: "hoop-progression", title: "XP, Levels and a Growth Focus" },
      { id: "hoop-revision-planner", lab: true, title: "Revision Planner" },
      { id: "hoop-court", title: "Feet on the Court, Pixels on the Screen" },
      { id: "hoop-car-park-camera", lab: true, title: "Car Park Camera" },
      { id: "hoop-loop", title: "The Game Loop" },
      { id: "hoop-controls", title: "Remappable Controls" },
      { id: "hoop-match", title: "A Match Is Plain Data" },
      { id: "hoop-ball", title: "The Ball in Flight" },
      { id: "hoop-meter", title: "The Shot Meter" },
      { id: "hoop-pancake-flip", lab: true, title: "Pancake Flip" },
      { id: "hoop-ai", title: "Teammates and Opponents That Think" },
      { id: "hoop-sim", title: "Simming the Other Games" },
      { id: "hoop-league", title: "Schedule, Standings and Playoffs" },
      { id: "hoop-quiz-league", lab: true, title: "School Quiz League" },
      { id: "hoop-saves", title: "Save Slots and the Cloud" },
    ],
  },
  {
    id: "soccer",
    page: "soccer.html",
    summary:
      "Twenty-two players and a ball: rules you can test without a page, " +
      "a fixed 60 Hz step, a pitch measured in metres, ball physics, team " +
      "shape, players who score their options, offside, instant replays " +
      "and a whole league season.",
    title: "Homegrown Soccer",
    steps: [
      { id: "soccer-page", title: "The Game Page" },
      { id: "soccer-split", title: "Rules You Can Test" },
      { id: "soccer-loop", title: "A Fixed 60 Hz Step" },
      { id: "soccer-bottling-line", lab: true, title: "Bottling Line" },
      { id: "soccer-phases", title: "Phases of a Match" },
      { id: "soccer-pitch", title: "A Pitch Measured in Metres" },
      { id: "soccer-parade-camera", lab: true, title: "Parade Camera" },
      { id: "soccer-sprites", title: "Sprites Drawn by Code" },
      { id: "soccer-ball", title: "Ball Physics" },
      { id: "soccer-kicks", title: "Passes and Shots by the Numbers" },
      { id: "soccer-curling-coach", lab: true, title: "Curling Coach" },
      { id: "soccer-shape", title: "Formations and Team Shape" },
      { id: "soccer-chase", title: "Chasing, Pressing and Marking" },
      { id: "soccer-decide", title: "Scoring Every Option" },
      { id: "soccer-pizza-dispatch", lab: true, title: "Pizza Dispatch" },
      { id: "soccer-referee", title: "Offside, Fouls and Restarts" },
      { id: "soccer-replay", title: "Instant Replay" },
      { id: "soccer-dashcam", lab: true, title: "Dashcam" },
      { id: "soccer-input", title: "Remappable Controls" },
      { id: "soccer-season", title: "Fixtures, Tables and Saves" },
    ],
  },
  {
    id: "football",
    page: "football.html",
    summary:
      "A whole football career: rules kept apart from drawing, a seeded " +
      "random generator, a playbook made of data, remappable controls, " +
      "players who seek and steer, passing odds, a kick meter, a season " +
      "of fixtures and standings, and XP that levels up a quarterback.",
    title: "Homegrown Football",
    steps: [
      { id: "foot-page", title: "The Game Page" },
      { id: "foot-layers", title: "Rules, Engine and Page" },
      { id: "foot-rng", title: "Random Numbers with a Seed" },
      { id: "foot-rules", title: "The Game Situation as Plain Data" },
      { id: "foot-darts", lab: true, title: "Darts Scorer" },
      { id: "foot-clock", title: "The Clock, Quarters and Overtime" },
      { id: "foot-playbook", title: "A Playbook Made of Data" },
      { id: "foot-controls", title: "Controls Anyone Can Remap" },
      { id: "foot-shortcuts", lab: true, title: "Shortcut Settings" },
      { id: "foot-loop", title: "The Match Loop and Its Phases" },
      { id: "foot-movement", title: "Seek and Integrate" },
      { id: "foot-ai", title: "Blockers, Coverage and the Ball Carrier" },
      { id: "foot-passing", title: "Leading the Receiver and Catch Odds" },
      { id: "foot-kicks", title: "The Kick Meter" },
      { id: "foot-mini-golf", lab: true, title: "Mini Golf Putt" },
      { id: "foot-playcalls", title: "How the Computer Calls Plays" },
      { id: "foot-league", title: "Fixtures, Standings and Sims" },
      { id: "foot-quiz-league", lab: true, title: "Quiz League" },
      { id: "foot-growth", title: "Ratings, XP and Growth" },
      { id: "foot-reading-challenge", lab: true, title: "Reading Challenge" },
      { id: "foot-pixels", title: "Pixel Sprites, Fonts and Kits" },
    ],
  },
  {
    id: "chess",
    page: "chess.html",
    summary:
      "A real chess engine in plain JavaScript: a 0x88 board, moves packed " +
      "into numbers, make and unmake, position fingerprints, alpha-beta " +
      "search against the clock, a Web Worker and a ten-opponent ladder.",
    title: "Chess Tournament",
    steps: [
      { id: "chess-tour", title: "A Tour of the Chess Tournament" },
      { id: "chess-board", title: "The 0x88 Board" },
      { id: "chess-moves", title: "Jumping and Sliding Pieces" },
      { id: "chess-garden-sprinklers", lab: true, title: "Garden Sprinklers" },
      { id: "chess-encoding", title: "A Move in One Number" },
      { id: "chess-special", title: "Pawns, Castling and En Passant" },
      { id: "chess-parcel-labels", lab: true, title: "Warehouse Labels" },
      { id: "chess-make", title: "Make, Unmake and Legal Moves" },
      { id: "chess-seating-plan", lab: true, title: "Seating Plan" },
      { id: "chess-status", title: "Check, Mate and Draws" },
      { id: "chess-zobrist", title: "Fingerprints for Positions" },
      { id: "chess-eval", title: "Judging a Position" },
      { id: "chess-search", title: "Negamax and Alpha-Beta" },
      { id: "chess-card-duel", lab: true, title: "Card Duel Coach" },
      { id: "chess-clock", title: "Thinking Against the Clock" },
      { id: "chess-tiers", title: "Ten Opponents, Six Tiers" },
      { id: "chess-worker", title: "Thinking in a Web Worker" },
      { id: "chess-pizza-tracker", lab: true, title: "Pizza Order Tracker" },
      { id: "chess-match", title: "Playing a Game" },
      { id: "chess-ladder", title: "The Ladder and Saved Progress" },
    ],
  },
  {
    id: "hollowcrown",
    page: "hollowcrown.html",
    summary:
      "A 16-bit style adventure with no image or sound files: a fixed-step " +
      "loop, keyboard and gamepad, rooms drawn in text, tile collision, " +
      "pixel art and music made by code, monster state machines and saves.",
    title: "Hollowcrown",
    steps: [
      { id: "hollow-tour", title: "A Tour of Hollowcrown" },
      { id: "hollow-loop", title: "A Fixed-Step Game Loop" },
      { id: "hollow-input", title: "Keyboard and Gamepad as One" },
      { id: "hollow-claw-machine", lab: true, title: "Claw Machine" },
      { id: "hollow-rooms", title: "Rooms Drawn in Text" },
      { id: "hollow-world", title: "A World of Linked Rooms" },
      { id: "hollow-museum-map", lab: true, title: "Museum Floor Plan" },
      { id: "hollow-collide", title: "Boxes Against Tiles" },
      { id: "hollow-scroll", title: "Walking Off the Edge" },
      { id: "hollow-lawnmower", lab: true, title: "Robot Lawnmower" },
      { id: "hollow-painter", title: "A Painter Made of Pixels" },
      { id: "hollow-sprites", title: "Sprites from Strings and Recipes" },
      { id: "hollow-cross-stitch", lab: true, title: "Cross-Stitch Pattern" },
      { id: "hollow-audio", title: "Sound Without Sound Files" },
      { id: "hollow-monsters", title: "A Hundred Monsters as Data" },
      { id: "hollow-states", title: "Monsters as State Machines" },
      { id: "hollow-car-park", lab: true, title: "Car Park Barrier" },
      { id: "hollow-bosses", title: "Bosses: Phases and Weak Spots" },
      { id: "hollow-save", title: "Saving the Adventure" },
      { id: "hollow-tests", title: "Testing a Game Without a Screen" },
    ],
  },
];

// Where a step lives: lessons are sections of their course page, labs all
// share lab.html.
export function stepHref(course, step) {
  if (step.lab) return `lab.html?id=${step.id}`;
  return `${course.page}#${step.id}`;
}

// "Course 4: Astro Stomp", numbered by the course's place in the list.
export function courseTitle(course) {
  return `Course ${courses.indexOf(course) + 1}: ${course.title}`;
}

// How a step is named in sidebars and links: labs say so.
export function stepLabel(step) {
  return step.lab ? `Lab: ${step.title}` : step.title;
}

// "Course 4 · Lesson 3": lessons are counted without the labs.
export function lessonNumber(course, step) {
  const lessons = course.steps.filter((s) => !s.lab);
  const courseNumber = courses.indexOf(course) + 1;
  return `Course ${courseNumber} · Lesson ${lessons.indexOf(step) + 1}`;
}

export function findStep(id) {
  for (const course of courses) {
    const index = course.steps.findIndex((step) => step.id === id);
    if (index !== -1) return { course, index, step: course.steps[index] };
  }
  return null;
}

// The step after this one, crossing into the next course at the end.
export function nextStep(id) {
  const found = findStep(id);
  if (!found) return null;
  const { course, index } = found;
  if (index + 1 < course.steps.length) {
    return { course, step: course.steps[index + 1] };
  }
  const nextCourse = courses[courses.indexOf(course) + 1];
  return nextCourse ? { course: nextCourse, step: nextCourse.steps[0] } : null;
}

export function previousStep(id) {
  const found = findStep(id);
  if (!found || found.index === 0) return null;
  return { course: found.course, step: found.course.steps[found.index - 1] };
}
