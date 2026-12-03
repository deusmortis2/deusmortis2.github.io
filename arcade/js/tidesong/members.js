// Your team as battles, menus and items see it: you, plus the companions in
// your party. Each member looks the same from outside, so callers never
// need to ask "is this the player or a creature?". A member is found by
// its id: "you", or a companion's uid.
import { creatureById, movesFor, statsFor, xpForLevel } from "./creatures.js";
import { playerMoves, playerStats } from "./state.js";

const maxLevel = 60;

// Adds XP and levels up as far as it reaches. Returns the levels gained.
function addXp(entity, gain) {
  entity.xp += gain;
  let grew = 0;
  while (entity.level < maxLevel && entity.xp >= xpForLevel(entity.level + 1)) {
    entity.level += 1;
    grew += 1;
  }
  return grew;
}

function you(state) {
  const stats = playerStats(state);
  return {
    element: "none",
    get hp() {
      return state.player.hp;
    },
    set hp(value) {
      state.player.hp = value;
    },
    id: "you",
    level: state.player.level,
    maxHp: stats.hp,
    moves: playerMoves(state),
    name: state.avatar.name,
    raw: state.player,
    stats,
  };
}

function companion(c) {
  const species = creatureById(c.species);
  const stats = statsFor(species, c.level);
  return {
    creature: c,
    element: species.element,
    get hp() {
      return c.hp;
    },
    set hp(value) {
      c.hp = value;
    },
    id: c.uid,
    level: c.level,
    maxHp: stats.hp,
    moves: movesFor(species, c.level),
    name: species.name,
    raw: c,
    species,
    stats,
  };
}

// The member with this id, or null if they've left the party.
export function member(state, id) {
  if (id === "you") return you(state);
  const c = state.party.find((p) => {
    return p.uid === id;
  });
  return c ? companion(c) : null;
}

// Everyone on the team, you first.
export function team(state) {
  return [you(state), ...state.party.map(companion)];
}

// Gives a member XP. Levelling up raises their current HP by as much as
// their maximum grew. Returns the levels gained.
export function gainXp(state, id, gain) {
  const before = member(state, id);
  const grew = addXp(before.raw, gain);
  if (grew) {
    const after = member(state, id);
    after.hp = Math.min(after.maxHp, after.hp + after.maxHp - before.maxHp);
  }
  return grew;
}
