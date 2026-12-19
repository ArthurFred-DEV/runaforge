import { tree, maxCost, goals } from './tree.js';
import { ancestors, removeBranch, totals } from './planner.js';

export function initial() {
  return { budget: 24, goal: 'balanced', selected: ancestors(tree, [10, 12, 21, 32, 30]), pins: new Set() };
}

export function toggle(state, id) {
  if (state.selected.has(id)) {
    const selected = removeBranch(tree, state.selected, id);
    const pins = new Set([...state.pins].filter(n => selected.has(n)));
    return { ...state, selected, pins };
  }
  const selected = ancestors(tree, [...state.selected, id]);
  if (totals(tree, selected).spent > state.budget) return null;
  return { ...state, selected };
}

export function encode(state) {
  const list = set => [...set].sort((a, b) => a - b).join('.');
  return ['v1', state.budget, state.goal, list(state.selected), list(state.pins)].join('/');
}

export function decode(hash) {
  if (hash.length > 350) return null;
  const parts = hash.split('/');
  if (parts.length !== 5 || parts[0] !== 'v1') return null;
  const [, limit, goal, ids, fixed] = parts;
  const budget = Number(limit);
  if (!Number.isInteger(budget) || budget < 1 || budget > maxCost || !Object.hasOwn(goals, goal)) return null;
  function parse(text) {
    if (!text) return new Set();
    const items = text.split('.').map(Number);
    if (items.some(n => !Number.isInteger(n) || n <= 0 || n >= tree.length)) return null;
    return new Set(items);
  }
  const selected = parse(ids), pins = parse(fixed);
  if (!selected || !pins || [...pins].some(id => !selected.has(id))) return null;
  if (ancestors(tree, selected).size !== selected.size || totals(tree, selected).spent > budget) return null;
  const state = { budget, goal, selected, pins };
  return encode(state) === hash ? state : null;
}
