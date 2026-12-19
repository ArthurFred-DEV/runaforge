import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tree, goals, maxCost } from '../src/tree.js';
import { ancestors, optimize, removeBranch, score, totals } from '../src/planner.js';
import { initial, encode, decode, toggle } from '../src/state.js';

test('catalog has unique ids, reachable parents and consistent costs', () => {
  assert.equal(tree.length, 40);
  for (const [i, node] of tree.entries()) {
    assert.equal(i, node.id);
    if (i) {
      assert.ok(node.parent >= 0 && node.parent < i);
      assert.ok(node.cost > 0);
    }
    assert.ok(node.bonus.every(n => Number.isInteger(n) && n >= 0));
  }
  assert.equal(totals(tree, new Set(tree.map(n => n.id))).spent, maxCost);
});

test('adding a leaf pays for its ancestors only once', () => {
  const selected = ancestors(tree, [9,10,9]);
  assert.deepEqual(selected, new Set([1,2,5,9,10]));
  assert.equal(totals(tree, selected).spent, 8);
});

test('pruning a branch keeps the rest and never mutates a previous plan', () => {
  const selected = ancestors(tree, [9,10,11,26]);
  assert.deepEqual(removeBranch(tree, selected, 2), ancestors(tree, [11,26]));
  assert.ok(selected.has(10));
});

test('zero budget, impossible pins and full tree', () => {
  assert.deepEqual(optimize(tree, 0, goals.attack), new Set());
  assert.equal(optimize(tree, 1, goals.attack, new Set([39])), null);
  assert.equal(optimize(tree, maxCost, goals.balanced).size, 39);
});

test('shared prerequisite of two mandatory paths is paid once', () => {
  const pins = new Set([9,10]);
  const result = optimize(tree, 8, goals.defense, pins);
  assert.deepEqual(result, ancestors(tree, pins));
  assert.equal(optimize(tree, 7, goals.defense, pins), null);
});

test('adding budget cannot reduce the maximum score', () => {
  for (const weights of Object.values(goals)) {
    let previous = 0;
    for (let budget = 1; budget <= maxCost; budget++) {
      const set = optimize(tree, budget, weights);
      const { spent, stats } = totals(tree, set);
      assert.ok(spent <= budget);
      assert.deepEqual(ancestors(tree, set), set);
      assert.ok(score(stats, weights) >= previous);
      previous = score(stats, weights);
    }
  }
});

// Exhaustively enumerate independent fixtures. Test feasibility, maximum score
// and the minimum-cost tie breaker without using the planner to evaluate subsets.
function oracle(nodes, limit, weights, pins) {
  let best = null;
  outer: for (let bits = 1; bits < 2 ** nodes.length; bits += 2) {
    for (const pin of pins) if (!(bits & (1 << pin))) continue outer;
    let spent = 0, value = 0;
    for (const node of nodes.slice(1)) {
      if (!(bits & (1 << node.id))) continue;
      if (!(bits & (1 << node.parent))) continue outer;
      spent += node.cost;
      value += node.bonus.reduce((s,n,i) => s + n * weights[i], 0);
    }
    if (spent <= limit && (!best || value > best.value || (value === best.value && spent < best.spent))) {
      best = { spent, value };
    }
  }
  return best;
}

test('solver matches exhaustive search in 500 seeded scenarios, including ties', () => {
  let seed = 713;
  function random(max) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * max);
  }
  for (let t = 0; t < 500; t++) {
    const n = 3 + random(8);
    const nodes = [tree[0]];
    const pins = new Set();
    for (let id = 1; id <= n; id++) {
      nodes.push({ id, parent: random(id), cost: random(3) + 1, bonus: [random(5), random(4), random(3)] });
      if (random(7) === 0) pins.add(id);
    }
    const weights = Object.values(goals)[random(4)], budget = random(2*n + 1);
    const expected = oracle(nodes, budget, weights, pins);
    const result = optimize(nodes, budget, weights, pins);
    if (!expected) { assert.equal(result, null); continue; }
    assert.ok([...pins].every(id => result.has(id)));
    for (const id of result) assert.ok(!nodes[id].parent || result.has(nodes[id].parent));
    const { spent, stats } = totals(nodes, result);
    assert.deepEqual({ spent, value: score(stats, weights) }, expected);
  }
});

test('the example can be edited, with pins removed atomically on pruning', () => {
  const original = { ...initial(), pins: new Set([10,12]) };
  const changed = toggle(original, 2);
  assert.deepEqual(changed.pins, new Set([12]));
  assert.equal(original.pins.size, 2);
  assert.equal(toggle({ ...original, budget: 22 }, 39), null);
  assert.deepEqual(decode(encode(original)), original);
  assert.deepEqual(decode(encode(changed)), changed);
});

test('invalid URLs cannot select disconnected nodes, invalid ids or hidden pins', () => {
  for (const bad of ['v1/2/attack/2/', 'v1/2/attack/1/3', 'v1/1/attack/1.2/',
    'v1/2/attack/0/', 'v1/2/attack/1.1/', 'v1/2/__proto__/1/', 'v2/24/attack//',
    'v1/0/attack//', 'v1/42/attack/40/', 'v1/42/attack/-1/', 'x'.repeat(1000)]) {
    assert.equal(decode(bad), null);
  }
  assert.deepEqual(decode('v1/1/defense//').selected, new Set());
});
