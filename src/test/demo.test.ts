import { describe, it, expect } from "vitest";
import { DEMO_PROFILES, demoAccounts, demoCategories, demoTransactions } from "@/lib/demo";

describe("essai sans compte", () => {
  for (const { id } of DEMO_PROFILES) {
    it(`${id} : rubriques connues, soldes positifs, aucune date à venir`, () => {
      for (const now of [new Date(2026, 11, 1), new Date(2026, 11, 27)]) {
        const txs = demoTransactions(id, now);
        expect(txs.every((t) => t.date <= `2026-12-${String(now.getDate()).padStart(2, "0")}` && t.date >= "2026-12-01")).toBe(true);
        expect(txs.every((t) => demoCategories.some((c) => c.id === t.category_id))).toBe(true);
        expect(demoAccounts(id, txs).every((a) => a.currentBalance >= 0)).toBe(true);
      }
    });
  }
});
