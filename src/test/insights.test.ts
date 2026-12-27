import { describe, it, expect } from "vitest";
import { pickInsight, weekSpending, withoutTransfers } from "@/lib/insights";
import { dayLabel, toIso } from "@/lib/dates";
import { formatXAFShort } from "@/lib/currency";
import type { Category, Transaction } from "@/lib/types";

const now = new Date(2026, 11, 27, 0, 30); // dimanche, peu après minuit
const cats = [
  { id: "t", name: "Transport" },
  { id: "x", name: "Transfert interne" },
  { id: "a", name: "Alimentation" },
] as Category[];
const tx = (date: string, amount: number, category_id = "t") => ({ id: date + amount, date, amount, category_id }) as Transaction;
const cash = { id: "c", name: "Espèces", method_type: "cash", is_active: true, currentBalance: 10 };

describe("semaine", () => {
  it("va du lundi au dimanche, en heure locale, et compare au même jour", () => {
    const w = weekSpending([tx("2026-12-27", -31000), tx("2026-12-21", -5000), tx("2026-12-20", -10000), tx("2026-12-13", -999), tx("2026-12-22", 70000)], now);
    expect(w.days[0].iso).toBe("2026-12-21");
    expect(w.days[6].iso).toBe("2026-12-27");
    expect([w.total, w.previous, w.topIndex]).toEqual([36000, 10000, 6]);
  });
  it("sans dépense, aucun jour n'est mis en avant", () => {
    expect(weekSpending([], now).topIndex).toBe(-1);
  });
});

describe("conseil", () => {
  const base = { accounts: [cash], categories: cats, now };
  it("signale d'abord un porte-monnaie négatif", () => {
    const i = pickInsight({ ...base, accounts: [{ ...cash, currentBalance: -5 }], transactions: [] });
    expect(i?.to).toBe("/accounts?edit=c");
  });
  it("ne compte pas les transferts entre comptes", () => {
    const t = [tx("2026-12-27", -900000, "x"), tx("2026-12-26", 1000)];
    expect(withoutTransfers(t, cats)).toHaveLength(1);
    expect(pickInsight({ ...base, transactions: t })).toBeNull();
  });
  it("dépenses supérieures aux revenus, oubli, puis catégorie dominante", () => {
    expect(pickInsight({ ...base, transactions: [tx("2026-12-27", -3000), tx("2026-12-02", 1000)] })?.text).toContain("2 000 FCFA de plus");
    expect(pickInsight({ ...base, transactions: [tx("2026-12-20", -3000)] })?.text).toContain("depuis 7 jours");
    expect(pickInsight({ ...base, transactions: [tx("2026-12-27", -600), tx("2026-12-26", -200, "a"), tx("2026-12-25", -200, "a")] })?.text).toContain("Transport représente 60 %");
  });
});

describe("affichage", () => {
  it("nomme les jours", () => {
    expect(dayLabel("2026-12-27", now)).toBe("Aujourd'hui");
    expect(dayLabel("2026-12-26", now)).toBe("Hier");
    expect(dayLabel("2025-10-05", now)).toBe("Dimanche 5 octobre 2025");
    expect(toIso(now)).toBe("2026-12-27");
  });
  it("abrège aussi les montants négatifs", () => {
    expect([formatXAFShort(-672450), formatXAFShort(1500000), formatXAFShort(-58)]).toEqual(["-672K FCFA", "1,5M FCFA", "-58 FCFA"]);
  });
});
