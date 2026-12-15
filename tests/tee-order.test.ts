import { describe, expect, it } from "vitest";
import { isOrderOf, shuffle } from "@/lib/tee-order";

describe("tee order", () => {
  it("shuffles into an order with everyone exactly once", () => {
    const group = ["a", "b", "c", "d"];
    for (let i = 0; i < 50; i++) {
      const order = shuffle(group, (n) => Math.floor(Math.random() * n));
      expect(isOrderOf(order, group)).toBe(true);
    }
  });

  it("can produce every order (no player is stuck in one spot)", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) seen.add(shuffle(["a", "b", "c"], (n) => Math.floor(Math.random() * n)).join(""));
    expect(seen.size).toBe(6);
  });

  it("rejects orders that miss, repeat or add a player", () => {
    expect(isOrderOf(["a", "b"], ["a", "b", "c"])).toBe(false);
    expect(isOrderOf(["a", "a", "b"], ["a", "b", "c"])).toBe(false);
    expect(isOrderOf(["a", "b", "x"], ["a", "b", "c"])).toBe(false);
  });
});
