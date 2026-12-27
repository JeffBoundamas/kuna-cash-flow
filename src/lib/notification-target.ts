import type { Obligation } from "@/lib/obligation-types";

const digits = (s: string | number): string => String(s).replace(/\D/g, "");

/**
 * Écran de l'élément dont parle la notification. Les rappels de créance ou de dette ne portent pas d'identifiant :
 * on les retrouve par la personne et le montant cités dans le texte.
 */
export const notificationTarget = (
  n: { type: string; title: string; body: string; related_tontine_id: string | null },
  obligations: Obligation[]
): string | null => {
  if (n.type.startsWith("obligation_")) {
    const type = n.title.startsWith("Engagement") ? "engagement" : "creance";
    const same = obligations.filter((o) => o.type === type && n.body.includes(`envers ${o.person_name} `));
    const amount = digits(n.body.split("FCFA")[0]);
    const open = same.filter((o) => o.status === "active" || o.status === "partially_paid");
    const found =
      same.find((o) => digits(o.remaining_amount) === amount) ??
      same.find((o) => digits(o.total_amount) === amount) ??
      (open.length === 1 ? open[0] : undefined);
    return `/portfolio?tab=creances&type=${type}${found ? `&dette=${found.id}` : ""}`;
  }
  if (n.related_tontine_id) return `/tontines/${n.related_tontine_id}`;
  if (n.type.startsWith("cotisation_") || n.type.startsWith("pot_")) return "/portfolio?tab=tontines";
  return null;
};
