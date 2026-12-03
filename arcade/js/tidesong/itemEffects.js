// What healing and reviving items do, wherever they're used (in battle or
// from the bag). A heal goes to anyone still standing, you included; a
// revive goes to a fainted companion.
import { items } from "./data.js";
import { team } from "./members.js";
import { useUpItem } from "./state.js";

// The members item `id` can be used on right now.
export function itemTargets(state, id) {
  const reviving = items[id].kind === "revive";
  return team(state).filter((m) => {
    if (reviving) return m.id !== "you" && m.hp <= 0;
    return m.hp > 0 || m.id === "you";
  });
}

// Uses one of item `id` on a member and returns what changed:
// { hp, maxHp, name, revived }.
export function applyItem(state, id, target) {
  const item = items[id];
  const revived = item.kind === "revive";
  useUpItem(state, id);
  target.hp = revived
    ? Math.ceil(target.maxHp * item.value)
    : Math.min(target.maxHp, target.hp + item.value);
  return { hp: target.hp, maxHp: target.maxHp, name: target.name, revived };
}
