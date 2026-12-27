// @vitest-environment node
import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { composeReport, forecast, isLate, periodLabel, type ReportData } from "@/lib/report-data";
import { buildReportPdf } from "@/lib/report-pdf";

const f = (p: string) => new Uint8Array(readFileSync(`src/assets/${p}`));
const assets = {
  regular: f("fonts/barlow-regular.ttf"),
  semibold: f("fonts/barlow-semibold.ttf"),
  condensed: f("fonts/barlow-condensed-semibold.ttf"),
  logo: f("logo-rapport.png"),
};
const NAMES = ["Alimentation", "Charge Familiale", "Transport", "Électricité", "Santé", "Loisirs", "Éducation et fournitures scolaires de la rentrée", "Restaurant", "Divers", "Logement"];
const ACCOUNTS = ["Espèces", "BGFIBank", "Airtel Money", "Moov Money"];
const make = (n: number, cats: number, theme: ReportData["theme"] = "donut"): ReportData => {
  const operations = Array.from({ length: n }, (_, i) => ({
    date: `2026-12-${String(28 - (i % 28)).padStart(2, "0")}`,
    label: i % 7 === 0 ? "Très long libellé d'opération 🎉 qui dépasse largement la colonne prévue" : `Marché Mont-Bouët nº ${i}`,
    category: NAMES[i % cats]!, account: ACCOUNTS[i % 4]!, amount: i % 9 === 4 ? 875000 : -(1500 + i * 730),
  }));
  const sum = (key: "category" | "account") => {
    const m = new Map<string, number>();
    operations.forEach((o) => o.amount < 0 && m.set(o[key], (m.get(o[key]) ?? 0) - o.amount));
    return [...m].map(([name, amount]) => ({ name, amount }));
  };
  const spent = operations.reduce((s, o) => (o.amount < 0 ? s - o.amount : s), 0);
  return {
    theme, period: "Décembre 2026", owner: "Jeff", generatedAt: "27/12/2026 à 17:10", today: "2026-12-27", income: operations.reduce((s, o) => (o.amount > 0 ? s + o.amount : s), 0),
    spent, balance: 1026490, categories: sum("category"), accounts: sum("account"), operations,
    toPay: n ? [{ person: "Paul", detail: "Avance de matériel", amount: 50000, due: "2027-01-05" }, { person: "SCI", detail: "Loyer", amount: 500000, due: "2026-12-05" }] : [], toReceive: n ? [{ person: "Ali", detail: "Prêt", amount: 25000, due: null }] : [],
    transfers: n ? [{ date: "2026-12-27", label: "Transfert vers Airtel Money", account: "BGFIBank", amount: 60000 }] : [],
  };
};

describe("rapport PDF", () => {
  it("nomme la période", () => {
    expect(periodLabel("2026-12-01", "2026-12-31")).toBe("Décembre 2026");
    expect(periodLabel("2027-02-01", "2027-02-28")).toBe("Février 2027");
    expect(periodLabel("2026-12-21", "2026-12-27")).toBe("21 au 27 décembre 2026");
    expect(periodLabel("2026-12-28", "2027-01-03")).toBe("28 décembre 2026 au 3 janvier 2027");
  });
  it("calcule les totaux et trie les opérations", () => {
    const op = (date: string, amount: number, category: string) => ({ date, amount, category, account: "Espèces", label: category, color: "red" });
    const d = composeReport({ balance: 5, toPay: [], toReceive: [], operations: [op("2026-12-01", -10, "A"), op("2026-12-05", 100, "R"), op("2026-12-03", -30, "B")] }, "p", "g", "2026-12-27");
    expect([d.income, d.spent]).toEqual([100, 40]);
    expect(d.categories.map((c) => c.name)).toEqual(["B", "A"]);
    expect(d.operations.map((o) => o.date)).toEqual(["2026-12-05", "2026-12-03", "2026-12-01"]);
  });
  it("prévoit le solde et repère les retards", () => {
    const d = { person: "x", detail: "", amount: 30, due: "2026-12-26" };
    expect(forecast({ balance: 100, toPay: [d], toReceive: [{ ...d, amount: 10 }] })?.result).toBe(80);
    expect(forecast({ balance: 100, toPay: [], toReceive: [] })).toBeNull();
    expect([isLate(d, "2026-12-27"), isLate(d, "2026-12-26"), isLate({ ...d, due: null }, "2026-12-27")]).toEqual([true, false, false]);
  });
  for (const [name, n, cats, min, theme] of [["vide", 0, 1, 1, "donut"], ["une-rubrique", 3, 1, 1, "bleu"], ["mois", 24, 6, 2, "donut"], ["mois-bleu", 24, 6, 2, "bleu"], ["charge", 130, 10, 4, "bleu"]] as const) {
    it(name, async () => {
      const bytes = await buildReportPdf(make(n, cats, theme), assets);
      if (process.env.SORTIE) writeFileSync(`${process.env.SORTIE}/${name}.pdf`, bytes);
      expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThanOrEqual(min);
      expect(bytes.length).toBeLessThan(400_000);
    });
  }
});
