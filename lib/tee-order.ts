// Teeing order: a fair random order for a foursome. Tested in tests/tee-order.test.ts.

/** Fisher–Yates shuffle. `random(n)` must return a whole number from 0 to n − 1. */
export function shuffle<T>(items: T[], random: (n: number) => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** True when `order` holds exactly the same players as `group`, each once. */
export function isOrderOf(order: string[], group: string[]): boolean {
  return order.length === group.length && new Set(order).size === order.length && order.every((id) => group.includes(id));
}
