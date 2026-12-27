import { describe, expect, it } from "vitest";
import { settlementEntry } from "@/lib/settlement";

const ob = { type: "engagement" as const, person_name: "SCI OCEANIA", linked_tontine_id: null };

describe("settlementEntry", () => {
  it("range un loyer dans la rubrique de sa charge", () => {
    expect(settlementEntry(ob, { name: "Loyer HQ", category_id: "loyer" })).toEqual({ label: "Loyer HQ, SCI OCEANIA", categoryId: "loyer" });
  });
  it("n'appelle pas « remboursement » un engagement réglé", () => {
    const e = settlementEntry(ob);
    expect(e.label).toBe("Règlement, SCI OCEANIA");
    expect(e.category).toMatchObject({ name: "Règlements", type: "Expense" });
  });
  it("garde « Remboursement reçu » pour l'argent qu'on me rend", () => {
    expect(settlementEntry({ ...ob, type: "creance" }).category).toMatchObject({ name: "Remboursement reçu", type: "Income" });
  });
  it("range une cotisation dans Tontine", () => {
    expect(settlementEntry({ ...ob, linked_tontine_id: "t" }).category?.name).toBe("Tontine");
  });
});
