import type { CategoryNature, CategoryType } from "@/lib/types";
import type { Obligation } from "@/lib/obligation-types";

interface LinkedCharge { name: string; category_id: string | null }
interface WantedCategory { name: string; type: CategoryType; nature: CategoryNature; color: string }
interface SettlementEntry { label: string; categoryId?: string; category?: WantedCategory }

/** Nom et rubrique du mouvement créé par un règlement : ce qui est payé (loyer, tontine…), jamais « remboursement » pour une charge. */
export const settlementEntry = (
  ob: Pick<Obligation, "type" | "person_name" | "linked_tontine_id">,
  charge?: LinkedCharge | null
): SettlementEntry => {
  const incoming = ob.type === "creance";
  const type: CategoryType = incoming ? "Income" : "Expense";
  if (charge) {
    const label = `${charge.name}, ${ob.person_name}`;
    if (charge.category_id) return { label, categoryId: charge.category_id };
    return { label, category: { name: "Charges fixes", type, nature: "Essential", color: "blue" } };
  }
  if (ob.linked_tontine_id) {
    return { label: `${incoming ? "Pot reçu" : "Cotisation"}, ${ob.person_name}`, category: { name: "Tontine", type, nature: "Essential", color: "amber" } };
  }
  return incoming
    ? { label: `Remboursement reçu, ${ob.person_name}`, category: { name: "Remboursement reçu", type, nature: "Essential", color: "emerald" } }
    : { label: `Règlement, ${ob.person_name}`, category: { name: "Règlements", type, nature: "Essential", color: "red" } };
};
