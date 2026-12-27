import { describe, it, expect } from "vitest";
import { spendingBreakdown } from "@/lib/insights";
import type { Category, Transaction } from "@/lib/types";

const cat = (id: string, color: string, nature = "Essential") => ({ id, name: id, color, nature, type: "Expense" }) as Category;
const tx = (category_id: string, amount: number) => ({ id: category_id + amount, category_id, amount, date: "2026-12-01" }) as Transaction;

describe("répartition des dépenses", () => {
  it("classe par montant, ignore les entrées, et la somme des parts fait 100", () => {
    const s = spendingBreakdown([tx("a", -10), tx("b", -10), tx("b", -10), tx("c", -10), tx("a", 500)], [cat("a", "red"), cat("b", "blue"), cat("c", "gray")], "category");
    expect(s[0]).toMatchObject({ name: "b", amount: 20 });
    expect(s.reduce((n, x) => n + x.share, 0)).toBe(100);
  });
  it("regroupe par famille", () => {
    const s = spendingBreakdown([tx("a", -30), tx("b", -20), tx("c", -50)], [cat("a", "red"), cat("b", "blue"), cat("c", "gray", "Desire")], "family");
    expect(s.map((x) => [x.name, x.amount]).sort()).toEqual([["Désir", 50], ["Essentiel", 50]]);
  });
  it("au-delà de six rubriques, le reste devient « Autres », sans perdre un franc ni répéter une teinte", () => {
    const cats = "abcdefgh".split("").map((id) => cat(id, "blue"));
    const s = spendingBreakdown(cats.map((c, i) => tx(c.id, -(i + 1))), cats, "category");
    expect(s).toHaveLength(6);
    expect(s[5].name).toBe("Autres");
    expect(s.reduce((n, x) => n + x.amount, 0)).toBe(36);
    expect(new Set(s.map((x) => x.color)).size).toBe(6);
  });
  it("garde une dépense sans rubrique", () => {
    expect(spendingBreakdown([tx("zz", -5)], [], "category")).toMatchObject([{ name: "Sans rubrique", share: 100 }]);
  });
  it("mois vide", () => expect(spendingBreakdown([], [], "category")).toEqual([]));
});
