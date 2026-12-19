// A build selects a connected subtree rooted at 0. The root is free and implicit.
export function ancestors(nodes, selected) {
  const result = new Set();
  for (const start of selected) {
    for (let i = start; i && !result.has(i); i = nodes[i].parent) result.add(i);
  }
  return result;
}

export function totals(nodes, selected) {
  const stats = [0, 0, 0];
  let spent = 0;
  for (const id of selected) {
    const node = nodes[id];
    spent += node.cost;
    node.bonus.forEach((points, i) => { stats[i] += points; });
  }
  return { spent, stats };
}

export function removeBranch(nodes, selected, root) {
  const removed = new Set([root]);
  // Parents always precede children in the catalog.
  for (const node of nodes) if (removed.has(node.parent)) removed.add(node.id);
  return new Set([...selected].filter(id => !removed.has(id)));
}

export function score(stats, weights) {
  return stats.reduce((sum, value, i) => sum + value * weights[i], 0);
}

// Tree knapsack. Each table maps an exact cost to the highest-scoring plan
// that includes this node. A BigInt bitset stores the chosen runes.
export function optimize(nodes, budget, weights, pins = new Set()) {
  const required = ancestors(nodes, pins);
  const children = nodes.map(() => []);
  for (const node of nodes.slice(1)) children[node.parent].push(node.id);

  function visit(id) {
    const node = nodes[id];
    let table = new Map();
    if (node.cost > budget) return table;
    table.set(node.cost, { value: score(node.bonus, weights), mask: 1n << BigInt(id) });
    for (const child of children[id]) {
      const options = visit(child);
      // Skipping the entire child subtree is valid only if it contains no pin.
      const merged = required.has(child) ? new Map() : new Map(table);
      for (const [a, left] of table) {
        for (const [b, right] of options) {
          const value = left.value + right.value;
          if (a + b > budget || value <= (merged.get(a + b)?.value ?? -Infinity)) continue;
          merged.set(a + b, { value, mask: left.mask | right.mask });
        }
      }
      table = merged;
    }
    return table;
  }

  let best = null;
  for (const [spent, plan] of visit(0)) {
    if (!best || plan.value > best.value || (plan.value === best.value && spent < best.spent)) {
      best = { ...plan, spent };
    }
  }
  if (!best) return null;
  return new Set(nodes.slice(1).filter(n => best.mask & (1n << BigInt(n.id))).map(n => n.id));
}
