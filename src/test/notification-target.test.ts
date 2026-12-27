import { describe, expect, it } from "vitest";
import { notificationTarget } from "@/lib/notification-target";
import type { Obligation } from "@/lib/obligation-types";

const ob = (id: string, type: string, person_name: string, remaining_amount: number, status = "active") =>
  ({ id, type, person_name, remaining_amount, total_amount: remaining_amount, status }) as Obligation;
const n = (type: string, title: string, body: string, related_tontine_id: string | null = null) => ({ type, title, body, related_tontine_id });

describe("destination d'une notification", () => {
  const list = [ob("1", "engagement", "Paul", 50000), ob("2", "engagement", "Paul", 75000), ob("3", "creance", "Paul", 50000), ob("4", "creance", "Ali", 9000)];
  it("ouvre la bonne dette, par personne et montant", () => {
    expect(notificationTarget(n("obligation_late", "Engagement en retard", "Engagement de 75\u202f000 FCFA envers Paul était dû hier."), list)).toBe("/portfolio?tab=creances&type=engagement&dette=2");
    expect(notificationTarget(n("obligation_reminder", "Créance à venir", "Créance de 50,000 FCFA envers Paul échoit le 5 janvier."), list)).toBe("/portfolio?tab=creances&type=creance&dette=3");
  });
  it("retrouve la dette même si le montant a changé, sauf s'il y a un doute", () => {
    expect(notificationTarget(n("obligation_late", "Créance en retard", "Créance de 12 000 FCFA envers Ali était dû hier."), list)).toContain("dette=4");
    expect(notificationTarget(n("obligation_late", "Engagement en retard", "Engagement de 1 FCFA envers Paul était dû hier."), list)).toBe("/portfolio?tab=creances&type=engagement");
  });
  it("ouvre la tontine, ou la liste si elle manque", () => {
    expect(notificationTarget(n("pot_upcoming", "", "", "t1"), [])).toBe("/tontines/t1");
    expect(notificationTarget(n("cotisation_late", "", ""), [])).toBe("/portfolio?tab=tontines");
    expect(notificationTarget(n("autre", "", ""), [])).toBeNull();
  });
});
